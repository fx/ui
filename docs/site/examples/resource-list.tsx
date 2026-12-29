import { type ResourceField, ResourceList } from '@fx/ui'
import { useState } from 'react'

interface Plant {
  id: number
  name: string
  location: string
}

const plants: Plant[] = [
  { id: 1, name: 'Thai basil', location: 'Greenhouse' },
  { id: 2, name: 'Sugar snap pea', location: 'Raised bed' },
  { id: 3, name: 'Lemon thyme', location: 'Greenhouse' },
  { id: 4, name: 'Red chard', location: 'Raised bed' },
]

const fields: ResourceField<Plant>[] = [
  { id: 'name', label: 'Plant' },
  { id: 'location', label: 'Location', filter: true },
]

export default function PlantList() {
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
      <ResourceList
        label="plants"
        items={state === 'ready' ? plants : []}
        loading={state === 'loading'}
        error={state === 'error' ? 'The plants could not be loaded.' : undefined}
        onRetry={() => setState('ready')}
        fields={fields}
      />
    </div>
  )
}
