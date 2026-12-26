import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createRef } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { identityIndex } from '@/lib/identity'
import { formatFullTime } from '@/lib/utils'
import { Timeline, type TimelineComment, type TimelineEntry, type TimelineProps } from '../timeline'

const now = new Date(2026, 5, 15, 12)
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000)
const day = 24 * 60
const dateAgo = (minutes: number) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(minutesAgo(minutes))

const ada = { id: 'ada', name: 'Ada Lovelace' }
const comment = {
  kind: 'comment',
  id: 1,
  author: ada,
  time: minutesAgo(5),
  body: 'It needs water.',
} satisfies TimelineEntry
const event = {
  kind: 'event',
  id: 1,
  author: ada,
  time: minutesAgo(2 * day),
  text: 'moved it',
} satisfies TimelineEntry

function setup(props: Partial<TimelineProps> = {}) {
  const element = (more: Partial<TimelineProps> = {}) => (
    <Timeline label="Notes" entries={[event, comment]} {...props} {...more} />
  )
  const { rerender } = render(element())
  return { update: (more: Partial<TimelineProps>) => rerender(element(more)) }
}

const root = () => document.querySelector('[data-slot=timeline]') as HTMLElement
const list = () => screen.queryByRole('list', { name: 'Notes' })
const items = () => screen.getAllByRole('listitem')
const status = () => screen.getByRole('status')
const skeletons = () => root().querySelectorAll('[data-slot=skeleton]')
const time = () => root().querySelector('time')

// Only the clock: the focus moves need real timers.
beforeEach(() => {
  vi.useFakeTimers({ now, toFake: ['Date'] })
})
afterEach(() => {
  vi.useRealTimers()
})

