import { Button, Progress } from '@fx/ui'
import { useId, useState } from 'react'

const fileCount = 4

export default function PhotoUploadProgress() {
  const id = useId()
  const [uploaded, setUploaded] = useState(0)
  const complete = uploaded === fileCount

  return (
    <div className="grid max-w-sm gap-3">
      <div className="flex flex-wrap justify-between gap-2">
        <span id={id} className="font-medium">
          Photo upload
        </span>
        <span className="text-sm text-muted-foreground">
          {uploaded} of {fileCount} photos
        </span>
      </div>
      <Progress value={(uploaded / fileCount) * 100} aria-labelledby={id} />
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={complete}
          onClick={() => setUploaded((count) => Math.min(count + 1, fileCount))}
        >
          Simulate one upload
        </Button>
        <Button variant="outline" disabled={uploaded === 0} onClick={() => setUploaded(0)}>
          Reset
        </Button>
      </div>
      <output>{complete && 'All photos uploaded.'}</output>
    </div>
  )
}
