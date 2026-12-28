import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox'
import { Check, Minus } from 'lucide-react'
import type * as React from 'react'
import { useCallback, useState } from 'react'
import { mergeClassName } from '@/lib/class-name'
import { actionFocus } from '@/lib/focus'

interface CheckboxProps extends React.ComponentPropsWithRef<typeof BaseCheckbox.Root> {}

/** A checkbox, which can also show a mixed state with `indeterminate`. */
function Checkbox({
  className,
  checked: controlledChecked,
  defaultChecked = false,
  indeterminate = false,
  onCheckedChange,
  ...props
}: CheckboxProps) {
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked)
  const isControlled = controlledChecked !== undefined
  const checked = isControlled ? controlledChecked : uncontrolledChecked

  const dataState = indeterminate ? 'indeterminate' : checked ? 'checked' : 'unchecked'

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
    <BaseCheckbox.Root
      data-slot="checkbox"
      data-state={dataState}
      {...(controlledChecked !== undefined ? { checked: controlledChecked } : {})}
      defaultChecked={defaultChecked}
      indeterminate={indeterminate}
      onCheckedChange={handleCheckedChange}
      className={mergeClassName(
        className,
        'peer relative flex size-4 shrink-0 items-center justify-center rounded-sm border border-input bg-field text-field-foreground transition-colors',
        // The box keeps its size, but a finger can touch 40px around it.
        "pointer-coarse:after:absolute pointer-coarse:after:-inset-[0.8125rem] pointer-coarse:after:content-['']",
        actionFocus,
        'data-[checked]:border-primary data-[checked]:bg-primary data-[checked]:text-primary-foreground',
        'data-[indeterminate]:border-primary data-[indeterminate]:bg-primary data-[indeterminate]:text-primary-foreground',
        'aria-invalid:border-field-destructive aria-invalid:data-[checked]:border-field-destructive aria-invalid:data-[indeterminate]:border-field-destructive',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      )}
      {...props}
    >
      <BaseCheckbox.Indicator
        className="group flex items-center justify-center text-current"
        keepMounted
      >
        <Check className="hidden size-3.5 group-data-[checked]:block" />
        <Minus className="hidden size-3.5 group-data-[indeterminate]:block" />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  )
}

export { Checkbox }
export type { CheckboxProps }
