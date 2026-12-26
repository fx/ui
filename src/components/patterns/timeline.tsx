import { ChevronRight } from 'lucide-react'
import * as React from 'react'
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
import { Thread, ThreadItem } from '@/components/ui/thread'
import { type IdentityTone, identityIndex } from '@/lib/identity'
import { cn, formatFullDate, formatRelativeTime } from '@/lib/utils'
import { EmptyState } from './empty-state'
import { useFocusInside } from './focus'
import { hasContent, LoadError } from './load-error'
import { dateFormat, type LoadState } from './resource'

type TimelineComment = {
  kind: 'comment'
  /** Unique among the entries of its kind in the same list, also as text. */
  id: string | number
  /** The `id` gives the author a colour. */
  author?: { id: string; name: string }
  time: Date
  body: React.ReactNode
  /** Buttons at the end of the header. */
  actions?: React.ReactNode
  /** Draws a ring around the comment, such as one that a link points to. */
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

interface TimelineProps extends LoadState, React.ComponentPropsWithRef<'div'> {
  /** Accessible name of the list, such as "Notes". */
  label: string
  /** Shown in this order. */
  entries: readonly TimelineEntry[]
  /** Shown when there are no entries, unless they are loading or failed. */
  empty?: React.ReactNode
  /** Always shown below the entries, such as a form for a new comment. */
  children?: React.ReactNode
}

/** Comments and events in one list. */
function Timeline({
  label,
  entries,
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
        <Thread aria-label={label} aria-busy={loading}>
          {entries.map((entry) => (
            // A comment and an event may have the same id.
            <ThreadItem key={`${entry.kind}-${entry.id}`}>
              {entry.kind === 'comment' ? (
                <CommentEntry {...entry} />
              ) : (
                <TimelineEvent {...entry} />
              )}
            </ThreadItem>
          ))}
        </Thread>
      )}
      {children}
    </div>
  )
}

/** A comment with its replies. The `level` is 0 for one that is no reply. */
function CommentEntry({
  replies = [],
  defaultFolded = false,
  level = 0,
  ...comment
}: TimelineComment & { level?: number }) {
  return (
    <>
      <CommentCard {...comment} />
      {replies.length > 0 && (
        <Replies
          author={comment.author}
          replies={replies}
          defaultFolded={defaultFolded}
          level={level + 1}
        />
      )}
    </>
  )
}

function CommentCard({ author, time, body, actions, highlighted = false }: TimelineComment) {
  const tone = author ? (identityIndex(author.id) as IdentityTone) : 'neutral'
  return (
    <Comment accent={tone} highlighted={highlighted} aria-label={author?.name}>
      <CommentHeader>
        {author && (
          <CommentAuthor
            avatar={<Avatar label={author.name} tone={tone} size="sm" decorative />}
            name={author.name}
          />
        )}
        <CommentMeta>
          <EntryTime time={time} />
        </CommentMeta>
        {hasContent(actions) && <CommentAction>{actions}</CommentAction>}
      </CommentHeader>
      <CommentBody className="wrap-anywhere">{body}</CommentBody>
    </Comment>
  )
}

/** Deeper replies are not indented further, so that they stay readable on a phone. */
const maxIndent = 4

interface RepliesProps {
  author: TimelineComment['author'] | undefined
  replies: readonly TimelineComment[]
  defaultFolded: boolean
  level: number
}

function Replies({ author, replies, defaultFolded, level }: RepliesProps) {
  const id = React.useId()
  const highlighted = highlightedPaths(replies)
  const [open, setOpen] = React.useState(!defaultFolded || highlighted.length > 0)
  const [seen, setSeen] = React.useState(highlighted)
  if (highlighted.join() !== seen.join()) {
    setSeen(highlighted)
    if (highlighted.some((path) => !seen.includes(path))) setOpen(true)
  }
  const count = countReplies(replies)

  return (
    <>
      <Button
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
        <Thread aria-label={author ? `Replies to ${author.name}` : 'Replies'}>
          {replies.map((reply) => (
            <ThreadItem key={reply.id}>
              <CommentEntry {...reply} level={level} />
            </ThreadItem>
          ))}
        </Thread>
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

function EntryTime({ time }: { time: Date }) {
  const timestamp = time.getTime()
  if (Number.isNaN(timestamp)) return null
  const age = Date.now() - timestamp
  // The clock that set the time may be a little ahead of this one.
  const isRecent = age > -5 * minute && age < week
  return (
    <time
      dateTime={time.toISOString()}
      title={formatFullDate(time)}
      // A server has another clock, locale and time zone.
      suppressHydrationWarning
    >
      {isRecent ? formatRelativeTime(Math.min(timestamp, Date.now())) : dateFormat.format(time)}
    </time>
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
export type { TimelineComment, TimelineEntry, TimelineProps }
