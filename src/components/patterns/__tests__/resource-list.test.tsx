import { runInNewContext } from 'node:vm'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { ResourceField, ResourceView, ResourceViewChange } from '../resource'
import { ResourceFilters } from '../resource-filters'
import { ResourceList, type ResourceListProps } from '../resource-list'
import { fields, type Plant, plants } from './plants'

function setup(props: Partial<ResourceListProps<Plant>> = {}) {
  const onViewChange = vi.fn<(view: ResourceView, change: ResourceViewChange) => void>()
  const element = (more: Partial<ResourceListProps<Plant>> = {}) => (
    <ResourceList
      label="Plants"
      items={plants}
      fields={fields}
      onViewChange={onViewChange}
      {...props}
      {...more}
    />
  )
  const { rerender } = render(element())
  return {
    onViewChange,
    update: (more: Partial<ResourceListProps<Plant>>) => rerender(element(more)),
  }
}

const names = () => screen.queryAllByRole('rowheader').map((cell) => cell.textContent)
const search = () => screen.getByRole('searchbox', { name: 'Search Plants' })
const button = (name: string) => screen.getByRole('button', { name })

async function toggle(filter: string, ...labels: string[]) {
  fireEvent.click(button(`Filter ${filter}`))
  for (const name of labels) fireEvent.click(await screen.findByRole('menuitemcheckbox', { name }))
}

