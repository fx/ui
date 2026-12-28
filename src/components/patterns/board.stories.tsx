import type { Meta, StoryObj } from '@storybook/react-vite'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { type Plant, plantFields, plants } from './__tests__/story-plants'
import { Board, type BoardProps } from './board'
import { EmptyState } from './empty-state'
import { Page } from './page'
import { applyResourceView, type ResourceView } from './resource'
import { ResourceFilters } from './resource-filters'

const wait = (time = 800) => new Promise((resolve) => setTimeout(resolve, time))

const meta: Meta<typeof Board<Plant>> = {
  title: 'Patterns/Board',
  component: Board<Plant>,
  args: {
    label: 'plants',
    items: plants,
    fields: plantFields,
    laneField: 'status',
    cardFields: ['bed', 'height'],
    itemHref: ({ id }) => `#plants/${id}`,
    onMove: async () => {
      await wait()
    },
  },
}

export default meta
type Story = StoryObj<typeof Board<Plant>>

function movePlant(plants: readonly Plant[], plant: Plant, before: Plant | null): Plant[] {
  const others = plants.filter(({ id }) => id !== plant.id)
  const index = others.findIndex(({ id }) => id === before?.id)
  const end = index === -1 ? others.length : index
  return [...others.slice(0, end), plant, ...others.slice(end)]
}

function PlantBoard(args: BoardProps<Plant>) {
  const [items, setItems] = useState(args.items)
  const [view, setView] = useState<ResourceView>({})
  const shown = useMemo(() => applyResourceView(items, args.fields, view), [items, args, view])
  return (
    <Page title="Plants" width="full">
      <ResourceFilters
        label="plants"
        items={items}
        fields={args.fields}
        view={view}
        onViewChange={setView}
      />
      <Board
        {...args}
        items={shown}
        onMove={async (plant, { lane, before }) => {
          await wait()
          setItems((now) => movePlant(now, { ...plant, status: lane as Plant['status'] }, before))
        }}
      />
    </Page>
  )
}

/** A whole screen, with filters above. The page keeps the items and saves the moves. */
export const InPage: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => <PlantBoard {...args} />,
}

/** Cards move between lanes only, and the whole lane is marked. Here the lanes sort by name. */
export const FixedOrder: Story = {
  args: { fixedOrder: true },
  render: (args) => {
    const [items, setItems] = useState(args.items)
    const sorted = useMemo(
      () => applyResourceView(items, args.fields, { sort: { field: 'name', direction: 'asc' } }),
      [items, args],
    )
    return (
      <Board
        {...args}
        items={sorted}
        onMove={async ({ id }, { lane }) => {
          await wait()
          const status = lane as Plant['status']
          setItems((now) => now.map((plant) => (plant.id === id ? { ...plant, status } : plant)))
        }}
      />
    )
  },
}

/** As from a server that sorts the lanes and sends them in parts, one more plant at a time. */
export const PartlyLoaded: Story = {
  args: { fixedOrder: true },
  render: (args) => {
    const [garden, setGarden] = useState(args.items)
    const [sizes, setSizes] = useState({ seedling: 1, growing: 1, resting: 1 })
    const inLane = (lane: string) => garden.filter(({ status }) => status === lane)
    const loaded = useMemo(() => {
      const sorted = applyResourceView(garden, args.fields, {
        sort: { field: 'name', direction: 'asc' },
      })
      return Object.entries(sizes).flatMap(([lane, size]) =>
        sorted.filter(({ status }) => status === lane).slice(0, size),
      )
    }, [garden, sizes, args])
    return (
      <Board
        {...args}
        items={loaded}
        laneTotal={(lane) => inLane(lane).length}
        laneFooter={(lane) => {
          const status = lane as Plant['status']
          return (
            inLane(lane).length > sizes[status] && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Show more ${status} plants`}
                onClick={async () => {
                  await wait()
                  setSizes((now) => ({ ...now, [status]: now[status] + 1 }))
                }}
              >
                Show more
              </Button>
            )
          )
        }}
        onMove={async ({ id }, { lane }) => {
          await wait()
          const status = lane as Plant['status']
          setGarden((now) => now.map((plant) => (plant.id === id ? { ...plant, status } : plant)))
        }}
      />
    )
  },
}

/** The plants of one bed have no menu, and cannot be dragged. */
export const FixedCards: Story = {
  args: { canMove: ({ bed }) => bed !== 'North' },
}

/** Every card goes back. The page says why. */
export const SavingFails: Story = {
  render: (args) => {
    const [error, setError] = useState('')
    return (
      <Board
        {...args}
        error={error}
        onMove={async ({ name }) => {
          setError('')
          await wait()
          setError(`The garden did not take ${name}.`)
          throw new Error('Not saved')
        }}
      />
    )
  },
}

/** Remove the last lane while a card moves there: the card is hidden until the save fails. */
export const LaneGoesAway: Story = {
  args: { items: plants.filter(({ status }) => status !== 'resting') },
  render: (args) => {
    const [removed, setRemoved] = useState(false)
    const fields = args.fields.map((field) =>
      field.id === args.laneField && field.options && removed
        ? { ...field, options: field.options.slice(0, -1) }
        : field,
    )
    return (
      <div className="flex flex-col items-start gap-3">
        <Button onClick={() => setRemoved(!removed)}>
          {removed ? 'Put the last lane back' : 'Remove the last lane'}
        </Button>
        <Board
          {...args}
          className="w-full"
          fields={fields}
          onMove={async () => {
            await wait(5000)
            throw new Error('Not saved')
          }}
        />
      </div>
    )
  },
}

/** A label that needs more than one line stands in its lane, not on the frame. */
export const LongLaneLabel: Story = {
  render: (args) => (
    <Board
      {...args}
      fields={args.fields.map((field) =>
        field.id === args.laneField && field.options
          ? {
              ...field,
              options: field.options.map((option) =>
                option.value === 'growing'
                  ? { ...option, label: 'Growing, and in need of water every other day' }
                  : option,
              ),
            }
          : field,
      )}
    />
  ),
}

/** Without `onMove`, the cards stay where they are. */
export const ReadOnly: Story = {
  render: ({ onMove: _, ...args }) => <Board {...args} />,
}

/** With nothing in the cards to focus, the board takes the focus itself, so that the keys scroll it. */
export const WithoutControls: Story = {
  render: ({ onMove: _, itemHref: __, ...args }) => (
    <div className="max-w-md">
      <Board {...args} />
    </div>
  ),
}

export const Loading: Story = { args: { items: [], loading: true } }

/** The cards of an earlier view, while the next ones load. */
export const Outdated: Story = { args: { loading: true, outdated: true } }

export const Failed: Story = {
  args: { items: [], error: 'The garden did not answer.', onRetry: () => {} },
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

/** The lanes stay, as the names of what could be there. */
export const EmptyLanes: Story = { args: { items: [], keepLanes: true } }
