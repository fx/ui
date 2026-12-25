// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import ts from 'typescript'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Rows } from '../api'

type Provided = Record<string, (call: unknown, request: unknown) => unknown>

const directory = join(import.meta.dirname, '..')
const call = { caller: { marketplace: 'garden', plugin: 'beds' } }
let provided: Provided

const run = (name: string, request: unknown) => provided[name]?.(call, request)

beforeAll(async () => {
  const provide = vi.fn<(functions: Provided) => void>()
  vi.stubGlobal('tx', { provide })
  await import('../index')
  vi.unstubAllGlobals()
  expect(provide).toHaveBeenCalledOnce()
  provided = provide.mock.calls[0]?.[0] ?? {}
})

const tabs = [{ id: 'a', label: 'One' }]
const hints = [{ key: 'Esc', label: 'close' }]
const columns = [{ title: 'Bed' }]
const rows = [{ id: 'a', cells: ['North'] }]
const items = [{ id: 'a', label: 'Peas' }]
const many = <Entry>(count: number, entry: Entry) => Array.from({ length: count }, () => entry)

describe('the provided functions', () => {
  it('are those of the public types', () => {
    expect(Object.keys(provided)).toEqual([
      'tabs',
      'wrap',
      'keyHints',
      'table',
      'filter',
      'palette',
      'markdown',
    ])
  })

  it.each([
    ['tabs', { tabs, active: 'a', width: 9, focused: false, click: 'tab:' }],
    ['tabs', { tabs: [{ id: 'a\nb', label: '\ud83d' }], click: 'tab:' }],
    ['tabs', { tabs: [] }],
    ['wrap', { text: 'a\ud83d b', width: 1, rows: 1 }],
    ['wrap', { text: '', width: 1 }],
    [
      'keyHints',
      { hints: [{ ...hints[0], id: 'close', label: '\ud83d' }], width: 3, rows: 1, click: 'key:' },
    ],
    ['keyHints', { hints }],
    [
      'table',
      {
        columns: [
          { align: 'end', grow: true },
          { title: '\ud83d', width: 2 },
        ],
        rows: many(9, { id: 'a\nb', cells: ['\ud83d', { text: 'b\ud83d', variable: 'danger' }] }),
        width: 5,
        height: 4,
        top: 0,
        active: 'a\nb',
        focused: false,
        click: 'bed:',
      },
    ],
    ['table', { columns: [], rows: [], width: 1, empty: '\ud83d' }],
    ['filter', { query: '\ud83d', items: [{ id: 'a', label: '\ud83d' }] }],
    [
      'palette',
      {
        query: `${'👍'.repeat(600)}a`,
        items: many(9, { id: 'a', label: '\ud83d', hint: '\ud83d', group: '\ud83d' }),
        width: 1,
        height: 4,
      },
    ],
    ['palette', { query: '👍\ud83d', items: [], width: 9, height: 2, empty: '\ud83d' }],
    ['markdown', { text: '# \ud83d\n- `\ud83d`\n\na|\ud83d\n-|-\n*\udc4d*|&#xd83d;', width: 7 }],
    ['markdown', { text: '- [\ud83d](https://example.com/\ud83d)', width: 1 }],
    ['markdown', { text: '', width: 1 }],
    [
      'palette',
      {
        query: '',
        items: many(9, { id: 'a', label: '\ud83d', hint: '\ud83d', group: '\ud83d' }),
        active: 'a',
        focused: false,
        width: 20,
        height: 4,
        placeholder: '\ud83d',
        click: 'item:',
      },
    ],
  ])('%s returns data that tx takes', (name, request) => {
    const visit = (value: unknown): void => {
      if (typeof value === 'string') expect(value).not.toMatch(/\p{Surrogate}/u)
      else if (typeof value === 'number')
        expect(Number.isInteger(value) && !Object.is(value, -0)).toBe(true)
      else if (typeof value === 'object' && value) Object.values(value).forEach(visit)
      else expect(value).toBeTypeOf('boolean')
    }
    visit(run(name, request))
  })

  it('ignore members that they do not know', () => {
    const extra = { colour: 1 }
    expect(run('tabs', { tabs: [{ ...tabs[0], ...extra }], ...extra })).toEqual(
      run('tabs', { tabs }),
    )
  })

  it.each([
    ['tabs', undefined, 'the request must be an object'],
    ['wrap', 'text', 'the request must be an object'],
    ['keyHints', null, 'the request must be an object'],
    ['tabs', {}, 'tabs must be a list'],
    ['tabs', { tabs: [null] }, 'tabs[0] must be an object'],
    ['tabs', Object.assign([], { tabs }), 'the request must be an object'],
    ['tabs', { tabs: [Object.assign([], tabs[0])] }, 'tabs[0] must be an object'],
    [
      'table',
      { columns, rows: [{ id: 'a', cells: [Object.assign([], { text: '' })] }], width: 9 },
      'rows[0].cells[0] must be an object',
    ],
    ['tabs', { tabs: [...tabs, { id: 'b' }] }, 'tabs[1].label must be text'],
    ['tabs', { tabs: [{ id: 1, label: '' }] }, 'tabs[0].id must be text'],
    ['tabs', { tabs, active: 1 }, 'active must be text'],
    ['tabs', { tabs, width: 0 }, 'width must be a whole number above 0'],
    ['tabs', { tabs, width: 1.5 }, 'width must be a whole number above 0'],
    ['tabs', { tabs, width: null }, 'width must be a whole number above 0'],
    ['tabs', { tabs, focused: 'yes' }, 'focused must be true or false'],
    ['tabs', { tabs, click: true }, 'click must be text'],
    [
      'tabs',
      { tabs: [{ id: '', label: '' }], click: 'a' },
      'tabs[0].id must be text that is not empty',
    ],
    [
      'tabs',
      { tabs: [{ id: '', label: '' }], active: '' },
      'tabs[0].id must be text that is not empty',
    ],
    ['wrap', { width: 1 }, 'text must be text'],
    ['wrap', { text: '' }, 'width must be a whole number above 0'],
    ['wrap', { text: '', width: 1, rows: -1 }, 'rows must be a whole number above 0'],
    [
      'wrap',
      { text: 'a'.repeat(50_001), width: 1 },
      'text must be at most 50,000 UTF-16 units long',
    ],
    ['keyHints', { hints: 'Esc' }, 'hints must be a list'],
    ['keyHints', { hints: [{ key: 'Esc' }] }, 'hints[0].label must be text'],
    ['keyHints', { hints: [{ ...hints[0], id: 1 }] }, 'hints[0].id must be text'],
    [
      'keyHints',
      { hints: [{ ...hints[0], id: '' }], click: 'a' },
      'hints[0].id must be text that is not empty',
    ],
    ['keyHints', { hints, rows: '1' }, 'rows must be a whole number above 0'],
    ['table', { columns, rows: {}, width: 9 }, 'rows must be a list'],
    ['table', { columns, rows }, 'width must be a whole number above 0'],
    ['table', { columns, rows, width: 9, top: -1 }, 'top must be a whole number, 0 or more'],
    ['table', { columns: [1], rows, width: 9 }, 'columns[0] must be an object'],
    [
      'table',
      { columns: [...columns, { align: 'left' }], rows, width: 9 },
      'columns[1].align must be start or end',
    ],
    ['table', { columns, rows: [{ id: 'a' }], width: 9 }, 'rows[0].cells must be a list'],
    [
      'table',
      { columns, rows: [{ id: '', cells: [] }], width: 9, click: '' },
      'rows[0].id must be text that is not empty',
    ],
    [
      'table',
      { columns, rows: [...rows, { id: 'b', cells: ['', 1] }], width: 9 },
      'rows[1].cells[1] must be an object',
    ],
    [
      'table',
      { columns, rows: [{ id: 'a', cells: [{ text: '', variable: 'toString' }] }], width: 9 },
      'rows[0].cells[0].variable must be a role of the theme',
    ],
    ['filter', { items }, 'query must be text'],
    ['filter', { query: '', items: [{ id: 'a' }] }, 'items[0].label must be text'],
    [
      'filter',
      { query: '', items: [{ id: '', label: '' }] },
      'items[0].id must be text that is not empty',
    ],
    [
      'palette',
      { query: '', items: [{ ...items[0], hint: 1 }], width: 9, height: 1 },
      'items[0].hint must be text',
    ],
    ['palette', { query: '', items, width: 9 }, 'height must be a whole number above 0'],
    ['markdown', { width: 9 }, 'text must be text'],
    ['markdown', { text: '' }, 'width must be a whole number above 0'],
    [
      'markdown',
      { text: 'a'.repeat(20_001), width: 9 },
      'text must be at most 20,000 UTF-16 units long',
    ],
  ])('%s refuses %j', (name, request, message) => {
    expect(() => run(name, request)).toThrow(new Error(`${name}: ${message}`))
  })

  it('take an empty id that nothing needs, and the longest text', () => {
    expect(() => run('tabs', { tabs: [{ id: '', label: '' }] })).not.toThrow()
    expect(() => run('keyHints', { hints: [{ ...hints[0], id: '' }] })).not.toThrow()
    expect(() => run('wrap', { text: 'a'.repeat(50_000), width: 9 })).not.toThrow()
    expect(() => run('table', { columns, rows: [{ id: '', cells: [] }], width: 9 })).not.toThrow()
    expect(() => run('markdown', { text: 'a'.repeat(20_000), width: 9 })).not.toThrow()
  })

  const tooLong = 'the texts together must be at most 50,000 UTF-16 units long'
  const long = (length: number) => 'a'.repeat(length)
  it.each([
    [
      'table',
      (more: number) => ({ columns, rows: many(5_000 + more, rows[0]), width: 9 }),
      'rows must have at most 5,000 entries',
    ],
    [
      'table',
      (more: number) => ({ columns: many(1_000 + more, {}), rows, width: 9 }),
      'columns must have at most 1,000 entries',
    ],
    [
      'table',
      (more: number) => ({ columns: many(100, {}), rows: many(100 + more, rows[0]), width: 9 }),
      'there must be at most 10,000 cells',
    ],
    [
      'table',
      (more: number) => ({
        columns,
        rows: [{ id: 'a', cells: many(10_000 + more, '') }],
        width: 9,
      }),
      'there must be at most 10,000 cells',
    ],
    [
      'table',
      (more: number) => ({
        columns: [{ title: long(9) }],
        rows: [{ id: 'a', cells: [long(20_000), { text: long(29_990 + more) }] }],
        width: 9,
        empty: 'a',
      }),
      tooLong,
    ],
    [
      'filter',
      (more: number) => ({ query: 'a', items: many(5_000 + more, items[0]) }),
      'items must have at most 5,000 entries',
    ],
    [
      'filter',
      (more: number) => ({
        query: long(60_000),
        items: [{ id: 'a', label: long(49_990), hint: 'a', group: long(9 + more) }],
      }),
      tooLong,
    ],
    [
      'palette',
      (more: number) => ({
        query: long(60_000),
        items: [{ id: 'a', label: long(49_990) }],
        placeholder: long(5),
        empty: long(5 + more),
        width: 9,
        height: 9,
      }),
      tooLong,
    ],
  ])('%s takes a request at a limit, and refuses more: case %#', (name, request, message) => {
    expect(() => run(name, request(0))).not.toThrow()
    expect(() => run(name, request(1))).toThrow(new Error(`${name}: ${message}`))
  })

  it('put the prefix before every click id', () => {
    const request = { columns, rows, width: 9, click: 'bed:', active: 'a' }
    expect(run('table', request)).toMatchObject({ children: [{}, { click: 'bed:a' }] })
    expect(run('palette', { query: '', items, width: 9, height: 9, click: '' })).toMatchObject({
      children: [{}, { click: 'a' }],
    })
    expect(run('tabs', { tabs, click: 'tab:' })).toMatchObject({ children: [{ click: 'tab:a' }] })
    const named = [{ ...hints[0], id: 'a' }, ...hints]
    const drawn = run('keyHints', { hints: named, click: 'key:' }) as Rows
    expect(drawn.children[0]?.children.map(({ click }) => click)).toEqual(['key:a', undefined])
  })

  it.each([
    ['tabs', { tabs: many(1_000, tabs[0]) }],
    ['keyHints', { hints: many(1_000, { ...hints[0], id: 'a' }) }],
    ['table', { columns, rows: many(1_000, rows[0]), width: 9 }],
    ['palette', { query: '', items: many(1_000, items[0]), width: 9, height: 1_000 }],
  ])('%s refuses a click that makes the result too large', (name, request) => {
    const size = (length: number) => {
      const node = run(name, { ...request, click: '中'.repeat(length) })
      return Buffer.byteLength(JSON.stringify(node))
    }
    expect(size(200)).toBeLessThan(1_000_000)
    const message = `${name}: the result is too large, so ask for fewer rows or use shorter ids`
    expect(() => size(340)).toThrow(new Error(message))
    expect(() => size(1_000_000)).toThrow(new Error(message))
  })

  const sizes = ['a', 'é', '中', '👍'].flatMap((character) => {
    const label = `"${character.repeat(9)}`
    const two = [
      { id: 'a', label },
      { id: 'b', label },
    ]
    return [
      { character, name: 'tabs', request: { tabs: two } },
      {
        character,
        name: 'keyHints',
        request: { hints: two.map((hint) => ({ ...hint, key: 'a' })) },
      },
      {
        character,
        name: 'table',
        request: {
          columns: [{ title: label }],
          rows: two.map(({ id }) => ({ id, cells: [label] })),
          width: 30,
        },
      },
      { character, name: 'palette', request: { query: '', items: two, width: 30, height: 9 } },
    ]
  })
  it.each(sizes)('$name counts the bytes of a result with $character', (size) => {
    const bytesWith = (click: string) =>
      Buffer.byteLength(JSON.stringify(run(size.name, { ...size.request, click })))
    /** A prefix of so many bytes. It is there twice, once for each entry. */
    const prefixOf = (bytes: number) => {
      const each = Buffer.byteLength(size.character)
      return size.character.repeat(Math.floor(bytes / each)) + 'a'.repeat(bytes % each)
    }
    const most = Math.floor((1_000_000 - bytesWith('')) / 2)
    expect(bytesWith(prefixOf(most))).toBeGreaterThan(999_997)
    expect(() => bytesWith(prefixOf(most + 1))).toThrow('the result is too large')
  })

  it('markdown refuses text that has too many rows', () => {
    const draw = (count: number) => run('markdown', { text: 'a '.repeat(count), width: 1 })
    expect(draw(5_000)).toMatchObject({ height: 5_000 })
    expect(() => draw(5_001)).toThrow('markdown: the result is too large')
  })

  it('markdown refuses an address that makes the result too large', () => {
    const address = `https://example.com/${'a'.repeat(2_000)}`
    const draw = (width: number) =>
      run('markdown', { text: `[${'a '.repeat(2_000)}](${address})`, width })
    expect(() => draw(20)).not.toThrow()
    const start = performance.now()
    expect(() => draw(1)).toThrow(
      new Error('markdown: the result is too large, so use a larger width or a shorter text'),
    )
    expect(performance.now() - start).toBeLessThan(5_000)
  })

  it('filter refuses ids that make the result too large', () => {
    const found = (length: number) =>
      run('filter', { query: '', items: [{ id: '中'.repeat(length), label: '' }] })
    expect(() => found(333_332)).not.toThrow()
    expect(() => found(333_333)).toThrow('filter: the result is too large')
  })
})

// tx fetches only the directory of the entry, removes the types and runs the rest as it is.
describe('the source', () => {
  const files = readdirSync(directory).filter((name) => name.endsWith('.ts'))
  const read = (name: string) => readFileSync(join(directory, name), 'utf8')

  it.each(files)('%s imports only files beside it, by their full name', (name) => {
    const { importedFiles } = ts.preProcessFile(read(name))
    for (const { fileName } of importedFiles) {
      expect(fileName).toMatch(/^\.\/[\w-]+\.ts$/)
      expect(existsSync(join(directory, dirname(name), fileName))).toBe(true)
    }
  })

  it.each(files)('%s does not use Intl, which tx does not have', (name) => {
    const code = read(name).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    expect(code).not.toMatch(/\bIntl\b|\blocale|toLocale/i)
  })

  it('has public types that need no other file', () => {
    expect(ts.preProcessFile(read('api.ts')).importedFiles).toEqual([])
  })
})
