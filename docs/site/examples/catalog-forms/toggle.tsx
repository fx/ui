import { Toggle } from '@fx/ui'
import { useState } from 'react'

export default function SavedTrails() {
  const [savedOnly, setSavedOnly] = useState(false)

  return (
    <div className="grid justify-items-start gap-2">
      <Toggle variant="outline" pressed={savedOnly} onPressedChange={setSavedOnly}>
        Saved trails only
      </Toggle>
      <ul className="list-disc ps-5 text-sm">
        <li>Cedar Loop</li>
        {!savedOnly && <li>Creek Crossing</li>}
        <li>Fern Gully</li>
      </ul>
    </div>
  )
}
