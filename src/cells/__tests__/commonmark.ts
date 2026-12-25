// Another parser of Markdown, which knows all of it, to compare the one of the cells with.
import type { List, Nodes, PhrasingContent } from 'mdast'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { gfmStrikethroughFromMarkdown } from 'mdast-util-gfm-strikethrough'
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table'
import { gfmTaskListItemFromMarkdown } from 'mdast-util-gfm-task-list-item'
import { gfmStrikethrough } from 'micromark-extension-gfm-strikethrough'
import { gfmTable } from 'micromark-extension-gfm-table'
import { gfmTaskListItem } from 'micromark-extension-gfm-task-list-item'
import type { Block } from '../markdown-blocks'
import { inline } from '../markdown-inline'

/** A block as nested lists: its name, and its blocks or its text with a sign for each look. */
export type Shape = (string | Shape)[]

const signs = { strong: '*', muted: '~' } as Record<string, string>
const tidy = (text: string) => text.replace(/[ \t]+/g, ' ').trim()

/** Texts and their looks. Looks without a text do not count. */
const join = (runs: { text: string; look: string }[]) => {
  const joined: { text: string; look: string }[] = []
  for (const { text, look } of runs) {
    const last = joined.at(-1)
    if (last?.look === look) last.text += text
    else if (text !== '') joined.push({ text, look })
  }
  return tidy(joined.map(({ text, look }) => (look ? `${look}{${text.trim()}}` : text)).join(''))
}

/** Tests write `HTTPS` for an address that is no link when it is bare. */
const isLink = (address: string) => address.startsWith('HTTPS://')

const readLink = (label: ReturnType<typeof read>, url: string, look: string) => {
  const address = isLink(url) ? url.replace('HTTPS', 'https') : ''
  const own = look.startsWith('(') || !address ? look : `(${address})`
  const text = label.map((run) => run.text).join('')
  if (text.trim() === '') return [{ text: url, look: own }]
  if (address) return label.map((run) => ({ ...run, look: own }))
  return url === '' || url === text ? label : [...label, { text: ` (${url})`, look }]
}

const read = (nodes: PhrasingContent[], look = ''): { text: string; look: string }[] =>
  nodes.flatMap((node) => {
    switch (node.type) {
      case 'text':
        return [{ text: node.value.replaceAll('\n', ' '), look }]
      case 'inlineCode':
        return [{ text: node.value.replaceAll('\n', ' '), look: '~' }]
      case 'break':
        return [{ text: '\n', look }]
      case 'image':
        return readLink([{ text: node.alt ?? '', look }], node.url, look)
      case 'link':
        return readLink(read(node.children, look), node.url, look)
      case 'delete':
        return read(node.children, '~')
      case 'emphasis':
      case 'strong':
        return read(node.children, look || '*')
      default:
        throw new Error(node.type)
    }
  })

/** The lines without the empty ones at the end, which parsers do not agree on. */
const codeOf = (lines: string[]) => lines.map(tidy).join('\n').trimEnd().split('\n')

const isLoose = ({ spread, children }: List) => !!spread || children.some((item) => item.spread)

const shapeOf = (node: Nodes): Shape => {
  switch (node.type) {
    case 'heading':
    case 'paragraph':
      return [node.type, join(read(node.children))]
    case 'code':
      return ['code', ...codeOf(node.value.split('\n'))]
    case 'thematicBreak':
      return ['rule']
    case 'blockquote':
      return ['quote', ...node.children.map(shapeOf)]
    case 'list':
      return [
        'list',
        `${node.start ?? '-'} ${isLoose(node)}`,
        ...node.children.map(({ checked, children }): Shape => {
          const [first = [], ...others] = children.map(shapeOf)
          if (typeof checked !== 'boolean') return ['item', ...children.map(shapeOf)]
          return ['item', [first[0] ?? '', `[${checked ? 'x' : ' '}] ${first[1]}`], ...others]
        }),
      ]
    case 'table':
      return [
        'table',
        ...(node.align ?? []).map((align) => (align === 'left' || !align ? 'start' : align)),
        ...node.children.map(({ children }) =>
          children.slice(0, node.align?.length).map((cell) => join(read(cell.children))),
        ),
      ]
    default:
      throw new Error(node.type)
  }
}

export function expected(text: string): Shape {
  const root = fromMarkdown(text, {
    extensions: [
      gfmTable(),
      gfmStrikethrough(),
      gfmTaskListItem(),
      { disable: { null: ['htmlFlow', 'htmlText', 'definition'] } },
    ],
    mdastExtensions: [
      gfmTableFromMarkdown(),
      gfmStrikethroughFromMarkdown(),
      gfmTaskListItemFromMarkdown(),
    ],
  })
  return root.children.map(shapeOf)
}

const textOf = (text: string) =>
  join(
    inline(text).map(({ text, href, variable = '' }) => ({
      text,
      look: href ? `(${href})` : (signs[variable] ?? ''),
    })),
  )

/** What the parser of the cells finds, in the same form. */
export const found = (blocks: Block[]): Shape =>
  blocks.map((block): Shape => {
    switch (block.type) {
      case 'heading':
      case 'paragraph':
        return [block.type, textOf(block.lines.join('\n'))]
      case 'code':
        return ['code', ...codeOf(block.lines)]
      case 'rule':
        return ['rule']
      case 'quote':
        return ['quote', ...found(block.children)]
      case 'list':
        return [
          'list',
          `${block.start ?? '-'} ${block.isLoose}`,
          ...block.items.map((item): Shape => ['item', ...found(item)]),
        ]
      case 'table':
        return [
          'table',
          ...block.align.map((side) => (side === 'end' ? 'right' : side)),
          ...block.rows.map((row) => row.map(textOf)),
        ]
      default:
        throw new Error('unknown block')
    }
  })
