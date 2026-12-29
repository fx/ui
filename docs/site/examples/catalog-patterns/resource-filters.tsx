import { applyResourceView, type ResourceField, ResourceFilters, type ResourceView } from '@fx/ui'
import { useState } from 'react'

const seeds = [
  { id: 1, name: 'Sugar snap peas', season: 'Spring' },
  { id: 2, name: 'French beans', season: 'Summer' },
  { id: 3, name: 'Radishes', season: 'Spring' },
]

const fields: ResourceField<(typeof seeds)[number]>[] = [
  { id: 'name', label: 'Name' },
  { id: 'season', label: 'Season', filter: true },
]

export default function SeedFilters() {
  const [view, setView] = useState<ResourceView>({})
  const visible = applyResourceView(seeds, fields, view)
  return (
    <div className="grid w-full gap-4">
      <ResourceFilters
        label="seeds"
        items={seeds}
        fields={fields}
        view={view}
        onViewChange={setView}
      />
      {visible.length > 0 ? (
        <ul className="grid gap-2">
          {visible.map(({ id, name, season }) => (
            <li key={id} className="flex justify-between gap-2 rounded-md border p-3">
              <span>{name}</span>
              <span>{season}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>No seeds match these filters.</p>
      )}
    </div>
  )
}
