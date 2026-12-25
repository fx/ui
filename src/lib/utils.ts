import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Joins class names as `clsx` does. Of Tailwind classes that conflict, the last one stays. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * The time since a timestamp in milliseconds, such as "5m ago" or "2d ago". Without a timestamp, or
 * with 0, "Never".
 */
export function formatRelativeTime(timestampMs: number | null | undefined): string {
  if (!timestampMs) return 'Never'
  const seconds = Math.floor((Date.now() - timestampMs) / 1000)
  if (seconds < 5) return 'now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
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
