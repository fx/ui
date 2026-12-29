import { Button, LoadError } from '@fx/ui'
import { useState } from 'react'

export default function WateringForecast() {
  const [available, setAvailable] = useState(false)
  return (
    <div className="grid w-full justify-items-start gap-3">
      <strong>Watering forecast</strong>
      {available ? (
        <>
          <output>The next dry period begins on Wednesday.</output>
          <Button variant="outline" onClick={() => setAvailable(false)}>
            Replay unavailable forecast
          </Button>
        </>
      ) : (
        <LoadError
          error="The forecast is temporarily unavailable."
          onRetry={() => setAvailable(true)}
        />
      )}
    </div>
  )
}
