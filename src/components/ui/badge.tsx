import { useRender } from '@base-ui/react/use-render'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-none border px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 forced-colors:focus:outline-solid forced-colors:focus:outline-3 [&_svg:not([class*='size-'])]:size-3 [&_svg]:shrink-0 [&:has(>svg:only-child)]:p-[3px] [&:has(>svg:only-child)]:aspect-square [&:has(>svg:only-child)>svg:not([class*='size-'])]:size-4 w-fit whitespace-nowrap shrink-0 gap-1 [&>svg]:pointer-events-none overflow-hidden",
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        destructive: 'border-transparent bg-destructive text-destructive-foreground',
        outline: 'text-foreground',
        ghost: 'border-transparent text-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

interface BadgeProps extends useRender.ComponentProps<'span'>, VariantProps<typeof badgeVariants> {}

/** A small label, such as a status or a count. Pass `render` to make it a link. */
function Badge({ className, variant, render, ref, ...props }: BadgeProps) {
  return useRender({
    defaultTagName: 'span',
    render,
    ref,
    props: { 'data-slot': 'badge', className: cn(badgeVariants({ variant }), className), ...props },
  })
}

export { Badge, badgeVariants }
export type { BadgeProps }
