import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip'
import * as React from 'react'
import { cn } from '@/lib/utils'
import { portalClasses } from './overlay'

// TooltipProvider
interface TooltipProviderProps extends React.ComponentPropsWithRef<typeof BaseTooltip.Provider> {}

/**
 * Goes around several `Tooltip`s. While one is open, or closed less than `timeout` milliseconds
 * ago, the next one opens at once. Its `delay` has no effect, because `Tooltip` sets one.
 */
function TooltipProvider({ ...props }: TooltipProviderProps) {
  return <BaseTooltip.Provider data-slot="tooltip-provider" {...props} />
}

const TooltipDelayContext = React.createContext<number | undefined>(undefined)

// Tooltip Root
interface TooltipProps extends Omit<React.ComponentPropsWithRef<typeof BaseTooltip.Root>, 'delay'> {
  delayDuration?: number
}

/**
 * A short hint for the element that has the pointer or the focus. The pointer has to rest on it for
 * `delayDuration` milliseconds, or the `delay` of its `TooltipTrigger`.
 */
function Tooltip({ delayDuration = 0, ...props }: TooltipProps) {
  return (
    <TooltipDelayContext.Provider value={delayDuration}>
      <BaseTooltip.Root data-slot="tooltip" {...props} />
    </TooltipDelayContext.Provider>
  )
}

// TooltipTrigger
interface TooltipTriggerProps extends React.ComponentPropsWithRef<typeof BaseTooltip.Trigger> {}

/** Goes in `Tooltip`: the element that the hint is about, a button unless `render` replaces it. */
function TooltipTrigger({ className, ...props }: TooltipTriggerProps) {
  const delay = React.useContext(TooltipDelayContext)
  return (
    <BaseTooltip.Trigger
      data-slot="tooltip-trigger"
      {...(delay !== undefined ? { delay } : {})}
      className={cn(className)}
      {...props}
    />
  )
}

// TooltipContent
/** Goes in `Tooltip`: the hint itself, in a few words. */
function TooltipContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<typeof BaseTooltip.Popup>) {
  return (
    <BaseTooltip.Portal className={portalClasses}>
      <BaseTooltip.Positioner>
        <BaseTooltip.Popup
          data-slot="tooltip-content"
          className={cn(
            'z-[60] overflow-hidden bg-primary px-3 py-1.5 text-xs text-primary-foreground text-balance transition-all duration-200 motion-reduce:transition-none',
            'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
            'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
            className,
          )}
          {...props}
        >
          {children}
          <BaseTooltip.Arrow data-slot="tooltip-arrow" className="[&>path]:fill-primary" />
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  )
}

export { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent }
export type { TooltipProviderProps, TooltipProps, TooltipTriggerProps }
