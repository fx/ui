import { assertType, describe, it } from 'vitest'
import type { TimelineEntry } from '@/index'

describe('TimelineEntry', () => {
  // Only a type alias can be read as a record, not an interface.
  it('fits where any plain object does', () => {
    const entries: TimelineEntry[] = []
    assertType<readonly Record<string, unknown>[]>(entries)
  })
})
