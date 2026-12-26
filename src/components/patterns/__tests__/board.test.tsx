import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Board, type BoardProps } from '../board'
import type { ResourceField } from '../resource'
import { fields, type Plant, plants } from './plants'

const [fern10, basil, fern9, rose] = plants as [Plant, Plant, Plant, Plant]
const oak: Plant = { ...fern10, id: 5, name: 'Oak' }
const garden = [...plants, oak]

function setup(props: Partial<BoardProps<Plant>> = {}) {
  const element = (more: Partial<BoardProps<Plant>> = {}) => (
    <Board label="plants" items={garden} fields={fields} laneField="light" {...props} {...more} />
  )
  const { rerender, unmount } = render(element())
  return { update: (more: Partial<BoardProps<Plant>>) => rerender(element(more)), unmount }
}

/** An `onMove` whose promises the test settles, in any order. */
function deferred() {
  const saves: { resolve: () => void; reject: (reason: Error) => void }[] = []
  const onMove = vi.fn(
    () => new Promise<void>((resolve, reject) => void saves.push({ resolve, reject })),
  )
  const settle = (index: number, how: 'resolve' | 'reject') =>
    act(async () => saves[index]?.[how](new Error('Closed')))
  return { onMove, settle }
}

const root = () => document.querySelector('[data-slot=board]') as HTMLElement
const status = () => screen.getByRole('status')
const lastMessage = () => status().lastElementChild
const lane = (name: string) => screen.getByRole('list', { name })
const card = (name: string) =>
  screen.getByText(name, { selector: '[data-slot=board-card] *' }).closest('li') as HTMLElement
const mover = (name: string) => screen.getByRole('button', { name: `Move ${name}` })
const focusedElement = () => document.activeElement as HTMLElement
const landing = () => document.querySelector('[data-slot=board-landing]')
/** The titles by lane. */
const layout = () =>
  Object.fromEntries(
    screen
      .getAllByRole('list')
      .map((list) => [
        document.getElementById(list.getAttribute('aria-labelledby') ?? '')?.textContent,
        [...list.children].map((item) => item.querySelector('.font-medium')?.textContent),
      ]),
  )
const start = {
  'Shade lover': ['Fern 10', 'Oak'],
  'Half sun': ['Fern 9'],
  'Full sun': ['basil'],
  moon: ['Älpine rose'],
}

async function choose(name: string, choice: string) {
  fireEvent.click(mover(name))
  const item = await screen.findByRole('menuitem', { name: choice })
  await waitFor(() => expect(item.closest('[role=menu]')).toContainElement(focusedElement()))
  // A move that is not deferred settles here.
  await act(async () => fireEvent.click(item))
}

function dataTransfer(types: string[] = []) {
  return {
    types,
    effectAllowed: 'all',
    dropEffect: 'none',
    setDragImage: vi.fn(),
    setData: vi.fn((type: string) => void types.push(type)),
  }
}

type DragType = 'dragStart' | 'dragEnter' | 'dragOver' | 'dragLeave' | 'drop' | 'dragEnd'

/** Returns whether the browser may do what it does by default. */
function drag(type: DragType, target: Element, transfer: object, clientY = 0) {
  const event = createEvent[type](target, { dataTransfer: transfer })
  Object.defineProperties(event, { clientX: { value: 0 }, clientY: { value: clientY } })
  return fireEvent(target, event)
}

/** Every card is 100 px high, below the ones before it. */
function measureCards() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const index = [...(this.parentElement?.children ?? [])].indexOf(this)
    return new DOMRect(0, index * 100, 100, 100)
  })
}

describe('Board', () => {
  it('has a lane for each option, and for the other values of the items', () => {
    const ref = createRef<HTMLDivElement>()
    setup({ ref, className: 'custom', id: 'garden', items: [fern10, rose, oak] })
    expect(ref.current).toBe(root())
    expect(ref.current).toHaveAttribute('id', 'garden')
    expect(ref.current).toHaveClass('custom')
    expect(layout()).toEqual({
      'Shade lover': ['Fern 10', 'Oak'],
      'Half sun': [],
      'Full sun': [],
      moon: ['Älpine rose'],
    })
    expect(screen.getByRole('group', { name: 'plants' })).toContainElement(lane('Shade lover'))
    expect(lane('Shade lover').closest('[data-slot=board-lane]')).toHaveTextContent(/^Shade lover2/)
    expect(status()).toHaveTextContent(/^$/)
  })

  it('has a last lane for items without a value', () => {
    setup({ items: [{ ...basil, light: '' as 'low' }, rose] })
    expect(Object.keys(layout())).toEqual(['Shade lover', 'Half sun', 'Full sun', 'moon', 'None'])
    expect(within(lane('None')).getByText('basil')).toBeInTheDocument()
  })

  it('puts an item with several values in the lane of the first', () => {
    const options = [
      { value: 'pot', label: 'In a pot' },
      { value: 'shade', label: 'Likes shade' },
    ]
    setup({
      items: [fern10, { ...rose, tags: ['pot', 'wild'] }],
      fields: [
        { id: 'name', label: 'Name' },
        { id: 'tags', label: 'Tags', options },
      ],
      laneField: 'tags',
    })
    expect(layout()).toEqual({ 'In a pot': ['Älpine rose'], 'Likes shade': ['Fern 10'] })
  })

  it.each(['size', 'bed'])('refuses the field %s, which has no options', (laneField) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => setup({ laneField })).toThrow(`there is no field "${laneField}" with options`)
    vi.restoreAllMocks()
  })

  it('refuses fields that are all hidden', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const hidden = fields.map((field) => ({ ...field, hidden: true }))
    expect(() => setup({ fields: hidden })).toThrow('Board: there is no visible field')
    vi.restoreAllMocks()
  })

  it('does not show a hidden field on a card', () => {
    setup({
      fields: [...fields, { id: 'id', label: 'Id', hidden: true }],
      cardFields: ['id', 'height'],
    })
    expect(within(card('basil')).getByRole('term')).toHaveTextContent('Height')
  })

  it('shows the title as a link, and the chosen fields', () => {
    setup({ itemHref: ({ id }) => `#${id}`, cardFields: ['height', 'nothing', 'bed'] })
    expect(within(card('basil')).getByRole('link', { name: 'basil' })).toHaveAttribute('href', '#2')
    const texts = (role: string) =>
      within(card('basil'))
        .getAllByRole(role)
        .map(({ textContent }) => textContent)
    expect(texts('term')).toEqual(['Height', 'Bed'])
    expect(texts('definition')).toEqual(['–None', '–None'])
  })

  it('uses render for the title, and its value for the name of the button', () => {
    setup({
      fields: [
        { id: 'id', label: 'Id', hidden: true },
        { id: 'name', label: 'Name', render: ({ name }) => <b>{name.toUpperCase()}</b> },
        ...fields.slice(1),
      ],
      onMove: () => {},
    })
    expect(screen.getByText('BASIL').tagName).toBe('B')
    expect(mover('basil')).toBeInTheDocument()
    expect(card('BASIL').querySelector('dl')).toBeNull()
  })

  it('cannot move cards without onMove', () => {
    setup({ itemHref: () => '#' })
    expect(screen.queryByRole('button')).toBeNull()
    expect(card('basil')).toHaveAttribute('draggable', 'false')
    expect(within(card('basil')).getByRole('link')).not.toHaveAttribute('draggable')
    const transfer = dataTransfer()
    drag('dragStart', card('basil'), transfer)
    expect(transfer.setData).not.toHaveBeenCalled()
    expect(drag('dragOver', lane('Half sun'), transfer)).toBe(true)
  })
})

