import type * as React from 'react'
import { insetFocus } from '@/lib/focus'
import { cn } from '@/lib/utils'
import { CopyButton, type CopyButtonProps } from './copy-button'

type CommandBlockProps = Omit<
  React.ComponentProps<'div'>,
  'children' | 'dangerouslySetInnerHTML'
> & {
  commands: string[]
  label?: string
  /** Copies the commands instead of the browser's clipboard, as in `CopyButton`. */
  copy?: CopyButtonProps['copy']
}

/**
 * Commands for a terminal, each on a line of its own after a `$`, with a button that copies all of
 * them.
 */
function CommandBlock({ commands, label, copy, className, ...props }: CommandBlockProps) {
  return (
    <div
      data-slot="command-block"
      className={cn(
        'flex min-w-0 flex-col rounded-lg border border-frame bg-inset text-inset-foreground',
        className,
      )}
      {...props}
    >
      {label && (
        <div className="border-b border-border px-3 py-1 text-ui-sm text-muted-foreground">
          {label}
        </div>
      )}
      <div className="flex">
        <pre
          className={cn(
            'min-w-0 flex-1 overflow-x-auto pl-3 text-ui py-[calc((var(--control-md)-1.125rem)/2+0.25rem)]',
            insetFocus,
          )}
        >
          {commands.map((command, index) => (
            <code key={`${index}-${command}`} className="block">
              <span aria-hidden="true" className="select-none text-muted-foreground">
                ${' '}
              </span>
              {command}
            </code>
          ))}
        </pre>
        <div className="shrink-0 p-1">
          <CopyButton text={commands.join('\n')} copy={copy} className="text-muted-foreground" />
        </div>
      </div>
    </div>
  )
}

export { CommandBlock }
export type { CommandBlockProps }
