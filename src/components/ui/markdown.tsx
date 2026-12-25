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
import { gfmStrikethroughFromMarkdown } from 'mdast-util-gfm-strikethrough'
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table'
import { gfmTaskListItemFromMarkdown } from 'mdast-util-gfm-task-list-item'
import { gfmStrikethrough } from 'micromark-extension-gfm-strikethrough'
import { gfmTable } from 'micromark-extension-gfm-table'
import { gfmTaskListItem } from 'micromark-extension-gfm-task-list-item'
import * as React from 'react'
import { Prose, type ProseProps } from './prose'

interface MarkdownProps extends Omit<ProseProps, 'children' | 'dangerouslySetInnerHTML'> {
  children: string
  /** Shows images. Otherwise they are links, as loading one tells its host about the reader. */
  images?: boolean
}

/** Untrusted Markdown in `Prose`, with tables, task lists, strikethrough and bare links. */
function Markdown({ children, images = false, ...props }: MarkdownProps) {
  const content = React.useMemo(() => renderMarkdown(children, images), [children, images])
  return <Prose {...props}>{content}</Prose>
}

const maxLength = 100_000
const maxLines = 3000
const maxMarks = 2000
const maxBlock = 30_000
const maxContainers = 55
const maxDepth = 100

/** The quotes and lists that start on a line. */
const containers = /^(?:[ \t]*(?:>|(?:[-+*]|\d{1,9}[.)])(?![^ \t])))+/

/**
 * The parser's time grows with the square of the number of lines, quotes and lists. It also grows
 * with the square of the marks and of the size of a block, which is the text between two blank
 * lines: a mark makes it search the rest of the block, or read again what is in a pair. Deep
 * nesting overflows its stack. Text in a list is indented by at least two columns, so the
 * indentation shows how many lists a line can be in.
 */
