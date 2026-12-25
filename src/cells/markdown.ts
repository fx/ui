import type { MarkdownRequest, Role, Row, Rows } from './api.ts'
import { type Piece, rowOf, shrink } from './list.ts'
import { type Block, blocksOf, type List, type Table } from './markdown-blocks.ts'
import { inline, type Run } from './markdown-inline.ts'
import { clean, clusters, cut, width as widthOf } from './measure.ts'
import { linesOf } from './wrap.ts'

const gap = 2
/** The cells that text needs beside the sign of a list or a quote, and in a column. */
const least = 3
const maxRule = 80
/** Each row costs time in tx, even an empty one, and short text can have thousands. */
const maxRows = 5_000
export const tooLarge = 'the result is too large, so use a larger width or a shorter text'

interface Line {
  pieces: Piece[]
  size: number
}

/** Breaks runs into lines, as `wrap` breaks text. */
function layOut(runs: Run[], space: number): Line[] {
  const text = runs.map((run) => run.text).join('')
  const [run] = runs
  // Most lines of short blocks are like this, and there can be thousands.
  if (run && runs.length === 1 && text.length <= space && /^[ -~]*$/.test(text))
    return [{ pieces: [{ ...run, at: 0 }], size: text.length }]
  const ends: number[] = []
  for (const run of runs) ends.push((ends.at(-1) ?? 0) + run.text.length)
  // A run can start with a mark for the character before it, which stays whole.
  if (ends.some((at) => !/^[ -~]*$/.test(text.slice(at - 1, at + 1)))) {
    let index = 0
    let position = 0
    for (const cluster of clusters(text)) {
      for (; (ends[index] ?? position + 1) <= position; index++) ends[index] = position
      position += cluster.length
    }
    for (; index < ends.length; index++) ends[index] = position
  }
  const lines: Line[] = []
  let from = 0
  let first = 0
  for (const part of text.split('\n')) {
    for (const [start, stop] of linesOf(part, space)) {
      const pieces: Piece[] = []
      let size = 0
      let position = from + start
      while ((ends[first] ?? position + 1) <= position) first++
      for (let index = first; position < from + stop; index++) {
        const next = Math.min(ends[index] ?? text.length, from + stop)
        if (next <= position) continue
        const own = text.slice(position, next)
        const piece: Piece = { ...runs[index], at: size, text: space === 1 ? cut(own, 1) : own }
        pieces.push(piece)
        size += widthOf(piece.text)
        position = next
      }
      lines.push({ pieces, size })
    }
    from += part.length + 1
  }
  return lines
}

const withRole = (text: string, variable: Role): Run[] =>
  inline(text).map((run) => ({ variable, ...run }))

