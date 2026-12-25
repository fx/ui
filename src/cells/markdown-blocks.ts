// Finds the blocks of Markdown, line by line: https://spec.commonmark.org/0.31.2/#appendix-a-parsing-strategy

interface Lines {
  type: 'heading' | 'paragraph' | 'code'
  lines: string[]
}
export interface List {
  type: 'list'
  /** The sign of every item: `-`, `+`, `*`, `.` or `)`. */
  sign: string
  /** The first number, when there are numbers. */
  start?: number
  /** Whether there is an empty line between its items or their blocks. */
  isLoose: boolean
  items: Block[][]
}
export interface Table {
  type: 'table'
  align: ('start' | 'center' | 'end')[]
  /** The head is the first. */
  rows: string[][]
}
export type Block = Lines | List | Table | { type: 'rule' } | { type: 'quote'; children: Block[] }

/** What can hold blocks: the document, a quote or an item. */
interface Container {
  children: Block[]
  /** How many quotes it is in, with itself. */
  quotes: number
  /** The indent of an item. */
  size?: number
  list?: List
}

/** Quotes and items inside each other. The signs of deeper ones are text. */
const maxDepth = 16

const heading = /(#{1,6})(?=[ \t]|$)/y
const fenceStart = /(`{3,})[^`]*$|(~{3,})/y
const fenceEnd = /(`{3,}|~{3,})[ \t]*$/y
const underline = /(?:=+|-+)[ \t]*$/y
const rule = /(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/y
const itemStart = /(?:([-+*])|(\d{1,9})([.)]))(?=[ \t]|$)/y
const tableLine = /^(?=.*[|:])\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*(?:\|[ \t]*)?$/

/** The text without spaces and tabs at its ends. Markdown keeps other space, such as U+00A0. */
export function trim(text: string): string {
  let start = 0
  let end = text.length
  while (text[start] === ' ' || text[start] === '\t') start++
  while (end > start && (text[end - 1] === ' ' || text[end - 1] === '\t')) end--
  return text.slice(start, end)
}

/** The texts between the `|` of a line. */
function cellsOf(line: string): string[] {
  const parts =
    trim(line)
      .replace(/^\|/, '')
      .match(/(?:\\[\\|]|[^|])+|\|/g) ?? []
  const found = ['']
  for (const part of parts)
    if (part === '|') found.push('')
    else
      found[found.length - 1] = trim(
        part.replace(/\\[\\|]/g, (pair) => (pair === '\\|' ? '|' : pair)),
      )
  if (parts.at(-1) === '|') found.pop()
  return found
}

function alignOf(cell: string): Table['align'][number] {
  if (!cell.endsWith(':')) return 'start'
  return cell.startsWith(':') ? 'center' : 'end'
}

/** The text of a heading without the `#` at its end. */
function withoutEnd(text: string): string {
  const trimmed = trim(text)
  let end = trimmed.length
  while (trimmed[end - 1] === '#') end--
  return end === 0 || /[ \t]/.test(trimmed.charAt(end - 1)) ? trimmed.slice(0, end) : trimmed
}

/** Reads the blocks of a text. What is in their lines is for `inline`. */
export function blocksOf(text: string): Block[] {
  const root: Container = { children: [], quotes: 0 }
  const open = [root]
  /** How many of them this line continues, and whether that is all. */
  let depth = 1
  let isWhole = true
  let line = ''
  let position = 0
  /** The block that the next line can continue. */
  let leaf: Lines | Table | undefined
  /** Whether the last line of a paragraph has an indent that lets it start nothing. */
  let isDeep = false
  let fence: { sign: string; indent: number } | undefined
  /** Empty lines after indented code, which belong to it when more code follows. */
  let gap: string[] = []
  /** The quotes around the line before this one and around this one, if those are empty. */
  let quotesBefore = Number.POSITIVE_INFINITY
  let quotesNow = Number.POSITIVE_INFINITY

  /** The spaces from here on. Tabs become spaces, so that each character before is a column. */
  const indentOf = () => {
    let end = position
    while (line[end] === ' ') end++
    if (line[end] !== '\t') return end - position
    let spaces = ' '.repeat(end - position)
    for (; line[end] === ' ' || line[end] === '\t'; end++)
      spaces += line[end] === ' ' ? ' ' : ' '.repeat(4 - ((position + spaces.length) % 4))
    line = line.slice(0, position) + spaces + line.slice(end)
    return spaces.length
  }
  const match = (pattern: RegExp, at: number) => {
    pattern.lastIndex = at
    return pattern.exec(line)
  }
  const passQuote = (start: number) => {
    position = start + 1
    if (indentOf() > 0) position++
  }
  /** Ends what the line does not continue, and returns the innermost of the others. */
  const end = () => {
    if (depth < open.length) open.length = depth
    leaf = undefined
    return open.at(-1) ?? root
  }
  /** Adds a block. The next line can continue some of them. */
  const add = (block: Block, next?: Lines | Table) => {
    const { children, list, quotes } = end()
    if (list && children.length > 0 && quotesBefore <= quotes) list.isLoose = true
    children.push(block)
    leaf = next
  }
  const addLeaf = (block: Lines | Table) => add(block, block)
  const enter = (container: Container) => {
    open.push(container)
    depth = open.length
  }

  /** Starts a quote or an item, which can hold the rest of the line. */
  const startContainer = (start: number, indent: number, own?: Lines): 'quote' | 'item' | false => {
    if (depth > maxDepth) return false
    if (line[start] === '>') {
      const children: Block[] = []
      add({ type: 'quote', children })
      enter({ children, quotes: end().quotes + 1 })
      passQuote(start)
      return 'quote'
    }
    const [found, bullet, digits, mark] = match(itemStart, start) ?? []
    if (!found) return false
    const after = start + found.length
    const isEmpty = trim(line.slice(after)) === ''
    // Text such as a year at the start of a line starts no list in a paragraph.
    if (own && (isEmpty || (digits && Number(digits) !== 1))) return false
    const { children, quotes } = end()
    const sign = bullet ?? mark ?? ''
    const last = children.at(-1)
    let list = last?.type === 'list' && last.sign === sign ? last : undefined
    if (!list) {
      list = { type: 'list', sign, isLoose: false, items: [] }
      if (digits) list.start = Number(digits)
      add(list)
    } else if (quotesBefore <= quotes) list.isLoose = true
    position = after
    const spaces = indentOf()
    const used = isEmpty || spaces > 4 ? 1 : spaces
    const item: Block[] = []
    list.items.push(item)
    enter({ children: item, quotes, size: indent + found.length + used, list })
    position = Math.min(after + used, line.length)
    return 'item'
  }

  /** Handles a line that is or starts a block without others in it, but no paragraph. */
  const startLeaf = (start: number, indent: number, own?: Lines): boolean => {
    const [, marks] = match(heading, start) ?? []
    const [, ticks, waves] = match(fenceStart, start) ?? []
    const sign = ticks ?? waves
    if (marks) add({ type: 'heading', lines: [withoutEnd(line.slice(start + marks.length))] })
    else if (sign) {
      addLeaf({ type: 'code', lines: [] })
      fence = { sign, indent }
    } else if (own && match(underline, start)) {
      own.type = 'heading'
      leaf = undefined
    } else if (match(rule, start)) add({ type: 'rule' })
    else return false
    return true
  }

  /** Makes a table of the last line of a paragraph and the line below it. */
  const startTable = (own: Lines, line: string): boolean => {
    if (isDeep || !tableLine.test(line)) return false
    const align = cellsOf(line).map(alignOf)
    const above = own.lines.at(-1) ?? ''
    const head = cellsOf(above)
    if (head.length !== align.length || trim(above) === '|') return false
    own.lines.pop()
    if (own.lines.length === 0) end().children.pop()
    addLeaf({ type: 'table', align, rows: [head] })
    return true
  }

  /** Reads what follows the signs of the containers that the line continues. */
  const read = (): void => {
    let isItem = false
    for (;;) {
      const indent = indentOf()
      const start = position + indent
      const paragraph = leaf?.type === 'paragraph' ? leaf : undefined
      const own = isWhole ? paragraph : undefined
      const code = isWhole && leaf?.type === 'code' ? leaf : undefined
      if (start === line.length) {
        if (code) gap.push(line.slice(position + 4))
        else end()
        if (!isItem) quotesNow = (open.at(-1) ?? root).quotes
        return
      }
      if (indent > 3 && !paragraph) {
        const text = line.slice(position + 4)
        if (code) code.lines.push(...gap, text)
        else addLeaf({ type: 'code', lines: [text] })
        gap = []
        return
      }
      // Letters start nothing, and most lines start with one.
      if (indent < 4 && !/[a-z]/i.test(line.charAt(start))) {
        if (startLeaf(start, indent, own)) return
        const container = startContainer(start, indent, own)
        isItem = container === 'item'
        if (container) continue
        if (own && startTable(own, line.slice(start))) return
      }
      const rest = line.slice(start)
      isDeep = indent > 3
      // A paragraph goes on without the signs of its containers.
      if (paragraph) paragraph.lines.push(rest)
      else if (leaf?.type === 'table' && isWhole)
        leaf.rows.push(cellsOf(rest).slice(0, leaf.align.length))
      else addLeaf({ type: 'paragraph', lines: [rest] })
      return
    }
  }

  // A line break at the end starts no line.
  for (const next of text.replace(/(?:\r\n|[\n\r])$/, '').split(/\r\n|[\n\r]/)) {
    line = next
    position = 0
    quotesBefore = quotesNow
    quotesNow = Number.POSITIVE_INFINITY
    for (depth = 1; depth < open.length; depth++) {
      const { size, children } = open[depth] ?? root
      const indent = indentOf()
      const start = position + indent
      if (size === undefined) {
        if (indent > 3 || line[start] !== '>') break
        passQuote(start)
      } else {
        // An item can start with one empty line.
        if (start === line.length ? children.length === 0 : indent < size) break
        position += Math.min(indent, size)
      }
    }
    isWhole = depth === open.length
    if (fence && isWhole && leaf?.type === 'code') {
      const indent = indentOf()
      const [, sign] = (indent < 4 && match(fenceEnd, position + indent)) || []
      if (sign?.startsWith(fence.sign)) {
        leaf = undefined
        fence = undefined
      } else leaf.lines.push(line.slice(position + Math.min(indent, fence.indent)))
      continue
    }
    if (fence) leaf = undefined
    fence = undefined
    read()
    if (leaf?.type !== 'code') gap = []
  }
  return root.children
}
