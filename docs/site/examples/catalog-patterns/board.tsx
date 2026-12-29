import { Board, type ResourceField } from '@fx/ui'
import { useState } from 'react'

interface Job {
  id: number
  title: string
  stage: string
  owner: string
}

const initial: Job[] = [
  { id: 1, title: 'Replace greenhouse hinges', stage: 'planned', owner: 'Marin' },
  { id: 2, title: 'Turn the compost', stage: 'active', owner: 'Sol' },
  { id: 3, title: 'Label the herb beds', stage: 'planned', owner: 'Toni' },
]

const fields: ResourceField<Job>[] = [
  { id: 'title', label: 'Job' },
  { id: 'owner', label: 'Owner' },
  {
    id: 'stage',
    label: 'Stage',
    options: [
      { value: 'planned', label: 'Planned' },
      { value: 'active', label: 'In progress' },
      { value: 'done', label: 'Done' },
    ],
  },
]

export default function GardenBoard() {
  const [items, setItems] = useState(initial)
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
      <Board
        className="w-full"
        label="Garden jobs"
        items={state === 'ready' ? items : []}
        loading={state === 'loading'}
        error={state === 'error' ? 'The jobs could not be loaded.' : undefined}
        onRetry={() => setState('ready')}
        fields={fields}
        laneField="stage"
        cardFields={['owner']}
        onMove={(item, { lane, before }) => {
          setItems((current) => {
            const next = current.filter(({ id }) => id !== item.id)
            const index = before ? next.findIndex(({ id }) => id === before.id) : -1
            next.splice(index < 0 ? next.length : index, 0, { ...item, stage: lane })
            return next
          })
        }}
      />
    </div>
  )
}
