import { ChevronRight } from 'lucide-react'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Comment,
  CommentAction,
  CommentAuthor,
  CommentBody,
  CommentHeader,
  CommentMeta,
} from '@/components/ui/comment'
import { Skeleton } from '@/components/ui/skeleton'
import { Thread, ThreadExpander, ThreadItem } from '@/components/ui/thread'
import { type IdentityTone, identityIndex } from '@/lib/identity'
import { cn, formatFullDate, formatRelativeTime } from '@/lib/utils'
import { EmptyState } from './empty-state'
import { useFocusInside } from './focus'
import { comparableAddress, followedLink } from './followed-link'
import { hasContent, LoadError } from './load-error'
import { dateFormat, type LoadState } from './resource'

type TimelineComment = {
  kind: 'comment'
  /** Unique among the entries of its kind in the same list, also as text. */
  id: string | number
  /** The `id` gives the author a colour. */
  author?: { id: string; name: string }
  time: Date
  /**
   * The `id` of the element of the comment, for links to it. Unique in the whole page. The element
   * can then take the focus from a link or a script, but not with Tab.
   */
  elementId?: string
  /** Makes the time a link, usually to the comment itself, such as `#note-1`. */
  href?: string
  body: React.ReactNode
  /** Buttons at the end of the header. */
  actions?: React.ReactNode
  /**
   * Draws a ring around the comment, such as one that a link points to. The replies it is in open
   * when it becomes highlighted, and on each click on a link to its `href` or `elementId`.
   */
  highlighted?: boolean
  /** Shown below the comment, with a button that folds them. They can have replies too. */
  replies?: readonly TimelineComment[]
  /** Hides the replies at first, unless one of them is highlighted. */
  defaultFolded?: boolean
}

type TimelineEntry =
  | TimelineComment
  | (Pick<TimelineComment, 'id' | 'author' | 'time'> & {
      kind: 'event'
      /** What happened. It follows the name of the author. */
      text: React.ReactNode
      /** Shown below the text, such as the old and the new value. */
      details?: React.ReactNode
    })

type TimelineFold = {
  /** Shown at the start. */
  first: number
  /** Shown at the end. */
  last: number
}

interface TimelineProps extends LoadState, React.ComponentPropsWithRef<'div'> {
  /** Accessible name of the list, such as "Notes". */
  label: string
  /** Shown in this order. */
  entries: readonly TimelineEntry[]
  /**
   * Hides the middle of a long list of entries behind a button, if that hides at least 3. What is
   * hidden is fixed when the list first shows: later entries are always visible. A `highlighted`
   * comment in the hidden part opens the list.
   */
  foldEntries?: TimelineFold
  /** Does the same in every list of replies. */
  foldReplies?: TimelineFold
  /** Shown when there are no entries, unless they are loading or failed. */
  empty?: React.ReactNode
  /** Always shown below the entries, such as a form for a new comment. */
  children?: React.ReactNode
}

/** Comments and events in one list. */
function Timeline({
  label,
  entries,
  foldEntries,
  foldReplies,
  loading = false,
  error,
  onRetry,
  empty = <EmptyState title="Nothing here yet" />,
  tabIndex = -1,
  className,
  children,
  onFocus,
  onBlur,
  ...props
}: TimelineProps) {
  const focusHandlers = useFocusInside({ onFocus, onBlur })
  const pending = loading && entries.length === 0
  const isEmpty = entries.length === 0 && !loading && !hasContent(error)

  return (
    <div
      data-slot="timeline"
      // Takes the focus when what has it disappears.
      tabIndex={tabIndex}
      className={cn('flex w-full min-w-0 flex-col gap-3 outline-none', className)}
      {...focusHandlers}
      {...props}
    >
      {/* Always there, so that a change is announced. */}
      <output className="sr-only">
        {pending && 'Loading'}
        {isEmpty && 'Empty'}
      </output>
      <LoadError error={error} onRetry={onRetry} />
      {isEmpty && empty}
      {pending && <SkeletonEntries />}
      {entries.length > 0 && (
        <EntryList
          aria-label={label}
          aria-busy={loading}
          entries={entries}
          fold={foldEntries}
          foldReplies={foldReplies}
          level={0}
        />
      )}
      {children}
    </div>
  )
}

interface EntryListProps {
  'aria-label': string
  'aria-busy'?: boolean
  entries: readonly TimelineEntry[]
  fold: TimelineFold | undefined
  foldReplies: TimelineFold | undefined
  /** 0 for the entries, and 1 for the replies to them. */
  level: number
  /** Who the replies answer. */
  author?: TimelineComment['author'] | undefined
}

