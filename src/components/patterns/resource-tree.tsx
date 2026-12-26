import { ChevronRight } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { EmptyState } from './empty-state'
import { FieldValue } from './field-value'
import { useFocusInside } from './focus'
import { hasContent, LoadError } from './load-error'
import { useOutdated } from './outdated'
import {
  entriesText,
  fieldEntries,
  type LoadState,
  type ResourceField,
  type ResourceItem,
} from './resource'

/**
 * The items below an item. A list is all of them; an empty one or `undefined` is an item without
 * children. An object is for children that load when their item opens: it always has a button, and
 * without `items` they are not loaded yet.
 */
type ResourceTreeChildren<Item extends ResourceItem> =
  | readonly Item[]
  | ({ items?: readonly Item[] } & LoadState)
  | undefined

/** What the user has just opened or closed. */
interface ResourceTreeChange<Item extends ResourceItem> {
  item: Item
  open: boolean
}

interface ResourceTreeProps<Item extends ResourceItem>
  extends LoadState,
    Omit<React.ComponentPropsWithRef<'div'>, 'children'> {
  /** Accessible name of the outermost list, such as "Garden". */
  label: string
  /** The outermost items. Each `id` is unique in the whole tree. */
  items: readonly Item[]
  /**
   * The items belong to an earlier view, such as other filters. While `loading`, they are dimmed
   * after a moment, and this is announced.
   */
  outdated?: boolean
  /** The items below an item. Not called for items in a closed one. */
  itemChildren: (item: Item) => ResourceTreeChildren<Item>
  /** The first visible one is the title of an item. The others follow it, unless they are empty. */
  fields: readonly ResourceField<Item>[]
  /** Makes the title a link. */
  itemHref?: (item: Item) => string
  /** The ids of the open items. They can include items that are not there. */
  open?: readonly Item['id'][]
  defaultOpen?: readonly Item['id'][]
  /**
   * Called when the user opens or closes an item, such as to load what is in it. Not called for items
   * that are open at first or that the page opens: the page starts those loads itself.
   */
  onOpenChange?: (open: Item['id'][], change: ResourceTreeChange<Item>) => void
  /** Shown when there are no items at all. */
  empty?: React.ReactNode
}

interface Branch<Item> extends LoadState {
  isOpen: boolean
  /** Those of a closed one are left out. */
  nodes: readonly TreeNode<Item>[]
  pending: boolean
  isEmpty: boolean
}

interface TreeNode<Item> {
  item: Item
  /** Undefined for an item without children. */
  branch: Branch<Item> | undefined
}

/** Items in items, in lists that fold. */
function ResourceTree<Item extends ResourceItem>({
  label,
  items,
  outdated = false,
  itemChildren,
  fields,
  itemHref,
  open: controlledOpen,
  defaultOpen = [],
  onOpenChange,
  loading = false,
  error,
  onRetry,
  empty = <EmptyState title="Nothing here yet" />,
  tabIndex = -1,
  className,
  onFocus,
  onBlur,
  ...props
}: ResourceTreeProps<Item>) {
  const focusHandlers = useFocusInside({ onFocus, onBlur })
  const { dimmed, message } = useOutdated({ items, outdated, loading, error })
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen)
  const open = controlledOpen ?? ownOpen
  const changeOpen = (item: Item, isOpen: boolean) => {
    const others = open.filter((id) => String(id) !== String(item.id))
    const next = isOpen ? [...others, item.id] : others
    setOwnOpen(next)
    onOpenChange?.(next, { item, open: isOpen })
  }

  const [titleField, ...details] = fields.filter(({ hidden }) => !hidden)
  if (!titleField) throw new Error('ResourceTree: there is no visible field')

  const nodes = readNodes(items, itemChildren, new Set(open.map(String)))
  const pending = loading && items.length === 0
  const isEmpty = items.length === 0 && !loading && !hasContent(error)

  return (
    <div
      data-slot="resource-tree"
      // Takes the focus when what has it disappears.
      tabIndex={tabIndex}
      className={cn('flex min-w-0 flex-col gap-3 outline-none', className)}
      {...focusHandlers}
      {...props}
    >
      {/* Always there, so that a change is announced. Not atomic, to read only what is new. */}
      <output aria-atomic={false} className="sr-only">
        {pending && 'Loading '}
        {isEmpty && 'Empty '}
        {message && <span key={message}>{message} </span>}
        {openBranches(nodes).map(({ item, branch }) => {
          const title = entriesText(titleField, fieldEntries(titleField, item))
          return (
            <React.Fragment key={item.id}>
              {branch.pending && <span>Loading {title} </span>}
              {branch.isEmpty && <span>{title} is empty </span>}
            </React.Fragment>
          )
        })}
      </output>
      <LoadError error={error} onRetry={onRetry} />
      {isEmpty && empty}
      {pending && <SkeletonRows widths={['w-40', 'w-56', 'w-32', 'w-48']} />}
      {items.length > 0 && (
        <TreeList
          aria-label={label}
          aria-busy={loading}
          nodes={nodes}
          shared={{ titleField, details, itemHref, onOpenChange: changeOpen, dimmed }}
        />
      )}
    </div>
  )
}

