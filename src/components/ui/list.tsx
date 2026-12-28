// Internal parts that the lists share: the frame around trigger and list, the rows and their boxes.
import { Check } from 'lucide-react'
import * as React from 'react'
import { popupFocus } from './overlay'

/**
 * For the trigger. While the list is at its edge, `useJoinedList` sets `data-joined` on both to the
 * side of the list. The two then share one frame in the colour of the focus, which is in the list.
 */
export const joinedTrigger =
  'data-joined:border-ring data-[joined=bottom]:rounded-b-none data-[joined=top]:rounded-t-none'

/**
 * For the positioner: the list is at least as wide as its trigger, if the screen is. The popup fills it, unless the
 * caller sets a width. `useJoinedList` sets `--list-width`, which follows `--anchor-width`.
 */
export const listPositioner =
  'min-w-[min(var(--available-width),var(--list-width,var(--anchor-width)))]'

/**
 * For the popup. A long label makes the list wider than its trigger, up to 24rem, before it wraps:
 * longer lines are hard to read, even where the screen has room for them.
 * A joined list takes the edge of its trigger. A corner beyond the trigger stays round. The popup
 * shows a focus of its own only while no option is highlighted.
 */
export const listPopup = [
  'relative z-[60] max-h-(--available-height) max-w-[min(var(--available-width),max(var(--list-width,var(--anchor-width)),24rem))] overflow-x-hidden overflow-y-auto rounded-lg border border-popover-border bg-popover p-1 text-ui text-popover-foreground',
  'data-joined:[--popover-border:var(--ring)]',
  'data-[align=center]:mx-auto data-[align=end]:ms-auto',
  'data-[joined=bottom]:rounded-ss-none data-[joined=bottom]:not-data-wider:rounded-se-none',
  'data-[joined=top]:rounded-es-none data-[joined=top]:not-data-wider:rounded-ee-none',
  popupFocus,
  'has-data-highlighted:focus-visible:outline-none',
]

/** The fade of a menu. It must not move or scale, as the list belongs to the edge of its trigger. */
export const listFade =
  'transition-opacity duration-100 motion-reduce:transition-none data-[starting-style]:opacity-0 data-[ending-style]:opacity-0'

/** For an option, with one of `optionSizes`. A word longer than the list breaks, also in bare text. */
export const option =
  "group/option relative flex cursor-default items-center gap-2 rounded-sm wrap-anywhere outline-none select-none data-[highlighted]:bar-highlight forced-colors:data-[highlighted]:outline-solid forced-colors:data-[highlighted]:outline-3 forced-colors:data-[highlighted]:-outline-offset-3 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"

/** The padding of a control leaves room for its edge, which an option does not have. */
export const optionSizes = {
  default: 'px-2 py-[calc(var(--control-pad-md)+1px)] text-ui',
  xs: 'px-1.5 py-[calc(var(--control-pad-xs)+1px)] text-ui-sm',
}

export const listLabel = 'px-2 py-1 text-ui-sm font-medium wrap-anywhere text-muted-foreground'

export const listSeparator = '-mx-1 my-1 h-px bg-border'

/**
 * The box of an option in a list that takes several, drawn from the state that Base UI puts on the
 * option. Only the option has a role and takes the click.
 */
export function OptionBox() {
  return (
    <span
      aria-hidden="true"
      data-slot="option-box"
      className="flex size-4 shrink-0 items-center justify-center rounded-sm border border-input bg-field text-primary-foreground group-data-[checked]/option:border-primary group-data-[checked]/option:bg-primary group-data-[selected]/option:border-primary group-data-[selected]/option:bg-primary"
    >
      <Check className="invisible size-3.5 group-data-[checked]/option:visible group-data-[selected]/option:visible" />
    </span>
  )
}

/** The trigger of an open list. Base UI links it to the popup, or to the list in the popup. */
function findTrigger(positioner: HTMLElement): HTMLElement | undefined {
  const root = positioner.ownerDocument
  for (const trigger of root.querySelectorAll<HTMLElement>('[aria-expanded=true][aria-controls]')) {
    const list = root.getElementById(trigger.getAttribute('aria-controls') ?? '')
    if (list && positioner.contains(list) && !positioner.contains(trigger))
      return trigger.closest<HTMLElement>('[data-slot=combobox-anchor]') ?? trigger
  }
  return undefined
}

/** Whether the element shows text. A text for screen readers only is at most 1px wide. */
function showsText(element: HTMLElement): boolean {
  const texts = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  while (texts.nextNode()) {
    const { data, parentElement } = texts.currentNode as Text
    if (data.trim() && (parentElement?.offsetWidth ?? 0) > 1) return true
  }
  return false
}

/**
 * Whether the trigger is an icon, whose list stands apart. Missing text alone does not tell: a text
 * field, or the part that shows the value, joins its list also while it is empty. A value that is
 * hidden does not, nor one out of the flow, which is for screen readers only.
 */
function isIcon(trigger: HTMLElement): boolean {
  if (showsText(trigger)) return false
  const parts = trigger.querySelectorAll(
    'input, [data-slot=select-value], [data-slot=combobox-value]',
  )
  return [...parts].every(
    (part) => part.getClientRects().length === 0 || getComputedStyle(part).position === 'absolute',
  )
}

/** The popup in its positioner, where Base UI can put guards for the focus before it. */
function findPopup(positioner: HTMLElement): HTMLElement | undefined {
  const popup = positioner.querySelector(':scope > :not([data-base-ui-focus-guard])')
  return popup instanceof HTMLElement ? popup : undefined
}

