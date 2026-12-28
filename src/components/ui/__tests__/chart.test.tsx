import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from '@tailwindcss/node'
import { render, screen, waitFor } from '@testing-library/react'
import { Bar, BarChart, useChartHeight, useChartWidth } from 'recharts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  type ChartConfig,
  ChartContainer,
  ChartContext,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  LabelList,
} from '../chart'

const testConfig: ChartConfig = {
  value: {
    label: 'Value',
    color: 'var(--chart-1)',
  },
  count: {
    label: 'Count',
    color: 'var(--chart-2)',
  },
}

const testData = [
  { name: 'A', value: 100, count: 50 },
  { name: 'B', value: 200, count: 80 },
]

describe('ChartContainer', () => {
  it('generates valid selectors for chart stroke colors', async () => {
    render(
      <ChartContainer config={testConfig} data-testid="chart">
        <BarChart data={testData}>
          <Bar dataKey="value" />
        </BarChart>
      </ChartContainer>,
    )
    const base = join(dirname(fileURLToPath(import.meta.url)), '../../../..')
    const compiler = await compile('@import "./src/styles/globals.css";', {
      base,
      onDependency() {},
    })
    const css = compiler.build([...screen.getByTestId('chart').classList])
    expect(css.match(/stroke="#ccc"/g)).toHaveLength(5)
    expect(css.match(/stroke="#fff"/g)).toHaveLength(2)
    expect(css).not.toMatch(/stroke=#[a-f0-9]+\]/)
  })

  it('renders with data-slot', () => {
    render(
      <ChartContainer config={testConfig} data-testid="chart">
        <BarChart data={testData}>
          <Bar dataKey="value" />
        </BarChart>
      </ChartContainer>,
    )
    expect(screen.getByTestId('chart')).toHaveAttribute('data-slot', 'chart')
  })

  it('applies custom className', () => {
    render(
      <ChartContainer config={testConfig} data-testid="chart" className="custom-chart">
        <BarChart data={testData}>
          <Bar dataKey="value" />
        </BarChart>
      </ChartContainer>,
    )
    expect(screen.getByTestId('chart').className).toContain('custom-chart')
  })

  it('injects CSS color variables from config', () => {
    render(
      <ChartContainer config={testConfig} data-testid="chart">
        <BarChart data={testData}>
          <Bar dataKey="value" />
        </BarChart>
      </ChartContainer>,
    )
    const el = screen.getByTestId('chart')
    expect(el.style.getPropertyValue('--color-value')).toBe('var(--chart-1)')
    expect(el.style.getPropertyValue('--color-count')).toBe('var(--chart-2)')
  })

  it('sets data-chart attribute with unique id', () => {
    render(
      <ChartContainer config={testConfig} data-testid="chart">
        <BarChart data={testData}>
          <Bar dataKey="value" />
        </BarChart>
      </ChartContainer>,
    )
    expect(screen.getByTestId('chart')).toHaveAttribute('data-chart')
  })
})

describe('ChartTooltipContent', () => {
  it('renders nothing when not active', () => {
    const { container } = render(
      <ChartContext.Provider value={testConfig}>
        <ChartTooltipContent active={false} payload={[]} />
      </ChartContext.Provider>,
    )
    expect(container.querySelector('[data-slot="chart-tooltip-content"]')).toBeNull()
  })

  it('renders tooltip content when active with payload', () => {
    render(
      <ChartContext.Provider value={testConfig}>
        <ChartTooltipContent
          active={true}
          payload={[{ name: 'value', value: 100, dataKey: 'value', color: '#ff0000' }]}
          label="Test"
        />
      </ChartContext.Provider>,
    )
    expect(screen.getByText('Test')).toBeInTheDocument()
    expect(screen.getByText('100')).toBeInTheDocument()
    expect(screen.getByText('Value')).toBeInTheDocument()
  })

  it('formats numeric labels and zero values with the full payload', () => {
    const payload = [{ name: 'value', value: 0, dataKey: 'value', payload: { value: 0 } }]
    const formatter = vi.fn(() => <span>Formatted</span>)
    const labelFormatter = vi.fn(() => 'Formatted label')
    render(
      <ChartContext.Provider value={testConfig}>
        <ChartTooltipContent
          active
          label={0}
          payload={payload}
          formatter={formatter}
          labelFormatter={labelFormatter}
        />
      </ChartContext.Provider>,
    )
    expect(formatter).toHaveBeenCalledWith(0, 'value', payload[0], 0, payload[0]?.payload)
    expect(labelFormatter).toHaveBeenCalledWith(0, payload)
    expect(screen.getByText('Formatted')).toBeInTheDocument()
    expect(screen.getByText('Formatted label')).toBeInTheDocument()
  })

  it('renders zero without a formatter', () => {
    render(
      <ChartContext.Provider value={testConfig}>
        <ChartTooltipContent active payload={[{ name: 'value', value: 0 }]} />
      </ChartContext.Provider>,
    )
    expect(screen.getByText('0')).toBeInTheDocument()
  })

  it('has data-slot on tooltip content', () => {
    const { container } = render(
      <ChartContext.Provider value={testConfig}>
        <ChartTooltipContent
          active={true}
          payload={[{ name: 'value', value: 50, dataKey: 'value', color: '#ff0000' }]}
          label="Label"
        />
      </ChartContext.Provider>,
    )
    expect(container.querySelector('[data-slot="chart-tooltip-content"]')).toBeTruthy()
  })

  it('hides label when hideLabel is true', () => {
    render(
      <ChartContext.Provider value={testConfig}>
        <ChartTooltipContent
          active={true}
          payload={[{ name: 'value', value: 50, dataKey: 'value', color: '#ff0000' }]}
          label="Hidden Label"
          hideLabel={true}
        />
      </ChartContext.Provider>,
    )
    expect(screen.queryByText('Hidden Label')).not.toBeInTheDocument()
  })
})

describe('ChartLegendContent', () => {
  it('renders nothing when payload is empty', () => {
    const { container } = render(
      <ChartContext.Provider value={testConfig}>
        <ChartLegendContent payload={[]} />
      </ChartContext.Provider>,
    )
    expect(container.querySelector('[data-slot="chart-legend-content"]')).toBeNull()
  })

  it('renders legend items from config labels', () => {
    render(
      <ChartContext.Provider value={testConfig}>
        <ChartLegendContent
          payload={[
            { value: 'value', color: '#ff0000' },
            { value: 'count', color: '#00ff00' },
          ]}
        />
      </ChartContext.Provider>,
    )
    expect(screen.getByText('Value')).toBeInTheDocument()
    expect(screen.getByText('Count')).toBeInTheDocument()
  })

  it('has data-slot on legend content', () => {
    const { container } = render(
      <ChartContext.Provider value={testConfig}>
        <ChartLegendContent payload={[{ value: 'value', color: '#ff0000' }]} />
      </ChartContext.Provider>,
    )
    expect(container.querySelector('[data-slot="chart-legend-content"]')).toBeTruthy()
  })
})

describe('LabelList', () => {
  const styleOf = (props: React.ComponentProps<typeof LabelList>) => LabelList(props).props.style

  it('lets classes decide the colour, as Recharts from 3.11 on writes one into the style', () => {
    expect(styleOf({})).toEqual({ fill: '' })
    expect(styleOf({ style: { fontSize: 8 } })).toEqual({ fill: '', fontSize: 8 })
    expect(styleOf({ style: { fill: 'red' } })).toEqual({ fill: 'red' })
  })

  it('passes the style on unchanged beside a fill or content of the page', () => {
    const style = { fontSize: 8 }
    expect(styleOf({ fill: 'red', style })).toBe(style)
    expect(styleOf({ content: () => null, style })).toBe(style)
    expect(styleOf({ fill: 'red' })).toBeUndefined()
  })
})

describe('content in a chart', () => {
  let size = { width: 500, height: 300 }
  beforeEach(() => {
    size = { width: 500, height: 300 }
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private callback: ResizeObserverCallback) {}
        observe(target: Element) {
          this.callback([{ target, contentRect: size } as ResizeObserverEntry], this)
        }
        unobserve() {}
        disconnect() {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 0, size.width, size.height),
    )
    // Newer Recharts versions read these instead
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => size.width)
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(() => size.height)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('keeps its class name and passes on nothing else from Recharts', async () => {
    const { container } = render(
      <ChartContainer config={testConfig}>
        <BarChart data={testData}>
          <ChartTooltip
            active
            defaultIndex={0}
            isAnimationActive={false}
            content={<ChartTooltipContent className="custom-tooltip px-7" />}
          />
          <ChartLegend content={<ChartLegendContent className="custom-legend gap-7" />} />
          <Bar dataKey="value" isAnimationActive={false} />
        </BarChart>
      </ChartContainer>,
    )
    const find = (slot: string) =>
      waitFor(() => {
        const element = container.querySelector(`[data-slot="${slot}"]`)
        expect(element).toBeInTheDocument()
        return element as Element
      })
    const tooltip = await find('chart-tooltip-content')
    expect(tooltip).toHaveClass('custom-tooltip', 'px-7', 'grid')
    expect(tooltip).not.toHaveClass('px-2.5')
    const legend = await find('chart-legend-content')
    expect(legend).toHaveClass('custom-legend', 'gap-7', 'flex')
    expect(legend).not.toHaveClass('gap-4')
    for (const element of [tooltip, legend])
      expect(element.getAttributeNames().sort()).toEqual(['class', 'data-slot'])
  })

  it('is first drawn at the measured size, without a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const drawn: string[] = []
    function RecordSize() {
      drawn.push(`${useChartWidth()}x${useChartHeight()}`)
      return null
    }
    const { container } = render(
      <ChartContainer config={testConfig}>
        <BarChart data={testData}>
          <RecordSize />
        </BarChart>
      </ChartContainer>,
    )
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', '500')
    expect(svg).toHaveAttribute('height', '300')
    expect([...new Set(drawn)]).toEqual(['500x300'])
    expect(warn).not.toHaveBeenCalled()
  })

  it('still warns when the measured size is zero', () => {
    size = { width: 0, height: 0 }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { container } = render(
      <ChartContainer config={testConfig}>
        <BarChart data={testData} />
      </ChartContainer>,
    )
    expect(container.querySelector('svg')).toBeNull()
    expect(warn.mock.calls).toEqual([[expect.stringContaining('width(0) and height(0)')]])
  })
})
