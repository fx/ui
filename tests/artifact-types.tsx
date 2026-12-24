import { ChartTooltipContent } from '../dist/charts.js'
import { CollapsibleTrigger, EmptyState, Page, Progress, SheetContent } from '../dist/index.js'

const example = (
  <>
    <ChartTooltipContent
      label={0}
      labelFormatter={(label, payload) => `${label}: ${payload.length}`}
      formatter={(value, name, item, index, payload) =>
        `${value} ${name} ${item.dataKey} ${index} ${payload?.value}`
      }
    />
    <Progress trackClassName="h-1" indicatorClassName="bg-foreground" />
    <SheetContent side="bottom" flush showCloseButton={false} />
    <Page title="Plants" breadcrumbs={[{ label: 'Garden', href: '/' }]}>
      <EmptyState title="No plants yet" />
    </Page>
    <CollapsibleTrigger nativeButton={false} render={<div />}>
      Open
    </CollapsibleTrigger>
  </>
)
void example
