// What `table`, `palette` and `markdown` share: rows of texts, and the part of a list that fits.
import type { Role, Row, Text } from './api.ts'
import { width as widthOf } from './measure.ts'

/** Text at a cell of a row. */
export interface Piece {
  at: number
  text: string
  variable?: Role
  href?: string
}

/**
 * A row of texts, given from left to right. Each reaches up to the next one, so space needs no node.
 * Only a link is as wide as its text, because tx opens it on a click anywhere in its node.
 * A row with a role gives it to all of its texts: on the bar of an active row, a text with a role
 * of its own can be invisible.
 */
export function rowOf(width: number, pieces: Piece[], variable?: Role, click?: string): Row {
  const children: Text[] = []
  let last: Text = { type: 'text', text: '' }
  let start = 0
  for (const { at, text, variable: own, href } of pieces) {
    if (text === '') continue
    if (at > start) {
      if (children.length === 0) children.push(last)
      const size = last.href === undefined ? at - start : widthOf(last.text)
      last.width = size
      if (size < at - start) children.push({ type: 'text', text: '', width: at - start - size })
    }
    last = { type: 'text', text }
    if (own && !variable) last.variable = own
    if (href !== undefined) last.href = href
    children.push(last)
    start = at
  }
  const row: Row = { type: 'row', height: 1, width, children }
  if (variable) row.variable = variable
  if (click !== undefined) row.click = click
  return row
}

/** The most rows that are drawn, so that a long list does not make a result that is too large. */
export const maxRows = 1_000

/** The role of the active row. */
export const activeRole = (focused: boolean): Role => (focused ? 'cursor' : 'strong')

/** The part of a list that fits in some rows. */
export interface Part {
  from: number
  end: number
  /** The width without the marks at the right edge. */
  inner: number
  /** The mark for more entries above or below, at an entry that is first or last here. */
  mark(index: number): Piece
}

/** Starts at `top`, or keeps the active entry about in the middle. */
export function partOf(
  count: number,
  space: number,
  width: number,
  active: number,
  top = active - Math.floor(space / 2),
): Part {
  const from = Math.max(0, Math.min(top, count - space))
  const end = Math.min(count, from + space)
  const inner = count > space && width > 2 ? width - 2 : width
  return {
    from,
    end,
    inner,
    mark: (index) => {
      const isUp = index === from && from > 0
      const isDown = index === end - 1 && end < count
      const text = isUp && isDown ? '↕' : isUp ? '↑' : isDown ? '↓' : ''
      return { at: width - 1, text: inner < width ? text : '', variable: 'chrome' }
    },
  }
}

/** Makes the widest sizes smaller until all fit in the space, which has a cell for each. */
export function shrink(sizes: number[], space: number): number[] {
  let left = space
  let most = Number.POSITIVE_INFINITY
  let extra = 0
  for (const [index, size] of sizes.toSorted((a, b) => a - b).entries()) {
    const share = Math.floor(left / (sizes.length - index))
    if (size > share) {
      most = share
      extra = left % (sizes.length - index)
      break
    }
    left -= size
  }
  return sizes.map((size) => (size > most ? most + Number(extra-- > 0) : size))
}
