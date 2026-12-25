import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../tooltip'

describe('Tooltip', () => {
  describe('TooltipTrigger render', () => {
    it('renders the given element instead of a button', () => {
      render(
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger render={<a href="/info">Info Link</a>} />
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
            <TooltipTrigger render={<a href="/info">Info Link</a>} />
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
            <TooltipTrigger className="custom-trigger" render={<a href="/info">Info Link</a>} />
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
            <TooltipTrigger ref={ref} render={<a href="/info">Info Link</a>} />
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

  describe('delay', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    const tip = (name: string, props: { delayDuration?: number; triggerDelay?: number } = {}) => {
      const { triggerDelay, ...root } = props
      return (
        <Tooltip {...root}>
          <TooltipTrigger {...(triggerDelay !== undefined && { delay: triggerDelay })}>
            {name}
          </TooltipTrigger>
          <TooltipContent>{name} tip</TooltipContent>
        </Tooltip>
      )
    }
    const enter = (name: string) => {
      const trigger = screen.getByText(name)
      fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })
      fireEvent.mouseEnter(trigger)
      fireEvent.mouseMove(trigger)
    }
    const leave = (name: string) => fireEvent.mouseLeave(screen.getByText(name))
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
    const expectOpen = (name: string, open: boolean) =>
      expect(screen.queryAllByText(`${name} tip`)).toHaveLength(open ? 1 : 0)

    const expectDelay = (name: string, delay: number) => {
      enter(name)
      if (delay > 0) {
        wait(delay - 1)
        expectOpen(name, false)
      }
      wait(1)
      expectOpen(name, true)
    }

    it.each<[string, () => ReactNode, number]>([
      [
        'is that of the provider',
        () => <TooltipProvider delay={300}>{tip('Fern')}</TooltipProvider>,
        300,
      ],
      [
        'is 0 when the provider has none',
        () => <TooltipProvider>{tip('Fern')}</TooltipProvider>,
        0,
      ],
      ['is 0 without a provider', () => tip('Fern'), 0],
      [
        'is that of the tooltip before the provider',
        () => <TooltipProvider delay={300}>{tip('Fern', { delayDuration: 100 })}</TooltipProvider>,
        100,
      ],
      [
        'is 0 when the tooltip says so',
        () => <TooltipProvider delay={300}>{tip('Fern', { delayDuration: 0 })}</TooltipProvider>,
        0,
      ],
      [
        'is that of the trigger before all others',
        () => (
          <TooltipProvider delay={300}>
            {tip('Fern', { delayDuration: 100, triggerDelay: 200 })}
          </TooltipProvider>
        ),
        200,
      ],
      [
        'is that of the nearest provider',
        () => (
          <TooltipProvider delay={300}>
            <TooltipProvider delay={100}>{tip('Fern')}</TooltipProvider>
          </TooltipProvider>
        ),
        100,
      ],
      [
        'is that of the outer provider when the inner one has none',
        () => (
          <TooltipProvider delay={300}>
            <TooltipProvider>{tip('Fern')}</TooltipProvider>
          </TooltipProvider>
        ),
        300,
      ],
    ])('%s', (_name, ui, delay) => {
      render(ui())
      expectDelay('Fern', delay)
    })

    it('is that of the tooltip when the trigger has an undefined one', () => {
      render(
        <Tooltip delayDuration={100}>
          <TooltipTrigger delay={undefined}>Fern</TooltipTrigger>
          <TooltipContent>Fern tip</TooltipContent>
        </Tooltip>,
      )
      expectDelay('Fern', 100)
    })

    it('is 0 when the trigger says so', () => {
      render(
        <TooltipProvider delay={300}>
          {tip('Fern', { delayDuration: 100, triggerDelay: 0 })}
        </TooltipProvider>,
      )
      expectDelay('Fern', 0)
    })

    it('does not pass from a tooltip to one inside it', () => {
      render(
        <TooltipProvider delay={300}>
          <Tooltip delayDuration={100}>
            <TooltipTrigger>Outer</TooltipTrigger>
            {tip('Inner')}
          </Tooltip>
        </TooltipProvider>,
      )
      expectDelay('Inner', 300)
    })

    it('does not apply to the next tooltip of the group', () => {
      render(
        <TooltipProvider delay={300}>
          {tip('Fern')}
          {tip('Moss')}
        </TooltipProvider>,
      )
      expectDelay('Fern', 300)
      leave('Fern')
      expectDelay('Moss', 0)
    })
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