describe('Board states', () => {
  it('has a tab stop to scroll the lanes only without controls in them', () => {
    const { update } = setup()
    const lanes = screen.getByRole('group', { name: 'plants' })
    expect(lanes).toHaveAttribute('tabindex', '0')
    update({ onMove: vi.fn() })
    expect(lanes).not.toHaveAttribute('tabindex')
    update({ onMove: undefined, itemHref: ({ id }) => `/plants/${id}` })
    expect(lanes).not.toHaveAttribute('tabindex')
  })

  it('has that tab stop too when no card can be moved', () => {
    const { update } = setup({ onMove: vi.fn(), canMove: () => false })
    const lanes = screen.getByRole('group', { name: 'plants' })
    expect(lanes).toHaveAttribute('tabindex', '0')
    update({ canMove: ({ id }) => id === oak.id })
    expect(lanes).not.toHaveAttribute('tabindex')
    update({ itemHref: () => '#' })
    expect(lanes).not.toHaveAttribute('tabindex')
    // Not yet known
    update({ items: [], loading: true })
    expect(lanes).not.toHaveAttribute('tabindex')
  })

  it('shows placeholders in its lanes until there are items', () => {
    const { update } = setup({ items: [], loading: true })
    expect(status()).toHaveTextContent('Loading')
    expect(screen.getByRole('group')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByText('Half sun')).toBeInTheDocument()
    expect(root().querySelectorAll('[data-slot=skeleton]').length).toBeGreaterThan(2)
    expect(screen.queryByRole('list')).toBeNull()

    update({ items: garden, loading: false })
    expect(status()).toHaveTextContent(/^$/)
    expect(root().querySelector('[data-slot=skeleton]')).toBeNull()
    expect(layout()).toEqual(start)
  })

  it('keeps the cards during a reload and after a failed one', () => {
    const { update } = setup({ loading: true })
    expect(layout()).toEqual(start)
    update({ loading: false, error: 'The garden is closed' })
    expect(screen.getByRole('alert')).toHaveTextContent('The garden is closed')
    expect(layout()).toEqual(start)
  })

  it('shows only the error when loading failed', () => {
    const onRetry = vi.fn()
    setup({ items: [], error: 'The garden is closed', onRetry })
    expect(screen.queryByRole('group')).toBeNull()
    expect(screen.queryByText('Nothing here yet')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledExactlyOnceWith()
  })

  it('says that there are no items', () => {
    const { update } = setup({ items: [] })
    expect(root().querySelector('[data-slot=empty-state]')).toHaveTextContent('Nothing here yet')
    expect(status()).toHaveTextContent('Empty')
    expect(screen.queryByRole('group')).toBeNull()
    update({ empty: 'No plants' })
    expect(root()).toHaveTextContent('No plants')
  })
})

describe('Board moves', () => {
  it('offers the places that a card can go to', async () => {
    setup({ onMove: () => {} })
    fireEvent.click(mover('Fern 10'))
    const menu = await screen.findByRole('menu')
    const texts = within(menu)
      .getAllByRole('menuitem')
      .map(({ textContent }) => textContent)
    // Not the lane of the moon, which is not an option.
    expect(texts).toEqual(['Move up', 'Move down', 'Half sun', 'Full sun'])
    expect(within(menu).getByRole('menuitem', { name: 'Move up' })).toHaveAttribute('aria-disabled')
    expect(within(menu).getByRole('menuitem', { name: 'Move down' })).not.toHaveAttribute(
      'aria-disabled',
    )
    expect(within(menu).getByRole('group', { name: 'Move to' })).toHaveTextContent('Half sun')
  })

  it('moves a card at once, and says where it is', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove })
    await choose('Fern 10', 'Full sun')
    expect(onMove).toHaveBeenCalledExactlyOnceWith(fern10, {
      lane: 'high',
      before: null,
      from: 'low',
    })
    const moved = { ...start, 'Shade lover': ['Oak'], 'Full sun': ['basil', 'Fern 10'] }
    expect(layout()).toEqual(moved)
    expect(status()).toHaveTextContent(/^Fern 10 moved to Full sun, 2 of 2$/)
    expect(mover('Fern 10')).toHaveFocus()

    // Saved, but the parent does not have it yet.
    await settle(0, 'resolve')
    expect(layout()).toEqual(moved)
    update({})
    expect(layout()).toEqual(moved)
    // What the parent has then counts, even if it is something else.
    update({ items: [...garden] })
    expect(layout()).toEqual(start)
    expect(status()).toHaveTextContent(/^Fern 10 moved to Full sun, 2 of 2$/)
  })

  it('moves up and down in a lane', async () => {
    const onMove = vi.fn()
    setup({ onMove, items: [fern10, oak, { ...basil, light: 'low' }] })
    await choose('Fern 10', 'Move down')
    expect(onMove).toHaveBeenLastCalledWith(fern10, {
      lane: 'low',
      before: expect.objectContaining({ name: 'basil' }),
      from: 'low',
    })
    expect(layout()['Shade lover']).toEqual(['Oak', 'Fern 10', 'basil'])
    await choose('Fern 10', 'Move down')
    expect(onMove).toHaveBeenLastCalledWith(fern10, { lane: 'low', before: null, from: 'low' })
    expect(layout()['Shade lover']).toEqual(['Oak', 'basil', 'Fern 10'])
    await choose('basil', 'Move up')
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'basil' }), {
      lane: 'low',
      before: oak,
      from: 'low',
    })
    expect(layout()['Shade lover']).toEqual(['basil', 'Oak', 'Fern 10'])
    await waitFor(() => expect(mover('basil')).toHaveFocus())
  })

  it('lets a card leave a lane that is not an option', async () => {
    const { onMove, settle } = deferred()
    setup({ onMove })
    await choose('Älpine rose', 'Half sun')
    expect(onMove).toHaveBeenCalledWith(rose, { lane: 'medium', before: null, from: 'moon' })
    expect(Object.keys(layout())).toEqual(['Shade lover', 'Half sun', 'Full sun'])
    await settle(0, 'reject')
    expect(layout()).toEqual(start)
  })

  it('names the lane that the board showed the card in', async () => {
    const { onMove, settle } = deferred()
    const homeless = { ...basil, light: '' as 'low' }
    const { update } = setup({ onMove, items: [homeless, oak] })
    await choose('basil', 'Half sun')
    expect(onMove).toHaveBeenLastCalledWith(homeless, { lane: 'medium', before: null, from: '' })
    await choose('Oak', 'Half sun')
    // The items have another lane by now, which the board does not show yet.
    const items = [homeless, { ...oak, light: 'high' as const }]
    update({ items })
    await choose('Oak', 'Shade lover')
    const move = { lane: 'low', before: null, from: 'medium' }
    expect(onMove).toHaveBeenLastCalledWith(items[1], move)
    for (const index of [0, 1, 2]) await settle(index, 'resolve')
  })

  it('waits for the save when new items arrive before it', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Half sun')
    update({ items: [oak, fern9] })
    expect(layout()['Half sun']).toEqual(['Fern 9', 'Oak'])
    await settle(0, 'resolve')
    expect(layout()['Half sun']).toEqual(['Fern 9'])
  })

  it.each([
    ['rejects', () => Promise.reject(new Error('Closed'))],
    [
      'throws',
      () => {
        throw new Error('Closed')
      },
    ],
  ])('puts the card back when onMove %s', async (_, onMove) => {
    setup({ onMove, itemHref: () => '#' })
    await choose('Oak', 'Half sun')
    await waitFor(() =>
      expect(lastMessage()).toHaveTextContent(/^Oak could not be moved to Half sun\.$/),
    )
    expect(layout()).toEqual(start)
    expect(mover('Oak')).toHaveFocus()
  })

  it('settles several moves in any order', async () => {
    const { onMove, settle } = deferred()
    setup({ onMove })
    await choose('Oak', 'Half sun')
    await choose('Fern 9', 'Full sun')
    await choose('Oak', 'Full sun')
    expect(layout()['Full sun']).toEqual(['basil', 'Fern 9', 'Oak'])

    await settle(0, 'reject')
    expect(layout()['Full sun']).toEqual(['basil', 'Fern 9', 'Oak'])
    expect(lastMessage()).toHaveTextContent(/^Oak could not be moved to Half sun\.$/)
    await settle(2, 'resolve')
    await settle(1, 'reject')
    expect(layout()).toMatchObject({ 'Half sun': ['Fern 9'], 'Full sun': ['basil', 'Oak'] })
  })

  it('keeps the saved moves that a pending one builds on', async () => {
    const { onMove, settle } = deferred()
    const low = (plant: Plant): Plant => ({ ...plant, light: 'low' })
    const [a, b, c] = [low(fern10), low(basil), low(fern9)]
    const { update } = setup({ onMove, items: [a, b, c] })
    await choose('Fern 10', 'Move down')
    await choose('basil', 'Move down')
    const arranged = ['Fern 10', 'basil', 'Fern 9']
    expect(layout()['Shade lover']).toEqual(arranged)
    await settle(1, 'resolve')
    update({ items: [a, b, c] })
    expect(layout()['Shade lover']).toEqual(arranged)
    // All have settled: the items of the parent count.
    await settle(0, 'resolve')
    update({ items: [b, a, c] })
    expect(layout()['Shade lover']).toEqual(['basil', 'Fern 10', 'Fern 9'])
  })

  it('goes back to the lane of an earlier move that worked', async () => {
    const { onMove, settle } = deferred()
    setup({ onMove })
    await choose('Oak', 'Half sun')
    await choose('Oak', 'Full sun')
    await settle(0, 'resolve')
    await settle(1, 'reject')
    expect(layout()['Half sun']).toEqual(['Fern 9', 'Oak'])
    expect(lastMessage()).toHaveTextContent(/^Oak could not be moved to Full sun\.$/)
  })

  it.each([
    'resolve',
    'reject',
  ] as const)('keeps the last place of a card when an earlier move settles after it (%s)', async (how) => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Half sun')
    await choose('Oak', 'Full sun')
    await settle(1, 'resolve')
    update({ items: [...plants, { ...oak, light: 'high' }] })
    expect(layout()['Full sun']).toEqual(['basil', 'Oak'])
    await settle(0, how)
    expect(layout()['Full sun']).toEqual(['basil', 'Oak'])
    expect(lastMessage()).toHaveTextContent(
      how === 'resolve'
        ? /^Oak moved to Full sun, 2 of 2$/
        : /^Oak could not be moved to Half sun\.$/,
    )
  })

  it('keeps a card in front of one that has left the lane since then', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({
      onMove,
      items: [fern10, basil, fern9, { ...rose, light: 'medium' }],
    })
    await choose('Fern 10', 'Half sun')
    await choose('Fern 10', 'Move up')
    update({ items: [fern10, basil, fern9, { ...rose, light: 'medium' }] })
    await choose('basil', 'Half sun')
    await choose('basil', 'Move up')
    await choose('basil', 'Move up')
    expect(layout()['Half sun']).toEqual(['Fern 9', 'basil', 'Fern 10', 'Älpine rose'])
    await choose('Fern 10', 'Full sun')
    const moved = { 'Half sun': ['Fern 9', 'basil', 'Älpine rose'], 'Full sun': ['Fern 10'] }
    expect(layout()).toMatchObject(moved)
    await settle(5, 'resolve')
    expect(layout()).toMatchObject(moved)
    await settle(1, 'resolve')
    expect(layout()).toMatchObject(moved)
  })

  describe('with another lane field', () => {
    const options = [
      { value: 'low', label: 'Low shelf' },
      { value: 'high', label: 'High shelf' },
    ]
    const shelf: ResourceField<Plant> = { id: 'shelf', label: 'Shelf', value: () => 'low', options }
    const props = { fields: [...fields, shelf], items: [fern10, oak] }

    it('keeps the moves for the lanes of their own field', async () => {
      const { onMove, settle } = deferred()
      const { update } = setup({ ...props, onMove })
      await choose('Oak', 'Full sun')
      update({ laneField: 'shelf' })
      expect(layout()).toEqual({ 'Low shelf': ['Fern 10', 'Oak'], 'High shelf': [] })
      update({ laneField: 'light' })
      expect(layout()).toMatchObject({ 'Shade lover': ['Fern 10'], 'Full sun': ['Oak'] })
      update({ laneField: 'shelf' })
      await settle(0, 'reject')
      expect(lastMessage()).toHaveTextContent(/^Oak could not be moved to Full sun\.$/)
    })

    it.each(['resolve', 'reject'] as const)('drops them at the next move (%s)', async (how) => {
      const { onMove, settle } = deferred()
      const { update } = setup({ ...props, onMove })
      await choose('Oak', 'Full sun')
      update({ laneField: 'shelf' })
      await choose('Oak', 'High shelf')
      const shelves = { 'Low shelf': ['Fern 10'], 'High shelf': ['Oak'] }
      expect(layout()).toEqual(shelves)
      update({ laneField: 'light' })
      expect(layout()).toMatchObject({ 'Shade lover': ['Fern 10', 'Oak'], 'Full sun': [] })
      update({ laneField: 'shelf' })
      await settle(0, how)
      expect(layout()).toEqual(shelves)
      expect(lastMessage()).toHaveTextContent(
        how === 'resolve'
          ? /^Oak moved to High shelf, 1 of 1$/
          : /^Oak could not be moved to Full sun\.$/,
      )
    })
  })

  it('starts from the items that the user saw when onMove changes them at once', async () => {
    const { onMove, settle } = deferred()
    function Page() {
      const [items, setItems] = useState(garden)
      const move: BoardProps<Plant>['onMove'] = (item, { lane }) => {
        const light = lane as Plant['light']
        setItems((all) => all.map((one) => (one.id === item.id ? { ...one, light } : one)))
        return onMove()
      }
      return <Board label="plants" items={items} fields={fields} laneField="light" onMove={move} />
    }
    render(<Page />)
    await choose('Oak', 'Half sun')
    await choose('basil', 'Half sun')
    await settle(0, 'reject')
    expect(layout()).toMatchObject({
      'Shade lover': ['Fern 10', 'Oak'],
      'Half sun': ['Fern 9', 'basil'],
    })
    expect(lastMessage()).toHaveTextContent(/^Oak could not be moved to Half sun\.$/)
  })

  it('says that a move failed when the board has become empty', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Half sun')
    update({ items: [] })
    await settle(0, 'reject')
    expect(status()).toHaveTextContent(
      /^Empty Oak moved to Half sun, 2 of 2 Oak could not be moved to Half sun\.$/,
    )
  })

  it('keeps the arrangement when a move is published before a later one is saved', async () => {
    const { onMove, settle } = deferred()
    const medium = (plant: Plant): Plant => ({ ...plant, light: 'medium' })
    const c: Plant = { ...fern9, light: 'low' }
    const [a, b, d] = [medium(fern10), medium(basil), medium(rose)]
    const { update } = setup({ onMove, items: [a, b, c, d] })
    await choose('Fern 9', 'Half sun')
    await choose('Fern 9', 'Move up')
    await choose('Fern 9', 'Move up')
    await choose('basil', 'Full sun')
    const arranged = { 'Half sun': ['Fern 10', 'Fern 9', 'Älpine rose'], 'Full sun': ['basil'] }
    expect(layout()).toMatchObject(arranged)
    const published = [a, medium(fern9), { ...b, light: 'high' as const }, d]
    update({ items: published })
    expect(layout()).toMatchObject(arranged)
    for (const index of [0, 1, 2, 3]) {
      await settle(index, 'resolve')
      expect(layout()).toMatchObject(arranged)
    }
  })

  it('keeps a card in front of one whose move is saved', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Half sun')
    await choose('basil', 'Half sun')
    await choose('basil', 'Move up')
    await settle(0, 'resolve')
    update({ items: [...plants, { ...oak, light: 'medium' }] })
    expect(layout()['Half sun']).toEqual(['Fern 9', 'basil', 'Oak'])
  })

  it('uses the end of the lane when the move of the next card fails', async () => {
    const { onMove, settle } = deferred()
    setup({ onMove, items: [fern10, basil, oak] })
    await choose('Oak', 'Full sun')
    await choose('Oak', 'Move up')
    await choose('Fern 10', 'Full sun')
    await choose('Fern 10', 'Move up')
    await choose('Fern 10', 'Move up')
    expect(layout()['Full sun']).toEqual(['Fern 10', 'Oak', 'basil'])
    await settle(0, 'reject')
    await settle(1, 'reject')
    expect(layout()).toMatchObject({ 'Shade lover': ['Oak'], 'Full sun': ['basil', 'Fern 10'] })
  })

  it('shows what others change in the items while a save is under way', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Half sun')
    await choose('Oak', 'Move up')
    expect(layout()['Half sun']).toEqual(['Oak', 'Fern 9'])

    // The next card has gone, one is new, and one has another name and lane.
    const fern = { ...fern10, name: 'Fern 11', light: 'high' as const }
    const moss: Plant = { ...fern9, id: 6, name: 'Moss' }
    const items = [moss, oak, fern, basil]
    update({ items })
    const others = { 'Shade lover': ['Fern 11'], 'Full sun': ['basil'] }
    expect(layout()).toEqual({ ...others, 'Half sun': ['Oak', 'Moss'] })
    await choose('Fern 11', 'Half sun')
    // Not the lane that it has in the items by now.
    expect(onMove).toHaveBeenLastCalledWith(fern, { lane: 'medium', before: null, from: 'low' })
    await choose('Fern 11', 'Move up')
    expect(onMove).toHaveBeenLastCalledWith(fern, { lane: 'medium', before: moss, from: 'medium' })
    // The new one has gone again.
    update({ items: [oak, fern, basil] })
    expect(layout()['Half sun']).toEqual(['Oak', 'Fern 11'])

    for (const index of [0, 1, 2, 3]) await settle(index, 'resolve')
    expect(layout()).toEqual({
      'Shade lover': ['Oak'],
      'Half sun': [],
      'Full sun': ['Fern 11', 'basil'],
    })
  })

  it('announces the same text again and keeps the last five messages', async () => {
    setup({ onMove: () => Promise.reject(new Error('Closed')) })
    const moveAndFail = async () => {
      await choose('Oak', 'Half sun')
      await waitFor(() => expect(lastMessage()).toHaveTextContent('could not be moved'))
      return [...status().children]
    }
    const first = await moveAndFail()
    expect(first).toHaveLength(2)
    const second = await moveAndFail()
    // The failure is still there after the next move, and only what is new is read.
    expect(status()).toHaveAttribute('aria-atomic', 'false')
    expect(second).toHaveLength(4)
    expect(second.slice(0, 2)).toEqual(first)
    const third = await moveAndFail()
    expect(third).toHaveLength(5)
    expect(third.slice(0, 3)).toEqual(second.slice(1))
  })

  it('says which moves have failed at the same time', async () => {
    const { onMove, settle } = deferred()
    const save = onMove()
    setup({ onMove: () => save })
    await choose('Oak', 'Half sun')
    await choose('Oak', 'Full sun')
    await settle(0, 'reject')
    expect(status()).toHaveTextContent(
      /^Oak moved to Half sun, 2 of 2 Oak moved to Full sun, 2 of 2 Oak could not be moved to Half sun\. Oak could not be moved to Full sun\.$/,
    )
  })

  it('handles an item that goes before its move fails, and an unmount', async () => {
    const { onMove, settle } = deferred()
    const { update, unmount } = setup({ onMove })
    await choose('Oak', 'Half sun')
    await choose('basil', 'Half sun')
    update({ items: plants })
    await settle(0, 'reject')
    expect(lastMessage()).toHaveTextContent(/^Oak could not be moved to Half sun\.$/)
    unmount()
    await settle(1, 'reject')
  })
})

