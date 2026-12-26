import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { LoadError } from '@/index'

describe('LoadError', () => {
  it('shows the message in an alert', () => {
    render(<LoadError error="No connection" />)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent(/^No connection$/)
    expect(alert).toHaveAttribute('data-slot', 'alert')
    expect(alert).toHaveClass('text-destructive')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an empty text', ''],
    ['false', false],
    ['true', true],
    ['an empty list', []],
    ['a list without content', [null, '']],
  ])('draws nothing for %s', (_, error) => {
    const { container } = render(<LoadError error={error} onRetry={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('takes a number and an element as the error', () => {
    const { rerender } = render(<LoadError error={0} />)
    expect(screen.getByRole('alert')).toHaveTextContent('0')
    rerender(<LoadError error={<b>No connection</b>} />)
    expect(screen.getByText('No connection').tagName).toBe('B')
  })

  it('shows a list that has some content', () => {
    render(<LoadError error={[null, 'No connection']} />)
    expect(screen.getByRole('alert')).toHaveTextContent(/^No connection$/)
  })

  it('calls onRetry without the event, and submits no form', () => {
    const onRetry = vi.fn()
    const onSubmit = vi.fn()
    render(
      <form onSubmit={onSubmit}>
        <LoadError error="No connection" onRetry={onRetry} />
      </form>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry.mock.calls).toEqual([[]])
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('passes the other props to the alert', () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <LoadError
        error="No connection"
        onRetry={undefined}
        ref={ref}
        id="weather-error"
        className="px-2"
        role="status"
      />,
    )
    const alert = screen.getByRole('status')
    expect(ref.current).toBe(alert)
    expect(alert).toHaveAttribute('id', 'weather-error')
    expect(alert).toHaveClass('px-2')
    expect(alert).not.toHaveClass('px-4')
  })
})
