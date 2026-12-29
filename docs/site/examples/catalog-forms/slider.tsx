import { Slider } from '@fx/ui'
import { useState } from 'react'

export default function NightlyBudget() {
  const [range, setRange] = useState<readonly number[]>([70, 180])

  return (
    <div className="grid max-w-sm gap-2">
      <p className="font-medium">Nightly budget</p>
      <p className="text-sm text-muted-foreground">
        ${range[0]} to ${range[1]} per night
      </p>
      <Slider
        value={range}
        min={30}
        max={300}
        step={10}
        onValueChange={setRange}
        getAriaLabel={(index) => (index === 0 ? 'Minimum nightly rate' : 'Maximum nightly rate')}
        getAriaValueText={(value) => `${value} dollars per night`}
      />
    </div>
  )
}
