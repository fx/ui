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
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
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

/**
 * Labels without a colour of their own are readable on a bar and above it. A class can give them
 * another colour, as above the first bars.
 */
export const DataLabels: Story = {
  render: () => (
    <ChartContainer config={config} className="h-64 w-full">
      <BarChart data={data} margin={{ top: 20 }}>
        <XAxis dataKey="month" />
        <Bar dataKey="desktop" fill="var(--color-desktop)" background isAnimationActive={false}>
          <LabelList position="inside" />
          <LabelList position="top" className="fill-success" />
        </Bar>
        <Bar dataKey="mobile" fill="var(--color-mobile)" isAnimationActive={false}>
          <LabelList position="top" />
        </Bar>
      </BarChart>
    </ChartContainer>
  ),
}

export const Polar: Story = {
  render: () => (
    <div className="grid gap-4 sm:grid-cols-3">
      <ChartContainer config={config} className="h-56">
        <RadarChart data={growth}>
          <PolarGrid />
          <PolarAngleAxis dataKey="month" />
          <PolarRadiusAxis />
          <Radar
            dataKey="north"
            fill="var(--chart-1)"
            fillOpacity={0.3}
            stroke="var(--chart-1)"
            isAnimationActive={false}
          />
        </RadarChart>
      </ChartContainer>
      <ChartContainer config={config} className="h-56">
        <RadialBarChart data={growth} innerRadius={30} outerRadius={100}>
          <RadialBar dataKey="east" fill="var(--chart-3)" background isAnimationActive={false} />
        </RadialBarChart>
      </ChartContainer>
      <ChartContainer config={config} className="h-56">
        <PieChart>
          <Pie data={growth} dataKey="south" outerRadius={60} label isAnimationActive={false} />
        </PieChart>
      </ChartContainer>
    </div>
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
