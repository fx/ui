import { fromMarkdown } from 'mdast-util-from-markdown'
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table'
import { gfmTable } from 'micromark-extension-gfm-table'

const files = import.meta.glob<string>(
  ['../manual/*.md', '../{browser-modules,cells,tokens,utilities,web-faces}.md'],
  {
    eager: true,
    import: 'default',
    query: '?raw',
  },
)

const generatedNotices: Readonly<Record<string, string>> = {
  'docs/tokens.md': '<!-- Generated from src/tokens by `bun run tokens`. Do not edit. -->',
  'docs/utilities.md':
    '<!-- Generated from src/browser/utilities.ts by `bun run utilities`. Do not edit. -->',
}

function normalizeUtilityTable(markdown: string) {
  const tree = fromMarkdown(markdown, {
    extensions: [gfmTable()],
    mdastExtensions: [gfmTableFromMarkdown()],
  })
  const breaks = tree.children
    .filter((node) => node.type === 'table')
    .flatMap(({ children }) => children)
    .flatMap(({ children }) => children)
    .flatMap(({ children }) =>
      children.flatMap((node) => {
        const start = node.position?.start.offset
        const end = node.position?.end.offset
        return node.type === 'html' &&
          /^<br\s*\/?>$/i.test(node.value) &&
          start !== undefined &&
          end !== undefined
          ? [{ start, end }]
          : []
      }),
    )
  return breaks.reduceRight(
    (source, { start, end }) => `${source.slice(0, start)}, ${source.slice(end)}`,
    markdown,
  )
}

export function readManual(file: string) {
  const markdown = files[`../${file.slice('docs/'.length)}`]
  const notice = generatedNotices[file]
  if (!markdown || !notice) return markdown

  const source = markdown.startsWith(`${notice}\n`)
    ? markdown.slice(notice.length).trimStart()
    : markdown
  return file === 'docs/utilities.md' ? normalizeUtilityTable(source) : source
}
