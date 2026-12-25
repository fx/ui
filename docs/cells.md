# Cells for tx plugins

A [tx](https://github.com/fx/tx) plugin draws its screen in cells of text. The plugin `ui` provides functions that build parts of such a screen: `tabs`, `wrap`, `keyHints`, `table`, `palette` and `markdown`. Each takes one object of plain data and returns one tx node, which you place in your own. `filter` finds and ranks the items that a `palette` shows, and returns their ids. The colours come from the theme of tx.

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
  event: (event) => {
    if (event.type === 'click' && event.count === 1) open(event.id.replace('tab:', ''))
  },
})
```

Ask once for each change of your data or of the width, and keep the answer. Never ask in every `view`: a call takes a fraction of a millisecond, and tx calls `view` again after each answer, so that would never end. Several calls at once with `Promise.all` cost about as much as one.

## What you do

The functions only draw. These stay in your plugin:

- **State.** Which tab, row or item is active, the query, and which part of a long result you show.
- **Keys, clicks and focus.** Handle them in `key` and `event`. Give every target with a click id a key that does the same. The links that `markdown` can open have no id: tx opens them itself, with the mouse only.
- **Double clicks.** `tabs`, `table` and `palette` can scroll when another entry becomes active, so the second click of a double click can land on a different one. Make an entry active only on a click with a `count` of 1. In a `table`, a click with a `count` of 2 can then open the active row, not the one in `id`. Use one click for tabs and for items of a `palette`: there the second can land on `‹`, `›` or the title of a group, which report nothing.
- **Timing.** An answer can arrive after a newer question. Drop it, as the example does with `asked`.
- **Errors.** A call rejects when a request is wrong or tx cannot run `ui`. Catch it, because an uncaught rejection ends your plugin.
- **Placement.** Put the node where you want it, and give the functions the width that they have there.

## Functions

You can rely on the `type` of a result, its `height`, the `width` that you asked for, its click ids and, in a column, one child for each row. The rest can change in any version, so do not read what is inside a row.

- A `width`, `height` or `rows` is a whole number above 0. Leave a member out instead of setting it to `undefined`, which tx refuses.
- A member of the wrong type throws, for example `tabs: width must be a whole number above 0`. Members that a function does not know are ignored.
- Text that is cut ends in `…`. A tab or line break in a label becomes a space, and other control characters go.
- Widths are those of tx. Most characters take one cell, East Asian wide characters and most emoji take two, and most combining marks take none.
- `click` is a prefix for click ids. With `click: 'tab:'`, a click on the tab `beds` reports the id `tab:beds`. Without it, nothing has a click id. The links that `markdown` can open need no `click`. An `id` that is needed must not be empty.
- A result can have at most 1,000,000 bytes as JSON in UTF-8, because tx takes no more than 1,048,576. A larger one throws. It takes thousands of tabs, cells or rows, or a very long `click` or address, to get there.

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

### table

```ts
const node = await ui.table({
  columns: [{ title: 'Bed', grow: true }, { title: 'Plants', align: 'end' }],
  rows: [
    { id: 'north', cells: ['North', '12'] },
    { id: 'south', cells: ['South', { text: '0', variable: 'danger' }] },
  ],
  active: 'north',
  width: 40,
  height: 10,
  empty: 'No beds yet',
  click: 'bed:',
})
```

Returns a column with one child for each row, and a head row before them when a column has a `title`. The head stays while the rows scroll. With `height: 1` it makes room for a row.

- **Columns.** A column is as wide as its longest text, in all rows and not only in those that show. `width` sets it exactly. `align: 'end'` puts text at the right. Columns with `grow` share the space that is left.
- **Narrow tables.** The widest columns lose cells first, and those with a `width` last. When there is no cell for each column, those at the end go.
- **Scrolling.** The active row stays in view, about in the middle. To scroll yourself, give `top`, the index of the first row to show; a number that is too large shows the last rows. With `top`, the active row can be out of view. `↑` and `↓` at the right edge mark that there are more, with a `width` of at least 3.
- **Cells.** A cell is text, or an object with `text` and a role in `variable`. The whole active row has one look, so its cells show no roles of their own. Missing cells are empty. Entries beyond the columns are not drawn, but they are checked and count for the limits.
- **Limits.** 5,000 rows, 1,000 columns, 10,000 cells and 50,000 UTF-16 units in all texts together. More throws. The cells are the number of rows times that of columns, plus the entries beyond the columns. At most 1,000 rows are drawn at once, also without `height`; the others are there when you scroll.

### filter

```ts
const items = [
  { id: 'peas', label: 'Sow peas', hint: 'March', group: 'Seeds' },
  { id: 'beds', label: 'Show the beds' },
]
const [first] = await ui.filter({ query: 'peas', items })
```

Returns the `id` of each item that matches, the best first. It is no node: use it to know which items a `palette` shows, for the arrow keys and Enter.

Every word of the query must be in the `label`. Upper and lower case are the same. The start of the label is the best match, then the start of a word, then any other place, then the letters in their order with others between them. Equal items keep your order. An empty query matches everything.

Items of a `group` stay together, and the group with the best match comes first. Those without a group form one too.

There can be 5,000 items, with 50,000 UTF-16 units in their labels, hints and groups together. More throws. The query can have any length, but only its first 200 units count.

### palette

```ts
const node = await ui.palette({
  query: 'peas',
  items,
  ...(first !== undefined && { active: first }),
  width: 40,
  height: 10,
  placeholder: 'Find something to do',
  empty: 'Nothing matches',
  click: 'item:',
})
```

Returns a column with one child for each row. The first has the query and a caret, and you change the query in `key`. A query that is too long shows its end. The items follow in the order of `filter`, with the `hint` at the right edge and the title of a `group` above its items.

- The active item stays in view, with `↑` and `↓` as in a `table`, also from a `width` of 3 on. When it does not match, no item is marked, so make the first `id` of `filter` active after each change of the query. Leave `active` out when there is none.
- `placeholder` shows while the query is empty, and `empty` when nothing matches. With `height: 1` there is only the query, and with `height: 2` one item without the title of its group.
- `focused: false` takes the caret away and changes how the active item looks.
- Only items are clickable, not the titles.
- The limits are those of `filter`, and `placeholder` and `empty` count too. At most 1,000 rows are drawn at once.

### markdown

```ts
const notes = await ui.markdown({
  text: '# Garden\n\n- [x] Sow *peas*\n- [ ] Read [the guide](https://example.com/guide)',
  width: 40,
})

