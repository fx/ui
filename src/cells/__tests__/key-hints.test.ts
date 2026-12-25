// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { KeyHintsRequest, Row } from '../api'
import { keyHints } from '../key-hints'
import { width } from '../measure'

const hints = [
  { key: 'Enter', label: 'open', id: 'open' },
  { key: 'Esc', label: 'close' },
  { key: '/', label: 'search', id: 'search' },
]
const textOf = ({ children, gap = 0 }: Row) =>
  children.map(({ text }) => text).join(' '.repeat(gap))
const draw = (request: Partial<KeyHintsRequest>) =>
  keyHints({ hints, ...request }).children.map(textOf)

describe('keyHints', () => {
  it('draws the hints in one row', () => {
    expect(keyHints({ hints: hints.slice(0, 2) })).toEqual({
      type: 'col',
      height: 1,
      children: [
        {
          type: 'row',
          height: 1,
          gap: 3,
          children: [
            { type: 'text', text: 'Enter open', variable: 'chrome' },
            { type: 'text', text: 'Esc close', variable: 'chrome' },
          ],
        },
      ],
    })
    expect(draw({})).toEqual(['Enter open   Esc close   / search'])
  })

  it.each([
    [33, ['Enter open   Esc close   / search']],
    [32, ['Enter open   Esc close', '/ search']],
    [21, ['Enter open', 'Esc close   / search']],
    [9, ['Enter op…', 'Esc close', '/ search']],
    [1, ['…', '…', '…']],
  ])('continues on the next row after %i cells', (space, expected) => {
    expect(draw({ width: space })).toEqual(expected)
    const { height, width: given } = keyHints({ hints, width: space })
    expect([height, given]).toEqual([expected.length, space])
  })

  it('leaves out the hints after the last row', () => {
    expect(draw({ width: 21, rows: 1 })).toEqual(['Enter open'])
    expect(keyHints({ hints, width: 10, rows: 2 }).height).toBe(2)
    expect(draw({ width: 33, rows: 5 })).toHaveLength(1)
  })

  it('makes only hints with an id clickable, and only with a prefix', () => {
    const clicks = (request: KeyHintsRequest) =>
      keyHints(request).children.flatMap(({ children }) => children.map(({ click }) => click))
    expect(clicks({ hints, click: 'key:' })).toEqual(['key:open', undefined, 'key:search'])
    expect(clicks({ hints })).toEqual([undefined, undefined, undefined])
  })

  it('leaves ids as they are, so that different ones stay different', () => {
    const odd = ['a\nb', 'a b'].map((id) => ({ key: 'a', label: 'b', id }))
    const [row] = keyHints({ hints: odd, click: 'key\t' }).children
    expect(row?.children.map(({ click }) => click)).toEqual(['key\ta\nb', 'key\ta b'])
  })

  it('does not split a character that has a space', () => {
    expect(draw({ hints: [{ key: ' \u0301', label: 'a\u0600 ' }] })).toEqual([' \u0301 a\u0600 '])
  })

  it('draws no hints', () => {
    expect(keyHints({ hints: [] })).toEqual({ type: 'col', height: 0, children: [] })
  })

  it('draws each hint in one line, also one without a key or a label', () => {
    const odd = [
      { key: '中\n', label: 'a\u001b\ud83d' },
      { key: '', label: 'type to search' },
      { key: '?', label: '' },
    ]
    expect(draw({ hints: odd })).toEqual(['中  a\ufffd   type to search   ?'])
    for (let space = 1; space < 30; space++)
      for (const row of draw({ hints: odd, width: space }))
        expect(width(row)).toBeLessThanOrEqual(space)
  })
})
