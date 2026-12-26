import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { render, screen, waitFor } from '@testing-library/react'
import { Bar, BarChart, XAxis } from 'recharts'
import { afterAll, describe, expect, it, vi } from 'vitest'
import * as esmCharts from '../dist/charts.js'
import * as esm from '../dist/index.js'
import * as esmMarkdown from '../dist/markdown.js'

const require = createRequire(import.meta.url)
const cjs = require('../dist/index.cjs') as typeof esm
const cjsCharts = require('../dist/charts.cjs') as typeof esmCharts
const cjsMarkdown = require('../dist/markdown.cjs') as typeof esmMarkdown

class ResizeObserverMock {
  constructor(private callback: ResizeObserverCallback) {}
  observe(element: Element) {
    this.callback(
      [{ target: element, contentRect: { width: 500, height: 300 } }] as ResizeObserverEntry[],
      this as unknown as ResizeObserver,
    )
  }
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverMock)
vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
  this: HTMLElement,
) {
  const height = this.classList.contains('recharts-responsive-container') ? 300 : 0
  return {
    width: 500,
    height,
    x: 0,
    y: 0,
    top: 0,
    right: 500,
    bottom: height,
    left: 0,
    toJSON() {},
  }
})
afterAll(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe.each([
  ['ESM', esm, esmCharts, esmMarkdown],
  ['CJS', cjs, cjsCharts, cjsMarkdown],
] as const)('%s built package', (_, ui, charts, { Markdown }) => {
  it('shares the real Recharts context with a consumer chart', async () => {
    const { container } = render(
      <charts.ChartContainer config={{ value: { label: 'Total', color: 'red' } }}>
        <BarChart data={[{ category: 'A', value: 0 }]}>
          <XAxis dataKey="category" />
          <charts.ChartTooltip
            active
            defaultIndex={0}
            isAnimationActive={false}
            content={
              <charts.ChartTooltipContent
                labelFormatter={(label) => `Category: ${label}`}
                formatter={(value) => `Value: ${value}`}
              />
            }
          />
          <charts.ChartLegend />
          <Bar dataKey="value" fill="var(--color-value)" isAnimationActive={false} />
        </BarChart>
      </charts.ChartContainer>,
    )
    await waitFor(() => expect(container.querySelector('.recharts-bar-rectangle')).toBeTruthy())
    expect(
      container
        .querySelector<HTMLElement>('[data-slot=chart]')
        ?.style.getPropertyValue('--color-value'),
    ).toBe('red')
    expect(await screen.findByText('Category: A')).toBeInTheDocument()
    expect(screen.getByText('Value: 0')).toBeInTheDocument()
    expect(container.querySelector('[data-slot=chart-legend-content]')).toHaveTextContent('Total')
  })

  it('renders a comment thread', () => {
    render(
      <ui.Thread aria-label="Comments">
        <ui.ThreadItem>
          <ui.ThreadExpander count={2} onExpand={() => {}} />
        </ui.ThreadItem>
        <ui.ThreadItem>
          <ui.Comment accent={3}>
            <ui.CommentHeader>
              <ui.CommentAuthor avatar={<ui.Avatar label="Ada Lovelace" />} name="Ada Lovelace" />
            </ui.CommentHeader>
            <ui.CommentBody>
              <ui.ClampedContent>
                <ui.Prose size="sm">Lorem ipsum</ui.Prose>
              </ui.ClampedContent>
            </ui.CommentBody>
          </ui.Comment>
        </ui.ThreadItem>
      </ui.Thread>,
    )
    const thread = screen.getByRole('list', { name: 'Comments' })
    expect(thread).toContainElement(screen.getByRole('img', { name: 'Ada Lovelace' }))
    expect(screen.getByRole('button', { name: 'Show 2 earlier comments' })).toBeInTheDocument()
    expect(screen.getByRole('article')).toHaveTextContent('Lorem ipsum')
    expect(ui.identityIndex('a', 0xffffffff)).toBe(0xe40c292c + 1)
  })

  it('renders a list screen', () => {
    render(
      <ui.Page title="Plants">
        <ui.ResourceList
          label="plants"
          items={[{ id: 1, name: 'Fern' }]}
          fields={[{ id: 'name', label: 'Name' }]}
          itemHref={({ id }) => `/plants/${id}`}
        />
      </ui.Page>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Plants' })).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'plants' })).toContainElement(
      screen.getByRole('link', { name: 'Fern' }),
    )
  })

  it('renders a detail view', () => {
    render(<ui.DetailView item={{ name: 'Fern' }} fields={[{ id: 'name', label: 'Name' }]} />)
    expect(screen.getByRole('term')).toHaveTextContent('Name')
    expect(screen.getByRole('definition')).toHaveTextContent('Fern')
  })

  it('renders a board', () => {
    render(
      <ui.Board
        label="plants"
        items={[{ id: 1, name: 'Fern', status: 'growing' }]}
        fields={[
          { id: 'name', label: 'Name' },
          { id: 'status', label: 'Status', options: [{ value: 'growing', label: 'Growing' }] },
        ]}
        laneField="status"
        onMove={() => {}}
      />,
    )
    expect(screen.getByRole('list', { name: 'Growing' })).toContainElement(
      screen.getByRole('button', { name: 'Move Fern' }),
    )
  })

  it('renders a tree', () => {
    render(
      <ui.ResourceTree
        label="Garden"
        items={[{ id: 1, name: 'North' }]}
        itemChildren={({ id }) => (id === 1 ? [{ id: 2, name: 'Fern' }] : undefined)}
        fields={[{ id: 'name', label: 'Name' }]}
        defaultOpen={[1]}
      />,
    )
    expect(screen.getByRole('button', { name: 'North' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('list', { name: 'North' })).toHaveTextContent('Fern')
  })

  it('renders a timeline', () => {
    render(
      <ui.Timeline
        label="Notes"
        entries={[
          {
            kind: 'comment',
            id: 1,
            author: { id: 'ada', name: 'Ada' },
            time: new Date(),
            body: 'Dry',
          },
          { kind: 'event', id: 1, time: new Date(), text: 'It rained' },
        ]}
      />,
    )
    expect(screen.getByRole('list', { name: 'Notes' })).toContainElement(
      screen.getByRole('article', { name: 'Ada' }),
    )
    expect(screen.getByText(/It rained/)).toBeInTheDocument()
  })

  it('renders Markdown', () => {
    render(<Markdown>[Fern](/plants/1)</Markdown>)
    expect(screen.getByRole('link', { name: 'Fern' })).toHaveAttribute('href', '/plants/1')
  })

  it('renders a form dialog', () => {
    render(
      <ui.FormDialog
        open
        title="New plant"
        fields={[{ name: 'name', label: 'Name' }]}
        onSubmit={() => {}}
      />,
    )
    expect(screen.getByRole('dialog', { name: 'New plant' })).toContainElement(
      screen.getByRole('textbox', { name: 'Name' }),
    )
  })
})

it('leaves Recharts external in both artifacts', () => {
  expect(readFileSync('dist/charts.js', 'utf8')).toMatch(/from\s*["']recharts["']/)
  expect(readFileSync('dist/charts.cjs', 'utf8')).toMatch(/require\(["']recharts["']\)/)
})
