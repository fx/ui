// Reads the nodes of the cells as tx draws them, for the tests.
import { expect } from 'vitest'
import type { Row, Rows } from '../api'
import { width as widthOf } from '../measure'

/** The text of a row, with its spaces. Fails when a text is wider, or a link narrower, than its place. */
export function lineOf({ children, width = 0 }: Row): string {
  let line = ''
  for (const { text, href, width: own = widthOf(text) } of children) {
    expect(widthOf(text)).toBeLessThanOrEqual(own)
    // A click anywhere in the place of a link opens it.
    if (href !== undefined) expect(own, text).toBe(widthOf(text))
    line += text + ' '.repeat(own - widthOf(text))
  }
  expect(widthOf(line)).toBeLessThanOrEqual(width)
  return line
}

/** The lines of a column. Fails when a row is not as wide as the column. */
export function linesOf({ children, width, height }: Rows): string[] {
  expect(height).toBe(children.length)
  for (const row of children) expect([row.type, row.height, row.width]).toEqual(['row', 1, width])
  return children.map(lineOf)
}

/** The same numbers in every run. */
export function randomFrom(seed: number) {
  let state = seed
  return (limit: number) => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0
    return Math.floor((state / 2 ** 32) * limit)
  }
}

/** Texts for every combination of a size: ASCII, wide, emoji, joined, with marks, and none. */
export const samples = [
  'Tomatoes and peas',
  '中文字符',
  '👍🏽 ok',
  '👨‍👩‍👧👨‍👩‍👧',
  'e\u0301e\u0301e\u0301',
  'क्षि a',
  '\u0301',
  '',
  'a\t\u001b\ud83d',
]
