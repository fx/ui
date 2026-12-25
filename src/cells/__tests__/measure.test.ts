// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { cells, clean, clusters, cut, cutStart, width } from '../measure'
import widths from './widths.json'

const split = (text: string) => [...clusters(text)]
const repeat = (text: string, times: number) => text.repeat(times)

describe('width', () => {
  // tx 3.4.0 and 3.6.0 drew each of these characters before a mark, whose place gave the width.
  // The numbers are code points in hexadecimal.
  it.each(Object.entries(widths))('gives %s to the characters that tx gives it', (cell, ranges) => {
    const wrong: string[] = []
    for (const range of ranges.split(' ')) {
      const [first = '', last = first] = range.split('-')
      for (let point = parseInt(first, 16); point <= parseInt(last, 16); point++) {
        if (width(String.fromCodePoint(point)) !== Number(cell)) wrong.push(point.toString(16))
      }
    }
    expect(wrong).toEqual([])
  })

  it.each([
    ['', 0],
    ['tx 3', 4],
    ['e\u0301', 1],
    ['中文', 4],
    ['한국', 4],
    ['ｔｘ', 4],
    ['ｶﾞ', 2],
    ['α→±', 3],
    ['👍🏽', 2],
    ['👨‍👩‍👧', 2],
    ['🇩🇪🇫🇷', 4],
    ['🇩', 1],
    ['1\ufe0f\u20e3', 2],
    ['☺', 1],
    ['☺\ufe0f', 2],
    ['⌚', 2],
    ['⌚\ufe0e', 1],
    // A selector counts for the character before it, wherever that is in the cluster
    ['⌚\ufe0e\u0903', 2],
    ['⌚\ufe0e\u0301', 1],
    ['\u0605☺\ufe0f', 2],
    ['\u0605⌚\ufe0e', 1],
    ['\u0605‘\ufe01', 2],
    ['क्षि', 2],
    ['ក្ក', 1],
    ['ក\u17d2\u200dក', 1],
    ['ក\u17d2\ufe00\u200dក', 1],
    // tx joins a consonant to any character with a linker, not only to another consonant
    ['中\u094dक', 2],
    ['a\u094dक', 2],
    ['中\u094d\u200cक', 3],
    ['a\u200bb', 2],
    ['a\tb', 2],
    ['\r\n', 0],
  ])('measures %j as tx does', (text, expected) => {
    expect(width(text)).toBe(expected)
  })
})

describe('clusters', () => {
  it.each([
    [['e\u0301', 'x']],
    [['\r\n', '\n', '\t', '\u0301']],
    // Hangul, as letters and with a syllable
    [['\u1100\u1161\u11a8', '\u1100']],
    [['가\u11a8', '각\u11a8', '각', '가']],
    [['각', '\u1161']],
    // Indic conjuncts, which a non-joiner prevents
    [['क्षि', 'क']],
    [['क्\u200c', 'ष']],
    [['ক্‍ষ', 'ক']],
    [['ស្ត្រី']],
    [['क्', '中']],
    [['中\u094dक', '中\u0301\u094d\u200dक', 'क']],
    // Flags are pairs
    [['🇩🇪', '🇫🇷', '🇮']],
    // Emoji
    [['👨‍👩‍👧', '👍🏽', '❤️‍🔥']],
    [['a\u200d', '👍']],
    [['1\ufe0f\u20e3', '#\ufe0f\u20e3', '☺\ufe0e']],
    [['🏴\u{e0067}\u{e0062}\u{e007f}', 'x']],
    // Marks and invisible characters that the engine may not know yet
    [['a\u05c8\u1adf\u{10ef9}\u{1d280}', 'b']],
    [['a', '\u2065', 'b', '\u{e0fff}', '\u0301']],
    [['👍\u200d', '\u{1f7da}']],
    // A sign for numbers that comes before them
    [['\u06001', '2']],
  ])('splits %j between its parts', (parts) => {
    expect(split(parts.join(''))).toEqual(parts)
  })

  it('agrees with the engine on mixed text', () => {
    const segmenter = new Intl.Segmenter('en')
    const pool = [
      ...['a ', 'é', '\u0301', '中', 'ー', '。', '👍', '🏽', '👩', '🇩', '🇪', '❤', '1', '⌚'],
      ...['\u200d', '\ufe0f', '\ufe0e', '\u20e3', '\u1100', '\u1161', '\u11a8', '가', '각'],
      ...['ก', 'ำ', 'א', 'ل', 'ا', '\u0600', '\u00ad', '\t', '\r', '\n', 'ｶ', 'ﾞ'],
    ]
    let seed = 7
    const next = (limit: number) => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31
      return Math.floor((seed / 2 ** 31) * limit)
    }
    for (let round = 0; round < 5000; round++) {
      const text = Array.from({ length: 1 + next(7) }, () => pool[next(pool.length)]).join('')
      const expected = [...segmenter.segment(text)].map(({ segment }) => segment)
      expect(split(text), JSON.stringify(text)).toEqual(expected)
    }
  })

  it.each([
    ['marks', `a${repeat('\u0301', 200_000)}`, 1],
    ['linkers', `क${repeat('\u094d', 200_000)}क`, 1],
    ['joined emoji', repeat('👍\u200d', 60_000), 1],
    ['Hangul letters', repeat('\u1100', 200_000), 1],
    ['letters', repeat('a', 200_000), 200_000],
  ])('stays fast on a long run of %s', (_, text, count) => {
    const start = performance.now()
    let found = 0
    for (const cluster of clusters(text)) found += cells(cluster) >= 0 ? 1 : 0
    expect(found).toBe(count)
    // Work that grows with the square of the length would take minutes.
    expect(performance.now() - start).toBeLessThan(10_000)
  })
})

describe('cut', () => {
  it.each([
    ['garden', 6, 'garden'],
    ['garden', 5, 'gard…'],
    ['garden', 1, '…'],
    ['a garden', 3, 'a…'],
    ['中文字', 5, '中文…'],
    ['中文字', 4, '中…'],
    ['中', 1, '…'],
    ['👨‍👩‍👧👍', 3, '👨‍👩‍👧…'],
    ['', 1, ''],
    ['a\u0600 bc', 4, 'a\u0600 …'],
    ['a  bc', 4, 'a…'],
  ])('makes %j fit into %i', (text, space, expected) => {
    expect(cut(text, space)).toBe(expected)
  })
})

describe('clean', () => {
  it.each([
    ['a\tb\nc\r\nd\re', 'a b c d e'],
    ['\u001b[1mbold\u0000\u007f\u0085', '[1mbold'],
    ['a\ud83db\udc4d👍', 'a\ufffdb\ufffd👍'],
  ])('makes %j safe', (text, expected) => {
    expect(clean(text)).toBe(expected)
  })
})

describe('cutStart', () => {
  it.each([
    ['tomatoes', 8, 'tomatoes'],
    ['tomatoes', 4, '…oes'],
    ['tomatoes', 1, '…'],
    ['中文字', 4, '…字'],
    ['中文字', 3, '…字'],
    ['ab👨‍👩‍👧', 3, '…👨‍👩‍👧'],
    ['abe\u0301', 2, '…e\u0301'],
  ])('shows %j in %i cells', (text, space, expected) => {
    expect(cutStart(text, space)).toBe(expected)
  })
})
