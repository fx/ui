import type * as React from 'react'
import { frame, frameHeader, useFramedTitle } from '@/lib/framed-title'
import { cn } from '@/lib/utils'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>
}

/**
 * A box for content that belongs together. Its parts are all optional. In the theme webtui a short
 * title stands in the top line of the frame.
 */
function Card({ className, ref, ...props }: CardProps) {
  return (
    <div
      ref={ref}
      data-slot="card"
      {...frame}
      className={cn(
        'flex flex-col gap-3 rounded-lg border border-frame bg-card py-3 text-ui text-card-foreground',
        className,
      )}
      {...props}
    />
  )
}

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>
}

/** The top of a `Card`, for `CardTitle`, `CardDescription` and `CardAction`. */
function CardHeader({ className, ref, ...props }: CardHeaderProps) {
  return (
    <div
      ref={ref}
      data-slot="card-header"
      {...frameHeader}
      className={cn(
        '@container/card-header grid auto-rows-min items-center gap-x-3 gap-y-1 px-3 has-[data-slot=card-action]:grid-cols-[minmax(0,1fr)_auto] [&.border-b]:pb-3',
        className,
      )}
      {...props}
    />
  )
}

interface CardTitleProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>
}

/** Goes in `CardHeader`. A `<div>`, so put a heading in it if the page needs one. */
function CardTitle({ className, ref, ...props }: CardTitleProps) {
  const framed = useFramedTitle(ref)
  return (
    <div
      {...framed}
      data-slot="card-title"
      className={cn('min-w-0 text-ui font-semibold wrap-break-word', className)}
      {...props}
    />
  )
}

interface CardDescriptionProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>
}

/** Goes in `CardHeader`, after the title, in muted text. */
function CardDescription({ className, ref, ...props }: CardDescriptionProps) {
  return (
    <div
      ref={ref}
      data-slot="card-description"
      className={cn('min-w-0 text-ui text-muted-foreground', className)}
      {...props}
    />
  )
}

interface CardActionProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>
}

/** Goes in `CardHeader`, for a button or menu at the end of it. */
function CardAction({ className, ref, ...props }: CardActionProps) {
  return (
    <div
      ref={ref}
      data-slot="card-action"
      className={cn('col-start-2 self-start justify-self-end', className)}
      {...props}
    />
  )
}

interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>
}

/** The main part of a `Card`, after `CardHeader`. */
function CardContent({ className, ref, ...props }: CardContentProps) {
  return <div ref={ref} data-slot="card-content" className={cn('px-3', className)} {...props} />
}

interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>
}

/** The end of a `Card`, such as for its buttons, in a row. */
function CardFooter({ className, ref, ...props }: CardFooterProps) {
  return (
    <div
      ref={ref}
      data-slot="card-footer"
      className={cn('flex items-center px-3 [&.border-t]:pt-3', className)}
      {...props}
    />
  )
}

export { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter }
export type {
  CardProps,
  CardHeaderProps,
  CardTitleProps,
  CardDescriptionProps,
  CardActionProps,
  CardContentProps,
  CardFooterProps,
}
