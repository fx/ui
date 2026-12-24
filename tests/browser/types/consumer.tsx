import {
  Button,
  type ButtonProps,
  Page,
  type PageLink,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@fx/ui'
import { Bar, BarChart, type ChartConfig, ChartContainer, ChartTooltip } from '@fx/ui/charts'

const button: ButtonProps = { variant: 'destructive', size: 'icon-lg' }
const config: ChartConfig = { rain: { label: 'Rain', color: 'var(--chart-1)' } }

export const form = (
  <form>
    <Select name="light" defaultValue="low" onValueChange={(value) => value}>
      <SelectTrigger id="light" size="sm" />
      <SelectContent position="item-aligned">
        <SelectItem value="low">low</SelectItem>
      </SelectContent>
    </Select>
    <Button {...button} onClick={(event) => event.currentTarget.blur()} />
    {/* @ts-expect-error unknown variant */}
    <Button variant="unknown" />
    {/* @ts-expect-error unknown position */}
    <SelectContent position="unknown" />
  </form>
)

export const chart = (
  <ChartContainer config={config}>
    <BarChart data={[{ month: 'Jan', rain: 40 }]}>
      <ChartTooltip />
      <Bar dataKey="rain" isAnimationActive={false} />
      {/* @ts-expect-error unknown legend type */}
      <Bar dataKey="rain" legendType="unknown" />
    </BarChart>
  </ChartContainer>
)

const views: PageLink[] = [
  { label: 'List', href: '/plants', current: true },
  // @ts-expect-error a link needs an address
  { label: 'Beds' },
]

export const screen = (
  <Page
    title="Plants"
    navigation={views}
    onNavigate={(href, event) => href && event.preventDefault()}
  />
)
