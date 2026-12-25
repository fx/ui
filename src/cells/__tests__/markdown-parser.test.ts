// @vitest-environment node
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Markdown } from '../../components/ui/markdown'
import { blocksOf } from '../markdown-blocks'
import { inline } from '../markdown-inline'
import { expected, found } from './commonmark'
import { randomFrom } from './lines'

const marks =
  '> |>|- |* |+ |1. |2. |1) |  |   |    |\t|# |## |```|~~~|````|---|===|***|- - -|a|b|[ ] |[x] |pea| #|#'
const blockParts = [
  ...marks.split('|'),
  ...['a | b', '| a |', '|', '--|--', '| - |', '|:-:|', ':-|-:', '\\|', '\n', '\n', '\n', '\n\n'],
  ...['a\n    b | c\n', '\u00a0', '\u3000', '~~~ \u2028a'],
]
const address = 'HTTPS://example.com/a'
const inlineParts = [
  ...'*|*|**|_|_|__|~|~~|`|``|a|b|pea| | |[|]|](|)|![|(|<|>|&amp;|&#65;|&|!|.|"|\\'.split('|'),
  ...["'", '中', '\n', '  \n', '\\\n', `](${address})`, `](${address} "t")`, `<${address}>`],
  ...['\u00a0', '\u2003', '\u3000', '𐄀', '文', '\\*', '&amp', '](a.md)', '](a.md "t")', '[](a)'],
  ...[`](${address}&b\\*;)`, `](${address}\\&amp;&c)`, `](<${address}\u00a0b>)`, '](a\u00a0b)'],
  `[a](${address})`,
]

