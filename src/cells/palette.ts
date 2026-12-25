import type { Item, PaletteRequest, Row, Rows } from './api.ts'
import { find } from './filter.ts'
import { activeRole, maxRows, type Piece, partOf, rowOf, shrink } from './list.ts'
import { clean, cut, cutStart, width as widthOf } from './measure.ts'

const gap = 2
/** The UTF-16 units at the end of a query that are drawn, so that it can have any length. */
const maxQuery = 1000

function promptOf(query: string, placeholder: string, width: number, hasCaret: boolean): Row {
  const start = width > 3 ? 2 : 0
  const room = width - start - Number(hasCaret)
  const end = clean(
    query.length > maxQuery ? `…${query.slice(-maxQuery).replace(/^[\udc00-\udfff]/, '')}` : query,
  )
  const text = room > 0 ? cutStart(end, room) : ''
  const caret = start + widthOf(text)
  const pieces: Piece[] = [
    { at: 0, text: start > 0 ? '› ' : '', variable: 'chrome' },
    { at: start, text },
    { at: caret, text: hasCaret ? ' ' : '', variable: 'cursor' },
  ]
  if (query === '' && room > 0)
    pieces.push({ at: width - room, text: cut(clean(placeholder), room), variable: 'muted' })
  return rowOf(width, pieces)
}

function itemOf({ label, hint = '' }: Item, width: number): Piece[] {
  const left = clean(label)
  const right = clean(hint)
  const natural = [widthOf(left), widthOf(right)]
  const [most = 0, hintMost = 0] =
    right === '' || width < gap + 2 ? [width] : shrink(natural, width - gap)
  const shownHint = hintMost > 0 ? cut(right, hintMost) : ''
  return [
    { at: 0, text: cut(left, most) },
    { at: width - widthOf(shownHint), text: shownHint, variable: 'muted' },
  ]
}

/** Draws a query and the items that match it, below the titles of their groups. */
export function palette({
  query,
  items,
  active,
  focused = true,
  width,
  height,
  placeholder = '',
  empty,
  click,
}: PaletteRequest): Rows {
  const space = Math.min(height, maxRows) - 1
  /** A single row is for an item. */
  const hasTitles = space > 1
  /** The items, with the title of their group before them, which is empty for those without one. */
  const lines: (Item | string)[] = []
  let before = ''
  for (const item of find(query, items)) {
    const group = item.group ?? ''
    if (hasTitles && group !== before) lines.push(group)
    before = group
    lines.push(item)
  }
  const activeIndex =
    active === undefined
      ? -1
      : lines.findIndex((line) => typeof line === 'object' && line.id === active)
  const part = partOf(lines.length, space, width, activeIndex)
  /** The first row keeps the title of a group that starts above it. */
  const lineAt = (index: number) => {
    const line = lines[index] ?? ''
    const isBeforeItem = hasTitles && typeof lines[index + 1] === 'object'
    return index === part.from && typeof line === 'object' && line.group && isBeforeItem
      ? line.group
      : line
  }

  const children = [promptOf(query, placeholder, width, focused)]
  if (lines.length === 0 && empty && space > 0)
    children.push(rowOf(width, [{ at: 0, text: cut(clean(empty), width) }], 'muted'))
  for (let index = part.from; index < part.end; index++) {
    const line = lineAt(index)
    const mark = part.mark(index)
    children.push(
      typeof line === 'string'
        ? rowOf(width, [{ at: 0, text: cut(clean(line), part.inner) }, mark], 'chrome')
        : rowOf(
            width,
            [...itemOf(line, part.inner), mark],
            index === activeIndex ? activeRole(focused) : undefined,
            click === undefined ? undefined : `${click}${line.id}`,
          ),
    )
  }
  return { type: 'col', height: children.length, width, children }
}