describe('Board focus', () => {
  const inHalfSun = { items: [fern10, basil, fern9, rose, { ...oak, light: 'medium' as const }] }

  it.each(['link', 'button'])('follows a card that others move, on its %s', (role) => {
    const { update } = setup({ onMove: () => {}, itemHref: () => '#' })
    within(card('Oak')).getByRole(role).focus()
    update(inHalfSun)
    expect(within(lane('Half sun')).getByText('Oak')).toBeInTheDocument()
    expect(within(card('Oak')).getByRole(role)).toHaveFocus()
  })

  it('follows a card with an open menu', async () => {
    const { update } = setup({ onMove: () => {} })
    mover('Oak').focus()
    fireEvent.click(mover('Oak'))
    await waitFor(() => expect(screen.getByRole('menu')).toContainElement(focusedElement()))
    update(inHalfSun)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(mover('Oak')).toHaveFocus()
  })

  it('stays away when the focus is somewhere else', () => {
    const { update } = setup({ onMove: () => {} })
    mover('Oak').focus()
    mover('basil').focus()
    update(inHalfSun)
    expect(mover('basil')).toHaveFocus()
    mover('basil').blur()
    update({ items: [{ ...basil, light: 'low' }] })
    expect(document.body).toHaveFocus()
  })

  it('goes to the board when its card becomes fixed, and stays there', async () => {
    const { update } = setup({ onMove: () => {} })
    mover('Oak').focus()
    fireEvent.click(mover('Oak'))
    await waitFor(() => expect(screen.getByRole('menu')).toContainElement(focusedElement()))
    update({ canMove: () => false })
    expect(screen.queryByRole('menu')).toBeNull()
    await waitFor(() => expect(root()).toHaveFocus())
    root().blur()
    update({ canMove: () => true })
    expect(mover('Oak')).toBeInTheDocument()
    expect(document.body).toHaveFocus()
  })

  it('goes to the link of a card that becomes fixed', () => {
    const { update } = setup({ onMove: () => {}, itemHref: () => '#' })
    mover('Oak').focus()
    update({ canMove: () => false })
    expect(within(card('Oak')).getByRole('link')).toHaveFocus()
  })

  it('goes to the board when the card is gone', async () => {
    const { update } = setup({ onMove: () => {} })
    mover('Oak').focus()
    update({ items: plants })
    await waitFor(() => expect(root()).toHaveFocus())
  })
})

