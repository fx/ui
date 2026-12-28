import { Move as MoveIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { insetFocus } from '@/lib/focus'
import { frame, frameHeader, useFramedTitle } from '@/lib/framed-title'
import { cn } from '@/lib/utils'
import { findCard, type Lane, type LaneTotal, type OnMove, useMoves } from './board-moves'
import { EmptyState } from './empty-state'
import { FieldValue } from './field-value'
import { useFocusInside } from './focus'
import { linkClass } from './link'
import { hasContent, LoadError } from './load-error'
import { useOutdated } from './outdated'
import {
  entriesText,
  fieldEntries,
  type LoadState,
  type ResourceField,
  type ResourceItem,
} from './resource'

interface BoardProps<Item extends ResourceItem>
  extends LoadState,
    Omit<React.ComponentPropsWithRef<'div'>, 'children'> {
  /** Accessible name of the lanes, such as "Plants". */
  label: string
  /** The cards of a lane keep this order. */
  items: readonly Item[]
  /**
   * The items belong to an earlier view, such as other filters. While `loading`, they are dimmed
   * after a moment, and this is announced.
   */
  outdated?: boolean
  /** The first visible one is the title of a card. */
  fields: readonly ResourceField<Item>[]
  /** The id of a field with `options`: each one is a lane. */
  laneField: string
  /** The ids of the fields to show under the title. */
  cardFields?: readonly string[]
  /** Makes the title a link. */
  itemHref?: (item: Item) => string
  /**
   * Makes the cards movable. The card moves at once, and goes back if the promise rejects.
   * `before` is the card that it now stands in front of, or `null` at the end of the lane.
   * `from` is the value of the lane that the board showed it in, or `''` for the lane of the items
   * without a value. It is the same as `lane` for a move within a lane.
   */
  onMove?: OnMove<Item>
  /** Which cards the user can move: all of them, if left out. The others have no menu, and cannot be dragged. */
  canMove?: (item: Item) => boolean
  /**
   * For lanes with an order of their own: cards move only to other lanes, and `before` is always
   * `null`. A moved card is the last one of its lane until there are new `items`.
   */
  fixedOrder?: boolean
  /**
   * How many items a lane has in all, if `items` may lack some: `'more'` if only that is
   * known. `lane` is the value of the lane, or `''` for the items without a value. The total
   * belongs to `items`: the board itself counts the moves that are not in them yet.
   */
  laneTotal?: LaneTotal
  /** Shown below the cards of a lane, such as a "Show more" button. `lane` is as in `laneTotal`. */
  laneFooter?: (lane: string) => React.ReactNode
  /** Keeps the lanes when there are no items, instead of `empty`. */
  keepLanes?: boolean
  /** Shown when there are no items at all, and no lane has more. */
  empty?: React.ReactNode
}

/** The card that has the focus, and what in it. */
type FocusedCard = { id: ResourceItem['id']; part: 'title' | 'button' } | null

/** Where the dragged card would land. */
interface Landing<Item extends ResourceItem> {
  item: Item
  lane: string
  before: Item | null
}

function getLaneField<Item>(fields: readonly ResourceField<Item>[], id: string) {
  const field = fields.find((candidate) => candidate.id === id)
  if (!field?.options) throw new Error(`Board: there is no field "${id}" with options`)
  return field
}

function getTitleField<Item>(fields: readonly ResourceField<Item>[]) {
  const field = fields.find(({ hidden }) => !hidden)
  if (!field) throw new Error('Board: there is no visible field')
  return field
}

/** Items as cards in lanes, one lane for each option of a field. */
function Board<Item extends ResourceItem>({
  label,
  items,
  outdated = false,
  fields,
  laneField: laneFieldId,
  cardFields = [],
  itemHref,
  onMove,
  canMove,
  fixedOrder = false,
  laneTotal,
  laneFooter,
  keepLanes = false,
  loading = false,
  error,
  onRetry,
  empty = <EmptyState title="Nothing here yet" />,
  tabIndex = -1,
  className,
  onFocus,
  onBlur,
  ...props
}: BoardProps<Item>) {
  const focusHandlers = useFocusInside({ onFocus, onBlur })
  const { dimmed, message } = useOutdated({ items, outdated, loading, error })
  const laneField = getLaneField(fields, laneFieldId)
  const titleField = getTitleField(fields)
  const titleText = (item: Item) => entriesText(titleField, fieldEntries(titleField, item))
  const rules = { onMove, canMove, fixedOrder }
  const { lanes, findTargets, moveCard, messages } = useMoves(
    items,
    laneField,
    laneTotal,
    titleText,
    rules,
  )
  const details = cardFields.flatMap(
    (id) => fields.find((field) => field.id === id && !field.hidden) ?? [],
  )

  const focused = React.useRef<FocusedCard>(null)
  const dragged = React.useRef<Item['id']>(undefined)
  const [landing, setLanding] = React.useState<Landing<Item> | null>(null)
  // Tells the cards of this board from anything else that is dragged over it.
  const dragType = `application/x-board-${React.useId().replace(/\W/g, '').toLowerCase()}`

  const findLanding = (event: React.DragEvent, lane: Lane<Item>): Landing<Item> | null => {
    const card = findCard(lanes, dragged.current)
    if (!event.dataTransfer.types.includes(dragType) || !card) return null
    if (!findTargets(card.item, card.lane).includes(lane)) return null
    if (fixedOrder) return { item: card.item, lane: lane.value, before: null }
    const elements = event.currentTarget.querySelectorAll('[data-slot=board-card]')
    const before = lane.items.find((item, index) => {
      const box = elements[index]?.getBoundingClientRect()
      return item !== card.item && box && event.clientY < box.top + box.height / 2
    })
    return { item: card.item, lane: lane.value, before: before ?? null }
  }

  const endDrag = () => {
    dragged.current = undefined
    setLanding(null)
  }

  const startDrag = (event: React.DragEvent, item: Item) => {
    dragged.current = item.id
    const { currentTarget: card, dataTransfer } = event
    dataTransfer.effectAllowed = 'move'
    dataTransfer.setData(dragType, String(item.id))
    // The whole card, also when the drag starts on an image or a link in it.
    const { left, top } = card.getBoundingClientRect()
    dataTransfer.setDragImage(card, event.clientX - left, event.clientY - top)
  }

  const dragOver = (event: React.DragEvent, lane: Lane<Item>) => {
    const next = findLanding(event, lane)
    if (!next) return setLanding(null)
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setLanding((now) =>
      now?.item === next.item && now.lane === next.lane && now.before === next.before ? now : next,
    )
  }

  const drop = (event: React.DragEvent, lane: Lane<Item>) => {
    const place = findLanding(event, lane)
    // Also here: a card that changes its lane is drawn anew, so its `dragend` may not arrive.
    endDrag()
    if (!place) return
    event.preventDefault()
    const { id } = place.item
    const part = focused.current?.id === id ? focused.current.part : 'button'
    if (moveCard(place.item, place.lane, place.before)) {
      // The card takes the focus when nothing else has it.
      const { activeElement } = event.currentTarget.ownerDocument
      if (activeElement instanceof HTMLElement) activeElement.blur()
      focused.current = { id, part }
    }
  }

  // What to draw of the landing: the card or the rules may have changed since the last drag event.
  const landingCard = landing && findCard(lanes, landing.item.id)
  const canLand =
    landingCard &&
    findTargets(landingCard.item, landingCard.lane).some(({ value }) => value === landing.lane)
  const sign = canLand ? { ...landing, before: fixedOrder ? null : landing.before } : null

  const hasItems = items.length > 0
  const pending = loading && !hasItems
  const failed = !loading && !hasItems && hasContent(error)
  const hasMore = lanes.some(({ total }) => total !== undefined)
  const isEmpty = !hasItems && !pending && !failed && !hasMore
  const hasLinks = itemHref && (pending || hasItems)
  const hasMenus = pending
    ? onMove
    : lanes.some((lane) => lane.items.some((item) => findTargets(item, lane).length > 0))

  return (
    <div
      data-slot="board"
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
        {messages.map(({ key, text }) => (
          <span key={key}>{text} </span>
        ))}
      </output>
      <LoadError error={error} onRetry={onRetry} />
      {isEmpty && !keepLanes && empty}
      {(pending || hasItems || hasMore || keepLanes) && (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset is for the controls of a form
        <div
          data-slot="board-lanes"
          role="group"
          aria-label={label}
          aria-busy={loading}
          // Without controls in it, not every browser lets the keyboard scroll it.
          tabIndex={hasMenus || hasLinks ? undefined : 0}
          className={cn('isolate flex gap-3 overflow-x-auto', insetFocus, dimmed)}
          onDragEnd={endDrag}
        >
          {lanes.map((lane) => (
            <BoardLane
              key={lane.value}
              label={lane.label}
              // After a failure, 0 could be false, unless the page gives a total.
              count={
                pending || (failed && laneTotal?.(lane.value) === undefined)
                  ? undefined
                  : countText(lane)
              }
              pending={pending}
              footer={laneFooter?.(lane.value)}
              landsLast={!fixedOrder && sign?.lane === lane.value && !sign.before}
              landsAnywhere={fixedOrder && sign?.lane === lane.value}
              // Both: a browser takes a drop only if the last one of them agreed.
              onDragEnter={(event) => dragOver(event, lane)}
              onDragOver={(event) => dragOver(event, lane)}
              onDragLeave={({ currentTarget, relatedTarget }) => {
                if (currentTarget.contains(relatedTarget as Node | null)) return
                // The card may have entered the next lane already.
                setLanding((now) => (now?.lane === lane.value ? null : now))
              }}
              onDrop={(event) => drop(event, lane)}
            >
              {lane.items.map((item, index) => {
                const targets = findTargets(item, lane)
                const isMovable = targets.length > 0
                return (
                  <BoardCard
                    key={item.id}
                    id={item.id}
                    focused={focused}
                    title={<FieldValue field={titleField} item={item} />}
                    href={itemHref?.(item)}
                    isDragged={sign?.item.id === item.id}
                    landsBefore={sign?.lane === lane.value && sign.before?.id === item.id}
                    onDragStart={isMovable ? (event) => startDrag(event, item) : undefined}
                    menu={
                      isMovable && (
                        <MoveMenu
                          title={titleText(item)}
                          fixedOrder={fixedOrder}
                          isFirst={index === 0}
                          isLast={index === lane.items.length - 1}
                          lanes={targets.filter((other) => other !== lane)}
                          onUp={() => moveCard(item, lane.value, lane.items[index - 1] ?? null)}
                          onDown={() => moveCard(item, lane.value, lane.items[index + 2] ?? null)}
                          onLane={(value) => moveCard(item, value, null)}
                        />
                      )
                    }
                  >
                    {details.map((field) => (
                      <div key={field.id} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-2">
                        <dt className="text-muted-foreground wrap-anywhere">{field.label}</dt>
                        <dd className="min-w-0 wrap-anywhere">
                          <FieldValue field={field} item={item} />
                        </dd>
                      </div>
                    ))}
                  </BoardCard>
                )
              })}
            </BoardLane>
          ))}
        </div>
      )}
    </div>
  )
}

function countText({ items, total }: Lane<unknown>) {
  if (total === undefined) return `${items.length}`
  return total === 'more' ? `${items.length}+` : `${items.length} of ${total}`
}

interface BoardLaneProps extends React.ComponentPropsWithRef<'div'> {
  label: string
  /** Undefined if it is not known. */
  count: string | undefined
  /** Whether the first items load. */
  pending: boolean
  footer: React.ReactNode
  /** Whether the dragged card would land at the end. */
  landsLast: boolean
  /** Whether it would land in the lane, at no place in particular. */
  landsAnywhere: boolean
}

function BoardLane({
  label,
  count,
  pending,
  footer,
  landsLast,
  landsAnywhere,
  children,
  ...props
}: BoardLaneProps) {
  const labelId = React.useId()
  const framed = useFramedTitle(undefined)
  return (
    <div
      data-slot="board-lane"
      {...frame}
      // Its padding leaves room for the focus rings, which the scrolling would clip. It is below the
      // focus outline of the board, which it would cover otherwise.
      className="relative -z-1 flex min-w-64 flex-1 flex-col gap-2 rounded-lg border border-frame bg-inset p-2 text-inset-foreground"
      {...props}
    >
      {/* Both can lie on the frame, and then also on the sign of a landing. */}
      <div {...frameHeader} className="flex items-baseline justify-between gap-2 px-1 text-ui">
        <span {...framed} id={labelId} className="relative z-1 min-w-0 font-medium wrap-anywhere">
          {label}
        </span>
        <span
          data-slot="board-lane-count"
          className="relative z-1 shrink-0 text-muted-foreground tabular-nums"
        >
          {count}
        </span>
      </div>
      {pending ? (
        <div aria-hidden="true" className="flex flex-col gap-2">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : (
        <div className="relative">
          <ul aria-labelledby={labelId} className="flex flex-col gap-2">
            {children}
          </ul>
          {landsLast && <LandingLine className="-bottom-[5px]" />}
        </div>
      )}
      {hasContent(footer) && <div data-slot="board-lane-footer">{footer}</div>}
      {landsAnywhere && (
        <div
          data-slot="board-landing"
          className="pointer-events-none absolute -inset-px rounded-lg border-2 border-primary"
        />
      )}
    </div>
  )
}

/** In the gap between two cards. */
function LandingLine({ className }: { className: string }) {
  return (
    <div
      data-slot="board-landing"
      className={cn('pointer-events-none absolute inset-x-0 h-0.5 bg-primary', className)}
    />
  )
}

interface BoardCardProps {
  id: ResourceItem['id']
  focused: React.RefObject<FocusedCard>
  title: React.ReactNode
  href: string | undefined
  isDragged: boolean
  /** Whether the dragged card would land in front of this one. */
  landsBefore: boolean
  onDragStart: React.DragEventHandler<HTMLLIElement> | undefined
  menu: React.ReactNode
  /** The list of properties. */
  children: React.ReactNode[]
}

function BoardCard({
  id,
  focused,
  title,
  href,
  isDragged,
  landsBefore,
  onDragStart,
  menu,
  children,
}: BoardCardProps) {
  const card = React.useRef<HTMLLIElement>(null)
  const link = React.useRef<HTMLAnchorElement>(null)

  // A card that changes its lane is drawn anew, without the focus that it had.
  React.useLayoutEffect(() => {
    if (!card.current || focused.current?.id !== id) return
    const { activeElement, body } = card.current.ownerDocument
    // Only a lost focus, not one that is somewhere else by now.
    if (activeElement && activeElement !== body) return
    const button = card.current.querySelector<HTMLElement>('[data-slot=board-card-move]')
    const target = (focused.current.part === 'title' && link.current) || button || link.current
    if (target) return target.focus()
    // Fixed now, and not to take the focus later, when it has a menu again.
    focused.current = null
    card.current.closest<HTMLElement>('[data-slot=board]')?.focus({ preventScroll: true })
  })

  return (
    <li
      ref={card}
      data-slot="board-card"
      draggable={Boolean(onDragStart)}
      onDragStart={onDragStart}
      // Both see the menu too, as React events leave a portal.
      onFocus={({ target }) => {
        focused.current = { id, part: link.current?.contains(target) ? 'title' : 'button' }
      }}
      onBlur={({ target }) => {
        // Still active when only the window has lost the focus.
        if (target !== target.ownerDocument.activeElement) focused.current = null
      }}
      className={cn(
        'relative flex flex-col gap-2 rounded-lg border border-frame bg-card p-3 text-ui text-card-foreground',
        onDragStart && 'cursor-grab',
        isDragged && 'opacity-50',
      )}
    >
      {landsBefore && <LandingLine className="-top-[6px]" />}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 font-medium wrap-anywhere">
          {href === undefined ? (
            title
          ) : (
            <a
              ref={link}
              href={href}
              draggable={onDragStart ? false : undefined}
              className={linkClass}
            >
              {title}
            </a>
          )}
        </div>
        {menu}
      </div>
      {children.length > 0 && <dl className="flex flex-col gap-1 text-ui-sm">{children}</dl>}
    </li>
  )
}

interface MoveMenuProps {
  title: string
  /** Leaves out the places in the lane. */
  fixedOrder: boolean
  isFirst: boolean
  isLast: boolean
  /** The other lanes that take the card. */
  lanes: readonly { value: string; label: string }[]
  onUp: () => void
  onDown: () => void
  onLane: (value: string) => void
}

function MoveMenu({
  title,
  fixedOrder,
  isFirst,
  isLast,
  lanes,
  onUp,
  onDown,
  onLane,
}: MoveMenuProps) {
  const labelId = React.useId()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-slot="board-card-move"
        aria-label={`Move ${title}`}
        render={<Button variant="ghost" size="icon-xs" className="shrink-0" />}
      >
        <MoveIcon aria-hidden="true" className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="max-h-(--available-height) max-w-xs overflow-y-auto">
        {!fixedOrder && (
          <>
            <DropdownMenuItem disabled={isFirst} onClick={onUp}>
              Move up
            </DropdownMenuItem>
            <DropdownMenuItem disabled={isLast} onClick={onDown}>
              Move down
            </DropdownMenuItem>
          </>
        )}
        {lanes.length > 0 && (
          <DropdownMenuGroup aria-labelledby={labelId}>
            <DropdownMenuLabel id={labelId}>Move to</DropdownMenuLabel>
            {lanes.map(({ value, label }) => (
              <DropdownMenuItem key={value} onClick={() => onLane(value)}>
                <span className="min-w-0 wrap-anywhere">{label}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { Board }
export type { BoardProps }
