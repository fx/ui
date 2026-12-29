import { ToggleGroup, ToggleGroupItem } from '@fx/ui'
import { useState } from 'react'

const trails = [
  { name: 'Ridge Walk', features: ['scenic', 'shaded'] },
  { name: 'Cedar Loop', features: ['shaded', 'level'] },
  { name: 'River Path', features: ['level'] },
]

export default function TrailFeatures() {
  const [features, setFeatures] = useState<string[]>([])
  const matches = trails.filter((trail) =>
    features.every((feature) => trail.features.includes(feature)),
  )

  return (
    <div className="grid gap-2">
      <ToggleGroup
        aria-label="Trail features"
        multiple
        value={features}
        onValueChange={setFeatures}
        variant="outline"
        className="flex-wrap"
      >
        <ToggleGroupItem value="scenic">Scenic</ToggleGroupItem>
        <ToggleGroupItem value="shaded">Shaded</ToggleGroupItem>
        <ToggleGroupItem value="level">Level</ToggleGroupItem>
      </ToggleGroup>
      {matches.length > 0 ? (
        <ul className="list-disc ps-5 text-sm">
          {matches.map(({ name }) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      ) : (
        <output className="text-sm text-muted-foreground">
          No trails match all selected features.
        </output>
      )}
    </div>
  )
}
