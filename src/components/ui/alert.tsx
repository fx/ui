import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { cn } from '@/lib/utils'

const alertVariants = cva(
  // An icon stands in the first line of text. `:where()` lets the classes of the icon itself win.
  'relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border p-3 text-ui has-[>svg]:grid-cols-[1rem_1fr] has-[>svg]:gap-x-2 [:where(&>svg)]:my-[0.0625rem] [:where(&>svg)]:size-4',
  {
    variants: {
      variant: {
        default:
          'own-surface border-frame [--alert-secondary:initial] bg-card text-card-foreground',
        destructive:
          'border-frame bg-destructive-surface text-destructive [--alert-secondary:currentColor]',
        success: 'border-frame bg-success-surface text-success [--alert-secondary:currentColor]',
        warning: 'border-frame bg-warning-surface text-warning [--alert-secondary:currentColor]',
        info: 'border-frame bg-info-surface text-info [--alert-secondary:currentColor]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  ref?: React.Ref<HTMLDivElement>
}

/**
 * A message in the page. An `<svg>` as its first child becomes the icon. Its `role` is `alert` by
 * default.
 */
function Alert({ className, variant, ref, ...props }: AlertProps) {
  return (
    <div
      ref={ref}
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

interface AlertTitleProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>
}

/** Goes in `Alert`, above the description: a short title. */
function AlertTitle({ className, ref, ...props }: AlertTitleProps) {
  return (
    <div
      ref={ref}
      data-slot="alert-title"
      className={cn('col-start-2 min-w-0 font-medium', className)}
      {...props}
    />
  )
}

interface AlertDescriptionProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>
}

/** Goes in `Alert`: the message itself. */
function AlertDescription({ className, ref, ...props }: AlertDescriptionProps) {
  return (
    <div
      ref={ref}
      data-slot="alert-description"
      className={cn(
        'col-start-2 min-w-0 text-ui text-[color:var(--alert-secondary,var(--muted-foreground))]',
        className,
      )}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, alertVariants }
export type { AlertProps, AlertTitleProps, AlertDescriptionProps }
