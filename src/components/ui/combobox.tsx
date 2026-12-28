import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { cva } from 'class-variance-authority'
import { Check, ChevronDown, ChevronsUpDown, Search, X } from 'lucide-react'
import * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { insetFocus } from '@/lib/focus'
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

type ComboboxVariant = 'default' | 'dropdown'
type ComboboxSize = 'default' | 'xs'

const ComboboxContext = React.createContext<{
  size: ComboboxSize
  variant: ComboboxVariant
  multiple: boolean
  /** The box of `ComboboxInput`, for the place of the popup. */
  box: HTMLElement | null
  setBox: (box: HTMLElement | null) => void
}>({ size: 'default', variant: 'default', multiple: false, box: null, setBox: () => {} })

/** Base UI only disables the chips with the whole combobox, not with its input. */
const InputDisabledContext = React.createContext(false)

const useSize = () => React.useContext(ComboboxContext).size

const iconVariants = cva('shrink-0', { variants: { size: { default: 'size-4', xs: 'size-3' } } })

const boxVariants = cva(
  [
    'relative items-center rounded-md border border-input bg-field text-field-foreground transition-colors',
    // As `fieldFocus`, for a box around the field. With an option highlighted in the list next to it,
    // the common frame is enough.
    'outline-ring focus-within:border-ring focus-within:outline-1 data-joined:has-[[aria-activedescendant]]:focus-within:outline-none forced-colors:focus-within:outline-3',
    joinedTrigger,
    'has-[[data-slot=combobox-input][aria-invalid=true]]:border-field-destructive has-[[data-slot=combobox-input][aria-invalid=true]]:focus-within:outline-2 has-[[data-slot=combobox-input][aria-invalid=true]]:data-joined:has-[[aria-activedescendant]]:focus-within:outline-none',
    // Without pointer events, a press on the box cannot open the list of a disabled input.
    'has-[[data-slot=combobox-input]:disabled]:pointer-events-none has-[[data-slot=combobox-input]:disabled]:opacity-50',
  ],
  {
    variants: {
      variant: { default: 'flex flex-wrap', dropdown: 'inline-flex' },
      size: { default: '', xs: '' },
    },
    // With the border, the padding around the line of the input makes the height of the control.
    compoundVariants: [
      { variant: 'default', size: 'default', class: 'gap-1 p-[calc(0.25rem-1px)]' },
      { variant: 'default', size: 'xs', class: 'gap-0.5 p-[calc(0.125rem-1px)]' },
    ],
  },
)

const inputVariants = cva(
  'flex min-w-[4rem] flex-1 bg-transparent outline-none placeholder:text-field-muted',
  {
    variants: {
      size: {
        default: 'h-[calc(var(--control-md)-0.5rem)] ps-1 pe-6 text-entry pointer-coarse:pe-10',
        xs: 'h-[calc(var(--control-xs)-0.25rem)] ps-1 pe-5 text-entry pointer-coarse:pe-10 pointer-fine:text-ui-sm',
      },
    },
  },
)

const arrowVariants = cva(
  'absolute inset-y-0 end-0 flex cursor-pointer items-center justify-end text-field-muted pointer-coarse:w-10',
  { variants: { size: { default: 'pe-2', xs: 'pe-1.5' } } },
)

const dropdownVariants = cva(
  'flex min-w-0 flex-1 cursor-pointer select-none items-center gap-2 bg-transparent text-start outline-none',
  {
    variants: {
      size: {
        default: 'px-2 py-(--control-pad-md) text-ui',
        xs: 'px-1.5 py-(--control-pad-xs) text-ui-sm',
      },
    },
  },
)

/**
 * Stays in view while the options scroll, over the padding of the popup. Its lower edge shows the
 * focus.
 */
const searchVariants = cva(
  'sticky -top-1 z-10 -mx-1 -mt-1 mb-1 flex items-center gap-2 border-b border-border bg-popover px-3 focus-within:border-ring forced-colors:outline-ring forced-colors:-outline-offset-3 forced-colors:focus-within:outline-3',
)

const searchInputVariants = cva(
  // Not as wide as browsers make a field, which could be wider than the trigger.
  'w-32 min-w-0 grow bg-transparent outline-none placeholder:text-muted-foreground',
  {
    variants: {
      size: {
        default: 'h-(--control-md) text-entry',
        xs: 'h-(--control-xs) text-entry pointer-fine:text-ui-sm',
      },
    },
  },
)