describe('Timeline', () => {
  it('renders the entries in the given order', () => {
    const ref = createRef<HTMLDivElement>()
    setup({ ref, className: 'custom', id: 'notes' })
    expect(ref.current).toBe(root())
    expect(ref.current).toHaveAttribute('id', 'notes')
    expect(ref.current).toHaveClass('custom')

    expect(list()?.tagName).toBe('OL')
    expect(list()).toHaveAttribute('aria-busy', 'false')
    expect(items()).toHaveLength(2)
    expect(items()[0]).toHaveTextContent(/^Ada Lovelace moved it 2d ago$/)
    expect(items()[1]).toContainElement(screen.getByRole('article', { name: 'Ada Lovelace' }))
    expect(items()[1]).toHaveTextContent('It needs water.')
    expect(status()).toBeEmptyDOMElement()
  })

  it('draws the author of a comment in one colour', () => {
    setup({ entries: [comment] })
    const tone = identityIndex(ada.id)
    expect(screen.getByRole('article')).toHaveClass(`border-l-identity-${tone}`)
    const avatar = root().querySelector('[data-slot=avatar]')
    expect(avatar).toHaveClass(`bg-identity-${tone}`)
    expect(avatar).toHaveAttribute('aria-hidden', 'true')
  })

  it('shows entries without an author', () => {
    const { author: _, ...anonymous } = comment
    setup({
      entries: [anonymous, { kind: 'event', id: 1, time: minutesAgo(1), text: 'It rained' }],
    })
    expect(screen.getByRole('article')).toHaveClass('border-l-border')
    expect(root().querySelector('[data-slot=avatar]')).toBeNull()
    expect(items()[1]).toHaveTextContent(/^It rained 1m ago$/)
  })

  it('shows actions and highlights a comment', () => {
    const { update } = setup({ entries: [{ ...comment, highlighted: true, actions: false }] })
    expect(screen.getByRole('article')).toHaveClass('ring-2')
    expect(root().querySelector('[data-slot=comment-action]')).toBeNull()

    update({ entries: [{ ...comment, actions: <button type="button">Remove</button> }] })
    expect(screen.getByRole('article')).not.toHaveClass('ring-2')
    const actions = root().querySelector('[data-slot=comment-action]') as HTMLElement
    expect(within(actions).getByRole('button', { name: 'Remove' })).toBeInTheDocument()
  })

  it.each([
    ['now', 0],
    ['59m ago', 59],
    ['6d ago', 7 * day - 1],
    [dateAgo(7 * day), 7 * day],
    // The clock of a server can be ahead.
    ['now', -1],
    ['now', -4.99],
    [dateAgo(-5), -5],
    [dateAgo(-30 * day), -30 * day],
  ])('shows the time as %s', (text, minutes) => {
    const value = minutesAgo(minutes)
    setup({ entries: [{ ...comment, time: value }] })
    expect(time()?.textContent).toBe(text)
    expect(time()).toHaveAttribute('datetime', value.toISOString())
    expect(time()).toHaveAttribute('title', formatFullTime(value.getTime()))
  })

  it('shows the full time of the date zero', () => {
    const zero = new Date(0)
    setup({ entries: [{ ...comment, time: zero }] })
    // The next second has the same text, but for its last digit.
    const next = formatFullTime(1000)
    expect(time()).toHaveAttribute('title', next.replace(':01 ', ':00 '))
  })

  it('hydrates when the time reads differently by then', async () => {
    const timeline = <Timeline label="Notes" entries={[{ ...comment, time: minutesAgo(0.99) }]} />
    const container = document.createElement('div')
    container.innerHTML = renderToString(timeline)
    const rendered = container.querySelector('time')
    expect(rendered).toHaveTextContent(/^59s ago$/)

    vi.setSystemTime(now.getTime() + 1000)
    const onRecoverableError = vi.fn()
    const hydrated = await act(() => hydrateRoot(container, timeline, { onRecoverableError }))
    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(container.querySelector('time')).toBe(rendered)
    act(() => hydrated.unmount())
  })

  it('shows no time for an invalid date', () => {
    const invalid = new Date('soon')
    setup({
      entries: [
        { ...comment, time: invalid },
        { ...event, time: invalid },
      ],
    })
    expect(items()).toHaveLength(2)
    expect(time()).toBeNull()
  })

  it('keeps a comment and an event with the same id apart', () => {
    const { update } = setup()
    const [, second] = items()
    update({ entries: [comment, event] })
    expect(items()[0]).toBe(second)
  })

  it('shows placeholders until there are entries', () => {
    const { update } = setup({ entries: [], loading: true })
    expect(status()).toHaveTextContent(/^Loading$/)
    expect(skeletons().length).toBeGreaterThan(0)
    expect(list()).toBeNull()

    update({ entries: [comment], loading: false })
    expect(status()).toBeEmptyDOMElement()
    expect(skeletons()).toHaveLength(0)
    expect(items()).toHaveLength(1)
  })

  it('keeps the entries during a reload and after a failed one', () => {
    const { update } = setup({ loading: true })
    expect(list()).toHaveAttribute('aria-busy', 'true')
    expect(skeletons()).toHaveLength(0)
    expect(status()).toBeEmptyDOMElement()

    update({ loading: false, error: 'The garden is closed' })
    expect(screen.getByRole('alert')).toHaveTextContent('The garden is closed')
    expect(items()).toHaveLength(2)
  })

  it('shows only the error when loading failed', () => {
    const onRetry = vi.fn()
    setup({ entries: [], error: 'The garden is closed', onRetry })
    expect(list()).toBeNull()
    expect(status()).toBeEmptyDOMElement()
    expect(root().querySelector('[data-slot=empty-state]')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledExactlyOnceWith()
  })

  it('says that there are no entries', () => {
    const { update } = setup({ entries: [] })
    expect(status()).toHaveTextContent(/^Empty$/)
    expect(root().querySelector('[data-slot=empty-state]')).toHaveTextContent('Nothing here yet')
    expect(list()).toBeNull()
    update({ entries: [], empty: 'No notes yet' })
    expect(root()).toHaveTextContent('No notes yet')
  })

  it('keeps what is below the entries in every state', () => {
    const { update } = setup({ entries: [], loading: true, children: <input /> })
    const input = screen.getByRole('textbox')
    input.focus()
    for (const props of [
      { loading: false },
      { loading: false, error: 'The garden is closed' },
      { loading: false, entries: [comment] },
      { loading: true, entries: [comment] },
      { loading: false },
    ]) {
      update(props)
      expect(screen.getByRole('textbox')).toBe(input)
      expect(input).toHaveFocus()
      expect(root().lastElementChild).toBe(input)
    }
  })

  it('takes the focus when the comment that has it goes', async () => {
    const onFocus = vi.fn()
    const actions = <button type="button">Remove</button>
    const { update } = setup({ entries: [event, { ...comment, actions }], onFocus })
    screen.getByRole('button', { name: 'Remove' }).focus()
    expect(onFocus).toHaveBeenCalledOnce()
    update({ entries: [event] })
    await waitFor(() => expect(root()).toHaveFocus())
  })

  it('shows the details of an event below its text', () => {
    const { update } = setup({ entries: [{ ...event, details: <p>South to North</p> }] })
    const details = () => root().querySelector('[data-slot=timeline-event-details]')
    expect(details()).toHaveTextContent(/^South to North$/)
    expect(details()).toBe(time()?.parentElement?.nextElementSibling)

    const plain = () => root().innerHTML
    update({ entries: [event] })
    const before = plain()
    for (const nothing of [undefined, null, false, '']) {
      update({ entries: [{ ...event, details: nothing }] })
      expect(plain()).toBe(before)
    }
  })
})

describe('Replies in a Timeline', () => {
  const grace = { id: 'hopper', name: 'Grace Hopper' }
  const reply = (id: number, more: Partial<TimelineComment> = {}): TimelineComment => ({
    kind: 'comment',
    id,
    author: grace,
    time: now,
    body: `Reply ${id}`,
    ...more,
  })
  const withReplies = (replies: TimelineComment[], more: Partial<TimelineComment> = {}) => ({
    entries: [{ ...comment, replies, ...more }],
  })
  const toggle = (name: string) => screen.getByRole('button', { name })
  const toAda = (count = '1 reply') => toggle(`${count} to Ada Lovelace`)

  it('draws a comment without replies as before', () => {
    const { update } = setup({ entries: [comment] })
    const before = root().innerHTML
    expect(items()[0]?.children).toHaveLength(1)
    update(withReplies([], { defaultFolded: true }))
    expect(root().innerHTML).toBe(before)
  })

  it('shows the replies in a list below the comment', () => {
    setup(withReplies([reply(1), reply(2)]))
    const replies = screen.getByRole('list', { name: 'Replies to Ada Lovelace' })
    expect(within(replies).getAllByRole('article', { name: 'Grace Hopper' })).toHaveLength(2)
    expect(items()[0]).toContainElement(replies)
    expect(screen.getByRole('article', { name: 'Ada Lovelace' })).not.toContainElement(replies)
    expect(toAda('2 replies')).toHaveAttribute('aria-expanded', 'true')
    expect(toAda('2 replies')).toHaveAttribute('type', 'button')
    const controlled = document.getElementById(
      toAda('2 replies').getAttribute('aria-controls') ?? '',
    )
    expect(controlled).toContainElement(replies)
  })

  it('names the replies to a comment without an author', () => {
    const { author: _, ...anonymous } = comment
    setup({ entries: [{ ...anonymous, replies: [reply(1)] }] })
    expect(toggle('1 reply')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Replies' })).toBeInTheDocument()
  })

  it('counts and folds nested replies too', () => {
    setup(withReplies([reply(1, { replies: [reply(1), reply(2)] }), reply(2)]))
    expect(screen.getAllByRole('article')).toHaveLength(5)

    fireEvent.click(toggle('2 replies to Grace Hopper'))
    expect(screen.getAllByRole('article')).toHaveLength(3)
    fireEvent.click(toAda('4 replies'))
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(toAda('4 replies')).toHaveAttribute('aria-expanded', 'false')

    // Each list keeps its own state.
    fireEvent.click(toAda('4 replies'))
    expect(screen.getAllByRole('article')).toHaveLength(3)
  })

  it('stops indenting after four levels', () => {
    let deepest = reply(6)
    for (const id of [5, 4, 3, 2, 1]) deepest = reply(id, { replies: [deepest] })
    setup(withReplies([deepest]))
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

  it('keeps the text of a form in a folded reply', () => {
    const { update } = setup(withReplies([reply(1, { body: <textarea /> })]))
    const draft = screen.getByRole('textbox')
    fireEvent.change(draft, { target: { value: 'Not yet' } })
    fireEvent.click(toAda())
    expect(screen.queryByRole('textbox')).toBeNull()
    update(withReplies([reply(1, { body: <textarea /> }), reply(2)]))
    expect(toAda('2 replies')).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toAda('2 replies'))
    expect(screen.getByRole('textbox')).toBe(draft)
    expect(draft).toHaveValue('Not yet')
  })

  it('starts folded, unless a reply is highlighted at any depth', () => {
    const folded = { defaultFolded: true }
    setup({
      entries: [
        { ...comment, ...folded, highlighted: true, replies: [reply(1)] },
        {
          ...comment,
          ...folded,
          id: 2,
          replies: [reply(1, { ...folded, replies: [reply(1, { highlighted: true })] })],
        },
      ],
    })
    expect(toAda()).toHaveAttribute('aria-expanded', 'false')
    expect(toAda('2 replies')).toHaveAttribute('aria-expanded', 'true')
    expect(toggle('1 reply to Grace Hopper')).toHaveAttribute('aria-expanded', 'true')
  })

  it('opens for a newly highlighted reply and folds only on a click', () => {
    // The same id in two lists.
    const replies = (highlighted?: 'outer' | 'inner') =>
      withReplies(
        [
          reply(1, {
            highlighted: highlighted === 'outer',
            replies: [reply(1, { highlighted: highlighted === 'inner' })],
          }),
        ],
        { defaultFolded: true },
      )
    const { update } = setup(replies())
    const isOpen = () => toAda('2 replies').getAttribute('aria-expanded') === 'true'
    expect(isOpen()).toBe(false)
    update(replies('outer'))
    expect(isOpen()).toBe(true)

    fireEvent.click(toAda('2 replies'))
    update(replies('outer'))
    expect(isOpen()).toBe(false)
    update(replies('inner'))
    expect(isOpen()).toBe(true)

    update(replies())
    expect(isOpen()).toBe(true)
    fireEvent.click(toAda('2 replies'))
    update(replies('inner'))
    expect(isOpen()).toBe(true)
  })
})
