import { Toggle as BaseToggle } from '@base-ui/react/toggle'
import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { actionFocus } from '@/lib/focus'

const toggleVariants = cva(
  [
    "relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border text-ui font-medium transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50 data-[pressed]:mark-bottom data-[pressed]:border-transparent data-[pressed]:bar-selected [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:my-[0.0625rem] [&_svg:not([class*='size-'])]:size-4",
    actionFocus,
  ],
  {
    variants: {
      variant: {
        default: 'border-transparent bg-transparent',
        outline: 'border-input bg-field text-field-foreground',
      },
      size: {
        default: 'min-w-(--control-md) px-2 py-(--control-pad-md)',
        sm: 'min-w-(--control-sm) px-1.5 py-(--control-pad-sm) text-ui-sm',
        lg: 'min-w-(--control-lg) px-2.5 py-(--control-pad-lg)',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

interface ToggleProps
  extends React.ComponentPropsWithRef<typeof BaseToggle>,
    VariantProps<typeof toggleVariants> {}

/** A button that is either pressed or not. */
function Toggle({ className, variant, size, ...props }: ToggleProps) {
  return (
    <BaseToggle
      data-slot="toggle"
      className={mergeClassName(className, toggleVariants({ variant, size }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
export type { ToggleProps }
