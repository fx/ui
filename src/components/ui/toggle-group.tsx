import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group'
import type { VariantProps } from 'class-variance-authority'
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Toggle, type ToggleProps, type toggleVariants } from './toggle'

const ToggleGroupContext = React.createContext<VariantProps<typeof toggleVariants>>({})

// ToggleGroup
interface ToggleGroupProps<Value extends string = string>
  extends Omit<BaseToggleGroup.Props<Value>, 'className'>,
    VariantProps<typeof toggleVariants> {
  className?: string | undefined
  ref?: React.Ref<HTMLDivElement> | undefined
}

/**
 * Toggles that belong together. The value is always an array, also when only one can be pressed.
 * `variant` and `size` apply to every item that does not set its own.
 */
function ToggleGroup<Value extends string>({
  className,
  variant,
  size,
  ...props
}: ToggleGroupProps<Value>) {
  const context = React.useMemo(() => ({ variant, size }), [variant, size])
  return (
    <ToggleGroupContext.Provider value={context}>
      <BaseToggleGroup
        data-slot="toggle-group"
        className={cn(
          'flex items-center gap-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-start',
          className,
        )}
        {...props}
      />
    </ToggleGroupContext.Provider>
  )
}

// ToggleGroupItem
interface ToggleGroupItemProps extends Omit<ToggleProps, 'pressed' | 'defaultPressed'> {
  value: string
}

/**
 * Goes in `ToggleGroup`: a `Toggle` for one `value`. Without a `variant` or `size`, or with `null`,
 * it takes that of the group.
 */
function ToggleGroupItem({ className, variant, size, ...props }: ToggleGroupItemProps) {
  const group = React.useContext(ToggleGroupContext)
  return (
    <Toggle
      data-slot="toggle-group-item"
      variant={variant ?? group.variant}
      size={size ?? group.size}
      className={cn('shrink-0', className)}
      {...props}
    />
  )
}

export { ToggleGroup, ToggleGroupItem }
export type { ToggleGroupProps, ToggleGroupItemProps }
