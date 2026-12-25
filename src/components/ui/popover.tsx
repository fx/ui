import { Popover as BasePopover } from '@base-ui/react/popover'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { cn } from '@/lib/utils'
import { portalClasses } from './overlay'

// Popover Root
/** A panel that opens beside its trigger, for more than a tooltip can hold. */
function Popover(props: React.ComponentPropsWithRef<typeof BasePopover.Root>) {
  return <BasePopover.Root data-slot="popover" {...props} />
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

// PopoverAnchor (plain div - Base UI Popover does not expose an Anchor primitive)
/** A plain `<div>`. It does not move the popover, which stays at its trigger. */
function PopoverAnchor({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="popover-anchor" className={cn(className)} {...props} />
}

// PopoverContent (Portal + Positioner + Popup + Arrow)
/** Goes in `Popover`: the panel that it opens. */
function PopoverContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<typeof BasePopover.Popup>) {
  return (
    <BasePopover.Portal className={portalClasses}>
      <BasePopover.Positioner>
        <BasePopover.Popup
          data-slot="popover-content"
          className={mergeClassName(
            className,
            'z-[60] w-72 border bg-popover p-4 text-popover-foreground shadow-md outline-none transition-all duration-200 motion-reduce:transition-none',
            'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
            'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
          )}
          {...props}
        >
          {children}
          <BasePopover.Arrow
            data-slot="popover-arrow"
            className="[&>path]:fill-popover [&>path]:stroke-border"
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
    <div data-slot="popover-header" className={cn('flex flex-col gap-1.5', className)} {...props} />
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
      className={mergeClassName(className, 'text-sm font-semibold leading-none')}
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
      className={mergeClassName(className, 'text-sm text-muted-foreground')}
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
