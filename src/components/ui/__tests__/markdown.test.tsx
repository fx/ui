import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Markdown, type MarkdownProps } from '../markdown'

const show = (source: string, props?: Partial<MarkdownProps>) =>
  render(<Markdown {...props}>{source}</Markdown>).container.firstElementChild as HTMLElement

/** The address of the only link or image. */
const address = (element: HTMLElement) =>
  (element.querySelector('a')?.getAttribute('href') ??
    element.querySelector('img')?.getAttribute('src')) as string | undefined

const allowedElements = new Set(
  'p,h1,h2,h3,h4,h5,h6,em,strong,del,code,pre,blockquote,ul,ol,li,hr,br,a,img,div,table,thead,tbody,tr,th,td'
    .split(',')
    .map((name) => name.toUpperCase()),
)
const allowedAttributes = new Set(
  'href,src,alt,title,start,colspan,class,role,tabindex,aria-label'.split(','),
)

function expectHarmless(element: HTMLElement) {
  for (const child of element.querySelectorAll('*')) {
    expect(allowedElements).toContain(child.tagName)
    for (const { name } of child.attributes) expect(allowedAttributes).toContain(name)
    if (child instanceof HTMLAnchorElement)
      expect(['http:', 'https:', 'mailto:', 'tel:']).toContain(child.protocol)
    if (child instanceof HTMLImageElement) expect(new URL(child.src).protocol).toMatch(/^https?:$/)
  }
}

