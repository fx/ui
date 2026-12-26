import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { ChevronDown } from 'lucide-react'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
} from '@/components/ui/combobox'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useFocusInside } from './focus'
import {
  filterChoices,
  filterValues,
  isNarrowed,
  type ResourceField,
  type ResourceFilter,
  type ResourceView,
  type ResourceViewChange,
} from './resource'

interface ResourceFiltersProps<Item> extends React.ComponentPropsWithRef<'div'> {
  /** Names what is searched, such as "Plants". */
  label: string
  /** All items, not only those that match. */
  items: readonly Item[]
  fields: readonly ResourceField<Item>[]
  view: ResourceView
  onViewChange: (view: ResourceView, change: ResourceViewChange) => void
  /** Default true. */
  search?: boolean
  /** Shown after the filters. */
  children?: React.ReactNode
}

/** The view without its search and filters. */
function clearedView({ sort }: ResourceView): ResourceView {
  return sort ? { sort } : {}
}

/** Moves the focus from a button that clears the view to the search, or else to a filter. */
function focusFilters(button: Element) {
  const root =
    button.closest<HTMLElement>('[data-slot=resource-list]') ??
    button.closest<HTMLElement>('[data-slot=resource-filters]')
  root
    ?.querySelector<HTMLElement>(
      '[data-slot=resource-filters] input, [data-slot=resource-filters] [aria-haspopup]',
    )
    ?.focus()
}

/** Search and filters for a `ResourceView`. `ResourceList` includes them. */
function ResourceFilters<Item>({
  label,
  items,
  fields,
  view,
  onViewChange,
  search = true,
  className,
  children,
  onFocus,
  onBlur,
  ...props
}: ResourceFiltersProps<Item>) {
  const focusHandlers = useFocusInside({ onFocus, onBlur })

  const changeSearch = (text: string) => {
    const { search: _, ...rest } = view
    onViewChange(text ? { ...rest, search: text } : rest, { type: 'search' })
  }

  const changeFilter = (id: string, values: readonly string[]) => {
    const { filters, ...rest } = view
    const { [id]: _, ...others } = filters ?? {}
    const next = values.length > 0 ? { ...others, [id]: values } : others
    onViewChange(Object.keys(next).length > 0 ? { ...rest, filters: next } : rest, {
      type: 'filter',
      field: id,
    })
  }

  return (
    <div
      data-slot="resource-filters"
      tabIndex={-1}
      className={cn('flex flex-wrap items-center gap-2 outline-none', className)}
      {...focusHandlers}
      {...props}
    >
      {search && (
        <Input
          type="search"
          aria-label={`Search ${label}`}
          placeholder="Search"
          // Without the browser's own button to clear it, which has its own colours.
          className="w-full sm:w-56 [&::-webkit-search-cancel-button]:hidden"
          value={view.search ?? ''}
          onValueChange={changeSearch}
        />
      )}
      {fields
        .filter((field) => field.filter)
        .map((field) => (
          <FieldFilter
            key={field.id}
            field={field}
            items={items}
            values={filterValues(view, field.id)}
            onValuesChange={(values) => changeFilter(field.id, values)}
          />
        ))}
      {isNarrowed(fields, view) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={(event) => {
            focusFilters(event.currentTarget)
            onViewChange(clearedView(view), { type: 'clear' })
          }}
        >
          Clear
        </Button>
      )}
      {children}
    </div>
  )
}

interface FieldFilterProps<Item> {
  field: ResourceField<Item>
  items: readonly Item[]
  values: readonly string[]
  onValuesChange: (values: readonly string[]) => void
}

/** `null` is "Any": no value of an item can be the same. */
interface Choice {
  value: string | null
  label: string
}

const sameChoice = (a: Choice, b: Choice) => a.value === b.value

