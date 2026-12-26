import { Menu as BaseMenu } from '@base-ui/react/menu'
import { cva, type VariantProps } from 'class-variance-authority'
import { Check, ChevronRight, Circle } from 'lucide-react'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { cn } from '@/lib/utils'
import { portalClasses } from './overlay'

// DropdownMenu Root
/** A menu of actions and choices that opens from a button. */
function DropdownMenu(props: React.ComponentPropsWithRef<typeof BaseMenu.Root>) {
  return <BaseMenu.Root data-slot="dropdown-menu" {...props} />
}

// DropdownMenuTrigger
interface DropdownMenuTriggerProps extends React.ComponentPropsWithRef<typeof BaseMenu.Trigger> {}

/** Goes in `DropdownMenu`: the button that opens it. */
function DropdownMenuTrigger({ className, ...props }: DropdownMenuTriggerProps) {
  return (
    <BaseMenu.Trigger
      data-slot="dropdown-menu-trigger"
      className={mergeClassName(className)}
      {...props}
    />
  )
}

// DropdownMenuContent (Portal + Positioner + Popup)
/** Goes in `DropdownMenu`: the popup with the items. */
function DropdownMenuContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<typeof BaseMenu.Popup>) {
  return (
    <BaseMenu.Portal className={portalClasses}>
      <BaseMenu.Positioner>
        <BaseMenu.Popup
          data-slot="dropdown-menu-content"
          className={mergeClassName(
            className,
            'z-[60] min-w-[8rem] overflow-hidden border bg-popover p-1 text-popover-foreground transition-all duration-200 motion-reduce:transition-none',
            'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
            'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
          )}
          {...props}
        >
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  )
}

// DropdownMenuGroup
/** Goes in `DropdownMenuContent`, around items that belong together. */
function DropdownMenuGroup({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseMenu.Group>) {
  return (
    <BaseMenu.Group
      data-slot="dropdown-menu-group"
      className={mergeClassName(className)}
      {...props}
    />
  )
}

// DropdownMenuLabel
/** A title above items. It is plain text, which a screen reader does not connect with them. */
function DropdownMenuLabel({
  className,
  inset,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  inset?: boolean
}) {
  return (
    <div
      data-slot="dropdown-menu-label"
      className={cn('px-2 py-1.5 text-sm font-semibold', inset && 'pl-8', className)}
      {...props}
    />
  )
}

const dropdownMenuItemVariants = cva(
  'relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none transition-colors data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground forced-colors:data-[highlighted]:outline-solid forced-colors:data-[highlighted]:outline-3 forced-colors:data-[highlighted]:-outline-offset-3 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: '',
        destructive:
          'text-destructive data-[highlighted]:bg-destructive/10 data-[highlighted]:text-destructive',
      },
      inset: {
        true: 'pl-8',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      inset: false,
    },
  },
)

// DropdownMenuItem
interface DropdownMenuItemProps
  extends React.ComponentPropsWithRef<typeof BaseMenu.Item>,
    VariantProps<typeof dropdownMenuItemVariants> {}

/** Goes in `DropdownMenuContent`: an action, for its `onClick`. By default the menu closes after it. */
function DropdownMenuItem({ className, variant, inset, ...props }: DropdownMenuItemProps) {
  return (
    <BaseMenu.Item
      data-slot="dropdown-menu-item"
      className={mergeClassName(className, dropdownMenuItemVariants({ variant, inset }))}
      {...props}
    />
  )
}

