// What the functions of the tx plugin `ui` take and return. Copy this file into your plugin.

/** A role of the tx theme. */
export type Role =
  | 'chrome'
  | 'content'
  | 'cursor'
  | 'marker'
  | 'muted'
  | 'strong'
  | 'positive'
  | 'caution'
  | 'danger'

/** A text node of tx. */
export interface Text {
  type: 'text'
  text: string
  variable?: Role
  click?: string
  /** Makes it a link, which tx opens on a click. */
  href?: string
  width?: number
  height?: number
}

/** A row node of tx, one cell high. */
export interface Row {
  type: 'row'
  /** How a row is made up can change in any version, so do not read this. */
  children: Text[]
  variable?: Role
  click?: string
  gap?: number
  /** The width that you asked for. */
  width?: number
  height: 1
}

/** A column node of tx with one child for each row, so you can show a part of its children. */
export interface Rows {
  type: 'col'
  children: Row[]
  /** The width that you asked for. */
  width?: number
  /** The number of rows. */
  height: number
}

/** A tab. */
export interface Tab {
  /** Your name for the tab. It is not shown. */
  id: string
  label: string
}

/** What `tabs` draws. */
export interface TabsRequest {
  tabs: Tab[]
  /** The `id` of the active tab. Without it, or with one that no tab has, no tab is marked. */
  active?: string
  /** The cells there are. Tabs that do not fit are left out, but never the active one. */
  width?: number
  /** Whether the tabs have the focus, `true` by default. It only changes how the active tab looks. */
  focused?: boolean
  /** Makes the tabs clickable. It comes before the `id`: with `tab:`, the tab `a` reports `tab:a`. */
  click?: string
}

/** What `wrap` breaks into lines. */
export interface WrapRequest {
  /** At most 50,000 UTF-16 units, as `text.length` counts them. */
  text: string
  /** The cells in a line. */
  width: number
  /**
   * The most lines there can be. The last one ends in `…` when text is left out. Empty lines at the
   * end go without a mark.
   */
  rows?: number
}

/** A key and what it does. */
export interface KeyHint {
  key: string
  label: string
  /** Your name for the hint, which it needs to be clickable. It is not shown. */
  id?: string
}

/** What `keyHints` draws. */
export interface KeyHintsRequest {
  hints: KeyHint[]
  /** The cells in a row. Hints that do not fit continue on the next row. */
  width?: number
  /** The most rows there can be. The hints after them are left out. */
  rows?: number
  /** Makes the hints with an `id` clickable. It comes before the `id`, as in `tabs`. */
  click?: string
}

/** A column of a table. */
export interface TableColumn {
  /** The head of the column. Without any title, the table has no head row. */
  title?: string
  /** The side that the text is on, `start` by default. */
  align?: 'start' | 'end'
  /** The cells of the column, as many as its longest text by default. */
  width?: number
  /** Whether it takes a share of the space that is left. It has no effect with `width`. */
  grow?: boolean
}

/** Text in a table, alone or with a role. The active row shows no roles of its cells. */
export type Cell = string | { text: string; variable?: Role }

/** A row of a table. */
export interface TableRow {
  /** Your name for the row. It is not shown. */
  id: string
  /** One for each column. Missing ones are empty. More than there are columns are not drawn. */
  cells: Cell[]
}

/** What `table` draws. All its texts together have at most 50,000 UTF-16 units. */
export interface TableRequest {
  /**
   * At most 1,000. There can be 10,000 cells: the number of rows times that of columns, and the
   * entries of rows beyond the columns, which are checked too.
   */
  columns: TableColumn[]
  /** At most 5,000. */
  rows: TableRow[]
  /** The cells there are. Columns that are too wide lose cells, and those at the end can go. */
  width: number
  /** The most rows there can be, with the head. More than 1,000 are never drawn at once. */
  height?: number
  /** The index of the first row to show. Without it, the active row stays in view. */
  top?: number
  /** The `id` of the active row. Without it, or with one that no row has, no row is marked. */
  active?: string
  /** Whether the table has the focus, `true` by default. It only changes how the active row looks. */
  focused?: boolean
  /** What to show when there are no rows. */
  empty?: string
  /** Makes the rows clickable. It comes before the `id`, as in `tabs`. */
  click?: string
}

/** Something to find and choose. */
export interface Item {
  /** Your name for the item. It is not shown. */
  id: string
  /** What the query is compared with. */
  label: string
  /** More about the item, at the right edge. */
  hint?: string
  /** The title of its group. Items of a group stay together. */
  group?: string
}

/** What `filter` looks for. */
export interface FilterRequest {
  /** Every word of it must be in a label. Only its first 200 UTF-16 units count. */
  query: string
  /** At most 5,000, and 50,000 UTF-16 units in all of their texts together. */
  items: Item[]
}

/** What `palette` draws. */
export interface PaletteRequest extends FilterRequest {
  /** The `id` of the active item. With one that does not match the query, no item is marked. */
  active?: string
  /** Whether the palette has the focus, `true` by default. Without it, there is no caret. */
  focused?: boolean
  /** The cells in a row. */
  width: number
  /** The most rows there can be, with the query. More than 1,000 are never drawn at once. */
  height: number
  /** What to show while the query is empty. */
  placeholder?: string
  /** What to show when nothing matches. */
  empty?: string
  /** Makes the items clickable. It comes before the `id`, as in `tabs`. */
  click?: string
}

/** What `markdown` draws. */
export interface MarkdownRequest {
  /** At most 20,000 UTF-16 units. HTML and links by reference stay as they are. */
  text: string
  /**
   * The cells in a row. Longer lines wrap, also those in code and tables. There can be at most 5,000
   * rows.
   */
  width: number
}

/** The functions of the plugin, as `tx.use<Cells>('ui')` gives them. */
export interface Cells {
  /** Draws tabs in one row, and marks the active one. */
  tabs(request: TabsRequest): Promise<Row>
  /** Breaks text into lines, at spaces and beside wide characters. Style the text node yourself. */
  wrap(request: WrapRequest): Promise<Text>
  /** Draws keys with what they do. */
  keyHints(request: KeyHintsRequest): Promise<Rows>
  /** Draws rows in columns that line up, and marks the active row. */
  table(request: TableRequest): Promise<Rows>
  /** Finds the items that match a query, and returns the `id` of each, the best first. */
  filter(request: FilterRequest): Promise<string[]>
  /** Draws a query and the items that match it, in the order of `filter`. */
  palette(request: PaletteRequest): Promise<Rows>
  /** Draws Markdown with a row for each line, and an empty one between two blocks. */
  markdown(request: MarkdownRequest): Promise<Rows>
}
