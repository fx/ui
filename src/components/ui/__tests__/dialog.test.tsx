import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../dialog'

describe('Dialog', () => {
  describe('DialogTrigger asChild', () => {
    it('renders child element instead of default button when asChild is true', () => {
      render(
        <Dialog>
          <DialogTrigger asChild>
            <a href="/open">Open Link</a>
          </DialogTrigger>
          <DialogContent>Content</DialogContent>
        </Dialog>,
      )
      const link = screen.getByRole('link', { name: 'Open Link' })
      expect(link).toBeInTheDocument()
      expect(link.tagName).toBe('A')
      expect(link).toHaveAttribute('href', '/open')
    })

    it('preserves data-slot attribute with asChild', () => {
      render(
        <Dialog>
          <DialogTrigger asChild>
            <a href="/open">Open Link</a>
          </DialogTrigger>
          <DialogContent>Content</DialogContent>
        </Dialog>,
      )
      const link = screen.getByRole('link', { name: 'Open Link' })
      expect(link).toHaveAttribute('data-slot', 'dialog-trigger')
    })

    it('merges custom className with asChild', () => {
      render(
        <Dialog>
          <DialogTrigger asChild className="custom-trigger">
            <a href="/open">Open Link</a>
          </DialogTrigger>
          <DialogContent>Content</DialogContent>
        </Dialog>,
      )
      const link = screen.getByRole('link', { name: 'Open Link' })
      expect(link.className).toContain('custom-trigger')
    })

    it('forwards ref when asChild is true', () => {
      const ref = createRef<HTMLAnchorElement>()
      render(
        <Dialog>
          <DialogTrigger asChild ref={ref}>
            <a href="/open">Open Link</a>
          </DialogTrigger>
          <DialogContent>Content</DialogContent>
        </Dialog>,
      )
      expect(ref.current).toBeInstanceOf(HTMLAnchorElement)
    })
  })

  it('renders trigger button', () => {
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>Content</DialogContent>
      </Dialog>,
    )
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument()
  })

  it('has data-slot on trigger', () => {
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>Content</DialogContent>
      </Dialog>,
    )
    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute(
      'data-slot',
      'dialog-trigger',
    )
  })

  it('opens dialog on trigger click', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    )

    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByText('Title')).toBeInTheDocument()
    expect(screen.getByText('Description')).toBeInTheDocument()
  })

  it('renders header, footer, title and description with data-slot', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogHeader data-testid="header">
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogHeader>
          <DialogFooter data-testid="footer">
            <DialogClose>Close</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    )

    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByTestId('header')).toHaveAttribute('data-slot', 'dialog-header')
    expect(screen.getByTestId('footer')).toHaveAttribute('data-slot', 'dialog-footer')
  })

  it('shows close button by default', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>Content</DialogContent>
      </Dialog>,
    )

    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
  })

  it('hides close button when showCloseButton=false', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent showCloseButton={false}>Content</DialogContent>
      </Dialog>,
    )

    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()
  })

  it('renders content with data-slot', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent data-testid="content">Content</DialogContent>
      </Dialog>,
    )

    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByTestId('content')).toHaveAttribute('data-slot', 'dialog-content')
  })

  it('merges custom className on content', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent className="custom-class" data-testid="content">
          Content
        </DialogContent>
      </Dialog>,
    )

    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByTestId('content').className).toContain('custom-class')
  })

  describe('scrolling content', () => {
    it('limits the height and scrolls the children, not the close button', () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <p>Content</p>
          </DialogContent>
        </Dialog>,
      )
      const popup = screen.getByRole('dialog')
      const body = screen.getByText('Content').parentElement
      expect(popup).toHaveClass('max-h-[calc(100dvh-2rem)]')
      expect(body).toHaveAttribute('data-slot', 'dialog-body')
      expect(body?.parentElement).toBe(popup)
      expect(body).toHaveClass('overflow-y-auto')
      expect(body).not.toContainElement(screen.getByRole('button', { name: 'Close' }))
    })

    it('leaves the scroller unpositioned so that it does not clip local popups', () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <p>Content</p>
          </DialogContent>
        </Dialog>,
      )
      const body = screen.getByText('Content').parentElement
      expect(body).not.toHaveClass('relative')
      expect(body).not.toHaveClass('absolute')
      expect(body).not.toHaveClass('sticky')
    })

    it.each([
      ['grid auto-rows-[50px] grid-cols-2 gap-8', 'flex'],
      ['flex h-96 flex-col', 'grid'],
    ])('passes the layout of "%s" on to the children', (className, replaced) => {
      render(
        <Dialog defaultOpen>
          <DialogContent className={className}>
            <p>Content</p>
          </DialogContent>
        </Dialog>,
      )
      const popup = screen.getByRole('dialog')
      expect(popup).toHaveClass(...className.split(' '), 'auto-rows-[minmax(0,1fr)]!')
      expect(popup).not.toHaveClass(replaced)
      expect(screen.getByText('Content').parentElement).toHaveClass(
        '[display:inherit]',
        '[flex-flow:inherit]',
        '[grid:inherit]',
        'auto-rows-auto!',
        'gap-[inherit]',
        '[place-content:inherit]',
        '[place-items:inherit]',
      )
    })

    it('fills the popup in a grid as well as in a flex layout', () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <p>Content</p>
          </DialogContent>
        </Dialog>,
      )
      expect(screen.getByRole('dialog')).toHaveClass('grid')
      expect(screen.getByText('Content').parentElement).toHaveClass(
        'col-span-full',
        'row-span-full',
        'place-self-stretch',
        'flex-1',
      )
    })
  })

  describe('initial focus', () => {
    afterEach(() => vi.restoreAllMocks())

    /** jsdom has no layout: gives the scroller a height of 100px and content of `contentHeight`. */
    function mockLayout(contentHeight: number) {
      const layout = { contentHeight }
      const isBody = (element: Element) => element.getAttribute('data-slot') === 'dialog-body'
      vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (
        this: HTMLElement,
      ) {
        return isBody(this) ? layout.contentHeight : 0
      })
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (
        this: HTMLElement,
      ) {
        return isBody(this) ? 100 : 0
      })
      return layout
    }

    // Compares by identity, because a failed matcher would print both elements in full.
    const expectFocus = (getElement: () => Element | null) =>
      waitFor(() => expect(getElement() === document.activeElement).toBe(true))
    const getBody = () => document.querySelector('[data-slot="dialog-body"]')

    it('goes to the content when it overflows, whatever its first control is', async () => {
      mockLayout(500)
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <button type="button" style={{ display: 'none' }}>
              Hidden
            </button>
            <input aria-label="Name" />
            <p>Content</p>
            <button type="button">Accept</button>
          </DialogContent>
        </Dialog>,
      )
      await expectFocus(getBody)
    })

    it.each([100, 101])('goes to the first control when %ipx of content fit', async (height) => {
      mockLayout(height)
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <button type="button" style={{ display: 'none' }}>
              Hidden
            </button>
            <input aria-label="Name" />
          </DialogContent>
        </Dialog>,
      )
      await expectFocus(() => screen.getByRole('textbox', { name: 'Name' }))
    })

    it('goes to the first control when the content shrank before reopening', async () => {
      const user = userEvent.setup()
      const layout = mockLayout(500)
      render(
        <Dialog
          onOpenChange={(open, details) => {
            if (!open) details.preventUnmountOnClose()
          }}
        >
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <input aria-label="Name" />
          </DialogContent>
        </Dialog>,
      )
      const trigger = screen.getByRole('button', { name: 'Open' })
      await user.click(trigger)
      await expectFocus(getBody)
      const body = getBody()

      await user.keyboard('{Escape}')
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      layout.contentHeight = 100
      await user.click(trigger)
      await expectFocus(() => screen.getByRole('textbox', { name: 'Name' }))
      expect(getBody() === body).toBe(true)
    })

    it('returns to the beginning of long content that stayed mounted', async () => {
      const user = userEvent.setup()
      mockLayout(500)
      render(
        <Dialog
          onOpenChange={(open, details) => {
            if (!open) details.preventUnmountOnClose()
          }}
        >
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <p>Content</p>
          </DialogContent>
        </Dialog>,
      )
      const trigger = screen.getByRole('button', { name: 'Open' })
      await user.click(trigger)
      await expectFocus(getBody)
      const body = getBody() as HTMLElement
      body.scrollTop = 300

      await user.keyboard('{Escape}')
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(body.scrollTop).toBe(300)
      await user.click(trigger)
      await expectFocus(getBody)
      expect(getBody() === body).toBe(true)
      expect(body.scrollTop).toBe(0)
    })

    it('returns to the beginning when it reopens with the focus still on the content', async () => {
      const user = userEvent.setup()
      mockLayout(500)
      render(
        <Dialog
          onOpenChange={(open, details) => {
            if (!open) details.preventUnmountOnClose()
          }}
        >
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <p>Content</p>
          </DialogContent>
        </Dialog>,
      )
      const trigger = screen.getByRole('button', { name: 'Open' })
      await user.click(trigger)
      await expectFocus(getBody)
      const body = getBody() as HTMLElement
      body.scrollTop = 300

      await user.keyboard('{Escape}')
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      body.focus()
      // Unlike a user's click, this does not move the focus to the trigger.
      fireEvent.click(trigger)
      await waitFor(() => expect(body.scrollTop).toBe(0))
      expect(body === document.activeElement).toBe(true)
    })

    it('stays on an autofocused control without scrolling away from it', async () => {
      mockLayout(500)
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <button type="button">First</button>
            <p>Content</p>
            <input
              aria-label="Name"
              autoFocus
              // jsdom does not scroll a focused element into view.
              onFocus={() => {
                ;(getBody() as HTMLElement).scrollTop = 300
              }}
            />
          </DialogContent>
        </Dialog>,
      )
      // The initial focus is set in an animation frame after opening.
      await act(() => new Promise((resolve) => setTimeout(resolve, 100)))
      expect(screen.getByRole('textbox', { name: 'Name' }) === document.activeElement).toBe(true)
      expect(getBody()?.scrollTop).toBe(300)
    })

    it('goes to the content on touch, also when render wraps the children', async () => {
      render(
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent
            render={({ children, ...props }) => (
              <div {...props}>
                <div>{children}</div>
              </div>
            )}
          >
            <input aria-label="Name" />
          </DialogContent>
        </Dialog>,
      )
      const trigger = screen.getByRole('button', { name: 'Open' })
      fireEvent.pointerDown(trigger, { pointerType: 'touch' })
      fireEvent.click(trigger, { detail: 1 })
      await expectFocus(getBody)
    })

    it('goes where initialFocus points, even when the content overflows', async () => {
      mockLayout(500)
      const ref = createRef<HTMLButtonElement>()
      render(
        <Dialog defaultOpen>
          <DialogContent initialFocus={ref}>
            <input aria-label="Name" />
            <button type="button" ref={ref}>
              Accept
            </button>
          </DialogContent>
        </Dialog>,
      )
      await expectFocus(() => ref.current)
    })

    it('goes to overflowing content when initialFocus is undefined', async () => {
      mockLayout(500)
      render(
        <Dialog defaultOpen>
          <DialogContent initialFocus={undefined}>
            <p>Content</p>
            <button type="button">Accept</button>
          </DialogContent>
        </Dialog>,
      )
      await expectFocus(getBody)
    })

    it('does not move when initialFocus is false', async () => {
      mockLayout(500)
      const onFocus = vi.fn()
      render(
        <Dialog defaultOpen>
          <DialogContent initialFocus={false} onFocus={onFocus}>
            <p>Content</p>
            <button type="button">Accept</button>
          </DialogContent>
        </Dialog>,
      )
      // The initial focus is set in an animation frame after opening.
      await act(() => new Promise((resolve) => setTimeout(resolve, 100)))
      expect(getBody() === document.activeElement).toBe(false)
      expect(screen.getByRole('button', { name: 'Accept' }) === document.activeElement).toBe(false)
      expect(onFocus).not.toHaveBeenCalled()
    })
  })

  it('styles the close button like a ghost icon button on an opaque background', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>Content</DialogContent>
      </Dialog>,
    )
    const close = screen.getByRole('button', { name: 'Close' })
    expect(close).toHaveAttribute('data-slot', 'dialog-close')
    expect(close).toHaveClass('absolute', 'size-6', 'bg-background', 'hover:bg-accent')
  })

  it('DialogFooter does not render close button by default', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogFooter data-testid="footer">
            <DialogClose>Cancel</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    )

    await user.click(screen.getByRole('button', { name: 'Open' }))
    const footer = screen.getByTestId('footer')
    expect(footer).toHaveAttribute('data-slot', 'dialog-footer')
    // Only the explicit DialogClose child, no auto close button
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()
  })

  it('DialogFooter renders close button when showCloseButton=true', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogFooter showCloseButton data-testid="footer">
            <DialogClose>Cancel</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    )

    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
  })
})
