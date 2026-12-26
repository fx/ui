import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { EmptyState } from './empty-state'
import { FieldValue } from './field-value'
import { useFocusInside } from './focus'
import { hasContent, LoadError } from './load-error'
import { useOutdated } from './outdated'
import {
  applyResourceView,
  isNarrowed,
  type LoadState,
  type ResourceField,
  type ResourceItem,
  type ResourceView,
  type ResourceViewChange,
} from './resource'
import { clearedView, focusFilters, ResourceFilters } from './resource-filters'

interface ResourceListProps<Item extends ResourceItem>
  extends LoadState,
    Omit<React.ComponentPropsWithRef<'div'>, 'children'> {
  /** Accessible name of the table, such as "Plants". The search uses it too. */
  label: string
  items: readonly Item[]
  /**
   * The items belong to an earlier view, such as other filters. While `loading`, they are dimmed
   * after a moment, and this is announced.
   */
  outdated?: boolean
  /** The columns. The first visible one is the title of the item. */
  fields: readonly ResourceField<Item>[]
  /** Makes the title a link. */
  itemHref?: (item: Item) => string
  view?: ResourceView
  defaultView?: ResourceView
  onViewChange?: (view: ResourceView, change: ResourceViewChange) => void
  /** The items are already searched, filtered and sorted, such as by a server. */
  manual?: boolean
  /** Default true. */
  search?: boolean
  /** Shown after the filters. */
  toolbar?: React.ReactNode
  /** Shown when there are no items at all. */
  empty?: React.ReactNode
}

/** A table of items that can be searched, filtered and sorted. */
function ResourceList<Item extends ResourceItem>({
  label,
  items,
  outdated = false,
  fields,
  itemHref,
  view: controlledView,
  defaultView = {},
  onViewChange,
  manual = false,
  search = true,
  toolbar,
  loading = false,
  error,
  onRetry,
  empty = <EmptyState title="Nothing here yet" />,
  tabIndex = -1,
  className,
  onFocus,
  onBlur,
  ...props
}: ResourceListProps<Item>) {
  const focusHandlers = useFocusInside({ onFocus, onBlur })
  const { dimmed, message } = useOutdated({ items, outdated, loading, error })
  const [ownView, setOwnView] = React.useState(defaultView)
  const view = controlledView ?? ownView
  const changeView = (next: ResourceView, change: ResourceViewChange) => {
    setOwnView(next)
    onViewChange?.(next, change)
  }

  const columns = fields.filter(({ hidden }) => !hidden)
  // The column that takes the width that the others leave.
  const spare = columns.find(({ width }) => width !== 'content')
  const spareHead = columns.some(({ width }) => width) ? spare : undefined
  const shown = manual ? items : applyResourceView(items, fields, view)
  const narrowed = isNarrowed(fields, view)
  const pending = loading && items.length === 0
  const failed = items.length === 0 && !loading && hasContent(error)
  const isBare = items.length === 0 && !loading && !failed
  const foundNone = isBare && manual && narrowed
  const isEmpty = isBare && !foundNone

  // With `manual`, no items can also mean that the server found none.
  const needsFilters = manual || items.length > 0 || narrowed || loading
  // Once there, they stay: the focus may be in them when the last item goes.
  const [hasFilters, setHasFilters] = React.useState(needsFilters)
  if (needsFilters && !hasFilters) setHasFilters(true)
  const showFilters = hasFilters && (search || narrowed || fields.some(({ filter }) => filter))
  const showCount = items.length > 0 || foundNone

  let content: React.ReactNode = null
  // One table for all three, so that a sort button keeps the focus when loading fails.
  if (pending || failed || shown.length > 0) {
    content = (
      <Table aria-label={label} aria-busy={loading} className={cn(dimmed)}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((field) => (
              <ColumnHead
                key={field.id}
                field={field}
                // For when loading failed: then no row below has a cell for each column.
                isSpare={field === spareHead}
                view={view}
                onViewChange={changeView}
              />
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {pending && <SkeletonRows columns={columns} spare={spare} />}
          {failed && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="text-muted-foreground">
                No items loaded
              </TableCell>
            </TableRow>
          )}
          {shown.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              columns={columns}
              spare={spare}
              href={itemHref?.(item)}
            />
          ))}
        </TableBody>
      </Table>
    )
  } else if (items.length > 0 || foundNone) {
    content = (
      <EmptyState title="No matches" className={cn(dimmed)}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={(event) => {
            focusFilters(event.currentTarget)
            changeView(clearedView(view), { type: 'clear' })
          }}
        >
          Clear search and filters
        </Button>
      </EmptyState>
    )
  } else if (isEmpty) {
    content = empty
  }

  return (
    <div
      data-slot="resource-list"
      // Takes the focus when what has it disappears.
      tabIndex={tabIndex}
      className={cn('flex min-w-0 flex-col gap-3 outline-none', className)}
      {...focusHandlers}
      {...props}
    >
      <div
        data-slot="resource-list-toolbar"
        // Takes no space, not even a gap, while there is nothing to see in it.
        className={cn(
          'flex flex-wrap items-center gap-2',
          !showFilters && !hasContent(toolbar) && !showCount && 'absolute',
        )}
      >
        {showFilters && (
          <ResourceFilters
            label={label}
            items={items}
            fields={fields}
            view={view}
            onViewChange={changeView}
            search={search}
            className="contents"
            // The list takes a lost focus.
            tabIndex={undefined}
          />
        )}
        {toolbar}
        {/* Always there, so that a change is announced. */}
        <output className="ml-auto text-sm text-muted-foreground tabular-nums">
          {pending && <span className="sr-only">Loading</span>}
          {isEmpty && <span className="sr-only">Empty</span>}
          {message && (
            // Drawn anew, so that all of the text is read, not only the words that differ.
            <span key={message} className="sr-only">
              {message}{' '}
            </span>
          )}
          {showCount && (narrowed && !manual ? `${shown.length} of ${items.length}` : items.length)}
        </output>
      </div>
      <LoadError error={error} onRetry={onRetry} />
      {content}
    </div>
  )
}

