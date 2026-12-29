import { Button, Toaster, toast } from '@fx/ui'
import { useState } from 'react'

export default function BookmarkNotice() {
  const [saved, setSaved] = useState(false)
  const [toastId, setToastId] = useState<string | undefined>()

  function toggleBookmark() {
    if (toastId !== undefined) toast.close(toastId)
    if (saved) {
      setSaved(false)
      return
    }
    setSaved(true)
    setToastId(
      toast({
        title: 'Trail bookmarked',
        description: 'Cedar Loop is in your saved trails.',
        action: {
          label: 'Undo',
          onClick: () => setSaved(false),
        },
      }),
    )
  }

  return (
    <div className="grid justify-items-start gap-2">
      <Toaster />
      <p className="font-medium">Cedar Loop</p>
      <Button onClick={toggleBookmark}>{saved ? 'Remove bookmark' : 'Bookmark trail'}</Button>
    </div>
  )
}
