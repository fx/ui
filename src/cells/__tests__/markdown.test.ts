// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Row } from '../api'
import { markdown } from '../markdown'
import { blocksOf } from '../markdown-blocks'
import { clusters, width as widthOf } from '../measure'
import { found } from './commonmark'
import { linesOf, randomFrom } from './lines'

const lines = (text: string, width: number) => linesOf(markdown({ text, width }))
/** The texts with their roles, without the space. */
const looks = ({ children }: Row) =>
  children.filter(({ text }) => text.trim()).map(({ text, variable }) => [text, variable])

const garden = `# Garden *plan*

Water the **tomatoes** in the \`evening\`.

- Beds
  1. North, behind the shed
  2. South
- [x] Sow peas
- [ ] Buy a rake

> A quote
>
> > Another one

---

\`\`\`sh
water
  # twice
\`\`\``

describe('markdown', () => {
  it('draws each kind of block', () => {
    expect(lines(garden, 20)).toEqual([
      'Garden plan',
      '',
      'Water the tomatoes',
      'in the evening.',
      '',
      '• Beds',
      '  1. North, behind',
      '     the shed',
      '  2. South',
      '☑ Sow peas',
      '☐ Buy a rake',
      '',
      '│ A quote',
      '│',
      '│ │ Another one',
      '',
      '─'.repeat(20),
      '',
      'water',
      '  # twice',
    ])
  })

  it('returns a column of rows of the width', () => {
    expect(markdown({ text: 'a [b](https://example.com)\n\n- c', width: 9 })).toEqual({
      type: 'col',
      width: 9,
      height: 3,
      children: [
        {
          type: 'row',
          height: 1,
          width: 9,
          children: [
            { type: 'text', text: 'a ', width: 2 },
            { type: 'text', text: 'b', variable: 'strong', href: 'https://example.com/' },
          ],
        },
        { type: 'row', height: 1, width: 9, children: [] },
        {
          type: 'row',
          height: 1,
          width: 9,
          children: [
            { type: 'text', text: '•', variable: 'marker', width: 2 },
            { type: 'text', text: 'c' },
          ],
        },
      ],
    })
    expect(markdown({ text: ' \n\n', width: 9 })).toEqual({
      type: 'col',
      width: 9,
      height: 0,
      children: [],
    })
  })

  it('names the role of each part', () => {
    const text = `# a \`b\`\n\nc *d* **e** ~~f~~ \`g\`\n\n> 1. h\n\n\`\`\`\ni\n\`\`\`\n\n***\n\nj | k\n-|-\nl | *m*`
    expect(markdown({ text, width: 20 }).children.map(looks)).toEqual([
      [
        ['a ', 'strong'],
        ['b', 'muted'],
      ],
      [],
      [
        ['c ', undefined],
        ['d', 'strong'],
        ['e', 'strong'],
        ['f', 'muted'],
        ['g', 'muted'],
      ],
      [],
      [
        ['│', 'chrome'],
        ['1.', 'marker'],
        ['h', undefined],
      ],
      [],
      [['i', 'muted']],
      [],
      [['─'.repeat(20), 'chrome']],
      [],
      [
        ['j', 'chrome'],
        ['k', 'chrome'],
      ],
      [
        ['l', undefined],
        ['m', 'strong'],
      ],
    ])
  })

  it.each([
    ['a loose list', '- a\n\n- b\n  - c', 9, ['• a', '', '• b', '', '  • c']],
    ['signs on one line', '- 1. > a\n     > b', 12, ['• 1. │ a b']],
    ['empty items', '-\n- a\n-', 9, ['•', '• a', '•']],
    ['numbers that line up', '9. a\n1. b', 9, [' 9. a', '10. b']],
    ['a number with a box', '1) [X] a bcd', 8, ['1) ☑ a', '     bcd']],
    ['a box with nothing after it', '- [x]', 9, ['• [x]']],
    ['a box above its text', '- [x]\n  task', 9, ['☑ task']],
    ['a box and spaces above its text', '1. [ ]  \n   a  \n   b', 9, ['1. ☐ a', '     b']],
    ['a box above a list', '- [ ]\n  - nested', 12, ['• [ ]', '  • nested']],
    ['a box with a hard break', '- [x] a\\\n  b', 9, ['☑ a', '  b']],
    ['two lists', '- a\n+ b', 9, ['• a', '', '• b']],
    ['a hard break', 'a  \nb\\\nc', 9, ['a', 'b', 'c']],
    ['a list with no space for its sign', '- pea\n- a', 4, ['pea', 'a']],
    ['a quote with no space for its sign', '> pea', 4, ['pea']],
    ['tabs in code', '```\n\ta\tb\n```', 9, ['    a b']],
    ['long code', '    water the', 5, ['water', 'the']],
    ['empty code', '```\n```\n\na', 9, ['', '', 'a']],
  ])('draws %s', (_, text, width, expected) => {
    // A sign beside text ends in space, which has no node of its own.
    expect(lines(text, width).map((line) => line.trimEnd())).toEqual(expected)
  })

  const table = 'Bed | Plants | N\n:-: | --- | --:\nNorth | Peas and beans | 12\nA | 中文 |'
  it.each([
    [40, [' Bed   Plants           N', 'North  Peas and beans  12', '  A    中文']],
    [18, [' Bed   Plants    N', 'North  Peas     12', '       and', '       beans', '  A    中文']],
    [12, ['Bed | Plants', '| N', 'North | Peas', 'and beans |', '12', 'A | 中文']],
  ])('draws a table in %i cells', (width, expected) => {
    expect(lines(table, width).map((line) => line.trimEnd())).toEqual(expected)
  })

  it('keeps a character whole when a style starts in it', () => {
    const text = 'e**\u0301a** 👍`🏽`b `\u200d`'
    const row = markdown({ text, width: 20 }).children[0]
    expect(row?.children.map(({ text }) => text).join('')).toBe('e\u0301a 👍🏽b \u200d')
    const known = new Set(clusters('e\u0301a 👍🏽b \u200d'))
    for (const { text } of row?.children ?? [])
      for (const cluster of clusters(text)) expect(known).toContain(cluster)
  })

  it('draws every character with the look of its source', () => {
    const letters = ['a', '中', '文', 'e\u0301', '\u0301', '한', 'क्', 'षि']
    const others = ['👍', '🏽', '👨‍👩‍👧', '\u200d', '👧', '🇵', '🇱', '-', '、', '𐄀']
    const looks = [
      { start: '', end: '' },
      { start: '`', end: '`', variable: 'muted' },
      { start: '[', end: '](https://a.example/)', variable: 'strong', href: 'https://a.example/' },
      { start: '[', end: '](https://b.example/)', variable: 'strong', href: 'https://b.example/' },
      { start: '*', end: '*', variable: 'strong' },
    ]
    const places = [
      { start: '', end: '', row: 0, variable: undefined },
      { start: '# ', end: '', row: 0, variable: 'strong' },
      { start: '| ', end: ' |\n| - |', row: 0, variable: 'chrome' },
      { start: '| a |\n| - |\n| ', end: ' |', row: 1, variable: undefined },
    ]
    const random = randomFrom(4)
    const pick = <Item>(items: Item[]) => items[random(items.length)] as Item
    for (let count = 0; count < 1_500; count++) {
      let source = ''
      let shown = ''
      const units: string[] = []
      const place = pick(places)
      let before = looks[0]
      for (let left = 1 + random(6); left > 0; left--) {
        const look = pick(looks)
        // Marks beside each other would be one row of them.
        if (look === before && look.start !== '[') continue
        const from = look.start === '*' ? letters : [...letters, ...others]
        const text = Array.from({ length: 1 + random(3) }, () => pick(from)).join('')
        const { start, end, href, variable = place.variable } = look
        source += start + text + end
        shown += text
        for (let index = 0; index < text.length; index++) units.push(`${variable} ${href}`)
        before = look
      }
      if (shown === '') continue
      let position = 0
      for (const cluster of clusters(shown)) {
        units.fill(units[position] ?? '', position, position + cluster.length)
        position += cluster.length
      }
      const text = place.start + source + place.end
      for (const width of [2, 5, 90]) {
        // The cells above it take one row.
        const pieces = markdown({ text, width })
          .children.slice(place.row)
          .flatMap((row) => row.children)
        expect(pieces.map((piece) => piece.text).join(''), text).toBe(shown)
        const found = pieces.flatMap(({ text, variable, href }) =>
          Array.from({ length: text.length }, () => `${variable} ${href}`),
        )
        expect(found, JSON.stringify(text)).toEqual(units)
      }
    }
  })

  it.each([
    '中[a](https://a.com)文',
    '# 中[a](https://a.com)文',
    '中[a](https://a.com)文\n-',
  ])('makes only the text of a link clickable in %j', (text) => {
    const row = markdown({ text, width: 20 }).children[0]
    expect(row?.children.map(({ text, href }) => [text, href])).toEqual([
      ['中', undefined],
      ['a', 'https://a.com/'],
      ['文', undefined],
    ])
  })

  it('leaves the space beside a link in a table out of it', () => {
    const text = '[a](https://a.com) | b\n-|-\nlong | c'
    const row = markdown({ text, width: 20 }).children[0]
    expect(row?.children).toEqual([
      { type: 'text', text: 'a', variable: 'strong', href: 'https://a.com/', width: 1 },
      { type: 'text', text: '', width: 5 },
      { type: 'text', text: 'b', variable: 'chrome' },
    ])
  })

  it('makes every link as wide as its text', () => {
    const link = '](https://a.example/)'
    const parts = [
      ...[
        `[a${link}`,
        `[pea ${link}`,
        `[one two three${link}`,
        `[中文${link}`,
        `[👍🏽 e\u0301${link}`,
      ],
      ...[`*[b${link}*`, `[\u200d${link}`, 'https://b.example', 'a', 'long words', '中', ' ', ' '],
    ]
    const random = randomFrom(5)
    const some = () => Array.from({ length: random(5) }, () => parts[random(parts.length)]).join('')
    const signs = [':--', ':-:', '--:']
    let links = 0
    for (let count = 0; count < 60; count++) {
      const line = () => `| ${some()} | ${some()} | ${some()} |`
      const table = [line(), `|${signs.map(() => signs[random(3)]).join('|')}|`, line(), line()]
      const starts = ['', '# ', '- ', '12. ', '- [x] ', '> ', '> - ']
      const blocks = starts.map((start) => `${start}${some()}\n`)
      const quoted = table.map((row) => `> ${row}`)
      const text = [...blocks, ...table, '', ...quoted].join('\n')
      for (const width of [1, 2, 7, 11, 20, 60]) {
        const node = markdown({ text, width })
        // This compares each link with its place.
        linesOf(node)
        links += node.children.flatMap((row) => row.children.filter(({ href }) => href)).length
      }
    }
    expect(links).toBeGreaterThan(2_000)
  })

  it.each([
    ['[x] \u00a0a', ['☑ \u00a0a']],
    ['[x]\u00a0a', ['• [x]\u00a0a']],
  ])('finds the box in %j', (item, expected) => {
    expect(lines(`- ${item}`, 20)).toEqual(expected)
  })

  it('keeps the columns of a small table that has fewer than three cells for each', () => {
    expect(lines('a|b\n-|-\nx|y', 4)).toEqual(['a  b', 'x  y'])
    expect(lines('a|b\n-|-\nxx|y', 4)).toEqual(['a |', 'b', 'xx |', 'y'])
  })

  it('gives every line of a link its address', () => {
    const { children } = markdown({ text: '[one two](https://example.com/a)', width: 3 })
    expect(children.map((row) => row.children.map(({ href }) => href))).toEqual([
      ['https://example.com/a'],
      ['https://example.com/a'],
    ])
  })

  it('never makes a wider row, and keeps the text', () => {
    const words = [
      'Peas',
      '中文字',
      '👍🏽',
      'e\u0301',
      'क्षि',
      'long-names',
      '*b*',
      '`c d`',
      '~~e~~',
    ]
    const line = (from: number, count: number) =>
      Array.from({ length: count }, (_, index) => words[(from + index * 2) % words.length]).join(
        ' ',
      )
    const text = [
      `# ${line(0, 4)}`,
      line(1, 9),
      `- ${line(2, 4)}\n  1. ${line(3, 5)}\n     > ${line(4, 5)}\n- [x] ${line(5, 3)}`,
      `> ${line(6, 4)}\n> - ${line(7, 4)}`,
      `\`\`\`\n  Peas 中文字 👍🏽\n\n\`\`\``,
      `${line(0, 2)} | ${line(1, 3)} | a\n-|:-:|-:\n${line(2, 4)} | ${line(3, 1)} | ${line(4, 3)}`,
    ].join('\n\n')
    /** What is left without space and signs. */
    const bare = (shown: string) => [...shown.replace(/[\s│•|]|\d\.|☑/g, '')].sort().join('')
    const all = JSON.stringify(found(blocksOf(text)))
    const letters = all.replace(
      /"(?:heading|paragraph|code|quote|list|item|table|start|center|right|[-\d] (?:true|false))"|\[x\]|[*~]\{|[[\]",{}]/g,
      '',
    )
    for (let width = 1; width <= 30; width++) {
      const node = markdown({ text, width })
      const shown = linesOf(node)
      expect(JSON.stringify(node)).not.toContain('undefined')
      for (const row of shown) expect(widthOf(row)).toBeLessThanOrEqual(width)
      if (width > 1) expect(bare(shown.join(''))).toBe(bare(letters))
    }
  })
})
