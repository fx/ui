import type { Row, TabsRequest, Text } from './api.ts'
import { clean, cut, width as widthOf } from './measure.ts'

const more = (text: string): Text => ({ type: 'text', text, variable: 'chrome' })

export function tabs({ tabs, active, width, focused = true, click }: TabsRequest): Row {
  const labels = tabs.map(({ label }) => ` ${clean(label)} `)
  const activeIndex = tabs.findIndex(({ id }) => id === active)
  const draw = (index: number, text = labels[index] ?? ''): Text => ({
    type: 'text',
    text,
    variable: index !== activeIndex ? 'muted' : focused ? 'cursor' : 'strong',
    ...(click !== undefined && { click: clean(`${click}${tabs[index]?.id}`) }),
  })
  if (width === undefined || tabs.length === 0)
    return {
      type: 'row',
      height: 1,
      ...(width !== undefined && { width }),
      children: labels.map((_, index) => draw(index)),
    }

  const sizes = labels.map(widthOf)
  const last = tabs.length - 1
  let from = Math.max(activeIndex, 0)
  let to = from
  let used = sizes[from] ?? 0
  const marks = (first: number, end: number) => Number(first > 0) + Number(end < last)
  const fits = (index: number, first: number, end: number) =>
    used + (sizes[index] ?? 0) + marks(first, end) <= width
  // Tabs join on both sides in turn, so that the active one keeps its neighbours.
  for (let grows = true; grows; ) {
    grows = false
    if (to < last && fits(to + 1, from, to + 1)) {
      to++
      used += sizes[to] ?? 0
      grows = true
    }
    if (from > 0 && fits(from - 1, from - 1, to)) {
      from--
      used += sizes[from] ?? 0
      grows = true
    }
  }

  const children: Text[] = []
  const space = width - marks(from, to)
  // The marks go when they would leave no cell for the tab itself.
  if (space < 1) children.push(draw(from, cut(labels[from] ?? '', width)))
  else {
    if (from > 0) children.push(more('‹'))
    if (used > space) children.push(draw(from, cut(labels[from] ?? '', space)))
    else for (let index = from; index <= to; index++) children.push(draw(index))
    if (to < last) children.push(more('›'))
  }
  return { type: 'row', height: 1, width, children }
}
