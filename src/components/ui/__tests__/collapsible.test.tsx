import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { Button } from '../button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../collapsible'

describe('Collapsible', () => {
  it('renders with children', () => {
    render(
      <Collapsible>
        <div>Content</div>
      </Collapsible>,
    )
    expect(screen.getByText('Content')).toBeInTheDocument()
  })

  it('has data-slot attribute', () => {
    render(
      <Collapsible data-testid="collapsible">
        <div>Content</div>
      </Collapsible>,
    )
    expect(screen.getByTestId('collapsible')).toHaveAttribute('data-slot', 'collapsible')
  })
})

describe('CollapsibleTrigger', () => {
  describe('render', () => {
    it('renders the given element instead of a button', () => {
      render(
        <Collapsible>
          <CollapsibleTrigger nativeButton={false} render={<a href="/toggle">Toggle Link</a>} />
        </Collapsible>,
      )
      const link = screen.getByRole('button', { name: 'Toggle Link' })
      expect(link).toBeInTheDocument()
      expect(link.tagName).toBe('A')
      expect(link).toHaveAttribute('href', '/toggle')
    })

    it('keeps data-slot', () => {
      render(
        <Collapsible>
          <CollapsibleTrigger nativeButton={false} render={<a href="/toggle">Toggle Link</a>} />
        </Collapsible>,
      )
      const link = screen.getByRole('button', { name: 'Toggle Link' })
      expect(link).toHaveAttribute('data-slot', 'collapsible-trigger')
    })

    it('forwards ref to the given element', () => {
      const ref = createRef<HTMLAnchorElement>()
      render(
        <Collapsible>
          <CollapsibleTrigger
            ref={ref}
            nativeButton={false}
            render={<a href="/toggle">Toggle Link</a>}
          />
        </Collapsible>,
      )
      expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    })
  })

  it('adds the button role only with nativeButton={false}', () => {
    const { rerender } = render(
      <Collapsible>
        <CollapsibleTrigger render={<button type="button" />}>Toggle</CollapsibleTrigger>
      </Collapsible>,
    )
    expect(screen.getByRole('button')).not.toHaveAttribute('role')
    rerender(
      <Collapsible>
        <CollapsibleTrigger nativeButton={false} render={<div />}>
          Toggle
        </CollapsibleTrigger>
      </Collapsible>,
    )
    expect(screen.getByRole('button')).toHaveAttribute('role', 'button')
  })

  it('renders a button', () => {
    render(
      <Collapsible>
        <CollapsibleTrigger>Toggle</CollapsibleTrigger>
      </Collapsible>,
    )
    expect(screen.getByRole('button', { name: 'Toggle' })).toBeInTheDocument()
  })

  it('has data-slot attribute', () => {
    render(
      <Collapsible>
        <CollapsibleTrigger>Toggle</CollapsibleTrigger>
      </Collapsible>,
    )
    expect(screen.getByRole('button')).toHaveAttribute('data-slot', 'collapsible-trigger')
  })
})

describe('CollapsibleTrigger indicator', () => {
  const indicators = () => document.querySelectorAll('[data-slot=collapsible-indicator]')

  it('shows the direction after the content, without a name of its own', () => {
    render(
      <Collapsible>
        <CollapsibleTrigger className="ps-2">Toggle</CollapsibleTrigger>
      </Collapsible>,
    )
    const trigger = screen.getByRole('button', { name: 'Toggle' })
    expect(indicators()).toHaveLength(1)
    expect(trigger.lastElementChild).toBe(indicators()[0])
    expect(indicators()[0]).toHaveAttribute('aria-hidden', 'true')
    expect(indicators()[0]).toHaveClass('in-data-panel-open:rotate-180')
    expect(trigger).toHaveClass('ps-2', 'cursor-pointer')
  })

  it('follows `indicator` when it is set, else whether there is another icon', () => {
    const trigger = (indicator?: { indicator: boolean }) => (
      <Collapsible>
        <CollapsibleTrigger {...indicator}>
          <svg aria-hidden="true" /> Toggle
        </CollapsibleTrigger>
      </Collapsible>
    )
    const { rerender } = render(trigger())
    const hidden = /collapsible-indicator\]\]:hidden/
    expect(indicators()).toHaveLength(1)
    expect(screen.getByRole('button').className).toMatch(hidden)
    rerender(trigger({ indicator: true }))
    expect(indicators()).toHaveLength(1)
    expect(screen.getByRole('button').className).not.toMatch(hidden)
    rerender(trigger({ indicator: false }))
    expect(indicators()).toHaveLength(0)
    expect(screen.getByRole('button')).not.toHaveAttribute('indicator')
  })

  it('stays in the element that `render` gives', () => {
    render(
      <Collapsible>
        <CollapsibleTrigger render={<Button variant="outline" />}>Toggle</CollapsibleTrigger>
      </Collapsible>,
    )
    expect(screen.getByRole('button', { name: 'Toggle' })).toContainElement(
      indicators()[0] as SVGElement,
    )
  })
})

