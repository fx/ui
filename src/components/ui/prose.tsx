import { cva } from 'class-variance-authority'
import type * as React from 'react'
import { cn } from '@/lib/utils'

const proseVariants = cva(
  [
    'prose max-w-none [overflow-wrap:anywhere]',
    '[&>:first-child]:mt-0 [&>:last-child]:mb-0',
    'prose-a:underline-offset-2',
    'prose-code:before:content-none prose-code:after:content-none prose-code:rounded-sm prose-code:bg-current/8 prose-code:px-1 prose-code:py-0.5 prose-code:text-[1em] prose-code:font-normal',
    'prose-pre:whitespace-pre-wrap prose-pre:rounded-lg prose-pre:border prose-pre:border-(--prose-frame) prose-pre:px-3 prose-pre:py-2 prose-pre:text-[1em] prose-pre:leading-[1.4]',
    'prose-kbd:rounded-sm prose-kbd:border prose-kbd:border-(--tw-prose-kbd-shadows) prose-kbd:text-[1em] prose-kbd:shadow-none',
    'prose-table:text-[1em] prose-th:py-1 prose-td:py-1',
    '[&_pre_code]:bg-transparent [&_pre_code]:p-0',
  ],
  {
    variants: {
      size: {
        sm: 'prose-sm text-ui leading-5',
        base: 'prose-base text-[0.875rem] leading-[1.375rem]',
      },
      compactHeadings: {
        true: [
          'prose-h1:text-[1em] prose-h1:font-semibold prose-h1:mt-3 prose-h1:mb-1',
          'prose-h2:text-[1em] prose-h2:font-semibold prose-h2:mt-3 prose-h2:mb-1',
          'prose-h3:text-[1em] prose-h3:font-semibold prose-h3:mt-3 prose-h3:mb-1',
          'prose-h4:text-[1em] prose-h4:font-medium prose-h4:mt-3 prose-h4:mb-1',
          '[&_:is(h5,h6)]:text-[1em] [&_:is(h5,h6)]:font-medium [&_:is(h5,h6)]:mt-3 [&_:is(h5,h6)]:mb-1',
        ],
        false: '',
      },
    },
    defaultVariants: {
      size: 'base',
      compactHeadings: false,
    },
  },
)

interface ProseProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'base'
  /** Keep headings at body size so rendered content never outweighs a surrounding header. */
  compactHeadings?: boolean
  ref?: React.Ref<HTMLDivElement>
}

/**
 * Typography wrapper for rich text (rendered Markdown, articles) in the text colour of what it is
 * placed on. It styles React children only; parse Markdown or HTML into React nodes first.
 */
function Prose({ size, compactHeadings, className, ref, ...props }: ProseProps) {
  return (
    <div
      ref={ref}
      data-slot="prose"
      className={cn(proseVariants({ size, compactHeadings }), className)}
      {...props}
    />
  )
}

export { Prose, proseVariants }
export type { ProseProps }
