import { CircleAlert } from 'lucide-react'
import type * as React from 'react'
import { Alert, AlertDescription, type AlertProps } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { LoadState } from './resource'

interface LoadErrorProps
  extends Omit<AlertProps, 'children' | 'variant' | 'dangerouslySetInnerHTML'> {
  /** The message. Without one, nothing is drawn. */
  error: React.ReactNode
  /** Adds a "Try again" button. */
  onRetry?: LoadState['onRetry'] | undefined
}

/** Whether React draws anything for it. */
function hasContent(node: React.ReactNode): boolean {
  if (Array.isArray(node)) return node.some(hasContent)
  return node !== null && node !== undefined && node !== '' && typeof node !== 'boolean'
}

/**
 * The error of a part of the page that loads by itself, with a button to try again. The patterns
 * that take `error` and `onRetry` show it themselves. Other props go to the `Alert`.
 */
function LoadError({ error, onRetry, ...props }: LoadErrorProps) {
  if (!hasContent(error)) return null
  return (
    <Alert {...props} variant="destructive">
      <CircleAlert aria-hidden="true" />
      <AlertDescription className="min-w-0 wrap-anywhere">{error}</AlertDescription>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="xs"
          className="col-start-2 mt-2 justify-self-start"
          onClick={() => onRetry()}
        >
          Try again
        </Button>
      )}
    </Alert>
  )
}

export { hasContent, LoadError }
export type { LoadErrorProps }
