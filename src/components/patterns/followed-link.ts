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
 * The absolute address, for comparisons, with a decoded fragment: `#a%2Db` leads to the element
 * `a-b`. What cannot be decoded stays as it is. Undefined if the address is not valid.
 */
function comparableAddress(href: string, base: string): string | undefined {
  let address: URL
  try {
    address = new URL(href, base)
  } catch {
    return undefined
  }
  const { href: whole, hash } = address
  const fragment = hash.replace(/(?:%[\da-f]{2})+/gi, (encoded) => {
    try {
      return decodeURIComponent(encoded)
    } catch {
      return encoded
    }
  })
  return whole.slice(0, whole.length - hash.length) + fragment
}

export { comparableAddress, followedLink }
