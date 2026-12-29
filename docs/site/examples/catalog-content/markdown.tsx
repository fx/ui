import { Label, Textarea } from '@fx/ui'
import { Markdown } from '@fx/ui/markdown'
import { useId, useState } from 'react'

const startingNote = [
  '### Print workshop notes',
  '',
  'Leave the first proof to dry for **ten minutes**.',
  '',
  '- [x] Prepare the ink',
  '- [ ] Hang up the finished prints',
].join('\n')

export default function WorkshopNotePreview() {
  const inputId = useId()
  const [note, setNote] = useState(startingNote)

  return (
    <div className="grid w-full gap-4">
      <div className="grid gap-2">
        <Label htmlFor={inputId}>Workshop note</Label>
        <Textarea
          id={inputId}
          rows={6}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>
      <section aria-label="Markdown preview">
        {note.trim() ? (
          <Markdown>{note}</Markdown>
        ) : (
          <p className="text-muted-foreground">Enter a note to preview it.</p>
        )}
      </section>
    </div>
  )
}
