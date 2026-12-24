import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import * as React from 'react'
import { cn } from '@/lib/utils'
import { buttonVariants } from './button'

// Dialog Root
function Dialog(props: React.ComponentPropsWithRef<typeof BaseDialog.Root>) {
  return <BaseDialog.Root data-slot="dialog" {...props} />
}

// DialogTrigger
interface DialogTriggerProps extends React.ComponentPropsWithRef<typeof BaseDialog.Trigger> {
  asChild?: boolean
}

function DialogTrigger({ className, asChild, children, ...props }: DialogTriggerProps) {
  if (asChild) {
    const child = React.Children.only(children) as React.ReactElement<Record<string, unknown>>
    return (
      <BaseDialog.Trigger
        data-slot="dialog-trigger"
        className={cn(className)}
        render={child}
        {...props}
      />
    )
  }

  return (
    <BaseDialog.Trigger data-slot="dialog-trigger" className={cn(className)} {...props}>
      {children}
    </BaseDialog.Trigger>
  )
}

// DialogClose
function DialogClose({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseDialog.Close>) {
  return <BaseDialog.Close data-slot="dialog-close" className={cn(className)} {...props} />
}

// Icon button in the top right corner of the popup. Opaque, because content scrolls beneath it.
function DialogCloseButton() {
  return (
    <DialogClose
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
        'absolute top-3 right-3 bg-background text-muted-foreground',
      )}
    >
      <X className="size-4" />
      <span className="sr-only">Close</span>
    </DialogClose>
  )
}

const FOCUSABLE =
  ':is(a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]):not(:disabled, [tabindex="-1"])'

/**
 * Focusing the first control would scroll a long text to its end when the only controls are in the
 * footer. In that case the scroller takes the focus, so that the dialog opens at its beginning and
 * the arrow keys scroll it. Otherwise returns null, which keeps the default behavior.
 */
function overflowingBody(body: HTMLElement | null) {
  if (!body || body.scrollHeight <= body.clientHeight) return null
  const first = body.querySelector(FOCUSABLE)
  if (first && first.getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom) {
    return null
  }
  body.tabIndex = 0
  return body
}

// DialogContent (Portal + Backdrop + Popup)
interface DialogContentProps extends React.ComponentPropsWithRef<typeof BaseDialog.Popup> {
  showCloseButton?: boolean
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: DialogContentProps) {
  const bodyRef = React.useRef<HTMLDivElement>(null)
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-black/50 transition-all duration-300 motion-reduce:transition-none data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
      />
      <BaseDialog.Popup
        data-slot="dialog-content"
        initialFocus={(interaction) =>
          // Focusing the popup keeps the virtual keyboard closed, as Base UI does by default.
          interaction === 'touch'
            ? (bodyRef.current?.parentElement ?? null)
            : overflowingBody(bodyRef.current)
        }
        className={cn(
          'fixed top-[50%] left-[50%] z-50 grid max-h-[calc(100dvh-2rem)] w-full max-w-lg auto-rows-[minmax(0,1fr)] translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-300 motion-reduce:transition-none',
          'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
          'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
          className,
        )}
        {...props}
      >
        {/*
          Scrolls the content while the close button stays in place. It takes over the grid that
          `className` configures on the popup. It must not be positioned: absolute descendants
          and local popups are placed against the dialog, so the scroller does not clip them.
          The 3px of padding leave room for focus rings.
        */}
        <div
          ref={bodyRef}
          data-slot="dialog-body"
          className="col-span-full row-span-full -m-[3px] grid min-h-0 grid-cols-[inherit] grid-rows-[inherit] place-self-stretch gap-[inherit] [place-items:inherit] overflow-y-auto p-[3px] outline-none ring-ring/50 focus-visible:ring-[3px]"
        >
          {children}
        </div>
        {showCloseButton && <DialogCloseButton />}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  )
}

// DialogHeader
function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-2 text-center sm:text-left', className)}
      {...props}
    />
  )
}

// DialogFooter
interface DialogFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  showCloseButton?: boolean
}

function DialogFooter({
  className,
  children,
  showCloseButton = false,
  ...props
}: DialogFooterProps) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:gap-2', className)}
      {...props}
    >
      {children}
      {showCloseButton && <DialogCloseButton />}
    </div>
  )
}

// DialogTitle
function DialogTitle({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseDialog.Title>) {
  return (
    <BaseDialog.Title
      data-slot="dialog-title"
      className={cn('text-lg font-semibold leading-none tracking-tight', className)}
      {...props}
    />
  )
}

// DialogDescription
function DialogDescription({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseDialog.Description>) {
  return (
    <BaseDialog.Description
      data-slot="dialog-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
}
export type { DialogContentProps, DialogFooterProps, DialogTriggerProps }
