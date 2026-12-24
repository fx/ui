import { Bar, BarChart, ChartContainer, ChartTooltip, XAxis } from 'tx:ui-charts'

const data = [
  { month: 'Jan', rain: 40 },
  { month: 'Feb', rain: 65 },
  { month: 'Mar', rain: 30 },
]

export default function Rain() {
  return (
    <main className="p-6">
      <ChartContainer config={{ rain: { label: 'Rain', color: 'var(--chart-1)' } }}>
        <BarChart data={data}>
          <XAxis dataKey="month" />
          <ChartTooltip />
          <Bar dataKey="rain" fill="var(--color-rain)" isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    </main>
  )
}
