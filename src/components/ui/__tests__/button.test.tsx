import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { Button } from '../button'

describe('Button', () => {
  describe('render', () => {
    it('renders the given element instead of a button', () => {
      render(<Button nativeButton={false} render={<a href="/home">Go Home</a>} />)
      const link = screen.getByRole('button', { name: 'Go Home' })
      expect(link).toBeInTheDocument()
      expect(link.tagName).toBe('A')
      expect(link).toHaveAttribute('href', '/home')
    })

    it('applies variant classes to the given element', () => {
      render(
        <Button variant="destructive" nativeButton={false} render={<a href="/delete">Delete</a>} />,
      )
      const link = screen.getByRole('button')
      expect(link.className).toContain('bg-destructive')
    })

    it('applies size classes to the given element', () => {
      render(<Button size="sm" nativeButton={false} render={<a href="/small">Small</a>} />)
      const link = screen.getByRole('button')
      expect(link.className).toContain('text-ui-sm')
    })

    it('forwards ref to the given element', () => {
      const ref = createRef<HTMLAnchorElement>()
      render(<Button ref={ref} nativeButton={false} render={<a href="/ref">Ref test</a>} />)
      expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    })

    it('keeps data-slot', () => {
      render(<Button nativeButton={false} render={<a href="/slot">Slot test</a>} />)
      const link = screen.getByRole('button')
      expect(link).toHaveAttribute('data-slot', 'button')
    })

    it.each([
      ['default', 'py-(--control-pad-md)'],
      ['xs', 'py-(--control-pad-xs)'],
      ['sm', 'py-(--control-pad-sm)'],
      ['lg', 'py-(--control-pad-lg)'],
      ['icon-xs', 'size-(--control-xs)'],
      ['icon-lg', 'size-(--control-lg)'],
    ] as const)('has a height for %s that a class or a style of the caller replaces', (size, own) => {
      render(<Button size={size}>Save</Button>)
      const button = screen.getByRole('button')
      expect(button).toHaveClass(own, 'border')
      // A minimum height would win over a plain `height` of the caller.
      expect(button.className).not.toMatch(/(^| )min-h-/)
    })

    it('gives up its own size and colours for those of the caller', () => {
      render(<Button size="icon" className="size-12 bg-card text-foreground outline-info" />)
      const button = screen.getByRole('button')
      expect(button).toHaveClass('size-12', 'bg-card', 'text-foreground', 'outline-info')
      expect(button).not.toHaveClass('size-(--control-md)')
      expect(button).not.toHaveClass('bg-primary')
      expect(button).not.toHaveClass('outline-ring')
    })

    it('merges custom className', () => {
      render(
        <Button
          className="custom-class"
          nativeButton={false}
          render={<a href="/custom">Custom</a>}
        />,
      )
      const link = screen.getByRole('button')
      expect(link.className).toContain('custom-class')
    })
  })

  it('renders with children', () => {
    render(<Button>Click me</Button>)
    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument()
  })

  it('has data-slot attribute', () => {
    render(<Button>Test</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('data-slot', 'button')
  })

  it('applies default variant classes', () => {
    render(<Button>Default</Button>)
    const button = screen.getByRole('button')
    expect(button.className).toContain('bg-primary')
  })

  it('applies destructive variant', () => {
    render(<Button variant="destructive">Delete</Button>)
    const button = screen.getByRole('button')
    expect(button.className).toContain('bg-destructive')
    expect(button.className).toContain('hover:bg-destructive-hover')
  })

  it('applies outline variant', () => {
    render(<Button variant="outline">Outline</Button>)
    const button = screen.getByRole('button')
    expect(button.className).toContain('border')
  })

  it('applies secondary variant', () => {
    render(<Button variant="secondary">Secondary</Button>)
    const button = screen.getByRole('button')
    expect(button.className).toContain('bg-secondary')
  })

  it('applies ghost variant', () => {
    render(<Button variant="ghost">Ghost</Button>)
    const button = screen.getByRole('button')
    expect(button.className).toContain('hover:bg-accent')
  })

  it('applies link variant', () => {
    render(<Button variant="link">Link</Button>)
    const button = screen.getByRole('button')
    expect(button.className).toContain('underline-offset-4')
  })

  it('applies size variants', () => {
    render(<Button size="sm">Small</Button>)
    const button = screen.getByRole('button')
    expect(button.className).toContain('text-ui-sm')
  })

  it('applies icon size', () => {
    render(<Button size="icon">I</Button>)
    const button = screen.getByRole('button')
    expect(button.className).toContain('size-(--control-md)')
  })

  it.each([
    ['default', 'py-(--control-pad-md)'],
    ['xs', 'py-(--control-pad-xs)'],
    ['sm', 'py-(--control-pad-sm)'],
    ['lg', 'py-(--control-pad-lg)'],
    ['icon-xs', 'size-(--control-xs)'],
    ['icon-lg', 'size-(--control-lg)'],
  ] as const)('has a height for %s that a class or a style of the caller replaces', (size, own) => {
    render(<Button size={size}>Save</Button>)
    const button = screen.getByRole('button')
    expect(button).toHaveClass(own, 'border')
    // A minimum height would win over a plain `height` of the caller.
    expect(button.className).not.toMatch(/(^| )min-h-/)
  })

  it('gives up its own size and colours for those of the caller', () => {
    render(<Button size="icon" className="size-12 bg-card text-foreground outline-info" />)
    const button = screen.getByRole('button')
    expect(button).toHaveClass('size-12', 'bg-card', 'text-foreground', 'outline-info')
    expect(button).not.toHaveClass('size-(--control-md)')
    expect(button).not.toHaveClass('bg-primary')
    expect(button).not.toHaveClass('outline-ring')
  })

  it('merges custom className', () => {
    render(<Button className="custom-class">Test</Button>)
    const button = screen.getByRole('button')
    expect(button.className).toContain('custom-class')
  })

  it('supports disabled state', () => {
    render(<Button disabled>Disabled</Button>)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('forwards ref', () => {
    const ref = createRef<HTMLButtonElement>()
    render(<Button ref={ref}>Ref</Button>)
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })
})