describe('Board drag and drop', () => {
  it('moves a card in front of the one whose upper half is under the pointer', async () => {
    measureCards()
    const { onMove } = deferred()
    setup({ onMove, itemHref: () => '#' })
    const transfer = dataTransfer()
    expect(within(card('basil')).getByRole('link')).toHaveAttribute('draggable', 'false')
    // On something in the card
    drag('dragStart', within(card('basil')).getByRole('link'), transfer)
    expect(transfer.setDragImage).toHaveBeenCalledWith(card('basil'), 0, expect.any(Number))
    expect(landing()).toBeNull()

    const target = lane('Shade lover')
    expect(drag('dragOver', target, transfer, 160)).toBe(false)
    expect(landing()?.closest('li')).toBeNull()
    expect(landing()?.parentElement).toContainElement(target)
    drag('dragOver', target, transfer, 120)
    expect(landing()?.closest('li')).toBe(card('Oak'))
    expect(drag('drop', target, transfer, 120)).toBe(false)
    expect(onMove).toHaveBeenCalledExactlyOnceWith(basil, {
      lane: 'low',
      before: oak,
      from: 'high',
    })
    expect(layout()['Shade lover']).toEqual(['Fern 10', 'basil', 'Oak'])
    expect(landing()).toBeNull()
    expect(mover('basil')).toHaveFocus()
    vi.restoreAllMocks()
  })

  it('does nothing for a drop at the same place', () => {
    measureCards()
    const onMove = vi.fn()
    setup({ onMove })
    for (const [name, clientY] of [
      ['Fern 10', 10],
      ['Fern 10', 120],
      ['Oak', 190],
      ['Oak', 60],
    ] as const) {
      const transfer = dataTransfer()
      drag('dragStart', card(name), transfer)
      drag('dragOver', lane('Shade lover'), transfer, clientY)
      expect(drag('drop', lane('Shade lover'), transfer, clientY)).toBe(false)
      expect(landing()).toBeNull()
    }
    expect(onMove).not.toHaveBeenCalled()
    expect(document.body).toHaveFocus()
    vi.restoreAllMocks()
  })

  it('takes cards only in lanes that are options', () => {
    const onMove = vi.fn()
    setup({ onMove })
    const transfer = dataTransfer()
    drag('dragStart', card('basil'), transfer)
    expect(drag('dragOver', lane('moon'), transfer)).toBe(true)
    drag('drop', lane('moon'), transfer)
    expect(onMove).not.toHaveBeenCalled()
  })

  it('ignores files, and the cards of another board', () => {
    const [onMove, onOther] = [vi.fn(), vi.fn()]
    render(
      <>
        <Board label="a" items={[fern10]} fields={fields} laneField="light" onMove={onMove} />
        <Board label="b" items={[fern10]} fields={fields} laneField="light" onMove={onOther} />
      </>,
    )
    const [first, second] = screen.getAllByRole('group') as [HTMLElement, HTMLElement]
    const from = first.querySelector('li') as HTMLElement
    const to = within(second).getByRole('list', { name: 'Half sun' })
    const transfer = dataTransfer()
    drag('dragStart', from, transfer)
    expect(drag('dragOver', to, transfer)).toBe(true)
    drag('drop', to, transfer)

    // Still without the `dragend` of the card, which can get lost.
    const own = within(first).getByRole('list', { name: 'Half sun' })
    expect(drag('dragOver', own, dataTransfer(['Files']))).toBe(true)
    drag('drop', own, dataTransfer(['Files']))
    expect(onMove).not.toHaveBeenCalled()
    expect(onOther).not.toHaveBeenCalled()
  })

  it.each(['dragEnd', 'dragLeave'] as const)('forgets the place on %s', (type) => {
    setup({ onMove: () => {} })
    const transfer = dataTransfer()
    drag('dragStart', card('Oak'), transfer)
    drag('dragOver', lane('Half sun'), transfer)
    expect(landing()).not.toBeNull()
    expect(card('Oak')).toHaveClass('opacity-50')
    drag(type, type === 'dragEnd' ? card('Oak') : lane('Half sun'), transfer)
    expect(landing()).toBeNull()
    expect(card('Oak')).not.toHaveClass('opacity-50')
  })

  it('shows the place in the next lane as soon as the card enters it', () => {
    setup({ onMove: () => {} })
    const transfer = dataTransfer()
    drag('dragStart', card('Oak'), transfer)
    drag('dragOver', lane('Half sun'), transfer)
    expect(drag('dragEnter', lane('Full sun'), transfer)).toBe(false)
    drag('dragLeave', lane('Half sun'), transfer)
    expect(landing()?.parentElement).toContainElement(lane('Full sun'))
  })

  it('handles a card that goes during the drag', () => {
    const onMove = vi.fn()
    const { update } = setup({ onMove })
    const transfer = dataTransfer()
    drag('dragStart', card('Oak'), transfer)
    drag('dragOver', lane('Half sun'), transfer)
    update({ items: plants })
    drag('dragOver', lane('Half sun'), transfer)
    expect(landing()).toBeNull()
    drag('drop', lane('Half sun'), transfer)
    expect(onMove).not.toHaveBeenCalled()
  })
})

