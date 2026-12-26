import { fireEvent, render, screen, within } from '@testing-library/react'
import { createRef } from 'react'
import { createPortal } from 'react-dom'
import { describe, expect, it, vi } from 'vitest'
import { EmptyState } from '../empty-state'
import { Page, PageSection } from '../page'

describe('Page', () => {
  it('renders the title, description, actions and content in main', () => {
    const ref = createRef<HTMLElement>()
    render(
      <Page
        ref={ref}
        title="Plants"
        description="Everything in the garden"
        actions={<button type="button">New plant</button>}
        className="custom"
        id="plants"
      >
        <p>Content</p>
      </Page>,
    )
    const main = screen.getByRole('main')
    expect(main).toBe(ref.current)
    expect(main).toHaveAttribute('data-slot', 'page')
    expect(main).toHaveAttribute('id', 'plants')
    expect(main).toHaveClass('custom', 'max-w-6xl')
    expect(screen.getByRole('heading', { level: 1, name: 'Plants' })).toBeInTheDocument()
    expect(main).toHaveTextContent('Everything in the garden')
    expect(within(main).getByRole('button', { name: 'New plant' })).toBeInTheDocument()
    expect(within(main).getByText('Content')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('renders another element with render, and another width', () => {
    render(<Page title="Plants" width="narrow" render={<article />} />)
    expect(screen.queryByRole('main')).not.toBeInTheDocument()
    expect(screen.getByRole('article')).toHaveClass('max-w-3xl')
  })

  it('marks the current link in the breadcrumbs and the navigation', () => {
    render(
      <Page
        title="Fern"
        breadcrumbs={[
          { label: 'Garden', href: '/' },
          { label: 'Fern', href: '/fern', current: true },
        ]}
        navigation={[
          { label: 'List', href: '/list', current: true },
          { label: 'Beds', href: '/beds' },
        ]}
      />,
    )
    const breadcrumbs = within(screen.getByRole('navigation', { name: 'Breadcrumb' }))
    expect(breadcrumbs.getByRole('link', { name: 'Garden' })).not.toHaveAttribute('aria-current')
    expect(breadcrumbs.getByRole('link', { name: 'Fern' })).toHaveAttribute('aria-current', 'page')
    const views = within(screen.getByRole('navigation', { name: 'Views' }))
    expect(views.getByRole('link', { name: 'List' })).toHaveAttribute('aria-current', 'page')
    expect(views.getByRole('link', { name: 'Beds' })).not.toHaveAttribute('aria-current')
  })

  describe('areas', () => {
    const areas = [
      { label: 'Garden', href: '/', current: true },
      { label: 'Tools', href: '/tools' },
    ]

    it('draws them first and marks the current one', () => {
      render(
        <Page
          title="Fern"
          areas={areas}
          breadcrumbs={[{ label: 'Plants', href: '/plants' }]}
          navigation={[{ label: 'Notes', href: '/fern/notes' }]}
        />,
      )
      const app = screen.getByRole('navigation', { name: 'App' })
      expect(app).toHaveAttribute('data-slot', 'page-areas')
      const parts = [
        app,
        screen.getByRole('navigation', { name: 'Breadcrumb' }),
        screen.getByRole('heading', { level: 1 }),
        screen.getByRole('navigation', { name: 'Views' }),
      ]
      expect([...screen.getByRole('main').querySelectorAll('nav, h1')]).toEqual(parts)
      expect(within(app).getAllByRole('listitem')).toHaveLength(2)
      const garden = within(app).getByRole('link', { name: 'Garden' })
      expect(garden).toHaveAttribute('href', '/')
      expect(garden).toHaveAttribute('aria-current', 'true')
      const tools = within(app).getByRole('link', { name: 'Tools' })
      expect(tools).toHaveAttribute('href', '/tools')
      expect(tools).not.toHaveAttribute('aria-current')
    })

    it('takes another name', () => {
      render(<Page title="Fern" areas={areas} areasLabel="Allotment" />)
      expect(screen.getByRole('navigation')).toHaveAccessibleName('Allotment')
    })

    it.each([[undefined], [[]]])('draws nothing for %j', (none) => {
      render(<Page title="Fern" {...(none && { areas: none })} areasLabel="Allotment" />)
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    })

    it('reports a click to onNavigate', () => {
      const onNavigate = vi.fn((_: string, event: React.MouseEvent) => event.preventDefault())
      render(<Page title="Fern" areas={areas} onNavigate={onNavigate} />)
      expect(fireEvent.click(screen.getByRole('link', { name: 'Tools' }))).toBe(false)
      expect(onNavigate).toHaveBeenCalledExactlyOnceWith('/tools', expect.anything())
    })

    it('keeps the focus on a link when the rest of the page changes', () => {
      const { rerender } = render(
        <Page title="Fern" areas={areas} breadcrumbs={[{ label: 'Plants', href: '/plants' }]}>
          <p>Water it twice a week.</p>
        </Page>,
      )
      const tools = screen.getByRole('link', { name: 'Tools' })
      tools.focus()
      rerender(
        <Page
          title="Spade"
          areas={areas.map((area) => ({ ...area, current: area.href === '/tools' }))}
        >
          <ul />
        </Page>,
      )
      expect(screen.getByRole('link', { name: 'Tools' })).toBe(tools)
      expect(tools).toHaveFocus()
      expect(tools).toHaveAttribute('aria-current', 'true')
      expect(screen.getByRole('link', { name: 'Garden' })).not.toHaveAttribute('aria-current')
    })
  })

  describe('onNavigate', () => {
    function setup(link: React.ReactNode) {
      const onNavigate = vi.fn((_: string, event: React.MouseEvent) => event.preventDefault())
      const onClick = vi.fn()
      render(
        <Page title="Plants" onNavigate={onNavigate} onClick={onClick}>
          {link}
        </Page>,
      )
      return { onNavigate, onClick }
    }

    it('gets the address of a plain click inside a relative link', () => {
      const { onNavigate, onClick } = setup(
        <a href="/plants/1?tab=notes">
          <span>Fern</span>
        </a>,
      )
      expect(fireEvent.click(screen.getByText('Fern'))).toBe(false)
      expect(onNavigate).toHaveBeenCalledExactlyOnceWith('/plants/1?tab=notes', expect.anything())
      expect(onClick).toHaveBeenCalledOnce()
    })

    it.each([
      '#fern',
      '?page=2',
      'fern-1/notes',
      './a:b',
      '/a://b',
      '\u00a0https://a',
    ])('counts %s as relative', (href) => {
      const { onNavigate } = setup(<a href={href}>Fern</a>)
      fireEvent.click(screen.getByText('Fern'))
      expect(onNavigate).toHaveBeenCalledOnce()
    })

    it('passes the address as written', () => {
      const { onNavigate } = setup(<a href={'/plants\t/1'}>Fern</a>)
      fireEvent.click(screen.getByText('Fern'))
      expect(onNavigate).toHaveBeenCalledExactlyOnceWith('/plants\t/1', expect.anything())
    })

    it('sees links in a portal and with target _self', () => {
      const { onNavigate } = setup(
        createPortal(
          <a href="/fern" target="_self">
            Fern
          </a>,
          document.body,
        ),
      )
      fireEvent.click(screen.getByText('Fern'))
      expect(onNavigate).toHaveBeenCalledOnce()
    })

    it('sees links in an open shadow root', () => {
      const { onNavigate } = setup(<div data-testid="host" />)
      const root = screen.getByTestId('host').attachShadow({ mode: 'open' })
      root.innerHTML = '<a href="/fern"><b>Fern</b></a>'
      fireEvent.click(root.querySelector('b') ?? expect.fail())
      expect(onNavigate).toHaveBeenCalledExactlyOnceWith('/fern', expect.anything())
    })

    it('follows the target of a base element, unless the link has its own', () => {
      const base = document.createElement('base')
      base.target = '_blank'
      document.head.append(base)
      const { onNavigate } = setup(
        <>
          <a href="/fern">Fern</a>
          <a href="/moss" target="_self">
            Moss
          </a>
        </>,
      )
      window.addEventListener('click', (event) => event.preventDefault(), { once: true })
      fireEvent.click(screen.getByText('Fern'))
      expect(onNavigate).not.toHaveBeenCalled()
      fireEvent.click(screen.getByText('Moss'))
      expect(onNavigate).toHaveBeenCalledOnce()
      base.remove()
    })

    it('leaves a link around the page alone', () => {
      const onNavigate = vi.fn()
      render(
        <a href="#garden">
          <Page title="Plants" onNavigate={onNavigate} />
        </a>,
      )
      fireEvent.click(screen.getByText('Plants'))
      expect(onNavigate).not.toHaveBeenCalled()
    })

    // The page itself stops the click here, because jsdom cannot navigate.
    const stop = (event: Event) => event.preventDefault()

    it.each<[string, React.ComponentProps<'a'>, MouseEventInit?]>([
      ['an address with a scheme', { href: 'https://example.com/' }],
      ['a mail address', { href: 'mailto:fern@example.com' }],
      ['an address with a host', { href: '//example.com/' }],
      ['a host after backslashes', { href: '/\\example.com' }],
      ['a host after a tab', { href: '/\t/example.com' }],
      ['a scheme with a line break', { href: 'mail\nto:fern@example.com' }],
      ['a scheme after a control character', { href: '\u0001 https://example.com/' }],
      ['a new window', { href: '/fern', target: '_blank' }],
      ['a download', { href: '/fern', download: true }],
      ['a click that is already handled', { href: '/fern', onClick: (e) => e.preventDefault() }],
      ['an anchor without an address', {}],
      ['ctrl', { href: '/fern' }, { ctrlKey: true }],
      ['meta', { href: '/fern' }, { metaKey: true }],
      ['shift', { href: '/fern' }, { shiftKey: true }],
      ['alt', { href: '/fern' }, { altKey: true }],
      ['another button', { href: '/fern' }, { button: 1 }],
    ])('leaves %s alone', (_, props, init) => {
      const { onNavigate } = setup(<a {...props}>Fern</a>)
      window.addEventListener('click', stop, { once: true })
      fireEvent.click(screen.getByText('Fern'), init)
      window.removeEventListener('click', stop)
      expect(onNavigate).not.toHaveBeenCalled()
    })
  })
})

describe('PageSection', () => {
  it('is a region named by its heading', () => {
    const ref = createRef<HTMLElement>()
    render(
      <PageSection
        ref={ref}
        title="Notes"
        description="The latest first"
        actions={<button type="button">Add</button>}
        className="custom"
      >
        Watered
      </PageSection>,
    )
    const section = screen.getByRole('region', { name: 'Notes' })
    expect(section).toBe(ref.current)
    expect(section).toHaveClass('custom')
    expect(section).toHaveAttribute('data-slot', 'page-section')
    expect(section).toHaveTextContent('The latest first')
    expect(section).toHaveTextContent('Watered')
    expect(within(section).getByRole('heading', { level: 2 })).toHaveTextContent('Notes')
    expect(within(section).getByRole('button', { name: 'Add' })).toBeInTheDocument()
  })
})

describe('EmptyState', () => {
  it('renders its parts without a heading', () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <EmptyState ref={ref} title="No plants" description="Add the first one" className="custom">
        <button type="button">New plant</button>
      </EmptyState>,
    )
    expect(ref.current).toHaveAttribute('data-slot', 'empty-state')
    expect(ref.current).toHaveClass('custom')
    expect(ref.current).toHaveTextContent('No plantsAdd the first one')
    expect(screen.getByRole('button', { name: 'New plant' })).toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })
})