/** Where the other parser differs from the specification, or the cells do so on purpose. */
const isSpecial = (text: string) =>
  // It lets an empty item, or a number other than 1, start no list after some blocks.
  /(?:[-+*]|\d[.)])[ \t]*$/m.test(text) ||
  / {4}[\s\S]*2\./.test(text) ||
  // Line breaks between a box and its text.
  /\[[ x]\] +\\?\n/.test(text) ||
  // A list that starts with another number than 1 can be the first in a quote or an item.
  /(?:[-+*>]|\d[.)])[ \t]*2\./.test(text) ||
  // It takes the length of what is left of a row of marks, not that of the whole row.
  /[*_]{3}|\*.*\*\*|\*\*.*\*|_.*__|__.*_/s.test(text) ||
  // Strikethrough and emphasis that overlap.
  /~.*[*_].*~|[*_].*~.*[*_]/s.test(text) ||
  // It drops looks, line breaks and the addresses of links from the text of an image.
  /!\[.*(?:[*_~`\n]|\[\])|!\[[^\]]*\[/s.test(text) ||
  // Tabs start some more code in it.
  /\t/.test(text)

describe('the parser of Markdown', () => {
  it.each([
    ['blocks', 1, blockParts],
    ['marks', 2, inlineParts],
    ['both', 3, [...blockParts, ...inlineParts]],
  ])('finds the same as another one in %s', (_, seed, parts) => {
    const random = randomFrom(seed)
    let compared = 0
    while (compared < 4_000) {
      const length = 2 + random(12)
      const text = Array.from({ length }, () => parts[random(parts.length)]).join('')
      if (isSpecial(text)) continue
      compared++
      expect(found(blocksOf(text)), JSON.stringify(text)).toEqual(expected(text))
    }
  })

  it.each([
    'Water\nthe *tomatoes*  \nand\\\npeas',
    '# One #\n## Two ##a\n####### No\n#No\nThree\n===\nFour\nfive\n---',
    '- a\n- b\n\n  c\n- d',
    '- a\n  - b\n\n    c\n- d',
    '- a\n\n- b',
    '- a\n  > b\n  >\n- c',
    '-\n  a\n-\n\n  b',
    '- a\n+ b\n1. c\n2) d',
    '7. a\n9. b',
    'In\n1986. b\n1. c\n- d',
    '-     code\n\n   a',
    '- a\n\n\tb\n\n\t    code',
    '>\t\tcode',
    '-\t\tcode',
    '1.\ta\n\n\tb',
    '- [ ] a\n- [x] b\n- c\n- [y] d\n- [ ]\n1. [x]  e',
    '> a\nb\n> > c\nd\n\n> e',
    '> ```\n> a\n\nb',
    '```sh\n  a\n\n   b\n```\nc',
    '  ```\n    a\n   b\n  ```',
    '~~~\n```\n~~~~',
    '    a\n\n      b\n\nc',
    'a\n    b',
    '***\n* * *\n- - -\n_ _',
    'Bed | Plants\n:-- | --:\nNorth | 12 | x\nSouth\n\\| | `a\\|b`\n\nEnd',
    'a\nb | c\n- | -\nd',
    '| a |\n| :-: |\n> b',
    '|\n|-|',
    '*foo**bar**baz*',
    '*foo**bar*',
    '**foo*',
    '*foo**',
    '**foo **bar baz**',
    'a*b*c a_b_c _a_b_ _(a)_',
    '~a~ ~~b~~ ~~c~ ~~~d~~~ *~~e~~*f',
    '`a` ``b`c`` `` ` `` ` a  ` ` ` `d',
    '`a\nb` \\`c\\` `\\`',
    '[*a](x)* [b [c](y)](z)',
    `[a *b* \`c\`](${address} 'd') ![e *f*](${address}) [![g](${address})](${address})`,
    '[a](<b c>) [a](b(c)d) [a](b (c)) [a](b\\)) [a]( b\n"c" ) [a](b c) [a](b"c") [a](<b)',
    '&amp;&lt;&#x41;&#66;&copy;&nope;&amp &#0; &#xD800; &#1114112;',
    '[*](a&q\\*;) [b](&#38;amp; "c") [b](a&#4\\2;)',
    `[a](${address}&q\\*;) [a](${address}&a\\&amp;)`,
    `[<${address}>](a.md) [![a](${address})](a.md) ![[a](${address})](a.md) [<${address}>]()`,
    `[a [b](${address}) c](${address}) [a](a.md) [b](${address})`,
    'intro\n    a | b\n--- | ---',
    'intro\n   a | b\n--- | ---',
    '- intro\n      a | b\n  --- | ---',
    '- intro\n     a | b\n  --- | ---',
    '> intro\n>     a | b\n> --- | ---',
    '\u00a0\u00a0a\u00a0\n\u00a0\nb\u00a0',
    '# \u00a0a\u00a0#\n# \u00a0\n#\u00a0a\n# a \u00a0',
    '-\u00a0a\n- \u00a0\n1. a\n2. \u00a0b',
    '\u00a0a\u00a0|\u00a0\n-|-\n\u00a0| b\u00a0\n|\u00a0',
    '\u00a0|\n-|',
    '~~~ a\u2028b\nc\n~~~',
    '`\u00a0` ` \u00a0 ` ` \u00a0a `',
    'a\u00a0\t\nb\u00a0  \nc',
    '[a](b\u00a0c) [a](b\u00a0"c") [a](\u00a0) <a:b\u00a0c>',
    'A*𐄀*B A**𐄀**B 𐄀*a*𐄀 a_𐄀b_ 𐄀_a_𐄀 a~𐄀~b',
    '*\u00a0a* *\u3000a* a*\u2003b*',
    '<b>a</b> <a href="*b*"> <a:b> <HTTPS://example.com/*a*>',
  ])('finds the same as another one in %j', (text) => {
    expect(found(blocksOf(text))).toEqual(expected(text))
  })

  const looks = (text: string) =>
    inline(text)
      .map(({ text, variable, href }) =>
        href ? `<${text}|${href}>` : variable ? `${variable}(${text})` : text,
      )
      .join('')

  it.each([
    // Examples 415 to 417 of CommonMark, and what follows from the rule before them.
    ['***foo** bar*', 'strong(foo bar)'],
    ['foo***bar***baz', 'foostrong(bar)baz'],
    ['foo******bar*********baz', 'foostrong(bar)***baz'],
    ['***"*a*', '***"strong(a)'],
    ['https://example.com/a_b_c, a', '<https://example.com/a_b_c|https://example.com/a_b_c>, a'],
    ['(https://example.com/a_(b)).', '(<https://example.com/a_(b)|https://example.com/a_(b)>).'],
    ['**https://example.com**', '<https://example.com|https://example.com/>'],
    ['春天https://example.com。夏天', '春天<https://example.com|https://example.com/>。夏天'],
    ['https://example.com?a&amp;b', '<https://example.com?a&b|https://example.com/?a&b>'],
    ['xhttps://example.com https://', 'xhttps://example.com https://'],
    ['https://bücher.example/*a* b', 'https://bücher.example/*a* b'],
    [
      '[https://example.com/a](https://example.com/b)',
      '<https://example.com/a|https://example.com/b>',
    ],
    ['[see https://example.com/a]', '[see <https://example.com/a|https://example.com/a>]'],
    ['<pea@example.com>', '<pea@example.com|mailto:pea@example.com>'],
    ['[the shed](docs/shed.md)', 'the shed (docs/shed.md)'],
    ['[docs](docs) [a]() ![](b.png)', 'docs a b.png'],
    ['![a *b*](c.png "d")', 'a strong(b) (c.png)'],
    ['[](https://example.com)', '<https://example.com|https://example.com/>'],
    [
      '[a][b] [b]\n[b]: https://example.com',
      '[a][b] [b] [b]: <https://example.com|https://example.com/>',
    ],
    ['~~a *b*~~ *a `b`*', 'muted(a b) strong(a )muted(b)'],
    ['a\u0007&#7;b\ud83d', 'ab\ufffd'],
    [
      '[&#7;](https://a.com)[&#7;](https://b.com)[name](https://c.com)',
      '<https://a.com|https://a.com/><https://b.com|https://b.com/><name|https://c.com/>',
    ],
    [
      '[*&#7;*](https://a.com)[***&#7;***](https://b.com)[name](https://c.com)',
      '<https://a.com|https://a.com/><https://b.com|https://b.com/><name|https://c.com/>',
    ],
    ['![**&nbsp;**](https://a.com/b.png)', '<\u00a0https://a.com/b.png|https://a.com/b.png>'],
    ['[![**&nbsp;**](https://a.com)](https://b.com)', '<\u00a0https://a.com|https://b.com/>'],
    ['[![]()](https://a.com)', '<https://a.com|https://a.com/>'],
    ['[*](https://a.com)', '<*|https://a.com/>'],
    ['[***&#7;*](https://a.com)', '<**|https://a.com/>'],
    ['[&nbsp;](https://a.com)', '<\u00a0https://a.com|https://a.com/>'],
    ['[x](https://example.com/a&q\\*;)', '<x|https://example.com/a&q*;>'],
    ['[https://example.com](docs.md)', 'https://example.com (docs.md)'],
    ['[https://example.com]()', 'https://example.com'],
    ['[a https://example.com b](docs.md)', 'a https://example.com b (docs.md)'],
    ['[<https://example.com>](docs.md)', 'https://example.com (docs.md)'],
    ['[![a](https://example.com)](docs.md)', 'a (docs.md)'],
    [
      '[a [b](https://b.com) c](https://c.com)',
      '[a <b|https://b.com/> c](<https://c.com|https://c.com/>)',
    ],
    // Unicode has them as no space, though JavaScript does.
    ['*\ufeffa* *\u2028a*', 'strong(\ufeffa) strong(\u2028a)'],
  ])('reads %j', (text, expected) => {
    expect(looks(text)).toBe(expected)
  })

  // The other parser wants the digit alone, but the specification goes by the number.
  it.each([
    ['01. item', 'list'],
    ['001) item', 'list'],
    ['00. item', undefined],
    ['010. item', undefined],
    ['02. item', undefined],
    ['01.', undefined],
  ])('lets %j after a paragraph start: %s', (line, type) => {
    const [first, second] = blocksOf(`Intro\n${line}`)
    expect(first).toEqual({ type: 'paragraph', lines: type ? ['Intro'] : ['Intro', line] })
    expect(second?.type).toBe(type)
    if (second?.type === 'list') expect(second.start).toBe(1)
  })

  it.each([
    ["'https://b.com/c','https://d.com'", ['https://b.com/c', 'https://d.com']],
    ['‘https://b.com/c’, ‘https://d.com.’', ['https://b.com/c', 'https://d.com']],
    [
      'Voir https://b.com/L’Équipe et https://b.com/l’été.',
      ['https://b.com/L’Équipe', 'https://b.com/l’été'],
    ],
    [
      "See https://b.com/it's/c and https://b.com/plants'.",
      ["https://b.com/it's/c", 'https://b.com/plants'],
    ],
    ["https://b.com/l'𠮷 https://b.com/c'😀", ["https://b.com/l'𠮷", 'https://b.com/c']],
    [
      '„https://b.com/c“ «https://d.com» ⹂https://e.com⹂',
      ['https://b.com/c', 'https://d.com', 'https://e.com'],
    ],
    ['请打开“https://b.com/c”查看，或https://d.com。', ['https://b.com/c', 'https://d.com']],
    [
      '(see https://b.com/c_(d)), [https://d.com/a[1]]',
      ['https://b.com/c_(d)', 'https://d.com/a[1]'],
    ],
    ['{https://b.com/c} https://d.com/{e}/f', ['https://b.com/c', 'https://d.com/{e}/f']],
    ['{"a":"https://b.com/c","d":"https://e.com"}', ['https://b.com/c', 'https://e.com']],
    [
      'Is it https://b.com/c?! No: https://d.com/?e=f&amp;g=h...',
      ['https://b.com/c', 'https://d.com/?e=f&g=h'],
    ],
    [
      'انظر https://b.com/c، ثم https://d.com؛ أو https://e.com؟',
      ['https://b.com/c', 'https://d.com', 'https://e.com'],
    ],
    ['دیکھیں https://b.com/c۔', ['https://b.com/c']],
    ['देखें https://b.com/c।', ['https://b.com/c']],
    ['&lt;https://b.com/c&gt; &quot;https://d.com&quot;', ['https://b.com/c', 'https://d.com']],
    ['https://b.com/c&nbsp;d', ['https://b.com/c']],
    [
      'https://b.com/water\\_plan and https://d.com/\\_',
      ['https://b.com/water_plan', 'https://d.com/'],
    ],
    [
      '**https://b.com/c**, *https://d.com* and ~~https://e.com~~',
      ['https://b.com/c', 'https://d.com', 'https://e.com'],
    ],
    ['https://b.com/c… https://d.com—or', ['https://b.com/c', 'https://d.com']],
  ])('ends the bare addresses in %j as the component does', (text, expected) => {
    const entities: Record<string, string> = { amp: '&', quot: '"', '#x27': "'" }
    const html = renderToStaticMarkup(createElement(Markdown, null, text))
    const links = Array.from(html.matchAll(/<a [^>]*>([^<]*)</g), ([, link = '']) =>
      link.replace(/&([^;]+);/g, (found, name) => entities[name] ?? found),
    )
    expect(inline(text).flatMap(({ text, href }) => (href ? [text] : []))).toEqual(links)
    expect(links).toEqual(expected)
  })

  it('takes signs that are nested too deep as text', () => {
    let blocks = blocksOf(`${'> '.repeat(20)}a`)
    for (let depth = 0; depth < 16; depth++) {
      const [block] = blocks
      expect(block?.type).toBe('quote')
      blocks = block?.type === 'quote' ? block.children : []
    }
    expect(blocks).toEqual([{ type: 'paragraph', lines: ['> > > > a'] }])
  })

  it('stays fast on hostile text', () => {
    const start = performance.now()
    const parts =
      '*|_|~|*a |**a* |a* |*_|[|![|](|[a](|[](|[a](b "|[a|]|<|<a:|>|> |- |`a`b``|&|\\|http://|http://a(|a\n|a\n\n|\t|a      |[&#7;](http://a)|[](http://a)|&a|&#|[a](http://a/&|[a](http://a/&a;)|𐄀*|![a](b)|![![a](b)](c)|[*&#7;*](http://a)|[![**&nbsp;**](|*&#7;*](http://a)'
    for (const part of [...parts.split('|'), '|', '|a', 'a|b\n-|-\n\n', '- a\n  - b\n']) {
      const text = part.repeat(20_000 / part.length)
      for (const block of blocksOf(text)) if ('lines' in block) inline(block.lines.join('\n'))
      inline(text)
    }
    for (const part of [
      "'a",
      '’a',
      "'",
      '’',
      '&',
      '\\_',
      '{',
      "http://a'",
      "http://a'a)",
      "http://a''",
    ])
      inline(`http://a${part.repeat(20_000 / part.length)}`)
    const rows = Array.from({ length: 190 }, (_, index) => '`'.repeat(index + 1)).join(' ')
    inline(rows)
    expect(performance.now() - start).toBeLessThan(20_000)
  })
})
