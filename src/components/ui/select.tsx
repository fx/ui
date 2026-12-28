import { CSPProvider } from '@base-ui/react/csp-provider'
import { Select as BaseSelect } from '@base-ui/react/select'
import { cva, type VariantProps } from 'class-variance-authority'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { fieldFocus } from '@/lib/focus'
import { cn } from '@/lib/utils'
import {
  joinedTrigger,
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

/** Whether the list takes several values, for its options. */
const MultipleContext = React.createContext(false)

const selectTriggerVariants = cva(
  [
    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-field px-2 text-start text-field-foreground transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0 [&>span]:line-clamp-1',
    fieldFocus,
    joinedTrigger,
    'data-joined:aria-invalid:border-field-destructive',
  ],
  {
    variants: {
      size: {
        default: 'py-(--control-pad-md) text-ui',
        sm: 'py-(--control-pad-sm) text-ui-sm',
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
  return (
    <MultipleContext.Provider value={Boolean(props.multiple)}>
      <BaseSelect.Root data-slot="select" {...props} />
    </MultipleContext.Provider>
  )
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
      <BaseSelect.Icon data-slot="select-icon" className="shrink-0">
        <ChevronDown className="my-[0.0625rem] size-4 text-field-muted" />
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
        // Without a value and a placeholder there is still one line.
        'min-h-[1lh] min-w-0 text-field-foreground data-[placeholder]:text-field-muted',
      )}
      {...props}
    />
  )
}

// SelectContent (Portal + Positioner + Popup)
interface SelectContentProps extends React.ComponentPropsWithRef<typeof BaseSelect.Popup> {
  /**
   * `popper` opens the list beside the trigger, `item-aligned` over it where that fits. A list
   * beside its trigger shares one frame with it, unless `side` or `align` place it.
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
   * @default 'start'
   */
  align?: 'start' | 'center' | 'end'
}

/** Goes in `Select`: the popup with the options. */
function SelectContent({
  className,
  children,
  position = 'popper',
  side,
  align,
  ...props
}: SelectContentProps) {
  const joinedList = useJoinedList({
    joined: position === 'popper' && side === undefined && align === undefined,
  })
  return (
    <BaseSelect.Portal className={portalClasses}>
      <BaseSelect.Positioner
        side={side}
        align={align ?? 'start'}
        alignItemWithTrigger={position === 'item-aligned'}
        className={listPositioner}
        {...joinedList}
      >
        {/* The popup's own inline style sheet breaks a strict CSP; globals.css has its rule. */}
        <CSPProvider disableStyleElements>
          <BaseSelect.Popup
            data-slot="select-content"
            className={mergeClassName(
              className,
              listPopup,
              'max-h-[min(var(--available-height),24rem)]',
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

/**
 * Goes in `SelectContent` or `SelectGroup`: an option, with a check mark when it is chosen. With
 * `multiple` each option has a box for the mark.
 */
function SelectItem({ className, children, ...props }: SelectItemProps) {
  const multiple = React.useContext(MultipleContext)
  return (
    <BaseSelect.Item
      data-slot="select-item"
      className={mergeClassName(className, option, optionSizes.default)}
      {...props}
    >
      {multiple && <OptionBox />}
      <BaseSelect.ItemText className="min-w-0 flex-1 wrap-anywhere">{children}</BaseSelect.ItemText>
      {!multiple && (
        <span className="size-4 shrink-0">
          <BaseSelect.ItemIndicator>
            <Check />
          </BaseSelect.ItemIndicator>
        </span>
      )}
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
      className={mergeClassName(className, listLabel)}
      {...props}
    />
  )
}

// SelectSeparator
/** Goes in `SelectContent`: a line between options or groups. */
function SelectSeparator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="select-separator" className={cn(listSeparator, className)} {...props} />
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
