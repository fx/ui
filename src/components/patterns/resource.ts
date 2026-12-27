import type { ReactNode } from 'react'

/** An item needs an id that is unique in its list, also as text: not both `1` and `'1'`. */
interface ResourceItem {
  id: string | number
}

type ResourceValue = string | number | boolean | Date | null | undefined | readonly string[]

interface ResourceOption<Value extends string = string> {
  value: Value
  label: string
}

/** The properties of an item that a field can read by their name alone. */
type ResourceKey<Item> = {
  // Extract keeps a union of items together, so that a property must fit in all of them.
  [Key in Extract<keyof Item, string>]: Item[Key] extends ResourceValue ? Key : never
}[Extract<keyof Item, string>]

/** The menu of a filter. By default it has a check mark for every value. */
interface ResourceFilter {
  /** Allows one value only. "Any" unsets it. */
  single?: boolean
  /** Adds a search to the menu, for fields with many values. */
  search?: boolean
}

/** Describes one property of an item. The first visible field is the title of the item. */
type ResourceField<Item> = {
  label: string
  /** Shows the value in another way. Search, sort and filter still use the value. */
  render?: (item: Item) => ReactNode
  /** The possible values, in the order to sort them. Their labels are shown. */
  options?: readonly ResourceOption[]
  /** Offers a filter: the `options`, or else the values that the items have. A view can filter without it. */
  filter?: boolean | ResourceFilter
  /**
   * Default true. A function compares two items in ascending order. Empty values stay last.
   * `false` only removes the sort button: a view that names the field still sorts by it.
   */
  sort?: boolean | ((a: Item, b: Item) => number)
  /** Default true. */
  search?: boolean
  /** Not shown, only for search, sort and filter. */
  hidden?: boolean
  align?: 'start' | 'end'
  /** Only for `ResourceList`: cuts a long text to one line, or wraps it. By default only the title wraps. */
  longText?: 'cut' | 'wrap'
  /**
   * Only for `ResourceList`: the column is as wide as its content. The spare width goes to the first
   * visible column without this.
   */
  width?: 'content'
} & (
  | { id: ResourceKey<Item>; value?: (item: Item) => ResourceValue }
  | { id: string; value: (item: Item) => ResourceValue }
)

/** What a list shows, as plain JSON. `{}` is everything in the given order. */
interface ResourceView {
  search?: string
  /** Values per field id: any of a field, and every field. `''` is no value, a date its ISO string. */
  filters?: Readonly<Record<string, readonly string[]>>
  sort?: { field: string; direction: 'asc' | 'desc' }
}

/** What the user did to change a `ResourceView`. `field` is the id of the field. */
type ResourceViewChange =
  | { type: 'search' }
  | { type: 'filter'; field: string }
  | { type: 'sort'; field: string }
  /** "Clear", or "Clear search and filters". */
  | { type: 'clear' }

interface LoadState {
  /** Shows placeholders, or keeps the data that is already there. */
  loading?: boolean
  /** Shown above the data that is already there. */
  error?: ReactNode
  /** Adds a "Try again" button to the error. */
  onRetry?: () => void
}

type Entry = string | number | boolean | Date

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/** The parts of a field's value: none if it is empty, several for an array. */
function fieldEntries<Item>(field: ResourceField<Item>, item: Item): readonly Entry[] {
  const value = field.value
    ? field.value(item)
    : (item as Record<string, ResourceValue>)[field.id as string]
  if (value === null || value === undefined || value === '') return []
  if (Array.isArray(value)) return value.filter(Boolean)
  // An invalid date or number
  if (typeof value !== 'string' && Number.isNaN(Number(value))) return []
  return [value as Entry]
}

/** How a filter and an option name an entry. */
function entryKey(entry: Entry): string {
  return typeof entry === 'object' ? entry.toISOString() : String(entry)
}

function entryText<Item>(field: ResourceField<Item>, entry: Entry): string {
  const option = field.options?.find(({ value }) => value === entryKey(entry))
  if (option) return option.label
  if (typeof entry === 'object') return dateFormat.format(entry)
  if (typeof entry === 'boolean') return entry ? 'Yes' : 'No'
  return String(entry)
}

function entriesText<Item>(field: ResourceField<Item>, entries: readonly Entry[]): string {
  return entries.map((entry) => entryText(field, entry)).join(', ')
}

