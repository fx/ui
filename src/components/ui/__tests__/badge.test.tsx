import { render, screen } from '@testing-library/react'
import { createRef, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { Badge } from '../badge'

describe('Badge', () => {
  it('renders with children', () => {
    render(<Badge>Status</Badge>)
    expect(screen.getByText('Status')).toBeInTheDocument()
  })

  it('has data-slot attribute', () => {
    render(<Badge>Test</Badge>)
    expect(screen.getByText('Test')).toHaveAttribute('data-slot', 'badge')
  })

  it('renders as a span element', () => {
    render(<Badge>Test</Badge>)
    expect(screen.getByText('Test').tagName).toBe('SPAN')
  })

  it('applies default variant', () => {
    render(<Badge>Default</Badge>)
    expect(screen.getByText('Default').className).toContain('bg-primary')
  })

  it('applies secondary variant', () => {
    render(<Badge variant="secondary">Secondary</Badge>)
    expect(screen.getByText('Secondary').className).toContain('bg-secondary')
  })

  it.each([
    'destructive',
    'success',
    'warning',
    'info',
  ] as const)('draws %s as a status, with a surface and a text of its own', (variant) => {
    render(<Badge variant={variant}>Status</Badge>)
    expect(screen.getByText('Status')).toHaveClass(`bg-${variant}-surface`, `text-${variant}`)
  })

  it('takes other colours for a status from the caller', () => {
    render(
      <Badge variant="success" className="bg-card text-info">
        Watered
      </Badge>,
    )
    const badge = screen.getByText('Watered')
    expect(badge).toHaveClass('bg-card', 'text-info')
    expect(badge).not.toHaveClass('bg-success-surface')
    expect(badge).not.toHaveClass('text-success')
  })

  it('applies outline variant', () => {
    render(<Badge variant="outline">Outline</Badge>)
    expect(screen.getByText('Outline')).toHaveClass('border-input', 'text-foreground')
  })

  it('applies ghost variant', () => {
    render(<Badge variant="ghost">Ghost</Badge>)
    expect(screen.getByText('Ghost').className).toContain('border-transparent')
  })

  it('merges custom className', () => {
    render(<Badge className="custom-class">Test</Badge>)
    expect(screen.getByText('Test').className).toContain('custom-class')
  })

  describe('render', () => {
    it('renders the given element instead of a span', () => {
      render(<Badge render={<a href="/link">Link Badge</a>} />)
      const link = screen.getByRole('link', { name: 'Link Badge' })
      expect(link).toBeInTheDocument()
      expect(link.tagName).toBe('A')
      expect(link).toHaveAttribute('href', '/link')
    })

    it('applies variant classes to the given element', () => {
      render(<Badge variant="destructive" render={<a href="/delete">Delete</a>} />)
      const link = screen.getByRole('link')
      expect(link).toHaveClass('bg-destructive-surface')
    })

    it('keeps data-slot', () => {
      render(<Badge render={<a href="/slot">Slot test</a>} />)
      const link = screen.getByRole('link')
      expect(link).toHaveAttribute('data-slot', 'badge')
    })

    it('accepts a function', () => {
      render(<Badge render={(props) => <strong {...props} />}>New</Badge>)
      expect(screen.getByText('New').tagName).toBe('STRONG')
      expect(screen.getByText('New')).toHaveAttribute('data-slot', 'badge')
    })
  })

  describe('icon-only auto-sizing', () => {
    it('includes aspect-square class for icon-only badges', () => {
      render(
        <Badge data-testid="icon-badge">
          <svg data-testid="icon" />
        </Badge>,
      )
      const badge = screen.getByTestId('icon-badge')
      expect(badge.className).toContain('aspect-square')
    })

    it('leaves an icon beside a text alone', () => {
      render(
        <Badge>
          <svg />
          Watered
        </Badge>,
      )
      expect(screen.getByText('Watered').className).not.toContain('aspect-square')
    })

    it('looks into fragments and into the given element', () => {
      const both = (
        <>
          <svg />
          Watered
        </>
      )
      const squares = [
        <Badge key="fragment">{both}</Badge>,
        <Badge key="link" render={<a href="#watered">{both}</a>} />,
        <Badge
          key="icon"
          render={
            <a href="#icon">
              <svg />
            </a>
          }
        />,
        <Badge key="own children" render={<strong />}>
          <svg />
        </Badge>,
      ].map((badge) => {
        const { container } = render(badge)
        return container.firstElementChild?.classList.contains('has-[>svg]:aspect-square')
      })
      expect(squares).toEqual([false, false, true, true])
    })

    it('looks at the element that a callback returns, and keeps its ref and props', () => {
      const ref = createRef<HTMLElement>()
      const { rerender } = render(
        <Badge
          ref={ref}
          render={(props) => (
            <strong {...props} title="Done">
              <svg />
            </strong>
          )}
        >
          Watered
        </Badge>,
      )
      expect(ref.current).toBe(screen.getByTitle('Done'))
      expect(ref.current).toHaveClass('has-[>svg]:aspect-square', 'bg-primary')
      rerender(
        <Badge
          render={({ children, ...props }) => (
            <strong {...props} title="Done">
              {children} Watered
            </strong>
          )}
        >
          <svg />
        </Badge>,
      )
      expect(screen.getByTitle('Done')).not.toHaveClass('has-[>svg]:aspect-square')
    })

    it('keeps a class name that is a function of the state', () => {
      const Link = ({
        className,
        children,
      }: {
        className: (state: { current: boolean }) => string | undefined
        children?: ReactNode
      }) => <b className={className({ current: true })}>{children}</b>
      render(
        <Badge
          render={({ className }) => (
            <Link className={({ current }) => `${className} ${current ? 'font-bold' : ''}`}>
              <svg aria-label="Done" />
            </Link>
          )}
        />,
      )
      expect(screen.getByLabelText('Done').parentElement).toHaveClass(
        'has-[>svg]:aspect-square',
        'bg-primary',
        'font-bold',
      )
    })
  })
})
