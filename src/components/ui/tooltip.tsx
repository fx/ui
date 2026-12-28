import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip'
import * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { cn } from '@/lib/utils'
import { popupArrow, portalClasses } from './overlay'

/** The delay of the nearest provider, for the tooltips that set none. */
const ProviderDelayContext = React.createContext<number | undefined>(undefined)

/** The delay of a tooltip, for its trigger. Apart, so that a tooltip inside it does not get it. */
const TooltipDelayContext = React.createContext<number | undefined>(undefined)

// TooltipProvider
interface TooltipProviderProps extends React.ComponentPropsWithRef<typeof BaseTooltip.Provider> {}

/**
 * Goes around several `Tooltip`s, so that right after one the next opens at once. `delay` is the
 * usual wait in milliseconds of those that set no `delayDuration`. Without it, that of a provider
 * further out applies, or 0.
 */
function TooltipProvider({ delay, ...props }: TooltipProviderProps) {
  const outerDelay = React.useContext(ProviderDelayContext)
  const ownDelay = delay ?? outerDelay
  return (
    <ProviderDelayContext.Provider value={ownDelay}>
      <BaseTooltip.Provider data-slot="tooltip-provider" delay={ownDelay} {...props} />
    </ProviderDelayContext.Provider>
  )
}

// Tooltip Root
interface TooltipProps extends Omit<React.ComponentPropsWithRef<typeof BaseTooltip.Root>, 'delay'> {
  /** Default: the `delay` of the `TooltipProvider`, or 0. */
  delayDuration?: number
}

/**
 * A short hint for the element that has the pointer or the focus. `delayDuration` is the usual wait
 * in milliseconds before the pointer opens it.
 */
function Tooltip({ delayDuration, ...props }: TooltipProps) {
  const providerDelay = React.useContext(ProviderDelayContext)
  return (
    <TooltipDelayContext.Provider value={delayDuration ?? providerDelay ?? 0}>
      <BaseTooltip.Root data-slot="tooltip" {...props} />
    </TooltipDelayContext.Provider>
  )
}

// TooltipTrigger
interface TooltipTriggerProps extends React.ComponentPropsWithRef<typeof BaseTooltip.Trigger> {}

/** Goes in `Tooltip`: the element that the hint is about, a button unless `render` replaces it. */
function TooltipTrigger({ className, delay, ...props }: TooltipTriggerProps) {
  const tooltipDelay = React.useContext(TooltipDelayContext)
  const ownDelay = delay ?? tooltipDelay
  return (
    <BaseTooltip.Trigger
      data-slot="tooltip-trigger"
      {...(ownDelay !== undefined ? { delay: ownDelay } : {})}
      className={mergeClassName(className)}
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
      <BaseTooltip.Positioner sideOffset={6}>
        <BaseTooltip.Popup
          data-slot="tooltip-content"
          className={mergeClassName(
            className,
            'relative z-[60] max-w-80 rounded-md border border-primary bg-primary px-[calc(0.5rem-1px)] py-[calc(0.25rem-1px)] text-ui-sm wrap-anywhere text-primary-foreground text-balance transition-all duration-200 motion-reduce:transition-none',
            'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
            'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
          )}
          {...props}
        >
          {children}
          <BaseTooltip.Arrow
            data-slot="tooltip-arrow"
            className={cn(popupArrow, 'border-primary bg-primary')}
          />
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  )
}

export { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent }
export type { TooltipProviderProps, TooltipProps, TooltipTriggerProps }