describe('Board with a fixed order', () => {
  const shade: ResourceField<Plant> = {
    id: 'light',
    label: 'Light',
    options: [{ value: 'low', label: 'Shade lover' }],
  }

  it('offers only the other lanes', async () => {
    const onMove = vi.fn()
    setup({ onMove, fixedOrder: true })
    fireEvent.click(mover('Fern 10'))
    const menu = await screen.findByRole('menu')
    const texts = within(menu)
      .getAllByRole('menuitem')
      .map(({ textContent }) => textContent)
    expect(texts).toEqual(['Half sun', 'Full sun'])
    expect(within(menu).getByRole('group', { name: 'Move to' })).toBeInTheDocument()
  })

  it('says only the lane of a moved card, and of one that goes back', async () => {
    const { onMove, settle } = deferred()
    setup({ onMove, fixedOrder: true })
    await choose('Fern 10', 'Half sun')
    expect(onMove).toHaveBeenCalledExactlyOnceWith(fern10, {
      lane: 'medium',
      before: null,
      from: 'low',
    })
    expect(status()).toHaveTextContent(/^Fern 10 moved to Half sun$/)
    expect(mover('Fern 10')).toHaveFocus()
    await settle(0, 'reject')
    expect(lastMessage()).toHaveTextContent(/^Fern 10 could not be moved to Half sun\.$/)
    expect(layout()).toEqual(start)
  })

  it('puts moved cards last until there are new items', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove, fixedOrder: true })
    await choose('Oak', 'Half sun')
    await choose('Fern 10', 'Half sun')
    await choose('Oak', 'Full sun')
    await choose('Oak', 'Half sun')
    expect(layout()['Half sun']).toEqual(['Fern 9', 'Fern 10', 'Oak'])
    const froms = onMove.mock.calls.map((call: unknown[]) => call[1])
    expect(froms).toMatchObject([
      { from: 'low' },
      { from: 'low' },
      { from: 'medium' },
      { from: 'high' },
    ])
    for (const index of [0, 1, 2, 3]) await settle(index, 'resolve')
    const medium = (plant: Plant): Plant => ({ ...plant, light: 'medium' })
    update({ items: [medium(oak), fern9, medium(fern10)] })
    expect(layout()['Half sun']).toEqual(['Oak', 'Fern 9', 'Fern 10'])
  })

  it('marks the whole lane under a dragged card', () => {
    measureCards()
    const onMove = vi.fn()
    setup({ onMove, fixedOrder: true })
    const transfer = dataTransfer()
    drag('dragStart', card('basil'), transfer)
    // On the upper half of a card, which is a place without a fixed order.
    expect(drag('dragOver', lane('Shade lover'), transfer, 10)).toBe(false)
    expect(document.querySelectorAll('[data-slot=board-landing]')).toHaveLength(1)
    expect(landing()?.parentElement).toBe(lane('Shade lover').closest('[data-slot=board-lane]'))
    expect(drag('drop', lane('Shade lover'), transfer, 10)).toBe(false)
    expect(landing()).toBeNull()
    expect(onMove).toHaveBeenCalledExactlyOnceWith(basil, {
      lane: 'low',
      before: null,
      from: 'high',
    })
    expect(layout()['Shade lover']).toEqual(['Fern 10', 'Oak', 'basil'])
    expect(mover('basil')).toHaveFocus()
    vi.restoreAllMocks()
  })

  it('does not take a card in its own lane', () => {
    const onMove = vi.fn()
    setup({ onMove, fixedOrder: true })
    const transfer = dataTransfer()
    drag('dragStart', card('Fern 10'), transfer)
    drag('dragOver', lane('Half sun'), transfer)
    expect(landing()).not.toBeNull()
    expect(drag('dragOver', lane('Shade lover'), transfer)).toBe(true)
    expect(landing()).toBeNull()
    expect(drag('drop', lane('Shade lover'), transfer)).toBe(true)
    expect(onMove).not.toHaveBeenCalled()
  })

  it('marks no lane that the card has reached by itself', () => {
    const { update } = setup({ onMove: vi.fn(), fixedOrder: true })
    const transfer = dataTransfer()
    drag('dragStart', card('Oak'), transfer)
    drag('dragOver', lane('Half sun'), transfer)
    expect(landing()).not.toBeNull()
    update({ items: [...plants, { ...oak, light: 'medium' }] })
    expect(landing()).toBeNull()
    expect(card('Oak')).not.toHaveClass('opacity-50')
  })

  it('marks the lane instead of a place when the order becomes fixed during the drag', () => {
    measureCards()
    const { update } = setup({ onMove: vi.fn() })
    const transfer = dataTransfer()
    drag('dragStart', card('basil'), transfer)
    drag('dragOver', lane('Shade lover'), transfer, 10)
    expect(landing()?.closest('li')).toBe(card('Fern 10'))
    update({ fixedOrder: true })
    expect(document.querySelectorAll('[data-slot=board-landing]')).toHaveLength(1)
    expect(landing()?.parentElement).toBe(lane('Shade lover').closest('[data-slot=board-lane]'))
    vi.restoreAllMocks()
  })

  it('fixes the cards that have no other lane to go to', async () => {
    const { onMove, settle } = deferred()
    const items = [fern10, rose]
    const { update } = setup({ onMove, items, fields: [fields[0] as typeof shade, shade] })
    expect(mover('Fern 10')).toBeInTheDocument()
    update({ fixedOrder: true })
    expect(screen.queryByRole('button', { name: 'Move Fern 10' })).toBeNull()
    expect(card('Fern 10')).toHaveAttribute('draggable', 'false')

    // This one can move once, and then it is fixed too.
    const transfer = dataTransfer()
    drag('dragStart', card('Älpine rose'), transfer)
    drag('drop', lane('Shade lover'), transfer)
    expect(onMove).toHaveBeenCalledExactlyOnceWith(rose, {
      lane: 'low',
      before: null,
      from: 'moon',
    })
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('group')).toHaveAttribute('tabindex', '0')
    expect(root()).toHaveFocus()
    root().blur()
    await settle(0, 'reject')
    expect(mover('Älpine rose')).toBeInTheDocument()
    expect(document.body).toHaveFocus()
  })
})

