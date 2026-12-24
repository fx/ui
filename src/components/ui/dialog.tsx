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

// Rounding can make content that fits measure one pixel taller than its container.
function overflows(element: HTMLElement) {
  return element.scrollHeight > element.clientHeight + 1
}

// DialogContent (Portal + Backdrop + Popup)
/**
 * When the content is taller than the dialog, the content itself takes the initial focus, so that
 * the dialog opens at its beginning. Set `initialFocus` to focus something else.
 */
interface DialogContentProps extends React.ComponentPropsWithRef<typeof BaseDialog.Popup> {
  showCloseButton?: boolean
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  initialFocus,
  ...props
}: DialogContentProps) {
  const bodyRef = React.useRef<HTMLDivElement>(null)

  const focusOverflowingBody: typeof initialFocus = (interaction) => {
    const body = bodyRef.current
    // On touch, focusing an input would open the virtual keyboard. Null is the default focus.
    if (!body || (interaction !== 'touch' && !overflows(body))) return null
    // An autofocused child keeps the focus, so scrolling to the top would move it out of view.
    const { activeElement } = body.ownerDocument
    if (activeElement !== body && body.contains(activeElement)) return null
    // A popup that stayed mounted would otherwise reopen where it was last scrolled to.
    body.scrollTop = 0
    return body
  }

  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-black/50 transition-all duration-300 motion-reduce:transition-none data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
      />
      <BaseDialog.Popup
        data-slot="dialog-content"
        initialFocus={initialFocus === undefined ? focusOverflowingBody : initialFocus}
        className={cn(
          'fixed top-[50%] left-[50%] z-50 grid max-h-[calc(100dvh-2rem)] w-full max-w-lg translate-x-[-50%] translate-y-[-50%] auto-rows-[minmax(0,1fr)]! gap-4 border bg-background p-6 shadow-lg duration-300 motion-reduce:transition-none',
          'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
          'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
          className,
        )}
        {...props}
      >
        {/*
          Scrolls the content while the close button stays in place. It fills the popup and inherits
          the grid or flex layout that `className` configures there, except for the implicit rows:
          those of the popup are set to limit the height of this element. It must not be positioned:
          absolute descendants and local popups are placed against the dialog, so the scroller does
          not clip them. The 3px of padding leave room for focus rings.
        */}
        <div
          ref={bodyRef}
          data-slot="dialog-body"
          tabIndex={-1}
          className="col-span-full row-span-full -m-[3px] flex-1 place-self-stretch auto-rows-auto! gap-[inherit] [display:inherit] [flex-flow:inherit] [grid:inherit] [place-content:inherit] [place-items:inherit] overflow-y-auto p-[3px] outline-none ring-ring/50 focus-visible:ring-[3px]"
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
