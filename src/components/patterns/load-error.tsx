import { CircleAlert } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { LoadState } from './resource'

interface LoadErrorProps {
  error: LoadState['error']
  onRetry: LoadState['onRetry'] | undefined
}

function hasError(error: LoadState['error']): boolean {
  return error !== null && error !== undefined && error !== false
}

/** The error of a `LoadState`, if there is one. Internal: the patterns share it. */
function LoadError({ error, onRetry }: LoadErrorProps) {
  if (!hasError(error)) return null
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
          onClick={(event) => {
            // The button goes with the error, so the pattern around it takes the focus.
            const alert = event.currentTarget.closest('[data-slot=alert]')
            alert?.parentElement?.focus({ preventScroll: true })
            onRetry()
          }}
        >
          Try again
        </Button>
      )}
    </Alert>
  )
}

export { hasError, LoadError }
