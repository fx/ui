import * as React from 'react'

/*
 * The title of a framed group. It stands in the flow of the group until a measurement shows that it
 * fits into the top line of the frame. Then it gets `data-on-frame`, for which the styles of webtui
 * in `globals.css` set it there.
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
  const body = bodyOf(title, framed)

  // In the next frame, because moving the title changes the sizes that are being reported.
  const resizes = new ResizeObserver(() => placeSoon(title))
  // Reports the size of each element at once, and again whenever it changes.
  const watchSizes = () => {
    resizes.disconnect()
    for (const element of [framed, title, ...(body?.children ?? [])]) resizes.observe(element)
  }
  // None of these has to change a size: another text, another look of the frame, another theme.
  const changes = new MutationObserver((records) => {
    if (records.some(({ type }) => type === 'childList')) watchSizes()
    placeSoon(title)
  })
  changes.observe(body ?? title, { childList: true, subtree: true, characterData: true })
  changes.observe(framed, { attributeFilter: ['class', 'style'] })
  // Its colour is that of the title too.
  const header = title.closest('[data-frame-header]')
  if (header && framed.contains(header)) {
    changes.observe(header, { attributeFilter: ['class', 'style'] })
  }
  changes.observe(title.ownerDocument.documentElement, { attributeFilter: ['data-fx-theme'] })
  watchSizes()
  // Before the first paint, together with all titles that appear at the same time.
  waiting.add(title)
  queueMicrotask(placeWaiting)
  return () => {
    waiting.delete(title)
    changes.disconnect()
    resizes.disconnect()
  }
}

/** What the title stands in, if nothing comes before it there. */
function frameOf(title: HTMLElement): HTMLElement | null {
  let box = title
  while (!box.previousElementSibling && box.parentElement) {
    box = box.parentElement
    if (box.matches('[data-frame]')) return box
    if (!box.matches('[data-frame-header], [data-frame-body]')) return null
  }
  return null
}

function bodyOf(title: HTMLElement, framed: HTMLElement): HTMLElement | null {
  const body = title.closest<HTMLElement>('[data-frame-body]')
  return body && framed.contains(body) ? body : null
}

const waiting = new Set<HTMLElement>()

function placeSoon(title: HTMLElement) {
  if (waiting.size === 0) requestAnimationFrame(placeWaiting)
  waiting.add(title)
}

/**
 * Tries all waiting titles on their frames, always in the same way, so that the result does not
 * depend on where they were before. Writes and reads take turns for all of them at once, because
 * each read after a write makes the browser lay out the page again.
 */
function placeWaiting() {
  const frames = [...waiting].map((title) => {
    const framed = frameOf(title)
    // Content that is scrolled does not fit, and a trial would lose its position.
    const free = framed && !bodyOf(title, framed)?.scrollTop
    return [title, free ? framed : null] as const
  })
  waiting.clear()
  let placed: [title: HTMLElement, framed: HTMLElement][] = []
  for (const [title, framed] of frames) {
    title.toggleAttribute('data-on-frame', framed !== null)
    if (framed) placed.push([title, framed])
  }

  // Makes up for a padding that is not the one of the library.
  const offsets = placed.map(([title, framed]) => (isRaised(title) ? distance(title, framed) : 0))
  placed.forEach(([title], index) => {
    const off = offsets[index] ?? 0
    if (Math.abs(off) <= 0.5) return
    const shift = Number.parseFloat(title.style.getPropertyValue('--title-shift')) || 0
    title.style.setProperty('--title-shift', `${shift + off}px`)
  })

  // A title that goes back takes room, which can make the content of another frame scroll.
  let before: number
  do {
    before = placed.length
    const fitting = placed.map(([title, framed]) => fits(title, framed))
    placed = placed.filter(([title], index) => {
      if (!fitting[index]) title.removeAttribute('data-on-frame')
      return fitting[index]
    })
  } while (placed.length < before)
}

/** Whether the styles put the title on the frame. Those of flat do not. */
const isRaised = (title: HTMLElement) => Number.parseFloat(getComputedStyle(title).marginTop) < 0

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

function fits(title: HTMLElement, framed: HTMLElement): boolean {
  if (!isRaised(title)) return false
  // Another line than the one that the title covers, or none.
  if (framed.clientTop !== 1) return false
  // The caller has set the margin of the title.
  if (Math.abs(distance(title, framed)) > 1) return false
  if (title.offsetHeight > lineHeight(title) * 1.5) return false
  // Neither may text be cut off: an ellipsis, or lines below the first.
  if (title.scrollWidth > title.clientWidth + 1) return false
  if (title.scrollHeight > title.clientHeight + lineHeight(title) / 2) return false
  // Something of the line has to stay on both sides.
  const [inner, outer] = [title.getBoundingClientRect(), framed.getBoundingClientRect()]
  const sides = [inner.left - outer.left, outer.right - inner.right]
  if (Math.min(...sides) < 4 || Math.max(...sides) < 24) return false
  // Only an opaque colour covers the line. Browsers write `rgba()` or a slash for any other.
  const { backgroundColor, backgroundImage } = getComputedStyle(framed)
  if (/^(rgba|transparent)|\//.test(backgroundColor) || backgroundImage !== 'none') return false
  // A header with a colour of its own would put that over the line.
  if (getComputedStyle(title).backgroundColor !== backgroundColor) return false
  // Content that scrolls would pass over the frame.
  const body = bodyOf(title, framed)
  if (
    body &&
    (body.scrollHeight > body.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1)
  ) {
    return false
  }
  return !isCut(inner.top + 2, title)
}

/**
 * Whether something around the title cuts off what is at `top`. It counts where that is before any
 * scrolling, so that a title does not move when it is scrolled past an edge. Only a change of the
 * frame, the title or the content measures again, not one of the styles further out.
 */
function isCut(top: number, title: HTMLElement): boolean {
  const { body, documentElement } = title.ownerDocument
  for (let box = title.parentElement; box && box !== body; box = box.parentElement) {
    const { overflowY, position } = getComputedStyle(box)
    // The same as adding the scrolled distance to `top`.
    const start = box.getBoundingClientRect().top + box.clientTop - box.scrollTop
    if (overflowY !== 'visible' && top < start) return true
    if (position === 'fixed') return top < 0
  }
  return top < documentElement.getBoundingClientRect().top
}
