import * as React from 'react'

interface FocusHandlers {
  onFocus?: React.FocusEventHandler<HTMLDivElement> | undefined
  onBlur?: React.FocusEventHandler<HTMLDivElement> | undefined
}

/**
 * Handlers for the root of a pattern, which needs a `tabIndex`. When an update removes the element
 * that has the focus, the root takes it. They see the popups too, as React events leave a portal.
 */
function useFocusInside({ onFocus, onBlur }: FocusHandlers): Required<FocusHandlers> {
  const focused = React.useRef<{ element: Element; root: HTMLElement } | null>(null)

  // After every render, because any of them can remove the element.
  React.useLayoutEffect(() => {
    if (!focused.current || focused.current.element.isConnected) return
    const { root } = focused.current
    focused.current = null
    const { activeElement, body } = root.ownerDocument
    // Only a lost focus, not one that is somewhere else by now.
    if (!activeElement || activeElement === body) root.focus({ preventScroll: true })
  })

  return {
    onFocus: (event) => {
      focused.current = { element: event.target, root: event.currentTarget }
      onFocus?.(event)
    },
    // React does not call this for an element that it removes.
    onBlur: (event) => {
      focused.current = null
      onBlur?.(event)
    },
  }
}

export { useFocusInside }
