/** A `ref`. When the element goes while it has the focus, the pattern around it takes the focus. */
function handOnFocus(element: HTMLElement | null) {
  const root = element?.parentElement?.closest<HTMLElement>('[tabindex]')
  // React calls this before it removes the element, so the focus is still there.
  return () => {
    if (element?.contains(document.activeElement)) root?.focus({ preventScroll: true })
  }
}

export { handOnFocus }
