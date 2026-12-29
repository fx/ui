import {
  applyResourceView,
  Board,
  Page,
  PageSection,
  type ResourceField,
  ResourceFilters,
  type ResourceView,
} from '@fx/ui'
import { useState } from 'react'

interface Shift {
  id: number
  title: string
  day: string
  stage: string
}

const initial: Shift[] = [
  { id: 1, title: 'Open the seed library', day: 'Saturday', stage: 'available' },
  { id: 2, title: 'Set up folding tables', day: 'Saturday', stage: 'claimed' },
  { id: 3, title: 'Sweep the tool shed', day: 'Sunday', stage: 'available' },
  { id: 4, title: 'Return borrowed signs', day: 'Sunday', stage: 'finished' },
]

const fields: ResourceField<Shift>[] = [
  { id: 'title', label: 'Shift' },
  { id: 'day', label: 'Day', filter: true },
  {
    id: 'stage',
    label: 'Stage',
    options: [
      { value: 'available', label: 'Available' },
      { value: 'claimed', label: 'Claimed' },
      { value: 'finished', label: 'Finished' },
    ],
  },
]

export default function VolunteerBoard() {
  const [items, setItems] = useState(initial)
  const [view, setView] = useState<ResourceView>({})

  return (
    <Page
      render={<div />}
      title="Volunteer weekend"
      description="Look up a shift and move it as its status changes."
    >
      <PageSection title="Shifts">
        <div className="grid gap-4">
          <ResourceFilters
            label="shifts"
            items={items}
            fields={fields}
            view={view}
            onViewChange={setView}
          />
          <Board
            label="Volunteer shifts"
            items={applyResourceView(items, fields, view)}
            fields={fields}
            laneField="stage"
            cardFields={['day']}
            keepLanes
            fixedOrder
            onMove={(shift, { lane }) => {
              setItems((current) => [
                ...current.filter(({ id }) => id !== shift.id),
                { ...shift, stage: lane },
              ])
            }}
          />
        </div>
      </PageSection>
    </Page>
  )
}
