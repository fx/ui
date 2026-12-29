import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@fx/ui'
import { useId } from 'react'

const times = [
  { label: '09:00–11:00', value: 'morning' },
  { label: '13:00–15:00', value: 'afternoon' },
  { label: '17:00–19:00 (full)', value: 'evening', full: true },
]

export default function DeliveryWindow() {
  const id = useId()

  return (
    <div className="grid max-w-xs gap-2">
      <Label id={`${id}-label`} htmlFor={id}>
        Delivery window
      </Label>
      <Select items={times}>
        <SelectTrigger id={id} aria-labelledby={`${id}-label`} className="w-full">
          <SelectValue placeholder="Choose a time" />
        </SelectTrigger>
        <SelectContent>
          {times.map((item) => (
            <SelectItem key={item.value} value={item.value} disabled={item.full ?? false}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-sm text-muted-foreground">All windows are in local time.</p>
    </div>
  )
}
