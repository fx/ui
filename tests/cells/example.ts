import type { Cells, Tab } from '../../src/cells/api.ts'

const ui = tx.use<Cells>('ui')
const tabs: Tab[] = [
  { id: 'beds', label: 'Beds' },
  { id: 'seeds', label: 'Seeds' },
  { id: 'tools', label: 'Tools' },
]

let active = 'beds'
let columns = 0
let asked = 0
let shown: Node = { type: 'text', text: '' }

const ask = async () => {
  const mine = ++asked
  try {
    await tx.sleep(0) // Without it, an answer asked for in `view` may not be drawn
    const node = await ui.tabs({ tabs, active, width: columns, click: 'tab:' })
    if (mine === asked) shown = node
  } catch (error) {
    if (mine === asked) shown = { type: 'text', text: String(error), variable: 'danger' }
  }
}

const open = (id: string | undefined) => {
  if (id === undefined || id === active) return
  active = id
  void ask()
}

tx.mount({
  view: (size) => {
    if (size.columns !== columns) {
      columns = size.columns
      void ask()
    }
    return { type: 'col', children: [shown, { type: 'text', text: `The ${active} go here` }] }
  },
  key: ({ key }) => {
    const step = { left: -1, right: 1 }[key] ?? 0
    open(tabs[tabs.findIndex(({ id }) => id === active) + step]?.id)
  },
  event: (event) => {
    if (event.type === 'click' && event.count === 1) open(event.id.replace('tab:', ''))
  },
})
