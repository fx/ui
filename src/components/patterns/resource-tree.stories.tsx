import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from './empty-state'
import type { LoadState, ResourceField } from './resource'
import { ResourceTree } from './resource-tree'

interface Place {
  id: string
  name: string
  status?: string
  height?: number
  places?: Place[]
}

const garden: Place[] = [
  {
    id: 'north',
    name: 'North bed',
    places: [
      {
        id: 'fern',
        name: 'Fern',
        status: 'Growing',
        height: 45,
        places: [{ id: 'cutting', name: 'Cutting', status: 'Seedling', height: 4 }],
      },
      { id: 'moss', name: 'Moss', status: 'Growing', height: 2 },
    ],
  },
  {
    id: 'south',
    name: 'South bed',
    places: [
      {
        id: 'rose',
        name: 'Climbing rose that has covered most of the wall behind the shed since last summer',
        status: 'Resting',
        height: 210,
      },
    ],
  },
  { id: 'barrel', name: 'Rain barrel' },
]

const branches = ['north', 'fern', 'south']

const fields: ResourceField<Place>[] = [
  { id: 'name', label: 'Name' },
  {
    id: 'status',
    label: 'Status',
    render: ({ status }) => status && <Badge variant="outline">{status}</Badge>,
  },
  { id: 'height', label: 'Height', value: ({ height }) => height && `${height} cm` },
]

const meta: Meta<typeof ResourceTree<Place>> = {
  title: 'Patterns/ResourceTree',
  component: ResourceTree,
  args: {
    label: 'Garden',
    items: garden,
    itemChildren: ({ places }) => places,
    fields,
    itemHref: ({ id }) => `#${id}`,
  },
}

export default meta
type Story = StoryObj<typeof ResourceTree<Place>>

export const Default: Story = { args: { defaultOpen: ['north'] } }

/** The page keeps what is open. */
export const Controlled: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState<string[]>([])
    return (
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setOpen(branches)}>
            Open all
          </Button>
          <Button variant="outline" size="sm" onClick={() => setOpen([])}>
            Close all
          </Button>
        </div>
        <ResourceTree {...args} open={open} onOpenChange={setOpen} />
      </div>
    )
  },
}

const beds: Place[] = garden.map(({ id, name }) => ({ id, name }))

/** The first bed that opens fails to load. The rain barrel turns out to be empty. */
export const LoadsOnOpening: Story = {
  render: function Render(args) {
    const [loads, setLoads] = useState<Record<string, { items?: Place[] } & LoadState>>({})
    const hasFailed = useRef(false)
    const load = (id: string) => {
      const finish = (state: { items?: Place[] } & LoadState) =>
        setLoads((all) => ({ ...all, [id]: state }))
      finish({ loading: true })
      setTimeout(() => {
        if (hasFailed.current)
          return finish({ items: garden.find((bed) => bed.id === id)?.places ?? [] })
        hasFailed.current = true
        finish({ error: 'The garden did not answer.', onRetry: () => load(id) })
      }, 1000)
    }
    return (
      <ResourceTree
        {...args}
        items={beds}
        itemChildren={(item) => (beds.includes(item) ? (loads[item.id] ?? {}) : item.places)}
        onOpenChange={(_, { item, open }) => {
          if (open && beds.includes(item) && !loads[item.id]) load(item.id)
        }}
      />
    )
  },
}

const kinds = ['Bed', 'Row', 'Plant', 'Stem', 'Branch', 'Twig', 'Shoot', 'Leaf', 'Vein', 'Drop']
const deepGarden = kinds.reduceRight<Place[]>(
  (places, name) => [
    { id: name, name, status: 'Growing', height: 210, places },
    { id: `other-${name}`, name: `Another ${name.toLowerCase()}` },
  ],
  [],
)

/** Ten levels. In a narrow place the steps get smaller. */
export const Deep: Story = { args: { items: deepGarden, defaultOpen: kinds } }

/** The buttons point the other way until they are open. */
export const RightToLeft: Story = {
  args: { defaultOpen: ['north'] },
  render: (args) => (
    <div dir="rtl">
      <ResourceTree {...args} />
    </div>
  ),
}

/** What grows, at any depth, and what it is in. */
const onlyGrowingOf = (all: Place[]): Place[] =>
  all.flatMap((place) => {
    const places = onlyGrowingOf(place.places ?? [])
    return place.status === 'Growing' || places.length > 0 ? [{ ...place, places }] : []
  })
const growing = onlyGrowingOf(garden)

/** Change what is shown: the earlier places are dimmed until the answer arrives. */
export const Outdated: Story = {
  render: function Render(args) {
    const [onlyGrowing, setOnlyGrowing] = useState(false)
    const [answered, setAnswered] = useState(onlyGrowing)
    useEffect(() => {
      const timer = setTimeout(() => setAnswered(onlyGrowing), 1500)
      return () => clearTimeout(timer)
    }, [onlyGrowing])
    return (
      <div className="flex flex-col gap-3">
        <div>
          <Button variant="outline" size="sm" onClick={() => setOnlyGrowing(!onlyGrowing)}>
            {onlyGrowing ? 'Show all' : 'Show only what grows'}
          </Button>
        </div>
        <ResourceTree
          {...args}
          items={answered ? growing : garden}
          defaultOpen={branches}
          loading={onlyGrowing !== answered}
          outdated={onlyGrowing !== answered}
        />
      </div>
    )
  },
}

export const Loading: Story = { args: { items: [], loading: true } }

export const Failed: Story = {
  args: { items: [], error: 'The garden did not answer.', onRetry: () => {} },
}

export const FailedReload: Story = {
  args: { error: 'The garden did not answer. This may be out of date.', onRetry: () => {} },
}

export const Empty: Story = {
  args: { items: [], empty: <EmptyState title="No beds yet" /> },
}