/** Orders by the options, with other values after them, or else by the value: text comes last. */
function compareEntries<Item>(field: ResourceField<Item>, a: Entry, b: Entry): number {
  if (field.options) {
    const rank = (entry: Entry) => {
      const index = field.options?.findIndex(({ value }) => value === entryKey(entry)) ?? -1
      return index === -1 ? Number.POSITIVE_INFINITY : index
    }
    const [left, right] = [rank(a), rank(b)]
    if (left !== right) return left - right
  }
  if (typeof a === 'string' && typeof b === 'string') return collator.compare(a, b)
  if (typeof a === 'string') return 1
  if (typeof b === 'string') return -1
  return Number(a) - Number(b)
}

function compareAllEntries<Item>(
  field: ResourceField<Item>,
  a: readonly Entry[],
  b: readonly Entry[],
): number {
  for (const [index, left] of a.entries()) {
    const right = b[index]
    if (right === undefined) break
    const order = compareEntries(field, left, right)
    if (order) return order
  }
  return a.length - b.length
}

/** The filters that have an effect: those with values, for a known field. */
function activeFilters<Item>(fields: readonly ResourceField<Item>[], view: ResourceView) {
  return Object.entries(view.filters ?? {}).flatMap(([id, values]) => {
    const field = fields.find((candidate) => candidate.id === id)
    return field && values.length > 0 ? [{ field, values }] : []
  })
}

/** The values a view has for a field. Own properties only, for a field called `toString`. */
function filterValues({ filters = {} }: ResourceView, id: string): readonly string[] {
  return (Object.hasOwn(filters, id) && filters[id]) || []
}

/** Whether the view can hide items. */
function isNarrowed<Item>(fields: readonly ResourceField<Item>[], view: ResourceView): boolean {
  return Boolean(view.search?.trim()) || activeFilters(fields, view).length > 0
}

/** What a filter offers: the options, then other values the items have or the filter uses. */
function filterChoices<Item>(
  field: ResourceField<Item>,
  items: readonly Item[],
  active: readonly string[],
): ResourceOption[] {
  const choices = new Map((field.options ?? []).map(({ value, label }) => [value, label]))
  const found = new Map<string, Entry>()
  let empty = active.includes('')
  for (const item of items) {
    const entries = fieldEntries(field, item)
    if (entries.length === 0) empty = true
    for (const entry of entries) found.set(entryKey(entry), entry)
  }
  for (const key of active) if (key !== '' && !found.has(key)) found.set(key, key)
  for (const [key, entry] of [...found].sort(([, a], [, b]) => compareEntries(field, a, b)))
    if (!choices.has(key)) choices.set(key, entryText(field, entry))
  if (empty && !choices.has('')) choices.set('', 'None')
  return [...choices].map(([value, label]) => ({ value, label }))
}

function sortItems<Item>(
  items: readonly Item[],
  field: ResourceField<Item>,
  direction: 'asc' | 'desc',
): Item[] {
  const sign = direction === 'desc' ? -1 : 1
  return items
    .map((item) => ({ item, entries: fieldEntries(field, item) }))
    .sort((a, b) => {
      const empty = Number(a.entries.length === 0) - Number(b.entries.length === 0)
      if (empty) return empty
      return (
        sign *
        (typeof field.sort === 'function'
          ? field.sort(a.item, b.item)
          : compareAllEntries(field, a.entries, b.entries))
      )
    })
    .map(({ item }) => item)
}

/** Searches, filters and sorts items as a `ResourceList` does. Returns a new array. */
function applyResourceView<Item>(
  items: readonly Item[],
  fields: readonly ResourceField<Item>[],
  view: ResourceView,
): Item[] {
  const words = (view.search ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  const searchFields = fields.filter(({ search }) => search !== false)
  const filters = activeFilters(fields, view)

  const matches = items.filter((item) => {
    const kept = filters.every(({ field, values }) => {
      const entries = fieldEntries(field, item)
      if (entries.length === 0) return values.includes('')
      return entries.some((entry) => values.includes(entryKey(entry)))
    })
    if (!kept || words.length === 0) return kept
    const texts = searchFields.map((field) =>
      entriesText(field, fieldEntries(field, item)).toLowerCase(),
    )
    return words.every((word) => texts.some((text) => text.includes(word)))
  })

  const { sort } = view
  const sortField = fields.find(({ id }) => id === sort?.field)
  return sort && sortField ? sortItems(matches, sortField, sort.direction) : matches
}

export {
  applyResourceView,
  dateFormat,
  entriesText,
  entryKey,
  fieldEntries,
  filterChoices,
  filterValues,
  isNarrowed,
}
export type {
  LoadState,
  ResourceField,
  ResourceFilter,
  ResourceItem,
  ResourceKey,
  ResourceOption,
  ResourceValue,
  ResourceView,
  ResourceViewChange,
}
