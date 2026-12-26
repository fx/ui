import { render, screen, waitFor } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { ResourceField, ResourceFilter, ResourceView, ResourceViewChange } from '../resource'
import { ResourceFilters } from '../resource-filters'
import { type Plant, plants } from './plants'

const button = (name: string) => screen.getByRole('button', { name })
const labels = (role: string) => screen.queryAllByRole(role).map(({ textContent }) => textContent)
const change = { type: 'filter', field: 'bed' }

async function open(user: UserEvent, name: string) {
  await user.click(button(name))
  await waitFor(() => expect(document.querySelector('[role=menu], [role=dialog]')).toBeVisible())
}

/** A filter for the beds "North" and "South", and for plants without one. */
function setup(filter: ResourceFilter, beds: string[] = [], field = {}) {
  const user = userEvent.setup()
  const onViewChange = vi.fn<(view: ResourceView, change: ResourceViewChange) => void>()
  const fields = [{ id: 'bed', label: 'Bed', filter, ...field }] as ResourceField<Plant>[]
  function Garden({ items = plants }) {
    const [view, setView] = useState<ResourceView>(
      beds.length > 0 ? { filters: { bed: beds } } : {},
    )
    return (
      <ResourceFilters
        label="plants"
        items={items}
        fields={fields}
        view={view}
        onViewChange={(next, cause) => {
          setView(next)
          onViewChange(next, cause)
        }}
        search={false}
      />
    )
  }
  const { rerender } = render(<Garden />)
  return {
    user,
    onViewChange,
    setItems: (items: Plant[]) => rerender(<Garden items={items} />),
  }
}

describe('a filter that is an empty object', () => {
  it('is the menu with check marks', async () => {
    const { user } = setup({}, ['North'])
    await open(user, 'Filter Bed (1)')
    expect(labels('menuitemcheckbox')).toEqual(['North', 'South', 'None'])
  })
})

describe.each([
  ['single', { single: true }, 'menuitemradio', 'aria-checked'],
  ['single with a search', { single: true, search: true }, 'option', 'aria-selected'],
] as const)('a filter that is %s', (_, filter, role, checked) => {
  const choice = (name: string) => screen.getByRole(role, { name })
  const chosen = () =>
    screen
      .getAllByRole(role)
      .filter((element) => element.getAttribute(checked) === 'true')
      .map(({ textContent }) => textContent)

  async function choose(user: UserEvent, from: string, name: string) {
    await open(user, from)
    await user.click(choice(name))
    await waitFor(() => expect(screen.queryByRole(role)).not.toBeInTheDocument())
  }

  it('sets, replaces and unsets one value', async () => {
    const { user, onViewChange } = setup(filter)
    await open(user, 'Filter Bed')
    expect(labels(role)).toEqual(['Any', 'North', 'South', 'None'])
    expect(chosen()).toEqual(['Any'])
    await user.keyboard('{Escape}')
    await waitFor(() => expect(button('Filter Bed')).toHaveFocus())

    await choose(user, 'Filter Bed', 'North')
    expect(button('Filter Bed: North')).toHaveFocus()
    expect(button('Filter Bed: North')).toHaveTextContent(/^Bed: North$/)
    await choose(user, 'Filter Bed: North', 'None')
    await open(user, 'Filter Bed: None')
    expect(chosen()).toEqual(['None'])
    await user.click(choice('Any'))
    expect(button('Filter Bed')).toHaveFocus()
    expect(onViewChange.mock.calls).toEqual([
      [{ filters: { bed: ['North'] } }, change],
      [{ filters: { bed: [''] } }, change],
      [{}, change],
    ])
  })

  it('reports nothing for what is already chosen', async () => {
    const { user, onViewChange } = setup(filter)
    await choose(user, 'Filter Bed', 'Any')
    await choose(user, 'Filter Bed', 'North')
    await choose(user, 'Filter Bed: North', 'North')
    expect(onViewChange).toHaveBeenCalledOnce()
  })

  it('counts several given values, marks none and replaces them all', async () => {
    const { user, onViewChange } = setup(filter, ['North', 'South'])
    await open(user, 'Filter Bed (2)')
    expect(chosen()).toEqual([])
    await user.click(choice('North'))
    expect(onViewChange.mock.calls).toEqual([[{ filters: { bed: ['North'] } }, change]])
  })

  it('tells "Any" from a value with that name', async () => {
    const options = [
      { value: 'Any', label: 'Any' },
      { value: 'null', label: 'Null' },
      { value: '', label: 'Bare' },
    ]
    const { user, onViewChange } = setup(filter, [], { options })
    await open(user, 'Filter Bed')
    expect(labels(role).slice(0, 4)).toEqual(['Any', 'Any', 'Null', 'Bare'])
    await user.click(screen.getAllByRole(role)[1] as HTMLElement)
    expect(onViewChange).toHaveBeenLastCalledWith({ filters: { bed: ['Any'] } }, change)
    await open(user, 'Filter Bed: Any')
    expect(screen.getAllByRole(role).map((element) => element.getAttribute(checked))).toEqual([
      'false',
      'true',
      ...Array(4).fill('false'),
    ])
  })

  it('names a value that no item has', async () => {
    const { user } = setup(filter, ['West'])
    await open(user, 'Filter Bed: West')
    expect(chosen()).toEqual(['West'])
  })

  it('names a date as the menu does', async () => {
    const planted = new Date(2026, 2, 14)
    setup(filter, [planted.toISOString()], { value: (plant: Plant) => plant.planted })
    const text = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(planted)
    expect(button(`Filter Bed: ${text}`)).toBeInTheDocument()
  })

  it('stays as it is while it has the focus and the user types', async () => {
    const { user, onViewChange } = setup(filter, ['South'])
    button('Filter Bed: South').focus()
    await user.keyboard('north')
    expect(onViewChange).not.toHaveBeenCalled()
  })
})

