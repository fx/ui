import type * as React from 'react'
import { Avatar } from '@/components/ui/avatar'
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

type TimelineEntry = {
  /** Unique among the entries of its kind, also as text. */
  id: string | number
  /** The `id` gives the author a colour. */
  author?: { id: string; name: string }
  time: Date
} & (
  | {
      kind: 'comment'
      body: React.ReactNode
      /** Buttons at the end of the header. */
      actions?: React.ReactNode
      /** Draws a ring around the comment, such as one that a link points to. */
      highlighted?: boolean
    }
  | {
      kind: 'event'
      /** What happened. It follows the name of the author. */
      text: React.ReactNode
    }
)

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
                <TimelineComment {...entry} />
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

type EntryProps<Kind extends TimelineEntry['kind']> = Extract<TimelineEntry, { kind: Kind }>

function TimelineComment({
  author,
  time,
  body,
  actions,
  highlighted = false,
}: EntryProps<'comment'>) {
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

function TimelineEvent({ author, time, text }: EntryProps<'event'>) {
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
export type { TimelineEntry, TimelineProps }