describe('Board with fixed cards', () => {
  const canMove = ({ name }: Plant) => name !== 'Oak'

  it('has no menu on them, and does not let them be dragged', () => {
    setup({ onMove: () => {}, canMove })
    expect(screen.getAllByRole('button')).toHaveLength(4)
    expect(screen.queryByRole('button', { name: 'Move Oak' })).toBeNull()
    expect(card('Oak')).toHaveAttribute('draggable', 'false')
    expect(card('Oak')).not.toHaveClass('cursor-grab')
    expect(card('basil')).toHaveAttribute('draggable', 'true')
    expect(card('basil')).toHaveClass('cursor-grab')
    const transfer = dataTransfer()
    drag('dragStart', card('Oak'), transfer)
    expect(transfer.setData).not.toHaveBeenCalled()
  })

  it('lets the others move past them', async () => {
    const onMove = vi.fn()
    setup({ onMove, canMove, items: [oak, fern10] })
    await choose('Fern 10', 'Move up')
    expect(onMove).toHaveBeenCalledWith(fern10, { lane: 'low', before: oak, from: 'low' })
    expect(layout()['Shade lover']).toEqual(['Fern 10', 'Oak'])
  })

  it('refuses a card that becomes fixed during the drag', () => {
    const onMove = vi.fn()
    const { update } = setup({ onMove })
    const transfer = dataTransfer()
    drag('dragStart', card('Oak'), transfer)
    expect(drag('dragOver', lane('Half sun'), transfer)).toBe(false)
    // By what the card is now, not by what it was at the start.
    update({
      items: [...plants, { ...oak, edible: true }],
      canMove: ({ edible }) => !edible,
    })
    expect(landing()).toBeNull()
    expect(card('Oak')).not.toHaveClass('opacity-50')
    expect(drag('dragOver', lane('Half sun'), transfer)).toBe(true)
    expect(landing()).toBeNull()
    expect(drag('drop', lane('Half sun'), transfer)).toBe(true)
    expect(onMove).not.toHaveBeenCalled()
  })
})

/** What stands beside the names of the lanes. */
const counts = () =>
  Object.fromEntries(
    [...document.querySelectorAll('[data-slot=board-lane] > :first-child')].map(({ children }) => [
      children[0]?.textContent,
      children[1]?.textContent,
    ]),
  )
/** A `laneTotal` from the totals by lane. */
const totals = (all: Record<string, number | 'more'>) => (value: string) => all[value]

describe('Board with a part of the items', () => {
  const none = { ...basil, light: '' as 'low' }

  it('counts what it shows, and what there is', () => {
    const laneTotal = vi.fn(totals({ low: 134, medium: 'more', high: 1, moon: 7, '': 3 }))
    const { update } = setup({ items: [...garden, { ...none, id: 6 }], laneTotal })
    expect(counts()).toEqual({
      'Shade lover': '2 of 134',
      'Half sun': '1+',
      'Full sun': '1',
      moon: '1 of 7',
      None: '1 of 3',
    })
    update({ laneTotal: undefined })
    expect(Object.values(counts())).toEqual(['2', '1', '1', '1', '1'])
  })

  it('counts only the cards for a total that is too small', async () => {
    const { onMove } = deferred()
    setup({ onMove, laneTotal: totals({ low: 1, medium: 0, high: -1 }) })
    expect(Object.values(counts())).toEqual(['2', '1', '1', '1'])
    await choose('Oak', 'Half sun')
    expect(Object.values(counts())).toEqual(['1', '2', '1', '1'])
    expect(status()).toHaveTextContent(/^Oak moved to Half sun, 2 of 2$/)
  })

  it('counts the moves that are not saved', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove, laneTotal: totals({ low: 134, medium: 20, moon: 5 }) })
    await choose('Oak', 'Half sun')
    expect(counts()).toMatchObject({ 'Shade lover': '1 of 133', 'Half sun': '2 of 21' })
    expect(lastMessage()).toHaveTextContent(/^Oak moved to Half sun, 2 of 21$/)
    await choose('Oak', 'Move up')
    expect(lastMessage()).toHaveTextContent(/^Oak moved to Half sun, 1 of 21$/)
    await choose('Fern 10', 'Half sun')
    expect(lastMessage()).toHaveTextContent(/^Fern 10 moved to Half sun, 3 of 22$/)
    expect(counts()).toMatchObject({ 'Shade lover': '0 of 132', 'Half sun': '3 of 22' })
    await choose('Älpine rose', 'Full sun')
    expect(counts()).toEqual({
      'Shade lover': '0 of 132',
      'Half sun': '3 of 22',
      'Full sun': '2',
      moon: '0 of 4',
    })

    await settle(2, 'reject')
    await settle(3, 'reject')
    expect(counts()).toEqual({
      'Shade lover': '1 of 133',
      'Half sun': '2 of 21',
      'Full sun': '1',
      moon: '1 of 5',
    })
    await settle(0, 'resolve')
    await settle(1, 'resolve')
    const items = [...plants, { ...oak, light: 'medium' as const }]
    update({ items, laneTotal: totals({ low: 133, medium: 21 }) })
    expect(counts()).toMatchObject({ 'Shade lover': '1 of 133', 'Half sun': '2 of 21' })
  })

  it('takes the total for the items that it came with, also during a save', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove, laneTotal: totals({ low: 134, medium: 20 }) })
    await choose('Oak', 'Half sun')
    // The page has the move already, and more cards of both lanes.
    const moss: Plant = { ...fern9, id: 6, name: 'Moss' }
    const mint: Plant = { ...fern10, id: 7, name: 'Mint' }
    const items = [...plants, { ...oak, light: 'medium' as const }, moss, mint]
    const saved = { 'Shade lover': '2 of 133', 'Half sun': '3 of 21' }
    update({ items, laneTotal: totals({ low: 133, medium: 21 }) })
    expect(counts()).toMatchObject(saved)
    await settle(0, 'resolve')
    expect(counts()).toMatchObject(saved)
  })

  it.each([
    [5, '0 of 4'],
    ['more', '0+'],
    [1, undefined],
    [undefined, undefined],
  ] as const)('keeps a lane that is not an option only if it has more (total: %s)', async (moon, count) => {
    const { onMove } = deferred()
    const laneFooter = (value: string) => value === 'moon' && 'More of the moon'
    setup({ onMove, laneTotal: moon && totals({ moon }), laneFooter })
    await choose('Älpine rose', 'Half sun')
    expect(counts().moon).toBe(count)
    expect(screen.queryByText('More of the moon') !== null).toBe(count !== undefined)
  })

  it('keeps what others move waiting during a save, with counts that fit the cards', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove, laneTotal: totals({ low: 134, medium: 20, high: 10 }) })
    await choose('Oak', 'Half sun')
    const items = [fern10, { ...basil, light: 'low' as const }, fern9, oak]
    update({ items, laneTotal: totals({ low: 135, medium: 20, high: 9 }) })
    expect(layout()).toMatchObject({ 'Shade lover': ['Fern 10'], 'Full sun': ['basil'] })
    // The cards that it shows, and the 132, 19 and 9 that are not loaded.
    expect(counts()).toEqual({
      'Shade lover': '1 of 133',
      'Half sun': '2 of 21',
      'Full sun': '1 of 10',
    })
    await settle(0, 'resolve')
    expect(layout()['Shade lover']).toEqual(['Fern 10', 'basil', 'Oak'])
    expect(Object.values(counts())).toEqual(['3 of 135', '1 of 20', '0 of 9'])
  })

  it.each([
    ['more', false, '2+', /^Oak moved to Half sun, 2 of more than 2$/],
    ['more', true, '2+', /^Oak moved to Half sun$/],
    [20, true, '2 of 21', /^Oak moved to Half sun$/],
  ] as const)('announces a move to a lane with the total %s (fixedOrder: %s)', async (medium, fixedOrder, count, text) => {
    setup({ onMove: () => {}, laneTotal: totals({ medium }), fixedOrder })
    await choose('Oak', 'Half sun')
    expect(status()).toHaveTextContent(text)
    expect(counts()['Half sun']).toBe(count)
  })
})

