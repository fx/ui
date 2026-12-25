// The entry of the tx plugin `ui`. tx fetches this directory alone, removes the types and runs it,
// so nothing here may import a file from outside it or a package. See docs/cells.md.
import type {
  Cells,
  FilterRequest,
  KeyHintsRequest,
  MarkdownRequest,
  PaletteRequest,
  Role,
  Row,
  Rows,
  TableRequest,
  TabsRequest,
  Text,
  WrapRequest,
} from './api.ts'
import { filter } from './filter.ts'
import { keyHints } from './key-hints.ts'
import { markdown, tooLarge } from './markdown.ts'
import { palette } from './palette.ts'
import { table } from './table.ts'
import { tabs } from './tabs.ts'
import { wrap } from './wrap.ts'

type Provided = {
  [Name in keyof Cells]: (call: unknown, request: unknown) => Awaited<ReturnType<Cells[Name]>>
}

declare const tx: { provide(functions: Provided): void }

const roles: Record<Role, true> = {
  chrome: true,
  content: true,
  cursor: true,
  marker: true,
  muted: true,
  strong: true,
  positive: true,
  caution: true,
  danger: true,
}

const isText = (value: unknown) => typeof value === 'string'
const isWhole = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0

const kinds = {
  text: { words: 'text', is: isText },
  name: { words: 'text that is not empty', is: (value: unknown) => isText(value) && value !== '' },
  list: { words: 'a list', is: Array.isArray },
  flag: { words: 'true or false', is: (value: unknown) => typeof value === 'boolean' },
  size: { words: 'a whole number above 0', is: (value: unknown) => isWhole(value) && value !== 0 },
  index: { words: 'a whole number, 0 or more', is: isWhole },
  side: { words: 'start or end', is: (value: unknown) => value === 'start' || value === 'end' },
  role: {
    words: 'a role of the theme',
    is: (value: unknown) => typeof value === 'string' && Object.hasOwn(roles, value),
  },
}

type Members = Record<string, keyof typeof kinds | `${keyof typeof kinds}?`>

const maxText = 50_000
const maxMarkdown = 20_000
const maxEntries = 5_000
const maxColumns = 1_000
const maxCells = 10_000
/** Below the 1,048,576 bytes of JSON that tx takes. */
const maxResult = 1_000_000

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

/** Checks the members of an object. Those with a `?` can be missing, and others are ignored. */
function check(owner: string, value: unknown, members: Members, list = '', index = 0): void {
  // Long lists come here for every entry, so the text for an error waits until there is one.
  const refuse = (name: string, words: string) => {
    const path = [list && `${list}[${index}]`, name].filter(Boolean).join('.')
    return new Error(`${owner}: ${path || 'the request'} must be ${words}`)
  }
  if (typeof value !== 'object' || !value || Array.isArray(value)) throw refuse('', 'an object')
  for (const name in members) {
    const kind = members[name] ?? 'text'
    const member = (value as Record<string, unknown>)[name]
    const isOptional = kind.endsWith('?')
    if (isOptional && member === undefined) continue
    const { is, words } = kinds[(isOptional ? kind.slice(0, -1) : kind) as keyof typeof kinds]
    if (!is(member)) throw refuse(name, words)
  }
}

function checkText(owner: string, units: number): void {
  assert(units <= maxText, `${owner}: the texts together must be at most 50,000 UTF-16 units long`)
}

const lengthOf = (text = '') => text.length

/** The bytes that a value takes as JSON in UTF-8. */
function bytesOf(value: unknown): number {
  const json = JSON.stringify(value)
  // A unit takes 1 byte, 2 from U+0080 on and 3 from U+0800 on, but 2 as half of a pair.
  const wide = json.replace(/[\0-\x7f]+/g, '')
  return json.length + wide.length + wide.replace(/[\x80-\u07ff\ud800-\udfff]+/g, '').length
}

function checkResult(owner: string, bytes: number): void {
  const other = 'the result is too large, so ask for fewer rows or use shorter ids'
  assert(bytes <= maxResult, `${owner}: ${owner === 'markdown' ? tooLarge : other}`)
}

/**
 * Puts the prefix before the click ids, and refuses a result that tx would not take. A long prefix
 * can repeat on thousands of rows, so this stops at the first one that is too much.
 */
function finish<Result extends Text | Row | Rows>(
  owner: string,
  node: Result,
  prefix = '',
): Result {
  const prefixBytes = bytesOf(prefix) - 2 // Without its quotes
  let bytes = 0
  const add = (more: number) => {
    bytes += more
    checkResult(owner, bytes)
  }
  const lines: (Text | Row)[] = node.type === 'col' ? node.children : [node]
  // The column around the rows, and the commas between them
  if (node.type === 'col') add(bytesOf({ ...node, children: [] }) + Math.max(0, lines.length - 1))
  for (const line of lines) {
    add(bytesOf(line))
    for (const part of line.type === 'row' ? [line, ...line.children] : [])
      if (part.click !== undefined) {
        add(prefixBytes)
        part.click = prefix + part.click
      }
  }
  return node
}

