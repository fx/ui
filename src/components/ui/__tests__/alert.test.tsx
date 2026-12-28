import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { Alert, AlertDescription, AlertTitle } from '../alert'

describe('Alert', () => {
  it('renders with children', () => {
    render(<Alert>Alert content</Alert>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('has data-slot attribute', () => {
    render(<Alert>Alert</Alert>)
    expect(screen.getByRole('alert')).toHaveAttribute('data-slot', 'alert')
  })

  it('has role=alert', () => {
    render(<Alert>Alert</Alert>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('applies default variant', () => {
    render(<Alert>Default</Alert>)
    expect(screen.getByRole('alert')).toHaveClass('border-frame', 'bg-card')
  })

  it.each([
    'destructive',
    'success',
    'warning',
    'info',
  ] as const)('draws %s with a surface and a text of its own', (variant) => {
    render(<Alert variant={variant}>Message</Alert>)
    expect(screen.getByRole('alert')).toHaveClass(
      `bg-${variant}-surface`,
      `text-${variant}`,
      `*:data-[slot=alert-description]:text-${variant}`,
    )
  })

  it('merges custom className', () => {
    render(<Alert className="custom-class">Alert</Alert>)
    expect(screen.getByRole('alert').className).toContain('custom-class')
  })

  it('forwards ref', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Alert ref={ref}>Alert</Alert>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })
})

describe('AlertTitle', () => {
  it('renders with children', () => {
    render(<AlertTitle>Title</AlertTitle>)
    expect(screen.getByText('Title')).toBeInTheDocument()
  })

  it('has data-slot attribute', () => {
    render(<AlertTitle data-testid="title">Title</AlertTitle>)
    expect(screen.getByTestId('title')).toHaveAttribute('data-slot', 'alert-title')
  })

  it('shows all of a long title', () => {
    render(<AlertTitle>Title</AlertTitle>)
    expect(screen.getByText('Title').className).not.toMatch(/line-clamp|truncate/)
  })

  it('has font-medium class', () => {
    render(<AlertTitle data-testid="title">Title</AlertTitle>)
    expect(screen.getByTestId('title').className).toContain('font-medium')
  })

  it('forwards ref', () => {
    const ref = createRef<HTMLDivElement>()
    render(<AlertTitle ref={ref}>Title</AlertTitle>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })
})

describe('AlertDescription', () => {
  it('renders with children', () => {
    render(<AlertDescription>Description</AlertDescription>)
    expect(screen.getByText('Description')).toBeInTheDocument()
  })

  it('has data-slot attribute', () => {
    render(<AlertDescription data-testid="desc">Description</AlertDescription>)
    expect(screen.getByTestId('desc')).toHaveAttribute('data-slot', 'alert-description')
  })

  it('has muted foreground text', () => {
    render(<AlertDescription data-testid="desc">Description</AlertDescription>)
    expect(screen.getByTestId('desc').className).toContain('text-muted-foreground')
  })

  it('forwards ref', () => {
    const ref = createRef<HTMLDivElement>()
    render(<AlertDescription ref={ref}>Description</AlertDescription>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })
})

describe('Alert composition', () => {
  it('renders with icon, title, and description', () => {
    render(
      <Alert variant="destructive">
        <svg data-testid="icon" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>Something went wrong.</AlertDescription>
      </Alert>,
    )

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByTestId('icon')).toBeInTheDocument()
    expect(screen.getByText('Error')).toBeInTheDocument()
    expect(screen.getByText('Something went wrong.')).toBeInTheDocument()
  })
})
