// Measures text as tx does, which counts the cells of whole grapheme clusters. tx has no `Intl`,
// so this file finds the clusters itself. The engine knows most properties of Unicode; the lists
// hold those that it does not know, and the cases where tx differs from them. They also have the
// characters since Unicode 17, so that the result is the same in an engine that is older than tx.

/** How a character joins its neighbours: https://www.unicode.org/reports/tr29/ */
type Kind =
  | 'control'
  | 'prepend'
  | 'extend'
  | 'joiner'
  | 'spacing'
  | 'flag'
  | 'lead'
  | 'vowel'
  | 'trail'
  | 'pictograph'
  | 'consonant'
  | 'other'

const prepend =
  /[\u0600-\u0605\u06dd\u070f\u0890\u0891\u08e2\u0d4e\u{110bd}\u{110cd}\u{111c2}\u{111c3}\u{113d1}\u{1193f}\u{11941}\u{11a84}-\u{11a89}\u{11d46}\u{11f02}]/u
const control = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\u2065\ufff0-\ufff8\u{e0000}-\u{e0fff}]/u
const extend =
  /[\u1acf-\u1af0\u05c8\u05c9\u0b53\u0b54\u{10ecb}-\u{10ecf}\u{10ef0}-\u{10efb}\u{11b60}\u{11b62}-\u{11b64}\u{11b66}\u{11df0}\u{1d127}\u{1d128}\u{1d250}-\u{1d252}\u{1d25b}\u{1d25c}\u{1d25f}\u{1d280}\u{1d281}\u{1e6e3}\u{1e6e6}\u{1e6ee}\u{1e6ef}\u{1e6f5}\u{e0020}-\u{e007f}\p{Grapheme_Extend}\p{Emoji_Modifier}]/u
const spacing = /[\p{Mc}\u0e33\u0eb3\u{11b61}\u{11b65}\u{11b67}]/u
const notSpacing =
  /[\u102b\u102c\u1038\u1062-\u1064\u1067-\u106d\u1083\u1087-\u108c\u108f\u109a-\u109c\u1a61\u1a63\u1a64\uaa7b\uaa7d\u{11720}\u{11721}]/u
const lead = /[\u1100-\u115f\ua960-\ua97c]/
const vowel = /[\u1160-\u11a7\ud7b0-\ud7c6\u{16d63}\u{16d67}-\u{16d6a}]/u
/** An emoji, or a place that Unicode keeps for one. */
const pictograph =
  /(?![\u{1f1ae}\u{1f777}-\u{1f77a}\u{1f7da}\u{1f7db}\u{1f7f1}-\u{1f7ff}\u{1f8d0}-\u{1f8d8}\u{1fa54}-\u{1fa57}])(?=\p{Extended_Pictographic})[\p{Emoji}\p{Unassigned}]/u
const trail = /[\u11a8-\u11ff\ud7cb-\ud7fb]/
/** A consonant that a linker before it joins to the cluster, as in the Devanagari क्ष. */
const consonant =
  /[\u0915-\u0939\u0958-\u095f\u0978-\u097f\u0995-\u09a8\u09aa-\u09b0\u09b2\u09b6-\u09b9\u09dc\u09dd\u09df\u09f0\u09f1\u0a95-\u0aa8\u0aaa-\u0ab0\u0ab2\u0ab3\u0ab5-\u0ab9\u0af9\u0b15-\u0b28\u0b2a-\u0b30\u0b32\u0b33\u0b35-\u0b39\u0b5c\u0b5d\u0b5f\u0b71\u0c15-\u0c28\u0c2a-\u0c39\u0c58-\u0c5a\u0d15-\u0d3a\u1000-\u102a\u103f\u1050-\u1055\u105a-\u105d\u1061\u1065\u1066\u106e-\u1070\u1075-\u1081\u108e\u1780-\u17b3\u1a20-\u1a54\u1b0b\u1b0c\u1b13-\u1b33\u1b45-\u1b4c\u1b83-\u1ba0\u1bae\u1baf\u1bbb-\u1bbd\ua989-\ua98b\ua98f-\ua9b2\ua9e0-\ua9e4\ua9e7-\ua9ef\ua9fa-\ua9fe\uaa60-\uaa6f\uaa71-\uaa73\uaa7a\uaa7e\uaa7f\uaae0-\uaaea\uabc0-\uabda\u{10a00}\u{10a10}-\u{10a13}\u{10a15}-\u{10a17}\u{10a19}-\u{10a35}\u{11103}-\u{11126}\u{11144}\u{11147}\u{11380}-\u{11389}\u{1138b}\u{1138e}\u{11390}-\u{113b5}\u{11900}-\u{11906}\u{11909}\u{1190c}-\u{11913}\u{11915}\u{11916}\u{11918}-\u{1192f}\u{11a00}\u{11a0b}-\u{11a32}\u{11a50}\u{11a5c}-\u{11a83}\u{11b0a}\u{11df1}\u{11f04}-\u{11f10}\u{11f12}-\u{11f33}]/u
