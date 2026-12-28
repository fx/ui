import { Slider as BaseSlider } from '@base-ui/react/slider'
import { type Ref, useState } from 'react'
import { mergeClassName } from '@/lib/class-name'

type SliderProps<Value extends number | readonly number[] = number> = Omit<
  BaseSlider.Root.Props<Value>,
  'children'
> &
  Pick<BaseSlider.Thumb.Props, 'getAriaLabel' | 'getAriaValueText'> & {
    ref?: Ref<HTMLDivElement>
  }

/**
 * Chooses a number, or several with an array as the value: it has a thumb for each. Without
 * `value`, `defaultValue` decides how many there are.
 */
function Slider<Value extends number | readonly number[] = number>({
  className,
  getAriaLabel,
  getAriaValueText,
  onValueChange,
  onValueCommitted,
  ...props
}: SliderProps<Value>) {
  // Like defaultValue itself, an uncontrolled slider's thumb count is initial-only.
  const [defaultThumbCount] = useState(() =>
    Array.isArray(props.defaultValue) ? props.defaultValue.length : 1,
  )
  const [defaultIsArray] = useState(() => Array.isArray(props.defaultValue))
  const isArray = props.value === undefined ? defaultIsArray : Array.isArray(props.value)
  const thumbCount =
    props.value === undefined
      ? defaultThumbCount
      : Array.isArray(props.value)
        ? props.value.length
        : 1

  function normalizeValue(value: number | readonly number[]) {
    // Base UI's pointer path emits a scalar for one thumb, even for array values.
    // Use the public value shape, including the initial uncontrolled default.
    return (
      isArray ? (Array.isArray(value) ? value : [value]) : Array.isArray(value) ? value[0] : value
    ) as Value extends number ? number : Value
  }

  return (
    <BaseSlider.Root<Value>
      {...props}
      onValueChange={(value, details) => onValueChange?.(normalizeValue(value), details)}
      onValueCommitted={(value, details) => onValueCommitted?.(normalizeValue(value), details)}
      data-slot="slider"
      className={mergeClassName(
        className,
        'group/slider relative flex w-full touch-none select-none items-center data-[disabled]:opacity-50 data-[orientation=vertical]:h-48 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col',
      )}
    >
      <BaseSlider.Control
        data-slot="slider-control"
        className="relative flex w-full items-center py-2 data-[disabled]:pointer-events-none data-[orientation=vertical]:h-full data-[orientation=vertical]:w-auto data-[orientation=vertical]:justify-center data-[orientation=vertical]:px-2 data-[orientation=vertical]:py-0"
      >
        <BaseSlider.Track
          data-slot="slider-track"
          className="relative h-2 w-full overflow-hidden rounded-sm border border-input bg-track group-aria-invalid/slider:border-field-destructive data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2 forced-colors:group-aria-invalid/slider:border-dashed"
        >
          <BaseSlider.Indicator
            data-slot="slider-range"
            className="bg-primary data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full forced-colors:bg-[Highlight] forced-colors:forced-color-adjust-none"
          />
        </BaseSlider.Track>
        {Array.from({ length: thumbCount }, (_, index) => (
          <BaseSlider.Thumb
            // Thumb identity follows its index, not its changing numeric value.
            // biome-ignore lint/suspicious/noArrayIndexKey: Base UI identifies thumbs by index.
            key={index}
            index={index}
            data-slot="slider-thumb"
            aria-label={props['aria-label']}
            aria-labelledby={props['aria-labelledby']}
            aria-describedby={props['aria-describedby']}
            getAriaLabel={getAriaLabel ?? null}
            getAriaValueText={getAriaValueText ?? null}
            className="h-4 w-3 shrink-0 rounded-sm border border-transparent bg-primary outline-ring outline-offset-2 has-[:focus-visible]:outline-1 data-[disabled]:pointer-events-none data-[orientation=vertical]:h-3 data-[orientation=vertical]:w-4 forced-colors:has-[:focus-visible]:outline-3"
          />
        ))}
      </BaseSlider.Control>
    </BaseSlider.Root>
  )
}

export { Slider }
export type { SliderProps }
