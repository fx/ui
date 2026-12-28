import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { TextLink } from '@/components/ui/text-link'
import { Textarea } from '@/components/ui/textarea'
import { plantFields, plants } from './__tests__/story-plants'
import { DetailView } from './detail-view'
import { EmptyState } from './empty-state'
import { Page, PageSection } from './page'
import { Timeline, type TimelineEntry, type TimelineProps } from './timeline'

const ada = { id: 'ada', name: 'Ada Lovelace' }
const grace = { id: 'hopper', name: 'Grace Hopper' }

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000)

const entries: TimelineEntry[] = [
  { kind: 'event', id: 1, author: ada, time: new Date(2026, 2, 14, 9), text: 'planted it' },
  {
    kind: 'comment',
    id: 1,
    author: ada,
    time: hoursAgo(52),
    body: 'The lower leaves turn yellow. It may be too much water, or not enough light behind the shed.',
  },
  {
    kind: 'event',
    id: 2,
    author: grace,
    time: hoursAgo(28),
    text: (
      <>
        moved it from the <b>South</b> bed to the <b>North</b> bed, next to the climbing rose that
        has covered most of the wall since last summer
      </>
    ),
  },
  { kind: 'event', id: 3, time: hoursAgo(5), text: 'The first frost of the year' },
  {
    kind: 'comment',
    id: 2,
    author: grace,
    time: hoursAgo(1),
    body: 'It looks better in the shade.',
    highlighted: true,
  },
]

function Composer({ onAdd }: { onAdd: (text: string) => void }) {
  return (
    <form
      className="flex flex-col items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        onAdd(String(new FormData(event.currentTarget).get('text')))
        event.currentTarget.reset()
      }}
    >
      <Textarea name="text" aria-label="New note" placeholder="Add a note" required />
      <Button type="submit" size="sm">
        Add note
      </Button>
    </form>
  )
}

const meta: Meta<typeof Timeline> = {
  title: 'Patterns/Timeline',
  component: Timeline,
  args: { label: 'Notes', entries, children: <Composer onAdd={() => {}} /> },
}

export default meta
type Story = StoryObj<typeof Timeline>

function PlantNotes(args: TimelineProps) {
  const [notes, setNotes] = useState(args.entries)
  const remove = (note: TimelineEntry) => setNotes((all) => all.filter((other) => other !== note))
  return (
    <Timeline
      {...args}
      entries={notes.map((note) =>
        note.kind === 'comment' && note.author === ada
          ? {
              ...note,
              actions: (
                <Button variant="ghost" size="xs" onClick={() => remove(note)}>
                  Remove
                </Button>
              ),
            }
          : note,
      )}
    >
      <Composer
        onAdd={(body) =>
          setNotes((all) => [
            ...all,
            { kind: 'comment', id: Date.now(), author: ada, time: new Date(), body },
          ])
        }
      />
    </Timeline>
  )
}

/** A whole screen. The page keeps the notes. */
export const InPage: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <Page title="Fern" breadcrumbs={[{ label: 'Plants', href: '#plants' }]}>
      <DetailView item={plants[0]} fields={plantFields.slice(1)}>
        <PageSection title="Notes">
          <PlantNotes {...args} />
        </PageSection>
      </DetailView>
    </Page>
  ),
}

/** An event with details, and comments with replies. The second one starts folded. */
export const DetailsAndReplies: Story = {
  args: {
    entries: [
      {
        kind: 'event',
        id: 1,
        author: grace,
        time: hoursAgo(75),
        text: 'changed the bed',
        details: (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-xs">
            <dt>Before</dt>
            <dd>South</dd>
            <dt>After</dt>
            <dd className="text-foreground">North, next to the climbing rose</dd>
          </dl>
        ),
      },
      {
        kind: 'comment',
        id: 1,
        author: ada,
        time: hoursAgo(52),
        body: 'The lower leaves turn yellow.',
        replies: [
          {
            kind: 'comment',
            id: 1,
            author: grace,
            time: hoursAgo(50),
            body: 'How often do you water it?',
            replies: [
              { kind: 'comment', id: 1, author: ada, time: hoursAgo(49), body: 'Every day.' },
            ],
          },
          {
            kind: 'comment',
            id: 2,
            author: grace,
            time: hoursAgo(48),
            body: 'Twice a week is enough in the shade.',
            highlighted: true,
          },
        ],
      },
      {
        kind: 'comment',
        id: 2,
        author: grace,
        time: hoursAgo(5),
        body: 'The first frost of the year.',
        defaultFolded: true,
        replies: [
          { kind: 'comment', id: 1, author: ada, time: hoursAgo(4), body: 'I covered the bed.' },
        ],
      },
    ],
  },
}

/** Folded replies point the other way. */
export const RightToLeft: Story = {
  args: DetailsAndReplies.args ?? {},
  render: (args) => (
    <div dir="rtl">
      <Timeline {...args} />
    </div>
  ),
}

/** Long lists fold in the middle. The time of a comment is a link to it. */
export const LongThread: Story = {
  args: {
    foldEntries: { first: 1, last: 2 },
    foldReplies: { first: 1, last: 2 },
    entries: Array.from({ length: 9 }, (_, index) => {
      const id = index + 1
      const elementId = `note-${id}`
      return {
        kind: 'comment',
        id,
        author: index % 2 ? grace : ada,
        time: hoursAgo(90 - 9 * index),
        elementId,
        href: `#${elementId}`,
        body: `Note ${id}: the fern has ${id} new leaves.`,
        replies: Array.from({ length: index === 8 ? 15 : 0 }, (_, reply) => ({
          kind: 'comment',
          id: reply + 1,
          author: reply % 2 ? ada : grace,
          time: hoursAgo(17 - reply),
          elementId: `${elementId}-${reply + 1}`,
          href: `#${elementId}-${reply + 1}`,
          body: `I counted ${reply + 1} of them.`,
        })),
      }
    }),
  },
}

/** Fold the replies and follow the link again: they open, and the reply takes the focus. */
export const LinkToReply: Story = {
  args: {
    entries: [
      {
        kind: 'comment',
        id: 1,
        author: ada,
        time: hoursAgo(5),
        body: 'The first frost of the year.',
        replies: [
          {
            kind: 'comment',
            id: 1,
            author: grace,
            time: hoursAgo(4),
            elementId: 'frost-1',
            href: '#frost-1',
            body: 'I covered the bed.',
            highlighted: true,
          },
        ],
      },
    ],
  },
  render: (args) => (
    <div className="flex flex-col gap-4">
      <p className="text-sm">
        Who <TextLink href="#frost-1">covered the bed</TextLink>?
      </p>
      <Timeline {...args} />
    </div>
  ),
}

/** The form stays while the notes load. */
export const Loading: Story = { args: { entries: [], loading: true } }

export const Failed: Story = {
  args: { entries: [], error: 'The garden did not answer.', onRetry: () => {} },
}

export const FailedReload: Story = {
  args: { error: 'The garden did not answer. This may be out of date.', onRetry: () => {} },
}

export const Empty: Story = {
  args: { entries: [], empty: <EmptyState title="No notes yet" /> },
}
