import {
  DetailView,
  Page,
  PageSection,
  type ResourceField,
  ResourceList,
  type ResourceView,
} from '@fx/ui'
import { useLayoutEffect, useRef, useState } from 'react'

const plants = [
  {
    id: 1,
    name: 'Thai basil',
    place: 'Greenhouse',
    notes: 'Pinch the tips after the third set of leaves.',
  },
  {
    id: 2,
    name: 'Red chard',
    place: 'South bed',
    notes: 'Pick the outer leaves to keep it growing.',
  },
  { id: 3, name: 'Chives', place: 'Herb border', notes: 'Divide the clump in early spring.' },
]

const fields: ResourceField<(typeof plants)[number]>[] = [
  { id: 'name', label: 'Variety' },
  { id: 'place', label: 'Location', filter: true },
]

export default function PlantDirectory() {
  const [selected, setSelected] = useState<number>()
  const [view, setView] = useState<ResourceView>({})
  const title = useRef<HTMLElement>(null)
  const previous = useRef(selected)
  const record = plants.find(({ id }) => id === selected)

  useLayoutEffect(() => {
    if (previous.current !== selected) title.current?.focus()
    previous.current = selected
  }, [selected])

  return (
    <Page
      render={<div />}
      ref={title}
      tabIndex={-1}
      title={record?.name ?? 'Garden directory'}
      description={
        record ? 'Growing notes for this variety.' : 'Find a variety by name or growing location.'
      }
      breadcrumbs={record ? [{ label: 'Directory', href: '#directory' }] : []}
      onNavigate={(href, event) => {
        event.preventDefault()
        setSelected(href === '#directory' ? undefined : Number(href.split('-').at(-1)))
      }}
    >
      {record ? (
        <PageSection title="Plot and care">
          <DetailView item={record} fields={fields.slice(1)}>
            <p>{record.notes}</p>
          </DetailView>
        </PageSection>
      ) : (
        <PageSection title="Varieties">
          <ResourceList
            label="varieties"
            items={plants}
            fields={fields}
            view={view}
            onViewChange={setView}
            itemHref={({ id }) => `#variety-${id}`}
          />
        </PageSection>
      )}
    </Page>
  )
}
