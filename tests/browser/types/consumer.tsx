import {
  Board,
  Button,
  type ButtonProps,
  DetailView,
  FormDialog,
  Page,
  type ResourceField,
  ResourceList,
  ResourceTree,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  Timeline,
  type TimelineComment,
  type TimelineEntry,
  type TimelineFold,
} from '@fx/ui'
import { Bar, BarChart, type ChartConfig, ChartContainer, ChartTooltip } from '@fx/ui/charts'
import { Markdown, type MarkdownLinkContext } from '@fx/ui/markdown'

const isAlone = ({ before, after }: MarkdownLinkContext) => (before + after).trim() === ''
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

interface Plant {
  id: number
  name: string
  bed: { name: string }
}
const plants: Plant[] = []
const fields: ResourceField<Plant>[] = [
  { id: 'name', label: 'Name' },
  { id: 'bed', label: 'Bed', value: (plant) => plant.bed.name },
  // @ts-expect-error an object cannot be shown without `value`
  { id: 'bed', label: 'Bed' },
]

const reply: TimelineComment = {
  kind: 'comment',
  id: 1,
  time: new Date(),
  elementId: 'note-1',
  href: '#note-1',
  body: 'Wet',
  replies: [{ kind: 'comment', id: 1, time: new Date(), body: 'Dry again' }],
}

const fold: TimelineFold = { first: 1, last: 5 }

const notes: TimelineEntry[] = [
  { kind: 'comment', id: 3, time: new Date(), body: 'Dry', replies: [reply], defaultFolded: true },
  { kind: 'event', id: 3, time: new Date(), text: 'moved it', details: <p>To the shade</p> },
  // @ts-expect-error a reply is a comment
  { kind: 'comment', id: 4, time: new Date(), body: 'Dry', replies: [{ kind: 'event' }] },
  { kind: 'comment', id: 1, time: new Date(), body: 'Dry', actions: <Button>Remove</Button> },
  {
    kind: 'event',
    id: 1,
    author: { id: 'ada', name: 'Ada' },
    time: new Date(),
    text: 'planted it',
  },
  // @ts-expect-error an event has no body
  { kind: 'event', id: 2, time: new Date(), body: 'Dry' },
  // @ts-expect-error and no link
  { kind: 'event', id: 4, time: new Date(), text: 'moved it', href: '#moved' },
]

export const screen = (
  <Page
    title="Plants"
    areas={[
      { label: 'Garden', href: '/', current: true },
      { label: 'Tools', href: '/tools' },
    ]}
    areasLabel="Allotment"
    onNavigate={(href, event) => href && event.preventDefault()}
  >
    <ResourceList
      label="plants"
      items={plants}
      fields={fields}
      itemHref={(plant) => `/plants/${plant.id}`}
    />
    <DetailView item={plants[0]} fields={fields.slice(1)} loading error="Closed" onRetry={() => {}}>
      <Markdown size="sm">Water it *twice* a week.</Markdown>
      <Markdown linkPatterns={[{ pattern: /BED-(\d+)/, href: ([, bed]) => bed && `/beds/${bed}` }]}>
        Move it to BED-7.
      </Markdown>
      <Markdown
        linkPatterns={[
          { pattern: /BED-\d+/, href: ([bed], context) => (isAlone(context) ? `/${bed}` : null) },
          // @ts-expect-error only what stands beside the match
          { pattern: /BED-\d+/, href: (_, { parent }) => parent },
        ]}
      >
        Not to *BED-7*.
      </Markdown>
      {/* @ts-expect-error only text */}
      <Markdown>{1}</Markdown>
    </DetailView>
    <Board
      label="plants"
      items={plants}
      fields={fields}
      laneField="light"
      cardFields={['bed']}
      onMove={(plant, { lane, before, from }) => {
        const texts: [string, string, string | undefined] = [plant.name, lane, before?.bed.name]
        const origin: string = from
        void [texts, origin]
      }}
      canMove={({ bed }) => bed.name !== 'North'}
      fixedOrder
      laneTotal={(lane) => (lane === '' ? undefined : lane === 'low' ? 134 : 'more')}
      laneFooter={(lane) => lane !== '' && <Button>Show more</Button>}
      keepLanes
    />
    {/* @ts-expect-error a total is a number or 'more' */}
    <Board label="plants" items={plants} fields={fields} laneField="light" laneTotal={() => '9'} />
    {/* @ts-expect-error without the field of the lanes */}
    <Board label="plants" items={plants} fields={fields} />
    <ResourceTree
      label="Garden"
      items={plants}
      itemChildren={({ id }) => (id === 1 ? plants : { items: plants, loading: true })}
      fields={fields}
      defaultOpen={[1]}
      onOpenChange={(open, { item }) => {
        const ids: number[] = [...open, item.id]
        void ids
      }}
    />
    <Timeline label="Notes" entries={notes} loading empty="No notes yet">
      Add a note
    </Timeline>
    <Timeline
      label="Notes"
      entries={notes}
      foldEntries={fold}
      foldReplies={{ first: 0, last: 9 }}
    />
    {/* @ts-expect-error both numbers are needed */}
    <Timeline label="Notes" entries={notes} foldReplies={{ first: 1 }} />
  </Page>
)

export const dialog = (
  <FormDialog
    title="New plant"
    trigger={<Button>New plant</Button>}
    fields={[
      { name: 'name', label: 'Name', required: true },
      { name: 'height', label: 'Height', type: 'number' },
      { name: 'light', label: 'Light', type: 'select', options: [{ value: 'low', label: 'Low' }] },
    ]}
    defaultValues={{ light: 'low' }}
    confirmDiscard={{ title: 'Discard the plant?' }}
    onSubmit={async ({ name, height, light }) => {
      const texts: [string, number | null, 'low' | ''] = [name, height, light]
      return texts[0] === 'Fern' ? { name: 'Taken' } : undefined
    }}
  />
)
