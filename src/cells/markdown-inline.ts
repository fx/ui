// Finds the emphasis, code and links in the text of a block of Markdown, as CommonMark does:
// https://spec.commonmark.org/0.31.2/#phase-2-inline-structure
import { addressOf } from './address.ts'
import type { Role } from './api.ts'
import { trim } from './markdown-blocks.ts'
import { clean } from './measure.ts'

/** Text with one look. A line break has a run of its own. */
export interface Run {
  text: string
  variable?: Role
  href?: string
}

/** A part of the text. The numbers say how many ranges start here, less those that end. */
interface Part {
  text: string
  isCode: boolean
  strong: number
  struck: number
}

/** A row of `*`, `_` or `~`, which can start and end emphasis. */
interface Delimiter {
  mark: string
  /** The index of its part. */
  part: number
  size: number
  /** How much of it is not used yet. */
  left: number
  canOpen: boolean
  canClose: boolean
}

/** A `[` that can start a link. */
interface Bracket {
  part: number
  delimiters: number
  /** Where the text of the link starts. */
  from: number
  isImage: boolean
  /** How many parts with a text to see are before it. */
  shown: number
}

interface Link {
  from: number
  end: number
  href: string
}

/** CommonMark asks for three at least. */
const maxParentheses = 8

const special = /[\\`*_~[\]!<&\n]|https?:\/\/(?=[\p{L}\p{N}])/gu
const escapable = /[!-/:-@[-`{-~]/
const entity = /&(?:#(\d{1,7})|#[xX]([\da-fA-F]{1,6})|([a-z]+));/y
const escaped = new RegExp(`\\\\([!-/:-@[-\`{-~])|${entity.source}`, 'g')
const autolink =
  /<(?:([a-z][a-z\d+.-]{1,31}:[^ \n<>]*)|([\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d-]+(?:\.[a-z\d-]+)*))>/iy
const space = / *\n? */y
const bracketed = /<((?:\\.|[^\\<>\n])*)>/y
const plain = /(?:\\[!-/:-@[-`{-~]|[^ \n()])+|[()]/y
const title = /"(?:\\[\s\S]|[^\\"])*"|'(?:\\[\s\S]|[^\\'])*'|\((?:\\[\s\S]|[^\\()])*\)/y
/**
 * Quotation marks end a bare address, but `'` and `’` can also be an apostrophe. Most signs of Chinese
 * and Japanese end one too. The `Markdown` component has the same rules.
 */
const bare =
  /(?:[^\s<>"'&`\\\p{Pi}\p{Pf}‚„⹂…—\u200b\u3001-\u3003\u3008-\u301f\uff01-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]+|['’](?=[\p{L}\p{N}])|&(?!(?:[lg]t|quot|nbsp);)|\\_)+/uy
/** What ends the sentence, also in Arabic and Hindi, or is the backslash before it. */
const sentenceEnd = /[!*,.:;?_~\\\u060c\u061b\u061f\u06d4\u0964]/
const closers: Record<string, string> = { '(': ')', '[': ']', '{': '}' }

const entities = new Map(
  'amp& lt< gt> quot" apos\' nbsp\xa0 copy© reg® trade™ hellip… ndash– mdash— middot· bull• deg° times× euro€ larr← rarr→'
    .split(' ')
    .map((pair) => [pair.slice(0, -1), pair.slice(-1)]),
)

function exec(pattern: RegExp, text: string, at: number) {
  pattern.lastIndex = at
  return pattern.exec(text)
}

/** The length of an entity and its character. An unknown one is text. */
function entityAt(text: string, at: number): [size: number, char: string] {
  const [found = '&', decimal, hex, name = ''] = exec(entity, text, at) ?? []
  if (!decimal && !hex) {
    const char = entities.get(name)
    return char ? [found.length, char] : [1, '&']
  }
  const code = decimal ? Number(decimal) : Number.parseInt(hex ?? '', 16)
  const isKnown = code > 0 && code <= 0x10ffff
  return [found.length, isKnown ? clean(String.fromCodePoint(code)) : '\ufffd']
}

/** An address without its backslashes and entities. */
const decode = (text: string) =>
  text.replace(escaped, (found, char) => {
    const [size, known] = entityAt(found, 0)
    return char ?? (size > 1 ? known : found)
  })

/** The address in `(address "title")` and where that ends. */
function targetAt(text: string, at: number): { address: string; end: number } | undefined {
  if (text[at] !== '(') return undefined
  const skip = (from: number) => from + (exec(space, text, from)?.[0].length ?? 0)
  const start = skip(at + 1)
  let [{ length } = '', address] = exec(bracketed, text, start) ?? []
  if (address === undefined) {
    if (text[start] === '<') return undefined
    let depth = 0
    for (;;) {
      const [part] = exec(plain, text, start + length) ?? []
      if (!part || (part === ')' && depth-- === 0)) break
      if (part === '(' && ++depth > maxParentheses) return undefined
      length += part.length
    }
    if (depth > 0) return undefined
    address = text.slice(start, start + length)
  }
  let end = skip(start + length)
  const [name] = (end > start + length && exec(title, text, end)) || []
  if (name) end = skip(end + name.length)
  return text[end] === ')' ? { address: decode(address), end: end + 1 } : undefined
}

/** Whether two rows of marks can be around emphasis. */
function isPair(opener: Delimiter, closer: Delimiter): boolean {
  if (opener.mark !== closer.mark) return false
  if (opener.mark === '~') return opener.size === closer.size
  const isEither = opener.canClose || closer.canOpen
  return !isEither || (opener.size + closer.size) % 3 !== 0 || opener.size % 3 === 0
}

/** Finds the pairs of some marks, and takes them from the text. Returns how many rows are all gone. */
function pair(delimiters: Delimiter[], parts: Part[]): number {
  const openers: Delimiter[] = []
  /** The last opener that marks of a kind were compared with, so that none does it twice. */
  const compared = new Map<string, number>()
  for (const closer of delimiters) {
    const { mark, size, canOpen, canClose } = closer
    const kind = `${mark}${canOpen}${size % 3}`
    while (canClose && closer.left > 0) {
      const last = compared.get(kind) ?? -1
      const index = openers.findLastIndex((opener) => opener.part <= last || isPair(opener, closer))
      const opener = openers[index]
      if (!opener || opener.part <= last) {
        compared.set(kind, openers.at(-1)?.part ?? -1)
        break
      }
      const look = mark === '~' ? 'struck' : 'strong'
      const start = parts[opener.part + 1]
      const end = parts[closer.part]
      if (start) start[look]++
      if (end) end[look]--
      const used = Math.min(2, opener.left, closer.left)
      opener.left -= used
      closer.left -= used
      openers.length = opener.left > 0 ? index + 1 : index
    }
    if (canOpen && closer.left > 0) openers.push(closer)
  }
  let gone = 0
  for (const { mark, part, left } of delimiters) {
    const own = parts[part]
    if (own) own.text = mark.repeat(left)
    if (left === 0) gone++
  }
  return gone
}

/** The runs of parts with the same look. */
function merge(parts: Part[], links: Link[]): Run[] {
  const runs: Run[] = []
  let strong = 0
  let struck = 0
  let next = 0
  for (const [index, part] of parts.entries()) {
    strong += part.strong
    struck += part.struck
    if (part.text === '') continue
    while (index >= (links[next]?.end ?? Number.POSITIVE_INFINITY)) next++
    const link = links[next]
    const run: Run = { text: part.text }
    if (link && index >= link.from) {
      run.href = link.href
      run.variable = 'strong'
    } else if (part.isCode || struck > 0) run.variable = 'muted'
    else if (strong > 0) run.variable = 'strong'
    const last = runs.at(-1)
    const isSame = last?.variable === run.variable && last?.href === run.href
    if (last && isSame && last.text !== '\n' && run.text !== '\n') last.text += run.text
    else runs.push(run)
  }
  return runs
}

/** The space of Unicode, which has fewer characters than `\s`, or the start or end of the text. */
const isSpace = (char: string) => char === '' || /[\p{Zs}\n]/u.test(char)
const isSign = (char: string) => /[\p{P}\p{S}]/u.test(char)

/** Reads the text of one block, and returns its runs without the signs around them. */
export function inline(source: string): Run[] {
  const text = trim(source)
    .split('\n')
    .map((line) => clean(/\t *$/.test(line) ? `${trim(line)} ` : line))
    .join('\n')
  if (!/[\\`*_~[\]!<&\n:]/.test(text)) return [{ text }]
  const parts: Part[] = []
  const delimiters: Delimiter[] = []
  const brackets: Bracket[] = []
  /** This many brackets have a link in them, so they start none. */
  let closed = 0
  const links: Link[] = []
  /** Where the last row of backticks of each length starts. */
  const ticks = new Map<number, number>()
  for (const { 0: row, index } of text.matchAll(/`+/g)) ticks.set(row.length, index)

  let shown = 0
  const push = (part: string, isCode = false) => {
    parts.push({ text: part, isCode, strong: 0, struck: 0 })
    if (/\S/.test(part)) shown++
  }
  /** Makes a link of the parts from one on. It takes the place of those in it, also if refused. */
  const link = (from: number, href: string | undefined) => {
    while ((links.at(-1)?.from ?? -1) >= from) links.pop()
    if (href !== undefined) links.push({ from, end: parts.length, href })
  }

  // Each of these handles the sign at an index, and returns where it ends.
  const readMarks = (mark: string, at: number) => {
    let end = at + 1
    while (text[end] === mark) end++
    const size = end - at
    // Some signs take two units of the text.
    const before = [...text.slice(Math.max(at - 2, 0), at)].at(-1) ?? ''
    const [after = ''] = text.slice(end, end + 2)
    // Other marks can be beside `~`, as in `*~~a~~*b`.
    const isBeside = (char: string) => char === '~' && mark !== '~'
    const isLeft =
      isBeside(after) || (!isSpace(after) && (!isSign(after) || isSpace(before) || isSign(before)))
    const isRight =
      isBeside(before) || (!isSpace(before) && (!isSign(before) || isSpace(after) || isSign(after)))
    const isFree = mark !== '~' || size < 3
    delimiters.push({
      mark,
      part: parts.length,
      size,
      left: size,
      canOpen: isFree && isLeft && (mark !== '_' || !isRight || isSign(before)),
      canClose: isFree && isRight && (mark !== '_' || !isLeft || isSign(after)),
    })
    push('')
    shown++
    return end
  }
  const readCode = (at: number) => {
    let start = at + 1
    while (text[start] === '`') start++
    const row = text.slice(at, start)
    if ((ticks.get(row.length) ?? 0) <= at) {
      push(row)
      return start
    }
    let end = text.indexOf(row, start)
    // A longer row does not end it.
    while (text[end + row.length] === '`') {
      while (text[end] === '`') end++
      end = text.indexOf(row, end)
    }
    const code = text.slice(start, end).replaceAll('\n', ' ')
    const isPadded = code.startsWith(' ') && code.endsWith(' ') && /[^ ]/.test(code)
    push(isPadded ? code.slice(1, -1) : code, true)
    return end + row.length
  }
  const readBracket = (at: number) => {
    const isImage = text[at] === '!'
    const from = isImage ? at + 2 : at + 1
    const part = parts.length
    push(text.slice(at, from))
    brackets.push({ part, delimiters: delimiters.length, from, isImage, shown })
    return from
  }
  const readTarget = (at: number) => {
    const opener = brackets.pop()
    const isOpen = opener && (opener.isImage || brackets.length >= closed)
    const target = isOpen && targetAt(text, at + 1)
    closed = Math.min(closed, brackets.length)
    if (!target) {
      push(']')
      return at + 1
    }
    const { address, end } = target
    shown -= pair(delimiters.splice(opener.delimiters), parts)
    const bracket = parts[opener.part]
    if (bracket) bracket.text = ''
    const label = text.slice(opener.from, at)
    const href = addressOf(address)
    if (shown === opener.shown) push(address)
    else if (href === undefined && address !== '' && address !== label) push(` (${address})`)
    // The sign that starts it is not shown.
    shown--
    link(opener.part, href)
    if (!opener.isImage) closed = brackets.length
    return end
  }
  const readAutolink = (at: number) => {
    const [found = '<', web, mail] = exec(autolink, text, at) ?? []
    push(web ?? mail ?? found)
    link(parts.length - 1, addressOf(web ?? `mailto:${mail}`))
    return at + found.length
  }
  const readAddress = (at: number) => {
    const [found = ''] = exec(bare, text, at) ?? []
    const open: (string | undefined)[] = []
    let size = 0
    for (; size < found.length; size++) {
      const char = found.charAt(size)
      if (/[([{]/.test(char)) open.push(closers[char])
      else if (/[)\]}]/.test(char) && open.pop() !== char) break
    }
    while (sentenceEnd.test(found.charAt(size - 1))) size--
    const address = decode(found.slice(0, size))
    push(address)
    link(parts.length - 1, addressOf(address))
    return at + size
  }

  let position = 0
  for (let next = exec(special, text, 0); next; next = exec(special, text, position)) {
    const { 0: sign, index } = next
    let end = index
    if (sign === '\n') while (text[end - 1] === ' ' && end > position) end--
    if (end > position) push(text.slice(position, end))
    position = index + sign.length
    const after = text.charAt(position)
    if (sign === '\n') push(index - end > 1 ? '\n' : ' ')
    else if (sign === '\\' && (after === '\n' || escapable.test(after))) {
      push(after)
      position++
    } else if (sign === '`') position = readCode(index)
    else if (sign === '*' || sign === '_' || sign === '~') position = readMarks(sign, index)
    else if (sign === '[' || (sign === '!' && after === '[')) position = readBracket(index)
    else if (sign === ']') position = readTarget(index)
    else if (sign === '<') position = readAutolink(index)
    else if (sign === '&') {
      const [size, char] = entityAt(text, index)
      push(char)
      position = index + size
    } else if (sign.length > 1 && !/[a-z\d]/i.test(text.charAt(index - 1)))
      position = readAddress(index)
    else push(sign)
  }
  if (position < text.length) push(text.slice(position))
  pair(delimiters, parts)
  return merge(parts, links)
}
