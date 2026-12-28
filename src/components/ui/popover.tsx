import { Popover as BasePopover } from '@base-ui/react/popover'
import { useRender } from '@base-ui/react/use-render'
import * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { cn } from '@/lib/utils'
import { popupArrow, popupFocus, portalClasses } from './overlay'

const PopoverAnchorContext = React.createContext<{
  anchor: HTMLElement | null
  setAnchor: React.Dispatch<React.SetStateAction<HTMLElement | null>>
} | null>(null)

// Popover Root
/** A panel that opens beside its trigger, for more than a tooltip can hold. */
function Popover(props: React.ComponentPropsWithRef<typeof BasePopover.Root>) {
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null)
  const context = React.useMemo(() => ({ anchor, setAnchor }), [anchor])
  return (
    <PopoverAnchorContext.Provider value={context}>
      <BasePopover.Root data-slot="popover" {...props} />
    </PopoverAnchorContext.Provider>
  )
}

// PopoverTrigger
interface PopoverTriggerProps extends React.ComponentPropsWithRef<typeof BasePopover.Trigger> {}

/** Goes in `Popover`: the button that opens it. */
function PopoverTrigger({ className, ...props }: PopoverTriggerProps) {
  return (
    <BasePopover.Trigger
      data-slot="popover-trigger"
      className={mergeClassName(className)}
      {...props}
    />
  )
}

// PopoverAnchor (Base UI has no such part, but its positioner takes an element)
/**
 * Goes in `Popover`, outside `PopoverContent`: a `<div>` at which the popover opens, instead of at
 * its trigger. Use one for each popover. Without it, or once it is gone, the popover is at its
 * trigger.
 */
function PopoverAnchor({ className, ref, ...props }: React.ComponentPropsWithRef<'div'>) {
  const setAnchor = React.useContext(PopoverAnchorContext)?.setAnchor
  const register = React.useCallback(
    (element: HTMLDivElement) => {
      setAnchor?.(element)
      // Another anchor may have taken its place by now.
      return () => setAnchor?.((current) => (current === element ? null : current))
    },
    [setAnchor],
  )
  return useRender({
    defaultTagName: 'div',
    ref: [ref ?? null, register],
    props: { 'data-slot': 'popover-anchor', className: cn(className), ...props },
  })
}

// PopoverContent (Portal + Positioner + Popup + Arrow)
/** Goes in `Popover`: the panel that it opens. */
function PopoverContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<typeof BasePopover.Popup>) {
  const anchor = React.useContext(PopoverAnchorContext)?.anchor
  return (
    <BasePopover.Portal className={portalClasses}>
      <BasePopover.Positioner anchor={anchor} sideOffset={8}>
        <BasePopover.Popup
          data-slot="popover-content"
          className={mergeClassName(
            className,
            'relative z-[60] w-72 rounded-lg border border-popover-border bg-popover p-3 text-ui text-popover-foreground transition-all duration-200 motion-reduce:transition-none',
            popupFocus,
            'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
            'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
          )}
          {...props}
        >
          {children}
          <BasePopover.Arrow
            data-slot="popover-arrow"
            className={cn(popupArrow, 'border-popover-border bg-popover')}
          />
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  )
}

// PopoverHeader
/** Goes in `PopoverContent`, around `PopoverTitle` and `PopoverDescription`. */
function PopoverHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div data-slot="popover-header" className={cn('flex flex-col gap-1', className)} {...props} />
  )
}

// PopoverTitle
/** Goes in `PopoverHeader`, or straight in `PopoverContent`: the name of the popover. */
function PopoverTitle({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BasePopover.Title>) {
  return (
    <BasePopover.Title
      data-slot="popover-title"
      className={mergeClassName(className, 'text-ui font-semibold')}
      {...props}
    />
  )
}

// PopoverDescription
/** Goes in `PopoverHeader`, after the title. A screen reader reads it with the title. */
function PopoverDescription({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BasePopover.Description>) {
  return (
    <BasePopover.Description
      data-slot="popover-description"
      className={mergeClassName(className, 'text-ui text-muted-foreground')}
      {...props}
    />
  )
}

export {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverAnchor,
  PopoverHeader,
  PopoverTitle,
  PopoverDescription,
}
export type { PopoverTriggerProps }
