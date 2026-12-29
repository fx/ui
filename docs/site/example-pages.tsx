import { CopyButton } from '@fx/ui'
import { type ComponentType, lazy, Suspense } from 'react'
import { type ExampleLink, examples } from './routes'

const components = import.meta.glob<{ default: ComponentType }>('./examples/**/*.tsx')
const sources = import.meta.glob<string>('./examples/**/*.tsx', {
  query: '?raw',
  import: 'default',
})

const demos = new Map(
  examples.map(({ source }) => [
    source,
    lazy(async () => {
      const loadDemo = components[source]
      const loadSource = sources[source]
      if (!loadDemo || !loadSource) throw new Error(`Example file not found: ${source}`)
      const [{ default: Demo }, code] = await Promise.all([loadDemo(), loadSource()])
      return { default: () => <DemoAndSource Demo={Demo} code={code.trimEnd()} /> }
    }),
  ]),
)

function DemoAndSource({ Demo, code }: { Demo: ComponentType; code: string }) {
  return (
    <>
      <div className="demo">
        <Demo />
      </div>
      <details className="source">
        <summary>View code</summary>
        <div className="source-toolbar">
          <span>TSX</span>
          <CopyButton text={code} />
        </div>
        <pre>
          <code>{code}</code>
        </pre>
      </details>
    </>
  )
}

export default function ExamplePage({ page }: { page: ExampleLink }) {
  const Example = demos.get(page.source)
  if (!Example) throw new Error(`No example for ${page.path}`)

  return (
    <article>
      <h1>{page.title}</h1>
      <p className="intro">{page.description}.</p>
      <section className="example">
        <h2>{page.exampleTitle ?? 'Live example'}</h2>
        <Suspense fallback={<output>Loading example…</output>}>
          <Example />
        </Suspense>
      </section>
      {page.props && (
        <section className="details-section">
          <h2>Key props</h2>
          <dl>
            {page.props.map(([name, guidance]) => (
              <div key={name}>
                <dt>
                  <code>{name}</code>
                </dt>
                <dd>{guidance}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <section className="details-section">
        <h2>Accessibility</h2>
        <p>{page.accessibility}</p>
      </section>
      <p className="reference-links">
        <a href={page.guide}>Read the guide</a> · <a href="/llms.txt">Full API reference</a>
      </p>
    </article>
  )
}