/**
 * They join the next consonant to the cluster, whatever is before them: since Unicode 18 the rule
 * GB9c asks for no consonant there, and tx follows it. The engine has no property for them.
 */
const linker =
  /[\u094d\u09cd\u0acd\u0b4d\u0c4d\u0d4d\u1039\u17d2\u1a60\u1b44\u1bab\u1cf5\u1cf6\ua9c0\uaaf6\u{10a3f}\u{11133}\u{113d0}\u{1193e}\u{11a3a}\u{11a47}\u{11a99}\u{11f42}]/u

const isAscii = (point: string) => point >= ' ' && point <= '~'
/** Text with one cell for each character, which most text is. */
const isPlain = (text: string) => /^[ -~]*$/.test(text)
const isSyllable = (point: string) => point >= '\uac00' && point <= '\ud7a3'
/** Without a final consonant, so a vowel can follow. */
const isOpenSyllable = (point: string) => (point.charCodeAt(0) - 0xac00) % 28 === 0

/** As many as the text of a request can have, so that hostile text is not slower the second time. */
const maxKnown = 50_000

/** Keeps what was found for a character, because the patterns are slow and text repeats itself. */
function remember<Found>(find: (point: string) => Found): (point: string) => Found {
  const known = new Map<string, Found>()
  return (point) => {
    let found = known.get(point)
    if (found === undefined) {
      found = find(point)
      if (known.size === maxKnown) known.clear()
      known.set(point, found)
    }
    return found
  }
}

const kindOf = remember((point): Kind => {
  if (isAscii(point)) return 'other'
  if (point === '\u200d') return 'joiner'
  if (extend.test(point)) return 'extend'
  if (prepend.test(point)) return 'prepend'
  if (control.test(point)) return 'control'
  if (spacing.test(point) && !notSpacing.test(point)) return 'spacing'
  if (isSyllable(point)) return isOpenSyllable(point) ? 'vowel' : 'trail'
  if (lead.test(point)) return 'lead'
  if (vowel.test(point)) return 'vowel'
  if (trail.test(point)) return 'trail'
  if (/\p{Regional_Indicator}/u.test(point)) return 'flag'
  if (pictograph.test(point)) return 'pictograph'
  return consonant.test(point) ? 'consonant' : 'other'
})

