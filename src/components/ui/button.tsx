import { Button as BaseButton } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { actionFocus } from '@/lib/focus'

const buttonVariants = cva(
  // The line of text, the padding and the border make the height, so more or larger text grows it.
  // An icon counts as a line.
  [
    "inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border text-ui font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive forced-colors:aria-invalid:border-dashed [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:my-[0.0625rem] [&_svg:not([class*='size-'])]:size-4",
    actionFocus,
  ],
  {
    variants: {
      variant: {
        // The edge of an invalid button can have the colour of its fill: always when the fill is red, and
        // on an inverse bar for both. A line between them shows it.
        default:
          'border-transparent bg-primary text-primary-foreground hover:bg-primary/90 aria-invalid:inset-ring aria-invalid:inset-ring-primary-foreground',
        destructive:
          'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive-hover aria-invalid:inset-ring aria-invalid:inset-ring-destructive-foreground',
        // On such a bar the edge of these two has the colour of the invalid one already.
        outline:
          'border-input bg-field text-field-foreground hover:bg-accent hover:text-accent-foreground aria-invalid:inset-ring aria-invalid:inset-ring-field-destructive',
        secondary:
          'border-input bg-secondary text-secondary-foreground hover:bg-secondary/80 aria-invalid:inset-ring aria-invalid:inset-ring-field-destructive',
        ghost: 'border-transparent hover:bg-accent hover:text-accent-foreground',
        link: 'border-transparent text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'px-3 py-(--control-pad-md) has-[>svg]:px-2.5',
        xs: 'gap-1 px-2 py-(--control-pad-xs) text-ui-sm has-[>svg]:px-1.5',
        sm: 'px-2.5 py-(--control-pad-sm) text-ui-sm has-[>svg]:px-2',
        lg: 'px-4 py-(--control-pad-lg) has-[>svg]:px-3',
        icon: 'size-(--control-md)',
        'icon-xs': 'size-(--control-xs)',
        'icon-sm': 'size-(--control-sm)',
        'icon-lg': 'size-(--control-lg)',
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
