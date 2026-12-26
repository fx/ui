type Click = Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>

/** The link that a click opens in this window, else undefined. The path starts at the innermost. */
function followedLink(click: Click, path: readonly EventTarget[]): Element | undefined {
  if (click.button !== 0) return
  if (click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return
  const link = path.find(
    (target): target is Element => target instanceof Element && target.matches('a[href]'),
  )
  if (!link || link.hasAttribute('download')) return
  const targeted = link.matches('[target]')
    ? link
    : link.ownerDocument.querySelector('base[target]')
  return /^(_self)?$/i.test(targeted?.getAttribute('target') ?? '') ? link : undefined
}

/**
 * The absolute address, for comparisons: with a fragment, the query does not matter. Undefined if it
 * is not valid.
 */
function comparableAddress(href: string, base: string): string | undefined {
  try {
    const address = new URL(href, base)
    if (address.hash) address.search = ''
    return address.href
  } catch {
    return undefined
  }
}

export { comparableAddress, followedLink }
