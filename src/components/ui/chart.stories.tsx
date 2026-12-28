import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Bar,
  BarChart,
  CartesianGrid,
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  ChartTooltipContent,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from '../../charts'

const data = [
  { month: 'Jan', desktop: 186, mobile: 80 },
  { month: 'Feb', desktop: 305, mobile: 200 },
  { month: 'Mar', desktop: 237, mobile: 120 },
  { month: 'Apr', desktop: 73, mobile: 190 },
]

const config: ChartConfig = {
  desktop: {
    label: 'Desktop',
    color: 'var(--chart-1)',
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--chart-2)',
  },
}

const meta: Meta<typeof ChartContainer> = {
  title: 'Complex/Chart',
  parameters: {
    docs: {
      description: { component: 'Chart grids, dots, and reference lines use theme colors.' },
    },
  },
  component: ChartContainer,
}

export default meta
type Story = StoryObj<typeof ChartContainer>

export const Default: Story = {
  render: () => (
    <ChartContainer config={config} className="h-64 w-full">
      <BarChart data={data}>
        <XAxis dataKey="month" />
        <YAxis />
        <ChartTooltip />
        <ChartLegend />
        <Bar dataKey="desktop" fill="var(--color-desktop)" radius={4} />
        <Bar dataKey="mobile" fill="var(--color-mobile)" radius={4} />
      </BarChart>
    </ChartContainer>
  ),
}

const beds = ['north', 'south', 'east', 'west', 'shed'] as const
const growth = ['Mar', 'Apr', 'May', 'Jun'].map((month, step) => ({
  month,
  ...Object.fromEntries(beds.map((bed, index) => [bed, 20 + index * 15 + step * (index + 4)])),
}))

/** The five colours of the theme. The dashes tell the lines apart without them. */
export const FiveSeries: Story = {
  render: () => (
    <ChartContainer
      config={Object.fromEntries(
        beds.map((bed, index) => [
          bed,
          { label: `${bed} bed`, color: `var(--chart-${index + 1})` },
        ]),
      )}
      className="h-64 w-full"
    >
      <LineChart data={growth}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" />
        <YAxis width={32} />
        <ChartTooltip defaultIndex={2} />
        <ChartLegend />
        {beds.map((bed, index) => (
          <Line
            key={bed}
            dataKey={bed}
            stroke={`var(--color-${bed})`}
            strokeWidth={2}
            dot={false}
            strokeDasharray={index === 0 ? 'none' : `${index * 3} 3`}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ChartContainer>
  ),
}

export const FormattedTooltip: Story = {
  render: () => (
    <ChartContainer config={config} className="h-64 w-full">
      <BarChart data={data}>
        <XAxis dataKey="month" />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(label) => `Month: ${label}`}
              formatter={(value, name) => (
                <span>
                  {name}: {value}
                </span>
              )}
            />
          }
        />
        <ChartLegend />
        <Bar dataKey="desktop" fill="var(--color-desktop)" />
      </BarChart>
    </ChartContainer>
  ),
}
