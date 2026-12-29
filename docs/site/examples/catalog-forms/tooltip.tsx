import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@fx/ui'
import { useState } from 'react'

const monthNames = ['May', 'June', 'July']

export default function CalendarNavigation() {
  const [month, setMonth] = useState(1)
  const lastMonth = monthNames.length - 1
  const atStart = month === 0
  const atEnd = month === lastMonth

  return (
    <TooltipProvider delay={200}>
      <div className="flex items-center gap-3">
        <Tooltip>
          <TooltipTrigger
            render={<Button variant="outline" aria-label="Previous month" disabled={atStart} />}
            disabled={atStart}
            onClick={() => setMonth((value) => Math.max(0, value - 1))}
          >
            <span aria-hidden="true">‹</span>
          </TooltipTrigger>
          <TooltipContent>Show the previous month</TooltipContent>
        </Tooltip>
        <output className="min-w-16 text-center text-sm">{monthNames[month]}</output>
        <Tooltip>
          <TooltipTrigger
            render={<Button variant="outline" aria-label="Next month" disabled={atEnd} />}
            disabled={atEnd}
            onClick={() => setMonth((value) => Math.min(lastMonth, value + 1))}
          >
            <span aria-hidden="true">›</span>
          </TooltipTrigger>
          <TooltipContent>Show the next month</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  )
}
