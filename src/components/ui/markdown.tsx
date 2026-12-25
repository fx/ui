import { Square, SquareCheck } from 'lucide-react'
import type {
  Definition,
  Image,
  ImageReference,
  Link,
  LinkReference,
  ListItem,
  Nodes,
  Parents,
  Table,
  TableRow,
} from 'mdast'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { gfmAutolinkLiteralFromMarkdown } from 'mdast-util-gfm-autolink-literal'
import { gfmStrikethroughFromMarkdown } from 'mdast-util-gfm-strikethrough'
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table'
import { gfmTaskListItemFromMarkdown } from 'mdast-util-gfm-task-list-item'
import { gfmAutolinkLiteral } from 'micromark-extension-gfm-autolink-literal'
import { gfmStrikethrough } from 'micromark-extension-gfm-strikethrough'
import { gfmTable } from 'micromark-extension-gfm-table'
import { gfmTaskListItem } from 'micromark-extension-gfm-task-list-item'
import type { Construct } from 'micromark-util-types'
import * as React from 'react'
import { Prose, type ProseProps } from './prose'

interface MarkdownProps extends Omit<ProseProps, 'children' | 'dangerouslySetInnerHTML'> {
  children: string
  /** Shows images. Otherwise they are links, as loading one tells its host about the reader. */
  images?: boolean
}

/** Untrusted Markdown, with GitHub's tables, task lists, strikethrough and bare links, as `Prose`. */
function Markdown({ children, images = false, ...props }: MarkdownProps) {
  const content = React.useMemo(() => renderMarkdown(children, images), [children, images])
  return <Prose {...props}>{content}</Prose>
}

const maxLength = 100_000
const maxLines = 4000
const maxMarks = 2000
const maxBlock = 30_000
const maxContainers = 55
const maxDepth = 100

/** The quotes and lists that start on a line. */
const containers = /^(?:[ \t]*(?:>|(?:[-+*]|\d{1,9}[.)])(?![^ \t])))+/

