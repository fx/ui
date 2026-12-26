import { Input as BaseInput } from '@base-ui/react/input'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'

interface InputProps extends React.ComponentPropsWithRef<typeof BaseInput> {}

/** A native `<input>`. `onValueChange` gets the text, `onChange` the event. */
function Input({ className, ...props }: InputProps) {
  return (
    <BaseInput
      data-slot="input"
      className={mergeClassName(
        className,
        'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground border-input flex h-9 w-full min-w-0 border bg-background px-3 py-1 text-base text-foreground transition-colors outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:opacity-50 md:text-sm',
        'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-3',
        'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
      )}
      {...props}
    />
  )
}

export { Input }
export type { InputProps }