// DropdownMenuCheckboxItem
/** Goes in `DropdownMenuContent`: turns an option on or off. By default the menu stays open. */
function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  ...props
}: React.ComponentPropsWithRef<typeof BaseMenu.CheckboxItem>) {
  return (
    <BaseMenu.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      className={mergeClassName(
        className,
        'relative flex cursor-default items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 text-sm outline-none select-none transition-colors data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground forced-colors:data-[highlighted]:outline-solid forced-colors:data-[highlighted]:outline-3 forced-colors:data-[highlighted]:-outline-offset-3 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      )}
      {...(checked !== undefined ? { checked } : {})}
      {...props}
    >
      <span className="absolute left-2 flex size-3.5 items-center justify-center">
        <BaseMenu.CheckboxItemIndicator>
          <Check className="size-4" />
        </BaseMenu.CheckboxItemIndicator>
      </span>
      {children}
    </BaseMenu.CheckboxItem>
  )
}

// DropdownMenuRadioGroup
/** Goes in `DropdownMenuContent`, around `DropdownMenuRadioItem`s, and holds the chosen `value`. */
function DropdownMenuRadioGroup({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseMenu.RadioGroup>) {
  return (
    <BaseMenu.RadioGroup
      data-slot="dropdown-menu-radio-group"
      className={mergeClassName(className)}
      {...props}
    />
  )
}

// DropdownMenuRadioItem
/** Goes in `DropdownMenuRadioGroup`: one of its choices. By default the menu stays open. */
function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<typeof BaseMenu.RadioItem>) {
  return (
    <BaseMenu.RadioItem
      data-slot="dropdown-menu-radio-item"
      className={mergeClassName(
        className,
        'relative flex cursor-default items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 text-sm outline-none select-none transition-colors data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground forced-colors:data-[highlighted]:outline-solid forced-colors:data-[highlighted]:outline-3 forced-colors:data-[highlighted]:-outline-offset-3 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      )}
      {...props}
    >
      <span className="absolute left-2 flex size-3.5 items-center justify-center">
        <BaseMenu.RadioItemIndicator>
          <Circle className="size-2 fill-current" />
        </BaseMenu.RadioItemIndicator>
      </span>
      {children}
    </BaseMenu.RadioItem>
  )
}

// DropdownMenuSeparator
/** Goes in `DropdownMenuContent`: a line between items. */
function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseMenu.Separator>) {
  return (
    <BaseMenu.Separator
      data-slot="dropdown-menu-separator"
      className={mergeClassName(className, '-mx-1 my-1 h-px bg-border')}
      {...props}
    />
  )
}

// DropdownMenuShortcut
/** Goes last in an item, to show its keys. It does not listen for them. */
function DropdownMenuShortcut({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn('ml-auto text-xs tracking-widest text-muted-foreground', className)}
      {...props}
    />
  )
}

// DropdownMenuSub
/**
 * Goes in `DropdownMenuContent`: a submenu, around `DropdownMenuSubTrigger` and
 * `DropdownMenuSubContent`.
 */
function DropdownMenuSub(props: React.ComponentPropsWithRef<typeof BaseMenu.SubmenuRoot>) {
  return <BaseMenu.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />
}

// DropdownMenuSubTrigger
interface DropdownMenuSubTriggerProps
  extends React.ComponentPropsWithRef<typeof BaseMenu.SubmenuTrigger> {
  inset?: boolean
}

/** Goes in `DropdownMenuSub`: the item that opens the submenu, with an arrow at its end. */
function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: DropdownMenuSubTriggerProps) {
  return (
    <BaseMenu.SubmenuTrigger
      data-slot="dropdown-menu-sub-trigger"
      className={mergeClassName(
        className,
        'flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground forced-colors:data-[highlighted]:outline-solid forced-colors:data-[highlighted]:outline-3 forced-colors:data-[highlighted]:-outline-offset-3 data-[popup-open]:bg-accent data-[popup-open]:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
        inset && 'pl-8',
      )}
      {...props}
    >
      {children}
      <ChevronRight className="ml-auto" />
    </BaseMenu.SubmenuTrigger>
  )
}

// DropdownMenuSubContent
/**
 * Goes in `DropdownMenuSub`: the popup of the submenu, with items like those of
 * `DropdownMenuContent`.
 */
function DropdownMenuSubContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<typeof BaseMenu.Popup>) {
  return (
    <BaseMenu.Portal className={portalClasses}>
      <BaseMenu.Positioner>
        <BaseMenu.Popup
          data-slot="dropdown-menu-sub-content"
          className={mergeClassName(
            className,
            'z-[60] min-w-[8rem] overflow-hidden border bg-popover p-1 text-popover-foreground shadow-lg transition-all duration-200 motion-reduce:transition-none',
            'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
            'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
          )}
          {...props}
        >
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  )
}

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
export type { DropdownMenuItemProps, DropdownMenuTriggerProps, DropdownMenuSubTriggerProps }
