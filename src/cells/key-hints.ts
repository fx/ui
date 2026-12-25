import type { KeyHintsRequest, Row, Rows, Text } from './api.ts'
import { clean, cut, width as widthOf } from './measure.ts'

const gap = 3

export function keyHints({ hints, width, rows, click }: KeyHintsRequest): Rows {
  const lines: Text[][] = []
  let line: Text[] = []
  let used = 0
  for (const { key, label, id } of hints) {
    const full = [clean(key), clean(label)].filter(Boolean).join(' ')
    const text = width === undefined ? full : cut(full, width)
    const size = width === undefined ? 0 : widthOf(text)
    if (lines.length === 0 || (width !== undefined && used + gap + size > width)) {
      if (lines.length === rows) break
      line = []
      lines.push(line)
      used = size
    } else used += gap + size
    line.push({
      type: 'text',
      text,
      variable: 'chrome',
      ...(click !== undefined && id !== undefined && { click: `${click}${id}` }),
    })
  }
  return {
    type: 'col',
    height: lines.length,
    ...(width !== undefined && { width }),
    children: lines.map((children): Row => ({ type: 'row', height: 1, gap, children })),
  }
}