describe('a filter with a search', () => {
  const search = () => screen.getByRole('combobox', { name: 'Search Bed' })

  it('checks matches and keeps the values that the search hides', async () => {
    const { user, onViewChange } = setup({ search: true }, ['South'])
    await open(user, 'Filter Bed (1)')
    expect(screen.getByRole('listbox', { name: 'Bed' })).toHaveAttribute('aria-multiselectable')
    expect(labels('option')).toEqual(['North', 'South', 'None'])
    await user.type(search(), 'nor')
    expect(labels('option')).toEqual(['North'])
    expect(onViewChange).not.toHaveBeenCalled()

    await user.click(screen.getByRole('option', { name: 'North' }))
    expect(onViewChange.mock.calls).toEqual([[{ filters: { bed: ['South', 'North'] } }, change]])
    expect(button('Filter Bed (2)')).toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: 'South' }))
    await user.click(screen.getByRole('option', { name: 'North' }))
    expect(onViewChange).toHaveBeenLastCalledWith({}, change)
  })

  it('starts again with an empty search', async () => {
    const { user, onViewChange } = setup({ search: true })
    await open(user, 'Filter Bed')
    await user.type(search(), 'cactus')
    expect(labels('option')).toEqual([])
    expect(screen.getByText('No results found.')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(button('Filter Bed')).toHaveFocus())
    await open(user, 'Filter Bed')
    expect(search()).toHaveValue('')
    expect(labels('option')).toHaveLength(3)
    expect(onViewChange).not.toHaveBeenCalled()
  })

  it('says when there are no values', async () => {
    const { user, setItems } = setup({ search: true })
    setItems([])
    await open(user, 'Filter Bed')
    expect(screen.getByText(/^No values/)).toBeInTheDocument()
  })
})

describe.each([
  ['menuitemcheckbox', {}],
  ['menuitemradio', { single: true }],
  ['option', { search: true }],
  ['option', { single: true, search: true }],
] as const)('what a filter offers as %s %o', (role, filter) => {
  const any = 'single' in filter ? ['Any'] : []

  it('stays while it is open, and is new the next time', async () => {
    const { user, setItems } = setup(filter)
    const [north, , , south] = plants as [Plant, Plant, Plant, Plant]
    setItems([north])
    await open(user, 'Filter Bed')
    expect(labels(role)).toEqual([...any, 'North'])
    setItems([south])
    expect(labels(role)).toEqual([...any, 'North', 'South'])
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole(role)).not.toBeInTheDocument())
    await open(user, 'Filter Bed')
    expect(labels(role)).toEqual([...any, 'South'])
  })
})

it.each([
  { single: true },
  { search: true },
  { single: true, search: true },
])('reads no items for %o while it is closed without a value', async (filter) => {
  const user = userEvent.setup()
  const value = vi.fn((plant: Plant) => plant.bed)
  function Garden() {
    const [view, setView] = useState<ResourceView>({})
    const fields = [{ id: 'bed', label: 'Bed', filter, value }]
    return (
      <ResourceFilters
        label="plants"
        items={plants}
        fields={fields}
        view={view}
        onViewChange={setView}
      />
    )
  }
  render(<Garden />)
  await user.type(screen.getByRole('searchbox'), 'fern')
  expect(value).not.toHaveBeenCalled()
  await open(user, 'Filter Bed')
  expect(value).toHaveBeenCalled()
  await user.keyboard('{Escape}')
  await waitFor(() => expect(button('Filter Bed')).toHaveFocus())
  value.mockClear()
  await user.type(screen.getByRole('searchbox'), 's')
  expect(value).not.toHaveBeenCalled()
})

it('names a boolean as the menu does', () => {
  setup({ single: true }, ['true'], { value: (plant: Plant) => plant.edible })
  expect(button('Filter Bed: Yes')).toBeInTheDocument()
})

it('moves the focus from "Clear" to a filter with a search', async () => {
  const { user } = setup({ search: true }, ['North'])
  await user.click(button('Clear'))
  expect(button('Filter Bed')).toHaveFocus()
})
