// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { clusters, width } from '../measure'
import { wrap } from '../wrap'

const lines = (text: string, space: number, rows?: number) =>
  wrap(rows === undefined ? { text, width: space } : { text, width: space, rows }).text.split('\n')

describe('wrap', () => {
  it('returns a text node of the size of its lines', () => {
    expect(wrap({ text: 'Water the tomatoes', width: 10 })).toEqual({
      type: 'text',
      text: 'Water the\ntomatoes',
      width: 10,
      height: 2,
    })
    expect(wrap({ text: '', width: 10 })).toEqual({ type: 'text', text: '', width: 10, height: 1 })
  })

  it.each([
    ['a word ends at the edge', 'one two', 3, ['one', 'two']],
    ['spaces at a break go', 'one    two', 4, ['one', 'two']],
    ['spaces in a line stay', 'a   b c', 5, ['a   b', 'c']],
    ['an indent stays', '  one two', 5, ['  one', 'two']],
    ['an indent goes when no word fits after it', '     pea', 3, ['pea']],
    ['an indent goes before a long word', '  tomatoes', 5, ['tomat', 'oes']],
    ['a line of spaces is empty', '     \n  a', 3, ['', '  a']],
    ['a space that belongs to a character stays', 'a\u0600  b', 3, ['a\u0600 ', 'b']],
    ['a long word is split', 'a tomatoes b', 4, ['a', 'toma', 'toes', 'b']],
    ['a long word at the start is split', 'tomatoes', 3, ['tom', 'ato', 'es']],
    ['empty lines stay', 'a\n\nb\n', 5, ['a', '', 'b', '']],
    ['every line break counts', 'a\r\nb\rc', 5, ['a', 'b', 'c']],
    ['a tab is a space', 'a\tb', 5, ['a b']],
    ['control characters go', 'a\u001bb\u0000', 5, ['ab']],
    ['half characters are replaced', 'a\ud83d', 5, ['a\ufffd']],
    ['wide characters break anywhere', '中文字 tx', 5, ['中文', '字 tx']],
    ['a word can start after a wide character', '你好hello', 7, ['你好', 'hello']],
    ['a word can end before a wide character', 'hello你好', 6, ['hello', '你好']],
    ['a number is a word too', '第12回', 3, ['第', '12', '回']],
    ['a word can start after a wide comma', '你好，hello', 7, ['你好，', 'hello']],
    ['narrow punctuation stays with a wide character', '你好.', 4, ['你', '好.']],
    ['narrow punctuation stays before one too', 'a (你好)', 5, ['a (你', '好)']],
    ['wide brackets stay with their word', '你（hi）', 6, ['你', '（hi）']],
    ['a cluster stays whole', '👨‍👩‍👧👨‍👩‍👧', 3, ['👨‍👩‍👧', '👨‍👩‍👧']],
    ['marks stay with their letter', 'e\u0301e\u0301', 1, ['e\u0301', 'e\u0301']],
    ['a character wider than the line is cut', 'a中', 1, ['a', '…']],
  ])('%s', (_, text, space, expected) => {
    expect(lines(text, space)).toEqual(expected)
  })

  it.each([
    ['one two three', 5, 1, ['one…']],
    ['     pea', 3, 1, ['pea']],
    ['one two three', 3, 2, ['one', 'tw…']],
    ['one two', 3, 2, ['one', 'two']],
    ['one\n\n', 5, 1, ['one']],
    ['\n\none', 5, 1, ['…']],
    ['中文字', 4, 1, ['中…']],
  ])('shows %j in %i cells and %i rows', (text, space, rows, expected) => {
    expect(lines(text, space, rows)).toEqual(expected)
    expect(wrap({ text, width: space, rows }).height).toBe(expected.length)
  })

  it('never makes a wider line or splits a cluster, and keeps all but spaces', () => {
    const text =
      'Two 中文字符 beds, 👍🏽👍🏽 and क्षि ﬁ  e\u0301e\u0301e\u0301 longerthananyline 🇩🇪🇫🇷.'
    const known = new Set(clusters(text))
    for (let space = 2; space < 60; space++) {
      const found = lines(text, space)
      for (const line of found) {
        expect(width(line)).toBeLessThanOrEqual(space)
        for (const cluster of clusters(line)) expect(known).toContain(cluster)
      }
      expect(found.join('').replaceAll(' ', '')).toBe(text.replaceAll(' ', ''))
    }
  })

  it('stays fast on long text', () => {
    const start = performance.now()
    for (const part of ['a', ' ', '中', 'a ', '\u0301', '\n'])
      wrap({ text: part.repeat(50_000 / part.length), width: 7 })
    expect(performance.now() - start).toBeLessThan(20_000)
  })
})