/** Splits text into grapheme clusters: what a reader sees as one character. */
export function* clusters(text: string): Generator<string> {
  let start = 0
  let end = 0
  let before = ''
  let last: Kind | undefined
  let hasLinker = false
  let isOddFlag = false
  /** A pictograph comes before the marks here, or before them and a joiner. */
  let picture: 'none' | 'open' | 'joined' = 'none'
  for (const point of text) {
    const kind = kindOf(point)
    const isMark = kind === 'extend' || kind === 'joiner'
    const isJoined =
      last === 'control' || kind === 'control'
        ? before === '\r' && point === '\n'
        : isMark ||
          kind === 'spacing' ||
          last === 'prepend' ||
          (last === 'lead' && (kind === 'lead' || kind === 'vowel' || isSyllable(point))) ||
          (last === 'vowel' && (kind === 'trail' || kind === 'vowel') && !isSyllable(point)) ||
          (last === 'trail' && kind === 'trail' && !isSyllable(point)) ||
          (kind === 'consonant' && hasLinker) ||
          (kind === 'pictograph' && picture === 'joined') ||
          (kind === 'flag' && isOddFlag)
    if (!isJoined && end > start) {
      yield text.slice(start, end)
      start = end
    }
    end += point.length
    before = point
    last = kind
    // A non-joiner ends the effect of a linker, like any character that is not a mark.
    hasLinker = linker.test(point) || (hasLinker && isMark && point !== '\u200c')
    isOddFlag = kind === 'flag' && !isOddFlag
    if (kind === 'pictograph') picture = 'open'
    else if (kind === 'joiner' && picture === 'open') picture = 'joined'
    else if (kind !== 'extend' || picture === 'joined') picture = 'none'
  }
  if (end > start) yield text.slice(start)
}

/** Characters without a cell, beside those of `extend`. */
const zero =
  /[\p{Cc}\p{Default_Ignorable_Code_Point}\u0605\u070f\u0890\u0891\u08e2\u0d4e\u1160-\u11ff\ua8fa\ud7b0-\ud7c6\ud7cb-\ud7fb\u{111c2}\u{111c3}\u{113d1}\u{1193f}\u{11941}\u{11a84}-\u{11a89}\u{11d46}\u{11f02}]/u
/** Those of them that have one in tx. */
const narrow = /[\u2d7f\uff9e\uff9f]/
const wide =
  /(?!\p{Regional_Indicator})\p{Emoji_Presentation}|[\u1100-\u115f\u17a4\u17d8\u2329\u232a\u2630-\u2637\u268a-\u268f\u2e80-\u303e\u3041-\u3247\u3250-\ua48c\ua490-\ua4c6\ua960-\ua97c\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe6b\uff01-\uff60\uffe0-\uffe6\u{16fe0}-\u{19191}\u{191a0}-\u{191d2}\u{1aff0}-\u{1b2fb}\u{1d300}-\u{1d356}\u{1d360}-\u{1d376}\u{1f1ae}\u{1f200}-\u{1f265}\u{1f6d8}\u{1f6d9}\u{1f7da}\u{1fa8a}-\u{1fa8e}\u{1fac8}\u{1facc}\u{1facd}\u{1fadd}\u{1faea}\u{1faeb}\u{1faef}\u{1faf9}\u{1fafa}\u{20000}-\u{2fffd}\u{30000}-\u{3fffd}]/u
/** Characters in the ranges of `wide` that are not. */
const notWide =
  /[\u2e9a\u2ef4-\u2eff\u2fd6-\u2fef\u302a-\u302f\u3097-\u309a\u3100-\u3104\u3130\u3164\u318f\u31e6-\u31ee\u321f\ufe53\ufe67\u{16fe4}-\u{16fef}\u{16ff0}\u{16ff1}\u{16ff7}-\u{16fff}\u{18cdb}-\u{18cfe}\u{18d21}-\u{18d7f}\u{18df3}-\u{18dff}\u{1aff4}\u{1affc}\u{1afff}\u{1b129}-\u{1b131}\u{1b133}-\u{1b14f}\u{1b153}\u{1b154}\u{1b156}-\u{1b163}\u{1b169}-\u{1b16f}\u{1f203}-\u{1f20f}\u{1f23c}-\u{1f23f}\u{1f249}-\u{1f24f}\u{1f252}-\u{1f25f}]/u
