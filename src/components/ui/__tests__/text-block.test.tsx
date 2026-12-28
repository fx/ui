import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createRef } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TextBlock } from '../text-block'

const size = { scrollWidth: 0, clientWidth: 0, scrollHeight: 0, clientHeight: 0 }
let resize: () => void
let observed: Element[]
const disconnect = vi.fn()

beforeEach(() => {
  Object.assign(size, { scrollWidth: 200, clientWidth: 200, scrollHeight: 100, clientHeight: 100 })
  observed = []
  disconnect.mockClear()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback
      }
      observe(element: Element) {
        observed.push(element)
      }
      disconnect = disconnect
    },
  )
  for (const name of Object.keys(size) as (keyof typeof size)[])
    vi.spyOn(Element.prototype, name, 'get').mockImplementation(() => size[name])
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('TextBlock', () => {
  it('has a data-slot, merges className, forwards the ref and passes props on', () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <TextBlock
        ref={ref}
        text="Fern"
        className="border-0 max-h-80"
        style={{ maxHeight: '20rem' }}
        data-testid="block"
      />,
    )
    const block = screen.getByTestId('block')
    expect(ref.current).toBe(block)
    expect(block).toHaveAttribute('data-slot', 'text-block')
    expect(block).toHaveClass('border-0', 'max-h-80', 'bg-inset')
    expect(block).not.toHaveClass('border')
    expect(block).toHaveStyle({ maxHeight: '20rem' })
  })

  it.each([
    '{\n  "name": "Fern"\n}',
    '\n\n  first\tline\n\nlast \n',
    '$ <b>&amp;</b>',
    '',
  ])('shows the text exactly as given: %j', (text) => {
    render(<TextBlock text={text} />)
    expect(screen.getByRole('group').textContent).toBe(text)

    const page = document.createElement('div')
    page.innerHTML = renderToString(<TextBlock text={text} />)
    expect(page.querySelector('pre')?.textContent).toBe(text)
  })

  it('names the text after its label', () => {
    render(<TextBlock text="Fern" label="Plant" />)
    expect(screen.getByRole('group', { name: 'Plant' })).toHaveTextContent('Fern')
    expect(screen.getByText('Plant')).toBeVisible()
  })

  it.each([undefined, ''])('names the text without a label (%j)', (label) => {
    render(<TextBlock text="Fern" {...(label === undefined ? {} : { label })} />)
    const group = screen.getByRole('group', { name: 'Text' })
    expect(group).not.toHaveAttribute('aria-labelledby')
  })

  it('copies the text exactly as given', async () => {
    const copy = vi.fn()
    render(<TextBlock text={'\n{\n}\n'} copy={copy} />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy to clipboard' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Copied'))
    expect(copy).toHaveBeenCalledExactlyOnceWith('\n{\n}\n')
  })

  it.each([
    'scrollWidth',
    'scrollHeight',
  ] as const)('is a tab stop from the start when its %s does not fit', (name) => {
    size[name] = 500
    render(<TextBlock text="Fern" />)
    expect(screen.getByRole('group')).toHaveAttribute('tabindex', '0')
  })

  it('is a tab stop only while it overflows, and keeps the focus', () => {
    const { unmount } = render(<TextBlock text="Fern" />)
    const group = screen.getByRole('group')
    expect(observed).toEqual([group, group.firstElementChild])
    expect(group).toHaveAttribute('tabindex', '-1')

    size.scrollHeight = 500
    act(() => resize())
    expect(group).toHaveAttribute('tabindex', '0')

    group.focus()
    size.scrollHeight = 100
    act(() => resize())
    expect(group).toHaveAttribute('tabindex', '-1')
    expect(group).toHaveFocus()

    unmount()
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('renders without a ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    render(<TextBlock text="Fern" />)
    expect(screen.getByRole('group')).toHaveAttribute('tabindex', '-1')
  })
})