const emptyVariants = cva('empty:hidden px-2 text-center text-muted-foreground', {
  variants: { size: { default: 'py-4 text-ui', xs: 'py-3 text-ui-sm' } },
})

const chipVariants = cva(
  'inline-flex items-center gap-1 rounded-sm border border-frame bg-secondary text-ui-sm text-secondary-foreground pointer-coarse:h-[calc(2.5rem+2px)] pointer-coarse:pe-0',
  { variants: { size: { default: 'h-5 px-1.5', xs: 'h-4.5 px-1' } } },
)

interface ComboboxProps<Value, Multiple extends boolean | undefined = false>
  extends React.ComponentPropsWithRef<typeof BaseCombobox.Root<Value, Multiple>> {
  size?: ComboboxSize
  variant?: ComboboxVariant
}

/** Extract a display label from a value — handles both objects with `label` and primitives. */
function extractLabel(v: unknown): string {
  return typeof v === 'object' && v !== null && 'label' in v
    ? String((v as { label: unknown }).label)
    : String(v)
}

function defaultIsItemEqualToValue<Value>(a: Value, b: Value): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Chooses one value, or several with `multiple`, from a list that typing can filter. By default,
 * objects are equal when their JSON is. Comparing those that JSON cannot hold, such as with a cycle
 * or a bigint, then throws: set `isItemEqualToValue` for them.
 */
function Combobox<Value, Multiple extends boolean | undefined = false>({
  size = 'default',
  variant = 'default',
  isItemEqualToValue = defaultIsItemEqualToValue,
  ...props
}: ComboboxProps<Value, Multiple>) {
  const multiple = Boolean(props.multiple)
  const [box, setBox] = React.useState<HTMLElement | null>(null)
  const context = React.useMemo(
    () => ({ size, variant, multiple, box, setBox }),
    [size, variant, multiple, box],
  )
  return (
    <ComboboxContext.Provider value={context}>
      <BaseCombobox.Root data-slot="combobox" isItemEqualToValue={isItemEqualToValue} {...props} />
    </ComboboxContext.Provider>
  )
}

interface ComboboxInputProps
  extends Omit<
    React.ComponentPropsWithRef<typeof BaseCombobox.Input>,
    'children' | 'className' | 'ref'
  > {
  /**
   * Goes to the box around the input. The popup is at least as wide as the box and wider for long
   * options, as far as the screen allows.
   */
  className?: string
  /** Drawn in the box before the input: `ComboboxChips`, for example. */
  children?: React.ReactNode
  /** The input, or the button that opens the popup in the dropdown variant. */
  ref?: React.Ref<HTMLInputElement | HTMLButtonElement>
}

/** Base UI removes the last value on Backspace, even when no chip shows it. */
const hasChips = (input: HTMLElement) =>
  Boolean(input.closest('[data-slot=combobox-anchor]')?.querySelector('[data-slot=combobox-chip]'))

/** The whole control: a box with the input and an arrow button, or a dropdown button. */
function ComboboxInput({ className, children, ...props }: ComboboxInputProps) {
  const { size, variant, multiple, setBox } = React.useContext(ComboboxContext)
  const dropdown = variant === 'dropdown'
  const parts = (
    <>
      {children}
      {dropdown ? (
        <DropdownTrigger {...props} />
      ) : (
        <BaseCombobox.Input
          data-slot="combobox-input"
          className={inputVariants({ size })}
          {...props}
          onKeyDown={(event) => {
            props.onKeyDown?.(event)
            if (multiple && event.key === 'Backspace' && !hasChips(event.currentTarget))
              event.preventBaseUIHandler()
          }}
          ref={props.ref as React.Ref<HTMLInputElement>}
        />
      )}
    </>
  )
  return (
    <BaseCombobox.InputGroup
      ref={setBox}
      data-slot="combobox-anchor"
      className={cn(boxVariants({ variant, size }), className)}
    >
      <InputDisabledContext.Provider value={Boolean(props.disabled)}>
        {/* Base UI moves the focus between chips and an input that are in the same Chips part. */}
        {multiple ? (
          <BaseCombobox.Chips className="contents" {...(!children && { role: undefined })}>
            {parts}
          </BaseCombobox.Chips>
        ) : (
          parts
        )}
      </InputDisabledContext.Provider>
      {!dropdown && (
        <BaseCombobox.Trigger
          data-slot="combobox-trigger"
          aria-label="Show options"
          disabled={props.disabled}
          className={arrowVariants({ size })}
        >
          <ChevronsUpDown className={iconVariants({ size })} />
        </BaseCombobox.Trigger>
      )}
    </BaseCombobox.InputGroup>
  )
}