/** The fields when some lanes are no longer offered. */
const without = (...gone: string[]) =>
  fields.map(({ options, ...field }) =>
    options ? { ...field, options: options.filter(({ value }) => !gone.includes(value)) } : field,
  )

describe('Board whose lanes go away during a save', () => {
  const others = [fern10, basil, rose]
  const hidden = { 'Shade lover': ['Fern 10'], 'Full sun': ['basil'], moon: ['Älpine rose'] }
  const back = { ...hidden, 'Shade lover': ['Fern 10', 'Oak'] }

  it.each([
    ['a card', garden],
    ['no card', [...others, oak]],
  ])('hides a card that was moved to a lane with %s', async (_, items) => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove, items })
    await choose('Oak', 'Half sun')
    update({ items: [...others, oak], fields: without('medium') })
    expect(layout()).toEqual(hidden)
    await waitFor(() => expect(root()).toHaveFocus())
    await settle(0, 'resolve')
    expect(layout()).toEqual(back)
    update({ items: [...others, { ...oak, light: 'high' }], fields: without('medium') })
    expect(layout()).toEqual({ ...hidden, 'Full sun': ['basil', 'Oak'] })
  })

  it.each([
    false,
    true,
  ])('shows the card again when the save fails (fixedOrder: %s)', async (fixedOrder) => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove, fixedOrder })
    await choose('Oak', 'Half sun')
    update({ items: [...others, oak], fields: without('medium') })
    expect(layout()).toEqual(hidden)
    await settle(0, 'reject')
    expect(layout()).toEqual(back)
    expect(lastMessage()).toHaveTextContent(/^Oak could not be moved to Half sun\.$/)
  })

  it('puts the card in the lane of its item when the save fails and its old lane has gone', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Half sun')
    const items = [basil, rose, { ...oak, light: 'high' as const }]
    update({ items, fields: without('low', 'medium') })
    expect(layout()).toEqual({ 'Full sun': ['basil'], moon: ['Älpine rose'] })
    await settle(0, 'reject')
    expect(layout()).toEqual({ 'Full sun': ['basil', 'Oak'], moon: ['Älpine rose'] })
  })

  it('counts a hidden card in no lane', async () => {
    const { onMove, settle } = deferred()
    const laneTotal = totals({ low: 134, medium: 20 })
    const { update } = setup({ onMove, laneTotal })
    await choose('Oak', 'Half sun')
    update({ items: [...others, oak], fields: without('medium') })
    expect(counts()).toEqual({ 'Shade lover': '1 of 133', 'Full sun': '1', moon: '1' })
    await settle(0, 'reject')
    expect(counts()).toEqual({ 'Shade lover': '2 of 134', 'Full sun': '1', moon: '1' })
  })

  it('shows the card where a later move puts it', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Half sun')
    await choose('Oak', 'Full sun')
    await choose('Oak', 'Move up')
    update({ items: [...others, oak], fields: without('medium') })
    const moved = { ...hidden, 'Full sun': ['Oak', 'basil'] }
    expect(layout()).toEqual(moved)
    await settle(0, 'reject')
    expect(layout()).toEqual(moved)
    for (const index of [1, 2]) await settle(index, 'reject')
    expect(layout()).toEqual(back)
  })

  it('goes back to an earlier move when the one to the lane that has gone fails', async () => {
    const { onMove, settle } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Full sun')
    await choose('Oak', 'Half sun')
    update({ items: [...others, oak], fields: without('medium') })
    expect(layout()).toEqual(hidden)
    await settle(1, 'reject')
    expect(layout()).toEqual({ ...hidden, 'Full sun': ['basil', 'Oak'] })
  })

  it('shows a card that nobody moved in the lane of its item', async () => {
    const { onMove } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Full sun')
    const fern = { ...fern9, light: 'low' as const }
    update({ items: [...others, fern, oak], fields: without('medium') })
    expect(layout()).toEqual({
      'Shade lover': ['Fern 10', 'Fern 9'],
      'Full sun': ['basil', 'Oak'],
      moon: ['Älpine rose'],
    })
  })

  it('keeps a card in front of one that has gone together with its old lane', async () => {
    const { onMove } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Half sun')
    await choose('Oak', 'Move up')
    await choose('basil', 'Half sun')
    await choose('basil', 'Move up')
    await choose('basil', 'Move up')
    expect(layout()['Half sun']).toEqual(['basil', 'Oak', 'Fern 9'])
    update({ items: [basil, fern9], fields: without('low') })
    expect(layout()).toEqual({ 'Half sun': ['basil', 'Fern 9'], 'Full sun': [] })
  })

  describe('with the lane without a value', () => {
    const none = (plant: Plant): Plant => ({ ...plant, light: '' as 'low' })
    const offered = without().map((field) =>
      field.options
        ? { ...field, options: [...field.options, { value: '', label: 'Any' }] }
        : field,
    )

    it.each([
      [undefined, {}, undefined],
      [3, { None: [] }, '0 of 3'],
    ])('shows a card whose value was filled in where it is now (total: %s)', async (total, rest, count) => {
      const { onMove } = deferred()
      const laneTotal = (value: string) => (value === '' ? total : undefined)
      const { update } = setup({ onMove, items: [none(fern10), basil, oak], laneTotal })
      await choose('Oak', 'Half sun')
      update({ items: [fern10, basil, oak] })
      expect(layout()).toEqual({
        'Shade lover': ['Fern 10'],
        'Half sun': ['Oak'],
        'Full sun': ['basil'],
        ...rest,
      })
      expect(counts().None).toBe(count)
    })

    it('hides a card that was moved to it when it is no longer offered', async () => {
      const { onMove, settle } = deferred()
      const { update } = setup({ onMove, items: [basil, oak], fields: offered })
      await choose('Oak', 'Any')
      update({ items: [basil, oak], fields })
      expect(layout()).toEqual({ 'Shade lover': [], 'Half sun': [], 'Full sun': ['basil'] })
      await settle(0, 'reject')
      expect(layout()).toEqual({ 'Shade lover': ['Oak'], 'Half sun': [], 'Full sun': ['basil'] })
      expect(lastMessage()).toHaveTextContent(/^Oak could not be moved to Any\.$/)
    })

    it('keeps it while items have no value', async () => {
      const { onMove } = deferred()
      const { update } = setup({ onMove, items: [none(basil), oak], fields: offered })
      await choose('Oak', 'Any')
      update({ items: [none(basil), oak], fields })
      expect(layout()).toEqual({
        'Shade lover': [],
        'Half sun': [],
        'Full sun': [],
        None: ['basil', 'Oak'],
      })
    })
  })

  describe('with a card that has several values', () => {
    const several = (...gone: string[]) =>
      without(...gone).map((field) =>
        field.id === 'light'
          ? { ...field, value: ({ id, light }: Plant) => (id === 1 ? ['low', 'medium'] : light) }
          : field,
      )
    const items = [fern10, basil, oak]

    it('hides a card that was moved to the lane of its second value', async () => {
      const { onMove, settle } = deferred()
      const { update } = setup({ onMove, items, fields: several() })
      await choose('Fern 10', 'Half sun')
      update({ items: [...items], fields: several('medium') })
      expect(layout()).toEqual({ 'Shade lover': ['Oak'], 'Full sun': ['basil'] })
      await settle(0, 'reject')
      expect(layout()).toEqual({ 'Shade lover': ['Fern 10', 'Oak'], 'Full sun': ['basil'] })
    })

    it('puts no card in the lane of a second value that shows for its total', async () => {
      const { onMove } = deferred()
      const laneTotal = totals({ medium: 5 })
      const { update } = setup({ onMove, items: [...items, fern9], fields: several(), laneTotal })
      await choose('Oak', 'Half sun')
      const fern = { ...fern9, light: 'high' as const }
      update({ items: [...items, fern], fields: several('medium') })
      expect(layout()).toEqual({
        'Shade lover': ['Fern 10'],
        'Full sun': ['basil', 'Fern 9'],
        medium: [],
      })
      expect(counts().medium).toBe('0 of 5')
    })
  })

  it('keeps a lane that is no longer offered while items have it', async () => {
    const { onMove } = deferred()
    const { update } = setup({ onMove })
    await choose('Oak', 'Half sun')
    update({ items: garden, fields: without('medium') })
    expect(layout()).toEqual({ ...hidden, medium: ['Fern 9', 'Oak'] })
  })
})

