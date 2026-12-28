import type * as React from 'react'
import { fieldFocus } from '@/lib/focus'
import { cn } from '@/lib/utils'

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: React.Ref<HTMLTextAreaElement>
}

/** A native `<textarea>`. In browsers with `field-sizing` it grows with its text. */
function Textarea({ className, ref, ...props }: TextareaProps) {
  return (
    <textarea
      ref={ref}
      data-slot="textarea"
      className={cn(
        'flex min-h-16 w-full rounded-md border border-input bg-field px-2 py-1 text-entry text-field-foreground transition-colors placeholder:text-field-muted disabled:pointer-events-none disabled:opacity-50',
        fieldFocus,
        '[field-sizing:content]',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
export type { TextareaProps }
