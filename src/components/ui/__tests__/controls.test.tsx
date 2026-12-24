import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CommandBlock } from '../command-block'
import { CopyButton } from '../copy-button'

describe('copy controls', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('copies multiline commands without prompts and reports success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    render(<CommandBlock commands={['first', 'second', 'first']} label="Commands" />)
    expect(screen.getByRole('button')).toHaveAttribute('data-slot', 'copy-button')
    fireEvent.click(screen.getByRole('button', { name: 'Copy to clipboard' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Copied'))
    expect(writeText).toHaveBeenCalledWith('first\nsecond\nfirst')
  })

  it('falls back on rejection, restores focus, and reports failure', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error()) },
    })
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: vi.fn().mockReturnValue(false),
    })
    render(<CopyButton text="example" />)
    const button = screen.getByRole('button')
    button.focus()
    fireEvent.click(button)
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Copy failed'))
    expect(document.execCommand).toHaveBeenCalledWith('copy')
    expect(button).toHaveFocus()
  })

  it('copies with the fallback when the clipboard API is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: vi.fn().mockReturnValue(true),
    })
    render(<CopyButton text="two\nlines" />)
    const button = screen.getByRole('button')
    button.focus()
    fireEvent.click(button)
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Copied'))
    expect(button).toHaveFocus()
  })

  it('resets feedback and does not schedule a timer after unmount', async () => {
    vi.useFakeTimers()
    let resolve!: () => void
    const writeText = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockImplementationOnce(
        () =>
          new Promise<void>((done) => {
            resolve = done
          }),
      )
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const { unmount } = render(<CopyButton text="example" />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button'))
    })
    expect(screen.getByRole('status')).toHaveTextContent('Copied')
    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    fireEvent.click(screen.getByRole('button'))
    unmount()
    await act(async () => {
      resolve()
    })
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([
    'resolve',
    'reject',
  ] as const)('serializes writes after an earlier %s', async (outcome) => {
    let settle!: () => void
    const writeText = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve, reject) => {
            settle = outcome === 'resolve' ? resolve : () => reject(new Error())
          }),
      )
      .mockResolvedValueOnce(undefined)
    const fallback = vi.fn().mockReturnValue(true)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    Object.defineProperty(document, 'execCommand', { configurable: true, value: fallback })
    const { rerender } = render(<CopyButton text="old" />)
    fireEvent.click(screen.getByRole('button'))
    rerender(<CopyButton text="new" />)
    fireEvent.click(screen.getByRole('button'))
    expect(writeText).toHaveBeenCalledTimes(1)
    await act(async () => {
      settle()
    })
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Copied'))
    expect(writeText.mock.calls.map(([text]) => text)).toEqual(['old', 'new'])
    expect(fallback).not.toHaveBeenCalled()
  })

  it('orders requests across separate copy controls', async () => {
    let resolve!: () => void
    const writeText = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((done) => {
            resolve = done
          }),
      )
      .mockResolvedValueOnce(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    render(
      <>
        <CopyButton text="first" />
        <CopyButton text="second" />
      </>,
    )
    const buttons = screen.getAllByRole('button')
    fireEvent.click(buttons[0] as HTMLElement)
    fireEvent.click(buttons[1] as HTMLElement)
    expect(writeText).toHaveBeenCalledTimes(1)
    await act(async () => {
      resolve()
    })
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2))
    expect(writeText.mock.calls.map(([text]) => text)).toEqual(['first', 'second'])
  })

  it('does not fall back or start queued writes after unmount', async () => {
    let reject!: (reason: Error) => void
    const writeText = vi.fn().mockImplementationOnce(
      () =>
        new Promise<void>((_, fail) => {
          reject = fail
        }),
    )
    const fallback = vi.fn().mockReturnValue(true)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    Object.defineProperty(document, 'execCommand', { configurable: true, value: fallback })
    const { unmount } = render(<CopyButton text="example" />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.click(screen.getByRole('button'))
    unmount()
    await act(async () => {
      reject(new Error())
    })
    expect(writeText).toHaveBeenCalledTimes(1)
    expect(fallback).not.toHaveBeenCalled()
  })

  describe('with a copy function', () => {
    const status = () => screen.getByRole('status')

    it('calls it within the click instead of the clipboard, and reports success', async () => {
      const writeText = vi.fn()
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
      const copy = vi.fn()
      render(<CommandBlock commands={['first', 'second']} copy={copy} />)
      fireEvent.click(screen.getByRole('button'))
      expect(copy.mock.calls).toEqual([['first\nsecond']])
      await waitFor(() => expect(status()).toHaveTextContent('Copied'))
      expect(writeText).not.toHaveBeenCalled()
    })

    it('stops an older clipboard copy of another button from falling back', async () => {
      let reject!: (reason: Error) => void
      const writeText = vi.fn(
        () =>
          new Promise<void>((_, fail) => {
            reject = fail
          }),
      )
      const fallback = vi.fn().mockReturnValue(true)
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
      Object.defineProperty(document, 'execCommand', { configurable: true, value: fallback })
      const copy = vi.fn()
      render(
        <>
          <CopyButton text="old" />
          <CopyButton text="new" copy={copy} />
        </>,
      )
      const [older, newer] = screen.getAllByRole('button') as [HTMLElement, HTMLElement]
      fireEvent.click(older)
      fireEvent.click(newer)
      expect(copy).toHaveBeenCalledExactlyOnceWith('new')
      await act(async () => reject(new Error()))
      expect(fallback).not.toHaveBeenCalled()
    })

    it.each([
      [
        'throws',
        () => {
          throw new Error()
        },
      ],
      ['rejects', () => Promise.reject(new Error())],
    ])('reports a failure when it %s', async (_, copy) => {
      render(<CopyButton text="example" copy={copy} />)
      fireEvent.click(screen.getByRole('button'))
      await waitFor(() => expect(status()).toHaveTextContent('Copy failed'))
    })

    it('does not wait for other copies, and shows the result of the last click', async () => {
      const settle: (() => void)[] = []
      const copy = vi.fn(
        () =>
          new Promise<void>((resolve, reject) => {
            settle.push(settle.length === 0 ? () => reject(new Error()) : resolve)
          }),
      )
      render(<CopyButton text="example" copy={copy} />)
      fireEvent.click(screen.getByRole('button'))
      fireEvent.click(screen.getByRole('button'))
      expect(copy).toHaveBeenCalledTimes(2)
      await act(async () => settle[0]?.())
      expect(status()).toBeEmptyDOMElement()
      await act(async () => settle[1]?.())
      expect(status()).toHaveTextContent('Copied')
    })
  })
})
