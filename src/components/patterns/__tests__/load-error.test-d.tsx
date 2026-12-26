import { assertType, describe, it } from 'vitest'
import { LoadError } from '@/index'

describe('LoadError props', () => {
  it('owns the look and the content of the alert', () => {
    assertType(<LoadError error="No connection" onRetry={undefined} className="mt-2" />)
    // @ts-expect-error the error is required
    assertType(<LoadError />)
    // @ts-expect-error it is always destructive
    assertType(<LoadError error="No connection" variant="warning" />)
    // @ts-expect-error the content is `error`
    assertType(<LoadError error="No connection">Other content</LoadError>)
  })
})
