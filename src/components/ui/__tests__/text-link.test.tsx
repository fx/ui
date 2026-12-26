import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TextLink } from '@/index'

const link = () => screen.getByRole('link', { name: 'Fern' })

describe('TextLink', () => {
  it('renders an underlined link', () => {
    render(
      <TextLink href="/plants/fern" target="_blank">
        Fern
      </TextLink>,
    )
    expect(link().tagName).toBe('A')
    expect(link()).toHaveAttribute('href', '/plants/fern')
    expect(link()).toHaveAttribute('target', '_blank')
    expect(link()).toHaveAttribute('data-slot', 'text-link')
    expect(link()).toHaveClass('underline')
  })

  it('keeps an outline for the focus, as forced colours remove the ring', () => {
    render(<TextLink href="/plants/fern">Fern</TextLink>)
    expect(link()).toHaveClass('focus-visible:ring-[3px]', 'focus-visible:outline-1')
    expect(link()).not.toHaveClass('outline-none')
  })

  it('merges className', () => {
    render(
      <TextLink href="/plants/fern" className="underline-offset-2 font-medium">
        Fern
      </TextLink>,
    )
    expect(link()).toHaveClass('underline', 'underline-offset-2', 'font-medium')
    expect(link()).not.toHaveClass('underline-offset-4')
  })

  it('renders the given element instead', () => {
    function RouterLink({ to, ...props }: { to: string; children?: React.ReactNode }) {
      return <a {...props} href={`/garden${to}`} />
    }
    render(<TextLink render={<RouterLink to="/fern" />}>Fern</TextLink>)
    expect(link()).toHaveAttribute('href', '/garden/fern')
    expect(link()).toHaveAttribute('data-slot', 'text-link')
    expect(link()).toHaveClass('underline')
  })
})
