import { type ClassValue, clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * Knows the font sizes in `src/tokens/tokens.ts`. Without them `text-ui` would pass for a colour. A
 * size of the typography plugin, such as `prose-lg`, replaces any other, and the font size with it.
 */
const twMerge = extendTailwindMerge<'prose-size'>({
  extend: {
    theme: { text: ['ui', 'ui-sm', 'entry'] },
    classGroups: { 'prose-size': [{ prose: ['sm', 'base', 'lg', 'xl', '2xl'] }] },
    conflictingClassGroups: { 'prose-size': ['font-size', 'leading'] },
  },
})

/** Joins class names as `clsx` does. Of Tailwind classes that conflict, the last one stays. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const minute = 60_000
const hour = 60 * minute
const day = 24 * hour

/**
 * How far a timestamp in milliseconds is from now, such as "5m ago", "2d ago" or "in 3d". Less than
 * a minute ahead is "now", as clocks differ a little. Without a timestamp, or with 0, "Never".
 */
export function formatRelativeTime(timestampMs: number | null | undefined): string {
  if (!timestampMs) return 'Never'
  const age = Date.now() - timestampMs
  if (age <= -minute) return formatTimeAhead(-age)
  const seconds = Math.floor(age / 1000)
  if (seconds < 5) return 'now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

/** Rounded, so that a time three days ahead is not "in 2d" a moment later. */
function formatTimeAhead(ahead: number): string {
  const minutes = Math.round(ahead / minute)
  if (minutes < 60) return `in ${minutes}m`
  const hours = Math.round(ahead / hour)
  if (hours < 24) return `in ${hours}h`
  return `in ${Math.round(ahead / day)}d`
}

/**
 * The date and time of a timestamp in milliseconds, in US English and the local time zone. Without
 * a timestamp, or with 0, "Never".
 */
export function formatFullTime(timestampMs: number | null | undefined): string {
  if (!timestampMs) return 'Never'
  return formatFullDate(new Date(timestampMs))
}

/** Like `formatFullTime`, but for a date that is always there, zero included. */
export function formatFullDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}