function isTooComplex(source: string): boolean {
  if (source.length > maxLength) return true
  const text = source.replace(/\r\n?/g, '\n')
  let lines = 0
  for (const line of text.split('\n')) {
    const start = line.match(containers)?.[0] ?? ''
    const markers = count(start, /[>+*-]|\d+/g)
    const indentation = start.replace(/(?:[>+*-]|\d+[.)]) ?/g, '').replace(/\t/g, '    ')
    lines += 1 + markers
    if (indentation.length / 2 + markers > maxContainers || lines > maxLines) return true
  }
  const cost = text.split(/\n[ \t]*\n/).map((block) => {
    // The parser keeps each of these as a piece of its own, which takes longer than a letter.
    const size = block.length + 10 * count(block, /[\n\t\0\\&]/g)
    // Each backtick after a backslash can start another search for the end of code.
    const marks = count(block, /[*_~[]|!(?=\[)/g) + 3 * count(block, /\\`/g)
    return (marks / maxMarks) ** 2 + (size / maxBlock) ** 2
  })
  return cost.reduce((sum, share) => sum + share, 0) > 1
}

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0

/** React's server renderer can leave out what is nested hundreds of levels deep. */
const isTooDeep = (node: Nodes, levels = maxDepth): boolean =>
  levels < 0 || ('children' in node && node.children.some((child) => isTooDeep(child, levels - 1)))

const options = {
  extensions: [
    gfmTable(),
    gfmStrikethrough(),
    gfmTaskListItem(),
    // HTML is text like any other.
    { disable: { null: ['htmlFlow', 'htmlText'] } },
  ],
  mdastExtensions: [
    gfmTableFromMarkdown(),
    gfmStrikethroughFromMarkdown(),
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
  if (addedLength(root, definitions) > maxLength) return plainText(source)
  return renderNode(root, { images, definitions, inLink: false })
}

function findDefinitions(node: Nodes, found: Map<string, Definition>): void {
  if (node.type === 'definition' && !found.has(node.identifier)) found.set(node.identifier, node)
  if ('children' in node) for (const child of node.children) findDefinitions(child, found)
}

/** What references add to the text: each repeats the address and the title of its definition. */
function addedLength(node: Nodes, definitions: Context['definitions']): number {
  let length = 0
  if (node.type === 'linkReference' || node.type === 'imageReference') {
    const { url = '', title } = definitions.get(node.identifier) ?? {}
    // An image without a text shows its address.
    const isShown = node.type === 'imageReference' && !node.alt
    length = url.length * (isShown ? 2 : 1) + (title?.length ?? 0)
  }
  if ('children' in node)
    for (const child of node.children) length += addedLength(child, definitions)
  return length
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
    case 'blockquote':
      return <blockquote>{renderChildren(node, context)}</blockquote>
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
    case 'text':
      return context.inLink ? node.value : renderText(node.value, context)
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

function renderItem({ checked, children }: ListItem, loose: boolean, context: Context) {
  const isTask = typeof checked === 'boolean'
  return (
    <li className={isTask ? 'list-none' : undefined}>
      {each(children, (node, index) => {
        if (node.type !== 'paragraph') return renderNode(node, context)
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

// These have no flag to ignore case: with it, some letters outside ASCII would match, like the ſ.
/** What an email address or `www.` can follow. No email address has it, so none is read twice. */
const start = /(?<![^\s\p{Ps}\p{Pi}\p{Lo}\u3001-\u30ff\uff01-\uff65<>"',;»—]|\w')/u
/** Leaves out versions, like `node@20.x`, `react@19.0.0-beta` and `rails@v7.0.0.beta`. */
const emailAddress =
  /(?<mailto>mailto:)?[\w.+-]+@(?!v?\d+\.\d+\.)[\w-]+(?:\.[\w-]+)*\.(?:[a-z]{2,}|xn--[a-z\d-]+)(?![\p{Ll}\p{Lu}\p{M}\w@-]|\.[\p{L}\w-])/u
const www = /(?<www>www\.)(?=[\p{L}\p{N}])/u
const http = /(?<![a-z\d])https?:\/\/(?=[\p{L}\p{N}[])/u
const addresses = new RegExp(
  `${start.source}(?:(?<email>${emailAddress.source})|${www.source})|${http.source}`,
  'gu',
)

/**
 * Quotation marks end an address, but `'` and `’` can also be an apostrophe. Punctuation of Chinese
 * and Japanese ends one too, as these put no space after it.
 */
const webAddressEnd =
  /^(?:(?!’)[\s<>"\p{Pi}\p{Pf}‚„⹂…—\u200b\u3001-\u3003\u3008-\u301f\uff01-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]|['’](?![\p{L}\p{N}]))/u

/** Makes links of the bare addresses. */
function renderText(text: string, context: Context) {
  const parts: (string | Link)[] = []
  let done = 0
  const lowerCase = text.replace(/[A-Z]+/g, (letters) => letters.toLowerCase())
  for (let match = addresses.exec(lowerCase); match; match = addresses.exec(lowerCase)) {
    const { 0: found, index, groups } = match
    let end = groups?.email ? index + found.length : findEnd(text, index)
    addresses.lastIndex = end
    // What ends the sentence, also in Arabic and Hindi.
    while (/[!*,.:;?_~\u060c\u061b\u061f\u06d4\u0964]/.test(text.charAt(end - 1))) end--
    const value = text.slice(index, end)
    const scheme = groups?.www ? 'http://' : groups?.email && !groups.mailto ? 'mailto:' : ''
    parts.push(text.slice(done, index), {
      type: 'link',
      url: scheme + value,
      children: [{ type: 'text', value }],
    })
    done = end
  }
  if (done === 0) return text
  parts.push(text.slice(done))
  return each(parts, (part) => (typeof part === 'string' ? part : renderLink(part, part, context)))
}

const brackets: Record<string, string> = { '(': ')', '[': ']', '{': '}' }

/** Finds the end of a web address, which can be a bracket that opens before it. */
function findEnd(text: string, start: number): number {
  const open: (string | undefined)[] = []
  let end = start
  for (; end < text.length; end++) {
    const char = text.charAt(end)
    // Up to two more, as the letter after an apostrophe can take two.
    if (webAddressEnd.test(text.slice(end, end + 3))) break
    if (/[([{]/.test(char)) open.push(brackets[char])
    else if (/[)\]}]/.test(char) && open.pop() !== char) break
  }
  return end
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
  const columns = head?.children.length ?? 0
  const renderRow = (row: TableRow | undefined, Cell: 'th' | 'td') => {
    const cells = row?.children.slice(0, columns) ?? []
    const missing = columns - cells.length
    return (
      <tr>
        {each(cells, (cell, column) => (
          <Cell className={alignments[align?.[column] ?? 'none']}>
            {renderChildren(cell, context)}
          </Cell>
        ))}
        {/* One cell for all, as a short text can have many columns and many short rows. */}
        {missing > 0 && <Cell colSpan={missing} />}
      </tr>
    )
  }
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
