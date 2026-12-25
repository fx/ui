import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DetailView, type DetailViewProps } from '../detail-view'
import { fields, type Plant, plants } from './plants'

function setup(props: Partial<DetailViewProps<Plant>> = {}) {
  const element = (more: Partial<DetailViewProps<Plant>> = {}) => (
    <DetailView item={plants[0]} fields={fields.slice(1)} {...props} {...more}>
      {'children' in props ? props.children : <p>Water it twice a week.</p>}
    </DetailView>
  )
  const { rerender } = render(element())
  return { update: (more: Partial<DetailViewProps<Plant>>) => rerender(element(more)) }
}

const root = () => document.querySelector('[data-slot=detail-view]') as HTMLElement
const layout = () => root().querySelector('[data-slot=detail-view-layout]')
const properties = () => root().querySelector('dl')
const labels = () => screen.queryAllByRole('term').map((term) => term.textContent)
const values = () => screen.queryAllByRole('definition').map((value) => value.textContent)
const skeletons = () => root().querySelectorAll('[data-slot=skeleton]')

describe('DetailView', () => {
  it('renders the visible fields as a property list, and the content', () => {
    const ref = createRef<HTMLDivElement>()
    setup({ ref, className: 'custom', id: 'plant', item: plants[2] })
    expect(ref.current).toBe(root())
    expect(ref.current).toHaveAttribute('id', 'plant')
    expect(ref.current).toHaveClass('custom')

    expect(labels()).toEqual(['Light', 'Bed', 'Tags', 'Height', 'Planted', 'Edible'])
    expect(values()).toEqual(['Half sun', '–None', 'shade', '1200', '–None', 'No'])
    expect(screen.getByText('Water it twice a week.')).toBeInTheDocument()
    expect(layout()).toHaveAttribute('aria-busy', 'false')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('leaves out hidden fields and uses render', () => {
    setup({
      fields: [
        { id: 'bed', label: 'Bed', hidden: true },
        { id: 'name', label: 'Name', render: ({ name }) => <b>{name.toUpperCase()}</b> },
      ],
    })
    expect(labels()).toEqual(['Name'])
    expect(within(screen.getByRole('definition')).getByText('FERN 10').tagName).toBe('B')
  })

  it.each([
    ['null', null],
    ['false', false],
    ['true', true],
    ['an empty text', ''],
    ['an empty list', []],
    ['a list of nothing', [null, false]],
  ])('gives the properties the whole width when the content is %s', (_, children) => {
    setup({ children })
    expect(layout()?.className).not.toContain('grid-cols')
    expect(root().querySelector('[data-slot=detail-view-content]')).toBeNull()
  })

  it('gives the content the whole width without fields', () => {
    setup({ fields: [] })
    expect(layout()?.className).not.toContain('grid-cols')
    expect(properties()).toBeNull()
  })

  it('shows placeholders until there is an item', () => {
    const { update } = setup({ item: undefined, loading: true })
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
    expect(layout()).toHaveAttribute('aria-busy', 'true')
    expect(properties()).toHaveAttribute('aria-hidden', 'true')
    expect(skeletons().length).toBeGreaterThan(fields.length - 1)
    expect(screen.queryByText('Water it twice a week.')).toBeNull()

    update({ item: plants[0], loading: false })
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(properties()).not.toHaveAttribute('aria-hidden')
    expect(skeletons()).toHaveLength(0)
  })

  it('keeps the item during a reload and after a failed one', () => {
    const { update } = setup({ loading: true })
    expect(layout()).toHaveAttribute('aria-busy', 'true')
    expect(skeletons()).toHaveLength(0)
    expect(values()).toContain('Shade lover')

    update({ loading: false, error: 'The garden is closed' })
    expect(screen.getByRole('alert')).toHaveTextContent('The garden is closed')
    expect(values()).toContain('Shade lover')
    expect(screen.getByText('Water it twice a week.')).toBeInTheDocument()
  })

  it('shows only the error when loading failed', () => {
    const onRetry = vi.fn()
    setup({ item: undefined, error: 'The garden is closed', onRetry })
    expect(layout()).toBeNull()
    expect(screen.queryByText('Not found')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledExactlyOnceWith()
  })

  it('takes the focus when the retry button goes', async () => {
    const { update } = setup({ item: undefined, error: 'Closed', onRetry: () => {} })
    screen.getByRole('button', { name: 'Try again' }).focus()
    update({ error: 'Still closed' })
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveFocus()
    update({ error: undefined, loading: true })
    await waitFor(() => expect(root()).toHaveFocus())
  })

  it('takes the focus when the content that has it goes', async () => {
    const onFocus = vi.fn()
    const { update } = setup({ children: <button type="button">Water</button>, onFocus })
    screen.getByRole('button', { name: 'Water' }).focus()
    expect(onFocus).toHaveBeenCalledOnce()
    update({ item: null })
    await waitFor(() => expect(root()).toHaveFocus())
  })

  it.each([null, undefined])('says that there is no item for %s', (item) => {
    const { update } = setup({ item })
    expect(root().querySelector('[data-slot=empty-state]')).toHaveTextContent('Not found')
    expect(layout()).toBeNull()
    update({ empty: 'This plant is gone' })
    expect(root()).toHaveTextContent('This plant is gone')
  })

  it('announces a missing item, but not while it is loading or after an error', () => {
    const status = () => screen.getByRole('status')
    const { update } = setup({ item: null, loading: true })
    expect(status()).toHaveTextContent(/^Loading$/)
    update({ loading: false })
    expect(status()).toHaveTextContent(/^Not found$/)
    update({ loading: false, error: 'The garden is closed' })
    expect(status()).toBeEmptyDOMElement()
    update({ loading: false, item: plants[0] })
    expect(status()).toBeEmptyDOMElement()
  })
})