/** Without the prefix of the click ids, which `finish` adds. */
const withoutPrefix = <Request extends { click?: string }>(request: Request): Request =>
  request.click === undefined ? request : { ...request, click: '' }

function checkItems(owner: string, { items }: FilterRequest, others = 0): void {
  assert(items.length <= maxEntries, `${owner}: items must have at most 5,000 entries`)
  let units = others
  for (const [index, item] of items.entries()) {
    check(owner, item, { id: 'name', label: 'text', hint: 'text?', group: 'text?' }, 'items', index)
    units += item.label.length + lengthOf(item.hint) + lengthOf(item.group)
  }
  checkText(owner, units)
}

function checkCells({ columns, rows, empty }: TableRequest, needsId: boolean): void {
  assert(rows.length <= maxEntries, 'table: rows must have at most 5,000 entries')
  assert(columns.length <= maxColumns, 'table: columns must have at most 1,000 entries')
  let count = columns.length * Math.max(rows.length, 1)
  let units = lengthOf(empty)
  const checkCount = () => assert(count <= maxCells, 'table: there must be at most 10,000 cells')
  checkCount()
  for (const [index, column] of columns.entries()) {
    const members = { title: 'text?', align: 'side?', width: 'size?', grow: 'flag?' } as const
    check('table', column, members, 'columns', index)
    units += lengthOf(column.title)
  }
  const members = { id: needsId ? 'name' : 'text', cells: 'list' } as const
  const cellMembers = { text: 'text', variable: 'role?' } as const
  for (const [index, row] of rows.entries()) {
    check('table', row, members, 'rows', index)
    count += Math.max(0, row.cells.length - columns.length)
    checkCount()
    const list = `rows[${index}].cells`
    for (const [place, cell] of row.cells.entries()) {
      if (typeof cell !== 'string') check('table', cell, cellMembers, list, place)
      units += (typeof cell === 'string' ? cell : cell.text).length
    }
  }
  checkText('table', units)
}

tx.provide({
  tabs: (_call, value) => {
    check('tabs', value, {
      tabs: 'list',
      active: 'text?',
      width: 'size?',
      focused: 'flag?',
      click: 'text?',
    })
    const request = value as TabsRequest
    const needsId = request.click !== undefined || request.active !== undefined
    for (const [index, tab] of request.tabs.entries())
      check('tabs', tab, { id: needsId ? 'name' : 'text', label: 'text' }, 'tabs', index)
    return finish('tabs', tabs(withoutPrefix(request)), request.click)
  },
  wrap: (_call, value) => {
    check('wrap', value, { text: 'text', width: 'size', rows: 'size?' })
    const request = value as WrapRequest
    assert(request.text.length <= maxText, 'wrap: text must be at most 50,000 UTF-16 units long')
    return finish('wrap', wrap(request))
  },
  keyHints: (_call, value) => {
    check('keyHints', value, { hints: 'list', width: 'size?', rows: 'size?', click: 'text?' })
    const request = value as KeyHintsRequest
    const id = request.click === undefined ? 'text?' : 'name?'
    for (const [index, hint] of request.hints.entries())
      check('keyHints', hint, { key: 'text', label: 'text', id }, 'hints', index)
    return finish('keyHints', keyHints(withoutPrefix(request)), request.click)
  },
  table: (_call, value) => {
    check('table', value, {
      columns: 'list',
      rows: 'list',
      width: 'size',
      height: 'size?',
      top: 'index?',
      active: 'text?',
      focused: 'flag?',
      empty: 'text?',
      click: 'text?',
    })
    const request = value as TableRequest
    checkCells(request, request.click !== undefined || request.active !== undefined)
    return finish('table', table(withoutPrefix(request)), request.click)
  },
  filter: (_call, value) => {
    check('filter', value, { query: 'text', items: 'list' })
    const request = value as FilterRequest
    checkItems('filter', request)
    const ids = filter(request)
    checkResult('filter', bytesOf(ids))
    return ids
  },
  palette: (_call, value) => {
    check('palette', value, {
      query: 'text',
      items: 'list',
      active: 'text?',
      focused: 'flag?',
      width: 'size',
      height: 'size',
      placeholder: 'text?',
      empty: 'text?',
      click: 'text?',
    })
    const request = value as PaletteRequest
    checkItems('palette', request, lengthOf(request.placeholder) + lengthOf(request.empty))
    return finish('palette', palette(withoutPrefix(request)), request.click)
  },
  markdown: (_call, value) => {
    check('markdown', value, { text: 'text', width: 'size' })
    const request = value as MarkdownRequest
    const isShort = request.text.length <= maxMarkdown
    assert(isShort, 'markdown: text must be at most 20,000 UTF-16 units long')
    return finish('markdown', markdown(request))
  },
})
