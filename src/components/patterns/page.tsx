import { useRender } from '@base-ui/react/use-render'
import { cva } from 'class-variance-authority'
import { ChevronRight } from 'lucide-react'
import * as React from 'react'
import { cn } from '@/lib/utils'

interface PageLink {
  label: React.ReactNode
  href: string
  /** Marks the link to the page that is open. */
  current?: boolean
}

interface PageProps extends Omit<useRender.ComponentProps<'main'>, 'title'> {
  /** The `h1`. */
  title: React.ReactNode
  description?: React.ReactNode
  /**
   * Links to the areas of the whole app, above everything else. `current` marks the area that the
   * page belongs to.
   */
  areas?: readonly PageLink[]
  /** Accessible name of the areas. Default "App". */
  areasLabel?: string
  /** The pages above this one. */
  breadcrumbs?: readonly PageLink[]
  /** Links to the views of this page, shown like tabs. */
  navigation?: readonly PageLink[]
  /** Accessible name of the navigation. Default "Views". */
  navigationLabel?: string
  /** Buttons beside the title. */
  actions?: React.ReactNode
  width?: 'narrow' | 'default' | 'full'
  /** A plain click on a relative link inside. Call `event.preventDefault()` if you handle it. */
  onNavigate?: (href: string, event: React.MouseEvent<HTMLElement>) => void
}

const pageVariants = cva('mx-auto flex w-full flex-col gap-6 p-4 sm:p-6', {
  variants: {
    width: { narrow: 'max-w-3xl', default: 'max-w-6xl', full: 'max-w-none' },
  },
  defaultVariants: { width: 'default' },
})

const linkFocus =
  'ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-1 focus-visible:outline-ring/50'

/** The target of a click that would open a relative link in this window, else undefined. */
function clickedHref(event: React.MouseEvent<HTMLElement>): string | undefined {
  if (event.defaultPrevented || event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  // The path also has what is inside an open shadow root. A popup is outside the page.
  const path = event.nativeEvent.composedPath()
  const end = path.indexOf(event.currentTarget)
  const link = (end < 0 ? path : path.slice(0, end)).find(
    (target): target is Element => target instanceof Element && target.matches('a[href]'),
  )
  if (!link || link.hasAttribute('download')) return
  const targeted = link.matches('[target]')
    ? link
    : link.ownerDocument.querySelector('base[target]')
  if (!/^(_self)?$/i.test(targeted?.getAttribute('target') ?? '')) return
  const href = link.getAttribute('href') ?? ''
  // With a scheme or a host. Browsers drop tabs and line breaks, and control characters and spaces
  // (all below `!`) at the start. They read a backslash as a slash.
  const address = href.replace(/[\t\n\r]/g, '')
  return /^[^!-\uffff]*([a-z][a-z\d+.-]*:|[\\/]{2})/i.test(address) ? undefined : href
}

/** The frame of a screen: title, links to other pages, actions and content. */
function Page({
  title,
  description,
  areas = [],
  areasLabel = 'App',
  breadcrumbs = [],
  navigation = [],
  navigationLabel = 'Views',
  actions,
  width,
  onNavigate,
  onClick,
  className,
  children,
  render,
  ref,
  ...props
}: PageProps) {
  return useRender({
    defaultTagName: 'main',
    render,
    ref,
    props: {
      'data-slot': 'page',
      className: cn(pageVariants({ width }), className),
      ...props,
      onClick: (event: React.MouseEvent<HTMLElement>) => {
        onClick?.(event)
        const href = onNavigate && clickedHref(event)
        if (href !== undefined) onNavigate?.(href, event)
      },
      children: (
        <>
          <div data-slot="page-header" className="flex flex-col gap-2">
            {areas.length > 0 && <Areas label={areasLabel} links={areas} />}
            {breadcrumbs.length > 0 && <Breadcrumbs links={breadcrumbs} />}
            <TitleRow
              title={<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>}
              description={description}
              actions={actions}
            />
            {navigation.length > 0 && <Navigation label={navigationLabel} links={navigation} />}
          </div>
          {children}
        </>
      ),
    },
  })
}

function Areas({ label, links }: { label: string; links: readonly PageLink[] }) {
  return (
    <nav aria-label={label} data-slot="page-areas" className="mb-2 border-b pb-2">
      <ul className="flex flex-wrap gap-x-5 gap-y-1">
        {links.map(({ label, href, current }) => (
          <li key={href}>
            <a
              href={href}
              // An area stays current on the pages below it, so this is not "page".
              aria-current={current ? 'true' : undefined}
              className={cn(
                'block py-0.5 text-sm font-medium wrap-anywhere underline-offset-4 transition-colors',
                current
                  ? 'text-foreground underline decoration-2'
                  : 'text-muted-foreground hover:text-foreground hover:underline',
                linkFocus,
              )}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Breadcrumbs({ links }: { links: readonly PageLink[] }) {
  return (
    <nav aria-label="Breadcrumb" data-slot="page-breadcrumbs">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        {links.map(({ label, href, current }, index) => (
          <li key={href} className="flex min-w-0 items-center gap-1">
            {index > 0 && <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />}
            <a
              href={href}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'wrap-anywhere underline-offset-4 hover:text-foreground hover:underline',
                current && 'text-foreground',
                linkFocus,
              )}
            >
              {label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

function Navigation({ label, links }: { label: string; links: readonly PageLink[] }) {
  return (
    <nav aria-label={label} data-slot="page-navigation" className="mt-1 border-b">
      <ul className="flex flex-wrap">
        {links.map(({ label, href, current }) => (
          <li key={href} className="-mb-px">
            <a
              href={href}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'block border-b-2 px-3 py-2 text-sm font-medium wrap-anywhere transition-colors',
                current
                  ? 'border-foreground text-foreground'
                  : 'border-transparent text-muted-foreground hover:border-input hover:text-foreground',
                linkFocus,
              )}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** A heading with its description, and actions beside it or below it when space is short. */
function TitleRow({ title, description, actions }: Omit<PageSectionProps, 'children'>) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1 wrap-anywhere">
        {title}
        {description != null && <div className="text-sm text-muted-foreground">{description}</div>}
      </div>
      {actions != null && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

interface PageSectionProps extends Omit<React.ComponentPropsWithRef<'section'>, 'title'> {
  /** The `h2`, which also names the region. */
  title: React.ReactNode
  description?: React.ReactNode
  /** Buttons beside the title. */
  actions?: React.ReactNode
}

/** A titled part of a page. */
function PageSection({
  title,
  description,
  actions,
  className,
  children,
  ...props
}: PageSectionProps) {
  const titleId = React.useId()
  return (
    <section
      aria-labelledby={titleId}
      data-slot="page-section"
      className={cn('flex min-w-0 flex-col gap-3', className)}
      {...props}
    >
      <TitleRow
        title={
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
        }
        description={description}
        actions={actions}
      />
      {children}
    </section>
  )
}

export { Page, PageSection }
export type { PageLink, PageProps, PageSectionProps }
