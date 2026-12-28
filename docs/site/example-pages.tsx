import { CopyButton } from '@fx/ui'
import { type ComponentType, lazy, Suspense } from 'react'
import ButtonDemo from './examples/button'
import buttonCode from './examples/button.tsx?raw'
import chartCode from './examples/charts.tsx?raw'
import DialogDemo from './examples/dialog'
import dialogCode from './examples/dialog.tsx?raw'
import ResourceListDemo from './examples/resource-list'
import resourceListCode from './examples/resource-list.tsx?raw'
import type { PageLink } from './routes'

const ChartDemo = lazy(() => import('./examples/charts'))

interface Example {
  title: string
  Demo: ComponentType
  source: string
}

interface ExampleDetails {
  examples: Example[]
  props: readonly (readonly [name: string, guidance: string])[]
  accessibility: string
  guide: string
}

const examplePages: Record<string, ExampleDetails> = {
  '/components/button/': {
    examples: [{ title: 'Follow an update', Demo: ButtonDemo, source: buttonCode }],
    props: [
      ['variant', 'Choose the emphasis appropriate for the action.'],
      ['size', 'Match the control to the surrounding layout.'],
      ['disabled', 'Prevent activation while an action is unavailable.'],
      ['render', 'Replace the underlying element while keeping the button behaviour.'],
    ],
    accessibility:
      'Use a clear action label. For an icon-only action, supply an accessible name. A toggle keeps a stable label and exposes its state through aria-pressed.',
    guide: '/manual/composition/',
  },
  '/components/dialog/': {
    examples: [{ title: 'Read a short note', Demo: DialogDemo, source: dialogCode }],
    props: [
      ['open / defaultOpen', 'Control visibility or set the initial state.'],
      ['onOpenChange', 'Respond to opening or dismissal.'],
      ['render', 'Use a Button as the trigger or close control.'],
    ],
    accessibility:
      'Give every dialog a visible DialogTitle. Use DialogDescription for short supporting text. Try opening with Enter, moving with Tab and closing with Escape to return focus to the trigger.',
    guide: '/manual/component-recipes/#confirmations-and-sheets',
  },
  '/components/charts/': {
    examples: [{ title: 'Compare monthly rainfall', Demo: ChartDemo, source: chartCode }],
    props: [
      ['config', 'Give each series a label and a theme colour.'],
      ['dataKey', 'Match the data property to its configuration key.'],
      ['className', 'Give ChartContainer a usable height and width.'],
    ],
    accessibility:
      'Use the Recharts accessibility layer for keyboard inspection, and supply a text summary of the trend or a data table so the values are available without the chart.',
    guide: '/manual/charts/',
  },
  '/patterns/resource-list/': {
    examples: [
      {
        title: 'Find a plant by name or location',
        Demo: ResourceListDemo,
        source: resourceListCode,
      },
    ],
    props: [
      ['label', 'Name the collection in the controls and feedback.'],
      ['items', 'Supply the records the list should display.'],
      ['fields', 'Describe each column and which fields offer filters.'],
      [
        'view / onViewChange',
        'Control the query, filters and sort order from the surrounding application.',
      ],
    ],
    accessibility:
      'Use meaningful field names and identify the collection with label. The controls adapt to a narrow viewport, and the table keeps its horizontal scrolling.',
    guide: '/manual/patterns/',
  },
}

export default function ExamplePage({ page }: { page: PageLink }) {
  const details = examplePages[page.path]
  if (!details) throw new Error(`No examples registered for ${page.path}`)

  return (
    <article>
      <h1>{page.title}</h1>
      <p className="intro">{page.description}.</p>
      {details.examples.map(({ title, Demo, source }) => (
        <section className="example" key={title}>
          <h2>{title}</h2>
          <div className="demo">
            <Suspense fallback={<output>Loading example…</output>}>
              <Demo />
            </Suspense>
          </div>
          <details className="source">
            <summary>View code</summary>
            <div className="source-toolbar">
              <span>TSX</span>
              <CopyButton text={source.trimEnd()} />
            </div>
            <pre>
              <code>{source.trimEnd()}</code>
            </pre>
          </details>
        </section>
      ))}
      <section className="details-section">
        <h2>Key props</h2>
        <dl>
          {details.props.map(([name, guidance]) => (
            <div key={name}>
              <dt>
                <code>{name}</code>
              </dt>
              <dd>{guidance}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="details-section">
        <h2>Accessibility</h2>
        <p>{details.accessibility}</p>
      </section>
      <p className="reference-links">
        <a href={details.guide}>Read the guide</a> · <a href="/llms.txt">Full API reference</a>
      </p>
    </article>
  )
}
