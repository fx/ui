// Generates llms.txt: how to use the library, from docs/manual/, a reference of all it exports, and the
// functions for tx plugins, from docs/cells.md and their types.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { utilityGroups } from '../src/browser/utilities'
import { controlSizes, radius, radiusScale, themeTokens } from '../src/tokens/themes'
import { animations, fonts, textSizes } from '../src/tokens/tokens'
import { writeOrCheck } from './generated-files'
import { type Entry, type Reference, renderReference } from './llms-reference'

const root = join(import.meta.dirname, '..')
const repository = 'https://github.com/fx/ui/blob/main'

const entries: readonly Entry[] = [
  ['@fx/ui', 'src/core.ts'],
  ['@fx/ui/charts', 'src/charts.ts'],
  ['@fx/ui/markdown', 'src/markdown.ts'],
]

/** Manual sections in the order they appear in the plain-text guide. */
const guide = [
  ['getting-started.md', ['Installation', 'Setup']],
  ['composition.md', ['Composing with `render`']],
  ['theming.md', ['Themes', 'Light and dark', 'Following a host theme', 'Right to left']],
  ['getting-started.md', ['Without a bundler']],
  ['patterns.md', ['Patterns']],
  ['charts.md', ['Charts']],
  [
    'components.md',
    [
      'Markdown',
      'Status colours',
      'Tables',
      'Collapsible',
      'Combobox',
      'Toasts',
      'Confirmations and sheets',
      'Toggle groups',
      'Date ranges',
      'Copy buttons',
      'Links in text',
      'Comment threads',
    ],
  ],
] as const

const cells = 'Functions of the tx plugin `ui`'

const introduction = `# @fx/ui

> React components with Tailwind CSS v4 styles, on Base UI primitives, and larger patterns made of them. Functions that draw cells for tx plugins. This file describes all of the public API.

It has these parts:

- Guide: how to install, set up and use the library, with examples
- ${entries.map(([path]) => `Exports of ${path}`).join('\n- ')}
- ${cells}: tabs, wrapped text, key hints, tables, searchable lists and Markdown for a screen made of cells, without React
- Utility classes
- Design tokens

More documentation:

- [Manual](${repository}/docs/manual/index.md): installation, styling, recipes and migration
- [Documentation site](https://ui.fx.gd/)
- [Browser modules](${repository}/docs/browser-modules.md): the build for pages without a bundler. An import map gives its modules the import paths used here
- [Write a tx web face](${repository}/docs/web-faces.md): a page that \`tx web\` shows, step by step, with a list, a form, a board, a chart and Markdown
- [Design tokens](${repository}/docs/tokens.md): their values in each theme, light and dark, and how they follow a host theme
- [Utility classes](${repository}/docs/utilities.md): those in the browser stylesheet
- [Base UI](https://base-ui.com/react/overview/quick-start): the primitives, with every prop explained

# Guide`

const renderNotes = (variantProps: Reference['variantProps']) => `# How to read the exports

Import each name from the path in the title of its part. A \`##\` title is one module, and each \`###\` title below it has the names that it exports. A component stands together with the type of its props.

- "Extends \`<div>\`" means that the component also takes the props of that element or component and passes them on: for an element \`className\`, \`style\`, \`ref\` and \`children\` too. A prop after "without" is not in its type.
- Classes in \`className\` win over conflicting ones of the component. A function that takes the state and returns them works where the type allows one. Give it to the component itself, not to the element in \`render\`: Base UI joins a function there as text.
- "Base UI props" are those that the Base UI part adds. A part that draws an element also takes \`render\`, which replaces the element. Rare props are left out: see the page of the primitive at \`https://base-ui.com/react/components/\`.
- \`nativeButton\` says whether the element in \`render\` is a \`<button>\`.
- \`EventDetails\` is an object of Base UI about the change. It has the \`reason\` and the \`event\`. In \`onOpenChange\`, \`onValueChange\` and the like, its \`cancel()\` stops the component from changing its own state.
- \`Focus\` is what takes the focus when a popup opens or closes: a ref, \`false\` for no change, \`true\` for the default, or a function that returns an element or a boolean.
- \`= value\` after a type is the default.
- These props choose a variant and also take \`null\`, for none of its classes unless the component says otherwise. Leave one out for the default. ${[...variantProps].map(([component, props]) => `\`${component}\`: ${props.map((prop) => `\`${prop}\``).join(', ')}`).join('; ')}.`

