import type * as React from 'react'
import { cn } from '@/lib/utils'

interface EmptyStateProps extends Omit<React.ComponentPropsWithRef<'div'>, 'title'> {
  title: React.ReactNode
  description?: React.ReactNode
  /** Actions, such as a button. */
  children?: React.ReactNode
}

/** Stands in for content that is not there. */
function EmptyState({ title, description, children, className, ...props }: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'flex flex-col items-center gap-1 rounded-lg border px-3 py-8 text-center text-ui wrap-anywhere',
        className,
      )}
      {...props}
    >
      <div data-slot="empty-state-title" className="font-medium">
        {title}
      </div>
      {description != null && (
        <div data-slot="empty-state-description" className="max-w-prose text-muted-foreground">
          {description}
        </div>
      )}
      {children != null && (
        <div
          data-slot="empty-state-actions"
          className="mt-2 flex flex-wrap justify-center gap-2 empty:hidden"
        >
          {children}
        </div>
      )}
    </div>
  )
}

export { EmptyState }
export type { EmptyStateProps }
