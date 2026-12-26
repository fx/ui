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
 * The absolute address, for comparisons, with the fragment decoded as browsers do: `#a%2Db` leads to
 * the element `a-b`. Undefined if the address is not valid.
 */
function comparableAddress(href: string, base: string): string | undefined {
  let address: URL
  try {
    address = new URL(href, base)
  } catch {
    return undefined
  }
  const { href: whole, hash } = address
  // The hash is ASCII, so each character is a byte.
  const bytes = hash.replace(/%([\da-f]{2})/gi, (_, byte) =>
    String.fromCharCode(Number.parseInt(byte, 16)),
  )
  const fragment = new TextDecoder().decode(Uint8Array.from(bytes, (byte) => byte.charCodeAt(0)))
  return whole.slice(0, whole.length - hash.length) + fragment
}

export { comparableAddress, followedLink }
