import { useDirection } from '@base-ui/react/direction-provider'
import { Menu as BaseMenu } from '@base-ui/react/menu'
import { cva, type VariantProps } from 'class-variance-authority'
import { ChevronRight, Circle } from 'lucide-react'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { cn } from '@/lib/utils'
import {
  joinedTrigger,
  listFade,
  listLabel,
  listPopup,
  listPositioner,
  listSeparator,
  OptionBox,
  option,
  optionSizes,
  useJoinedList,
} from './list'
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
      className={mergeClassName(className, joinedTrigger)}
      {...props}
    />
  )
}

// DropdownMenuContent (Portal + Positioner + Popup)
/**
 * Goes in `DropdownMenu`: the popup with the items. At a trigger with text the two share one frame,
 * as long as there is room for it. At an icon the popup stands apart.
 */
function DropdownMenuContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<typeof BaseMenu.Popup>) {
  const joinedList = useJoinedList({ icon: true })
  return (
    <BaseMenu.Portal className={portalClasses}>
      <BaseMenu.Positioner align="start" className={listPositioner} {...joinedList}>
        <BaseMenu.Popup
          data-slot="dropdown-menu-content"
          className={mergeClassName(className, listPopup, listFade)}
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
      className={cn(listLabel, inset && 'ps-8', className)}
      {...props}
    />
  )
}

const dropdownMenuItemVariants = cva([option, optionSizes.default], {
  variants: {
    variant: {
      default: '',
      // The bar gives the colour a value that is readable on it.
      destructive: 'text-destructive data-[highlighted]:text-destructive',
    },
    inset: {
      true: 'ps-8',
      false: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    inset: false,
  },
})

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
      className={mergeClassName(className, option, optionSizes.default)}
      {...(checked !== undefined ? { checked } : {})}
      {...props}
    >
      <OptionBox />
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
      className={mergeClassName(className, option, optionSizes.default)}
      {...props}
    >
      <span className="flex size-4 shrink-0 items-center justify-center">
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
      className={mergeClassName(className, listSeparator)}
      {...props}
    />
  )
}

// DropdownMenuShortcut
/** Goes last in an item, to show its keys. It does not listen for them. */
function DropdownMenuShortcut({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  const { children } = props
  const short = typeof children === 'string' && children.length <= 8
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        'ms-auto text-end text-ui-sm text-muted-foreground',
        // Several keys wrap between two of them before the label has to.
        short ? 'shrink-0 whitespace-nowrap' : 'shrink-[9999] wrap-break-word',
        className,
      )}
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
  // Base UI places the submenu and reads the arrow keys by this, not by the direction of the page.
  const direction = useDirection()
  return (
    <BaseMenu.SubmenuTrigger
      data-slot="dropdown-menu-sub-trigger"
      className={mergeClassName(
        className,
        option,
        optionSizes.default,
        'not-data-highlighted:data-[popup-open]:bg-accent not-data-highlighted:data-[popup-open]:text-accent-foreground',
        inset && 'ps-8',
      )}
      {...props}
    >
      {children}
      <ChevronRight className={cn('ms-auto', direction === 'rtl' && 'rotate-180')} />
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
      {/* The frame lies on that of the menu, and the first item on the line of its trigger. */}
      <BaseMenu.Positioner sideOffset={4} alignOffset={-5}>
        <BaseMenu.Popup
          data-slot="dropdown-menu-sub-content"
          className={mergeClassName(className, listPopup, listFade, 'min-w-[8rem]')}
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
