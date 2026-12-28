import type * as React from 'react'
import { cn } from '@/lib/utils'

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>
}

/** Stands in for content while it loads. It has no size of its own: set one with `className`. */
function Skeleton({ className, ref, ...props }: SkeletonProps) {
  return (
    <div
      ref={ref}
      data-slot="skeleton"
      className={cn('animate-pulse rounded-sm bg-secondary motion-reduce:animate-none', className)}
      {...props}
    />
  )
}

export { Skeleton }
export type { SkeletonProps }