describe('ResourceList', () => {
  it('renders a labelled table with a title column and formatted values', () => {
    const ref = createRef<HTMLDivElement>()
    setup({ ref, className: 'custom', id: 'plants', itemHref: ({ id }) => `/plants/${id}` })
    expect(ref.current).toHaveAttribute('data-slot', 'resource-list')
    expect(ref.current).toHaveAttribute('id', 'plants')
    expect(ref.current).toHaveClass('custom')

    const table = screen.getByRole('table', { name: 'Plants' })
    expect(table).toHaveAttribute('aria-busy', 'false')
    expect(within(table).getAllByRole('columnheader')).toHaveLength(7)
    expect(screen.getByRole('link', { name: 'Fern 10' })).toHaveAttribute('href', '/plants/1')
    expect(screen.getByRole('status')).toHaveTextContent(/^4$/)

    const cells = within(screen.getByRole('row', { name: /Fern 9/ })).getAllByRole('cell')
    expect(cells.map((cell) => cell.textContent)).toEqual([
      'Half sun',
      '–None',
      'shade',
      '1200',
      '–None',
      'No',
    ])
    const time = screen.getByRole('row', { name: /Fern 10/ }).querySelector('time')
    expect(time).toHaveAttribute('datetime', plants[0]?.planted?.toISOString())
    expect(time).toHaveTextContent('2026')
  })

  it('marks up a date of another window', () => {
    const planted: Date = runInNewContext('new Date(0)')
    setup({ items: plants.slice(0, 1).map((plant) => ({ ...plant, planted })) })
    expect(document.querySelector('time')).toHaveAttribute('datetime', '1970-01-01T00:00:00.000Z')
  })

  it('hides hidden fields and uses render only to show', () => {
    setup({
      fields: [
        { id: 'bed', label: 'Bed', hidden: true },
        { id: 'name', label: 'Name', render: ({ name }) => <b>{name.toUpperCase()}</b> },
      ],
    })
    expect(screen.getAllByRole('columnheader')).toHaveLength(1)
    expect(names()).toContain('BASIL')
    fireEvent.change(search(), { target: { value: 'north' } })
    expect(names()).toEqual(['FERN 10'])
  })

  describe('long texts and widths', () => {
    const long = 'Climbing rose '.repeat(40).trim()
    const items = [{ id: 1, name: long, bed: long }]
    const cells = () =>
      Array.from(document.querySelectorAll<HTMLElement>('tbody tr:first-child > *'))
    const wide = () => cells().map((cell) => cell.classList.contains('w-full'))
    const list = (
      settings: Pick<ResourceField<Plant>, 'longText' | 'width' | 'hidden'>[],
      props: { items: typeof items; loading?: boolean; error?: string } = { items },
    ) =>
      render(
        <ResourceList
          label="Plants"
          {...props}
          fields={[
            { id: 'name', label: 'Name', ...settings[0] },
            { id: 'bed', label: 'Bed', ...settings[1] },
            { id: 'id', label: 'Id', ...settings[2] },
          ]}
        />,
      )

    it('gives the title the spare width and lets only it wrap by default', () => {
      list([])
      expect(wide()).toEqual([true, false, false])
      const [title, bed] = cells()
      expect(title).toHaveClass('whitespace-normal')
      expect(title?.firstElementChild).toHaveAttribute('class', 'min-w-48 wrap-anywhere')
      expect(bed).toHaveClass('whitespace-nowrap')
      expect(bed?.childElementCount).toBe(0)
    })

    const content = { width: 'content' } as const
    it.each([
      ['the first column that does not keep to its content', [content], [false, true, false]],
      ['the first visible column', [{ hidden: true }], [true, false]],
      ['a later column', [content, content], [false, false, true]],
      ['no column when all keep to theirs', [content, content, content], [false, false, false]],
    ])('gives the spare width to %s', (_, settings, expected) => {
      const { unmount } = list(settings)
      expect(wide()).toEqual(expected)
      unmount()
      list(settings, { items: [], loading: true })
      expect(wide()).toEqual(expected)
    })

    it.each([
      ['the column that takes the spare width', [content], [false, true, false]],
      ['no head without the setting', [{ longText: 'cut' }], [false, false, false]],
      ['no head for a hidden column', [{ ...content, hidden: true }], [false, false]],
      [
        'no head when all keep to their content',
        [content, content, content],
        [false, false, false],
      ],
    ] as const)('when loading failed, widens %s', (_, settings, expected) => {
      list([...settings], { items: [], error: 'No answer' })
      const heads = screen.getAllByRole('columnheader')
      expect(heads.map((head) => head.classList.contains('w-full'))).toEqual(expected)
    })

    it('keeps all of a text that it cuts or wraps', () => {
      list([{ longText: 'cut' }, { longText: 'cut' }])
      expect(screen.getByRole('rowheader', { name: long })).toHaveTextContent(long)
      for (const cell of cells().slice(0, 2)) {
        expect(cell).toHaveTextContent(long)
        expect(cell.firstElementChild).toHaveClass('text-ellipsis', 'whitespace-nowrap')
      }
    })

    it('wraps another column than the title', () => {
      list([{}, { longText: 'wrap' }])
      expect(cells()[1]).toHaveClass('whitespace-normal')
      expect(cells()[1]).toHaveTextContent(long)
    })
  })

  it('sorts by a column: ascending, descending, then not', () => {
    const { onViewChange } = setup()
    const head = () => screen.getByRole('columnheader', { name: 'Height' })
    expect(head()).not.toHaveAttribute('aria-sort')
    fireEvent.click(button('Height'))
    expect(head()).toHaveAttribute('aria-sort', 'ascending')
    expect(names()).toEqual(['Älpine rose', 'Fern 10', 'Fern 9', 'basil'])
    fireEvent.click(button('Height'))
    expect(head()).toHaveAttribute('aria-sort', 'descending')
    expect(names()).toEqual(['Fern 9', 'Fern 10', 'Älpine rose', 'basil'])
    expect(document.querySelectorAll('[aria-sort]')).toHaveLength(1)
    fireEvent.click(button('Height'))
    expect(head()).not.toHaveAttribute('aria-sort')
    expect(names()).toEqual(plants.map(({ name }) => name))
    const change = { type: 'sort', field: 'height' }
    expect(onViewChange.mock.calls).toEqual([
      [{ sort: { field: 'height', direction: 'asc' } }, change],
      [{ sort: { field: 'height', direction: 'desc' } }, change],
      [{}, change],
    ])
  })

  it('has no sort button for a field that opts out', () => {
    setup({ fields: [{ id: 'name', label: 'Name', sort: false }] })
    expect(screen.queryByRole('button', { name: 'Name' })).not.toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument()
  })

  it('searches and leaves a plain view behind', () => {
    const { onViewChange } = setup()
    fireEvent.change(search(), { target: { value: 'fern' } })
    expect(names()).toEqual(['Fern 10', 'Fern 9'])
    expect(screen.getByRole('status')).toHaveTextContent('2 of 4')
    fireEvent.change(search(), { target: { value: '' } })
    expect(onViewChange.mock.calls).toEqual([
      [{ search: 'fern' }, { type: 'search' }],
      [{}, { type: 'search' }],
    ])
  })

  it('filters by several values and stays open', async () => {
    const { onViewChange } = setup()
    const change = { type: 'filter', field: 'light' }
    await toggle('Light', 'Shade lover', 'Full sun')
    expect(names()).toEqual(['Fern 10', 'basil'])
    expect(onViewChange).toHaveBeenLastCalledWith({ filters: { light: ['low', 'high'] } }, change)
    expect(screen.getByRole('menuitemcheckbox', { name: 'Full sun' })).toBeChecked()
    expect(screen.getByText('Light (2)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Full sun' }))
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Shade lover' }))
    expect(onViewChange).toHaveBeenLastCalledWith({}, change)
  })

  it('offers None only when a value is missing', async () => {
    setup()
    await toggle('Bed', 'None')
    expect(names()).toEqual(['basil', 'Fern 9'])
    fireEvent.click(screen.getByText('Light', { selector: '[aria-haspopup]' }))
    await screen.findByRole('menuitemcheckbox', { name: 'Full sun' })
    expect(
      within(screen.getByRole('menu', { name: 'Filter Light' })).queryByText('None'),
    ).not.toBeInTheDocument()
  })

  it('clears search and filters, keeps the sort and focuses the search', () => {
    const sort = { field: 'name', direction: 'asc' } as const
    const { onViewChange } = setup({
      defaultView: { search: 'fern', filters: { light: ['low'] }, sort },
    })
    expect(names()).toEqual(['Fern 10'])
    fireEvent.click(button('Clear'))
    expect(onViewChange).toHaveBeenLastCalledWith({ sort }, { type: 'clear' })
    expect(search()).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
  })

  it('says when nothing matches, and clears from there', () => {
    const { onViewChange } = setup({ defaultView: { search: 'cactus' }, search: false })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByText('No matches')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('0 of 4')
    fireEvent.click(button('Clear search and filters'))
    expect(onViewChange.mock.calls).toEqual([[{}, { type: 'clear' }]])
    expect(names()).toHaveLength(4)
    expect(button('Filter Light')).toHaveFocus()
  })

  it('keeps the search and filters when the last item goes', async () => {
    const { update } = setup()
    search().focus()
    update({ items: [] })
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
    expect(search()).toHaveFocus()
    expect(button('Filter Bed')).toBeInTheDocument()

    update({ items: plants })
    await toggle('Bed')
    const north = await screen.findByRole('menuitemcheckbox', { name: 'North' })
    north.focus()
    update({ items: [] })
    expect(north).toHaveFocus()
    fireEvent.keyDown(north, { key: 'Escape' })
    await waitFor(() => expect(button('Filter Bed')).toHaveFocus())
    await toggle('Bed')
    expect(await screen.findByText('No values')).toBeInTheDocument()
  })

  it('filters by a field with the name of an object method', async () => {
    const { onViewChange } = setup({
      defaultView: { filters: {} },
      fields: [{ id: 'toString', label: 'Name', value: ({ name }) => name, filter: true }],
    })
    await toggle('Name', 'basil')
    expect(names()).toEqual(['basil'])
    expect(onViewChange).toHaveBeenLastCalledWith(
      { filters: { toString: ['basil'] } },
      { type: 'filter', field: 'toString' },
    )
  })

  it('keeps a value on offer that is no longer used while the menu is open', async () => {
    setup({ defaultView: { filters: { bed: ['East'] } } })
    await toggle('Bed (1)', 'East')
    expect(screen.getByRole('menuitemcheckbox', { name: 'East' })).not.toBeChecked()
  })

  it('leaves a controlled view to its owner', () => {
    const { onViewChange, update } = setup({ view: { search: 'fern' } })
    fireEvent.change(search(), { target: { value: 'basil' } })
    expect(onViewChange).toHaveBeenCalledWith({ search: 'basil' }, { type: 'search' })
    expect(names()).toEqual(['Fern 10', 'Fern 9'])
    update({ view: { search: 'basil' } })
    expect(names()).toEqual(['basil'])
  })

  describe('when what has the focus disappears', () => {
    const list = () => document.querySelector('[data-slot=resource-list]')
    // The focus moves after the update.
    const settled = () => new Promise((resolve) => setTimeout(resolve))
    const only: ResourceField<Plant>[] = [{ id: 'name', label: 'Name' }]
    const itemHref = ({ id }: Plant) => `/plants/${id}`

    it('takes the focus of a sort button when the last item goes', async () => {
      const { update } = setup()
      button('Height').focus()
      update({ items: [] })
      await waitFor(() => expect(list()).toHaveFocus())
    })

    it('takes the focus of a link when its row goes', async () => {
      const [onFocus, onBlur] = [vi.fn(), vi.fn()]
      const { update } = setup({ itemHref, onFocus, onBlur })
      const link = screen.getByRole('link', { name: 'Fern 10' })
      link.focus()
      update({ items: plants.slice(1) })
      await waitFor(() => expect(list()).toHaveFocus())
      expect(onFocus.mock.calls.map(([{ target }]) => target)).toEqual([link, list()])
      expect(onBlur).not.toHaveBeenCalled()
    })

    it('takes the focus of the search and of an open filter that props remove', async () => {
      const { update } = setup()
      search().focus()
      update({ search: false })
      await waitFor(() => expect(list()).toHaveFocus())
      update({})
      button('Filter Bed').focus()
      await toggle('Bed')
      const north = await screen.findByRole('menuitemcheckbox', { name: 'North' })
      north.focus()
      update({ fields: only })
      expect(north).not.toBeInTheDocument()
      await waitFor(() => expect(list()).toHaveFocus())
    })

    it('takes the focus of a button that clears', async () => {
      const { update } = setup({ fields: only, search: false, view: { search: 'cactus' } })
      for (const name of ['Clear', 'Clear search and filters']) {
        update({})
        button(name).focus()
        fireEvent.click(button(name))
        expect(button(name)).toHaveFocus()
        update({ view: {} })
        await waitFor(() => expect(list()).toHaveFocus())
      }
    })

    it('takes the focus of "Try again" only when the button goes', async () => {
      const failed = { error: 'The garden is closed', onRetry: () => {} }
      const { update } = setup(failed)
      button('Try again').focus()
      update({ loading: true })
      expect(button('Try again')).toHaveFocus()
      update({ error: undefined })
      await waitFor(() => expect(list()).toHaveFocus())
    })

    it('takes the focus of a control that removes itself', async () => {
      function Import() {
        const [done, setDone] = useState(false)
        return done ? (
          'Imported'
        ) : (
          <button type="button" onClick={() => setDone(true)}>
            Import
          </button>
        )
      }
      setup({ toolbar: <Import /> })
      button('Import').focus()
      fireEvent.click(button('Import'))
      expect(screen.getByText('Imported')).toBeInTheDocument()
      await waitFor(() => expect(list()).toHaveFocus())
    })

    it('works in a shadow root', async () => {
      const host = document.body.appendChild(document.createElement('div'))
      const shadow = host.attachShadow({ mode: 'open' })
      const container = shadow.appendChild(document.createElement('div'))
      const element = (items: Plant[]) => (
        <ResourceList label="Plants" items={items} fields={only} />
      )
      const { rerender, unmount } = render(element(plants), { container })
      within(container).getByRole('button', { name: 'Name' }).focus()
      rerender(element([]))
      await waitFor(() =>
        expect(shadow.activeElement).toHaveAttribute('data-slot', 'resource-list'),
      )
      unmount()
      host.remove()
    })

    it('leaves a focus that is elsewhere, or nowhere', async () => {
      const outside = document.body.appendChild(document.createElement('button'))
      const { update } = setup({ itemHref })
      const link = () => screen.getByRole('link', { name: 'Fern 10' })
      link().focus()
      outside.focus()
      update({ items: [] })
      await settled()
      expect(outside).toHaveFocus()
      // Also when the link went before the list could know.
      update({})
      link().focus()
      link().remove()
      outside.focus()
      update({ loading: true })
      await settled()
      expect(outside).toHaveFocus()
      outside.remove()
      button('Height').focus()
      button('Height').blur()
      update({ items: [] })
      await settled()
      expect(document.body).toHaveFocus()
    })
  })

  describe('manual', () => {
    it('shows the items as they are, with their number', () => {
      setup({
        manual: true,
        view: { search: 'cactus', sort: { field: 'name', direction: 'asc' } },
      })
      expect(names()).toEqual(plants.map(({ name }) => name))
      expect(screen.getByRole('status')).toHaveTextContent(/^4$/)
    })

    it('tells no matches from no items', () => {
      const { update } = setup({ manual: true, items: [], view: { search: 'cactus' } })
      expect(screen.getByText('No matches')).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent(/^0$/)
      update({ view: { search: 'cactus' }, loading: true })
      expect(screen.getByRole('status')).toHaveTextContent(/^Loading$/)
      update({ view: {} })
      expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent(/^Empty$/)
    })

    it('keeps the search and its focus when nothing is left to clear', () => {
      setup({ manual: true, items: [], defaultView: { search: 'cactus' } })
      fireEvent.click(button('Clear search and filters'))
      expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
      expect(search()).toHaveFocus()
    })
  })

  describe('loading, error and empty', () => {
    it('shows placeholders until there are items', () => {
      const { update } = setup({ items: [], loading: true })
      expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
      expect(document.querySelector('[data-slot=skeleton]')).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('Loading')
      expect(search()).toBeInTheDocument()
      update({ items: plants })
      expect(document.querySelector('[data-slot=skeleton]')).not.toBeInTheDocument()
      expect(names()).toHaveLength(4)
    })

    it('shows an error above the items it keeps', () => {
      const onRetry = vi.fn()
      setup({ error: 'The garden is closed', onRetry })
      expect(screen.getByRole('alert')).toHaveTextContent('The garden is closed')
      expect(names()).toHaveLength(4)
      fireEvent.click(button('Try again'))
      expect(onRetry).toHaveBeenCalledExactlyOnceWith()
    })

    it('keeps a sort button and its focus while loading fails and starts again', () => {
      const { onViewChange, update } = setup({ manual: true })
      const height = button('Height')
      const expectKept = () => {
        expect(height).toBeInTheDocument()
        expect(height).toHaveFocus()
      }
      height.focus()
      fireEvent.click(height)
      update({ items: [], loading: true })
      expectKept()
      update({ items: [], error: 'The garden is closed' })
      expectKept()
      fireEvent.click(height)
      expect(onViewChange).toHaveBeenLastCalledWith(
        { sort: { field: 'height', direction: 'desc' } },
        { type: 'sort', field: 'height' },
      )
      update({ items: [], error: 'The garden is closed', loading: true })
      expectKept()
      update({})
      expectKept()
      expect(names()).toHaveLength(4)
    })

    it('shows the columns below the error when the first load fails', () => {
      const { update } = setup({ items: [], loading: true })
      update({ error: 'The garden is closed', loading: false })
      const table = screen.getByRole('table', { name: 'Plants' })
      expect(table).toHaveAttribute('aria-busy', 'false')
      expect(within(table).getAllByRole('columnheader')).toHaveLength(7)
      expect(within(table).getAllByRole('row')).toHaveLength(2)
      const cell = within(table).getByRole('cell', { name: 'No items loaded' })
      expect(cell).toHaveAttribute('colspan', '7')
      expect(document.querySelector('[data-slot=skeleton]')).not.toBeInTheDocument()
      const alert = screen.getByRole('alert')
      expect(alert).toHaveTextContent('The garden is closed')
      expect(alert.compareDocumentPosition(table)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    })

    it('gives the toolbar space only when there is something to see in it', () => {
      const bar = () => document.querySelector('[data-slot=resource-list-toolbar]')
      const { update } = setup({ items: [], search: false })
      for (const toolbar of [undefined, null, true, false, '']) {
        update({ toolbar })
        expect(bar()).toHaveClass('absolute')
      }
      for (const toolbar of ['Import status', 0, <b key="b">Import</b>]) {
        update({ toolbar })
        expect(bar()).not.toHaveClass('absolute')
      }
      // The number of items, then the filters, which stay.
      update({ fields: [{ id: 'name', label: 'Name' }], items: plants })
      expect(bar()).not.toHaveClass('absolute')
      update({})
      expect(bar()).not.toHaveClass('absolute')
    })

    it('announces a list that turns out or becomes empty', () => {
      const status = () => screen.getByRole('status')
      const { update } = setup({ items: [], loading: true })
      update({ loading: false })
      expect(status()).toHaveTextContent(/^Empty$/)
      update({ items: plants })
      expect(status()).toHaveTextContent(/^4$/)
      update({ loading: false })
      expect(status()).toHaveTextContent(/^Empty$/)
      update({ loading: false, error: 'The garden is closed', empty: null })
      expect(status()).toBeEmptyDOMElement()
    })

    it('does not call a failed list empty, nor false an error', () => {
      const { update } = setup({ items: [], error: 'The garden is closed' })
      expect(screen.queryByText('Nothing here yet')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
      update({ error: false })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.queryByRole('table')).not.toBeInTheDocument()
      expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
    })

    it.each(['', true])('takes %j for no error', (error) => {
      setup({ items: [], error })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.queryByRole('table')).not.toBeInTheDocument()
      expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent(/^Empty$/)
    })

    it('does not say that nothing matches when it failed', () => {
      setup({
        manual: true,
        items: [],
        view: { search: 'cactus' },
        error: 'The garden is closed',
      })
      expect(screen.getByRole('alert')).toHaveTextContent('The garden is closed')
      expect(screen.queryByText('No matches')).not.toBeInTheDocument()
      expect(screen.queryByText('Nothing here yet')).not.toBeInTheDocument()
    })

    it('hides search and filters without items, but not the toolbar', () => {
      setup({
        items: [],
        empty: <p>Plant something</p>,
        toolbar: <button type="button">Import</button>,
      })
      expect(screen.getByText('Plant something')).toBeInTheDocument()
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
      expect(screen.getAllByRole('button')).toEqual([button('Import')])
    })
  })
})

