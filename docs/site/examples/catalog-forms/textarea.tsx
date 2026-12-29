import { Button, Label, Textarea } from '@fx/ui'
import { useId, useState } from 'react'

const limit = 120

export default function VisitorNote() {
  const id = useId()
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState('')

  return (
    <form
      className="grid max-w-sm gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        setSaved(note.trim())
      }}
    >
      <Label htmlFor={id}>Note for your hosts</Label>
      <Textarea
        id={id}
        rows={3}
        value={note}
        onChange={(event) => setNote(event.currentTarget.value)}
        maxLength={limit}
        aria-describedby={`${id}-help`}
        placeholder="We plan to arrive just before sunset."
      />
      <p id={`${id}-help`} className="text-sm text-muted-foreground">
        {note.length} of {limit} characters
      </p>
      <div>
        <Button type="submit" disabled={note.trim() === ''}>
          Save note
        </Button>
      </div>
      {saved && <output className="text-sm">Saved note: {saved}</output>}
    </form>
  )
}
