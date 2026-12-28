import { useRender } from '@base-ui/react/use-render'
import { cva, type VariantProps } from 'class-variance-authority'
import { Children } from 'react'
import { actionFocus } from '@/lib/focus'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  [
    "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-sm border px-1.5 text-ui-sm font-medium transition-colors [&>svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3",
    actionFocus,
  ],
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        destructive: 'border-frame bg-destructive-surface text-destructive',
        success: 'border-frame bg-success-surface text-success',
        warning: 'border-frame bg-warning-surface text-warning',
        info: 'border-frame bg-info-surface text-info',
        outline: 'border-border text-foreground',
        ghost: 'border-transparent text-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

/** For one child, if that is an icon. CSS alone cannot tell it from an icon beside a text. */
const iconOnly = "has-[>svg]:aspect-square has-[>svg]:p-0.5 [&>svg:not([class*='size-'])]:size-3.5"

interface BadgeProps extends useRender.ComponentProps<'span'>, VariantProps<typeof badgeVariants> {}

/** A small label, such as a status or a count. Pass `render` to make it a link. */
function Badge({ className, variant, render, ref, children, ...props }: BadgeProps) {
  return useRender({
    defaultTagName: 'span',
    render,
    ref,
    props: {
      'data-slot': 'badge',
      className: cn(
        badgeVariants({ variant }),
        Children.toArray(children).length === 1 && iconOnly,
        className,
      ),
      children,
      ...props,
    },
  })
}

export { Badge, badgeVariants }
export type { BadgeProps }