/** Characters that a selector after them makes wide. */
const selectedWide = /(?!\p{Regional_Indicator})\p{Emoji}\ufe0f|[\u2018\u2019\u201c\u201d]\ufe01/u
/** Emoji that a selector after them makes narrow. The others stay wide in tx. */
const textEmoji =
  /(?:(?=\p{Emoji_Presentation})[\u2300-\u2bff]|[\u{1f004}\u{1f30d}-\u{1f30f}\u{1f315}\u{1f31c}\u{1f378}\u{1f393}\u{1f3a7}\u{1f3ac}-\u{1f3ae}\u{1f3c2}\u{1f3c4}\u{1f3c6}\u{1f3ca}\u{1f3e0}\u{1f3ed}\u{1f408}\u{1f415}\u{1f41f}\u{1f426}\u{1f442}\u{1f446}-\u{1f449}\u{1f44d}-\u{1f44e}\u{1f453}\u{1f46a}\u{1f47d}\u{1f4a3}\u{1f4b0}\u{1f4b3}\u{1f4bb}\u{1f4bf}\u{1f4cb}\u{1f4da}\u{1f4df}\u{1f4e4}-\u{1f4e6}\u{1f4ea}-\u{1f4ed}\u{1f4f7}\u{1f4f9}-\u{1f4fb}\u{1f508}\u{1f50d}\u{1f512}-\u{1f513}\u{1f550}-\u{1f567}\u{1f610}\u{1f687}\u{1f68d}\u{1f691}\u{1f694}\u{1f698}\u{1f6ad}\u{1f6b2}\u{1f6b9}-\u{1f6ba}\u{1f6bc}])\ufe0e/gu
/** Khmer consonants that a sign before them puts below another one, where they take no cell. */
const belowKhmer =
  /\u17d2(?:\u200d|(?=\p{Default_Ignorable_Code_Point})\p{Mark})*[\u1780-\u1782\u1784-\u1787\u1789-\u178c\u178e-\u1793\u1795-\u1798\u179b-\u179d\u17a0\u17a2\u17a7\u17ab\u17ac\u17af]/gu

const cellsOfPoint = remember((point) => {
  if (isAscii(point) || narrow.test(point)) return 1
  if (wide.test(point) && !notWide.test(point)) return 2
  return zero.test(point) || extend.test(point) ? 0 : 1
})

/** The cells of one cluster: 0, 1 or 2. */
export function cells(cluster: string): number {
  if (cluster.length === 1) return cellsOfPoint(cluster)
  if (/^\p{Cc}/u.test(cluster)) return 0
  if (selectedWide.test(cluster)) return 2
  let sum = 0
  for (const point of cluster.replace(textEmoji, 'a').replace(belowKhmer, '')) {
    sum += cellsOfPoint(point)
    if (sum >= 2) return 2
  }
  return sum
}

/** The cells that text takes in one line. */
export function width(text: string): number {
  if (isPlain(text)) return text.length
  let sum = 0
  for (const cluster of clusters(text)) sum += cells(cluster)
  return sum
}

/** Removes the spaces at the end, but not one that belongs to a cluster, as after U+0600. */
export function trimEnd(text: string): string {
  let end = text.length
  while (
    text[end - 1] === ' ' &&
    !prepend.test([...text.slice(Math.max(end - 3, 0), end - 1)].at(-1) ?? '')
  )
    end--
  return text.slice(0, end)
}

/** Text that is wider than the space loses its end, and gets `…` instead. */
export function cut(text: string, space: number): string {
  let used = 0
  let position = 0
  let kept = 0
  for (const cluster of clusters(text)) {
    used += cells(cluster)
    if (used > space) return `${trimEnd(text.slice(0, kept))}…`
    position += cluster.length
    if (used < space) kept = position
  }
  return text
}

/** The same for the start of the text. */
export function cutStart(text: string, space: number): string {
  let left = width(text)
  if (left <= space) return text
  let position = 0
  for (const cluster of clusters(text)) {
    left -= cells(cluster)
    position += cluster.length
    if (left < space) break
  }
  return `…${text.slice(position)}`
}

/** Text that tx accepts and draws in one line: no control characters and no half characters. */
export function clean(text: string): string {
  if (isPlain(text)) return text
  return text
    .replace(/\r\n|[\t\n\r]/g, ' ')
    .replace(/\p{Cc}/gu, '')
    .replace(/\p{Surrogate}/gu, '\ufffd')
}
