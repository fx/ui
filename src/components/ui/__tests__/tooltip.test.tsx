import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../tooltip'

describe('Tooltip', () => {
  describe('TooltipTrigger render', () => {
    it('renders the given element instead of a button', () => {
      render(
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger nativeButton={false} render={<a href="/info">Info Link</a>} />
            <TooltipContent>Tooltip text</TooltipContent>
          </Tooltip>
        </TooltipProvider>,
      )
      const link = screen.getByRole('link', { name: 'Info Link' })
      expect(link).toBeInTheDocument()
      expect(link.tagName).toBe('A')
      expect(link).toHaveAttribute('href', '/info')
    })

    it('keeps data-slot', () => {
      render(
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger nativeButton={false} render={<a href="/info">Info Link</a>} />
            <TooltipContent>Tooltip text</TooltipContent>
          </Tooltip>
        </TooltipProvider>,
      )
      const link = screen.getByRole('link', { name: 'Info Link' })
      expect(link).toHaveAttribute('data-slot', 'tooltip-trigger')
    })

    it('merges custom className', () => {
      render(
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger
              className="custom-trigger"
              nativeButton={false}
              render={<a href="/info">Info Link</a>}
            />
            <TooltipContent>Tooltip text</TooltipContent>
          </Tooltip>
        </TooltipProvider>,
      )
      const link = screen.getByRole('link', { name: 'Info Link' })
      expect(link.className).toContain('custom-trigger')
    })

    it('forwards ref to the given element', () => {
      const ref = createRef<HTMLAnchorElement>()
      render(
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger ref={ref} nativeButton={false} render={<a href="/info">Info Link</a>} />
            <TooltipContent>Tooltip text</TooltipContent>
          </Tooltip>
        </TooltipProvider>,
      )
      expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    })
  })

  it('renders trigger', () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>Hover me</TooltipTrigger>
          <TooltipContent>Tooltip text</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )
    expect(screen.getByText('Hover me')).toBeInTheDocument()
  })

  it('has data-slot on trigger', () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger data-testid="trigger">Hover me</TooltipTrigger>
          <TooltipContent>Tooltip text</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )
    expect(screen.getByTestId('trigger')).toHaveAttribute('data-slot', 'tooltip-trigger')
  })

  it('shows tooltip content on hover', async () => {
    const user = userEvent.setup()
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>Hover me</TooltipTrigger>
          <TooltipContent>Tooltip text</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )

    await user.hover(screen.getByText('Hover me'))
    expect(await screen.findByText('Tooltip text')).toBeInTheDocument()
  })

  it('honors the root delay on its trigger', async () => {
    const user = userEvent.setup()
    render(
      <TooltipProvider>
        <Tooltip delayDuration={200}>
          <TooltipTrigger>Delayed</TooltipTrigger>
          <TooltipContent>Delayed tip</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )
    await user.hover(screen.getByText('Delayed'))
    expect(screen.queryByText('Delayed tip')).not.toBeInTheDocument()
    expect(await screen.findByText('Delayed tip', {}, { timeout: 400 })).toBeInTheDocument()
  })

  it('merges custom className on trigger', () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger className="custom-class" data-testid="trigger">
            Hover
          </TooltipTrigger>
          <TooltipContent>Tip</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )
    expect(screen.getByTestId('trigger').className).toContain('custom-class')
  })
})
