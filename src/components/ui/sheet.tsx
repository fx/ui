import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { frame, frameHeader, useFramedTitle } from '@/lib/framed-title'
import { cn } from '@/lib/utils'
import { inheritedLayout, OverlayCloseButton, ScrollRegion, useScrollRegion } from './overlay'

// Sheet Root
/**
 * A dialog that slides in from an edge of the screen. Give it a `SheetTitle`, which names it for a
 * screen reader.
 */
function Sheet(props: React.ComponentPropsWithRef<typeof BaseDialog.Root>) {
  return <BaseDialog.Root data-slot="sheet" {...props} />
}

// SheetTrigger
interface SheetTriggerProps extends React.ComponentPropsWithRef<typeof BaseDialog.Trigger> {}

/** Goes in `Sheet`: the button that opens it. */
function SheetTrigger({ className, ...props }: SheetTriggerProps) {
  return (
    <BaseDialog.Trigger
      data-slot="sheet-trigger"
      className={mergeClassName(className)}
      {...props}
    />
  )
}

// SheetClose
/** Goes in `SheetContent`: a button that closes the sheet, such as "Done". */
function SheetClose({ className, ...props }: React.ComponentPropsWithRef<typeof BaseDialog.Close>) {
  return (
    <BaseDialog.Close data-slot="sheet-close" className={mergeClassName(className)} {...props} />
  )
}

const sheetContentVariants = cva(
  'fixed z-50 flex flex-col gap-3 border-popover-border bg-popover p-3 text-ui text-popover-foreground transition-transform ease-in-out duration-500 data-[ending-style]:duration-300 motion-reduce:transition-none',
  {
    variants: {
      side: {
        top: 'inset-x-0 top-0 max-h-dvh border-b data-[starting-style]:-translate-y-full data-[ending-style]:-translate-y-full',
        bottom:
          'inset-x-0 bottom-0 max-h-[85dvh] border-t pb-[max(0.75rem,env(safe-area-inset-bottom))] data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
        left: 'inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full',
        right:
          'inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full',
      },
    },
    defaultVariants: {
      side: 'right',
    },
  },
)

// SheetContent
/**
 * When the content is taller than the sheet, the content itself takes the initial focus, so that
 * the sheet opens at its beginning. Set `initialFocus` to focus something else.
 */
interface SheetContentProps
  extends React.ComponentPropsWithRef<typeof BaseDialog.Popup>,
    VariantProps<typeof sheetContentVariants> {
  /**
   * Removes the padding and the gap, for content that reaches the edges. A `SheetHeader` or
   * `SheetTitle` at the start stays clear of the close button. Other content has to keep the corner
   * free itself, or set `showCloseButton` to `false`.
   */
  flush?: boolean
  showCloseButton?: boolean
}

/** Goes in `Sheet`: the sheet itself, by default with a close button in its corner. */
function SheetContent({
  side = 'right',
  className,
  children,
  flush = false,
  showCloseButton = true,
  initialFocus,
  ...props
}: SheetContentProps) {
  const region = useScrollRegion(initialFocus)

  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-300 motion-reduce:transition-none data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
      />
      <BaseDialog.Popup
        data-slot="sheet-content"
        {...frame}
        {...(showCloseButton && { 'data-closable': flush ? 'flush' : '' })}
        initialFocus={region.initialFocus}
        className={mergeClassName(
          className,
          sheetContentVariants({ side }),
          flush && 'gap-0 p-0',
          flush && side === 'bottom' && 'pb-[env(safe-area-inset-bottom)]',
        )}
        {...props}
      >
        <ScrollRegion
          ref={region.ref}
          tabbable
          data-slot="sheet-body"
          className={cn(inheritedLayout, flush && 'm-0 p-0')}
        >
          {children}
        </ScrollRegion>
        {showCloseButton && <OverlayCloseButton data-slot="sheet-close" />}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  )
}

// SheetHeader
/** Goes in `SheetContent`, around `SheetTitle` and `SheetDescription`. */
function SheetHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="sheet-header"
      {...frameHeader}
      className={cn('flex min-w-0 flex-col gap-1', className)}
      {...props}
    />
  )
}

// SheetFooter
/** Goes last in `SheetContent`, for the buttons. */
function SheetFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  )
}

// SheetTitle
/** Goes in `SheetHeader`, or straight in `SheetContent`: the name of the sheet. */
function SheetTitle({
  className,
  ref,
  ...props
}: React.ComponentPropsWithRef<typeof BaseDialog.Title>) {
  const framed = useFramedTitle(ref)
  return (
    <BaseDialog.Title
      {...framed}
      data-slot="sheet-title"
      className={mergeClassName(className, 'min-w-0 text-ui font-semibold wrap-break-word')}
      {...props}
    />
  )
}

// SheetDescription
/** Goes in `SheetHeader`, after the title. A screen reader reads it with the title. */
function SheetDescription({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof BaseDialog.Description>) {
  return (
    <BaseDialog.Description
      data-slot="sheet-description"
      className={mergeClassName(className, 'text-ui text-muted-foreground')}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
export type { SheetContentProps, SheetTriggerProps }