/** The entries, or the replies to one comment. */
function EntryList({ entries, fold, foldReplies, level, author, ...props }: EntryListProps) {
  const [hidden, setHidden] = React.useState(() => foldedKeys(entries, fold))
  const [clicked, setClicked] = React.useState<string>()
  const clickedItem = React.useRef<HTMLLIElement>(null)
  // Only after the click, and not when the entry comes back later.
  React.useLayoutEffect(() => {
    if (clicked) clickedItem.current?.focus({ preventScroll: true })
  }, [clicked])

  const folded = entries.filter((entry) => hidden.has(entryKey(entry)))
  const comments = folded.filter((entry) => entry.kind === 'comment')
  const [one, many] = level === 0 ? ['entry', 'entries'] : ['reply', 'replies']
  const expand = () => setHidden(new Set())
  if (highlightedPaths(comments).length > 0) expand()

  return (
    <Thread {...props}>
      {entries.map((entry) => {
        const key = entryKey(entry)
        if (hidden.has(key)) {
          return (
            entry === folded[0] && (
              <ThreadItem key="expander">
                <ThreadExpander
                  count={level === 0 ? folded.length : countReplies(comments)}
                  label={(count) => (
                    <>
                      Show {count} more {count === 1 ? one : many}{' '}
                      {author && <span className="sr-only">to {author.name}</span>}
                    </>
                  )}
                  onExpand={() => {
                    expand()
                    setClicked(key)
                  }}
                />
              </ThreadItem>
            )
          )
        }
        return (
          <ThreadItem
            key={key}
            {...(key === clicked && {
              ref: clickedItem,
              tabIndex: -1,
              className:
                'ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-1 focus-visible:outline-ring/50',
            })}
          >
            {entry.kind === 'comment' ? (
              <CommentEntry {...entry} level={level} foldReplies={foldReplies} />
            ) : (
              <TimelineEvent {...entry} />
            )}
          </ThreadItem>
        )
      })}
    </Thread>
  )
}

/** A comment and an event may have the same id. */
function entryKey({ kind, id }: TimelineEntry) {
  return `${kind}-${id}`
}

/** A button for fewer entries would save no space. */
const minFolded = 3

function foldedKeys(entries: readonly TimelineEntry[], fold: TimelineFold | undefined) {
  const middle = fold
    ? entries.filter((_, index) => index >= fold.first && index < entries.length - fold.last)
    : []
  return new Set(middle.length < minFolded ? [] : middle.map(entryKey))
}

/** A comment with its replies. */
function CommentEntry({
  replies = [],
  defaultFolded = false,
  level,
  foldReplies,
  ...comment
}: TimelineComment & Pick<EntryListProps, 'level' | 'foldReplies'>) {
  return (
    <>
      <CommentCard {...comment} />
      {replies.length > 0 && (
        <Replies
          author={comment.author}
          replies={replies}
          defaultFolded={defaultFolded}
          foldReplies={foldReplies}
          level={level + 1}
        />
      )}
    </>
  )
}

function CommentCard({
  author,
  time,
  elementId,
  href,
  body,
  actions,
  highlighted = false,
}: TimelineComment) {
  const tone = author ? (identityIndex(author.id) as IdentityTone) : 'neutral'
  return (
    <Comment
      id={elementId}
      accent={tone}
      highlighted={highlighted}
      aria-label={author?.name ?? (elementId ? 'Comment' : undefined)}
      {...(elementId && {
        tabIndex: -1,
        // Outside the ring of a highlighted comment.
        className:
          'outline-ring outline-offset-4 focus-visible:outline-2 forced-colors:focus-visible:outline-3',
      })}
    >
      <CommentHeader>
        {author && (
          <CommentAuthor
            avatar={<Avatar label={author.name} tone={tone} size="sm" decorative />}
            name={author.name}
          />
        )}
        <CommentMeta>
          <EntryTime time={time} href={href} />
        </CommentMeta>
        {hasContent(actions) && <CommentAction>{actions}</CommentAction>}
      </CommentHeader>
      <CommentBody className="wrap-anywhere">{body}</CommentBody>
    </Comment>
  )
}

/** Deeper replies are not indented further, so that they stay readable on a phone. */
const maxIndent = 4

interface RepliesProps extends Pick<EntryListProps, 'level' | 'foldReplies'> {
  author: TimelineComment['author'] | undefined
  replies: readonly TimelineComment[]
  defaultFolded: boolean
}

