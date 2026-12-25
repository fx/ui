import type { ClassValue } from 'clsx'
import { cn } from './utils'

type ClassName<State> = string | ((state: State) => string | undefined) | undefined

/**
 * Joins the classes of a component, `base`, with the `className` of its user, which wins. For the
 * parts of Base UI, whose `className` can also be a function of their state: `clsx` drops functions.
 */
export function mergeClassName<State>(className: ClassName<State>, ...base: ClassValue[]) {
  return typeof className === 'function'
    ? (state: State) => cn(...base, className(state))
    : cn(...base, className)
}