/** Code comes first, as it can look like a link. The text of a link can have code in it. */
const codeOrLink =
  /^```[\s\S]*?^```|(?<!`)(`+)(?!`)[\s\S]*?[^`]\1(?!`)|\[((?:`[^`]*`|[^`\]])+)\]\(([^)\s]+)\)/gm

/** A Markdown section, up to the next heading of its level, with that heading as a `##`. */
export function markdownSection(markdown: string, title: string, file: string): string {
  const lines = markdown.split('\n')
  // A line that starts with # in a code block is no heading.
  let inCode = false
  const levels = lines.map((line) => {
    if (line.startsWith('```')) inCode = !inCode
    return inCode ? 0 : (line.match(/^(#+) /)?.[1]?.length ?? 0)
  })
  const start = lines.findIndex(
    (line, index) => levels[index] && line.replace(/^#+ /, '') === title,
  )
  if (start === -1) throw new Error(`${file} has no section "${title}"`)
  const level = levels[start] ?? 0
  const length = levels.slice(start + 1).findIndex((other) => other > 0 && other <= level)
  const end = length === -1 ? lines.length : start + 1 + length
  return lines
    .slice(start, end)
    .map((line, index) =>
      levels[start + index] ? line.replace(/^#+/, (marks) => `#${marks.slice(level - 1)}`) : line,
    )
    .join('\n')
    .replace(codeOrLink, (match, _marks, text?: string, target = '') => {
      if (!text || /^[a-z][a-z\d+.-]*:/i.test(target)) return match
      return target.startsWith('#')
        ? text
        : `[${text}](${new URL(target, `${repository}/${file}`)})`
    })
    .trim()
}

const describeTokens = (tokens: Readonly<Record<string, { description: string }>>) =>
  Object.entries(tokens).map(([name, { description }]) => `- \`--${name}\` ${description}`)

/** The classes that a stylesheet defines with `@utility`, each with the first sentence of its comment. */
export function describeUtilities(css: string): string[] {
  return [...css.matchAll(/(?:\/\*((?:(?!\*\/)[\s\S])*)\*\/\s*)?@utility\s+([^\s{]+)/g)].map(
    ([, comment = '', name]) => {
      const text = comment.replace(/\s+(\* )?/g, ' ').trim()
      const [sentence] = text.match(/^.+?\.(?= |$)/) ?? []
      if (!sentence) throw new Error(`${name} has no description. Add a comment above it.`)
      return `- \`${name}\` ${sentence}`
    },
  )
}

function renderStyles(): string {
  const ownUtilities = describeUtilities(readFileSync(join(root, 'src/styles/globals.css'), 'utf8'))
  return [
    '# Utility classes',
    '',
    `With the npm package, Tailwind CSS makes every class that your code uses. The stylesheet of the browser modules is already compiled and only has these for certain. \`{a,b}\` stands for each of its options.`,
    '',
    ...utilityGroups.map(
      ({ title, patterns }) => `- ${title}: ${patterns.map((p) => `\`${p}\``).join(', ')}`,
    ),
    '',
    ...(ownUtilities.length > 0
      ? [
          'The stylesheet of the npm package, `@fx/ui/styles/globals.css`, also defines the classes below. The stylesheet of the browser modules does not have them for certain.',
          '',
          ...ownUtilities,
          '',
        ]
      : []),
    '# Design tokens',
    '',
    'Each token is a CSS variable. Tailwind classes use them: `--card` is `bg-card`, `--radius-md` is `rounded-md`, `--font-mono` is `font-mono`. Override the colours and `--radius` in your own `:root` and `.dark` rules after the library stylesheet, a fill and its `-foreground` together. Each colour has a light and a dark value in both themes, `webtui` and `flat`.',
    '',
    '## Colours',
    '',
    ...describeTokens(themeTokens),
    '',
    '## Radius',
    '',
    ...describeTokens({ radius, ...radiusScale }),
    '',
    '## Control sizes',
    '',
    ...describeTokens(
      Object.fromEntries(
        Object.entries(controlSizes.steps).map(([step, size]) => [`control-${step}`, size]),
      ),
    ),
    '',
    '## Text sizes',
    '',
    ...describeTokens(textSizes),
    '',
    '## Fonts',
    '',
    ...describeTokens(fonts),
    '',
    '## Animations',
    '',
    ...describeTokens(animations),
  ].join('\n')
}

/** The guide for plugins, and the file with the types as it is, because plugins copy it. */
function renderCells(): string {
  const guide = readFileSync(join(root, 'docs/cells.md'), 'utf8')
  const types = readFileSync(join(root, 'src/cells/api.ts'), 'utf8')
  return [
    `# ${cells}`,
    markdownSection(guide, 'Cells for tx plugins', 'docs/cells.md'),
    '## Types of the functions',
    `\`\`\`ts\n${types}\`\`\``,
  ].join('\n\n')
}

function render(): string {
  const { text, variantProps } = renderReference(entries)
  const manual = guide.flatMap(([name, sections]) => {
    const file = `docs/manual/${name}`
    const markdown = readFileSync(join(root, file), 'utf8')
    return sections.map((title) => markdownSection(markdown, title, file))
  })
  return `${[
    introduction,
    ...manual,
    renderNotes(variantProps),
    text,
    renderCells(),
    renderStyles(),
  ].join('\n\n')}\n`
}

if (import.meta.main)
  writeOrCheck({
    source: 'src/, docs/manual/ and docs/cells.md',
    command: 'bun run llms',
    outputs: [['llms.txt', render()]],
  })
