import * as React from 'react'
import { insetFocus } from '@/lib/focus'
import { cn } from '@/lib/utils'
import { CopyButton, type CopyButtonProps } from './copy-button'

type TextBlockProps = Omit<React.ComponentProps<'div'>, 'children' | 'dangerouslySetInnerHTML'> & {
  text: string
  label?: string
  /** Copies the text instead of the browser's clipboard, as in `CopyButton`. */
  copy?: CopyButtonProps['copy']
}

/**
 * Preformatted text exactly as given, such as JSON or a log, with a button beside it that copies
 * all of it. Long lines scroll. Set a maximum height with `style` or a class: the text then scrolls
 * under the label. The height includes the label: `6rem` is enough for a label of one line, and a
 * longer label needs more.
 */
function TextBlock({ text, label, copy, className, ...props }: TextBlockProps) {
  const labelId = React.useId()
  const preRef = React.useRef<HTMLPreElement>(null)
  const codeRef = React.useRef<HTMLElement>(null)
  const [overflows, setOverflows] = React.useState(false)

  React.useLayoutEffect(() => {
    const pre = preRef.current
    const code = codeRef.current
    if (!pre || !code || typeof ResizeObserver === 'undefined') return
    const measure = () =>
      setOverflows(pre.scrollWidth > pre.clientWidth || pre.scrollHeight > pre.clientHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(pre)
    observer.observe(code)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      data-slot="text-block"
      className={cn(
        'flex min-w-0 flex-col rounded-lg border border-frame bg-inset text-inset-foreground',
        className,
      )}
      {...props}
    >
      {label && (
        <div
          id={labelId}
          className="shrink-0 border-b border-border px-3 py-1 text-ui-sm text-muted-foreground"
        >
          {label}
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for forms */}
        <pre
          ref={preRef}
          role="group"
          aria-label={label ? undefined : 'Text'}
          aria-labelledby={label ? labelId : undefined}
          // Safari's keyboard does not scroll it otherwise. With -1 it keeps the focus that it has.
          tabIndex={overflows ? 0 : -1}
          className={cn('min-w-0 flex-1 overflow-auto text-ui', insetFocus)}
        >
          {/* As wide as the longest line, so that the padding after it scrolls too. One line is as high
              as the button beside it. */}
          <code
            ref={codeRef}
            className="block w-fit min-w-full px-3 py-[calc((var(--control-md)-1.125rem)/2+0.25rem)]"
          >
            {text}
          </code>
        </pre>
        <div className="shrink-0 p-1">
          <CopyButton text={text} copy={copy} className="text-muted-foreground" />
        </div>
      </div>
    </div>
  )
}

export { TextBlock }
export type { TextBlockProps }
