import type { Text, WrapRequest } from './api.ts'
import { cells, clean, clusters, cut, trimEnd } from './measure.ts'

const isWord = (cluster: string) => /^[\p{Letter}\p{Number}]/u.test(cluster)
const isOpening = (cluster: string) =>
  /^[\p{Open_Punctuation}\p{Initial_Punctuation}]/u.test(cluster)
const isPunctuation = (cluster: string) => /^\p{Punctuation}/u.test(cluster)

/** Whether a line can end between two clusters that are not spaces, by the cells they take. */
function canBreak(before: string, cellsBefore: number, after: string, cells: number): boolean {
  if (cells === 2 && cellsBefore === 2) return true
  if (cellsBefore === 2) return isWord(after) && !isOpening(before)
  return cells === 2 && isWord(before) && (isOpening(after) || !isPunctuation(after))
}

/** Where the lines of a text without line breaks start and end, one at a time. */
export function* linesOf(text: string, space: number): Generator<[start: number, end: number]> {
  let start = 0
  let used = 0
  /** Where the next line can start, and the cells in this line before that. */
  let next = 0
  let usedBefore = 0
  let position = 0
  let before = ''
  let cellsBefore = 0

  /** The line up to a place, without the spaces before it. */
  const line = (end: number): [number, number] => [
    start,
    start + trimEnd(text.slice(start, end)).length,
  ]

  for (const cluster of clusters(text)) {
    const size = cells(cluster)
    // Spaces never start a line. Those after its last word do not count.
    if (cluster !== ' ') {
      if (before === ' ' || canBreak(before, cellsBefore, cluster, size)) {
        next = position
        usedBefore = used
      }
      if (used + size > space && next > start) {
        // An indent with no room for a word after it goes.
        const found = line(next)
        if (found[1] > start) yield found
        start = next
        used -= usedBefore
      }
      if (used + size > space && position > start) {
        yield line(position)
        start = position
        used = 0
      }
    }
    used += size
    position += cluster.length
    before = cluster
    cellsBefore = size
  }
  yield line(position)
}

export function wrap({ text, width, rows = Number.POSITIVE_INFINITY }: WrapRequest): Text {
  const kept: string[] = []
  const paragraphs = text.split(/\r\n|[\n\r]/)
  fill: for (const paragraph of paragraphs) {
    const cleaned = clean(paragraph)
    for (const [start, end] of linesOf(cleaned, width)) {
      // One wide character can be more than fits.
      const found = cleaned.slice(start, end)
      const line = width === 1 ? cut(found, width) : found
      if (kept.length < rows) kept.push(line)
      else if (line !== '') {
        kept.push(cut(`${kept.pop()}…`, width))
        break fill
      }
    }
  }
  return { type: 'text', text: kept.join('\n'), width, height: kept.length }
}
