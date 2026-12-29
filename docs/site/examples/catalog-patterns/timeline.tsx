import { Timeline, type TimelineEntry } from '@fx/ui'
import { useState } from 'react'

const entries: TimelineEntry[] = [
  {
    kind: 'event',
    id: 'planted',
    author: { id: 'lee', name: 'Lee' },
    time: new Date('2025-04-04T09:15:00Z'),
    text: 'planted three trays of basil',
  },
  {
    kind: 'comment',
    id: 'sprouts',
    author: { id: 'jay', name: 'Jay' },
    time: new Date('2025-04-09T12:40:00Z'),
    body: 'The first seedlings have appeared on the top shelf.',
    replies: [
      {
        kind: 'comment',
        id: 'move',
        author: { id: 'lee', name: 'Lee' },
        time: new Date('2025-04-09T14:00:00Z'),
        body: 'I moved the tray closer to the window.',
      },
    ],
  },
]

export default function GreenhouseActivity() {
  const [state, setState] = useState('ready')
  return (
    <div className="grid w-full gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden="true">Data state</span>
        <select
          aria-label="Data state"
          value={state}
          onChange={(event) => setState(event.target.value)}
          className="rounded-md border border-input bg-field p-1 text-field-foreground"
        >
          <option value="ready">Ready</option>
          <option value="loading">Loading</option>
          <option value="empty">Empty</option>
          <option value="error">Error</option>
        </select>
      </div>
      <Timeline
        className="w-full"
        label="Greenhouse activity"
        entries={state === 'ready' ? entries : []}
        loading={state === 'loading'}
        error={state === 'error' ? 'The activity could not be loaded.' : undefined}
        onRetry={() => setState('ready')}
      />
    </div>
  )
}
