// Short, wide and tall texts, with and without a label, in different layouts.
import { TextBlock } from '@fx/ui'
import { createElement as h, useState } from 'react'
import { createRoot } from 'react-dom/client'

const wide = JSON.stringify({ plants: Array.from({ length: 30 }, (_, id) => `Fern ${id + 1}`) })
const lines = Array.from({ length: 60 }, (_, index) => `Day ${index + 1}: watered`)
const blocks = {
  short: '{\n  "name": "Fern"\n}',
  wide: `{\n${wide}\n}`,
  tall: lines.join('\n'),
  both: lines.map((line) => `${line} ${wide}`).join('\n'),
}

const style = { maxHeight: '20rem' }
const copy = (text) => {
  window.copied = text
}

const block = (id, props) => h(TextBlock, { key: id, id, copy, style, ...props })

function Shrinking() {
  const [text, setText] = useState(blocks.both)
  window.shrink = () => setText(blocks.short)
  return block('shrinking', { text })
}

function Page() {
  const long = { text: blocks.both, label: 'Garden' }
  return h(
    'div',
    { className: 'flex flex-col gap-4 p-4' },
    Object.entries(blocks).flatMap(([id, text]) => [
      block(id, { text }),
      block(`${id}-label`, { text, label: 'Garden' }),
    ]),
    h('div', { style: { display: 'grid' } }, block('in-grid', long)),
    h('div', { style: { display: 'flex' } }, block('in-row', long), h('p', null, 'Beside')),
    block('low', { ...long, style: { maxHeight: '6rem' } }),
    h(Shrinking),
  )
}

window.texts = blocks
createRoot(document.getElementById('root')).render(h(Page))