function FieldFilter<Item>({ field, items, values, onValuesChange }: FieldFilterProps<Item>) {
  const { single = false, search = false }: ResourceFilter =
    typeof field.filter === 'object' ? field.filter : {}

  // Set until the menu has closed. What it offers at first stays, as the focus may be on it.
  const [first, setFirst] = React.useState<{ items: readonly Item[]; values: readonly string[] }>()
  const menu = {
    onOpenChange: (open: boolean) => {
      // Before it opens: a menu with a search looks for the chosen value while it is closed.
      if (open) flushSync(() => setFirst({ items, values }))
    },
    onOpenChangeComplete: (open: boolean) => {
      if (!open) setFirst(undefined)
    },
  }

  // While closed, only the button needs them, to name the one value.
  const offered =
    first || (single && values.length === 1)
      ? filterChoices(
          field,
          [...(first?.items ?? []), ...items],
          [...(first?.values ?? []), ...values],
        )
      : []
  const choices: Choice[] = single ? [{ value: null, label: 'Any' }, ...offered] : offered

  // The only value, `null` for none. Several do not match any choice.
  const value = values.length > 1 ? values : (values[0] ?? null)
  const chosen = choices.find((choice) => choice.value === value)
  const choose = (next: string | null) => {
    if (next !== value) onValuesChange(next === null ? [] : [next])
  }

  let text = field.label
  const only = single && values.length === 1 ? chosen : undefined
  if (only) text += `: ${only.label}`
  else if (values.length > 0) text += ` (${values.length})`
  const trigger = {
    // Tells it from the sort button of the same column.
    'aria-label': `Filter ${text}`,
    render: <Button variant="outline" size="sm" />,
    children: (
      <>
        {only ? <span className="max-w-48 truncate">{text}</span> : text}
        <ChevronDown aria-hidden="true" className="text-muted-foreground" />
      </>
    ),
  }

  if (search)
    return (
      <Combobox<Choice, boolean>
        variant="dropdown"
        multiple={!single}
        items={choices}
        isItemEqualToValue={sameChoice}
        value={single ? (chosen ?? null) : values.map((value) => ({ value, label: value }))}
        onValueChange={(next, { reason }) => {
          // Typing on the closed button would choose too.
          if (reason !== 'item-press') return
          if (Array.isArray(next)) onValuesChange(next.flatMap(({ value }) => value ?? []))
          else choose(next?.value ?? null)
        }}
        {...menu}
      >
        {/* A button like that of the other filters: its name has the value already. */}
        <BaseCombobox.Trigger role="button" {...trigger} />
        <ComboboxContent
          aria-label={`Filter ${field.label}`}
          className="flex flex-col overflow-hidden p-0"
        >
          <ComboboxSearch aria-label={`Search ${field.label}`} placeholder="Search" />
          <ComboboxEmpty>{choices.length === 0 ? 'No values' : undefined}</ComboboxEmpty>
          <ComboboxList aria-label={field.label} className="min-h-0 overflow-y-auto p-1">
            {(choice: Choice) => (
              <ComboboxItem key={JSON.stringify(choice.value)} value={choice}>
                <ChoiceLabel>{choice.label}</ChoiceLabel>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    )

  return (
    <DropdownMenu {...menu}>
      <DropdownMenuTrigger {...trigger} />
      <DropdownMenuContent className="max-h-(--available-height) max-w-xs overflow-y-auto">
        {single ? (
          <DropdownMenuRadioGroup
            value={value}
            onValueChange={(next) => choose(next as Choice['value'])}
          >
            {choices.map((choice) => (
              <DropdownMenuRadioItem
                key={JSON.stringify(choice.value)}
                value={choice.value}
                closeOnClick
              >
                <ChoiceLabel>{choice.label}</ChoiceLabel>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        ) : offered.length > 0 ? (
          offered.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={values.includes(option.value)}
              onCheckedChange={(checked) =>
                onValuesChange(
                  checked
                    ? [...values, option.value]
                    : values.filter((other) => other !== option.value),
                )
              }
            >
              <ChoiceLabel>{option.label}</ChoiceLabel>
            </DropdownMenuCheckboxItem>
          ))
        ) : (
          <DropdownMenuLabel className="font-normal text-muted-foreground">
            No values
          </DropdownMenuLabel>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ChoiceLabel({ children }: { children: string }) {
  return <span className="min-w-0 wrap-anywhere">{children}</span>
}

export { clearedView, focusFilters, ResourceFilters }
export type { ResourceFiltersProps }
