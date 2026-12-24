import { Bar, BarChart, ChartContainer, ChartTooltip, XAxis } from '@fx/ui/charts'
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'

const data = [
  { month: 'Jan', rain: 40 },
  { month: 'Feb', rain: 65 },
  { month: 'Mar', rain: 30 },
]

const chart = h(
  ChartContainer,
  { config: { rain: { label: 'Rain', color: 'var(--chart-1)' } }, className: 'max-w-lg' },
  h(
    BarChart,
    { data },
    h(XAxis, { dataKey: 'month' }),
    h(ChartTooltip),
    h(Bar, { dataKey: 'rain', fill: 'var(--color-rain)', isAnimationActive: false }),
  ),
)

createRoot(document.getElementById('root')).render(chart)