/** Draws Markdown with a row for each line, and an empty one between two blocks. */
export function markdown({ text, width }: MarkdownRequest): Rows {
  const children: Row[] = []

  /** Adds a row after the signs before it. Those of an item are only on its first row. */
  const add = (signs: Piece[], pieces: Piece[] = []) => {
    if (children.length === maxRows) throw new Error(`markdown: ${tooLarge}`)
    children.push(rowOf(width, [...signs, ...pieces]))
    for (const sign of signs) if (sign.variable === 'marker') sign.text = ''
  }
  const addLines = (signs: Piece[], start: number, lines: Line[]) => {
    for (const { pieces } of lines)
      add(
        signs,
        pieces.map((piece) => ({ ...piece, at: start + piece.at })),
      )
  }

  const drawList = ({ items, start, sign, isLoose }: List, signs: Piece[], at: number) => {
    const marks = items.map(([first], index) => {
      const mark = start === undefined ? '•' : `${start + index}${sign}`
      if (first?.type !== 'paragraph') return mark
      const [line = '', ...others] = first.lines
      const [found, state] = /^\[([ xX])\](?:[ \t]+(?=[^ \t])|[ \t]*$)/.exec(line) ?? []
      if (!found || (found === line && others.length === 0)) return mark
      first.lines = found === line ? others : [line.slice(found.length), ...others]
      const box = state === ' ' ? '☐' : '☑'
      return start === undefined ? box : `${mark} ${box}`
    })
    const size = Math.max(...marks.map(widthOf)) + 1
    const isShown = width - at - size >= least
    for (const [index, blocks] of items.entries()) {
      if (index > 0 && isLoose) add(signs)
      const text = marks[index] ?? ''
      const mark: Piece = { at: at + size - 1 - widthOf(text), text, variable: 'marker' }
      if (isShown) draw(blocks, [...signs, mark], at + size, isLoose)
      else draw(blocks, signs, at, isLoose)
      if (isShown && mark.text !== '') add([...signs, mark])
    }
  }

  const drawTable = ({ align, rows }: Table, signs: Piece[], at: number) => {
    const space = width - at
    const cells = rows.map((row, index) =>
      row.map((cell) => {
        const runs = index === 0 ? withRole(cell, 'chrome') : inline(cell)
        const lines = layOut(runs, Number.POSITIVE_INFINITY)
        return { runs, lines, size: lines[0]?.size ?? 0 }
      }),
    )
    const natural = align.map(() => 1)
    for (const row of cells)
      for (const [index, { size }] of row.entries())
        natural[index] = Math.max(natural[index] ?? 1, size)
    const room = space - gap * (align.length - 1)
    if (natural.reduce((sum, size) => sum + size) > room && room < least * align.length) {
      const between: Run = { text: ' | ', variable: 'chrome' }
      for (const row of cells)
        addLines(
          signs,
          at,
          layOut(
            row.flatMap(({ runs }, index) => (index > 0 ? [between, ...runs] : runs)),
            space,
          ),
        )
      return
    }
    const sizes = shrink(natural, room)
    const starts = [at]
    for (const [index, size] of sizes.entries()) starts.push((starts[index] ?? 0) + size + gap)
    for (const row of cells) {
      let left = row.map(({ runs, lines, size }, index) => ({
        index,
        lines: size > (sizes[index] ?? 0) ? layOut(runs, sizes[index] ?? 0) : lines,
      }))
      for (let place = 0; left.length > 0; place++) {
        add(
          signs,
          left.flatMap(({ index, lines }) => {
            const { pieces = [], size = 0 } = lines[place] ?? {}
            const free = (sizes[index] ?? 0) - size
            const before = { start: 0, center: Math.floor(free / 2), end: free }
            const shift = (starts[index] ?? 0) + before[align[index] ?? 'start']
            return pieces.map((piece) => ({ ...piece, at: shift + piece.at }))
          }),
        )
        left = left.filter(({ lines }) => lines.length > place + 1)
      }
    }
  }

  const drawQuote = (blocks: Block[], signs: Piece[], at: number) => {
    if (width - at - 2 < least) return draw(blocks, signs, at)
    const last = signs.at(-1)
    // Signs beside each other are one text, which keeps the result small.
    const isBeside = last?.variable === 'chrome' && last.at + last.text.length + 1 === at
    const sign: Piece = isBeside
      ? { ...last, text: `${last.text} │` }
      : { at, text: '│', variable: 'chrome' }
    draw(blocks, [...(isBeside ? signs.slice(0, -1) : signs), sign], at + 2)
  }

  function draw(blocks: Block[], signs: Piece[], at: number, isLoose = true): void {
    const space = width - at
    for (const [index, block] of blocks.entries()) {
      if (index > 0 && isLoose) add(signs)
      switch (block.type) {
        case 'heading':
          addLines(signs, at, layOut(withRole(block.lines.join('\n'), 'strong'), space))
          break
        case 'paragraph':
          addLines(signs, at, layOut(inline(block.lines.join('\n')), space))
          break
        case 'code':
          for (const line of block.lines.length > 0 ? block.lines : [''])
            addLines(signs, at, layOut([{ text: clean(line), variable: 'muted' }], space))
          break
        case 'rule':
          add(signs, [{ at, text: '─'.repeat(Math.min(space, maxRule)), variable: 'chrome' }])
          break
        case 'quote':
          drawQuote(block.children, signs, at)
          break
        case 'list':
          drawList(block, signs, at)
          break
        case 'table':
          drawTable(block, signs, at)
      }
    }
  }

  draw(blocksOf(text.replace(/^\ufeff/, '')), [], 0)
  return { type: 'col', height: children.length, width, children }
}
