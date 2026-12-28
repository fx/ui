import { Toast as BaseToast } from '@base-ui/react/toast'
import { X } from 'lucide-react'
import * as React from 'react'
import { actionFocus } from '@/lib/focus'
import { cn } from '@/lib/utils'
import { buttonVariants } from './button'
import { closable } from './overlay'

interface ToastOptions {
  /** Identifies the toast. A toast that is open under the same id is replaced in place. */
  id?: string | undefined
  title?: React.ReactNode
  description?: React.ReactNode
  /** A button. The toast closes after the click, unless `onClick` prevents the event's default. */
  action?:
    | { label: React.ReactNode; onClick: (event: React.MouseEvent<HTMLElement>) => void }
    | undefined
  /** Milliseconds until the toast closes by itself; `0` keeps it open. Default: the `Toaster`'s. */
  timeout?: number | undefined
  /** `high` announces the toast at once, instead of when the screen reader is idle. */
  priority?: 'low' | 'high' | undefined
  onClose?: (() => void) | undefined
}

const manager = BaseToast.createToastManager()

// The manager drops what it gets while no Toaster listens, for example from an effect that runs
// before the Toaster's own, so those toasts wait here.
const waiting = new Map<string, ToastOptions>()
let toasters = 0
// The random part keeps the generated ids apart from those that callers choose.
const idPrefix = `fx-ui-toast-${Math.random().toString(36).slice(2, 8)}`
let lastId = 0

function show(
  id: string,
  { title, description, action, timeout, priority, onClose }: ToastOptions,
) {
  // Names every option, because the manager keeps the old value of those that are missing.
  manager.add({
    id,
    title,
    description,
    timeout,
    priority,
    onClose,
    actionProps: action && {
      children: action.label,
      onClick(event) {
        action.onClick(event)
        if (!event.defaultPrevented) manager.close(id)
      },
    },
  })
}

/** Shows a toast in the mounted `Toaster`, or in the next one to mount, and returns its id. */
function toast(options: string | ToastOptions): string {
  const resolved = typeof options === 'string' ? { title: options } : options
  const id = resolved.id || `${idPrefix}-${++lastId}`
  if (toasters > 0) show(id, resolved)
  else waiting.set(id, resolved)
  return id
}

/** Closes the toast with this id, or every toast. */
toast.close = (id?: string): void => {
  manager.close(id)
  const closed = [...waiting].filter(([key]) => id === undefined || id === key)
  for (const [key] of closed) waiting.delete(key)
  // Last, because a callback may show another toast.
  for (const [, { onClose }] of closed) onClose?.()
}

interface ToasterProps {
  /** Classes for the region that holds the toasts. */
  className?: string | undefined
  /** Milliseconds until a toast closes by itself; `0` keeps it open. Default: 5000. */
  timeout?: number | undefined
  /** How many toasts are visible at once; older ones are hidden. Default: 3. */
  limit?: number | undefined
}

/** Shows the toasts of `toast()`. Mount it once, anywhere in the page. */
function Toaster({ className, timeout, limit }: ToasterProps) {
  // Runs after the effect of the provider inside, which connects it to the manager.
  React.useEffect(() => {
    toasters++
    for (const [id, options] of waiting) show(id, options)
    waiting.clear()
    return () => {
      toasters--
    }
  }, [])

  return (
    <BaseToast.Provider toastManager={manager} timeout={timeout} limit={limit}>
      <BaseToast.Portal>
        <BaseToast.Viewport
          data-slot="toast-viewport"
          className={cn(
            // As tall as the screen, so that it scrolls a taller stack but does not clip a swipe.
            'pointer-events-none fixed inset-x-0 top-0 z-[100] h-dvh overflow-x-hidden overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            'sm:left-auto sm:w-full sm:max-w-[420px]',
            // Safari only scrolls an element that takes the pointer.
            'has-[>[data-scrolls]]:pointer-events-auto',
            className,
          )}
        >
          <Toasts />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  )
}

function Toasts() {
  const { toasts } = BaseToast.useToastManager()
  const listRef = React.useRef<HTMLDivElement>(null)
  const [scrolls, setScrolls] = React.useState(false)

  React.useEffect(() => {
    const list = listRef.current
    const viewport = list?.parentElement
    if (!list || !viewport || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setScrolls(list.offsetHeight > viewport.clientHeight))
    observer.observe(list)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  const items = toasts.map((item) => (
    <BaseToast.Root
      key={item.id}
      data-slot="toast"
      {...closable}
      toast={item}
      // A touch cannot both swipe a toast and scroll the stack.
      swipeDirection={scrolls ? [] : ['up', 'down', 'right']}
      className={cn(
        'pointer-events-auto relative flex min-h-(--close-room) w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-popover-border bg-popover p-3 pe-(--close-room) text-ui text-popover-foreground data-[limited]:hidden',
        actionFocus,
        'transition-all duration-300 motion-reduce:transition-none data-[ending-style]:opacity-0',
        // Enters from the edge of the screen, and leaves to there or where it was swiped.
        'max-sm:data-[starting-style]:-translate-y-full sm:data-[starting-style]:translate-x-full',
        'not-data-[swipe-direction]:max-sm:data-[ending-style]:-translate-y-full',
        'not-data-[swipe-direction]:sm:data-[ending-style]:translate-x-full',
        'data-[swipe-direction=up]:data-[ending-style]:-translate-y-full',
        'data-[swipe-direction=down]:data-[ending-style]:translate-y-full',
        'data-[swipe-direction=right]:data-[ending-style]:translate-x-full',
      )}
    >
      {/* The action moves to its own line when it leaves less than 10rem for the text. */}
      <div
        data-slot="toast-content"
        className="flex min-w-0 grow basis-40 flex-col gap-0.5 wrap-break-word"
      >
        <BaseToast.Title data-slot="toast-title" className="font-semibold" />
        <BaseToast.Description data-slot="toast-description" className="text-muted-foreground" />
      </div>
      <BaseToast.Action
        data-slot="toast-action"
        className={cn(
          buttonVariants({ variant: 'outline', size: 'xs' }),
          'max-w-full shrink-0 whitespace-normal wrap-anywhere',
        )}
      />
      {/* Always visible, so unlike Base UI's default it is never hidden from screen readers. */}
      <BaseToast.Close
        data-slot="toast-close"
        aria-hidden={undefined}
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
          'absolute end-2 top-2 text-muted-foreground',
        )}
      >
        <X className="size-4" />
        <span className="sr-only">Close</span>
      </BaseToast.Close>
    </BaseToast.Root>
  ))

  return (
    <div
      ref={listRef}
      data-slot="toast-list"
      data-scrolls={scrolls ? '' : undefined}
      className="flex flex-col gap-2 p-4 sm:min-h-full sm:justify-end"
    >
      {items}
    </div>
  )
}

export { Toaster, toast }
export type { ToasterProps, ToastOptions }
