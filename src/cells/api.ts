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
  width?: number
  height?: number
}

/** A row node of tx, one cell high. */
export interface Row {
  type: 'row'
  /** How a row is made up can change in any version, so do not read this. */
  children: Text[]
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

/** The functions of the plugin, as `tx.use<Cells>('ui')` gives them. */
export interface Cells {
  /** Draws tabs in one row, and marks the active one. */
  tabs(request: TabsRequest): Promise<Row>
  /** Breaks text into lines, at spaces and beside wide characters. Style the text node yourself. */
  wrap(request: WrapRequest): Promise<Text>
  /** Draws keys with what they do. */
  keyHints(request: KeyHintsRequest): Promise<Rows>
}