describe('Markdown with untrusted input', () => {
  it.each([
    '<script>alert(1)</script>',
    'a <script>alert(1)</script> b',
    '<img src=x onerror=alert(1)>',
    'a <img src=x onerror=alert(1)> b',
    '<a href="javascript:alert(1)" onclick="alert(1)">a</a>',
    '<iframe src="https://example.com"></iframe>',
    '<svg><script>alert(1)</script></svg>',
    '<style>* { display: none }</style>',
    '<!-- comment -->',
    '> <div id="root">\n> a',
    '- <form action="https://example.com">',
    '| <b onclick="alert(1)">a</b> |\n| --- |',
    '# <base href="https://example.com">',
  ])('shows HTML as text: %s', (source) => {
    const element = show(source)
    expectHarmless(element)
    expect(element.textContent).toContain(source.match(/<[^>]*>/)?.[0])
  })

  const refused = [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'javascript&colon;alert(1)',
    '&#106;avascript:alert(1)',
    '&#x6A;avascript:alert(1)',
    'java&#10;script:alert(1)',
    'java&#9;script:alert(1)',
    'java&#13;script:alert(1)',
    '&#32;javascript:alert(1)',
    'javascript\\:alert(1)',
    'vbscript:alert(1)',
    'data:text/html,a',
    'DATA:text/html;base64,PHNjcmlwdD4=',
    'blob:https://example.com/a',
    'file:///etc/passwd',
    'view-source:https://example.com',
    'unknown:a',
    'http://[',
  ]
  it.each(refused)('refuses the address %s', (url) => {
    for (const source of [
      `a [text](${url})`,
      `a [text](<${url}> "title")`,
      `a [text][b]\n\n[b]: ${url}`,
      `a [text][]\n\n[text]: <${url}>`,
      `a [text]\n\n> [text]: ${url}`,
      `a ![text](${url})`,
      `a ![text][b]\n\n[b]: ${url}`,
      `a [![text](${url})](${url})`,
    ])
      for (const images of [false, true]) {
        const element = show(source, { images })
        expectHarmless(element)
        expect(element.querySelector('a, img')).toBeNull()
        expect(element).toHaveTextContent(/^a text$/)
      }
  })

  it.each([
    '<javascript:alert(1)>',
    '<JAVASCRIPT:alert(1)>',
    '<data:text/html,a>',
    'javascript:alert(1)',
    'data:text/html,a',
  ])('does not link the bare address %s', (source) => {
    const element = show(source)
    expect(element.querySelector('a')).toBeNull()
    expect(element).toHaveTextContent(source.replace(/[<>]/g, ''))
  })

  it.each([
    ['https://example.com/a?b=c&d#e', undefined],
    ['HTTP://example.com', undefined],
    ['mailto:ada@example.com', undefined],
    ['tel:+123', undefined],
    ['//example.com/a', undefined],
    ['/plants/1', undefined],
    ['../plants', undefined],
    ['?plant=1', undefined],
    ['#notes', undefined],
    ['./a:b', undefined],
    ['https&#58;//example.com', 'https://example.com'],
  ])('links to %s', (url, href = url) => {
    expect(address(show(`[text](${url})`))).toBe(href)
    expect(address(show(`[text]\n\n[text]: ${url}`))).toBe(href)
  })

  it.each(['mailto:ada@example.com', 'tel:+123'])('loads no image from %s', (url) => {
    expect(show(`![text](${url})`, { images: true }).innerHTML).toBe('<p>text</p>')
    expect(show(`![text](${url})`).innerHTML).toBe('<p>text</p>')
  })

  it('refuses an address after a control character', () => {
    expect(show('a [text](<\u0001javascript:alert(1)>)').innerHTML).toBe('<p>a text</p>')
  })

  it('takes names that every object has as names of links', () => {
    const element = show('[constructor] [valueOf]\n\n[valueOf]: /a')
    expect(element).toHaveTextContent('[constructor] valueOf')
    expect(address(element)).toBe('/a')
  })

  it('gives headings no ids', () => {
    expect(show('# root {#root}').querySelector('[id]')).toBeNull()
  })

  // About the largest texts that are still parsed.
  const many = (text: string, count = 10_000) => text.repeat(count)
  it.each([
    ['quotes', `${many('>', 55)}a`],
    ['quotes on many lines', many(`${many('> ', 49)}a\n\n`, 58)],
    ['quotes with blank lines between', many('> a\n\n', 990)],
    ['lists on many lines', many(`${many('- ', 49)}a\n`, 59)],
    ['lists in lists', many('- - a\n', 990)],
    [
      'lists that get deeper',
      Array.from({ length: 1450 }, (_, i) => `${i % 45 ? many('  ', i % 45) : '\n'}- a`).join('\n'),
    ],
    [
      'text in deep lists',
      `${Array.from({ length: 48 }, (_, i) => `${many('  ', i)}- a\n`).join('')}${many(`${many(`${many('\t', 24)}b\n`, 5)}\n`, 470)}`,
    ],
    ['quotes and lists', many(`${many('> - ', 24)}a\n`, 60)],
    ['lines that continue a quote', `> a\n${many('b\n', 2400)}`],
    ['lines that continue a list', `${many('- ', 5)}a\n${many('b\n', 2400)}`],
    ['underlined headings', many('a\n=\n', 1200)],
    ['open brackets', many('[', 1900)],
    ['closed brackets', `${many('[', 1900)}${many('a]', 1900)}`],
    ['links in links', `${many('[', 1800)}a${many('](b)', 1800)}`],
    ['images in images', `${many('![', 950)}a${many('](b)', 950)}`],
    ['many images in images', many(`${many('![', 100)}a${many('](b)', 100)}\n\n`, 95)],
    ['HTML that does not end', many('a<?', 9900)],
    ['code that does not end', many('`a``b', 5900)],
    ['growing runs of backticks', Array.from({ length: 240 }, (_, i) => many('`', i)).join(' ')],
    ['backticks after a backslash', many('\\``a', 630)],
    ['a fence that does not end', `\`\`\`\n${many('a\n', 2400)}`],
    ['links that do not end', many('[a](', 1900)],
    [
      'titles that do not end before many lines',
      `${many('[a](b (', 900)}\n${many('\t\t\t\ta\n', 350)}`,
    ],
    ['many addresses', many('www.a>', 4900)],
    ['an address with a long end', `https://a.b/${many('.', 29_900)}a`],
    ['an address with many brackets', `https://a.b/${many('(', 14_900)}${many(')', 14_900)}`],
    ['an address with many closing brackets', `https://a.b/${many(')', 29_900)}`],
    ['addresses in brackets', many('(https://a.b)', 2200)],
    ['addresses that end at a bracket', many('www.a](', 4200)],
    ['an address with many single quotes', `https://a.b/${many("a'", 14_900)}`],
    ['starts of email addresses in quotes', many("'a@b.", 5900)],
    ['an email address that looks like a version', `a@${many('1.1.', 7400)}`],
    ['starts of email addresses', many('a.a@', 7400)],
    ['an email address with many parts', `a@b${many('.b', 14_900)}.9`],
    ['a long line', many('a', 29_900)],
    ['words after an open bracket', `[${many('a ', 14_900)}`],
    ['words after the start of an image', `![${many('a ', 14_900)}`],
    ['lines after open brackets', `${many('[^', 28)}${many(`${many('a ', 24)}\n`, 490)}`],
    ['quotes with open brackets', many(`> [${many('a ', 7000)}\n>\n> b\n\n`, 4)],
    ['tabs in brackets', `${many('[', 1400)}${many('\t', 1600)}${many(']', 1400)}`],
    ['escapes in images', `${many('![', 650)}${many('\\!', 1500)}${many('](b)', 650)}`],
    ['a wide table', `${many('|a', 1000)}|\n${many('|-', 1000)}|\n${many('|\n', 2100)}`],
    ['backslashes', many('\\', 2700)],
    ['entities', many('&', 2700)],
  ])('renders %s in time', { timeout: 10_000 }, (_, source) => {
    const element = show(source)
    expectHarmless(element)
    expect(element.textContent).not.toBe('')
    expect(element.firstElementChild).not.toHaveClass('whitespace-pre-wrap')
  })

  // These are parsed, and then too deep to render.
  it.each([
    ['runs of stars', many(`${many('*', 200)}a${many('*', 200)}\n\n`, 24)],
    ['runs of underscores', many(`${many('_', 200)}a${many('_', 200)}\n\n`, 24)],
    ['strong text in strong text', `${many('**a ', 475)}${many('b** ', 475)}`],
    ['deleted text in deleted text', `${many('~a ', 950)}${many('b~ ', 950)}`],
    ['emphasis in emphasis', `${many('*a ', 950)}${many('b* ', 950)}`],
  ])('gives up on %s in time', { timeout: 10_000 }, (_, source) => {
    expect(show(source).innerHTML).toBe(`<p class="whitespace-pre-wrap">${source}</p>`)
  })

  it('keeps nesting that people write', () => {
    const list = Array.from({ length: 12 }, (_, depth) => `${'  '.repeat(depth)}- level ${depth}`)
    expect(show(list.join('\n')).querySelectorAll('li')).toHaveLength(12)
    expect(show(`${many('> ', 12)}a`).querySelectorAll('blockquote')).toHaveLength(12)
  })

  it.each([
    ['nesting on a line', `# a\n\n${many('> ', 200)}b`],
    ['nesting of marks', `${many('*a ', 400)}${many('b* ', 400)}`],
    [
      'nesting of different kinds',
      many('>', 40) + many('- ', 5) + many('*a ', 60) + many('b* ', 60),
    ],
    ['quotes after a byte order mark', `\uFEFF${many('>')}a`],
    ['lists after byte order marks', `\uFEFF\uFEFF${many('- ', 3000)}a`],
    [
      'lists that go on in the next line',
      Array.from({ length: 50 }, (_, i) => `${many('\t', i * 10)}${many('- ', 20)}a`).join('\n'),
    ],
    ['characters', many(`${many('a ', 5000)}\n\n`, 11)],
    ['characters without a blank line', many('a ', 15_001)],
    ['backticks after a backslash', many('``2) \\', 5000)],
    ['growing runs of backticks', Array.from({ length: 1400 }, (_, i) => many('`', i)).join(' ')],
    ['tabs in brackets', `${many('[', 1400)}${many('\t', 25_700)}${many(']', 1400)}`],
    ['tabs in images', `${many('![', 650)}${many('\t', 18_648)}${many('](b)', 1843)}`],
    ['escapes in emphasis', `${many('_a ', 950)}${many('\\!', 14_000)}${many(' b_', 950)}`],
    ['lines', many('a\n\n', 2001)],
    ['lines without a blank line', many('a\n', 3400)],
    ['quotes and lists', many('- - a\n', 1400)],
    ['marks without a blank line', many('*a*\n', 1001)],
    ['marks around a line break of two characters', many('*a*\r\n', 1001)],
    ['marks around a line that only looks blank', many('*a*\n\f\n', 1001)],
    ['blocks with many marks', many(`${many('*a*', 500)}\n\n`, 5)],
    ['references to a long address', `[a]: /${many('b')}\n\n${many('[a] ', 10)}`],
    ['references to a long title', `[a]: b '${many('c')}'\n\n*${many('[a] ', 10)}*`],
    ['images with a long address', `[a]: /${many('b')}\n\n${many('![][a] ', 5)}`],
  ])('shows text with too much of this as it is: %s', (_, source) => {
    const element = show(source)
    expect(element.children).toHaveLength(1)
    expect(element.firstElementChild).toHaveClass('whitespace-pre-wrap')
    expect(element.textContent).toBe(source.replace(/^\uFEFF+/, ''))
  })

  it('renders code that is indented far', () => {
    const code = `${many(' ', 101)}- x`
    expect(show(`# a\n\n\`\`\`\n${code}\n\`\`\``).querySelector('pre')?.textContent).toBe(code)
  })

  it('renders nesting up to the limit completely on a server', () => {
    const html = renderToString(<Markdown>{`${many('*a ', 98)}${many('b* ', 98)}`}</Markdown>)
    expect(html.match(/<em>/g)).toHaveLength(98)
    expect(html.match(/<\/em>/g)).toHaveLength(98)
  })

  it('renders a long document of the kind that people write', () => {
    const list = (prefix: string, count: number) =>
      Array.from(
        { length: count },
        (_, i) =>
          `${prefix} **Bed ${i}:** water [the plants](https://example.com/beds/${i}) with \`can --size ${i}\`!`,
      ).join('\n')
    const row = '| Fern | [Shade](https://example.com/shade) | `fern_1` | *weekly* | 12 cm |\n'
    const section = [
      '## Water the garden',
      many('Most plants need water twice a week, see https://example.com/water_plan. ', 12),
      list('-', 20),
      `1. Start\n   - Fill the can\n     - [x] with rain\n\n   ${many('Then wait. ', 10)}\n2. Stop`,
      `\`\`\`ts\n${many("  if (beds[i] !== '') water(beds[i], { litres: 2 * i })\n", 40)}\`\`\``,
      `| Plant | Place | Code | Water | Height |\n| --- | --- | --- | :-: | --: |\n${many(row, 15)}`,
      '> It works!\n>\n> > For *me* too.',
    ].join('\n\n')
    const source = `# Garden\n\n${many(`${section}\n\n`, 7)}${list('-', 200)}`
    expect(source.length).toBeGreaterThan(60_000)
    const element = show(source)
    expect(element.querySelectorAll('h2')).toHaveLength(7)
    expect(element.querySelectorAll('pre')).toHaveLength(7)
    expect(element.querySelectorAll('td')).toHaveLength(7 * 15 * 5)
    expect(element.querySelectorAll('li a')).toHaveLength(7 * 20 + 200)
  })

  it('renders many references', () => {
    const element = show(
      `${many('See [the plan][plan] and ![a map][plan].\n\n', 900)}[plan]: https://example.com/water_plan 'Water plan'`,
    )
    expect(element.querySelectorAll('a[title="Water plan"]')).toHaveLength(1800)
  })

  it('renders a long text and a large table', () => {
    const element = show(`${many('*a*\n\n', 1300)}|a|b|\n|-|-|\n${many('|[a](/b)|**c**|\n', 300)}`)
    expect(element.querySelectorAll('em')).toHaveLength(1300)
    expect(element.querySelectorAll('td > a')).toHaveLength(300)
  })
})

