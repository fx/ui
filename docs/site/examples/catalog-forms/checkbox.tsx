import { Checkbox, Label } from '@fx/ui'
import { useId, useState } from 'react'

const beds = ['Herbs', 'Salad greens', 'Root vegetables']

export default function WateringChecklist() {
  const id = useId()
  const [watered, setWatered] = useState(['Herbs'])
  const allWatered = watered.length === beds.length

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-3 font-medium">Beds watered today</legend>
      <div className="flex items-center gap-2">
        <Checkbox
          id={id}
          checked={allWatered}
          indeterminate={watered.length > 0 && !allWatered}
          onCheckedChange={(checked) => setWatered(checked ? beds : [])}
        />
        <Label htmlFor={id}>All beds</Label>
      </div>
      {beds.map((bed, index) => (
        <div key={bed} className="ms-5 flex items-center gap-2">
          <Checkbox
            id={`${id}-${index}`}
            checked={watered.includes(bed)}
            onCheckedChange={(checked) =>
              setWatered((previous) =>
                checked ? [...previous, bed] : previous.filter((item) => item !== bed),
              )
            }
          />
          <Label htmlFor={`${id}-${index}`}>{bed}</Label>
        </div>
      ))}
    </fieldset>
  )
}
