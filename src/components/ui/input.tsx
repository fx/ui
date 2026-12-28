import { Input as BaseInput } from '@base-ui/react/input'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { fieldFocus } from '@/lib/focus'

interface InputProps extends React.ComponentPropsWithRef<typeof BaseInput> {}

/** A native `<input>`. `onValueChange` gets the text, `onChange` the event. */
function Input({ className, ...props }: InputProps) {
  return (
    <BaseInput
      data-slot="input"
      className={mergeClassName(
        className,
        // The line of text, the padding and the border make the height, as in a button.
        'flex w-full min-w-0 rounded-md border border-input bg-field px-2 py-[calc((var(--control-md)-var(--text-entry-line))/2-1px)] text-entry text-field-foreground transition-colors selection:bg-primary selection:text-primary-foreground placeholder:text-field-muted file:mr-2 file:inline-flex file:h-full file:border-0 file:bg-transparent file:font-medium file:text-field-foreground [&::-webkit-calendar-picker-indicator]:py-0 disabled:pointer-events-none disabled:opacity-50',
        fieldFocus,
      )}
      {...props}
    />
  )
}

export { Input }
export type { InputProps }
