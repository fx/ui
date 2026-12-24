import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { StrictMode, useEffect, useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toaster, type ToastOptions, toast } from '../toast'

const getToast = (name: string) => screen.getByRole('dialog', { name })
const queryToast = (name: string) => screen.queryByRole('dialog', { name })
function show(options: string | ToastOptions): string {
  let id = ''
  act(() => {
    id = toast(options)
  })
  return id
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  act(() => toast.close())
  vi.useRealTimers()
})

describe('toast', () => {
  it('shows a title only, for a string', () => {
    render(<Toaster />)
    show('Saved')
    const item = getToast('Saved')
    expect(item).toHaveAttribute('data-slot', 'toast')
    expect(item.querySelector('[data-slot=toast-title]')).toHaveTextContent('Saved')
    expect(item.querySelector('[data-slot=toast-description]')).toBeNull()
    expect(within(item).getAllByRole('button')).toEqual([
      within(item).getByRole('button', { name: 'Close' }),
    ])
  })

  it('shows a description without a title', () => {
    render(<Toaster />)
    show({ description: 'Two plants need water.' })
    const description = screen.getByText('Two plants need water.')
    expect(description).toHaveAttribute('data-slot', 'toast-description')
    expect(document.querySelector('[data-slot=toast-title]')).toBeNull()
  })

  it('runs the action, then closes the toast', () => {
    const calls: string[] = []
    render(<Toaster />)
    show({
      title: 'Plant removed',
      action: { label: 'Undo', onClick: () => calls.push('action') },
      onClose: () => calls.push('close'),
    })
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(calls).toEqual(['action', 'close'])
  })

  it('stays open when the action prevents the default', () => {
    const onClose = vi.fn()
    render(<Toaster />)
    show({
      title: 'Upload failed',
      action: { label: 'Retry', onClick: (event) => event.preventDefault() },
      onClose,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onClose).not.toHaveBeenCalled()
    expect(getToast('Upload failed')).toBeInTheDocument()
  })

  it('closes with its close button', () => {
    const onClose = vi.fn()
    render(<Toaster />)
    show({ title: 'Saved', onClose })
    const close = screen.getByRole('button', { name: 'Close' })
    expect(close).toHaveAttribute('data-slot', 'toast-close')
    fireEvent.click(close)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('returns a different id each time, or the given one', () => {
    render(<Toaster />)
    const first = show('One')
    expect(first).toBeTruthy()
    expect(show('Two')).not.toBe(first)
    expect(show({ id: 'upload', title: 'Three' })).toBe('upload')
  })

  it('keeps generated ids apart from given ones', () => {
    render(<Toaster />)
    const ids = Array.from({ length: 3 }, (_, index) => show(`Toast ${index}`))
    const last = Number(ids[2]?.match(/\d+$/)?.[0])
    show({ id: `toast-${last + 1}`, title: 'Given' })
    show('Generated')
    expect(getToast('Given')).toBeInTheDocument()
    expect(getToast('Generated')).toBeInTheDocument()
  })

  it('replaces the toast that has the same id', () => {
    render(<Toaster />)
    show({
      id: 'upload',
      title: 'Uploading',
      description: '3 photos',
      action: { label: 'Stop', onClick() {} },
      timeout: 0,
    })
    const element = getToast('Uploading')
    show({ id: 'upload', title: 'Uploaded' })
    expect(getToast('Uploaded')).toBe(element)
    expect(element).not.toHaveTextContent('3 photos')
    expect(screen.queryByRole('button', { name: 'Stop' })).not.toBeInTheDocument()

    const onClose = vi.fn()
    show({ id: 'upload', title: 'Uploaded', onClose })
    act(() => vi.advanceTimersByTime(5000))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('announces a high priority toast as an alert', () => {
    render(<Toaster />)
    show({ title: 'Connection lost', priority: 'high' })
    expect(screen.getByRole('alert')).toHaveTextContent('Connection lost')
  })
})

describe('toast.close', () => {
  it('closes the toast with the id, or all of them', () => {
    const onClose = { one: vi.fn(), two: vi.fn(), three: vi.fn() }
    render(<Toaster />)
    const one = show({ title: 'One', onClose: onClose.one })
    show({ title: 'Two', onClose: onClose.two })
    show({ title: 'Three', onClose: onClose.three })
    act(() => toast.close(one))
    expect(onClose.one).toHaveBeenCalledTimes(1)
    expect(onClose.two).not.toHaveBeenCalled()
    act(() => toast.close())
    expect(onClose.one).toHaveBeenCalledTimes(1)
    expect(onClose.two).toHaveBeenCalledTimes(1)
    expect(onClose.three).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['before', false],
    ['after', true],
  ])('keeps a toast shown by onClose, %s the Toaster mounted', (_, mounted) => {
    const toaster = mounted ? render(<Toaster />) : undefined
    show({ title: 'One', onClose: () => toast('Follow-up') })
    show('Two')
    act(() => toast.close())
    if (!toaster) render(<Toaster />)
    const closed = (name: string) => queryToast(name)?.hasAttribute('data-ending-style') ?? true
    expect(closed('One')).toBe(true)
    expect(closed('Two')).toBe(true)
    expect(closed('Follow-up')).toBe(false)
  })
})

describe('Toaster', () => {
  it('merges its className into the viewport and lets the pointer through', () => {
    render(<Toaster className="sm:max-w-sm custom" />)
    show('Saved')
    const viewport = screen.getByRole('region', { name: 'Notifications' })
    expect(viewport).toHaveAttribute('data-slot', 'toast-viewport')
    expect(viewport).toHaveClass('custom', 'sm:max-w-sm', 'pointer-events-none')
    expect(viewport).not.toHaveClass('sm:max-w-[420px]')
    expect(getToast('Saved')).toHaveClass('pointer-events-auto')
  })

  it('hides the oldest toasts beyond the limit', () => {
    render(<Toaster limit={1} />)
    show('Old')
    show('New')
    expect(getToast('Old')).toHaveAttribute('data-limited')
    expect(getToast('Old')).toHaveClass('data-[limited]:hidden')
    expect(getToast('New')).not.toHaveAttribute('data-limited')
  })

  it('shows toasts from before it mounted, in their latest state', () => {
    const onClose = vi.fn()
    toast({ id: 'upload', title: 'Uploading' })
    toast({ id: 'upload', title: 'Uploaded' })
    const closed = toast({ title: 'Closed early', onClose })
    toast.close(closed)
    expect(onClose).toHaveBeenCalledTimes(1)

    render(<Toaster />)
    expect(getToast('Uploaded')).toBeInTheDocument()
    expect(queryToast('Uploading')).toBeNull()
    expect(queryToast('Closed early')).toBeNull()
  })

  it('shows toasts from between two mounts once', () => {
    const { unmount } = render(<Toaster />)
    unmount()
    toast('Saved')
    const second = render(<Toaster />)
    expect(getToast('Saved')).toBeInTheDocument()
    second.unmount()
    render(<Toaster />)
    expect(queryToast('Saved')).toBeNull()
  })
})

describe('auto-dismiss timers', () => {
  function ToastOnMount({ onClose }: { onClose: () => void }) {
    const shown = useRef(false)
    useEffect(() => {
      if (shown.current) return
      shown.current = true
      toast({ title: 'Saved', timeout: 1000, onClose })
    }, [onClose])
    return null
  }

  it.each([
    ['before', false],
    ['after', false],
    ['before', true],
    ['after', true],
  ])('shows and closes a toast from an effect that runs %s the Toaster (StrictMode: %s)', (order, strict) => {
    const onClose = vi.fn()
    const app = (
      <>
        {order === 'before' && <ToastOnMount onClose={onClose} />}
        <Toaster />
        {order === 'after' && <ToastOnMount onClose={onClose} />}
      </>
    )
    render(strict ? <StrictMode>{app}</StrictMode> : app)
    expect(getToast('Saved')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(999))
    expect(onClose).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('uses the timeout of the Toaster, unless the toast has its own', () => {
    const onClose = vi.fn()
    const onCloseSticky = vi.fn()
    render(<Toaster timeout={2000} />)
    show({ title: 'Saved', onClose })
    show({ title: 'Offline', timeout: 0, onClose: onCloseSticky })
    act(() => vi.advanceTimersByTime(2000))
    expect(onClose).toHaveBeenCalledTimes(1)
    act(() => vi.advanceTimersByTime(60_000))
    expect(onCloseSticky).not.toHaveBeenCalled()
  })

  it('clears pending timers when the Toaster unmounts', () => {
    const onClose = vi.fn()
    const { unmount } = render(<Toaster />)
    show({ title: 'Saved', timeout: 1000, onClose })
    unmount()
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(1000)
    expect(onClose).not.toHaveBeenCalled()
  })
})
