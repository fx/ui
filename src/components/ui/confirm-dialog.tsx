import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { cn } from '@/lib/utils'
import { Button, buttonVariants } from './button'
import { OverlayCloseButton, ScrollRegion, useScrollRegion } from './overlay'

const confirmDialogVariants = cva(
  [
    'fixed top-[50%] left-[50%] z-50 flex max-h-[calc(100dvh-2rem)] w-full translate-x-[-50%] translate-y-[-50%] flex-col gap-4 border bg-background p-6 shadow-lg duration-300 motion-reduce:transition-none',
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
              className={cn(
                'flex flex-col gap-2 text-center sm:text-left',
                showCloseButton && 'px-6 sm:pl-0',
              )}
            >
              <BaseAlertDialog.Title
                data-slot="confirm-dialog-title"
                className="text-lg font-semibold"
              >
                {title}
              </BaseAlertDialog.Title>
              {description != null && (
                <BaseAlertDialog.Description
                  id={descriptionId}
                  data-slot="confirm-dialog-description"
                  className="text-sm text-muted-foreground"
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
            className="flex shrink-0 flex-col-reverse sm:flex-row sm:justify-end sm:gap-2"
          >
            <BaseAlertDialog.Close
              data-slot="confirm-dialog-cancel"
              className={cn(buttonVariants({ variant: 'outline' }), 'mt-2 sm:mt-0')}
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
      className="text-sm text-destructive"
      {...props}
    />
  )
}

export { ConfirmDialog }
export type { ConfirmDialogProps }