/**
 * Whether the caller made the popup narrower than the trigger. A list that has yet to follow a
 * trigger that grew is not: it still fills its positioner.
 */
function isNarrower(positioner: HTMLElement, popup: HTMLElement, trigger: HTMLElement): boolean {
  return popup.offsetWidth < Math.min(trigger.offsetWidth, positioner.offsetWidth) - 1
}

/**
 * Whether the list is above or below the trigger with the same start edge. The distance between the
 * two does not count, as it depends on the answer.
 */
function isAligned(positioner: HTMLElement, popup: HTMLElement, trigger: HTMLElement): boolean {
  const { side } = positioner.dataset
  if (side !== 'top' && side !== 'bottom') return false
  const anchor = trigger.getBoundingClientRect()
  // Not the box of the popup itself, which a transition may scale.
  const left = positioner.getBoundingClientRect().left + popup.offsetLeft
  const shift =
    getComputedStyle(positioner).direction === 'rtl'
      ? left + popup.offsetWidth - anchor.right
      : left - anchor.left
  // Base UI rounds to whole pixels.
  return Math.abs(shift) <= 1
}

/** The side of the trigger that the list touches. */
function touchedSide(positioner: HTMLElement, trigger: HTMLElement) {
  const { side } = positioner.dataset
  const anchor = trigger.getBoundingClientRect()
  const box = positioner.getBoundingClientRect()
  const gap = side === 'bottom' ? box.top - anchor.bottom : anchor.top - box.bottom
  return gap <= 0 && gap >= -2 ? side : undefined
}

/** A joined list lies on the edge of the trigger, so that there is one line between them. */
const offsetFor = (joining: boolean) => (joining ? -1 : 4)

interface JoinedListOptions {
  /** False for a placement that the caller chose. */
  joined?: boolean
}

/**
 * Joins a list with its trigger into one frame, for as long as they are really next to each other
 * with the same start edge: the viewport can move the list to the other side or along the trigger. A
 * list that the caller made narrower than the trigger stands apart.
 * Takes the place of `ref` and `sideOffset` of the positioner, and marks trigger and popup with
 * `data-joined`.
 */
export function useJoinedList({ joined = true }: JoinedListOptions = {}) {
  const positionerRef = React.useRef<HTMLElement>(null)
  const [knownOffset, setKnownOffset] = React.useState<number>()

  const joins = React.useCallback(
    (positioner: HTMLElement | null) => {
      const trigger = positioner ? findTrigger(positioner) : undefined
      if (!joined || !positioner || !trigger) return joined
      const popup = findPopup(positioner)
      if (popup && isNarrower(positioner, popup, trigger)) return false
      return !isIcon(trigger)
    },
    [joined],
  )

  const ref = React.useCallback(
    (positioner: HTMLElement | null) => {
      if (!positioner) return
      positionerRef.current = positioner
      let popup: HTMLElement | undefined
      let trigger: HTMLElement | undefined
      let wasOpen = false
      let frame = 0

      // A choice can change the text and so the width of the trigger. Base UI notices in a resize
      // observer, where a list that takes the new width at once would end in an error event.
      const followWidth = (open: boolean) => {
        const setWidth = () => {
          const width = positioner.style.getPropertyValue('--anchor-width')
          if (width !== positioner.style.getPropertyValue('--list-width'))
            positioner.style.setProperty('--list-width', width)
        }
        cancelAnimationFrame(frame)
        if (open && wasOpen) frame = requestAnimationFrame(setWidth)
        else if (open) setWidth()
        wasOpen = open
      }

      const sizes =
        typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => update())

      // A `render` of the caller can replace the element of the popup while it is open.
      const followPopup = () => {
        const next = findPopup(positioner)
        if (next === popup) return
        if (popup) {
          sizes?.unobserve(popup)
          popup.removeAttribute('data-joined')
          popup.removeAttribute('data-wider')
        }
        popup = next
        if (popup) sizes?.observe(popup)
      }

      const update = () => {
        followPopup()
        const open = positioner.hasAttribute('data-open')
        followWidth(open)
        const next = open && popup ? findTrigger(positioner) : undefined
        if (next !== trigger) {
          trigger?.removeAttribute('data-joined')
          trigger = next
        }
        // A closing list keeps its look while it fades.
        if (!trigger || !popup) return
        // Until Base UI has a place for the list, it is transparent in a corner of the screen.
        const placed = positioner.style.opacity !== '0'
        const joining = joins(positioner) && (!placed || isAligned(positioner, popup, trigger))
        // Base UI computes the place again when the number changes.
        setKnownOffset(offsetFor(joining))
        const side = joining ? touchedSide(positioner, trigger) : undefined
        for (const part of [trigger, popup]) {
          if (side) part.dataset.joined = side
          else delete part.dataset.joined
        }
        popup.toggleAttribute('data-wider', popup.offsetWidth > trigger.offsetWidth + 1)
      }

      // Base UI writes each new place into these, and the size of the trigger. The callback runs before
      // the next paint.
      const places = new MutationObserver(update)
      places.observe(positioner, {
        childList: true,
        attributeFilter: ['style', 'data-side', 'data-open', 'data-closed'],
      })
      update()
      return () => {
        cancelAnimationFrame(frame)
        places.disconnect()
        sizes?.disconnect()
        trigger?.removeAttribute('data-joined')
        positionerRef.current = null
      }
    },
    [joins],
  )

  // The first place of an opening list comes before there is a number.
  const sideOffset = knownOffset ?? (() => offsetFor(joins(positionerRef.current)))

  return { ref, sideOffset }
}
