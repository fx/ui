import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Board } from '../board'
import type { LoadState } from '../resource'
import { ResourceList } from '../resource-list'
import { ResourceTree } from '../resource-tree'
import { fields, type Plant, plants } from './plants'

interface Props extends LoadState {
  items?: Plant[]
  outdated?: boolean
}

const rows = () => [...document.querySelectorAll('[data-slot=resource-tree-row]')]

const patterns = [
  {
    name: 'ResourceList',
    count: '4',
    draw: ({ items = plants, ...props }: Props) => (
      <ResourceList label="plants" items={items} fields={fields} {...props} />
    ),
    content: () => screen.getByRole('table'),
    dimmable: () => [screen.getByRole('table')],
  },
  {
    name: 'Board',
    count: '',
    draw: ({ items = plants, ...props }: Props) => (
      <Board label="plants" items={items} fields={fields} laneField="light" {...props} />
    ),
    content: () => screen.getByRole('group', { name: 'plants' }),
    dimmable: () => [screen.getByRole('group', { name: 'plants' })],
  },
  {
    name: 'ResourceTree',
    count: '',
    draw: ({ items = plants, ...props }: Props) => (
      <ResourceTree
        label="plants"
        items={items}
        itemChildren={() => undefined}
        fields={fields}
        {...props}
      />
    ),
    content: () => screen.getByRole('list', { name: 'plants' }),
    dimmable: rows,
  },
]

const pass = (time: number) => act(() => vi.advanceTimersByTime(time))
const old = { loading: true, outdated: true }

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe.each(patterns)('$name with outdated items', ({ draw, content, dimmable, count }) => {
  const expectSign = (dimmed: boolean, message = '') => {
    for (const element of dimmable()) expect(element.classList.contains('opacity-60')).toBe(dimmed)
    expect(screen.getByRole('status').textContent?.trim()).toBe(`${message}${count}`.trim())
  }

  it('shows a sign after a moment, until the next items arrive', () => {
    const { rerender } = render(draw({}))
    const element = content()
    rerender(draw(old))
    pass(299)
    expectSign(false)
    // Other filters do not start it again.
    rerender(draw({ ...old, items: [...plants] }))
    pass(1)
    expectSign(true, 'Showing earlier results ')
    expect(element).toHaveAttribute('aria-busy', 'true')
    rerender(draw({ ...old, items: [...plants] }))
    expectSign(true, 'Showing earlier results ')

    rerender(draw({}))
    expectSign(false, 'Showing current results ')
    pass(10_000)
    expectSign(false, 'Showing current results ')
    expect(content()).toBe(element)

    // A fast answer clears the text, and says nothing.
    rerender(draw(old))
    expectSign(false)
    pass(299)
    rerender(draw({}))
    pass(1000)
    expectSign(false)
  })

  it('leaves the end to the error', () => {
    const { rerender } = render(draw(old))
    pass(300)
    rerender(draw({ error: 'The garden is closed' }))
    expectSign(false)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    rerender(draw({}))
    expectSign(false)
  })

  it('says nothing when the items stay outdated, or turn out not to be', () => {
    const { rerender } = render(draw(old))
    pass(300)
    // A cancelled request.
    rerender(draw({ outdated: true }))
    expectSign(false)

    rerender(draw(old))
    pass(300)
    expectSign(true, 'Showing earlier results ')
    // Back to the filters of the items.
    rerender(draw({ loading: true }))
    expectSign(false)
    rerender(draw({}))
    expectSign(false)
  })

  it('clears the text when a plain reload starts', () => {
    const { rerender } = render(draw(old))
    pass(300)
    // Back to the filters of the items, which are the same: the text is true for them too.
    rerender(draw({}))
    expectSign(false, 'Showing current results ')
    rerender(draw({ loading: true }))
    expectSign(false)
    rerender(draw({}))
    expectSign(false)
  })

  it.each([
    { outdated: true },
    { error: 'The garden is closed' },
  ])('clears the text when the items are no longer current without loading: %j', (state) => {
    const { rerender } = render(draw(old))
    pass(300)
    rerender(draw({}))
    expectSign(false, 'Showing current results ')
    rerender(draw(state))
    expectSign(false)
    rerender(draw({}))
    expectSign(false)
  })

  it('says only that it loads when the items go before the next ones arrive', () => {
    const { rerender } = render(draw(old))
    pass(300)
    rerender(draw({ ...old, items: [] }))
    expect(screen.getByRole('status')).toHaveTextContent(/^Loading$/)
    pass(1000)
    expect(screen.getByRole('status')).toHaveTextContent(/^Loading$/)
    expect(document.querySelector('.opacity-60')).toBeNull()
  })

  it('has no sign for a plain reload', () => {
    const { rerender } = render(draw({ loading: true }))
    pass(1000)
    expectSign(false)
    rerender(draw({}))
    expectSign(false)
    rerender(draw({ outdated: true }))
    pass(1000)
    expectSign(false)
  })
})

it('still says which branch of a tree loads', () => {
  render(
    <ResourceTree
      label="plants"
      items={plants}
      itemChildren={() => ({ loading: true })}
      fields={fields}
      defaultOpen={plants.slice(0, 1).map(({ id }) => id)}
      {...old}
    />,
  )
  const loads = `Loading ${plants[0]?.name}`
  expect(screen.getByRole('status')).toHaveTextContent(loads)
  pass(300)
  expect(screen.getByRole('status')).toHaveTextContent(`Showing earlier results ${loads}`)
})

it('leaves the error of a branch of a tree as it is', () => {
  const [failed, none] = plants
  render(
    <ResourceTree
      label="plants"
      items={plants}
      itemChildren={(item) =>
        item === failed
          ? { items: [], error: 'The bed is closed', onRetry: () => {} }
          : { items: [] }
      }
      fields={fields}
      defaultOpen={[failed, none].flatMap((plant) => plant?.id ?? [])}
      {...old}
    />,
  )
  pass(300)
  expect(screen.getByRole('alert').closest('.opacity-60')).toBeNull()
  for (const element of [...rows(), screen.getByText('Nothing here')]) {
    expect(element).toHaveClass('opacity-60')
    expect(element.parentElement?.closest('.opacity-60')).toBeNull()
  }
})

it('dims the message that nothing matches', () => {
  render(
    <ResourceList
      label="plants"
      items={plants}
      fields={fields}
      view={{ search: 'cactus' }}
      {...old}
    />,
  )
  pass(300)
  expect(screen.getByText('No matches').parentElement).toHaveClass('opacity-60')
})