interface ColumnHeadProps<Item> {
  field: ResourceField<Item>
  isSpare: boolean
  view: ResourceView
  onViewChange: (view: ResourceView, change: ResourceViewChange) => void
}

function ColumnHead<Item>({ field, isSpare, view, onViewChange }: ColumnHeadProps<Item>) {
  const direction = view.sort?.field === field.id ? view.sort.direction : undefined
  const alignEnd = field.align === 'end'
  const Icon = { asc: ArrowUp, desc: ArrowDown, none: ChevronsUpDown }[direction ?? 'none']

  // Ascending, then descending, then the given order again.
  const changeSort = () => {
    const { sort: _, ...rest } = view
    const next = { field: field.id, direction: direction === 'asc' ? 'desc' : 'asc' } as const
    onViewChange(direction === 'desc' ? rest : { ...rest, sort: next }, {
      type: 'sort',
      field: field.id,
    })
  }

  return (
    <TableHead
      scope="col"
      aria-sort={direction && (direction === 'asc' ? 'ascending' : 'descending')}
      className={cn(isSpare && 'w-full', alignEnd && 'text-right', field.sort !== false && 'p-0')}
    >
      {field.sort === false ? (
        field.label
      ) : (
        <button
          type="button"
          onClick={changeSort}
          className={cn(
            'flex h-10 w-full cursor-pointer items-center gap-1 px-2 transition-colors hover:bg-accent hover:text-accent-foreground',
            // Inset, because the table clips what is outside of it.
            'outline-none ring-ring/50 ring-inset focus-visible:ring-[3px] forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-3 forced-colors:focus-visible:-outline-offset-3',
            alignEnd && 'flex-row-reverse',
          )}
        >
          {field.label}
          <Icon
            aria-hidden="true"
            className={cn('size-3.5 shrink-0', !direction && 'text-muted-foreground/60')}
          />
        </button>
      )}
    </TableHead>
  )
}

interface ItemRowProps<Item> {
  item: Item
  columns: readonly ResourceField<Item>[]
  spare: ResourceField<Item> | undefined
  href: string | undefined
}

/** The box around a text that is cut or wraps. The limits are here, as cells ignore them. */
function textBox(longText: 'cut' | 'wrap', isSpare: boolean, alignEnd: boolean) {
  if (longText === 'wrap')
    return cn(
      isSpare ? 'min-w-48' : 'w-max max-w-[clamp(12rem,22vw,20rem)]',
      'wrap-anywhere',
      !isSpare && alignEnd && 'ml-auto',
    )
  return cn(
    // The padding has room for the focus ring of a link, which would be clipped too.
    '-mx-1 overflow-x-clip px-1 text-ellipsis whitespace-nowrap',
    // Contained, the text does not count for the width of the table.
    isSpare ? 'min-w-50 contain-inline-size' : 'w-max max-w-[clamp(12.5rem,22vw+0.5rem,20.5rem)]',
    !isSpare && alignEnd && 'ml-auto',
  )
}

function ItemRow<Item>({ item, columns, spare, href }: ItemRowProps<Item>) {
  return (
    <TableRow>
      {columns.map((field, index) => {
        const value = <FieldValue field={field} item={item} />
        const isSpare = field === spare
        const alignEnd = field.align === 'end'
        if (index > 0)
          return (
            <TableCell
              key={field.id}
              className={cn(
                isSpare && 'w-full',
                field.longText === 'wrap' && 'whitespace-normal',
                alignEnd && 'text-right',
              )}
            >
              {field.longText ? (
                <div className={textBox(field.longText, isSpare, alignEnd)}>{value}</div>
              ) : (
                value
              )}
            </TableCell>
          )
        const { longText = 'wrap' } = field
        return (
          <TableHead
            key={field.id}
            scope="row"
            className={cn(
              'h-auto',
              isSpare && 'w-full',
              'border-b-0 py-2 whitespace-normal',
              alignEnd && 'text-right',
            )}
          >
            <div className={textBox(longText, isSpare, alignEnd)}>
              {href === undefined ? (
                value
              ) : (
                <a
                  href={href}
                  className={cn(
                    'underline decoration-muted-foreground/40 underline-offset-4 outline-none ring-ring/50 transition-colors hover:decoration-current focus-visible:ring-[3px] forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-3',
                    // Cut itself, so that its focus ring ends where the visible text does.
                    longText === 'cut' && 'block w-fit max-w-full overflow-x-clip text-ellipsis',
                    longText === 'cut' && alignEnd && 'ml-auto',
                  )}
                >
                  {value}
                </a>
              )}
            </div>
          </TableHead>
        )
      })}
    </TableRow>
  )
}

function SkeletonRows<Item>({ columns, spare }: Pick<ItemRowProps<Item>, 'columns' | 'spare'>) {
  return ['w-48', 'w-36', 'w-44', 'w-32', 'w-40'].map((width) => (
    <TableRow key={width} aria-hidden="true">
      {columns.map((field) => (
        <TableCell key={field.id} className={cn(field === spare && 'w-full')}>
          <Skeleton
            className={cn(
              'my-0.5 h-4',
              field === spare ? width : 'w-16',
              field.align === 'end' && 'ml-auto',
            )}
          />
        </TableCell>
      ))}
    </TableRow>
  ))
}

export { ResourceList }
export type { ResourceListProps }
