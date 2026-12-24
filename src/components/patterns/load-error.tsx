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

/** A `ref`. When the button goes while it has the focus, the pattern around it takes the focus. */
function handOnFocus(button: HTMLButtonElement) {
  // React calls this before it removes the button, so the focus is still there.
  return () => {
    // The document or the shadow root that the button is in.
    const { activeElement } = button.getRootNode() as Document | ShadowRoot
    if (activeElement === button)
      button.parentElement?.closest<HTMLElement>('[tabindex]')?.focus({ preventScroll: true })
  }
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
          ref={handOnFocus}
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

export { hasError, LoadError }
