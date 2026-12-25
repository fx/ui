// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Row, TabsRequest } from '../api'
import { width } from '../measure'
import { tabs } from '../tabs'

const beds = [
  { id: 'a', label: 'One' },
  { id: 'b', label: 'Two' },
  { id: 'c', label: 'Three' },
  { id: 'd', label: 'Four' },
]
const textOf = ({ children }: Row) => children.map(({ text }) => text).join('')
const draw = (request: Partial<TabsRequest>) => textOf(tabs({ tabs: beds, ...request }))

describe('tabs', () => {
  it('draws the tabs in a row, with the active one marked', () => {
    expect(tabs({ tabs: beds.slice(0, 2), active: 'b' })).toEqual({
      type: 'row',
      height: 1,
      children: [
        { type: 'text', text: ' One ', variable: 'muted' },
        { type: 'text', text: ' Two ', variable: 'cursor' },
      ],
    })
  })

  it('marks the active tab in another way without the focus', () => {
    const [first] = tabs({ tabs: beds, active: 'a', focused: false }).children
    expect(first?.variable).toBe('strong')
  })

  it.each([undefined, 'x'])('marks nothing when %s is active', (active) => {
    const { children } = tabs({ tabs: beds, ...(active && { active }) })
    expect(new Set(children.map(({ variable }) => variable))).toEqual(new Set(['muted']))
  })

  it('adds click ids only with a prefix', () => {
    const { children } = tabs({ tabs: beds, click: 'tab:', width: 16, active: 'b' })
    expect(children.map(({ click }) => click)).toEqual([undefined, 'tab:b', 'tab:c', undefined])
    expect(tabs({ tabs: beds }).children.some((child) => 'click' in child)).toBe(false)
  })

  it('leaves ids as they are, so that different ones stay different', () => {
    const odd = ['a\nb', 'a b', 'a\u0000'].map((id) => ({ id, label: 'One' }))
    const { children } = tabs({ tabs: odd, click: 'tab\t' })
    expect(children.map(({ click }) => click)).toEqual(odd.map(({ id }) => `tab\t${id}`))
  })

  it('draws no tabs', () => {
    expect(tabs({ tabs: [], width: 5 })).toEqual({ type: 'row', height: 1, width: 5, children: [] })
  })

  it.each([
    [23, 'a', ' One  Two  Three  Four '],
    [22, 'a', ' One  Two  Three ›'],
    [22, 'd', '‹ Two  Three  Four '],
    [16, undefined, ' One  Two ›'],
    [9, 'c', '‹ Three ›'],
    [8, 'c', '‹ Thre…›'],
    [3, 'c', '‹…›'],
    [2, 'c', '…'],
    [1, 'c', '…'],
    [4, 'd', '‹ F…'],
  ])('shows a window of %i cells around %s', (space, active, expected) => {
    expect(draw({ width: space, ...(active && { active }) })).toBe(expected)
  })

  it('marks more tabs in the colour of frames', () => {
    const { children } = tabs({ tabs: beds, width: 9, active: 'c' })
    expect(children.map(({ variable }) => variable)).toEqual(['chrome', 'cursor', 'chrome'])
  })

  it('always fits, and always shows the active tab', () => {
    const wide = [...beds, { id: 'e', label: '中文字' }, { id: 'f', label: '' }]
    for (let space = 1; space < 45; space++)
      for (const { id } of wide) {
        const row = tabs({ tabs: wide, width: space, active: id })
        expect(width(textOf(row))).toBeLessThanOrEqual(space)
        expect(row.width).toBe(space)
        expect(row.children.filter(({ variable }) => variable === 'cursor')).toHaveLength(1)
      }
  })

  it('draws labels in one line', () => {
    expect(textOf(tabs({ tabs: [{ id: 'a', label: 'A\tb\nc\u001b\ud83d' }] }))).toBe(
      ' A b c\ufffd ',
    )
  })
})
