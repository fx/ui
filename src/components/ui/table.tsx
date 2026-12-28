import type * as React from 'react'
import { cn } from '@/lib/utils'

interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  ref?: React.Ref<HTMLTableElement>
}

/**
 * A native `<table>` that scrolls sideways when it is too wide. Its props go to the `<table>`, not
 * to the box around it.
 */
function Table({ className, ref, ...props }: TableProps) {
  return (
    <div
      data-slot="table-wrapper"
      className="relative w-full overflow-x-auto rounded-lg border border-frame bg-card bg-clip-padding text-card-foreground"
    >
      <table
        ref={ref}
        data-slot="table"
        className={cn('w-full caption-bottom border-collapse text-ui', className)}
        {...props}
      />
    </div>
  )
}

interface TableHeaderProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  ref?: React.Ref<HTMLTableSectionElement>
}

/** Goes in `Table`, around the `TableRow` with the names of the columns. */
function TableHeader({ className, ref, ...props }: TableHeaderProps) {
  return (
    <thead
      ref={ref}
      data-slot="table-header"
      className={cn('border-b border-frame bg-inset text-inset-foreground', className)}
      {...props}
    />
  )
}

interface TableBodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  ref?: React.Ref<HTMLTableSectionElement>
}

/** Goes in `Table`, around the rows with the data. */
function TableBody({ className, ref, ...props }: TableBodyProps) {
  return <tbody ref={ref} data-slot="table-body" className={cn(className)} {...props} />
}

interface TableFooterProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  ref?: React.Ref<HTMLTableSectionElement>
}

/** Goes in `Table`, after the body, around rows such as totals. */
function TableFooter({ className, ref, ...props }: TableFooterProps) {
  return (
    <tfoot
      ref={ref}
      data-slot="table-footer"
      className={cn(
        'border-t border-border bg-inset font-medium text-inset-foreground [&>tr:last-child]:border-b-0',
        className,
      )}
      {...props}
    />
  )
}

interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  ref?: React.Ref<HTMLTableRowElement>
}

/**
 * Goes in `TableHeader`, `TableBody` or `TableFooter`: a row of `TableHead` or `TableCell`. With
 * `aria-selected`, `aria-current` or `data-state="selected"` it is drawn as selected.
 */
function TableRow({ className, ref, ...props }: TableRowProps) {
  return (
    <tr
      ref={ref}
      data-slot="table-row"
      className={cn(
        'border-b border-border last:border-b-0 hover:bg-accent',
        'aria-selected:bar-selected data-[state=selected]:bar-selected aria-selected:[&>:first-child]:mark-start data-[state=selected]:[&>:first-child]:mark-start',
        'aria-[current]:not-aria-[current=false]:bar-selected aria-[current]:not-aria-[current=false]:[&>:first-child]:mark-start',
        className,
      )}
      {...props}
    />
  )
}

interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  ref?: React.Ref<HTMLTableCellElement>
}

/** Goes in `TableRow`: a cell that names its column, or its row with `scope="row"`. */
function TableHead({ className, ref, ...props }: TableHeadProps) {
  return (
    <th
      ref={ref}
      data-slot="table-head"
      className={cn(
        'h-7 px-2 py-1 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0',
        className,
      )}
      {...props}
    />
  )
}

interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  ref?: React.Ref<HTMLTableCellElement>
}

/** Goes in `TableRow`: a cell with data. */
function TableCell({ className, ref, ...props }: TableCellProps) {
  return (
    <td
      ref={ref}
      data-slot="table-cell"
      className={cn(
        'h-7 px-2 py-1 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0',
        className,
      )}
      {...props}
    />
  )
}

interface TableCaptionProps extends React.HTMLAttributes<HTMLTableCaptionElement> {
  ref?: React.Ref<HTMLTableCaptionElement>
}

/** Goes first in `Table`: its title, by default drawn below it. */
function TableCaption({ className, ref, ...props }: TableCaptionProps) {
  return (
    <caption
      ref={ref}
      data-slot="table-caption"
      className={cn('px-2 py-1.5 text-ui-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export { Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption }
export type {
  TableProps,
  TableHeaderProps,
  TableBodyProps,
  TableFooterProps,
  TableRowProps,
  TableHeadProps,
  TableCellProps,
  TableCaptionProps,
}
