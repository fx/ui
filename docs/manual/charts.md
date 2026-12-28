# Charts

The chart components have their own entry point and need [Recharts](https://recharts.github.io), an optional peer dependency. The main entry point never loads it.

```sh
bun add recharts
```

`ChartContainer` turns each colour in its `config` into a CSS variable, `--color-<key>`, and names the series in the tooltip and legend:

```tsx
import { Bar, BarChart, type ChartConfig, ChartContainer, ChartTooltip, XAxis } from '@fx/ui/charts'

const config: ChartConfig = { rain: { label: 'Rain (mm)', color: 'var(--chart-1)' } }
const data = [
  { month: 'Jan', rain: 40 },
  { month: 'Feb', rain: 65 },
]

export function RainChart() {
  return (
    <ChartContainer config={config}>
      <BarChart data={data}>
        <XAxis dataKey="month" />
        <ChartTooltip />
        <Bar dataKey="rain" fill="var(--color-rain)" />
      </BarChart>
    </ChartContainer>
  )
}
```

`@fx/ui/charts` also exports the common Recharts parts. Import any other part from `recharts`.