function DropdownTrigger({
  placeholder = 'Select...',
  // These mean nothing on a button.
  value: _value,
  onChange: _onChange,
  ...props
}: Omit<ComboboxInputProps, 'className' | 'children'>) {
  const size = useSize()
  return (
    <BaseCombobox.Trigger
      data-slot="combobox-input"
      className={dropdownVariants({ size })}
      {...(props as React.ComponentPropsWithRef<typeof BaseCombobox.Trigger>)}
    >
      <BaseCombobox.Value>
        {(value: unknown) => {
          const values = Array.isArray(value) ? value : value == null ? [] : [value]
          return values.length > 0 ? (
            <span data-slot="combobox-value" className="truncate">
              {values.map(extractLabel).join(', ')}
            </span>
          ) : (
            <span data-slot="combobox-value" className="truncate text-field-muted">
              {placeholder}
            </span>
          )
        }}
      </BaseCombobox.Value>
      <ChevronDown
        className={iconVariants({ size, className: 'my-[0.0625rem] ms-auto text-field-muted' })}
      />
    </BaseCombobox.Trigger>
  )
}

interface ComboboxSearchProps
  extends Omit<React.ComponentPropsWithRef<typeof BaseCombobox.Input>, 'children'> {}

/** The search field at the top of the popup, for the dropdown variant. */
function ComboboxSearch({ className, ...props }: ComboboxSearchProps) {
  const size = useSize()
  return (
    <div data-slot="combobox-search" className={searchVariants()}>
      <Search className={iconVariants({ size, className: 'text-muted-foreground' })} />
      <BaseCombobox.Input
        autoFocus
        {...props}
        className={mergeClassName(className, searchInputVariants({ size }))}
      />
    </div>
  )
}

interface ComboboxContentProps extends React.ComponentPropsWithRef<typeof BaseCombobox.Popup> {
  /** `false` renders the popup in place, not at the end of the body: for example, inside a dialog. */
  portal?: boolean
}

/** Goes in `Combobox`, after `ComboboxInput`: the popup with the options. */
function ComboboxContent({ className, children, portal = true, ...props }: ComboboxContentProps) {
  const { box } = React.useContext(ComboboxContext)
  const joinedList = useJoinedList()
  const containerRef = React.useRef<HTMLDivElement>(null)

  const content = (
    <BaseCombobox.Positioner anchor={box} align="start" className={listPositioner} {...joinedList}>
      <BaseCombobox.Popup
        data-slot="combobox-content"
        className={mergeClassName(
          className,
          listPopup,
          // An option that the keyboard reaches stops below the search field.
          'max-h-[min(var(--available-height),24rem)] has-[[data-slot=combobox-search]]:scroll-pt-[calc(var(--control-md)+1px)]',
        )}
        {...props}
      >
        {children}
      </BaseCombobox.Popup>
    </BaseCombobox.Positioner>
  )

  return portal ? (
    <BaseCombobox.Portal className={portalClasses}>{content}</BaseCombobox.Portal>
  ) : (
    <div ref={containerRef} data-slot="combobox-portal-container">
      <BaseCombobox.Portal container={containerRef}>{content}</BaseCombobox.Portal>
    </div>
  )
}

/**
 * Goes in `ComboboxContent`, around the options. A function as its child draws each match in
 * `items`: a `ComboboxItem`, or for grouped items a `ComboboxGroup` with an item for each of
 * `group.items`. Typing does not filter options that are plain children.
 */
function ComboboxList(props: React.ComponentPropsWithRef<typeof BaseCombobox.List>) {
  return <BaseCombobox.List data-slot="combobox-list" {...props} />
}

/**
 * Goes in `ComboboxContent`, before the list. Shows its text when nothing matches: "No results
 * found." by default.
 */
