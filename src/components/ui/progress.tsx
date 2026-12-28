import { Progress as BaseProgress } from '@base-ui/react/progress'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { cn } from '@/lib/utils'

interface ProgressProps
  extends Omit<React.ComponentPropsWithRef<typeof BaseProgress.Root>, 'value'> {
  value?: number | undefined
  trackClassName?: string
  indicatorClassName?: string
}

/** A bar for a `value` from 0 to 100. Name it with `aria-label` or `aria-labelledby`. */
function Progress({
  className,
  trackClassName,
  indicatorClassName,
  value = 0,
  ...props
}: ProgressProps) {
  const clampedValue = Math.min(100, Math.max(0, value))
  return (
    <BaseProgress.Root
      data-slot="progress"
      value={clampedValue}
      className={mergeClassName(className, 'relative w-full')}
      {...props}
    >
      <BaseProgress.Track
        data-slot="progress-track"
        className={cn(
          'relative h-2 w-full overflow-hidden rounded-sm border border-input bg-track',
          trackClassName,
        )}
      >
        <BaseProgress.Indicator
          data-slot="progress-indicator"
          className={cn(
            'h-full bg-primary transition-[width] duration-300 ease-in-out motion-reduce:transition-none forced-colors:bg-[Highlight] forced-colors:forced-color-adjust-none',
            indicatorClassName,
          )}
          style={{ width: `${clampedValue}%` }}
        />
      </BaseProgress.Track>
    </BaseProgress.Root>
  )
}

export { Progress }
export type { ProgressProps }
