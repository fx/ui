import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { type Plant, plantFields, plants } from './__tests__/story-plants'
import { EmptyState } from './empty-state'
import { applyResourceView, type ResourceView, type ResourceViewChange } from './resource'
import { ResourceList } from './resource-list'

const meta: Meta<typeof ResourceList<Plant>> = {
  title: 'Patterns/ResourceList',
  component: ResourceList<Plant>,
  args: {
    label: 'plants',
    items: plants,
    fields: plantFields,
    itemHref: ({ id }) => `#plants/${id}`,
  },
}

export default meta
type Story = StoryObj<typeof ResourceList<Plant>>

export const Default: Story = {}

const longName = plants.map(({ name }) => name).join(', then ')
const longNames = plants.map((plant) =>
  plant.id === 2 ? { ...plant, name: `${longName}, ${longName}`, bed: longName } : plant,
)
const longFields = (longText: 'cut' | 'wrap') =>
  plantFields.map((field) =>
    field.id === 'name' || field.id === 'bed' ? { ...field, longText } : field,
  )

/** Long texts end with "…", and every column stays in view. */
export const LongTextCut: Story = { args: { items: longNames, fields: longFields('cut') } }

export const LongTextWrapped: Story = { args: { items: longNames, fields: longFields('wrap') } }

/** The ids keep to their content, and the names take the spare width. */
export const ShortIds: Story = {
  args: { fields: [{ id: 'id', label: 'Id', width: 'content' }, ...plantFields] },
}

export const Loading: Story = { args: { items: [], loading: true } }

/** Sort or filter: the earlier plants are dimmed until the answer arrives. */
export const Outdated: Story = {
  render: (args) => {
    const [view, setView] = useState<ResourceView>({})
    const [answered, setAnswered] = useState(view)
    useEffect(() => {
      const timer = setTimeout(() => setAnswered(view), 1500)
      return () => clearTimeout(timer)
    }, [view])
    return (
      <ResourceList
        {...args}
        manual
        items={applyResourceView(plants, plantFields, answered)}
        view={view}
        onViewChange={setView}
        loading={view !== answered}
        outdated={view !== answered}
      />
    )
  },
}

export const Failed: Story = {
  args: { items: [], error: 'The garden did not answer.', onRetry: () => {} },
}

/** Sort by a column: loading fails, and the column headers stay to choose another one. */
export const FailedSort: Story = {
  render: (args) => {
    const [view, setView] = useState<ResourceView>({})
    const [load, setLoad] = useState<'done' | 'failing' | 'failed' | 'retrying'>('done')
    const loading = load === 'failing' || load === 'retrying'
    useEffect(() => {
      if (!loading) return
      const timer = setTimeout(() => setLoad(load === 'failing' ? 'failed' : 'done'), 1000)
      return () => clearTimeout(timer)
    }, [load, loading])
    return (
      <ResourceList
        {...args}
        manual
        items={load === 'done' ? applyResourceView(plants, plantFields, view) : []}
        view={view}
        onViewChange={(next) => {
          setView(next)
          setLoad('failing')
        }}
        loading={loading}
        error={load === 'failed' && 'The garden did not answer.'}
        onRetry={() => setLoad('retrying')}
      />
    )
  },
}

export const FailedReload: Story = {
  args: { error: 'The garden did not answer. These plants may be out of date.', onRetry: () => {} },
}

export const Empty: Story = {
  args: {
    items: [],
    empty: (
      <EmptyState title="No plants yet" description="Plants that you add show up here.">
        <Button size="sm">New plant</Button>
      </EmptyState>
    ),
  },
}

export const NoMatches: Story = { args: { defaultView: { search: 'cactus' } } }

export const WithToolbar: Story = {
  args: {
    toolbar: (
      <Button variant="outline" size="sm">
        Export
      </Button>
    ),
  },
}

/** The page holds the view, for example to keep it in the address, and learns what changed it. */
export const Controlled: Story = {
  render: (args) => {
    const [view, setView] = useState<ResourceView>({
      filters: { status: ['growing'] },
      sort: { field: 'planted', direction: 'desc' },
    })
    const [change, setChange] = useState<ResourceViewChange>()
    return (
      <div className="flex flex-col gap-4">
        <ResourceList
          {...args}
          view={view}
          onViewChange={(next, cause) => {
            setView(next)
            setChange(cause)
          }}
        />
        <pre className="text-xs text-muted-foreground">
          {JSON.stringify({ view, change }, null, 2)}
        </pre>
      </div>
    )
  },
}

/** Sorted by one column and filtered by another. */
export const SortedAndFiltered: Story = {
  args: {
    defaultView: {
      filters: { status: ['growing'] },
      sort: { field: 'name', direction: 'desc' },
    },
  },
}