describe('ResourceFilters', () => {
  it('takes the focus of "Clear" when nothing else is there', async () => {
    const filters = (view: ResourceView) => (
      <ResourceFilters
        label="plants"
        items={plants}
        fields={[]}
        view={view}
        onViewChange={() => {}}
        search={false}
      />
    )
    const { rerender } = render(filters({ search: 'fern' }))
    button('Clear').focus()
    rerender(filters({}))
    await waitFor(() =>
      expect(document.querySelector('[data-slot=resource-filters]')).toHaveFocus(),
    )
  })

  it('says what caused a change', async () => {
    const onViewChange = vi.fn()
    render(
      <ResourceFilters
        label="Plants"
        items={plants}
        fields={fields}
        view={{ search: 'fern', filters: { bed: ['North'] } }}
        onViewChange={onViewChange}
      />,
    )
    fireEvent.change(search(), { target: { value: '' } })
    fireEvent.click(button('Clear'))
    await toggle('Bed (1)', 'North')
    expect(onViewChange.mock.calls).toEqual([
      [{ filters: { bed: ['North'] } }, { type: 'search' }],
      [{}, { type: 'clear' }],
      [{ search: 'fern' }, { type: 'filter', field: 'bed' }],
    ])
  })

  it('works alone', () => {
    const ref = createRef<HTMLDivElement>()
    function Board() {
      const [view, setView] = useState<ResourceView>({ filters: { bed: ['North'] } })
      return (
        <ResourceFilters
          ref={ref}
          label="plants"
          items={plants}
          fields={fields}
          view={view}
          onViewChange={setView}
          className="custom"
        >
          <button type="button">More</button>
        </ResourceFilters>
      )
    }
    render(<Board />)
    expect(ref.current).toHaveAttribute('data-slot', 'resource-filters')
    expect(ref.current).toHaveClass('custom')
    expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([
      'Light',
      'Bed (1)',
      'Tags',
      'Edible',
      'Clear',
      'More',
    ])
    fireEvent.click(button('Clear'))
    expect(button('Filter Bed')).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search plants' })).toHaveFocus()
  })
})
