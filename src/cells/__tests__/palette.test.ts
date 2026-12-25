// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Item, PaletteRequest } from '../api'
import { filter } from '../filter'
import { palette } from '../palette'
import { linesOf, samples } from './lines'

const labels = (...names: string[]): Item[] => names.map((label) => ({ id: label, label }))

describe('filter', () => {
  // The items are from the worst match to the best.
  it.each([
    [
      'the start, then a word, then inside, then letters in order',
      'pe',
      ['Parsley seeds', 'Grapes', 'Sweet peas', 'Peas'],
    ],
    ['a word starts after a sign', 'bed', ['seedbed', 'seed-bed', 'bed']],
    ['a word of the query with a sign', 'seed-b', ['a seed-bed', 'seed-bed']],
    ['upper and lower case are the same', 'ÉCLAIR', ['un éclair', 'éclair']],
    [
      'the ranks of several words add up',
      'pea seed',
      ['Repeat seed', 'Sweet pea seed', 'Pea seed'],
    ],
    ['wide characters', '文', ['中文', '文中']],
    ['a sigma at the end of a word', 'Σ', ['ΟΣ', 'ΟΔΟΣ ΣΟΦΙΑΣ', 'σοφία']],
    ['one letter that is two in upper case', 'strasse', ['Hauptstraße', 'Lange Straße', 'Straße']],
    ['a capital letter without a pair of its own', 'ß', ['STRAẞE', 'ẞ']],
  ])('%s', (_, query, worstFirst) => {
    expect(filter({ query, items: labels(...worstFirst) })).toEqual(worstFirst.toReversed())
  })

  it('keeps the given order of equal items', () => {
    const names = ['Peas in the shade', 'Peas', 'Pears']
    expect(filter({ query: 'pea', items: labels(...names) })).toEqual(names)
    expect(filter({ query: ' \t\u3000', items: labels(...names) })).toEqual(names)
  })

  it('leaves out what does not have every word', () => {
    const items = labels('Peas', 'Red peas', 'Red beet')
    expect(filter({ query: 'red  pea red', items })).toEqual(['Red peas'])
    expect(filter({ query: 'aep', items })).toEqual([])
    expect(filter({ query: '-', items })).toEqual([])
    expect(filter({ query: '.*', items })).toEqual([])
  })

  it('counts the first 200 units of a query, and no half character', () => {
    const items = labels('a'.repeat(199))
    expect(filter({ query: `${'a'.repeat(199)}👍`, items })).toHaveLength(1)
    expect(filter({ query: `${'a'.repeat(198)}b`, items })).toEqual([])
    expect(filter({ query: `${'a '.repeat(100)}b`, items })).toHaveLength(1)
  })

  it('keeps groups together, the one with the best match first', () => {
    const items = [
      { id: '1', label: 'Sweet peas', group: 'Seeds' },
      { id: '2', label: 'Rake' },
      { id: '3', label: 'Beans', group: 'Seeds' },
      { id: '4', label: 'Pea net', group: 'Tools' },
      { id: '5', label: 'Pea sticks' },
      { id: '6', label: 'Peas', group: 'Seeds' },
    ]
    expect(filter({ query: '', items })).toEqual(['1', '3', '6', '2', '5', '4'])
    expect(filter({ query: 'peas', items })).toEqual(['6', '1', '5'])
    expect(filter({ query: 'pea', items: items.slice(0, 5) })).toEqual(['4', '5', '1'])
  })

  it('stays fast on long text', () => {
    const start = performance.now()
    const query = Array.from({ length: 18 }, (_, index) => `${'a'.repeat(index)}b`).join(' ')
    filter({ query, items: labels(`${'a'.repeat(49_000)}b`) })
    filter({ query, items: labels(...Array.from({ length: 5_000 }, () => 'aaaaaaaaab')) })
    expect(performance.now() - start).toBeLessThan(10_000)
  })
})

