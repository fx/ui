import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { LoadState, ResourceField } from '../resource'
import { ResourceTree, type ResourceTreeProps } from '../resource-tree'

interface Place {
  id: string | number
  name: string
  light?: string | null
  tags?: string[]
  places?: readonly Place[] | ({ items?: readonly Place[] } & LoadState)
}

const fields: ResourceField<Place>[] = [
  { id: 'id', label: 'Id', hidden: true },
  { id: 'name', label: 'Name' },
  { id: 'light', label: 'Light', options: [{ value: 'low', label: 'Shade' }] },
  { id: 'tags', label: 'Tags' },
]

const garden: Place[] = [
  {
    id: 'north',
    name: 'North',
    light: 'low',
    places: [{ id: 1, name: 'Fern', places: [{ id: 2, name: 'Cutting' }] }],
  },
  { id: 'south', name: 'South', places: [] },
  { id: 'shed', name: 'Shed' },
]

type Props = Partial<ResourceTreeProps<Place>>

function setup(props: Props = {}) {
  const element = (more: Props = {}) => (
    <ResourceTree
      label="Garden"
      items={garden}
      itemChildren={({ places }) => places}
      fields={fields}
      {...props}
      {...more}
    />
  )
  const { rerender } = render(element())
  return { update: (more: Props) => rerender(element(more)) }
}

/** One open branch in the given state. */
const north = (places: Exclude<Place['places'], undefined>): Props => ({
  items: [{ id: 'north', name: 'North', places }],
  defaultOpen: ['north'],
})

const root = () => document.querySelector('[data-slot=resource-tree]') as HTMLElement
const list = (name = 'Garden') => screen.queryByRole('list', { name })
const toggle = (name: string) => screen.getByRole('button', { name })
const isOpen = (name: string) => toggle(name).getAttribute('aria-expanded') === 'true'
const row = (name: string) => screen.getByText(name).closest('[data-slot=resource-tree-row]')
const status = () => screen.getByRole('status')
const skeletons = () => root().querySelectorAll('[data-slot=skeleton]')

describe('ResourceTree', () => {
  it('starts with the outermost items', () => {
    const ref = createRef<HTMLDivElement>()
    setup({ ref, className: 'custom', id: 'garden' })
    expect(ref.current).toBe(root())
    expect(root()).toHaveAttribute('id', 'garden')
    expect(root()).toHaveClass('custom')
    expect(list()).toHaveAttribute('aria-busy', 'false')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(status()).toBeEmptyDOMElement()
  })

  it('has a button only for items with children', () => {
    setup()
    expect(screen.getAllByRole('button')).toEqual([toggle('North')])
    expect(toggle('North')).toHaveAttribute('type', 'button')
    expect(isOpen('North')).toBe(false)
  })

  it('folds and unfolds, and keeps what is open further in', () => {
    const onOpenChange = vi.fn()
    setup({ onOpenChange })
    const [item] = garden
    fireEvent.click(toggle('North'))
    expect(onOpenChange).toHaveBeenLastCalledWith(['north'], { item, open: true })
    expect(isOpen('North')).toBe(true)
    fireEvent.click(toggle('Fern'))
    expect(onOpenChange.mock.lastCall?.[0]).toEqual(['north', 1])
    const inner = list('Fern') as HTMLElement
    expect(within(inner).getByRole('listitem')).toHaveTextContent(/^Cutting$/)
    expect(list('North')).toContainElement(inner)
    expect(list()).toContainElement(list('North'))

    fireEvent.click(toggle('North'))
    expect(onOpenChange).toHaveBeenLastCalledWith([1], { item, open: false })
    expect(screen.queryByText('Fern')).toBeNull()
    fireEvent.click(toggle('North'))
    expect(screen.getByText('Cutting')).toBeInTheDocument()
  })

  it('compares ids as text, and keeps those of items that are not there', () => {
    const onOpenChange = vi.fn()
    setup({ defaultOpen: ['north', '1', 'gone'], onOpenChange })
    expect(isOpen('Fern')).toBe(true)
    fireEvent.click(toggle('Fern'))
    expect(onOpenChange.mock.lastCall?.[0]).toEqual(['north', 'gone'])
  })

  it('leaves what is open to the page', () => {
    const onOpenChange = vi.fn()
    const { update } = setup({ open: [], onOpenChange })
    fireEvent.click(toggle('North'))
    expect(onOpenChange.mock.lastCall?.[0]).toEqual(['north'])
    expect(isOpen('North')).toBe(false)
    update({ open: ['north'] })
    expect(isOpen('North')).toBe(true)
  })

  it('makes the title a link', () => {
    setup({ itemHref: ({ id }) => `/places/${id}`, onClick: (event) => event.preventDefault() })
    expect(screen.getByRole('link', { name: 'North' })).toHaveAttribute('href', '/places/north')
    fireEvent.click(screen.getByRole('link', { name: 'North' }))
    expect(isOpen('North')).toBe(false)
  })

  it('shows the other fields that have a value in the row', () => {
    setup({
      items: [
        { id: 1, name: 'Fern', light: 'low', tags: ['pot', 'old'] },
        { id: 2, name: 'Moss', light: null, tags: [] },
      ],
    })
    expect(screen.queryByRole('link')).toBeNull()
    expect(within(row('Fern') as HTMLElement).getAllByRole('term')).toHaveLength(2)
    expect(row('Fern')).toHaveTextContent(/^FernLightShadeTagspot, old$/)
    expect(row('Moss')).toHaveTextContent(/^Moss$/)
    expect(row('Moss')?.querySelector('dl')).toBeNull()
  })

  it('shows what a field renders, also without a value', () => {
    const render = ({ light }: Place) => (light === undefined ? null : <b>{light ?? 'Unknown'}</b>)
    setup({
      items: [
        { id: 1, name: 'Fern', light: null },
        { id: 2, name: 'Moss' },
      ],
      fields: [
        { id: 'name', label: 'Name', render: ({ name }) => <i>{name}</i> },
        { id: 'light', label: 'Light', render },
      ],
    })
    expect(screen.getByText('Fern').tagName).toBe('I')
    expect(row('Fern')).toHaveTextContent(/^FernLightUnknown$/)
    expect(row('Moss')).toHaveTextContent(/^Moss$/)
  })

  it('needs a visible field', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => setup({ fields: fields.slice(0, 1) })).toThrow('no visible field')
    vi.restoreAllMocks()
  })

  it('stops indenting after four levels', () => {
    let deepest: Place = { id: 6, name: 'Level 6' }
    for (const id of [5, 4, 3, 2, 1, 0]) deepest = { id, name: `Level ${id}`, places: [deepest] }
    setup({ items: [deepest], defaultOpen: [0, 1, 2, 3, 4, 5] })
    const lists = screen.getAllByRole('list').slice(1)
    expect(lists.map((one) => one.parentElement?.classList.contains('pl-3'))).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
    ])
  })

  it('shows placeholders until there are items', () => {
    const { update } = setup({ items: [], loading: true })
    expect(status()).toHaveTextContent(/^Loading$/)
    expect(skeletons().length).toBeGreaterThan(0)
    expect(list()).toBeNull()

    update({ items: garden, loading: true })
    expect(list()).toHaveAttribute('aria-busy', 'true')
    expect(skeletons()).toHaveLength(0)
    expect(status()).toBeEmptyDOMElement()
  })

  it('shows an error above the items, or alone', () => {
    const onRetry = vi.fn()
    const { update } = setup({ error: 'The garden is closed', onRetry })
    expect(screen.getByRole('alert')).toHaveTextContent('The garden is closed')
    expect(list()).toBeInTheDocument()
    fireEvent.click(toggle('Try again'))
    expect(onRetry).toHaveBeenCalledExactlyOnceWith()

    update({ items: [] })
    expect(list()).toBeNull()
    expect(status()).toBeEmptyDOMElement()
    expect(root().querySelector('[data-slot=empty-state]')).toBeNull()
  })

  it('says that there are no items', () => {
    const { update } = setup({ items: [] })
    expect(status()).toHaveTextContent(/^Empty$/)
    expect(root()).toHaveTextContent('Nothing here yet')
    update({ items: [], empty: 'No beds yet' })
    expect(root()).toHaveTextContent('No beds yet')
  })
})

