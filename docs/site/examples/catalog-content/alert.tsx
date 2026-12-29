import { Alert, AlertDescription, AlertTitle, Button } from '@fx/ui'
import { useState } from 'react'

export default function SaveNotice() {
  const [failed, setFailed] = useState(false)

  return (
    <div className="grid w-full gap-3">
      <Button className="w-fit" variant="outline" onClick={() => setFailed(!failed)}>
        {failed ? 'Retry save' : 'Simulate a save error'}
      </Button>
      <Alert role={failed ? 'alert' : 'status'} variant={failed ? 'destructive' : 'success'}>
        <AlertTitle>{failed ? 'Could not save the draft' : 'Draft saved'}</AlertTitle>
        <AlertDescription>
          {failed ? 'Your changes are still here. Retry the save.' : 'Your changes are up to date.'}
        </AlertDescription>
      </Alert>
    </div>
  )
}
