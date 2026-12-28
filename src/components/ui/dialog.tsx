import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { frame, frameHeader, useFramedTitle } from '@/lib/framed-title'
import { cn } from '@/lib/utils'
import {
  closable,
  inheritedLayout,
  OverlayCloseButton,
  ScrollRegion,
  useScrollRegion,
} from './overlay'

// Dialog Root
/** A window above the page. Give it a `DialogTitle`, which names it for a screen reader. */
function Dialog(props: React.ComponentPropsWithRef<typeof BaseDialog.Root>) {
  return <BaseDialog.Root data-slot="dialog" {...props} />
}

// DialogTrigger
interface DialogTriggerProps extends React.ComponentPropsWithRef<typeof BaseDialog.Trigger> {}

/** Goes in `Dialog`: the button that opens it. */
function DialogTrigger({ className, ...props }: DialogTriggerProps) {
  return (
    <BaseDialog.Trigger
      data-slot="dialog-trigger"
      className={mergeClassName(className)}
      {...props}
    />
  )
}

// DialogClose
/** Goes in `DialogContent`: a button that closes the dialog, such as "Cancel". */
function DialogClose({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseDialog.Close>) {
  return (
    <BaseDialog.Close data-slot="dialog-close" className={mergeClassName(className)} {...props} />
  )
}

// DialogContent (Portal + Backdrop + Popup)
/**
 * When the content is taller than the dialog, the content itself takes the initial focus, so that
 * the dialog opens at its beginning. Set `initialFocus` to focus something else.
 */
interface DialogContentProps extends React.ComponentPropsWithRef<typeof BaseDialog.Popup> {
  showCloseButton?: boolean
}

/** Goes in `Dialog`: the window itself, by default with a close button in its corner. */
function DialogContent({
  className,
  children,
  showCloseButton = true,
  initialFocus,
  ...props
}: DialogContentProps) {
  const region = useScrollRegion(initialFocus)

  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-black/50 transition-all duration-300 motion-reduce:transition-none data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
      />
      <BaseDialog.Popup
        data-slot="dialog-content"
        {...frame}
        {...(showCloseButton && closable)}
        initialFocus={region.initialFocus}
        className={mergeClassName(
          className,
          'fixed top-[50%] left-[50%] z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-lg translate-x-[-50%] translate-y-[-50%] auto-rows-[minmax(0,1fr)]! gap-3 rounded-lg border border-popover-border bg-popover p-3 text-ui text-popover-foreground duration-300 motion-reduce:transition-none',
          'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
          'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
        )}
        {...props}
      >
        <ScrollRegion ref={region.ref} data-slot="dialog-body" className={inheritedLayout}>
          {children}
        </ScrollRegion>
        {showCloseButton && <OverlayCloseButton data-slot="dialog-close" />}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  )
}

// DialogHeader
/** Goes in `DialogContent`, around `DialogTitle` and `DialogDescription`. */
function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="dialog-header"
      {...frameHeader}
      className={cn('flex min-w-0 flex-col gap-1', className)}
      {...props}
    />
  )
}

// DialogFooter
interface DialogFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Draws the button in the corner of the dialog. For a `DialogContent` with none of its own. */
  showCloseButton?: boolean
}

/** Goes last in `DialogContent`, for the buttons. */
function DialogFooter({
  className,
  children,
  showCloseButton = false,
  ...props
}: DialogFooterProps) {
  return (
    <div
      data-slot="dialog-footer"
      {...(showCloseButton && closable)}
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    >
      {children}
      {showCloseButton && <OverlayCloseButton data-slot="dialog-close" className="bg-popover" />}
    </div>
  )
}

// DialogTitle
/** Goes in `DialogHeader`, or straight in `DialogContent`: the name of the dialog. */
function DialogTitle({
  className,
  ref,
  ...props
}: React.ComponentPropsWithRef<typeof BaseDialog.Title>) {
  const framed = useFramedTitle(ref)
  return (
    <BaseDialog.Title
      {...framed}
      data-slot="dialog-title"
      className={mergeClassName(className, 'min-w-0 text-ui font-semibold wrap-break-word')}
      {...props}
    />
  )
}

// DialogDescription
/** Goes in `DialogHeader`, after the title. A screen reader reads it with the title. */
function DialogDescription({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseDialog.Description>) {
  return (
    <BaseDialog.Description
      data-slot="dialog-description"
      className={mergeClassName(className, 'text-ui text-muted-foreground')}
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
