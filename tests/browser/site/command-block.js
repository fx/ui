// Short and long commands, with and without a label.
import { CommandBlock } from '@fx/ui'
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'

const packages = Array.from({ length: 20 }, (_, index) => `package-${index + 1}`).join(' ')
const long = `npm install ${packages}`
const blocks = {
  short: ['make all'],
  long: [long],
  lines: [long, 'make test', `${long} --offline`],
}

const copy = (text) => {
  window.copied = text
}

function Page() {
  return h(
    'div',
    { className: 'flex flex-col gap-4 p-4' },
    Object.entries(blocks).flatMap(([id, commands]) => [
      h(CommandBlock, { key: id, id, commands, copy }),
      h(CommandBlock, { key: `${id}-label`, id: `${id}-label`, commands, copy, label: 'Setup' }),
    ]),
  )
}

createRoot(document.getElementById('root')).render(h(Page))
