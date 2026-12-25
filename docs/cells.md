# Cells for tx plugins

A [tx](https://github.com/fx/tx) plugin draws its screen in cells of text. The plugin `ui` provides three functions that build parts of such a screen: `tabs`, `wrap` and `keyHints`. Each takes one object of plain data and returns one tx node, which you place in your own. The colours come from the theme of tx.

They are not in the npm package.

## Install

Your users need this marketplace beside yours. It works with tx 3.4.0 and later 3.x, and has the functions from version 2.0.0 on:

```sh
tx marketplace add fx/ui
```

Say in the manifest of your marketplace that your plugin uses `ui`. The functions need no capability:

```json
{
  "tx": "^3.4.0",
  "plugins": [
    {
      "name": "garden",
      "entry": "garden/index.ts",
      "description": "Plans the garden",
      "uses": { "ui": "^2.0.0" }
    }
  ]
}
```

tx does not run a plugin with `uses` until your user approves it. It asks when your marketplace is added on a terminal, and `tx marketplace approve <name>` does it later.

For the types, copy [`src/cells/api.ts`](../src/cells/api.ts) from the tag of the version that you use, such as `v2.0.0`, into your plugin. It imports nothing.

## Example

This plugin asks for its tabs and shows the last answer:

```ts
import type { Cells, Tab } from './ui-cells.ts'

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
  event: ({ id, type }) => {
    if (type === 'click') open(id.replace('tab:', ''))
  },
})
```

Ask once for each change of your data or of the width, and keep the answer. Never ask in every `view`: a call takes a fraction of a millisecond, and tx calls `view` again after each answer, so that would never end. Several calls at once with `Promise.all` cost about as much as one.

## What you do

The functions only draw. These stay in your plugin:

- **State.** Which tab is active, and which part of a long result you show.
- **Keys, clicks and focus.** Handle them in `key` and `event`. Give every click target a key that does the same.
- **Timing.** An answer can arrive after a newer question. Drop it, as the example does with `asked`.
- **Errors.** A call rejects when a request is wrong or tx cannot run `ui`. Catch it, because an uncaught rejection ends your plugin.
- **Placement.** Put the node where you want it, and give the functions the width that they have there.

## Functions

You can rely on the `type` of a result, its `height`, the `width` that you asked for, its click ids and, in a column, one child for each row. The rest can change in any version, so do not read what is inside a row.

- A `width` or `rows` is a whole number above 0. Leave a member out instead of setting it to `undefined`, which tx refuses.
- A member of the wrong type throws, for example `tabs: width must be a whole number above 0`. Members that a function does not know are ignored.
- Text that is cut ends in `…`. A tab or line break in a label becomes a space, and other control characters go.
- Widths are those of tx. Most characters take one cell, East Asian wide characters and most emoji take two, and most combining marks take none.
- `click` is a prefix for click ids. With `click: 'tab:'`, a click on the tab `beds` reports the id `tab:beds`. Without it, nothing is clickable. An `id` that is needed must not be empty.

### tabs

```ts
const node = await ui.tabs({
  tabs: [
    { id: 'beds', label: 'Beds' },
    { id: 'seeds', label: 'Seeds' },
  ],
  active: 'beds',
  width: 40,
  click: 'tab:',
})
```

Returns a row. When the tabs are wider than `width`, it shows those around the active one, with `‹` and `›` where there are more. If `active` is no `id` of a tab, no tab is marked. `focused: false` shows that the keys go elsewhere; it only changes the look.

### wrap

```ts
const note = await ui.wrap({ text: 'Water the tomatoes in the evening.', width: 20, rows: 3 })
const node: Node = { ...note, variable: 'muted' }
```

Returns one text node with line breaks. Lines break at spaces, between wide characters, and between one and a letter or digit. A word longer than a line is split, but never inside a character. Empty lines stay. With `rows`, the last line ends in `…` when text is left out. Empty lines at the end go without a mark. Text can have up to 50,000 UTF-16 units, as `text.length` counts them; longer text throws. The node has no colour, so add your own `variable`.

### keyHints

```ts
const node = await ui.keyHints({
  hints: [
    { key: 'Enter', label: 'open', id: 'open' },
    { key: 'Esc', label: 'close' },
  ],
  width: 40,
  rows: 1,
  click: 'key:',
})
```

Returns a column with one child for each row. Hints that do not fit continue on the next row, and `rows` leaves out those at the end. Only hints with an `id` are clickable. Put the important ones first.

## Colours

The nodes name [roles of the tx theme](https://github.com/fx/tx/blob/main/docs/specs/theming/index.md) in `variable`, never a colour. They are the roles that the [design tokens](tokens.md#host-theme) of the web components follow.

| Role | Used for |
| --- | --- |
| `cursor` | The active tab |
| `strong` | The active tab with `focused: false` |
| `muted` | The other tabs |
| `chrome` | Key hints, and the marks for more tabs |

## When tx has it already

Some parts need no function, because tx draws them and handles their keys:

- `grid` lines up a table.
- `select` and `grid-select` let the user choose from a list, with filtering and scrolling.
- `input` asks for a line of text.

A `select`, `grid-select` or `input` node also shows its own key hints.
