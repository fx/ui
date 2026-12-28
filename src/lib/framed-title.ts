import * as React from 'react'

/*
 * The title of a framed group. In webtui the styles in `globals.css` set it into the top line of the
 * frame, if these attributes lead to it and nothing stands before it. A title that does not fit
 * there gets `data-in-flow`, which puts it into the frame, above the content.
 */

/** For the element with the frame. */
export const frame = { 'data-frame': '' }
/** For what holds the title and stands first in the frame. */
export const frameHeader = { 'data-frame-header': '' }
/** For what scrolls the content of the frame. */
export const frameBody = { 'data-frame-body': '' }

/** The attribute and the ref of the title. */
export function useFramedTitle(ref: React.Ref<HTMLElement> | undefined) {
  const watched = React.useCallback(
    (title: HTMLElement | null) => {
      if (!title) return
      const stop = watch(title)
      const clean = typeof ref === 'function' ? ref(title) : undefined
      if (ref && typeof ref === 'object') ref.current = title
      return () => {
        stop()
        if (typeof clean === 'function') clean()
        else if (typeof ref === 'function') ref(null)
        else if (ref) ref.current = null
      }
    },
    [ref],
  )
  return { 'data-frame-title': '', ref: watched }
}

function watch(title: HTMLElement): () => void {
  const framed = title.closest<HTMLElement>('[data-frame]')
  if (!framed || typeof ResizeObserver === 'undefined') return () => {}
  const closest = title.closest<HTMLElement>('[data-frame-body]')
  const body = closest && framed.contains(closest) ? closest : null

  let frameRequest = 0
  // In the next frame, because moving the title changes the sizes that are being reported.
  const resizes = new ResizeObserver(() => {
    cancelAnimationFrame(frameRequest)
    frameRequest = requestAnimationFrame(() => place(title, framed, body))
  })
  // Reports the size of each element at once, and again whenever it changes.
  const update = () => {
    resizes.disconnect()
    for (const element of [framed, title, ...(body?.children ?? [])]) resizes.observe(element)
  }
  // A title in the flow can get another text without another size.
  const changes = new MutationObserver(update)
  changes.observe(body ?? title, { childList: true, subtree: true, characterData: true })
  place(title, framed, body)
  update()
  return () => {
    cancelAnimationFrame(frameRequest)
    changes.disconnect()
    resizes.disconnect()
  }
}

/**
 * Tries the title on the frame, always in the same way, so that the result does not depend on where
 * it was before.
 */
function place(title: HTMLElement, framed: HTMLElement, body: HTMLElement | null) {
  if (title.hasAttribute('data-in-flow')) title.removeAttribute('data-in-flow')
  // Without the negative margin, the styles do not put it on the frame, as in flat.
  if (!(Number.parseFloat(getComputedStyle(title).marginTop) < 0)) return
  alignWithFrame(title, framed)
  if (!fits(title, framed, body)) title.setAttribute('data-in-flow', '')
}

function lineHeight(title: HTMLElement): number {
  const { lineHeight, fontSize } = getComputedStyle(title)
  // "normal" has no length.
  return Number.parseFloat(lineHeight) || Number.parseFloat(fontSize) * 1.2
}

/** Below 1 while a popup grows to its size. */
const scaleOf = (element: HTMLElement) =>
  element.getBoundingClientRect().width / element.offsetWidth || 1

/** How far the middle of the first line is below the frame. */
function distance(title: HTMLElement, framed: HTMLElement): number {
  const top = title.getBoundingClientRect().top - framed.getBoundingClientRect().top
  return top / scaleOf(framed) + lineHeight(title) / 2
}

/** Makes up for a padding that is not the one of the library. */
function alignWithFrame(title: HTMLElement, framed: HTMLElement) {
  const off = distance(title, framed)
  if (Math.abs(off) <= 0.5) return
  const shift = Number.parseFloat(title.style.getPropertyValue('--title-shift')) || 0
  title.style.setProperty('--title-shift', `${shift + off}px`)
}

function fits(title: HTMLElement, framed: HTMLElement, body: HTMLElement | null): boolean {
  // Another line than the one that the title covers, or none.
  if (framed.clientTop !== 1) return false
  // The caller has set the margin of the title.
  if (Math.abs(distance(title, framed)) > 1) return false
  if (title.offsetHeight > lineHeight(title) * 1.5) return false
  // Something of the line has to stay on both sides.
  const [inner, outer] = [title.getBoundingClientRect(), framed.getBoundingClientRect()]
  const sides = [inner.left - outer.left, outer.right - inner.right]
  if (Math.min(...sides) < 4 || Math.max(...sides) < 24) return false
  // Only an opaque colour covers the line. Browsers write `rgba()` or a slash for any other.
  if (/^(rgba|transparent)|\//.test(getComputedStyle(title).backgroundColor)) return false
  if (getComputedStyle(framed).backgroundImage !== 'none') return false
  // Content that scrolls would pass over the frame.
  if (
    body &&
    (body.scrollHeight > body.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1)
  ) {
    return false
  }
  return !isCut(inner.top + 2, framed)
}

/** Whether something cuts off what is at `top`, above the frame, however far it is scrolled. */
function isCut(top: number, framed: HTMLElement): boolean {
  const { body, documentElement } = framed.ownerDocument
  for (let box: HTMLElement | null = framed; box && box !== body; box = box.parentElement) {
    const { overflowY, position } = getComputedStyle(box)
    const start = box.getBoundingClientRect().top + box.clientTop - box.scrollTop
    if (overflowY !== 'visible' && top < start) return true
    if (position === 'fixed') return false
  }
  return top < documentElement.getBoundingClientRect().top
}
