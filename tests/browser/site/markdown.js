// Markdown that tries to run scripts and to load things.
import { Markdown } from '@fx/ui/markdown'
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'

const hostile = `
# Not harmful &amp; readable

<script>window.harmed = true</script>

<img src="/harm.svg" onerror="window.harmed = true"> <b onclick="window.harmed = true">bold</b>

<iframe src="/core.html"></iframe>
<link rel="stylesheet" href="/harm.css">

[script](javascript:window.harmed=true)
[mixed](JaVaScRiPt:window.harmed=true)
[entity](&#106;avascript:window.harmed=true)
[line](java&#10;script:window.harmed=true)
[data](data:text/html,<script>window.harmed=true</script>)
[reference][bad]
<javascript:window.harmed=true>

![picture](https://images.example/harm.png)

[bad]: javascript:window.harmed=true

[link](#there)

https://example.com/bare_link.
`

const beds = {
  pattern: /BED-\d+/,
  href: ([bed], { before, after }) =>
    /^\s?$/.test(before) && /^[\s.,]?$/.test(after) ? `#${bed}` : null,
}
const bedText = 'Not *BED-1*, `a`BED-2, [b](#b)BED-3 or BED-4**c**, but\nBED-5.'

createRoot(document.getElementById('root')).render([
  h('main', { key: 'hostile' }, h(Markdown, null, hostile)),
  h('aside', { key: 'images' }, h(Markdown, { images: true }, '![A leaf](/icon.svg)')),
  h('footer', { key: 'patterns' }, h(Markdown, { linkPatterns: [beds] }, bedText)),
])