describe('CollapsibleContent', () => {
  it('renders content when open', () => {
    render(
      <Collapsible defaultOpen>
        <CollapsibleTrigger>Toggle</CollapsibleTrigger>
        <CollapsibleContent>Panel content</CollapsibleContent>
      </Collapsible>,
    )
    expect(screen.getByText('Panel content')).toBeInTheDocument()
  })

  it('has data-slot attribute when open', () => {
    render(
      <Collapsible defaultOpen>
        <CollapsibleTrigger>Toggle</CollapsibleTrigger>
        <CollapsibleContent data-testid="content">Panel content</CollapsibleContent>
      </Collapsible>,
    )
    expect(screen.getByTestId('content')).toHaveAttribute('data-slot', 'collapsible-content')
  })

  it('animates by the attributes that Base UI sets', () => {
    render(
      <Collapsible defaultOpen>
        <CollapsibleTrigger>Toggle</CollapsibleTrigger>
        <CollapsibleContent data-testid="content">Panel content</CollapsibleContent>
      </Collapsible>,
    )
    const content = screen.getByTestId('content')
    expect(content).toHaveAttribute('data-open')
    expect(content).toHaveClass(
      'overflow-hidden',
      'motion-safe:data-open:animate-collapsible-down',
      'motion-safe:data-closed:animate-collapsible-up',
    )
  })
})

describe('Collapsible interaction', () => {
  it('toggles content visibility on trigger click', async () => {
    const user = userEvent.setup()
    render(
      <Collapsible>
        <CollapsibleTrigger>Toggle</CollapsibleTrigger>
        <CollapsibleContent>Panel content</CollapsibleContent>
      </Collapsible>,
    )

    // Content should be hidden initially
    expect(screen.queryByText('Panel content')).not.toBeInTheDocument()

    // Click trigger to open
    await user.click(screen.getByRole('button', { name: 'Toggle' }))
    expect(screen.getByText('Panel content')).toBeInTheDocument()

    // Click trigger to close
    await user.click(screen.getByRole('button', { name: 'Toggle' }))
    // After closing, content should be removed
    expect(screen.queryByText('Panel content')).not.toBeInTheDocument()
  })

  it('supports keyboard activation of a non-button element', async () => {
    const user = userEvent.setup()
    render(
      <Collapsible>
        <CollapsibleTrigger nativeButton={false} render={<div />}>
          Toggle
        </CollapsibleTrigger>
        <CollapsibleContent>Panel content</CollapsibleContent>
      </Collapsible>,
    )
    await user.tab()
    await user.keyboard('{Enter}')
    expect(screen.getByText('Panel content')).toBeInTheDocument()
  })

  it('supports controlled open state', () => {
    render(
      <Collapsible open>
        <CollapsibleTrigger>Toggle</CollapsibleTrigger>
        <CollapsibleContent>Panel content</CollapsibleContent>
      </Collapsible>,
    )
    expect(screen.getByText('Panel content')).toBeInTheDocument()
  })

  it('supports disabled state', () => {
    render(
      <Collapsible disabled>
        <CollapsibleTrigger>Toggle</CollapsibleTrigger>
        <CollapsibleContent>Panel content</CollapsibleContent>
      </Collapsible>,
    )
    expect(screen.getByRole('button')).toBeDisabled()
  })
})
