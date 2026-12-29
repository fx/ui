import { Checkbox, Input, Label } from '@fx/ui'
import { useId, useState } from 'react'

export default function DeliveryInstructions() {
  const id = useId()
  const [leaveOutside, setLeaveOutside] = useState(false)

  return (
    <fieldset className="grid max-w-sm gap-3">
      <legend className="mb-2 font-medium">Delivery preferences</legend>
      <div className="flex items-center gap-2">
        <Checkbox id={`${id}-outside`} checked={leaveOutside} onCheckedChange={setLeaveOutside} />
        <Label htmlFor={`${id}-outside`}>Leave the parcel outside</Label>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-location`}>Safe place</Label>
        <Input
          id={`${id}-location`}
          placeholder="For example, behind the planter"
          disabled={!leaveOutside}
        />
      </div>
    </fieldset>
  )
}
