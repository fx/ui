import {
  Bar,
  BarChart,
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  XAxis,
  YAxis,
} from '@fx/ui/charts'

const data = [
  { month: 'Apr', rain: 42 },
  { month: 'May', rain: 66 },
  { month: 'Jun', rain: 53 },
  { month: 'Jul', rain: 25 },
  { month: 'Aug', rain: 38 },
]
const config: ChartConfig = { rain: { label: 'Rainfall (mm)', color: 'var(--chart-1)' } }

export default function RainfallChart() {
  return (
    <figure className="w-full">
      <ChartContainer config={config} className="h-52 w-full">
        <BarChart accessibilityLayer data={data}>
          <XAxis dataKey="month" />
          <YAxis width={32} />
          <ChartTooltip />
          <Bar dataKey="rain" fill="var(--color-rain)" />
        </BarChart>
      </ChartContainer>
      <figcaption className="mt-3 text-sm text-muted-foreground">
        Monthly rainfall peaked in May at 66 mm and fell to 25 mm in July.
      </figcaption>
    </figure>
  )
}
