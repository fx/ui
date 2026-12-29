import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@fx/ui'
import { useState } from 'react'

const monthNames = ['May', 'June', 'July']

export default function CalendarNavigation() {
  const [month, setMonth] = useState(1)

  return (
    <TooltipProvider delay={200}>
      <div className="flex items-center gap-3">
        <Tooltip>
          <TooltipTrigger
            render={<Button variant="outline" aria-label="Previous month" />}
            disabled={month === 0}
            onClick={() => setMonth((value) => value - 1)}
          >
            <span aria-hidden="true">‹</span>
          </TooltipTrigger>
          <TooltipContent>Show the previous month</TooltipContent>
        </Tooltip>
        <output className="min-w-16 text-center text-sm">{monthNames[month]}</output>
        <Tooltip>
          <TooltipTrigger
            render={<Button variant="outline" aria-label="Next month" />}
            disabled={month === monthNames.length - 1}
            onClick={() => setMonth((value) => value + 1)}
          >
            <span aria-hidden="true">›</span>
          </TooltipTrigger>
          <TooltipContent>Show the next month</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  )
}
