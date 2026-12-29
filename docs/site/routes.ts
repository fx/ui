export interface PageLink {
  path: string
  title: string
  description: string
}

export const manual = [
  {
    file: 'docs/manual/index.md',
    path: '/manual/',
    title: 'Manual',
    description: 'Browse the library guides',
  },
  {
    file: 'docs/manual/getting-started.md',
    path: '/manual/getting-started/',
    title: 'Getting started',
    description: 'Install, configure Tailwind CSS and import components',
  },
  {
    file: 'docs/manual/composition.md',
    path: '/manual/composition/',
    title: 'Composition',
    description: 'Render custom elements and combine primitives',
  },
  {
    file: 'docs/manual/theming.md',
    path: '/manual/theming/',
    title: 'Theming',
    description: 'Tokens, WebTUI, Flat, light and dark, right to left',
  },
  {
    file: 'docs/manual/patterns.md',
    path: '/manual/patterns/',
    title: 'Patterns guide',
    description: 'Compose larger parts of a screen',
  },
  {
    file: 'docs/manual/charts.md',
    path: '/manual/charts/',
    title: 'Charts guide',
    description: 'Install Recharts and configure series',
  },
  {
    file: 'docs/manual/components.md',
    path: '/manual/component-recipes/',
    title: 'Component recipes',
    description: 'Markdown, tables, overlays, threads and more',
  },
  {
    file: 'docs/manual/migration.md',
    path: '/manual/migration/',
    title: 'Migration',
    description: 'Upgrade to version 3.0',
  },
  {
    file: 'docs/manual/development.md',
    path: '/manual/development/',
    title: 'Development',
    description: 'Build, test and generate references',
  },
  {
    file: 'docs/browser-modules.md',
    path: '/manual/browser-modules/',
    title: 'Browser modules',
    description: 'Use import maps without a bundler',
  },
  {
    file: 'docs/web-faces.md',
    path: '/manual/web-faces/',
    title: 'Web faces',
    description: 'Write a tx web face',
  },
  {
    file: 'docs/cells.md',
    path: '/manual/cells/',
    title: 'Cells for tx plugins',
    description: 'Draw tables, tabs, palettes and Markdown',
  },
  {
    file: 'docs/tokens.md',
    path: '/manual/design-tokens/',
    title: 'Design tokens',
    description: 'Look up theme values and CSS variables',
  },
  {
    file: 'docs/utilities.md',
    path: '/manual/utilities/',
    title: 'Browser utilities',
    description: 'Look up compiled CSS utilities',
  },
] satisfies (PageLink & { file: string })[]

export type Group = 'Components' | 'Patterns'

export const examples = [
  {
    path: '/components/button/',
    title: 'Button',
    description: 'Perform an action or submit a form',
    group: 'Components',
  },
  {
    path: '/components/dialog/',
    title: 'Dialog',
    description: 'Keep focus on a short task or decision',
    group: 'Components',
  },
  {
    path: '/components/charts/',
    title: 'Charts',
    description: 'Make data readable with themed Recharts series',
    group: 'Components',
  },
  {
    path: '/patterns/resource-list/',
    title: 'ResourceList',
    description: 'Show a searchable, filterable collection',
    group: 'Patterns',
  },
] satisfies (PageLink & { group: Group })[]

export const home = { path: '/', title: 'Home', description: 'React components and patterns' }
export const reference = {
  path: '/llms.txt',
  title: 'API reference',
  description: 'Public exports, props, tokens and CSS utilities in plain text',
}

export const pages = [home, ...manual, ...examples]

export const navigation = [
  { title: 'Manual', links: manual },
  { title: 'Components', links: examples.filter((item) => item.group === 'Components') },
  { title: 'Patterns', links: examples.filter((item) => item.group === 'Patterns') },
]
