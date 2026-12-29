import { type ResourceField, ResourceTree } from '@fx/ui'
import { useState } from 'react'

interface Plot {
  id: string
  name: string
  children?: Plot[]
}

const plots: Plot[] = [
  {
    id: 'north',
    name: 'North garden',
    children: [
      { id: 'north-herbs', name: 'Herb border' },
      { id: 'north-seedlings', name: 'Seedling house' },
    ],
  },
  {
    id: 'south',
    name: 'South garden',
    children: [
      { id: 'south-pollinators', name: 'Pollinator strip' },
      { id: 'south-orchard', name: 'Orchard' },
    ],
  },
]
const fields: ResourceField<Plot>[] = [{ id: 'name', label: 'Plot' }]

export default function GardenPlots() {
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
      <ResourceTree
        className="w-full"
        label="Garden plots"
        items={state === 'ready' ? plots : []}
        loading={state === 'loading'}
        error={state === 'error' ? 'The plots could not be loaded.' : undefined}
        onRetry={() => setState('ready')}
        fields={fields}
        itemChildren={(plot) => plot.children}
        defaultOpen={['north']}
      />
    </div>
  )
}
