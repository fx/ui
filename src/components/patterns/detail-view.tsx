import * as React from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { EmptyState } from './empty-state'
import { FieldValue } from './field-value'
import { useFocusInside } from './focus'
import { hasContent, LoadError } from './load-error'
import type { LoadState, ResourceField } from './resource'

interface DetailViewProps<Item> extends LoadState, React.ComponentPropsWithRef<'div'> {
  item: Item | null | undefined
  /** The properties. Leave out the title if it is shown above: `fields.slice(1)`. */
  fields: readonly ResourceField<Item>[]
  /** Shown when there is no item, unless it is loading or failed. */
  empty?: React.ReactNode
  /** The main content, beside the properties. Shown only with an item. */
  children?: React.ReactNode
}

/** The properties of one item, and its content. */
function DetailView<Item>({
  item,
  fields,
  loading = false,
  error,
  onRetry,
  empty = <EmptyState title="Not found" />,
  tabIndex = -1,
  className,
  children,
  onFocus,
  onBlur,
  ...props
}: DetailViewProps<Item>) {
  const focusHandlers = useFocusInside({ onFocus, onBlur })
  const properties = fields.filter(({ hidden }) => !hidden)
  const hasChildren = React.Children.toArray(children).some(hasContent)
  const hasItem = item !== null && item !== undefined
  const pending = loading && !hasItem
  const isMissing = !hasItem && !loading && !hasContent(error)

  let content: React.ReactNode = null
  if (hasItem || pending) {
    content = (
      <div
        data-slot="detail-view-layout"
        aria-busy={loading}
        className={cn(
          'grid items-start gap-x-8 gap-y-6',
          hasChildren &&
            properties.length > 0 &&
            '@4xl/detail-view:grid-cols-[minmax(0,1fr)_18rem]',
        )}
      >
        {properties.length > 0 && (
          <dl
            data-slot="detail-view-properties"
            aria-hidden={pending || undefined}
            className={cn(
              'grid min-w-0 gap-x-8 gap-y-1.5 text-ui @lg/detail-view:grid-cols-2',
              // First when stacked, at the right when there is space.
              hasChildren && '@4xl/detail-view:col-start-2 @4xl/detail-view:grid-cols-1',
            )}
          >
            {properties.map((field) => (
              <div key={field.id} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3">
                <dt className="text-muted-foreground wrap-anywhere">{field.label}</dt>
                <dd className="min-w-0 wrap-anywhere">
                  {hasItem ? (
                    <FieldValue field={field} item={item} />
                  ) : (
                    <Skeleton className="my-px h-4 w-24 max-w-full" />
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {hasChildren && (
          <div
            data-slot="detail-view-content"
            className="flex min-w-0 flex-col gap-6 @4xl/detail-view:col-start-1 @4xl/detail-view:row-start-1"
          >
            {hasItem ? children : <SkeletonLines />}
          </div>
        )}
      </div>
    )
  } else if (isMissing) {
    content = empty
  }

  return (
    <div
      data-slot="detail-view"
      // Takes the focus when what has it disappears.
      tabIndex={tabIndex}
      className={cn(
        '@container/detail-view flex w-full min-w-0 flex-col gap-4 outline-none',
        className,
      )}
      {...focusHandlers}
      {...props}
    >
      {/* Always there, so that a change is announced. */}
      <output className="sr-only">
        {pending && 'Loading'}
        {isMissing && 'Not found'}
      </output>
      <LoadError error={error} onRetry={onRetry} />
      {content}
    </div>
  )
}

function SkeletonLines() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      <Skeleton className="h-5 w-32 max-w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  )
}

export { DetailView }
export type { DetailViewProps }
