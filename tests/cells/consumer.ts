// A plugin that has only the public types of the cells and those of tx.
import type {
  Cells,
  Item,
  KeyHintsRequest,
  MarkdownRequest,
  PaletteRequest,
  Role,
  Row,
  Rows,
  TableRequest,
  Text,
} from '../../src/cells/api.ts'

const ui = tx.use<Cells>('ui')

/** The results are nodes of tx, alone and inside other nodes. */
export const draw = async (width: number): Promise<Node> => {
  const [tabs, text, hints]: [Row, Text, Rows] = await Promise.all([
    ui.tabs({ tabs: [{ id: 'a', label: 'One' }], active: 'a', width, focused: false }),
    ui.wrap({ text: 'Water the tomatoes', width, rows: 3 }),
    ui.keyHints({ hints: [{ key: 'Esc', label: 'close', id: 'close' }], width, click: 'key:' }),
  ])
  const part: Node = { ...hints, children: hints.children.slice(0, 1), height: 1 }
  const styled: Node = { ...text, variable: 'muted', bold: true }
  return { type: 'col', children: [tabs, styled, part] }
}

const items: Item[] = [
  { id: 'peas', label: 'Peas', hint: 'March', group: 'Seeds' },
  { id: 'rake', label: 'Rake' },
]

/** A query and the items that match it, with the first one active. */
export const drawSearch = async (query: string, width: number): Promise<Node> => {
  const [first]: string[] = await ui.filter({ query, items })
  const search: Rows = await ui.palette({
    query,
    items,
    ...(first !== undefined && { active: first }),
    width,
    height: 9,
    click: 'item:',
  })
  return search
}

/** A table that scrolls by itself. */
export const drawBeds = async ({ columns: width, rows }: Size): Promise<Node> => {
  const table: Rows = await ui.table({
    columns: [
      { title: 'Bed', grow: true },
      { title: 'Plants', align: 'end', width: 6 },
    ],
    rows: [{ id: 'north', cells: ['North', { text: '12', variable: 'positive' }] }],
    width,
    height: rows,
    top: 0,
    empty: 'No beds',
  })
  return { type: 'col', children: [table] }
}

/** Ten rows of a note, from `top` on. */
export const drawNote = async (request: MarkdownRequest, top: number): Promise<Node> => {
  const note: Rows = await ui.markdown(request)
  const children = note.children.slice(top, top + 10)
  return { ...note, children, height: children.length }
}

/** The roles are the theme variables of tx, no more and no less. */
export const toVariable = (role: Role): ThemeVariable => role
export const toRole = (variable: ThemeVariable): Role => variable

// @ts-expect-error A key hint needs a label.
export const incomplete: KeyHintsRequest = { hints: [{ key: 'Esc' }] }
// @ts-expect-error tx refuses `undefined`: leave the member out instead.
export const undefinedWidth: KeyHintsRequest = { hints: [], width: undefined }
// @ts-expect-error A palette needs its height, to keep the active item in view.
export const endless: PaletteRequest = { query: '', items, width: 9 }
export const coloured: TableRequest = {
  columns: [{}],
  // @ts-expect-error A cell names a role of the theme, never a colour.
  rows: [{ id: 'a', cells: [{ text: 'a', variable: '#ff0000' }] }],
  width: 9,
}
