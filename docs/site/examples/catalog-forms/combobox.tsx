import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Label,
} from '@fx/ui'
import { useId, useState } from 'react'

const trails = ['Cedar Loop', 'Creek Crossing', 'Fern Gully', 'Summit Path']

export default function TrailPicker() {
  const id = useId()
  const [trail, setTrail] = useState<string | null>(null)

  return (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor={id}>Trail for the morning walk</Label>
      <Combobox items={trails} value={trail} onValueChange={setTrail}>
        <ComboboxInput id={id} placeholder="Search trails…" />
        <ComboboxContent>
          <ComboboxEmpty>No trails match your search.</ComboboxEmpty>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <p className="text-sm text-muted-foreground">
        {trail ? `Meet at ${trail}.` : 'Choose a trail to set the meeting point.'}
      </p>
    </div>
  )
}
