import * as React from 'react'
import { hasContent } from './load-error'
import type { LoadState } from './resource'

interface OutdatedState extends Pick<LoadState, 'loading' | 'error'> {
  items: readonly unknown[]
  outdated: boolean
}

/** The sign for items of an earlier view: a class for the content, and a text to announce. */
function useOutdated({ items, outdated, loading, error }: OutdatedState) {
  const active = Boolean(loading) && outdated && items.length > 0
  const [sign, setSign] = React.useState<'shown' | 'ended'>()

  // Before anything is drawn, so that new items are never dimmed.
  if (sign === 'ended' && loading) setSign(undefined)
  if (sign === 'shown' && !active) {
    // The error is announced by itself.
    const isCurrent = !loading && !outdated && !hasContent(error)
    setSign(isCurrent ? 'ended' : undefined)
  }

  React.useEffect(() => {
    if (!active) return
    // A fast answer needs no sign.
    const timer = setTimeout(() => setSign('shown'), 300)
    return () => clearTimeout(timer)
  }, [active])

  return {
    dimmed: sign === 'shown' && 'opacity-60 transition-opacity motion-reduce:transition-none',
    message: sign && { shown: 'Showing earlier results', ended: 'Showing current results' }[sign],
  }
}

export { useOutdated }