describe('A branch of a ResourceTree that loads', () => {
  const fern = { id: 1, name: 'Fern' }

  it('shows nothing until the page loads it, then placeholders, then its items', () => {
    const { update } = setup({ ...north({}), defaultOpen: [] })
    fireEvent.click(toggle('North'))
    expect(isOpen('North')).toBe(true)
    expect(status()).toBeEmptyDOMElement()
    expect(skeletons()).toHaveLength(0)
    expect(screen.queryByText('Nothing here')).toBeNull()

    update(north({ loading: true }))
    expect(status()).toHaveTextContent(/^Loading North$/)
    expect(skeletons().length).toBeGreaterThan(0)

    update(north({ items: [fern] }))
    expect(status()).toBeEmptyDOMElement()
    expect(skeletons()).toHaveLength(0)
    expect(within(list('North') as HTMLElement).getByText('Fern')).toBeInTheDocument()
  })

  it('keeps its items during a reload and after a failed one', () => {
    const { update } = setup(north({ items: [fern], loading: true }))
    expect(list('North')).toHaveAttribute('aria-busy', 'true')
    expect(skeletons()).toHaveLength(0)
    expect(status()).toBeEmptyDOMElement()

    update(north({ items: [fern], error: 'The gate is stuck' }))
    const alert = screen.getByRole('alert')
    expect(alert.nextElementSibling).toBe(list('North'))
  })

  it('shows its error with a new try', () => {
    const onRetry = vi.fn()
    setup(north({ items: [], error: 'The gate is stuck', onRetry }))
    expect(screen.getByRole('alert')).toHaveTextContent('The gate is stuck')
    expect(screen.queryByText('Nothing here')).toBeNull()
    expect(status()).toBeEmptyDOMElement()
    fireEvent.click(toggle('Try again'))
    expect(onRetry).toHaveBeenCalledExactlyOnceWith()
  })

  it('says that it is empty, only while it is open', () => {
    setup(north({ items: [] }))
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
    expect(status()).toHaveTextContent(/^North is empty$/)
    fireEvent.click(toggle('North'))
    expect(screen.queryByText('Nothing here')).toBeNull()
    expect(status()).toBeEmptyDOMElement()
  })
})

describe('The focus in a ResourceTree', () => {
  it('goes to the tree when the page closes the branch around it', async () => {
    const onFocus = vi.fn()
    const { update } = setup({ open: ['north'], onFocus })
    toggle('Fern').focus()
    expect(onFocus).toHaveBeenCalledOnce()
    update({ open: [] })
    await waitFor(() => expect(root()).toHaveFocus())
  })

  it('goes to the tree when a new try starts', async () => {
    const { update } = setup(north({ error: 'The gate is stuck', onRetry: () => {} }))
    toggle('Try again').focus()
    update(north({ loading: true }))
    await waitFor(() => expect(root()).toHaveFocus())
  })
})
