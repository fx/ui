import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '../popover'

describe('Popover', () => {
  describe('PopoverTrigger render', () => {
    it('renders the given element instead of a button', () => {
      render(
        <Popover>
          <PopoverTrigger nativeButton={false} render={<a href="/open">Open Link</a>} />
          <PopoverContent>Content</PopoverContent>
        </Popover>,
      )
      const link = screen.getByRole('button', { name: 'Open Link' })
      expect(link).toBeInTheDocument()
      expect(link.tagName).toBe('A')
      expect(link).toHaveAttribute('href', '/open')
    })

    it('keeps data-slot', () => {
      render(
        <Popover>
          <PopoverTrigger nativeButton={false} render={<a href="/open">Open Link</a>} />
          <PopoverContent>Content</PopoverContent>
        </Popover>,
      )
      const link = screen.getByRole('button', { name: 'Open Link' })
      expect(link).toHaveAttribute('data-slot', 'popover-trigger')
    })

    it('merges custom className', () => {
      render(
        <Popover>
          <PopoverTrigger
            className="custom-trigger"
            nativeButton={false}
            render={<a href="/open">Open Link</a>}
          />
          <PopoverContent>Content</PopoverContent>
        </Popover>,
      )
      const link = screen.getByRole('button', { name: 'Open Link' })
      expect(link.className).toContain('custom-trigger')
    })

    it('forwards ref to the given element', () => {
      const ref = createRef<HTMLAnchorElement>()
      render(
        <Popover>
          <PopoverTrigger ref={ref} nativeButton={false} render={<a href="/open">Open Link</a>} />
          <PopoverContent>Content</PopoverContent>
        </Popover>,
      )
      expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    })
  })

  it('renders trigger button', () => {
    render(
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>Content</PopoverContent>
      </Popover>,
    )
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument()
  })

  it('has data-slot on trigger', () => {
    render(
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>Content</PopoverContent>
      </Popover>,
    )
    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute(
      'data-slot',
      'popover-trigger',
    )
  })

  it('opens on trigger click', async () => {
    const user = userEvent.setup()
    render(
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>
          <PopoverHeader data-testid="header">
            <PopoverTitle>Title</PopoverTitle>
            <PopoverDescription>Description</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>,
    )

    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByText('Title')).toBeInTheDocument()
    expect(screen.getByText('Description')).toBeInTheDocument()
  })

  it('renders header with data-slot', async () => {
    const user = userEvent.setup()
    render(
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>
          <PopoverHeader data-testid="header">
            <PopoverTitle>Title</PopoverTitle>
          </PopoverHeader>
        </PopoverContent>
      </Popover>,
    )

    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByTestId('header')).toHaveAttribute('data-slot', 'popover-header')
  })

  describe('PopoverAnchor', () => {
    beforeEach(() => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: Element,
      ) {
        return new DOMRect(0, 0, Number(this.getAttribute('data-width') ?? 0), 10)
      })
    })
    afterEach(() => {
      vi.restoreAllMocks()
    })

    /** The popover is at the element with this width. */
    const expectAnchorWidth = (content: string, width: number) =>
      waitFor(() => {
        const positioner = screen.getByText(content).parentElement
        expect(positioner?.style.getPropertyValue('--anchor-width')).toBe(`${width}px`)
      })

    const example = (anchored: boolean) => (
      <Popover open>
        {anchored && <PopoverAnchor data-width={200} />}
        <PopoverTrigger data-width={100}>Open</PopoverTrigger>
        <PopoverContent>Content</PopoverContent>
      </Popover>
    )

    it('has the popover at it while it is there, and else at the trigger', async () => {
      const { rerender } = render(example(true))
      await expectAnchorWidth('Content', 200)
      rerender(example(false))
      await expectAnchorWidth('Content', 100)
      rerender(example(true))
      await expectAnchorWidth('Content', 200)
    })

    it('takes the place of the trigger when it comes later', async () => {
      const { rerender } = render(example(false))
      await expectAnchorWidth('Content', 100)
      rerender(example(true))
      await expectAnchorWidth('Content', 200)
    })

    it('is there for a popover that opens later', async () => {
      render(
        <Popover>
          <PopoverAnchor data-width={200} />
          <PopoverTrigger data-width={100}>Open</PopoverTrigger>
          <PopoverContent>Content</PopoverContent>
        </Popover>,
      )
      await userEvent.click(screen.getByRole('button', { name: 'Open' }))
      await expectAnchorWidth('Content', 200)
    })

    it('can be replaced by another', async () => {
      const replaced = (key: string, width: number) => (
        <Popover open>
          <PopoverAnchor key={key} data-width={width} />
          <PopoverTrigger data-width={100}>Open</PopoverTrigger>
          <PopoverContent>Content</PopoverContent>
        </Popover>
      )
      const { rerender } = render(replaced('first', 200))
      await expectAnchorWidth('Content', 200)
      rerender(replaced('second', 300))
      await expectAnchorWidth('Content', 300)
    })

    it('belongs to the nearest popover', async () => {
      render(
        <Popover open>
          <PopoverAnchor data-width={200} />
          <PopoverTrigger data-width={100}>Outer</PopoverTrigger>
          <PopoverContent>
            <span>Outer content</span>
            <Popover open>
              <PopoverAnchor data-width={400} />
              <PopoverTrigger data-width={300}>Inner</PopoverTrigger>
              <PopoverContent>Inner content</PopoverContent>
            </Popover>
          </PopoverContent>
        </Popover>,
      )
      await expectAnchorWidth('Inner content', 400)
      const outer = screen.getByText('Outer content').closest('[data-slot=popover-content]')
      expect(outer?.parentElement?.style.getPropertyValue('--anchor-width')).toBe('200px')
    })

    it('forwards its ref', () => {
      const ref = createRef<HTMLDivElement>()
      const { unmount } = render(
        <Popover>
          <PopoverAnchor ref={ref} data-testid="anchor" className="custom-class" />
        </Popover>,
      )
      expect(ref.current).toBe(screen.getByTestId('anchor'))
      expect(ref.current).toHaveClass('custom-class')
      unmount()
      expect(ref.current).toBeNull()
    })

    it('is a plain element outside a popover', () => {
      render(<PopoverAnchor data-testid="anchor">Anchor</PopoverAnchor>)
      expect(screen.getByTestId('anchor').tagName).toBe('DIV')
      expect(screen.getByTestId('anchor')).toHaveTextContent('Anchor')
    })
  })

  it('renders anchor with data-slot', () => {
    render(
      <Popover>
        <PopoverAnchor data-testid="anchor">Anchor</PopoverAnchor>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>Content</PopoverContent>
      </Popover>,
    )
    expect(screen.getByTestId('anchor')).toHaveAttribute('data-slot', 'popover-anchor')
  })

  it('merges custom className on trigger', () => {
    render(
      <Popover>
        <PopoverTrigger className="custom-class">Open</PopoverTrigger>
        <PopoverContent>Content</PopoverContent>
      </Popover>,
    )
    expect(screen.getByRole('button', { name: 'Open' }).className).toContain('custom-class')
  })
})
