import { Button, Input, Label } from '@fx/ui'
import { useId, useState } from 'react'

export default function RenameNotebook() {
  const id = useId()
  const [name, setName] = useState('Field notes')
  const [saved, setSaved] = useState(name)
  const [checked, setChecked] = useState(false)
  const error = checked && name.trim().length < 3

  return (
    <form
      className="grid max-w-sm gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        setChecked(true)
        if (name.trim().length >= 3) setSaved(name.trim())
      }}
    >
      <Label htmlFor={id}>Notebook name</Label>
      <Input
        id={id}
        value={name}
        onValueChange={setName}
        aria-invalid={error || undefined}
        aria-describedby={`${id}-help`}
        required
      />
      <p
        id={`${id}-help`}
        className={error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}
      >
        Use at least three characters.
      </p>
      <div>
        <Button type="submit">Rename notebook</Button>
      </div>
      <output className="text-sm">Saved name: {saved}</output>
    </form>
  )
}
