import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { frame, frameHeader, useFramedTitle } from '@/lib/framed-title'
import { cn } from '@/lib/utils'
import { Button, buttonVariants } from './button'
import { OverlayCloseButton, ScrollRegion, useScrollRegion } from './overlay'

const confirmDialogVariants = cva(
  [
    'fixed top-[50%] left-[50%] z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] translate-x-[-50%] translate-y-[-50%] flex-col gap-3 rounded-lg border border-popover-border bg-popover p-3 text-ui text-popover-foreground duration-300 motion-reduce:transition-none',
    'data-[starting-style]:opacity-0 data-[starting-style]:scale-95',
    'data-[ending-style]:opacity-0 data-[ending-style]:scale-95',
  ].join(' '),
  {
    variants: {
      size: {
        default: 'max-w-lg',
        sm: 'max-w-sm',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
)

/**
 * When the content is taller than the dialog, it scrolls above the actions and takes the initial
 * focus. Set `initialFocus` to focus something else.
 */
interface ConfirmDialogProps
  extends Omit<React.ComponentPropsWithRef<typeof BaseAlertDialog.Popup>, 'title' | 'children'>,
    VariantProps<typeof confirmDialogVariants> {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  confirmLabel?: React.ReactNode
  cancelLabel?: React.ReactNode
  onConfirm: () => void
  pending?: boolean
  error?: React.ReactNode
  variant?: 'default' | 'destructive'
  showCloseButton?: boolean
}

/**
 * Asks before an action. It does not close by itself after `onConfirm`: set `open`. While
 * `pending`, the user can neither confirm again nor close it.
 */
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  pending = false,
  error,
  variant = 'default',
  size,
  showCloseButton = false,
  initialFocus,
  className,
  ...props
}: ConfirmDialogProps) {
  const descriptionId = React.useId()
  const errorId = React.useId()
  const describedBy =
    [description != null && descriptionId, error != null && errorId, props['aria-describedby']]
      .filter(Boolean)
      .join(' ') || undefined
  const region = useScrollRegion(initialFocus)

  return (
    <BaseAlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next)
      }}
    >
      <BaseAlertDialog.Portal>
        <BaseAlertDialog.Backdrop
          data-slot="confirm-dialog-overlay"
          className="fixed inset-0 z-50 bg-black/50 transition-all duration-300 motion-reduce:transition-none data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
        />
        <BaseAlertDialog.Popup
          {...props}
          data-slot="confirm-dialog"
          {...frame}
          aria-describedby={describedBy}
          initialFocus={region.initialFocus}
          className={mergeClassName(className, confirmDialogVariants({ size }))}
        >
          <ScrollRegion
            ref={region.ref}
            tabbable
            data-slot="confirm-dialog-body"
            className="grid grid-cols-1 gap-[inherit] wrap-break-word"
          >
            <div
              data-slot="confirm-dialog-header"
              {...frameHeader}
              // The close button comes back when nothing is pending, so its room stays.
              className={cn('flex min-w-0 flex-col gap-1', showCloseButton && pending && 'pr-7')}
            >
              <ConfirmDialogTitle>{title}</ConfirmDialogTitle>
              {description != null && (
                <BaseAlertDialog.Description
                  id={descriptionId}
                  data-slot="confirm-dialog-description"
                  className="text-ui text-muted-foreground"
                >
                  {description}
                </BaseAlertDialog.Description>
              )}
            </div>
            {children}
            {error != null && <ConfirmDialogError id={errorId}>{error}</ConfirmDialogError>}
          </ScrollRegion>
          <div
            data-slot="confirm-dialog-footer"
            className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:justify-end"
          >
            <BaseAlertDialog.Close
              data-slot="confirm-dialog-cancel"
              className={buttonVariants({ variant: 'outline' })}
              disabled={pending}
            >
              {cancelLabel}
            </BaseAlertDialog.Close>
            <Button
              type="button"
              data-slot="confirm-dialog-confirm"
              variant={variant}
              disabled={pending}
              onClick={() => {
                if (!pending) onConfirm()
              }}
            >
              {confirmLabel}
            </Button>
          </div>
          {showCloseButton && !pending && <OverlayCloseButton data-slot="confirm-dialog-close" />}
        </BaseAlertDialog.Popup>
      </BaseAlertDialog.Portal>
    </BaseAlertDialog.Root>
  )
}

/** Its own component, because it is only mounted with the dialog. */
function ConfirmDialogTitle({ children }: { children: React.ReactNode }) {
  const framed = useFramedTitle(undefined)
  return (
    <BaseAlertDialog.Title
      {...framed}
      data-slot="confirm-dialog-title"
      className="min-w-0 text-ui font-semibold wrap-break-word"
    >
      {children}
    </BaseAlertDialog.Title>
  )
}

function ConfirmDialogError(props: { id: string; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  // The user may have scrolled away from the end of the content, where the error appears.
  // In braces, because newer browsers return a promise, which is no cleanup function.
  React.useEffect(() => {
    ref.current?.scrollIntoView?.({ block: 'nearest' })
  }, [])
  return (
    <div
      ref={ref}
      role="alert"
      data-slot="confirm-dialog-error"
      className="text-ui text-destructive"
      {...props}
    />
  )
}

export { ConfirmDialog }
export type { ConfirmDialogProps }
