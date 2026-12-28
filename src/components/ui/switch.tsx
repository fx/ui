import { Switch as BaseSwitch } from '@base-ui/react/switch'
import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { useCallback, useState } from 'react'
import { mergeClassName } from '@/lib/class-name'
import { actionFocus } from '@/lib/focus'
import { cn } from '@/lib/utils'

const switchVariants = cva(
  [
    'peer relative inline-flex shrink-0 cursor-pointer items-center rounded-sm border border-input bg-track p-0.5 transition-colors data-[checked]:border-primary data-[checked]:bg-primary data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
    'aria-invalid:border-field-destructive aria-invalid:data-[checked]:border-field-destructive forced-colors:aria-invalid:border-dashed',
    actionFocus,
  ],
  {
    variants: {
      size: {
        default: 'h-5 w-9',
        sm: 'h-4 w-7',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
)

const thumbVariants = cva(
  // The border shows the thumb in forced colours, which remove the fill.
  'pointer-events-none block rounded-[calc(var(--radius)*0.5)] border border-transparent bg-field-foreground transition-transform data-[checked]:bg-primary-foreground motion-reduce:transition-none',
  {
    variants: {
      size: {
        default: 'size-3.5 data-[checked]:translate-x-4 rtl:data-[checked]:-translate-x-4',
        sm: 'size-2.5 data-[checked]:translate-x-3 rtl:data-[checked]:-translate-x-3',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
)

interface SwitchProps
  extends React.ComponentPropsWithRef<typeof BaseSwitch.Root>,
    VariantProps<typeof switchVariants> {}

/** Turns a setting on or off. */
function Switch({
  className,
  size,
  checked: controlledChecked,
  defaultChecked = false,
  onCheckedChange,
  ...props
}: SwitchProps) {
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked)
  const isControlled = controlledChecked !== undefined
  const checked = isControlled ? controlledChecked : uncontrolledChecked

  const dataState = checked ? 'checked' : 'unchecked'

  const handleCheckedChange: NonNullable<typeof onCheckedChange> = useCallback(
    (nextChecked, eventDetails) => {
      if (!isControlled) {
        setUncontrolledChecked(nextChecked)
      }
      onCheckedChange?.(nextChecked, eventDetails)
    },
    [isControlled, onCheckedChange],
  )

  return (
    <BaseSwitch.Root
      data-slot="switch"
      data-state={dataState}
      {...(controlledChecked !== undefined ? { checked: controlledChecked } : {})}
      defaultChecked={defaultChecked}
      onCheckedChange={handleCheckedChange}
      className={mergeClassName(className, switchVariants({ size }))}
      {...props}
    >
      <BaseSwitch.Thumb data-slot="switch-thumb" className={cn(thumbVariants({ size }))} />
    </BaseSwitch.Root>
  )
}

export { Switch, switchVariants }
export type { SwitchProps }
