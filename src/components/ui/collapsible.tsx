import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible'
import type * as React from 'react'
import { mergeClassName } from '@/lib/class-name'

interface CollapsibleProps extends React.ComponentPropsWithRef<typeof BaseCollapsible.Root> {}

/** Content that opens and closes with a button. */
function Collapsible(props: CollapsibleProps) {
  return <BaseCollapsible.Root data-slot="collapsible" {...props} />
}

interface CollapsibleTriggerProps
  extends React.ComponentPropsWithRef<typeof BaseCollapsible.Trigger> {}

/** Goes in `Collapsible`: the button that opens and closes it. */
function CollapsibleTrigger(props: CollapsibleTriggerProps) {
  return <BaseCollapsible.Trigger data-slot="collapsible-trigger" {...props} />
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
