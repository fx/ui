import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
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
  'href,src,alt,title,start,class,role,tabindex,aria-label'.split(','),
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

  const many = (text: string, count = 10_000) => text.repeat(count)
  it.each([
    ['quotes', many('>')],
    ['quotes with text', `${many('> ')}a`],
    ['lists', `${many('- ')}a`],
    ['ordered lists', `${many('1. ')}a`],
    [
      'lists over many lines',
      Array.from({ length: 400 }, (_, i) => `${many(' ', i * 2)}- a`).join('\n'),
    ],
    ['quotes and lists', `${many('> - ')}a`],
    ['open brackets', many('[')],
    ['closed brackets', `${many('[')}a${many(']')}`],
    ['links in links', `${many('[')}a${many('](b)')}`],
    ['images in images', `${many('![')}a${many('](b)')}`],
    ['a run of stars', `${many('*')}a${many('*')}`],
    ['a run of underscores', `${many('_')}a${many('_')}`],
    ['strong text in strong text', `${many('**a ')}${many('b** ')}`],
    ['deleted text in deleted text', `${many('~a ')}${many('b~ ')}`],
    ['HTML that does not end', many('a<?')],
    ['code that does not end', many('`a``b')],
    ['a fence that does not end', `\`\`\`\n${many('a\n')}`],
    ['a link that does not end', many('[a](')],
    ['a long line', many('a', 500_000)],
    ['a long word of a link', `https://example.com/${many(')')}`],
    ['a wide table', `${many('|a', 1000)}|\n${many('|-', 1000)}|\n${many('|\n', 1000)}`],
    ['backslashes', many('\\')],
    ['entities', many('&')],
    ['a paragraph with as many marks as allowed', `${many('*a ', 1000)}${many('b* ', 1000)}`],
    ['underlined headings', many('a\n=\n', 40_000)],
    ['separate quotes', many('> a\n\n', 40_000)],
  ])('renders %s', { timeout: 60_000 }, (_, source) => {
    const element = show(source, { images: true })
    expectHarmless(element)
    expect(element.textContent).not.toBe('')
  })

  it('keeps nesting that people write', () => {
    const list = Array.from({ length: 12 }, (_, depth) => `${'  '.repeat(depth)}- level ${depth}`)
    expect(show(list.join('\n')).querySelectorAll('li')).toHaveLength(12)
    expect(show(`${many('> ', 12)}a`).querySelectorAll('blockquote')).toHaveLength(12)
  })

  it('shows text that is nested too deep as it is', () => {
    const source = `# a\n\n${many('> ', 200)}b`
    const element = show(source)
    expect(element.children).toHaveLength(1)
    expect(element.textContent).toBe(source)
  })

  it.each([
    ['marks without a blank line', many('*a*\n', 1001)],
    ['marks around a line break of two characters', many('*a*\r\n', 1001)],
    ['marks around a line that only looks blank', many('*a*\n\f\n', 1001)],
    ['lines', many('a\n', 10_001)],
  ])('shows text with too many %s as it is', (_, source) => {
    const element = show(source)
    expect(element.children).toHaveLength(1)
    expect(element.textContent).toBe(source)
  })

  it('renders a long text and a large table', () => {
    const element = show(`${many('*a*\n\n', 1500)}|a|b|\n|-|-|\n${many('|[a](/b)|**c**|\n', 300)}`)
    expect(element.querySelectorAll('em')).toHaveLength(1500)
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
    ['https://example.com.', '<p><a href="https://example.com">https://example.com</a>.</p>'],
    ['ada@example.com', '<p><a href="mailto:ada@example.com">ada@example.com</a></p>'],
    ['<b>a</b>', '<p>&lt;b&gt;a&lt;/b&gt;</p>'],
    ['<hr>\n<hr>', '<p class="whitespace-pre-wrap">&lt;hr&gt;\n&lt;hr&gt;</p>'],
  ])('renders %j', (source, html) => {
    expect(show(source).innerHTML).toBe(html)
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
    expect(cells.map(({ textContent }) => textContent)).toEqual(['1', '2', '3', '4'])
    expect(cells.slice(0, 3).map(({ className }) => className)).toEqual(classes)
    expect(area.querySelector('[style], [align]')).toBeNull()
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
