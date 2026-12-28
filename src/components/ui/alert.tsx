import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { cn } from '@/lib/utils'

const alertVariants = cva(
  // An icon stands in the first line of text.
  'relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border p-3 text-ui has-[>svg]:grid-cols-[1rem_1fr] has-[>svg]:gap-x-2 [&>svg]:my-[0.0625rem] [&>svg]:size-4 [&>svg]:text-current',
  {
    variants: {
      variant: {
        default: 'border-border bg-card text-card-foreground',
        destructive:
          'border-frame bg-destructive-surface text-destructive *:data-[slot=alert-description]:text-destructive',
        success:
          'border-frame bg-success-surface text-success *:data-[slot=alert-description]:text-success',
        warning:
          'border-frame bg-warning-surface text-warning *:data-[slot=alert-description]:text-warning',
        info: 'border-frame bg-info-surface text-info *:data-[slot=alert-description]:text-info',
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
      className={cn('col-start-2 min-w-0 text-ui text-muted-foreground', className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, alertVariants }
export type { AlertProps, AlertTitleProps, AlertDescriptionProps }
