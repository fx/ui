import { CSPProvider } from '@base-ui/react/csp-provider'
import { Select as BaseSelect } from '@base-ui/react/select'
import { cva, type VariantProps } from 'class-variance-authority'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { cn } from '@/lib/utils'
import { portalClasses } from './overlay'

const selectTriggerVariants = cva(
  'flex w-full items-center justify-between rounded-md border border-input bg-background px-3 text-foreground shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-3 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0 [&>span]:line-clamp-1 cursor-pointer aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
  {
    variants: {
      size: {
        default: 'h-9 py-2 text-sm',
        sm: 'h-9 py-1 text-xs',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
)

// Select Root
/**
 * Chooses one value from a list, or several with `multiple`. `items` can give the values labels for
 * `SelectValue` to show.
 */
function Select({ ...props }: React.ComponentPropsWithRef<typeof BaseSelect.Root>) {
  return <BaseSelect.Root data-slot="select" {...props} />
}

// SelectTrigger
interface SelectTriggerProps
  extends React.ComponentPropsWithRef<typeof BaseSelect.Trigger>,
    VariantProps<typeof selectTriggerVariants> {}

/** Goes in `Select`, around `SelectValue`: the button that opens the list. */
function SelectTrigger({ className, size, children, ...props }: SelectTriggerProps) {
  return (
    <BaseSelect.Trigger
      data-slot="select-trigger"
      className={mergeClassName(className, selectTriggerVariants({ size }))}
      {...props}
    >
      {children}
      <BaseSelect.Icon data-slot="select-icon" className="ml-2 shrink-0">
        <ChevronDown className="size-4 opacity-50" />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  )
}

// SelectValue
/**
 * Goes in `SelectTrigger`, to show the choice. Children, or a function that takes the value,
 * replace what it shows.
 */
function SelectValue({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseSelect.Value>) {
  return (
    <BaseSelect.Value
      data-slot="select-value"
      className={mergeClassName(
        className,
        'text-foreground data-[placeholder]:text-muted-foreground',
      )}
      {...props}
    />
  )
}

// SelectContent (Portal + Positioner + Popup)
interface SelectContentProps extends React.ComponentPropsWithRef<typeof BaseSelect.Popup> {
  /**
   * `popper` opens the list beside the trigger, `item-aligned` over it where that fits.
   * @default 'popper'
   */
  position?: 'item-aligned' | 'popper'
  /**
   * The side of the trigger to open on, if there is room.
   * @default 'bottom'
   */
  side?: 'top' | 'bottom'
  /**
   * How to align the popup relative to the trigger.
   * @default 'center'
   */
  align?: 'start' | 'center' | 'end'
}

/** Goes in `Select`: the popup with the options. */
function SelectContent({
  className,
  children,
  position = 'popper',
  side = 'bottom',
  align = 'center',
  ...props
}: SelectContentProps) {
  return (
    <BaseSelect.Portal className={portalClasses}>
      <BaseSelect.Positioner
        side={side}
        align={align}
        alignItemWithTrigger={position === 'item-aligned'}
      >
        {/* The popup's own inline style sheet breaks a strict CSP; globals.css has its rule. */}
        <CSPProvider disableStyleElements>
          <BaseSelect.Popup
            data-slot="select-content"
            className={mergeClassName(
              className,
              'relative z-[60] max-h-[min(var(--available-height),24rem)] w-[var(--anchor-width)] overflow-y-auto overflow-x-hidden border bg-popover p-1 text-popover-foreground shadow-md',
            )}
            {...props}
          >
            {children}
          </BaseSelect.Popup>
        </CSPProvider>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  )
}

// SelectItem
interface SelectItemProps extends React.ComponentPropsWithRef<typeof BaseSelect.Item> {}

/** Goes in `SelectContent` or `SelectGroup`: an option, with a check mark when it is chosen. */
function SelectItem({ className, children, ...props }: SelectItemProps) {
  return (
    <BaseSelect.Item
      data-slot="select-item"
      className={mergeClassName(
        className,
        'relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground forced-colors:data-[highlighted]:outline-solid forced-colors:data-[highlighted]:outline-3 forced-colors:data-[highlighted]:-outline-offset-3 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      )}
      {...props}
    >
      <BaseSelect.ItemText>{children}</BaseSelect.ItemText>
      <BaseSelect.ItemIndicator className="absolute right-2 flex items-center justify-center">
        <Check className="size-4" />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  )
}

// SelectGroup
/** Goes in `SelectContent`, around the options that belong together and their `SelectLabel`. */
function SelectGroup({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseSelect.Group>) {
  return (
    <BaseSelect.Group
      data-slot="select-group"
      className={mergeClassName(className, 'py-1')}
      {...props}
    />
  )
}

// SelectLabel
/** The title of a `SelectGroup`. It fails outside one. */
function SelectLabel({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseSelect.GroupLabel>) {
  return (
    <BaseSelect.GroupLabel
      data-slot="select-label"
      className={mergeClassName(className, 'px-2 py-1.5 text-xs font-medium text-muted-foreground')}
      {...props}
    />
  )
}

// SelectSeparator
/** Goes in `SelectContent`: a line between options or groups. */
function SelectSeparator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="select-separator"
      className={cn('-mx-1 my-1 h-px bg-border', className)}
      {...props}
    />
  )
}

// SelectScrollUpButton
/** Goes first in `SelectContent`: an arrow that scrolls a long list up while the mouse is on it. */
function SelectScrollUpButton({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<typeof BaseSelect.ScrollUpArrow>) {
  return (
    <BaseSelect.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={mergeClassName(className, 'flex items-center justify-center py-1')}
      {...props}
    >
      {children ?? <ChevronUp className="size-4" />}
    </BaseSelect.ScrollUpArrow>
  )
}

// SelectScrollDownButton
/**
 * Goes last in `SelectContent`: an arrow that scrolls a long list down while the mouse is on it.
 */
function SelectScrollDownButton({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<typeof BaseSelect.ScrollDownArrow>) {
  return (
    <BaseSelect.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={mergeClassName(className, 'flex items-center justify-center py-1')}
      {...props}
    >
      {children ?? <ChevronDown className="size-4" />}
    </BaseSelect.ScrollDownArrow>
  )
}

export {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectGroup,
  SelectLabel,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
}
export type { SelectTriggerProps, SelectContentProps, SelectItemProps }