function Replies({ author, replies, defaultFolded, level, foldReplies }: RepliesProps) {
  const id = React.useId()
  const highlighted = highlightedPaths(replies)
  const [open, setOpen] = React.useState(!defaultFolded || highlighted.length > 0)
  const [seen, setSeen] = React.useState(highlighted)
  if (highlighted.join() !== seen.join()) {
    setSeen(highlighted)
    if (highlighted.some((path) => !seen.includes(path))) setOpen(true)
  }
  const toggle = React.useRef<HTMLButtonElement>(null)
  // As text, so that the effect runs only for other links.
  const targets = JSON.stringify(open ? [] : highlightedTargets(replies))
  React.useEffect(() => {
    const page = toggle.current?.ownerDocument
    const comments: LinkTarget[] = JSON.parse(targets)
    if (!page || comments.length === 0) return
    const openForLink = (event: MouseEvent) => {
      const href = followedLink(event, event.composedPath())?.getAttribute('href')
      const address = href != null && comparableAddress(href, page.baseURI)
      if (!address) return
      const isHere = comments.some(
        ({ href, elementId }) =>
          (href && comparableAddress(href, page.baseURI) === address) ||
          (elementId &&
            comparableAddress(`#${elementId.replaceAll('%', '%25')}`, page.URL) === address),
      )
      // Before the browser looks for the comment to scroll to, and before a router acts.
      if (isHere) flushSync(() => setOpen(true))
    }
    page.addEventListener('click', openForLink, { capture: true })
    return () => page.removeEventListener('click', openForLink, { capture: true })
  }, [targets])
  const count = countReplies(replies)

  return (
    <>
      <Button
        ref={toggle}
        type="button"
        variant="ghost"
        size="xs"
        className="mt-1 text-muted-foreground"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <ChevronRight
          aria-hidden="true"
          className={cn('transition-transform motion-reduce:transition-none', open && 'rotate-90')}
        />
        <span>
          {count} {count === 1 ? 'reply' : 'replies'}{' '}
          {author && <span className="sr-only">to {author.name}</span>}
        </span>
      </Button>
      {/* Hidden and not removed, so that a form in a reply keeps its text. */}
      <div id={id} hidden={!open} className={cn('mt-2', level <= maxIndent && 'border-l pl-3')}>
        <EntryList
          aria-label={author ? `Replies to ${author.name}` : 'Replies'}
          entries={replies}
          fold={foldReplies}
          foldReplies={foldReplies}
          level={level}
          author={author}
        />
      </div>
    </>
  )
}

function countReplies(replies: readonly TimelineComment[]): number {
  return replies.reduce((sum, reply) => sum + 1 + countReplies(reply.replies ?? []), 0)
}

/** Where the highlighted comments are. An `id` alone is unique only in its own list. */
function highlightedPaths(
  replies: readonly TimelineComment[],
  parents: readonly string[] = [],
): string[] {
  return replies.flatMap((reply) => {
    const path = [...parents, String(reply.id)]
    const nested = highlightedPaths(reply.replies ?? [], path)
    return reply.highlighted ? [JSON.stringify(path), ...nested] : nested
  })
}

type LinkTarget = Pick<TimelineComment, 'href' | 'elementId'>

/** Where links to the highlighted comments lead. */
function highlightedTargets(replies: readonly TimelineComment[]): LinkTarget[] {
  return replies.flatMap(({ highlighted, href, elementId, replies: nested = [] }) => [
    ...(highlighted && (href || elementId) ? [{ href, elementId } as LinkTarget] : []),
    ...highlightedTargets(nested),
  ])
}

function TimelineEvent({ author, time, text, details }: Extract<TimelineEntry, { kind: 'event' }>) {
  return (
    <div
      data-slot="timeline-event"
      // The padding puts the marker below the avatars, and the text below the names.
      className="flex gap-2 py-1 pr-3 pl-3.5 text-sm text-muted-foreground"
    >
      <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center">
        <span className="size-1.5 bg-muted-foreground" />
      </span>
      <div className="min-w-0 flex-1 wrap-anywhere">
        {author && <span className="font-medium text-foreground">{author.name}</span>} {text}{' '}
        <span className="text-xs">
          <EntryTime time={time} />
        </span>
        {hasContent(details) && (
          <div data-slot="timeline-event-details" className="mt-1">
            {details}
          </div>
        )}
      </div>
    </div>
  )
}

const minute = 60_000
const week = 7 * 24 * 60 * minute

function EntryTime({ time, href }: { time: Date; href?: string | undefined }) {
  const timestamp = time.getTime()
  if (Number.isNaN(timestamp)) return null
  const age = Date.now() - timestamp
  // The clock that set the time may be a little ahead of this one.
  const isRecent = age > -5 * minute && age < week
  const text = (
    <time
      dateTime={time.toISOString()}
      title={formatFullDate(time)}
      // A server has another clock, locale and time zone.
      suppressHydrationWarning
    >
      {isRecent ? formatRelativeTime(Math.min(timestamp, Date.now())) : dateFormat.format(time)}
    </time>
  )
  if (!href) return text
  return (
    <a
      href={href}
      className="underline decoration-muted-foreground/40 underline-offset-4 ring-ring/50 transition-colors hover:decoration-current focus-visible:ring-[3px] focus-visible:outline-1 focus-visible:outline-ring/50"
    >
      {text}
    </a>
  )
}

function SkeletonEntries() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      <Skeleton className="h-24" />
      <div className="pl-3.5">
        <Skeleton className="h-5 w-48 max-w-full" />
      </div>
      <Skeleton className="h-24" />
    </div>
  )
}

export { Timeline }
export type { TimelineComment, TimelineEntry, TimelineFold, TimelineProps }
