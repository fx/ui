import { ChevronDown } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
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

function FieldFilter<Item>(props: FieldFilterProps<Item>) {
  const { field, values } = props
  const text = values.length > 0 ? `${field.label} (${values.length})` : field.label
  return (
    <DropdownMenu>
      {/* The label tells it from the sort button of the same column. */}
      <DropdownMenuTrigger
        aria-label={`Filter ${text}`}
        render={<Button variant="outline" size="sm" />}
      >
        {text}
        <ChevronDown aria-hidden="true" className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="max-h-(--available-height) max-w-xs overflow-y-auto">
        <FilterChoices {...props} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Mounted while the menu is open. What it offers at first stays, as the focus may be on it. */
function FilterChoices<Item>({ field, items, values, onValuesChange }: FieldFilterProps<Item>) {
  const [first] = React.useState({ items, values })
  const choices = filterChoices(field, [...first.items, ...items], [...first.values, ...values])
  if (choices.length === 0)
    return (
      <DropdownMenuLabel className="font-normal text-muted-foreground">No values</DropdownMenuLabel>
    )
  return choices.map(({ value, label }) => (
    <DropdownMenuCheckboxItem
      key={value}
      checked={values.includes(value)}
      onCheckedChange={(checked) =>
        onValuesChange(checked ? [...values, value] : values.filter((other) => other !== value))
      }
    >
      <span className="min-w-0 wrap-anywhere">{label}</span>
    </DropdownMenuCheckboxItem>
  ))
}

export { clearedView, focusFilters, ResourceFilters }
export type { ResourceFiltersProps }
