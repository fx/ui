// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { partOf, shrink } from '../list'

describe('shrink', () => {
  it.each([
    [[3, 4], 9, [3, 4]],
    [[3, 4], 7, [3, 4]],
    [[9, 2, 5], 10, [4, 2, 4]],
    [[9, 9, 9], 11, [4, 4, 3]],
    [[9, 9], 2, [1, 1]],
    [[], 5, []],
    [[2 ** 53 - 1, 2 ** 53 - 1, 1], 2 ** 53 - 1, [2 ** 52 - 1, 2 ** 52 - 1, 1]],
  ])('%j fits in %i', (sizes, space, expected) => {
    expect(shrink(sizes, space)).toEqual(expected)
  })
})

describe('partOf', () => {
  const show = (count: number, space: number, active: number, top?: number, width = 9) => {
    const { from, end, mark, inner } = partOf(count, space, width, active, top)
    const marks = Array.from({ length: end - from }, (_, index) => mark(from + index).text || '.')
    return `${from} ${marks.join('')} ${inner}`
  }

  it.each([
    [3, 3, 2, undefined, '0 ... 9'],
    [3, Number.POSITIVE_INFINITY, 2, 1, '0 ... 9'],
    [9, 3, -1, undefined, '0 ..↓ 7'],
    [9, 3, 1, undefined, '0 ..↓ 7'],
    [9, 3, 4, undefined, '3 ↑.↓ 7'],
    [9, 3, 8, undefined, '6 ↑.. 7'],
    [9, 1, 4, undefined, '4 ↕ 7'],
    [9, 1, 0, undefined, '0 ↓ 7'],
    [9, 1, 8, undefined, '8 ↑ 7'],
    [9, 3, 0, 2, '2 ↑.↓ 7'],
    [9, 3, 0, 99, '6 ↑.. 7'],
    [9, 0, 4, undefined, '4  7'],
  ])('of %i entries in %i rows, with %i active and top %s', (count, space, active, top, expected) => {
    expect(show(count, space, active, top)).toBe(expected)
  })

  it('has no marks when they would leave no cell for the entries', () => {
    expect(show(9, 3, 4, undefined, 3)).toBe('3 ↑.↓ 1')
    expect(show(9, 3, 4, undefined, 2)).toBe('3 ... 2')
  })
})