const top = 0 // The first row to show, which you change in `key`
const children = notes.children.slice(top, top + 10)
const node: Node = { ...notes, children, height: children.length }
```

Returns a column with one child for each row, and an empty row between two blocks. It does not scroll by itself. Keep the result, show a part of its `children` as above, and set `height` to their number.

It reads Markdown as [CommonMark](https://spec.commonmark.org/0.31.2/) does, with the tables, task lists and strikethrough of GitHub. These parts are different:

- **HTML** is text, and so are links and images by reference, such as `[guide][1]`, with the lines that define them.
- **Links.** An `http`, `https` or `mailto` address becomes a link when tx surely accepts it: the host is a name in ASCII letters or an IPv4 address, there is no user name, and it has at most 2,048 characters. Any other link shows as its text with the address in parentheses, like `the shed (docs/shed.md)`. tx opens links with the mouse, and there are no keys for them.
- **Bare addresses** that start with `http://` or `https://` are links too.
- **Images** are links with their description as the text. Without one, they show the address.
- **Titles** of links and the language of code are not shown.
- **Characters by name.** Only the common ones are known, such as `&amp;` and `&nbsp;`. Those with a number all work.
- **Depth.** Quotes and list items can be 16 levels deep. The signs of deeper ones are text. An address can have eight levels of parentheses.
- **Tabs** in code become spaces: up to the next multiple of four at the start of a line, and one elsewhere.

Lines break as in `wrap`, also in code. The cells of a table wrap too. When its columns do not fit as they are, nor with three cells for each and two between them, each row becomes text with `|` between the cells. The sign of a list or a quote goes when fewer than three cells are left beside it. A line between two blocks is at most 80 cells long.

Text can have up to 20,000 UTF-16 units; longer text throws. So does a result with more than 5,000 rows, or with a long address on hundreds of rows. Then use a larger `width` or a shorter text.

## Colours

The nodes name [roles of the tx theme](https://github.com/fx/tx/blob/main/docs/specs/theming/index.md) in `variable`, never a colour. They are the roles that the [design tokens](tokens.md#host-theme) of the web components follow.

| Role | Used for |
| --- | --- |
| `cursor` | The active tab, row or item, and the caret |
| `strong` | The active tab, row or item with `focused: false`, and headings, emphasis and links in Markdown |
| `muted` | The other tabs, hints of items, placeholders, empty texts, and code and strikethrough in Markdown |
| `chrome` | Key hints, table heads, titles of groups, the sign before a query, the marks for more tabs or rows, and quote signs and lines in Markdown |
| `marker` | Bullets, numbers and boxes of lists in Markdown |

## When tx has it already

Some parts need no function, because tx draws them and handles their keys:

- `grid` lines up a table. Use `table` when a row is active or clickable, or when you scroll.
- `select` and `grid-select` let the user choose from a list, with filtering and scrolling. Use `palette` when you handle the keys yourself, or want hints and groups.
- `input` asks for a line of text.

A `select`, `grid-select` or `input` node also shows its own key hints.
