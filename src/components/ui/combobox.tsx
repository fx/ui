import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { cva } from 'class-variance-authority'
import { Check, ChevronDown, ChevronsUpDown, Search, X } from 'lucide-react'
import * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { cn } from '@/lib/utils'
import { portalClasses } from './overlay'

type ComboboxVariant = 'default' | 'dropdown'
type ComboboxSize = 'default' | 'xs'

const ComboboxContext = React.createContext<{
  size: ComboboxSize
  variant: ComboboxVariant
  multiple: boolean
}>({ size: 'default', variant: 'default', multiple: false })

/** Base UI only disables the chips with the whole combobox, not with its input. */
const InputDisabledContext = React.createContext(false)

const useSize = () => React.useContext(ComboboxContext).size

const iconVariants = cva('shrink-0', { variants: { size: { default: 'size-4', xs: 'size-3' } } })

const boxVariants = cva(
  [
    'relative items-center border bg-background text-foreground transition-colors',
    'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 forced-colors:focus-within:outline-solid forced-colors:focus-within:outline-3 data-popup-open:ring-0',
    'has-[[data-slot=combobox-input][aria-invalid=true]]:border-destructive data-popup-open:has-[[data-slot=combobox-input][aria-invalid=true]]:border-destructive',
    // Without pointer events, a press on the box cannot open the list of a disabled input.
    'has-[[data-slot=combobox-input]:disabled]:pointer-events-none has-[[data-slot=combobox-input]:disabled]:opacity-50',
  ],
  {
    variants: {
      variant: {
        default: 'flex flex-wrap border-input data-popup-open:border-ring',
        dropdown: [
          'inline-flex rounded-md border-transparent hover:border-border data-popup-open:border-border',
          // Half of `muted`, but opaque, so that the text never depends on what is behind the box.
          'hover:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))] data-popup-open:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]',
        ],
      },
      size: { default: '', xs: '' },
    },
    compoundVariants: [
      { variant: 'default', size: 'default', class: 'min-h-9 gap-1 p-1' },
      { variant: 'default', size: 'xs', class: 'min-h-6 gap-0.5 p-0.5' },
    ],
  },
)

const inputVariants = cva(
  'flex min-w-[4rem] flex-1 bg-transparent outline-none placeholder:text-muted-foreground',
  {
    variants: {
      size: { default: 'h-7 px-2 pr-7 text-base md:text-sm', xs: 'h-5 px-1 pr-5 text-xs' },
    },
  },
)

const arrowVariants = cva('absolute inset-y-0 right-0 flex cursor-pointer items-center', {
  variants: { size: { default: 'pr-2', xs: 'pr-1.5' } },
})

const dropdownVariants = cva(
  'flex min-w-0 flex-1 cursor-pointer select-none items-center gap-2 bg-transparent text-foreground outline-none',
  {
    variants: {
      size: { default: 'h-9 px-3 py-1 text-base md:text-sm', xs: 'h-6 px-2 py-0.5 text-xs' },
    },
  },
)

const searchVariants = cva('flex items-center gap-2 border-b border-border px-2', {
  variants: { size: { default: 'py-1.5', xs: 'py-1' } },
})

const searchInputVariants = cva(
  'w-full bg-transparent outline-none placeholder:text-muted-foreground',
  { variants: { size: { default: 'h-6 text-sm', xs: 'h-5 text-xs' } } },
)

const contentVariants = cva(
  'relative z-[60] max-h-[min(var(--available-height),24rem)] overflow-y-auto overflow-x-hidden bg-popover p-1 text-popover-foreground shadow-md',
  {
    variants: {
      variant: {
        default: 'w-[var(--anchor-width)] border border-t-0 border-ring',
        dropdown: 'min-w-[12rem] max-w-[20rem] rounded-md border border-border',
      },
    },
  },
)

const emptyVariants = cva('empty:hidden text-center text-muted-foreground', {
  variants: { size: { default: 'py-6 text-sm', xs: 'py-4 text-xs' } },
})

const itemVariants = cva(
  'relative flex w-full cursor-default items-center gap-2 rounded-sm outline-none select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground forced-colors:data-[highlighted]:outline-solid forced-colors:data-[highlighted]:outline-3 forced-colors:data-[highlighted]:-outline-offset-3 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
  {
    variants: {
      size: { default: 'py-1.5 pl-2 pr-8 text-sm', xs: 'py-1 pl-1.5 pr-6 text-xs' },
    },
  },
)

const indicatorVariants = cva('absolute flex items-center justify-center', {
  variants: { size: { default: 'right-2', xs: 'right-1.5' } },
})

const labelVariants = cva('font-medium text-muted-foreground', {
  variants: { size: { default: 'px-2 py-1.5 text-xs', xs: 'px-1.5 py-1 text-[0.65rem]' } },
})

const chipVariants = cva(
  'inline-flex items-center gap-1 rounded border border-border bg-muted text-foreground',
  { variants: { size: { default: 'h-6 px-2 text-xs', xs: 'h-5 px-1.5 text-[0.65rem]' } } },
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
  const context = React.useMemo(() => ({ size, variant, multiple }), [size, variant, multiple])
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
  /** Goes to the box around the input. The popup of the default variant is as wide as the box. */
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
  const { size, variant, multiple } = React.useContext(ComboboxContext)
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
          <ChevronsUpDown className={iconVariants({ size, className: 'opacity-50' })} />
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
            <span className="truncate">{values.map(extractLabel).join(', ')}</span>
          ) : (
            <span className="truncate text-muted-foreground">{placeholder}</span>
          )
        }}
      </BaseCombobox.Value>
      <ChevronDown className={iconVariants({ size, className: 'ml-auto opacity-50' })} />
    </BaseCombobox.Trigger>
  )
}

interface ComboboxSearchProps
  extends Omit<React.ComponentPropsWithRef<typeof BaseCombobox.Input>, 'children'> {}

/** The search field at the top of the popup, for the dropdown variant. */
function ComboboxSearch({ className, ...props }: ComboboxSearchProps) {
  const size = useSize()
  return (
    <div data-slot="combobox-search" className={searchVariants({ size })}>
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
  const { variant } = React.useContext(ComboboxContext)
  const containerRef = React.useRef<HTMLDivElement>(null)

  const content = (
    <BaseCombobox.Positioner
      sideOffset={variant === 'dropdown' ? 4 : -1}
      align={variant === 'dropdown' ? 'start' : 'center'}
    >
      <BaseCombobox.Popup
        data-slot="combobox-content"
        className={mergeClassName(className, contentVariants({ variant }))}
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

/** Goes in `ComboboxList` or `ComboboxGroup`: an option, with a check mark when it is chosen. */
function ComboboxItem({ className, children, ...props }: ComboboxItemProps) {
  const size = useSize()
  return (
    <BaseCombobox.Item
      data-slot="combobox-item"
      className={mergeClassName(className, itemVariants({ size }))}
      {...props}
    >
      <BaseCombobox.ItemIndicator className={indicatorVariants({ size })}>
        <Check className={iconVariants({ size })} />
      </BaseCombobox.ItemIndicator>
      {children}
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
      className={mergeClassName(className, labelVariants({ size: useSize() }))}
      {...props}
    />
  )
}

/** Goes in `ComboboxList`: a line between options or groups. */
function ComboboxSeparator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="combobox-separator"
      className={cn('-mx-1 my-1 h-px bg-border', className)}
      {...props}
    />
  )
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
      className={cn('flex flex-wrap items-center gap-1', className)}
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
        className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-sm opacity-70 hover:opacity-100 aria-disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-3"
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