describe('Markdown', () => {
  it('draws prose and passes its props on', () => {
    const ref = createRef<HTMLDivElement>()
    const element = show('a', {
      size: 'sm',
      compactHeadings: true,
      className: 'mt-1',
      id: 'b',
      ref,
    })
    expect(ref.current).toBe(element)
    expect(element).toHaveAttribute('data-slot', 'prose')
    expect(element).toHaveAttribute('id', 'b')
    expect(element).toHaveClass('prose-sm', 'prose-h1:text-sm', 'mt-1')
  })

  it.each([
    ['', ''],
    ['a\nb', '<p>a\nb</p>'],
    ['a  \nb', '<p>a<br>b</p>'],
    ['*a* **b** ~~c~~ `d`', '<p><em>a</em> <strong>b</strong> <del>c</del> <code>d</code></p>'],
    ['# a\n\n###### b', '<h1>a</h1><h6>b</h6>'],
    ['> a\n>\n> b', '<blockquote><p>a</p><p>b</p></blockquote>'],
    ['---', '<hr>'],
    ['```js\na < b\n```', '<pre><code>a &lt; b</code></pre>'],
    ['- a\n- b\n  - c', '<ul><li>a</li><li>b<ul><li>c</li></ul></li></ul>'],
    ['- a\n\n- b', '<ul><li><p>a</p></li><li><p>b</p></li></ul>'],
    ['3. a\n4. b', '<ol start="3"><li>a</li><li>b</li></ol>'],
    ['[a *b*](/c "d")', '<p><a href="/c" title="d">a <em>b</em></a></p>'],
    ['[a][B]\n\n[b]: /c "d"', '<p><a href="/c" title="d">a</a></p>'],
    ['[a][b]', '<p>[a][b]</p>'],
    [
      '<https://b.com/c?d&e>',
      '<p><a href="https://b.com/c?d&amp;e">https://b.com/c?d&amp;e</a></p>',
    ],
    ['<a@b.com>', '<p><a href="mailto:a@b.com">a@b.com</a></p>'],
    ['[a <https://b.com> c](/d)', '<p><a href="/d">a https://b.com c</a></p>'],
    ['[a <https://b.com>][d]\n\n[d]: /d', '<p><a href="/d">a https://b.com</a></p>'],
    ['<b>a</b>', '<p>&lt;b&gt;a&lt;/b&gt;</p>'],
    ['<hr>\n<hr>', '<p>&lt;hr&gt;\n&lt;hr&gt;</p>'],
    ['<!-- a -->\n\nb', '<p>&lt;!-- a --&gt;</p><p>b</p>'],
    ['<script>\na()\n</script>', '<p>&lt;script&gt;\na()\n&lt;/script&gt;</p>'],
  ])('renders %j', (source, html) => {
    expect(show(source).innerHTML).toBe(html)
  })

  it.each([
    ['https://example.com/water_plan.', ['https://example.com/water_plan']],
    [
      'http://localhost:3000/a?b=c&d#e, HTTPS://B.COM!',
      ['http://localhost:3000/a?b=c&d#e', 'HTTPS://B.COM'],
    ],
    ['www.example.com', ['http://www.example.com']],
    ['ada.l+a@example.co.uk. mailto:b@c.de', ['mailto:ada.l+a@example.co.uk', 'mailto:b@c.de']],
    ['(see https://b.com/c_(d))', ['https://b.com/c_(d)']],
    ['(https://b.com/c), "https://d.com"', ['https://b.com/c', 'https://d.com']],
    ['<b title="https://b.com/c">', ['https://b.com/c']],
    ['[a https://b.com', ['https://b.com']],
    ['[a https://b.com]', ['https://b.com']],
    ['# https://b.com', ['https://b.com']],
    ['**https://b.com** ~~c@d.de~~', ['https://b.com', 'mailto:c@d.de']],
    ['- https://b.com\n- www.c.de', ['https://b.com', 'http://www.c.de']],
    ['a | b\n-|-\nhttps://b.com | c@d.de', ['https://b.com', 'mailto:c@d.de']],
    ['https://b.com/?c=1&amp;d=2', ['https://b.com/?c=1&d=2']],
    ['https://b.com/_c_', ['https://b.com/']],
    ['WWW.B.com MAILTO:c@d.de', ['http://WWW.B.com', 'MAILTO:c@d.de']],
    ['www.-ada@example.com', ['mailto:www.-ada@example.com']],
    ['www._x@a.de', ['mailto:www._x@a.de']],
    ['www.ada@example.com', ['mailto:www.ada@example.com']],
    ['ada@163.com, ada@mail.163.com', ['mailto:ada@163.com', 'mailto:ada@mail.163.com']],
    ['ada@example.xn--p1ai', ['mailto:ada@example.xn--p1ai']],
    ['“https://b.com/c” ‘https://d.com’', ['https://b.com/c', 'https://d.com']],
    ['«https://b.com/c». „https://d.com“', ['https://b.com/c', 'https://d.com']],
    ['https://b.com/c… https://d.com?!', ['https://b.com/c', 'https://d.com']],
    ['{"a":"https://b.com/c"} {https://d.com}', ['https://b.com/c', 'https://d.com']],
    ['https://b.com/{c}/d', ['https://b.com/{c}/d']],
    ['https://b.com/a[1]', ['https://b.com/a[1]']],
    ['https://b.com/?ids[]', ['https://b.com/?ids[]']],
    ['[see https://b.com/c][1]', ['https://b.com/c']],
    ['[https://b.com/c](d e)', ['https://b.com/c']],
    ['请看https://b.com/c', ['https://b.com/c']],
    ['请看（https://b.com/c）。', ['https://b.com/c']],
    ['「https://b.com/c」、www.d.com。谢谢', ['https://b.com/c', 'http://www.d.com']],
    ['写信给ada@example.com吧', ['mailto:ada@example.com']],
    ['https://b.com/佐々木・ア', ['https://b.com/佐々木・ア']],
    ['https://b.com/L’Équipe', ['https://b.com/L’Équipe']],
    ["https://b.com/it's/c", ["https://b.com/it's/c"]],
    ["'https://b.com/c','https://d.com'", ['https://b.com/c', 'https://d.com']],
    ['‘https://b.com/c’—‘https://d.com.’', ['https://b.com/c', 'https://d.com']],
    ['https://b.com/c‘note’', ['https://b.com/c']],
    ["https://b.com/l'𠮷 https://b.com/l’𠮷'", ["https://b.com/l'𠮷", 'https://b.com/l’𠮷']],
    ["https://b.com/c'😀 https://b.com/😀.", ['https://b.com/c', 'https://b.com/😀']],
    ['𠮷www.b.com 𠮷ada@b.com😀', ['http://www.b.com', 'mailto:ada@b.com']],
    ['https://𠮷.jp。𠮷', ['https://𠮷.jp']],
    ['http://[::1]:3000/c', ['http://[::1]:3000/c']],
    ['[see http://[::1]/c]', ['http://[::1]/c']],
    ['https://[c](/d)', ['/d']],
    ['请打开“https://b.com/c”查看', ['https://b.com/c']],
    ['见https://b.com/c……然后', ['https://b.com/c']],
    ['见https://b.com/c——然后', ['https://b.com/c']],
    ['“https://b.com/c”—good', ['https://b.com/c']],
    ['see “https://b.com/c”(new)', ['https://b.com/c']],
    ['«https://b.com/c»: ‹www.d.com›.', ['https://b.com/c', 'http://www.d.com']],
    ['https://b.com/c\u200b', ['https://b.com/c']],
    ['https://b.com/c\u060c', ['https://b.com/c']],
    ['(https://b.com)(https://c.com)', ['https://b.com', 'https://c.com']],
    ['https://b.com“https://c.com”', ['https://b.com', 'https://c.com']],
    ['\'ada@b.com\',"c@d.de";(e@f.org)', ['mailto:ada@b.com', 'mailto:c@d.de', 'mailto:e@f.org']],
    ['“ada@b.com” «c@d.de»', ['mailto:ada@b.com', 'mailto:c@d.de']],
    ['邮箱：ada@example.com。', ['mailto:ada@example.com']],
    ['<b>ada@b.com</b>', ['mailto:ada@b.com']],
  ])('links the bare addresses in %j', (source, addresses) => {
    const element = show(source)
    const links = Array.from(element.querySelectorAll('a'), (link) => link.getAttribute('href'))
    expect(links).toEqual(addresses)
    expectHarmless(element)
  })

  it.each([
    'react@19.2.0',
    'react@19.0.0-beta',
    'next@15.0.0-canary',
    'typescript@5.7.0-rc',
    'node@20.x',
    'rails@7.0.0.beta',
    '@ada@mastodon.social',
    'ada@example.com@example.org',
    'http\u017f://evil.com/a',
    'ssh://git@example.com/a',
    'ftp://www.example.com',
    'a@b',
    'a@b.c-d_',
    'jürgen@example.com',
    'xmpp:ada@example.com',
    'sip:ada@example.com',
    'postgres://admin:s3cret@db.example.com:5432/app',
    'redis://:secret@cache.example.com:6379',
    'amqp://guest:guest@mq.example.com',
    "o'brien@example.com",
    'o’brien@example.com',
    'a%b@example.com',
    'a=b@example.com',
    'rails@v7.0.0.beta',
    'info@mail.straße.de',
    'info@mail.com.中国',
    'x:www.example.com',
    'ftp://example.com',
    'ahttps://example.com',
    'https:// www. www..',
    'http://example.com:99999999',
    'https://[x',
    'https://[x]/a',
    'https://[',
  ])('links nothing in %s', (source) => {
    expect(show(source).innerHTML).toBe(`<p>${source}</p>`)
  })

  it('ends a bare address at every quotation mark but an apostrophe', () => {
    const marks = Array.from({ length: 0x10000 }, (_, code) => String.fromCharCode(code)).filter(
      (char) => /[\p{Pi}\p{Pf}"‚„⹂〝〞〟＂＇]/u.test(char) && char !== '’',
    )
    expect(marks.length).toBeGreaterThan(20)
    const element = show(marks.map((mark) => `https://b.com/c${mark}d`).join('\n\n'))
    const links = Array.from(element.querySelectorAll('a'), (link) => link.getAttribute('href'))
    expect(links).toEqual(marks.map(() => 'https://b.com/c'))
  })

  it('links no address in code or in another link', () => {
    const element = show(
      '`https://b.com` [https://c.com a@b.de](/d) [www.e.com](javascript:f)\n\n    www.g.com',
    )
    expect(Array.from(element.querySelectorAll('a'), ({ outerHTML }) => outerHTML)).toEqual([
      '<a href="/d">https://c.com a@b.de</a>',
    ])
  })

  it('marks what is done in a list of tasks', () => {
    show('- [x] Water\n- [ ] Cut\n- Wait')
    const [water, cut, wait] = screen.getAllByRole('listitem')
    expect(water).toContainElement(screen.getByRole('img', { name: 'Done' }))
    expect(water).toHaveTextContent('Water')
    expect(cut).toContainElement(screen.getByRole('img', { name: 'Not done' }))
    expect(cut).toHaveTextContent('Cut')
    expect(wait?.innerHTML).toBe('Wait')
  })

  it('puts the mark of a task in its paragraph', () => {
    show('- [x] a\n\n  b')
    const [first, second] = screen.getAllByRole('paragraph')
    expect(first).toContainElement(screen.getByRole('img', { name: 'Done' }))
    expect(second?.innerHTML).toBe('b')
  })

  it('renders a table that scrolls, with its alignment in classes', () => {
    show('| a | b | c |\n| :-- | :-: | --: |\n| 1 | 2 | 3 |\n| 4 |')
    const area = screen.getByRole('group', { name: 'Table' })
    expect(area).toHaveAttribute('tabindex', '0')
    expect(area).toContainElement(screen.getByRole('table'))
    const classes = ['text-left', 'text-center', 'text-right']
    expect(screen.getAllByRole('columnheader').map(({ className }) => className)).toEqual(classes)
    const cells = screen.getAllByRole('cell')
    expect(cells.map(({ textContent }) => textContent)).toEqual(['1', '2', '3', '4', ''])
    expect(cells[4]).toHaveAttribute('colspan', '2')
    expect(cells.slice(0, 3).map(({ className }) => className)).toEqual(classes)
    expect(area.querySelector('[style], [align]')).toBeNull()
  })

  it('leaves out cells beyond the header of a table', () => {
    show('| a | b |\n| - | - |\n| 1 | 2 | 3 | 4 |')
    expect(screen.getAllByRole('cell').map(({ textContent }) => textContent)).toEqual(['1', '2'])
  })

  it.each([
    ['![a](/b.png "c")', '<a href="/b.png" title="c">a</a>'],
    ['![](/b.png)', '<a href="/b.png">/b.png</a>'],
    ['![a][b]\n\n[b]: /b.png', '<a href="/b.png">a</a>'],
    ['[![a](/b.png)](/c)', '<a href="/c">a</a>'],
  ])('links to the image %j', (source, html) => {
    expect(show(source).innerHTML).toBe(`<p>${html}</p>`)
  })

  it.each([
    ['![a](/b.png "c")', '<img alt="a" title="c" src="/b.png">'],
    ['![](//example.com/b.png)', '<img alt="" src="//example.com/b.png">'],
    ['![a][b]\n\n[b]: /b.png', '<img alt="a" src="/b.png">'],
    ['[![a](/b.png)](/c)', '<a href="/c"><img alt="a" src="/b.png"></a>'],
  ])('shows the image %j on request', (source, html) => {
    expect(show(source, { images: true }).innerHTML).toBe(`<p>${html}</p>`)
  })

  it('follows a change of the text', () => {
    const { container, rerender } = render(<Markdown>*a*</Markdown>)
    rerender(<Markdown>**b**</Markdown>)
    expect(container.querySelector('em')).toBeNull()
    expect(container.querySelector('strong')).toHaveTextContent('b')
  })
})
