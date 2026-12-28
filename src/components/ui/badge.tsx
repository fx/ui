import { useRender } from '@base-ui/react/use-render'
import { cva, type VariantProps } from 'class-variance-authority'
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react'
import { mergeClassName } from '@/lib/class-name'
import { actionFocus } from '@/lib/focus'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  [
    "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-sm border px-1.5 text-ui-sm font-medium transition-colors [&>svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3",
    actionFocus,
  ],
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        destructive: 'border-frame bg-destructive-surface text-destructive',
        success: 'border-frame bg-success-surface text-success',
        warning: 'border-frame bg-warning-surface text-warning',
        info: 'border-frame bg-info-surface text-info',
        outline: 'border-input text-foreground',
        ghost: 'border-transparent text-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

/** For a single part, if that is an icon. CSS alone cannot tell it from an icon beside a text. */
const iconOnly = "has-[>svg]:aspect-square has-[>svg]:p-0.5 [&>svg:not([class*='size-'])]:size-3.5"

/** The number of elements and texts, also of those in fragments. */
function countParts(node: ReactNode): number {
  return Children.toArray(node).reduce<number>(
    (count, child) =>
      count +
      (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
        ? countParts(child.props.children)
        : 1),
    0,
  )
}

interface ElementProps {
  /** A router's link can have a function. */
  className?: Parameters<typeof mergeClassName>[0]
  children?: ReactNode
}

/** Gives the element that a callback returns the shape for the children that it has in the end. */
function shaped(element: ReactElement): ReactElement {
  const { className, children } = element.props as ElementProps
  if (className === undefined || countParts(children) !== 1) return element
  return cloneElement(element as ReactElement<ElementProps>, {
    className: mergeClassName(className, iconOnly),
  })
}

interface BadgeProps extends useRender.ComponentProps<'span'>, VariantProps<typeof badgeVariants> {}

/** A small label, such as a status or a count. Pass `render` to make it a link. */
function Badge({ className, variant, render, ref, children, ...props }: BadgeProps) {
  // The children of the given element come before those of the badge.
  const given = isValidElement<{ children?: ReactNode }>(render) ? render.props : {}
  const content = 'children' in given ? given.children : children
  return useRender({
    defaultTagName: 'span',
    render: typeof render === 'function' ? (...args) => shaped(render(...args)) : render,
    ref,
    props: {
      'data-slot': 'badge',
      className: cn(
        badgeVariants({ variant }),
        typeof render !== 'function' && countParts(content) === 1 && iconOnly,
        className,
      ),
      children,
      ...props,
    },
  })
}

export { Badge, badgeVariants }
export type { BadgeProps }