function ComboboxEmpty({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<typeof BaseCombobox.Empty>) {
  return (
    <BaseCombobox.Empty
      data-slot="combobox-empty"
      className={mergeClassName(className, emptyVariants({ size: useSize() }))}
      {...props}
    >
      {children ?? 'No results found.'}
    </BaseCombobox.Empty>
  )
}

interface ComboboxItemProps extends React.ComponentPropsWithRef<typeof BaseCombobox.Item> {}

/**
 * Goes in `ComboboxList` or `ComboboxGroup`: an option, with a check mark when it is chosen. With
 * `multiple` each option has a box for the mark.
 */
function ComboboxItem({ className, children, ...props }: ComboboxItemProps) {
  const { size, multiple } = React.useContext(ComboboxContext)
  return (
    <BaseCombobox.Item
      data-slot="combobox-item"
      className={mergeClassName(className, option, optionSizes[size])}
      {...props}
    >
      {multiple && <OptionBox />}
      {children}
      {!multiple && (
        <span className={iconVariants({ size, className: 'ms-auto' })}>
          <BaseCombobox.ItemIndicator>
            <Check className={iconVariants({ size })} />
          </BaseCombobox.ItemIndicator>
        </span>
      )}
    </BaseCombobox.Item>
  )
}

/** Goes around options that belong together and their `ComboboxLabel`. */
function ComboboxGroup({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseCombobox.Group>) {
  return (
    <BaseCombobox.Group
      data-slot="combobox-group"
      className={mergeClassName(className, 'py-1')}
      {...props}
    />
  )
}

/** The title of a `ComboboxGroup`. It fails outside one. */
function ComboboxLabel({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseCombobox.GroupLabel>) {
  return (
    <BaseCombobox.GroupLabel
      data-slot="combobox-label"
      className={mergeClassName(className, listLabel)}
      {...props}
    />
  )
}

/** Goes in `ComboboxList`: a line between options or groups. */
function ComboboxSeparator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="combobox-separator" className={cn(listSeparator, className)} {...props} />
}

interface ComboboxChipsProps extends Omit<React.ComponentPropsWithRef<'div'>, 'children'> {
  /** The chips, or a function that draws the chip of one selected value. */
  children?: React.ReactNode | ((value: unknown, index: number) => React.ReactNode)
}

/** The chosen values of a `multiple` combobox. Put it in `ComboboxInput`. */
function ComboboxChips({ className, children, ...props }: ComboboxChipsProps) {
  return (
    <div
      data-slot="combobox-chips"
      className={cn('flex flex-wrap items-center gap-1 empty:hidden', className)}
      {...props}
    >
      {typeof children === 'function' ? (
        <BaseCombobox.Value>
          {(value: unknown) =>
            Array.isArray(value) ? value.map((item, index) => children(item, index)) : null
          }
        </BaseCombobox.Value>
      ) : (
        children
      )}
    </div>
  )
}

interface ComboboxChipProps extends React.ComponentPropsWithRef<typeof BaseCombobox.Chip> {
  /** Accessible name of the remove button. "Remove" and the chip's text by default. */
  removeLabel?: string
}

/** Goes in `ComboboxChips`: one chosen value, with a button that removes it. */
function ComboboxChip({ className, children, removeLabel, ...props }: ComboboxChipProps) {
  const size = useSize()
  const inputDisabled = React.useContext(InputDisabledContext)
  const removeId = React.useId()
  const labelId = React.useId()
  return (
    <BaseCombobox.Chip
      data-slot="combobox-chip"
      className={mergeClassName(className, chipVariants({ size }))}
      {...props}
      {...(inputDisabled && { 'aria-disabled': true })}
      onKeyDown={(event) => {
        props.onKeyDown?.(event)
        if (inputDisabled) event.preventBaseUIHandler()
      }}
    >
      <span id={labelId} className="contents">
        {children}
      </span>
      <BaseCombobox.ChipRemove
        data-slot="combobox-chip-remove"
        id={removeId}
        disabled={inputDisabled}
        aria-label={removeLabel ?? 'Remove'}
        aria-labelledby={removeLabel === undefined ? `${removeId} ${labelId}` : undefined}
        className={cn(
          'inline-flex shrink-0 cursor-pointer items-center justify-center self-stretch rounded-sm px-0.5 text-muted-foreground hover:text-foreground aria-disabled:pointer-events-none pointer-coarse:w-10',
          insetFocus,
        )}
      >
        <X className={iconVariants({ size })} />
      </BaseCombobox.ChipRemove>
    </BaseCombobox.Chip>
  )
}

export {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSearch,
  ComboboxSeparator,
}
export type {
  ComboboxChipProps,
  ComboboxChipsProps,
  ComboboxContentProps,
  ComboboxInputProps,
  ComboboxItemProps,
  ComboboxProps,
  ComboboxSearchProps,
  ComboboxSize,
  ComboboxVariant,
}