/** Punctuation that the parser reads again from each character, in case a bare link ends there. */
const longPunctuation = /(?:[!"'),.:;?\]_~*]|&[a-z]+;){201}/i

/**
 * The parser's time grows with the square of the number of lines, quotes and lists, and of the
 * marks and the length of a block, the text between two blank lines. Deep nesting overflows its stack. Text in a list is indented by
 * at least two columns, so the indentation shows how many lists a line can be in.
 */
function isTooComplex(source: string): boolean {
  if (source.length > maxLength || longPunctuation.test(source)) return true
  const text = source.replace(/\r\n?/g, '\n')
  let lines = 0
  for (const line of text.split('\n')) {
    const start = line.match(containers)?.[0] ?? ''
    const markers = count(start, /[>+*-]|\d+/g)
    const indentation = start.replace(/(?:[>+*-]|\d+[.)]) ?/g, '').replace(/\t/g, '    ')
    lines += 1 + markers
    if (indentation.length / 2 + markers > maxContainers || lines > maxLines) return true
  }
  const blocks = text.split(/\n[ \t]*\n/)
  const cost = blocks.reduce(
    (sum, block) =>
      sum + (count(block, /[!*_~[<]|\\`/g) / maxMarks) ** 2 + (block.length / maxBlock) ** 2,
    0,
  )
  return cost > 1
}

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0

/** React's server renderer can leave out what is nested hundreds of levels deep. */
const isTooDeep = (node: Nodes, levels = maxDepth): boolean =>
  levels < 0 || ('children' in node && node.children.some((child) => isTooDeep(child, levels - 1)))

/**
 * Bare links, without the slow part: after an open bracket the extension makes none, but goes
 * back through all the text to that bracket at every word.
 */
function bareLinks(): ReturnType<typeof gfmAutolinkLiteral> {
  const skipInBrackets = (construct: Construct): Construct => ({
    ...construct,
    tokenize(effects, ok, nok) {
      const isInBrackets = this._labelStarts?.some((start) => !start._balanced)
      return isInBrackets ? nok : construct.tokenize.call(this, effects, ok, nok)
    },
  })
  const text = Object.entries(gfmAutolinkLiteral().text ?? {}).map(([code, constructs]) => [
    code,
    [constructs ?? []].flat().map(skipInBrackets),
  ])
  return { text: Object.fromEntries(text) }
}

const options = {
  extensions: [gfmTable(), gfmStrikethrough(), bareLinks(), gfmTaskListItem()],
  mdastExtensions: [
    gfmTableFromMarkdown(),
    gfmStrikethroughFromMarkdown(),
    gfmAutolinkLiteralFromMarkdown(),
    gfmTaskListItemFromMarkdown(),
  ],
}

interface Context {
  images: boolean
  definitions: ReadonlyMap<string, Definition>
  inLink: boolean
}

function renderMarkdown(text: string, images: boolean): React.ReactNode {
  // The parser skips a byte order mark, so the check must not see any.
  const source = text.replace(/^\uFEFF+/, '')
  if (isTooComplex(source)) return plainText(source)
  const root = fromMarkdown(source, options)
  if (isTooDeep(root)) return plainText(source)
  const definitions = new Map<string, Definition>()
  findDefinitions(root, definitions)
  return renderNode(root, { images, definitions, inLink: false })
}

function findDefinitions(node: Nodes, found: Map<string, Definition>): void {
  if (node.type === 'definition' && !found.has(node.identifier)) found.set(node.identifier, node)
  if ('children' in node) for (const child of node.children) findDefinitions(child, found)
}

const plainText = (text: string) => <p className="whitespace-pre-wrap">{text}</p>

const elements = {
  delete: 'del',
  emphasis: 'em',
  paragraph: 'p',
  strong: 'strong',
} as const

function renderNode(node: Nodes, context: Context): React.ReactNode {
  switch (node.type) {
    case 'root':
      return each(node.children, (child) => renderBlock(child, context))
    case 'blockquote':
      return <blockquote>{each(node.children, (child) => renderBlock(child, context))}</blockquote>
    case 'delete':
    case 'emphasis':
    case 'paragraph':
    case 'strong': {
      const Element = elements[node.type]
      return <Element>{renderChildren(node, context)}</Element>
    }
    case 'heading': {
      const Heading = `h${node.depth}` as const
      return <Heading>{renderChildren(node, context)}</Heading>
    }
    case 'thematicBreak':
      return <hr />
    case 'break':
      return <br />
    case 'inlineCode':
      return <code>{node.value}</code>
    case 'code':
      return (
        <pre>
          <code>{node.value}</code>
        </pre>
      )
    case 'list': {
      const loose = node.spread || node.children.some(({ spread }) => spread)
      const items = each(node.children, (item) => renderItem(item, !!loose, context))
      return node.ordered ? <ol start={node.start ?? 1}>{items}</ol> : <ul>{items}</ul>
    }
    case 'table':
      return renderTable(node, context)
    case 'link':
      return renderLink(node, node, context)
    case 'linkReference':
      return renderLink(node, context.definitions.get(node.identifier), context)
    case 'image':
      return renderImage(node, node, context)
    case 'imageReference':
      return renderImage(node, context.definitions.get(node.identifier), context)
    case 'definition':
      return null
    default:
      if ('children' in node) return renderChildren(node, context)
      return 'value' in node ? node.value : null
  }
}

function each<Item>(
  items: readonly Item[],
  render: (item: Item, index: number) => React.ReactNode,
) {
  return items.map((item, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the items have no other identity
    <React.Fragment key={index}>{render(item, index)}</React.Fragment>
  ))
}

function renderChildren(parent: Parents, context: Context) {
  return each<Nodes>(parent.children, (node) => renderNode(node, context))
}

const renderBlock = (node: Nodes, context: Context) =>
  node.type === 'html' ? plainText(node.value) : renderNode(node, context)

function renderItem({ checked, children }: ListItem, loose: boolean, context: Context) {
  const isTask = typeof checked === 'boolean'
  return (
    <li className={isTask ? 'list-none' : undefined}>
      {each(children, (node, index) => {
        if (node.type !== 'paragraph') return renderBlock(node, context)
        const content = (
          <>
            {isTask && index === 0 && <TaskMark done={checked} />}
            {renderChildren(node, context)}
          </>
        )
        return loose ? <p>{content}</p> : content
      })}
    </li>
  )
}

/** Takes the place of the bullet. */
function TaskMark({ done }: { done: boolean }) {
  const Icon = done ? SquareCheck : Square
  return (
    <Icon
      role="img"
      aria-label={done ? 'Done' : 'Not done'}
      className="mr-2 -ml-5.5 inline size-3.5 align-[-0.125em]"
    />
  )
}

function renderTable({ align, children: [head, ...body] }: Table, context: Context) {
  const renderRow = (row: TableRow | undefined, Cell: 'th' | 'td') => (
    <tr>
      {each(row?.children ?? [], (cell, column) => (
        <Cell className={alignments[align?.[column] ?? 'none']}>
          {renderChildren(cell, context)}
        </Cell>
      ))}
    </tr>
  )
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for forms
    <div
      role="group"
      aria-label="Table"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Safari's keyboard does not scroll it otherwise
      tabIndex={0}
      className="my-6 overflow-x-auto outline-ring/50 -outline-offset-3 wrap-normal focus-visible:outline-3 [&>table]:my-0"
    >
      <table>
        <thead>{renderRow(head, 'th')}</thead>
        {body.length > 0 && <tbody>{each(body, (row) => renderRow(row, 'td'))}</tbody>}
      </table>
    </div>
  )
}

const alignments = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
  none: undefined,
}

const linkSchemes = ['http:', 'https:', 'mailto:', 'tel:']

type Target = Pick<Definition, 'url' | 'title'> | undefined

function renderLink(node: Link | LinkReference, target: Target, context: Context) {
  const text = renderChildren(node, { ...context, inLink: true })
  if (context.inLink || !target || !hasScheme(target.url, linkSchemes)) return text
  return (
    <a href={target.url} title={target.title ?? undefined}>
      {text}
    </a>
  )
}

function renderImage(node: Image | ImageReference, target: Target, { images, inLink }: Context) {
  const alt = node.alt ?? ''
  if (!target || !hasScheme(target.url, ['http:', 'https:'])) return alt
  const title = target.title ?? undefined
  if (images) return <img src={target.url} alt={alt} title={title} />
  const text = alt || target.url
  if (inLink) return text
  return (
    <a href={target.url} title={title}>
      {text}
    </a>
  )
}

/** Reads the scheme as the browser will, which skips some characters. A relative address gets https. */
function hasScheme(url: string, schemes: readonly string[]): boolean {
  try {
    return schemes.includes(new URL(url, 'https://example.com').protocol)
  } catch {
    return false
  }
}

export { Markdown }
export type { MarkdownProps }
