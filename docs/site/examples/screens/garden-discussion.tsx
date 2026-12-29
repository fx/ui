import { Button, Label, Page, PageSection, Textarea, Timeline, type TimelineEntry } from '@fx/ui'
import { useId, useRef, useState } from 'react'

const initial: TimelineEntry[] = [
  {
    kind: 'event',
    id: 'opened',
    author: { id: 'ria', name: 'Ria' },
    text: 'opened the spring planting discussion',
    time: new Date('2025-03-13T11:00:00Z'),
  },
  {
    kind: 'comment',
    id: 'weather',
    author: { id: 'dev', name: 'Dev' },
    body: 'The weekend looks dry. Shall we start with the north bed?',
    time: new Date('2025-03-13T11:20:00Z'),
    replies: [
      {
        kind: 'comment',
        id: 'tools',
        author: { id: 'ria', name: 'Ria' },
        body: 'Yes. I can bring the hand tools at nine.',
        time: new Date('2025-03-13T12:05:00Z'),
      },
    ],
  },
]

export default function GardenDiscussion() {
  const [entries, setEntries] = useState(initial)
  const [draft, setDraft] = useState('')
  const id = useId()
  const reply = useRef<HTMLTextAreaElement>(null)

  return (
    <Page render={<div />} title="Spring planting discussion">
      <PageSection title="Activity">
        <Timeline label="Planting discussion" entries={entries}>
          <form
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              const body = draft.trim()
              if (!body) return
              const entry: TimelineEntry = {
                kind: 'comment',
                id: crypto.randomUUID(),
                author: { id: 'you', name: 'You' },
                body,
                time: new Date(),
              }
              setEntries((current) => [...current, entry])
              setDraft('')
              reply.current?.focus()
            }}
          >
            <Label htmlFor={id}>Add a comment</Label>
            <Textarea
              ref={reply}
              id={id}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button className="justify-self-start" type="submit" disabled={!draft.trim()}>
              Post comment
            </Button>
          </form>
        </Timeline>
      </PageSection>
    </Page>
  )
}
