// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { TableRequest } from '../api'
import { table } from '../table'
import { linesOf, samples } from './lines'

const beds = [
  { id: 'n', cells: ['North', '12'] },
  { id: 's', cells: ['South', '3'] },
  { id: 'e', cells: ['East', '107'] },
]
const columns: TableRequest['columns'] = [{ title: 'Bed' }, { title: 'Peas', align: 'end' }]
const draw = (request: Partial<TableRequest>) =>
  linesOf(table({ columns, rows: beds, width: 11, ...request }))
const numbered = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: `${index}`, cells: [`Bed ${index}`] }))

describe('table', () => {
  it('draws a head and rows', () => {
    expect(table({ columns, rows: beds.slice(0, 1), width: 20, click: 'bed:' })).toEqual({
      type: 'col',
      height: 2,
      width: 20,
      children: [
        {
          type: 'row',
          height: 1,
          width: 20,
          variable: 'chrome',
          children: [
            { type: 'text', text: 'Bed', width: 7 },
            { type: 'text', text: 'Peas' },
          ],
        },
        {
          type: 'row',
          height: 1,
          width: 20,
          click: 'bed:n',
          children: [
            { type: 'text', text: 'North', width: 9 },
            { type: 'text', text: '12' },
          ],
        },
      ],
    })
    expect(draw({})).toEqual(['Bed    Peas', 'North    12', 'South     3', 'East    107'])
  })

  it.each([
    ['the widest column shrinks first', [{}, {}], 8, ['Tom…  ab']],
    ['columns of the same size shrink together', [{}, {}, {}], 10, ['T…  ab  T…']],
    ['columns at the end go when there is no cell for them', [{}, {}, {}], 6, ['T…  ab']],
    ['one column stays', [{}, {}], 1, ['…']],
    ['a fixed width is exact', [{ width: 4 }, { width: 5 }, {}], 30, ['Tom…  ab     Tomatoes']],
    ['fixed widths shrink last', [{ width: 5 }, {}, {}], 11, ['Toma…  …  …']],
    ['fixed widths shrink too', [{ width: 9 }, { width: 9 }], 8, ['To…  ab']],
    ['a grown column takes what is left', [{ grow: true }, {}], 14, ['Tomatoes    ab']],
    [
      'grown columns share it',
      [{ grow: true }, { grow: true }, {}],
      27,
      ['Tomatoes     ab    Tomatoes'],
    ],
    ['a fixed column does not grow', [{ grow: true, width: 8 }, {}], 14, ['Tomatoes  ab']],
    ['text at the end', [{ width: 10, align: 'end' }, {}], 14, ['  Tomatoes  ab']],
    ['cut text at the end', [{ width: 2, align: 'end' }, {}], 14, ['T…  ab']],
  ] satisfies [
    string,
    TableRequest['columns'],
    number,
    string[],
  ][])('%s', (_, given, width, expected) => {
    const rows = [{ id: 'a', cells: ['Tomatoes', 'ab', 'Tomatoes'] }]
    expect(draw({ columns: given, rows, width })).toEqual(expected)
  })

  it('aligns wide text by its cells', () => {
    const rows = ['中文字', 'ab'].map((text) => ({ id: text, cells: [text] }))
    expect(draw({ columns: [{ align: 'end' }], rows, width: 9 })).toEqual(['中文字', '    ab'])
    expect(draw({ columns: [{ align: 'end' }], rows, width: 4 })).toEqual([' 中…', '  ab'])
  })

  it('keeps the columns still while it scrolls', () => {
    const rows = [...numbered(9), { id: 'long', cells: ['A long name', '1'] }]
    const [first] = draw({ rows, width: 30, height: 3, top: 0 })
    expect(first).toBe('Bed          Peas')
  })

  it('fills missing cells and ignores extra ones', () => {
    const rows = [
      { id: 'a', cells: [] },
      { id: 'b', cells: ['North', '1', 'more'] },
    ]
    expect(draw({ rows })).toEqual(['Bed    Peas', '', 'North     1'])
  })

  it.each([
    [undefined, 'cursor'],
    [false, 'strong'],
  ] as const)('marks the whole active row when focused is %s', (focused, variable) => {
    const { children } = table({
      columns,
      rows: [
        beds[0],
        { id: 's', cells: ['South', { text: '3', variable: 'danger' }] },
        beds[1],
      ].flatMap((row) => row ?? []),
      width: 11,
      height: 3,
      active: 's',
      ...(focused !== undefined && { focused }),
    })
    const [, , active] = children
    expect(active?.variable).toBe(variable)
    expect(active?.children.some((child) => 'variable' in child)).toBe(false)
    expect(children[1]?.variable).toBeUndefined()
  })

  it('gives cells their role, and marks only the first row with an id that is there twice', () => {
    const cells = ['a', { text: 'b', variable: 'danger' as const }]
    const rows = [1, 2].map(() => ({ id: 'a', cells }))
    const { children } = table({ columns: [{}, {}], rows, width: 9, active: 'a' })
    expect(children.map(({ variable }) => variable)).toEqual(['cursor', undefined])
    expect(children[1]?.children.map(({ variable }) => variable)).toEqual([undefined, 'danger'])
    const none = table({ columns: [{}, {}], rows, width: 9, active: 'b' })
    expect(none.children.some(({ variable }) => variable)).toBe(false)
  })

  it('scrolls under its head', () => {
    const rows = numbered(20)
    const one = { rows, columns: [{ title: 'Bed' }] }
    expect(draw({ ...one, height: 4, active: '10' })).toEqual([
      'Bed',
      'Bed 9     ↑',
      'Bed 10',
      'Bed 11    ↓',
    ])
    expect(draw({ ...one, height: 3, top: 99, active: '0' }).slice(1)).toEqual([
      'Bed 18    ↑',
      'Bed 19',
    ])
    expect(draw({ ...one, height: 1, active: '10' })).toEqual(['Bed 10    ↕'])
  })

  it('draws at most 1,000 rows', () => {
    const rows = numbered(1_500)
    for (const request of [{}, { height: 2 ** 53 - 1 }]) {
      const lines = draw({ rows, columns: [{}], active: '1200', ...request })
      expect(lines).toHaveLength(1_000)
      expect(lines).toContain('Bed 1200')
    }
  })

  it('says that it is empty', () => {
    const none = { rows: [], empty: 'No beds yet' }
    expect(draw(none)).toEqual(['Bed  Peas', 'No beds yet'])
    expect(draw({ ...none, height: 1, width: 5 })).toEqual(['No b…'])
    const { children } = table({ columns, width: 11, ...none, click: 'bed:' })
    expect(children[1]).toMatchObject({ variable: 'muted' })
    expect(children[1]).not.toHaveProperty('click')
    expect(draw({ rows: [] })).toEqual(['Bed  Peas'])
    expect(draw({ rows: [], height: 1 })).toEqual(['Bed  Peas'])
    expect(draw({ rows: [], columns: [{}] })).toEqual([])
  })

  it('has no head without a title', () => {
    expect(draw({ columns: [{}, { title: '' }], width: 10 })[0]).toBe('North  12')
  })

  it('fits in every size, and shows the active row', () => {
    const rows = samples.map((text, index) => ({
      id: `${index}`,
      cells: [text, samples.at(-index) ?? '', { text }],
    }))
    const given: TableRequest['columns'][] = [
      [{ title: '中文' }, { align: 'end' }, { grow: true }],
      [{ width: 3, align: 'end' }, { width: 2 ** 53 - 1 }, {}],
      [{ grow: true, align: 'end' }],
    ]
    for (let width = 1; width <= 12; width++)
      for (let height = 1; height <= 12; height++)
        for (const columns of given)
          for (const { id } of rows) {
            const node = table({ columns, rows, width, height, active: id, click: 'a' })
            expect(linesOf(node).length).toBeLessThanOrEqual(height)
            const marked = node.children.filter(({ variable }) => variable === 'cursor')
            expect(marked.map(({ click }) => click)).toEqual([`a${id}`])
          }
  })

  it('takes the largest width', () => {
    const width = 2 ** 53 - 1
    const given = [{ grow: true }, { align: 'end', grow: true }, { width }] as const
    const { children } = table({ columns: [...given], rows: beds, width, height: width })
    const places = children[0]?.children.map((child) => child.width)
    expect(places?.every((place) => place === undefined || Number.isSafeInteger(place))).toBe(true)
  })
})
