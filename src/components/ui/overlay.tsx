// Internal parts that the popups share: portals, scrolling and the close button.
import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import * as React from 'react'
import { insetFocus } from '@/lib/focus'
import { frameBody } from '@/lib/framed-title'
import { cn } from '@/lib/utils'
import { buttonVariants } from './button'

/**
 * For the portal of a positioned popup: it covers the viewport and lets the mouse through, except on
 * the popup itself. Base UI puts the portal of a nested popup directly in that of its parent, whose
 * child rule would make it catch the mouse everywhere, hence the `!`.
 */
const portalClasses = 'fixed inset-0 z-[60] pointer-events-none! [&>*]:pointer-events-auto'

/**
 * For the arrow of a popup that is `relative` and has room for 6px beside it: a square on its corner
 * whose outer half continues the edge. Needs a fill and the colour of the edge.
 */
const popupArrow =
  'size-2 rotate-45 data-[side=bottom]:-top-[5px] data-[side=bottom]:border-t data-[side=bottom]:border-l data-[side=top]:-bottom-[5px] data-[side=top]:border-r data-[side=top]:border-b data-[side=left]:-right-[5px] data-[side=left]:border-t data-[side=left]:border-r data-[side=right]:-left-[5px] data-[side=right]:border-b data-[side=right]:border-l'

/**
 * For a popup that takes the focus itself. Two pixels, as its edge can have the colour of the focus
 * already.
 */
const popupFocus =
  'outline-ring -outline-offset-2 focus-visible:outline-2 forced-colors:focus-visible:outline-3 forced-colors:focus-visible:-outline-offset-3'

type InitialFocus = React.ComponentPropsWithRef<typeof BaseDialog.Popup>['initialFocus']

// Rounding can make content that fits measure one pixel taller than its container.
function overflows(element: HTMLElement) {
  return element.scrollHeight > element.clientHeight + 1
}

/**
 * The ref for a `ScrollRegion` and the `initialFocus` for its popup: content that overflows takes
 * the initial focus, so that the popup opens at its beginning. A given `initialFocus` wins.
 */
function useScrollRegion(initialFocus: InitialFocus) {
  const ref = React.useRef<HTMLDivElement>(null)

  const focusOverflowingRegion: InitialFocus = (interaction) => {
    const region = ref.current
    // On touch, focusing an input would open the virtual keyboard. Null is the default focus.
    if (!region || (interaction !== 'touch' && !overflows(region))) return null
    // An autofocused child keeps the focus, so scrolling to the top would move it out of view.
    const { activeElement } = region.ownerDocument
    if (activeElement !== region && region.contains(activeElement)) return null
    // A popup that stayed mounted would otherwise reopen where it was last scrolled to.
    region.scrollTop = 0
    return region
  }

  return { ref, initialFocus: initialFocus === undefined ? focusOverflowingRegion : initialFocus }
}

/**
 * Makes a `ScrollRegion` fill its popup and take over the grid or flex layout that `className`
 * configures there, except for the implicit rows: those of the popup are set to limit the height
 * of the region.
 */
const inheritedLayout =
  'col-span-full row-span-full place-self-stretch auto-rows-auto! gap-[inherit] [display:inherit] [flex-flow:inherit] [grid:inherit] [place-content:inherit] [place-items:inherit]'

interface ScrollRegionProps extends React.ComponentPropsWithRef<'div'> {
  ref: React.RefObject<HTMLDivElement | null>
  /** Puts the region in the tab order while it overflows, to scroll it after the focus has left. */
  tabbable?: boolean
}

/**
 * Scrolls the content while the controls next to it stay in place. It must not be positioned:
 * absolute descendants and local popups are placed against the popup, so the region does not clip
 * them. The 3px of padding leave room for focus outlines. `globals.css` sets the overflow, because a
 * title in the frame of the popup is outside the region.
 */
function ScrollRegion({ ref, tabbable = false, className, ...props }: ScrollRegionProps) {
  React.useEffect(() => {
    const region = ref.current
    if (!tabbable || !region || typeof ResizeObserver === 'undefined') return
    const resizes = new ResizeObserver(() => {
      region.tabIndex = overflows(region) ? 0 : -1
    })
    // Reports the size of each element at once, and again whenever it changes.
    const update = () => {
      resizes.disconnect()
      for (const element of [region, ...region.children]) resizes.observe(element)
    }
    // The content can change without a render or a resize of what is observed here.
    const changes = new MutationObserver(update)
    changes.observe(region, { childList: true, subtree: true, characterData: true })
    update()
    return () => {
      changes.disconnect()
      resizes.disconnect()
    }
  }, [ref, tabbable])

  return (
    <div
      ref={ref}
      tabIndex={-1}
      {...frameBody}
      className={cn('-m-[3px] min-h-0 flex-1 p-[3px]', insetFocus, className)}
      {...props}
    />
  )
}

/** For a popup with a close button in its corner: `globals.css` keeps the content clear of it. */
const closable = { 'data-closable': '' }

/** Icon button in the top corner of the popup, at the end of the line. Opaque, because content scrolls beneath it. */
function OverlayCloseButton({
  className,
  ...props
}: {
  'data-slot': string
  /** Has to set the background where the parent is not the popup. */
  className?: string
}) {
  return (
    <BaseDialog.Close
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
        'absolute end-2 top-2 bg-inherit text-muted-foreground',
        className,
      )}
      {...props}
    >
      <X className="size-4" />
      <span className="sr-only">Close</span>
    </BaseDialog.Close>
  )
}

export {
  closable,
  inheritedLayout,
  OverlayCloseButton,
  popupArrow,
  popupFocus,
  portalClasses,
  ScrollRegion,
  useScrollRegion,
}
