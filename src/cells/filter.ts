import type { FilterRequest, Item } from './api.ts'
import { clean } from './measure.ts'

/** The UTF-16 units of a query that count. */
const maxQuery = 200

/**
 * Text to compare. Upper case has one form for `σ` and `ς`, and for `ß` and `ss`. Lower case comes
 * first because some capital letters, such as `ẞ`, have another one as their pair.
 */
const fold = (text: string) => clean(text).toLowerCase().toUpperCase()

/** Puts a line break, which clean text cannot have, before every word. */
const markWords = (text: string) => text.replace(/[\p{Letter}\p{Mark}\p{Number}]+/gu, '\n$&')

function hasInOrder(text: string, points: string[]): boolean {
  let position = 0
  for (const point of points) {
    const found = text.indexOf(point, position)
    if (found < 0) return false
    position = found + point.length
  }
  return true
}

/** The items that match, the best first. Those of a group stay together. */
export function find(query: string, items: Item[]): Item[] {
  const start = query.slice(0, maxQuery).replace(/[\ud800-\udbff]$/, '')
  const words = [...new Set(fold(start).split(/\s+/).filter(Boolean))].map((word) => ({
    word,
    marked: markWords(word),
    points: [...word],
  }))
  /** How well a label matches, 0 at best, or -1. */
  const rank = (label: string) => {
    if (words.length === 0) return 0
    const text = fold(label).trim()
    const markedText = markWords(text)
    let sum = 0
    for (const { word, marked, points } of words) {
      if (text.startsWith(word)) continue
      if (marked.startsWith('\n') && markedText.includes(marked)) sum += 1
      else if (text.includes(word)) sum += 2
      else if (hasInOrder(text, points)) sum += 3
      else return -1
    }
    return sum
  }

  const groups = new Map<string, { best: number; matches: { item: Item; rank: number }[] }>()
  for (const item of items) {
    const found = rank(item.label)
    if (found < 0) continue
    const name = item.group ?? ''
    const group = groups.get(name) ?? { best: found, matches: [] }
    group.best = Math.min(group.best, found)
    group.matches.push({ item, rank: found })
    groups.set(name, group)
  }
  return [...groups.values()]
    .sort((a, b) => a.best - b.best)
    .flatMap(({ matches }) => matches.sort((a, b) => a.rank - b.rank).map(({ item }) => item))
}

/** Finds the items that match a query, and returns their ids, the best first. */
export const filter = ({ query, items }: FilterRequest): string[] =>
  find(query, items).map(({ id }) => id)
