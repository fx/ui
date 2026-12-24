import { CircleAlert } from 'lucide-react'
import type * as React from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { LoadState } from './resource'

interface LoadErrorProps {
  error: LoadState['error']
  onRetry: LoadState['onRetry'] | undefined
}

/** Whether React draws anything for it. */
function hasContent(node: React.ReactNode): boolean {
  return node !== null && node !== undefined && node !== '' && typeof node !== 'boolean'
}

/** The error of a `LoadState`, if there is one. Internal: the patterns share it. */
function LoadError({ error, onRetry }: LoadErrorProps) {
  if (!hasContent(error)) return null
  return (
    <Alert variant="destructive">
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