const items: Item[] = [
  { id: 'peas', label: 'Peas', hint: 'March', group: 'Seeds' },
  { id: 'beans', label: 'Beans', group: 'Seeds' },
  { id: 'rake', label: 'Rake', group: 'Tools' },
  { id: 'help', label: 'Help', hint: '?' },
]
const draw = (request: Partial<PaletteRequest>) =>
  linesOf(palette({ query: '', items, width: 16, height: 20, ...request }))

describe('palette', () => {
  it('draws the query and the items', () => {
    expect(
      palette({ query: 'pe', items, active: 'peas', width: 16, height: 9, click: 'item:' }),
    ).toEqual({
      type: 'col',
      height: 3,
      width: 16,
      children: [
        {
          type: 'row',
          height: 1,
          width: 16,
          children: [
            { type: 'text', text: '› ', variable: 'chrome', width: 2 },
            { type: 'text', text: 'pe', width: 2 },
            { type: 'text', text: ' ', variable: 'cursor' },
          ],
        },
        {
          type: 'row',
          height: 1,
          width: 16,
          variable: 'chrome',
          children: [{ type: 'text', text: 'Seeds' }],
        },
        {
          type: 'row',
          height: 1,
          width: 16,
          variable: 'cursor',
          click: 'item:peas',
          children: [
            { type: 'text', text: 'Peas', width: 11 },
            { type: 'text', text: 'March' },
          ],
        },
      ],
    })
  })

  it('draws titles above groups, and an empty row before items without one', () => {
    expect(draw({})).toEqual([
      '›  ',
      'Seeds',
      'Peas       March',
      'Beans',
      'Tools',
      'Rake',
      '',
      'Help           ?',
    ])
    expect(draw({ items: items.slice(2).reverse() }).slice(1)).toEqual([
      'Help           ?',
      'Tools',
      'Rake',
    ])
  })

  it.each([
    [undefined, '› ▮Find a seed'],
    [false, '› Find a seed'],
  ])('shows the placeholder when focused is %s', (focused, expected) => {
    const { children } = palette({
      query: '',
      items: [],
      width: 16,
      height: 1,
      placeholder: 'Find a seed',
      ...(focused !== undefined && { focused }),
    })
    const text = children[0]?.children.map(({ text, variable }) =>
      variable === 'cursor' ? '▮' : text,
    )
    expect(text?.join('')).toBe(expected)
    expect(children[0]?.children.at(-1)?.variable).toBe('muted')
  })

  it.each([
    ['tomatoes', 9, '› …atoes '],
    ['tomatoes', 11, '› tomatoes '],
    ['中文字', 8, '› …文字 '],
    ['中文字', 7, '› …字 '],
    ['tomatoes', 4, '› … '],
    ['tomatoes', 3, '…s '],
    ['tomatoes', 2, '… '],
    ['tomatoes', 1, ' '],
    ['a'.repeat(70_000), 9, '› …aaaaa '],
  ])('shows the end of the query %.10s in %i cells', (query, width, expected) => {
    expect(draw({ query, width })[0]).toBe(expected)
  })

  it('shares a narrow row between the label and the hint', () => {
    const long = [{ id: 'a', label: 'Tomatoes', hint: 'In the greenhouse' }]
    expect(draw({ items: long, width: 20 })[1]).toBe('Tomatoes  In the gr…')
    expect(draw({ items: long, width: 10 })[1]).toBe('Tom…   In…')
    expect(draw({ items: long, width: 3 })[1]).toBe('To…')
  })

  it('says that nothing matches', () => {
    const node = palette({
      query: 'x',
      items,
      width: 9,
      height: 3,
      empty: 'No such thing',
      click: '',
    })
    expect(linesOf(node)).toEqual(['› x ', 'No such…'])
    expect(node.children[1]?.variable).toBe('muted')
    expect(node.children[1]).not.toHaveProperty('click')
    expect(draw({ query: 'x' })).toHaveLength(1)
    expect(draw({ query: 'x', empty: 'Nothing', height: 1 })).toHaveLength(1)
  })

  it('scrolls with the active item, below the title of its group', () => {
    const many = Array.from({ length: 20 }, (_, index) => ({
      id: `${index}`,
      label: `Pea ${index}`,
      group: index < 10 ? 'Early' : 'Late',
    }))
    const show = (active: string, height: number) =>
      draw({ items: many, active, height, width: 10 }).slice(1)
    expect(show('5', 5)).toEqual(['Early    ↑', 'Pea 4', 'Pea 5', 'Pea 6    ↓'])
    expect(show('0', 3)).toEqual(['Early', 'Pea 0    ↓'])
    expect(show('10', 5)).toEqual(['Pea 9    ↑', 'Late', 'Pea 10', 'Pea 11   ↓'])
    expect(show('19', 3)).toEqual(['Late     ↑', 'Pea 19'])
    expect(show('5', 2)).toEqual(['Pea 5    ↕'])
    expect(show('5', 1)).toEqual([])
  })

  it.each([
    [undefined, 'Pea      ↓'],
    ['rake', 'Rake     ↕'],
    ['stale', 'Pea      ↓'],
  ])('shows an item and no titles in one row when active is %s', (active, expected) => {
    const grouped = [
      { id: 'pea', label: 'Pea', group: 'Seeds' },
      { id: 'rake', label: 'Rake' },
      { id: 'hoe', label: 'Hoe', group: 'Tools' },
    ]
    const request = { items: grouped, width: 10, height: 2, ...(active && { active }) }
    expect(draw(request).slice(1)).toEqual([expected])
  })

  it('makes only items clickable, and marks only the first one with the id', () => {
    const twice = [...items, { id: 'peas', label: 'More peas' }]
    const { children } = palette({
      query: '',
      items: twice,
      active: 'peas',
      focused: false,
      width: 9,
      height: 20,
      click: '',
    })
    expect(children.map(({ click }) => click ?? '-').join(' ')).toBe(
      '- - peas beans - rake - help peas',
    )
    expect(children.filter(({ variable }) => variable === 'strong')).toHaveLength(1)
    expect(children[2]?.variable).toBe('strong')
  })

  it('draws at most 1,000 rows', () => {
    const many = Array.from({ length: 1_500 }, (_, index) => ({
      id: `${index}`,
      label: `${index}`,
    }))
    expect(draw({ items: many, height: 2 ** 53 - 1, width: 2 ** 9 })).toHaveLength(1_000)
  })

  it('has the order of filter', () => {
    const many = items.flatMap((item, index) => [
      item,
      { ...item, id: `${index}`, label: `More ${item.label}` },
    ])
    for (const query of ['', 'e', 'p', 'pea', 'more e', 'x', 'r k']) {
      const { children } = palette({ query, items: many, width: 20, height: 50, click: '' })
      expect(children.flatMap(({ click }) => click ?? [])).toEqual(filter({ query, items: many }))
    }
  })

  it('fits in every size, and shows the active item', () => {
    const many = samples.map((label, index) => ({
      id: `${index}`,
      label,
      hint: samples.at(-index) ?? '',
      ...(index % 4 > 0 && { group: samples[index % 4] ?? '' }),
    }))
    for (let width = 1; width <= 12; width++)
      for (let height = 1; height <= 12; height++)
        for (const query of ['', ...samples])
          for (const id of filter({ query, items: many })) {
            const node = palette({
              query,
              items: many,
              active: id,
              width,
              height,
              placeholder: '中文',
              click: 'a',
            })
            expect(linesOf(node).length).toBeLessThanOrEqual(height)
            const marked = node.children.filter(({ variable }) => variable === 'cursor')
            expect(marked.map(({ click }) => click)).toEqual(height > 1 ? [`a${id}`] : [])
          }
  })
})
