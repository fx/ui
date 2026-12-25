import { Button as BaseButton } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-1 focus-visible:outline-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive cursor-pointer",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90',
        destructive:
          'bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive-hover focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40',
        outline:
          'border border-input bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        xs: 'h-6 rounded-md px-2 text-xs has-[>svg]:px-1.5',
        sm: 'h-9 rounded-md px-3 text-xs has-[>svg]:px-2.5',
        lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
        icon: 'size-9',
        'icon-xs': 'size-6',
        'icon-sm': 'size-9',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

// Base UI types its button props as a union discriminated by `nativeButton`, so
// this has to stay an intersection: an interface cannot extend a union, and
// declaring it as one silently emits a `ButtonProps` with none of the union's
// members — no `children`, no `className`, no native button attributes.
type ButtonProps = React.ComponentPropsWithRef<typeof BaseButton> &
  VariantProps<typeof buttonVariants>

/**
 * A button component built on Base UI's Button primitive.
 *
 * Renders another element or component with Base UI's `render` prop. Set
 * `nativeButton={false}` when that is not a `<button>`.
 */
function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <BaseButton
      data-slot="button"
      className={mergeClassName(className, buttonVariants({ variant, size }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
export type { ButtonProps }
