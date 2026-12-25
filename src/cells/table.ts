import type { Cell, Row, Rows, TableColumn, TableRequest } from './api.ts'
import { activeRole, maxRows, type Piece, partOf, rowOf, shrink } from './list.ts'
import { clean, cut, width as widthOf } from './measure.ts'

const gap = 2

/** The widths of the columns that fit. Those at the end go when there is no cell for each. */
function layOut(columns: TableColumn[], space: number, natural: (index: number) => number) {
  const kept = columns.slice(0, Math.floor((space + gap) / (1 + gap)))
  const sizes = kept.map(({ width }, index) => width ?? natural(index))
  const fixed = [...sizes.keys()].filter((index) => kept[index]?.width !== undefined)
  const others = [...sizes.keys()].filter((index) => kept[index]?.width === undefined)
  /** Makes some columns fit, and returns the cells that they leave. */
  const squeeze = (some: number[], room: number) => {
    const found = shrink(
      some.map((index) => sizes[index] ?? 0),
      room,
    )
    let left = room
    for (const [place, index] of some.entries()) {
      sizes[index] = found[place] ?? 0
      left -= sizes[index]
    }
    return left
  }
  // Fixed columns come first, but leave a cell for each of the others.
  const room = space - gap * (kept.length - 1) - others.length
  let left = squeeze(others, squeeze(fixed, room) + others.length)
  const growing = others.filter((index) => kept[index]?.grow)
  for (const [place, index] of growing.entries()) {
    const share = Math.ceil(left / (growing.length - place))
    sizes[index] = (sizes[index] ?? 0) + share
    left -= share
  }
  return sizes
}

/** Draws rows in columns that line up, below a head row when a column has a title. */
export function table({
  columns,
  rows,
  width,
  height = maxRows,
  top,
  active,
  focused = true,
  empty,
  click,
}: TableRequest): Rows {
  const known = new Map<string, { text: string; size: number }>()
  const measure = (cell: Cell = '') => {
    const given = typeof cell === 'string' ? cell : cell.text
    let found = known.get(given)
    if (!found) {
      const text = clean(given)
      found = { text, size: widthOf(text) }
      known.set(given, found)
    }
    return found
  }

  const hasBody = rows.length > 0 || Boolean(empty)
  const hasHead = columns.some(({ title }) => title) && (height > 1 || !hasBody)
  const activeIndex = active === undefined ? -1 : rows.findIndex(({ id }) => id === active)
  const part = partOf(
    rows.length,
    Math.min(height, maxRows) - Number(hasHead),
    width,
    activeIndex,
    top,
  )
  const sizes = layOut(columns, part.inner, (index) => {
    let most = Math.max(1, measure(columns[index]?.title).size)
    for (const { cells } of rows) most = Math.max(most, measure(cells[index]).size)
    return most
  })

  const draw = (cells: (Cell | undefined)[]) => {
    let start = 0
    return sizes.map((size, index): Piece => {
      const cell = cells[index]
      const { text: full, size: natural } = measure(cell)
      const text = natural > size ? cut(full, size) : full
      let at = start
      if (columns[index]?.align === 'end') at += size - (natural > size ? widthOf(text) : natural)
      start += size + gap
      return {
        at,
        text,
        ...(typeof cell === 'object' && cell.variable && { variable: cell.variable }),
      }
    })
  }

  const children: Row[] = []
  if (hasHead) children.push(rowOf(width, draw(columns.map(({ title }) => title)), 'chrome'))
  if (rows.length === 0 && empty)
    children.push(rowOf(width, [{ at: 0, text: cut(clean(empty), width) }], 'muted'))
  for (const [place, { id, cells }] of rows.slice(part.from, part.end).entries()) {
    const index = part.from + place
    children.push(
      rowOf(
        width,
        [...draw(cells), part.mark(index)],
        index === activeIndex ? activeRole(focused) : undefined,
        click === undefined ? undefined : `${click}${id}`,
      ),
    )
  }
  return { type: 'col', height: children.length, width, children }
}
