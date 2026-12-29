import { Button, ConfirmDialog } from '@fx/ui'
import { useRef, useState } from 'react'

export default function ArchiveDraft() {
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [archived, setArchived] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function archive() {
    setPending(true)
    await new Promise((resolve) => setTimeout(resolve, 650))
    setPending(false)
    if (error === '') {
      setError('The draft could not be archived. Try again.')
      return
    }
    setArchived(true)
    setOpen(false)
  }

  return (
    <div className="grid justify-items-start gap-2">
      <output>{archived ? 'Trip itinerary is archived.' : 'Trip itinerary is in drafts.'}</output>
      <Button
        ref={trigger}
        variant={archived ? 'outline' : 'destructive'}
        onClick={() => {
          if (archived) {
            setArchived(false)
          } else {
            setError('')
            setOpen(true)
          }
        }}
      >
        {archived ? 'Restore draft' : 'Archive draft…'}
      </Button>
      <p className="text-sm text-muted-foreground">
        This example simulates a failed first attempt.
      </p>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Archive this draft?"
        description="Trip itinerary will move out of your drafts. You can restore it later."
        confirmLabel={pending ? 'Archiving…' : 'Archive draft'}
        onConfirm={archive}
        pending={pending}
        error={error || undefined}
        variant="destructive"
        finalFocus={trigger}
      />
    </div>
  )
}
