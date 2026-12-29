import { Button, EmptyState } from '@fx/ui'
import { useState } from 'react'

export default function SavedVarieties() {
  const [saved, setSaved] = useState(false)
  return saved ? (
    <div className="grid w-full justify-items-start gap-3">
      <p>Saved varieties: lemon thyme</p>
      <Button variant="outline" onClick={() => setSaved(false)}>
        Remove variety
      </Button>
    </div>
  ) : (
    <EmptyState
      className="w-full"
      title="No saved varieties"
      description="Save something to plan next season’s planting."
    >
      <Button onClick={() => setSaved(true)}>Save lemon thyme</Button>
    </EmptyState>
  )
}
