import { Button, DateRangeFields, type DateRangeValue } from '@fx/ui'
import { useState } from 'react'

const example: DateRangeValue = { from: '2027-05-08', to: '2027-05-11' }

export default function CabinDates() {
  const [dates, setDates] = useState<DateRangeValue>(example)
  const outOfOrder = dates.from !== '' && dates.to !== '' && dates.from > dates.to

  return (
    <div className="grid max-w-lg gap-3">
      <DateRangeFields
        legend="Cabin stay"
        fromLabel="Check-in"
        toLabel="Check-out"
        value={dates}
        onChange={setDates}
        error={outOfOrder ? 'Check-out must be on or after check-in.' : undefined}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setDates({ from: '', to: '' })}>
          Clear dates
        </Button>
        <Button variant="ghost" onClick={() => setDates(example)}>
          Restore example dates
        </Button>
      </div>
    </div>
  )
}
