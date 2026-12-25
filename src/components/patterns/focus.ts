import * as React from 'react'

interface FocusHandlers {
  onFocus?: React.FocusEventHandler<HTMLDivElement> | undefined
  onBlur?: React.FocusEventHandler<HTMLDivElement> | undefined
}

/**
 * Handlers for the root of a pattern, which needs a `tabIndex`. When the element that has the focus
 * is removed, the root takes it. They see the popups too, as React events leave a portal.
 */
function useFocusInside({ onFocus, onBlur }: FocusHandlers): Required<FocusHandlers> {
  const observer = React.useRef<MutationObserver>(null)
  React.useEffect(() => () => observer.current?.disconnect(), [])

  return {
    onFocus: (event) => {
      const { target, currentTarget: root } = event
      observer.current?.disconnect()
      observer.current = new MutationObserver((_, self) => {
        if (target.isConnected) return
        self.disconnect()
        // A popup that closes returns the focus itself, right after this.
        queueMicrotask(() => {
          const { activeElement, body } = root.ownerDocument
          // Only a lost focus, not one that is somewhere else by now.
          if (!activeElement || activeElement === body) root.focus({ preventScroll: true })
        })
      })
      // All of the document or shadow root, for the popups.
      observer.current.observe(target.getRootNode(), { childList: true, subtree: true })
      onFocus?.(event)
    },
    // React does not call this for an element that it removes.
    onBlur: (event) => {
      observer.current?.disconnect()
      onBlur?.(event)
    },
  }
}

export { useFocusInside }
