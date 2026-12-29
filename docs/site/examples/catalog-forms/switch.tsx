import { Label, Switch } from '@fx/ui'
import { useId, useState } from 'react'

export default function WeeklyDigest() {
  const id = useId()
  const [enabled, setEnabled] = useState(true)

  return (
    <div className="grid gap-1">
      <div className="flex items-center gap-3">
        <Switch
          id={id}
          checked={enabled}
          onCheckedChange={setEnabled}
          aria-describedby={`${id}-help`}
        />
        <Label htmlFor={id}>Weekly garden digest</Label>
      </div>
      <p id={`${id}-help`} className="text-sm text-muted-foreground">
        {enabled ? 'Get one email on Monday with upcoming jobs.' : 'Weekly emails are paused.'}
      </p>
    </div>
  )
}
