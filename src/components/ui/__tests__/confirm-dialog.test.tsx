import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from '../confirm-dialog'

describe('ConfirmDialog', () => {
  it('exposes title, description, error, custom content, class and ref', () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Proceed?"
        description="Check first"
        error="Failed"
        onConfirm={() => {}}
        ref={ref}
        className="custom"
      >
        <p>Details</p>
      </ConfirmDialog>,
    )
    const dialog = screen.getByRole('alertdialog', {
      name: 'Proceed?',
      description: 'Check first Failed',
    })
    expect(dialog).toBe(ref.current)
    expect(dialog).toHaveClass('custom')
    expect(dialog).toHaveAttribute('data-slot', 'confirm-dialog')
    expect(screen.getByRole('alert')).toHaveTextContent('Failed')
    expect(screen.getByText('Details')).toBeInTheDocument()
  })

  it('keeps confirmation caller-controlled and blocks actions and escape while pending', () => {
    const confirm = vi.fn()
    const change = vi.fn()
    const { rerender } = render(
      <ConfirmDialog
        open
        onOpenChange={change}
        title="Proceed?"
        onConfirm={confirm}
        confirmLabel="Apply"
        pending
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(confirm).not.toHaveBeenCalled()
    expect(change).not.toHaveBeenCalled()
    rerender(
      <ConfirmDialog
        open
        onOpenChange={change}
        title="Proceed?"
        onConfirm={confirm}
        confirmLabel="Apply"
        error="Retry"
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(confirm).toHaveBeenCalledOnce()
    expect(change).not.toHaveBeenCalled()
    rerender(
      <ConfirmDialog open={false} onOpenChange={change} title="Proceed?" onConfirm={confirm} />,
    )
    rerender(<ConfirmDialog open onOpenChange={change} title="Proceed?" onConfirm={confirm} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(change).toHaveBeenCalledWith(false)
  })

  it('scrolls everything but the actions and the close button', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Proceed?"
        description="Check first"
        error="Failed"
        onConfirm={() => {}}
        showCloseButton
      >
        <p>Details</p>
      </ConfirmDialog>,
    )
    const body = document.querySelector('[data-slot=confirm-dialog-body]')
    expect(body).toHaveAttribute('data-frame-body')
    for (const text of ['Proceed?', 'Check first', 'Details', 'Failed']) {
      expect(body).toContainElement(screen.getByText(text))
    }
    for (const name of ['Cancel', 'Confirm', 'Close']) {
      expect(body).not.toContainElement(screen.getByRole('button', { name }))
    }
    expect(screen.getByRole('alertdialog')).toHaveClass('max-h-[calc(100dvh-2rem)]')
  })

  it('has a data-slot on every part', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Proceed?"
        description="Check first"
        error="Failed"
        onConfirm={() => {}}
        showCloseButton
      />,
    )
    for (const part of [
      'overlay',
      'body',
      'header',
      'title',
      'description',
      'error',
      'footer',
      'cancel',
      'confirm',
      'close',
    ]) {
      expect(document.querySelectorAll(`[data-slot=confirm-dialog-${part}]`)).toHaveLength(1)
    }
  })

  it('applies the size and hides the close button by default and while pending', () => {
    const dialog = (props: object) => (
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Proceed?"
        onConfirm={() => {}}
        {...props}
      />
    )
    const { rerender } = render(dialog({}))
    const close = () => screen.queryByRole('button', { name: 'Close' })
    expect(screen.getByRole('alertdialog')).toHaveClass('max-w-lg')
    expect(close()).toBeNull()
    rerender(dialog({ size: 'sm', showCloseButton: true }))
    expect(screen.getByRole('alertdialog')).toHaveClass('max-w-sm')
    expect(close()).toBeInTheDocument()
    rerender(dialog({ showCloseButton: true, pending: true }))
    expect(close()).toBeNull()
  })

  describe('overflowing content', () => {
    afterEach(() => {
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
    })

    // jsdom has no `scrollIntoView`.
    function mockScrollIntoView(result?: Promise<void>) {
      const scrollIntoView = vi.fn(() => result)
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
        configurable: true,
        value: scrollIntoView,
      })
      return scrollIntoView
    }

    // jsdom has no layout: gives every element a height of 100px and content of `contentHeight`.
    function mockLayout(contentHeight: number) {
      const layout = { contentHeight, resize: () => {} }
      vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(
        () => layout.contentHeight,
      )
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: () => void) {
            layout.resize = callback
          }
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      )
      return layout
    }

    const getBody = () =>
      document.querySelector<HTMLElement>('[data-slot=confirm-dialog-body]') as HTMLElement
    const dialog = (error?: string) => (
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Proceed?"
        onConfirm={() => {}}
        error={error}
      />
    )

    it('takes the initial focus, and stays in the tab order while it overflows', async () => {
      const layout = mockLayout(500)
      render(dialog())
      await waitFor(() => expect(getBody() === document.activeElement).toBe(true))
      act(() => layout.resize())
      expect(getBody().tabIndex).toBe(0)
      layout.contentHeight = 100
      act(() => layout.resize())
      expect(getBody().tabIndex).toBe(-1)
    })

    it('leaves the initial focus to the first control when it fits', async () => {
      mockLayout(100)
      render(dialog())
      const cancel = screen.getByRole('button', { name: 'Cancel' })
      await waitFor(() => expect(cancel === document.activeElement).toBe(true))
    })

    it('scrolls an error into view when it appears', () => {
      const scrollIntoView = mockScrollIntoView()
      const { rerender } = render(dialog())
      expect(scrollIntoView).not.toHaveBeenCalled()
      rerender(dialog('Failed'))
      expect(scrollIntoView.mock.contexts).toEqual([screen.getByRole('alert')])
    })

    it('removes an error where scrolling into view returns a promise', () => {
      const scrollIntoView = mockScrollIntoView(Promise.resolve())
      const { rerender } = render(dialog('Failed'))
      expect(scrollIntoView).toHaveBeenCalledOnce()
      rerender(dialog())
      expect(screen.queryByRole('alert')).toBeNull()
      expect(screen.getByRole('alertdialog', { name: 'Proceed?' })).toBeInTheDocument()
    })
  })
})
