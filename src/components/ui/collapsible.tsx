import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible'
import { ChevronDown } from 'lucide-react'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'
import { actionFocus } from '@/lib/focus'
import { cn } from '@/lib/utils'

interface CollapsibleProps extends React.ComponentPropsWithRef<typeof BaseCollapsible.Root> {}

/** Content that opens and closes with a button. */
function Collapsible(props: CollapsibleProps) {
  return <BaseCollapsible.Root data-slot="collapsible" {...props} />
}

interface CollapsibleTriggerProps
  extends React.ComponentPropsWithRef<typeof BaseCollapsible.Trigger> {
  /**
   * Whether there is a chevron. By default there is one, unless the trigger has an `<svg>` of your
   * own. Set it to `true` when that is decoration.
   */
  indicator?: boolean
}

/**
 * Goes in `Collapsible`: the button that opens and closes it. A chevron after its content turns when
 * it opens. With an `<svg>` of your own in the trigger there is no chevron, unless you set `indicator`:
 * turn that icon instead, such as with `in-data-panel-open:rotate-180`. The content goes in the
 * trigger, not in the `render` element: children of that element would replace it and the chevron.
 */
function CollapsibleTrigger({ className, children, indicator, ...props }: CollapsibleTriggerProps) {
  return (
    <BaseCollapsible.Trigger
      data-slot="collapsible-trigger"
      className={mergeClassName(
        className,
        cn(
          'cursor-pointer',
          indicator === undefined &&
            '[&:has(svg:not([data-slot=collapsible-indicator]))>[data-slot=collapsible-indicator]]:hidden',
          actionFocus,
        ),
      )}
      {...props}
    >
      {children}
      {indicator !== false && (
        <ChevronDown
          aria-hidden="true"
          data-slot="collapsible-indicator"
          className="ms-1 inline size-4 shrink-0 align-[-0.1875em] transition-transform in-data-panel-open:rotate-180 motion-reduce:transition-none"
        />
      )}
    </BaseCollapsible.Trigger>
  )
}

interface CollapsibleContentProps
  extends React.ComponentPropsWithRef<typeof BaseCollapsible.Panel> {}

/** Goes in `Collapsible`: what the button opens and closes. */
function CollapsibleContent({ className, ...props }: CollapsibleContentProps) {
  return (
    <BaseCollapsible.Panel
      data-slot="collapsible-content"
      className={mergeClassName(
        className,
        'overflow-hidden motion-safe:data-open:animate-collapsible-down motion-safe:data-closed:animate-collapsible-up',
      )}
      {...props}
    />
  )
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
export type { CollapsibleProps, CollapsibleTriggerProps, CollapsibleContentProps }
