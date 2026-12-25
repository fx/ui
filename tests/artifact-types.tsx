import { ChartTooltipContent } from '../dist/charts.js'
import {
  Board,
  CollapsibleTrigger,
  DetailView,
  FormDialog,
  Page,
  Progress,
  ResourceList,
  SheetContent,
  Timeline,
} from '../dist/index.js'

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
    <Page title="Plants">
      <ResourceList
        label="plants"
        items={[{ id: 1, name: 'Fern', bed: { name: 'North' } }]}
        fields={[
          { id: 'name', label: 'Name', filter: true },
          { id: 'bed', label: 'Bed', value: (plant) => plant.bed.name },
        ]}
      />
      <DetailView
        item={{ id: 1, name: 'Fern', bed: { name: 'North' } }}
        fields={[{ id: 'bed', label: 'Bed', value: (plant) => plant.bed.name }]}
      />
      <Board
        label="plants"
        items={[{ id: 1, name: 'Fern', status: 'growing' }]}
        fields={[
          { id: 'name', label: 'Name' },
          { id: 'status', label: 'Status', options: [{ value: 'growing', label: 'Growing' }] },
        ]}
        laneField="status"
        onMove={async (plant, { lane, before }) => {
          const texts: [string, string, string | undefined] = [plant.name, lane, before?.name]
          void texts
        }}
      />
      <Timeline
        label="Notes"
        entries={[
          { kind: 'comment', id: 1, time: new Date(), body: <p>Dry</p>, highlighted: true },
          {
            kind: 'event',
            id: 'a',
            author: { id: 'ada', name: 'Ada' },
            time: new Date(),
            text: '',
          },
        ]}
      >
        <textarea />
      </Timeline>
      <FormDialog
        title="New plant"
        fields={[
          { name: 'name', label: 'Name' },
          { name: 'height', label: 'Height', type: 'number', required: true },
        ]}
        onSubmit={({ name, height }) =>
          height.toFixed() === '0' ? { height: `${name.trim()} is too small` } : undefined
        }
      />
    </Page>
    <CollapsibleTrigger nativeButton={false} render={<div />}>
      Open
    </CollapsibleTrigger>
  </>
)
void example