describe('Board with something below its lanes', () => {
  const footers = () => [...document.querySelectorAll<HTMLElement>('[data-slot=board-lane-footer]')]
  const more = (value: string) => value !== 'high' && <button type="button">More {value}</button>

  it('shows it after the cards, in the lanes that have some', () => {
    const { update } = setup({ items: [...garden, { ...basil, id: 6, light: '' as 'low' }] })
    expect(footers()).toEqual([])
    update({ laneFooter: more })
    expect(footers().map(({ textContent }) => textContent)).toEqual([
      'More low',
      'More medium',
      'More moon',
      'More ',
    ])
    const [footer] = footers()
    expect(footer?.parentElement).toBe(lane('Shade lover').closest('[data-slot=board-lane]'))
    expect(footer?.previousElementSibling).toBe(lane('Shade lover').parentElement)
  })

  it('takes a drop on it at the end of the lane', () => {
    measureCards()
    const { onMove } = deferred()
    setup({ onMove, laneFooter: more })
    const transfer = dataTransfer()
    const button = screen.getByRole('button', { name: 'More low' })
    drag('dragStart', card('basil'), transfer)
    expect(drag('dragOver', button, transfer, 300)).toBe(false)
    // Directly below the cards, and not below the button.
    expect(landing()?.previousElementSibling).toBe(lane('Shade lover'))
    drag('drop', button, transfer, 300)
    expect(onMove).toHaveBeenCalledExactlyOnceWith(basil, {
      lane: 'low',
      before: null,
      from: 'high',
    })
    vi.restoreAllMocks()
  })

  it('keeps the focus in it while the lanes stay', () => {
    const { update } = setup({ laneFooter: more })
    const button = screen.getByRole('button', { name: 'More low' })
    button.focus()
    update({ items: [], loading: true })
    expect(root().querySelector('[data-slot=skeleton]')).not.toBeNull()
    expect(button).toHaveFocus()
    update({ items: garden, error: 'The garden is closed' })
    expect(button).toHaveFocus()
    update({ items: [], error: 'The garden is closed', keepLanes: true })
    expect(button).toHaveFocus()
  })

  it('gives the focus to the board when its button goes', async () => {
    const { update } = setup({ laneFooter: more })
    screen.getByRole('button', { name: 'More low' }).focus()
    update({ laneFooter: undefined })
    await waitFor(() => expect(root()).toHaveFocus())
  })
})

describe('Board without items', () => {
  const error = 'The garden is closed'
  const five = totals({ low: 5 })
  const loading = [undefined, undefined, undefined]

  // The counts of the lanes, or nothing if there are no lanes.
  it.each<[Partial<BoardProps<Plant>>, unknown[], { empty?: true; status?: string }]>([
    [{}, [], { empty: true, status: 'Empty' }],
    [{ laneTotal: totals({ low: 0 }) }, [], { empty: true, status: 'Empty' }],
    [{ keepLanes: true }, ['0', '0', '0'], { status: 'Empty' }],
    [{ laneTotal: five }, ['0 of 5', '0', '0'], {}],
    [{ laneTotal: totals({ low: 'more' }) }, ['0+', '0', '0'], {}],
    [{ laneTotal: five, keepLanes: true }, ['0 of 5', '0', '0'], {}],
    [{ error }, [], {}],
    [{ error, keepLanes: true }, ['', '', ''], {}],
    [{ error, laneTotal: five }, ['0 of 5', '', ''], {}],
    [{ error, laneTotal: totals({ low: 0, medium: 5 }), keepLanes: true }, ['0', '0 of 5', ''], {}],
    [{ error, laneTotal: five, keepLanes: true }, ['0 of 5', '', ''], {}],
    [{ loading: true }, loading, { status: 'Loading' }],
    [{ loading: true, keepLanes: true }, loading, { status: 'Loading' }],
    [{ loading: true, error, laneTotal: five }, loading, { status: 'Loading' }],
  ])('shows for %o the counts %o', (props, texts, { empty, status: text = '' }) => {
    setup({ items: [], ...props })
    const placeholders = texts === loading
    expect(Object.values(counts())).toEqual(placeholders ? ['', '', ''] : texts)
    expect(screen.queryAllByRole('list')).toHaveLength(placeholders ? 0 : texts.length)
    expect(root().querySelector('[data-slot=skeleton]') !== null).toBe(placeholders)
    expect(screen.queryByText('Nothing here yet') !== null).toBe(empty === true)
    expect(screen.queryByRole('alert') !== null).toBe('error' in props)
    expect(status().textContent?.trim()).toBe(text)
  })

  it('has a lane for items without a value if its total says so', () => {
    const laneFooter = (value: string) => value === '' && 'More without light'
    const { update } = setup({ items: [], laneFooter, laneTotal: totals({ '': 3 }) })
    const lanes = { 'Shade lover': '0', 'Half sun': '0', 'Full sun': '0' }
    expect(counts()).toEqual({ ...lanes, None: '0 of 3' })
    expect(screen.getByText('More without light')).toBeInTheDocument()
    expect(screen.queryByText('Nothing here yet')).toBeNull()
    for (const laneTotal of [totals({ '': 0 }), undefined]) {
      update({ laneTotal, keepLanes: true })
      expect(counts()).toEqual(lanes)
    }
    update({ laneTotal: undefined })
    expect(counts()).toEqual({})
  })

  it('has a tab stop to scroll the lanes that it keeps', () => {
    const props = { onMove: () => {}, itemHref: () => '#', keepLanes: true }
    const { update } = setup({ items: [], ...props })
    const lanes = screen.getByRole('group', { name: 'plants' })
    expect(lanes).toHaveAttribute('tabindex', '0')
    update({ loading: true })
    expect(lanes).not.toHaveAttribute('tabindex')
    update({ items: [oak], onMove: undefined })
    expect(lanes).not.toHaveAttribute('tabindex')
  })
})
