import { Page, PageSection, type ResourceField, ResourceList } from '@fx/ui'
import {
  Bar,
  BarChart,
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  XAxis,
  YAxis,
} from '@fx/ui/charts'

const weeks = [
  { id: 1, week: 'Apr 7', collected: 48, used: 35 },
  { id: 2, week: 'Apr 14', collected: 68, used: 51 },
  { id: 3, week: 'Apr 21', collected: 35, used: 41 },
  { id: 4, week: 'Apr 28', collected: 52, used: 45 },
]
const config: ChartConfig = {
  collected: { label: 'Collected (L)', color: 'var(--chart-1)' },
  used: { label: 'Used (L)', color: 'var(--chart-2)' },
}
const fields: ResourceField<(typeof weeks)[number]>[] = [
  { id: 'week', label: 'Week' },
  { id: 'collected', label: 'Collected (L)', sort: true },
  { id: 'used', label: 'Used (L)', sort: true },
]

export default function WaterDashboard() {
  return (
    <Page
      render={<div />}
      title="Rain tank report"
      description="Compare rainwater collected and irrigation use in April."
    >
      <PageSection title="Weekly totals">
        <figure>
          <ChartContainer className="h-52 w-full" config={config}>
            <BarChart data={weeks} accessibilityLayer>
              <XAxis dataKey="week" />
              <YAxis width={30} />
              <ChartTooltip />
              <ChartLegend />
              <Bar dataKey="collected" fill="var(--color-collected)" />
              <Bar dataKey="used" fill="var(--color-used)" />
            </BarChart>
          </ChartContainer>
          <figcaption>Rainfall exceeded water use in three of the four weeks.</figcaption>
        </figure>
      </PageSection>
      <PageSection title="Readings">
        <ResourceList label="Weekly readings" items={weeks} fields={fields} search={false} />
      </PageSection>
    </Page>
  )
}