function readNodes<Item extends ResourceItem>(
  items: readonly Item[],
  itemChildren: ResourceTreeProps<Item>['itemChildren'],
  open: ReadonlySet<string>,
): TreeNode<Item>[] {
  return items.map((item) => {
    const children = itemChildren(item)
    if (!children || ('length' in children && children.length === 0))
      return { item, branch: undefined }
    const { items: inner, ...state } = 'length' in children ? { items: children } : children
    const isOpen = open.has(String(item.id))
    return {
      item,
      branch: {
        ...state,
        isOpen,
        nodes: isOpen && inner ? readNodes(inner, itemChildren, open) : [],
        pending: Boolean(state.loading) && !inner?.length,
        isEmpty: inner?.length === 0 && !state.loading && !hasContent(state.error),
      },
    }
  })
}

/** At any depth. */
function openBranches<Item>(
  nodes: readonly TreeNode<Item>[],
): { item: Item; branch: Branch<Item> }[] {
  return nodes.flatMap(({ item, branch }) =>
    branch?.isOpen ? [{ item, branch }, ...openBranches(branch.nodes)] : [],
  )
}

/** What every item gets. */
interface Shared<Item extends ResourceItem> {
  titleField: ResourceField<Item>
  details: readonly ResourceField<Item>[]
  itemHref: ((item: Item) => string) | undefined
  onOpenChange: (item: Item, open: boolean) => void
  /** A class for the rows, not for the lists: those also hold the errors of branches. */
  dimmed: string | false
}

interface TreeListProps<Item extends ResourceItem>
  extends Pick<React.ComponentProps<'ul'>, 'aria-label' | 'aria-labelledby' | 'aria-busy'> {
  nodes: readonly TreeNode<Item>[]
  shared: Shared<Item>
}

function TreeList<Item extends ResourceItem>({ nodes, shared, ...props }: TreeListProps<Item>) {
  return (
    // biome-ignore lint/a11y/noRedundantRoles: Safari does not take a list without markers for one
    // biome-ignore lint/a11y/useSemanticElements: it is a list already
    <ul role="list" className="flex flex-col" {...props}>
      {nodes.map((node) => (
        <TreeItem key={node.item.id} {...node} shared={shared} />
      ))}
    </ul>
  )
}

function TreeItem<Item extends ResourceItem>({
  item,
  branch,
  shared,
}: TreeNode<Item> & { shared: Shared<Item> }) {
  const { titleField, details, itemHref, onOpenChange, dimmed } = shared
  const titleId = React.useId()
  const title = <FieldValue field={titleField} item={item} />

  return (
    <li data-slot="resource-tree-item" className="min-w-0">
      <div
        data-slot="resource-tree-row"
        // The padding is as wide as the button and the gap.
        className={cn('flex items-start gap-1 py-1', !branch && 'ps-7', dimmed)}
      >
        {branch && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="shrink-0 text-muted-foreground"
            aria-expanded={branch.isOpen}
            aria-labelledby={titleId}
            onClick={() => onOpenChange(item, !branch.isOpen)}
          >
            <ChevronRight
              aria-hidden="true"
              className={cn(
                'transition-transform motion-reduce:transition-none',
                branch.isOpen && 'rotate-90',
              )}
            />
          </Button>
        )}
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1 py-0.5 text-sm">
          <div id={titleId} className="min-w-0 font-medium wrap-anywhere">
            {itemHref ? (
              <a
                href={itemHref(item)}
                className="underline decoration-muted-foreground/40 underline-offset-4 outline-none ring-ring/50 transition-colors hover:decoration-current focus-visible:ring-[3px] forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-3"
              >
                {title}
              </a>
            ) : (
              title
            )}
          </div>
          <Details item={item} fields={details} />
        </div>
      </div>
      {branch?.isOpen && (
        // In a narrow place the steps are shares of the width that is left, so that a deep tree fits.
        <div className="grid grid-cols-[min(--spacing(6),6%)_minmax(0,1fr)]">
          {/* As wide as a full step, for a tree that is as wide as its content: shares count as
              nothing there. The line starts below the middle of the button. */}
          <div aria-hidden="true" className="flex w-6 max-w-full justify-center">
            <div className="border-l" />
          </div>
          <div className="flex min-w-0 flex-col">
            <LoadError error={branch.error} onRetry={branch.onRetry} className="my-1" />
            {branch.isEmpty && (
              <p className={cn('py-1.5 ps-7 text-sm text-muted-foreground', dimmed)}>
                Nothing here
              </p>
            )}
            {branch.pending && <SkeletonRows widths={['w-40', 'w-32']} />}
            {branch.nodes.length > 0 && (
              <TreeList
                aria-labelledby={titleId}
                aria-busy={Boolean(branch.loading)}
                nodes={branch.nodes}
                shared={shared}
              />
            )}
          </div>
        </div>
      )}
    </li>
  )
}

function Details<Item>({ item, fields }: { item: Item; fields: readonly ResourceField<Item>[] }) {
  const entries = fields.flatMap((field) => {
    const value = field.render
      ? field.render(item)
      : fieldEntries(field, item).length > 0 && <FieldValue field={field} item={item} />
    return hasContent(value) ? [{ field, value }] : []
  })
  if (entries.length === 0) return null
  return (
    <dl className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {entries.map(({ field, value }) => (
        <div key={field.id} className="min-w-0 wrap-anywhere">
          <dt className="sr-only">{field.label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function SkeletonRows({ widths }: { widths: readonly string[] }) {
  return (
    <div aria-hidden="true" className="flex flex-col ps-7">
      {widths.map((width) => (
        <Skeleton key={width} className={cn('my-2 h-4 max-w-full', width)} />
      ))}
    </div>
  )
}

export { ResourceTree }
export type { ResourceTreeChange, ResourceTreeChildren, ResourceTreeProps }
