import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { type Plant, plantFields, plants } from './__tests__/story-plants'
import {
  applyResourceView,
  type ResourceField,
  type ResourceView,
  type ResourceViewChange,
} from './resource'
import { ResourceFilters } from './resource-filters'

const meta: Meta<typeof ResourceFilters<Plant>> = {
  title: 'Patterns/ResourceFilters',
  component: ResourceFilters<Plant>,
}

export default meta
type Story = StoryObj<typeof ResourceFilters<Plant>>

const kinds: ResourceField<Plant>[] = [
  { id: 'status', label: 'Check marks', filter: true },
  { id: 'bed', label: 'One value', filter: { single: true } },
  { id: 'name', label: 'Search', filter: { search: true } },
  { id: 'height', label: 'One value, search', filter: { single: true, search: true } },
]

/**
 * Above content of your own, which gets the matching items from `applyResourceView`. The page
 * learns what changed the view.
 */
export const Default: Story = {
  render: () => {
    const [view, setView] = useState<ResourceView>({})
    const [change, setChange] = useState<ResourceViewChange>()
    return (
      <div className="flex flex-col gap-4">
        <ResourceFilters
          label="plants"
          items={plants}
          fields={plantFields}
          view={view}
          onViewChange={(next, cause) => {
            setView(next)
            setChange(cause)
          }}
        />
        <ul className="grid gap-2 sm:grid-cols-3">
          {applyResourceView(plants, plantFields, view).map(({ id, name }) => (
            <li key={id} className="border p-3 text-sm">
              {name}
            </li>
          ))}
        </ul>
        <pre className="text-xs text-muted-foreground">
          {JSON.stringify({ view, change }, null, 2)}
        </pre>
      </div>
    )
  },
}

/** One value or several, with or without a search in the menu. */
export const Kinds: Story = {
  render: () => {
    const [view, setView] = useState<ResourceView>({ filters: { bed: ['North'] } })
    return (
      <ResourceFilters
        label="plants"
        items={plants}
        fields={kinds}
        view={view}
        onViewChange={setView}
        search={false}
      />
    )
  },
}

/** The open list joins its filter. */
export const OpenFilter: Story = {
  render: () => {
    const [view, setView] = useState<ResourceView>({ filters: { status: ['growing'] } })
    return (
      <div className="min-h-64">
        <ResourceFilters
          label="plants"
          items={plants}
          fields={kinds}
          view={view}
          onViewChange={setView}
          search={false}
        />
      </div>
    )
  },
  play: ({ canvasElement }) => {
    canvasElement.querySelector<HTMLElement>('[aria-haspopup]')?.click()
  },
}
