import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createRef, StrictMode, useEffect } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { identityIndex } from '@/lib/identity'
import { formatFullTime } from '@/lib/utils'
import {
  Timeline,
  type TimelineComment,
  type TimelineEntry,
  type TimelineFold,
  type TimelineProps,
} from '../timeline'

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

describe('Links to the comments of a Timeline', () => {
  const linked = { ...comment, elementId: 'note-1', href: '#note-1' }

  it('gives a comment and a reply an element ID and a link', () => {
    const reply = { ...comment, elementId: 'note-2', href: '#note-2' }
    setup({ entries: [event, { ...linked, replies: [{ ...reply, replies: [comment] }] }] })
    const [first, second, plain] = screen.getAllByRole('article')
    expect(first).toHaveAttribute('id', 'note-1')
    expect(second).toHaveAttribute('id', 'note-2')
    expect(plain).not.toHaveAttribute('id')

    const links = screen.getAllByRole('link', { name: '5m ago' })
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['#note-1', '#note-2'])
    expect(first).toContainElement(links[0] ?? null)
    expect(second).toContainElement(links[1] ?? null)
    expect(links[0]?.firstElementChild?.tagName).toBe('TIME')
  })

  it('draws no link without a valid date', () => {
    const { update } = setup({ entries: [linked] })
    expect(screen.getByRole('link')).toBeInTheDocument()
    update({ entries: [{ ...linked, time: new Date('soon') }] })
    expect(screen.queryByRole('link')).toBeNull()
    expect(root().querySelector('a')).toBeNull()
  })

  it('lets only a comment with an element ID take the focus', () => {
    const { author: _, ...anonymous } = linked
    setup({
      entries: [linked, { ...anonymous, id: 2, elementId: 'note-2' }, { ...comment, id: 3 }],
    })
    const [named, unnamed, plain] = screen.getAllByRole('article')
    for (const element of [named, unnamed]) {
      expect(element).toHaveAttribute('tabindex', '-1')
      expect(element).toHaveClass('focus-visible:outline-2')
      element?.focus()
      expect(element).toHaveFocus()
    }
    expect(named).toHaveAccessibleName('Ada Lovelace')
    expect(unnamed).toHaveAccessibleName('Comment')
    expect(plain).not.toHaveAttribute('tabindex')
    expect(plain).not.toHaveClass('outline-ring')
    expect(plain).toHaveAccessibleName('Ada Lovelace')
  })

  it('names no comment that has neither an author nor an element ID', () => {
    setup({ entries: [{ kind: 'comment', id: 1, time: now, body: 'It needs water.' }] })
    expect(screen.getByRole('article')).not.toHaveAttribute('aria-label')
  })
})

describe('A link to a comment of a Timeline that is followed again', () => {
  const at = (elementId: string, more: Partial<TimelineComment> = {}): TimelineComment => ({
    ...comment,
    id: elementId,
    author: { id: elementId, name: elementId },
    elementId,
    href: `#${elementId}`,
    defaultFolded: true,
    ...more,
  })
  /** Three levels of folded replies, with one of them highlighted. */
  const nested = (highlighted: string, more: Partial<TimelineComment> = {}) => {
    const note = (elementId: string, replies: TimelineComment[] = []) =>
      at(elementId, { replies, ...(elementId === highlighted && { highlighted: true, ...more }) })
    return [note('note', [note('note-1', [note('note-1-1', [note('note-1-1-1')])])])]
  }
  const toggles = () => screen.getAllByRole('button', { hidden: true, name: /repl(y|ies) to/ })
  const isOpen = () => toggles().map((toggle) => toggle.getAttribute('aria-expanded') === 'true')
  const foldAll = () => {
    for (const toggle of toggles())
      if (toggle.getAttribute('aria-expanded') === 'true') fireEvent.click(toggle)
  }
  /** Follows a link outside the list, and returns what was open when the page heard of it. */
  function follow(props: Record<string, string>, init: MouseEventInit = {}) {
    const link = document.createElement('a')
    for (const [name, value] of Object.entries(props)) link.setAttribute(name, value)
    link.innerHTML = '<b>Note</b>'
    document.body.append(link)
    let seen: boolean[] = []
    link.addEventListener('click', (event) => {
      event.preventDefault()
      seen = isOpen()
    })
    fireEvent(
      link.firstElementChild as Element,
      new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, ...init }),
    )
    link.remove()
    return seen
  }

  it.each([
    ['note-1', [true, false, false]],
    ['note-1-1', [true, true, false]],
    ['note-1-1-1', [true, true, true]],
  ])('opens the replies around %s before the page handles the click', (target, open) => {
    setup({ entries: nested(target) })
    expect(isOpen()).toEqual(open)
    for (let round = 0; round < 2; round++) {
      foldAll()
      expect(isOpen()).toEqual([false, false, false])
      expect(follow({ href: `#${target}` })).toEqual(open)
    }
  })

  it('opens for a click by a script', () => {
    setup({ entries: nested('note-1') })
    foldAll()
    const link = document.createElement('a')
    link.href = '#note-1'
    document.body.append(link)
    act(() => link.click())
    link.remove()
    expect(isOpen()).toEqual([true, false, false])
  })

  it('stays folded while the page renders again', () => {
    const { update } = setup({ entries: nested('note-1-1') })
    foldAll()
    update({ entries: nested('note-1-1') })
    update({ entries: [...nested('note-1-1'), at('later')] })
    expect(isOpen()).toEqual([false, false, false])
  })

  it('opens only the thread with the comment', () => {
    const thread = (name: string) =>
      at(name, { replies: [at(`${name}-1`, { highlighted: true }), at(`${name}-2`)] })
    setup({ entries: [thread('fern'), thread('moss')] })
    foldAll()
    follow({ href: '#fern-2' })
    expect(isOpen()).toEqual([false, false])
    follow({ href: '#moss-1' })
    expect(isOpen()).toEqual([false, true])
  })

  const path = location.pathname
  it.each<[string, Partial<TimelineComment>, string]>([
    ['the element ID', { href: '/elsewhere' }, '#note-1'],
    ['the element ID alone', { href: '' }, `${path}#note-1`],
    ['the href alone', { elementId: '' }, '#note-1'],
    ['an href without a fragment', { href: '/notes?id=1' }, '/notes?id=1'],
    ['an href with a query', { href: `${path}?tab=notes#n` }, `${path}?tab=notes#n`],
    ['an encoded percent sign', { elementId: 'note-100%', href: '' }, '#note-100%25'],
    ['a percent sign that encodes nothing', { elementId: 'note-100%', href: '' }, '#note-100%'],
    ['an ID that looks encoded', { elementId: 'note%2D1', href: '' }, '#note%252D1'],
    ['an ID with other letters', { elementId: 'größe', href: '' }, '#größe'],
    ['an ID with other letters, encoded', { elementId: 'größe', href: '' }, '#gr%C3%B6%C3%9Fe'],
    ['an encoded character', {}, '#note%2D1'],
    ['a stray percent sign', { elementId: 'note-100%', href: '' }, '#note%2D100%'],
    ['bytes that are no text', { elementId: 'note-\ufffd', href: '' }, '#note%2D%FF'],
    ['bytes that are no text in the href', { elementId: '', href: '#note-%FF' }, '#n%6Fte-%FF'],
    ['an encoded character in the href', { elementId: '', href: '#note%2D1' }, '#note-1'],
    ['another way to write the address', { href: '/notes/1#n' }, `${location.origin}/notes/./1#n`],
  ])('knows a link by %s', (_, more, href) => {
    setup({ entries: nested('note-1', more) })
    foldAll()
    expect(follow({ href })).toEqual([true, false, false])
  })

  it.each<[string, Partial<TimelineComment>, Record<string, string>, MouseEventInit?]>([
    ['another comment', {}, { href: '#note-1-1' }],
    ['the decoded form of an ID', { elementId: 'note%2D1', href: '' }, { href: '#note-1' }],
    ['another page', {}, { href: '/other#note-1' }],
    ['another query before the fragment', {}, { href: '?page=2#note-1' }],
    ['another query in the href', { href: '/notes?id=1#n' }, { href: '/notes?id=2#n' }],
    ['another query without a fragment', { href: '/notes?id=1' }, { href: '/notes?id=2' }],
    ['an invalid address', {}, { href: 'https://[' }],
    ['an invalid href of the comment', { href: 'https://[', elementId: '' }, { href: 'https://[' }],
    ['no address', {}, {}],
    ['a download', {}, { href: '#note-1', download: '' }],
    ['a new window', {}, { href: '#note-1', target: '_blank' }],
    ['ctrl', {}, { href: '#note-1' }, { ctrlKey: true }],
    ['meta', {}, { href: '#note-1' }, { metaKey: true }],
    ['shift', {}, { href: '#note-1' }, { shiftKey: true }],
    ['alt', {}, { href: '#note-1' }, { altKey: true }],
    ['another button', {}, { href: '#note-1' }, { button: 1 }],
  ])('stays folded for %s', (_, more, props, init) => {
    setup({ entries: nested('note-1', more) })
    foldAll()
    expect(follow(props, init)).toEqual([false, false, false])
  })

  it('knows a link beside a comment whose ID is not valid text', () => {
    const replies = [
      at('\ud800', { highlighted: true, href: '' }),
      at('note-1', { highlighted: true, href: '' }),
    ]
    setup({ entries: [at('note', { replies })] })
    foldAll()
    expect(follow({ href: '#note-1' })).toEqual([true])
  })

  it('takes the element ID as a part of this page, whatever its base is', () => {
    const base = document.createElement('base')
    base.href = '/garden/'
    document.head.append(base)
    setup({ entries: nested('note-1', { href: '' }) })
    foldAll()
    expect(follow({ href: '#note-1' })).toEqual([false, false, false])
    expect(follow({ href: `${path}#note-1` })).toEqual([true, false, false])
    base.remove()
  })

  it('listens only while a highlighted reply is folded', () => {
    const add = vi.spyOn(document, 'addEventListener')
    const remove = vi.spyOn(document, 'removeEventListener')
    const calls = () =>
      [add, remove].map(({ mock }) => mock.calls.filter(([type]) => type === 'click').length)
    const { update } = setup({ entries: nested('') })
    // React listens to clicks in its own container, not here.
    expect(calls()).toEqual([0, 0])
    update({ entries: nested('note-1') })
    expect(calls()).toEqual([0, 0])
    foldAll()
    expect(calls()).toEqual([1, 0])
    update({ entries: nested('note-1') })
    expect(calls()).toEqual([1, 0])
    follow({ href: '#note-1' })
    expect(calls()).toEqual([1, 1])
    foldAll()
    cleanup()
    expect(calls()).toEqual([2, 2])
    vi.restoreAllMocks()
  })
})

describe('A folded Timeline', () => {
  const fold: TimelineFold = { first: 1, last: 2 }
  const note = (id: number, more: Partial<TimelineComment> = {}): TimelineComment => ({
    kind: 'comment',
    id,
    time: now,
    body: `Note ${id}`,
    elementId: `note-${id}`,
    ...more,
  })
  const notes = (...ids: number[]) => ids.map((id) => note(id))
  const shown = () =>
    screen.queryAllByText(/^Note \d+$/).map((body) => Number(body.textContent?.slice(5)))
  const expander = () => root().querySelector<HTMLElement>('[data-slot=thread-expander]')
  const expand = () => fireEvent.click(expander() ?? expect.fail())
  const thread = (replies: readonly TimelineComment[], more: Partial<TimelineComment> = {}) => ({
    entries: [{ ...comment, replies, ...more }],
    foldReplies: fold,
  })

  it('hides the middle of the entries behind a button', () => {
    setup({
      entries: [event, note(1, { replies: notes(7) }), ...notes(2, 3, 4, 5)],
      foldEntries: fold,
    })
    expect(shown()).toEqual([4, 5])
    expect(document.getElementById('note-2')).toBeNull()
    // The replies of an entry are not counted.
    expect(expander()).toHaveAccessibleName('Show 3 more entries')
    expect(items()).toHaveLength(4)
    expect(items()[1]).toContainElement(expander())
    expand()
    expect(shown()).toEqual([1, 7, 2, 3, 4, 5])
    expect(expander()).toBeNull()
  })

  it('hides the middle of the replies at every level', () => {
    setup(
      thread([
        note(1, { author: ada, replies: notes(11, 12, 13, 14, 15, 16) }),
        note(2, { replies: [note(21, { replies: notes(22) })] }),
        ...notes(3, 4, 5, 6),
      ]),
    )
    expect(shown()).toEqual([1, 11, 15, 16, 5, 6])
    expect(
      screen.getByRole('button', { name: 'Show 3 more replies to Ada Lovelace' }),
    ).toBeInTheDocument()
    // With the replies to them, like the button that folds all of them.
    const outer = screen.getByRole('button', { name: 'Show 5 more replies to Ada Lovelace' })
    expect(outer).toHaveTextContent(/^Show 5 more replies/)
    fireEvent.click(outer)
    expect(shown()).toEqual([1, 11, 15, 16, 2, 21, 22, 3, 4, 5, 6])
    expect(expander()).toHaveTextContent('Show 3 more')
  })

  it('names no author that is not there', () => {
    setup(thread(notes(1, 2, 3, 4, 5, 6), { author: undefined } as Partial<TimelineComment>))
    expect(expander()).toHaveAccessibleName('Show 3 more replies')
  })

  it.each<[TimelineFold, number[]]>([
    [{ first: 1, last: 2 }, [1, 5, 6]],
    [{ first: 2, last: 1 }, [1, 2, 6]],
    [{ first: 0, last: 1 }, [6]],
    [{ first: 1, last: 0 }, [1]],
    [{ first: 0, last: 0 }, []],
    [{ first: -2, last: 3 }, [4, 5, 6]],
    [{ first: 3, last: -2 }, [1, 2, 3]],
  ])('with %j shows %j', (foldEntries, expected) => {
    setup({ entries: notes(1, 2, 3, 4, 5, 6), foldEntries })
    expect(shown()).toEqual(expected)
  })

  it('folds only if that hides 3 entries', () => {
    const lists: [first: number, last: number, count: number][] = [
      [2, 2, 6],
      [9, 0, 6],
      [0, 9, 6],
      [2, 1, 3],
    ]
    for (const [first, last, count] of lists) {
      setup({ entries: notes(1, 2, 3, 4, 5, 6), foldEntries: { first, last } })
      expect(shown()).toHaveLength(count)
      cleanup()
    }
  })

  it('shows later entries, wherever they are', () => {
    const { update } = setup({ entries: notes(1, 2, 3, 4, 5, 6), foldEntries: fold })
    update({ entries: notes(1, 2, 7, 3, 4, 5, 6, 8, 9, 10) })
    expect(shown()).toEqual([1, 7, 5, 6, 8, 9, 10])
    expect(expander()).toHaveAccessibleName('Show 3 more entries')
    expect(items()[1]).toContainElement(expander())
  })

  it('counts only hidden entries that are still there', () => {
    const { update } = setup(thread(notes(1, 2, 3, 4, 5, 6)))
    update(thread(notes(1, 3, 4, 5, 6)))
    expect(expander()).toHaveAccessibleName('Show 2 more replies to Ada Lovelace')
    update(thread(notes(1, 4, 5, 6)))
    expect(expander()).toHaveAccessibleName('Show 1 more reply to Ada Lovelace')
    update(thread(notes(1, 5, 6)))
    expect(shown()).toEqual([1, 5, 6])
    expect(expander()).toBeNull()
  })

  it('says entry for the last one', () => {
    const { update } = setup({ entries: notes(1, 2, 3, 4, 5, 6), foldEntries: fold })
    update({ entries: notes(1, 4, 5, 6) })
    expect(expander()).toHaveAccessibleName('Show 1 more entry')
  })

  it('hides the same entries in another order', () => {
    const { update } = setup({ entries: notes(1, 2, 3, 4, 5, 6), foldEntries: fold })
    update({ entries: notes(6, 5, 4, 3, 2, 1) })
    expect(shown()).toEqual([6, 5, 1])
    expect(items()[2]).toContainElement(expander())
    // The button is above one that shows.
    update({ entries: notes(4, 1, 2, 3, 5, 6) })
    expect(shown()).toEqual([1, 5, 6])
    expect(items()[0]).toContainElement(expander())
  })

  it('folds when the first entries arrive', () => {
    const { update } = setup({ entries: [], loading: true, foldEntries: fold })
    expect(expander()).toBeNull()
    update({ entries: notes(1, 2, 3, 4, 5, 6), loading: false })
    expect(shown()).toEqual([1, 5, 6])
  })

  it('ignores later changes of the fold', () => {
    const entries = notes(1, 2, 3, 4, 5, 6)
    const { update } = setup({ entries, foldEntries: fold })
    for (const foldEntries of [{ ...fold }, { first: 2, last: 0 }, { first: 9, last: 9 }]) {
      update({ foldEntries })
      expect(shown()).toEqual([1, 5, 6])
    }
    expand()
    update({ foldEntries: { ...fold } })
    expect(shown()).toEqual([1, 2, 3, 4, 5, 6])
    // The replies were there without a fold.
    const later = [note(1, { replies: notes(11, 12, 13, 14) })]
    update({ entries: later })
    update({ entries: later, foldReplies: { first: 0, last: 0 } })
    expect(shown()).toEqual([1, 11, 12, 13, 14])
  })

  it('opens for a highlighted comment in the hidden part, and stays open', () => {
    const at = (highlighted?: number) =>
      [1, 2, 3, 4, 5, 6].map((id) => note(id, { highlighted: id === highlighted }))
    const { update } = setup({ entries: at(6), foldEntries: fold })
    expect(shown()).toEqual([1, 5, 6])
    update({ entries: at(3) })
    expect(shown()).toEqual([1, 2, 3, 4, 5, 6])
    update({ entries: at() })
    expect(shown()).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('opens every list around a highlighted reply', () => {
    const inner = (highlighted: boolean) =>
      [11, 12, 13, 14, 15, 16].map((id) => note(id, { highlighted: highlighted && id === 13 }))
    const at = (highlighted: boolean) => ({
      entries: [
        note(7),
        note(8, {
          replies: [note(1), note(2, { replies: inner(highlighted) }), ...notes(3, 4, 5, 6)],
        }),
        ...notes(9, 10, 17, 18),
      ],
      foldEntries: fold,
      foldReplies: fold,
    })
    const all = [7, 8, 1, 2, 11, 12, 13, 14, 15, 16, 3, 4, 5, 6, 9, 10, 17, 18]
    const { update } = setup(at(false))
    expect(shown()).toEqual([7, 17, 18])
    update(at(true))
    expect(shown()).toEqual(all)
    update(at(false))
    expect(shown()).toEqual(all)
  })

  it.each([
    false,
    true,
  ])('has the comment before an effect of the page runs, strict: %s', (strict) => {
    const found = vi.fn()
    function PlantNotes({ target }: { target: number }) {
      const id = `note-${target}`
      useEffect(() => found(document.getElementById(id)?.id), [id])
      const replies = [1, 2, 3, 4, 5, 6].map((id) => note(id, { highlighted: id === target }))
      return <Timeline label="Notes" {...thread(replies)} />
    }
    const page = (target: number) =>
      strict ? (
        <StrictMode>
          <PlantNotes target={target} />
        </StrictMode>
      ) : (
        <PlantNotes target={target} />
      )
    const { rerender, unmount } = render(page(6))
    expect(shown()).toEqual([1, 5, 6])
    rerender(page(3))
    expect(found).toHaveBeenLastCalledWith('note-3')
    unmount()
    found.mockClear()
    render(page(3))
    expect(found).toHaveBeenCalledWith('note-3')
    expect(found).not.toHaveBeenCalledWith(undefined)
  })

  it('moves the focus to the first entry that it shows', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    setup(thread(notes(1, 2, 3, 4, 5, 6)))
    expander()?.focus()
    focus.mockClear()
    expand()
    const item = document.getElementById('note-2')?.parentElement
    expect(item).toHaveFocus()
    expect(item).toHaveAttribute('tabindex', '-1')
    expect(root().querySelectorAll('li[tabindex]')).toHaveLength(1)
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true })
    focus.mockRestore()
  })

  it('keeps an outline for the focus, as forced colours remove the ring', () => {
    const linked = notes(1, 2, 3, 4, 5, 6).map((entry) => ({ ...entry, href: '#note' }))
    setup({ entries: linked, foldEntries: fold })
    expand()
    for (const element of [items()[1], screen.getAllByRole('link')[1]]) {
      expect(element).toHaveClass('focus-visible:ring-[3px]', 'focus-visible:outline-1')
      expect(element).not.toHaveClass('outline-none')
    }
  })

  it('does not move the focus when a highlighted comment opens the list', () => {
    const { update } = setup({ entries: notes(1, 2, 3, 4, 5, 6), foldEntries: fold })
    expect(shown()).toHaveLength(3)
    update({ entries: [...notes(1, 2), note(3, { highlighted: true }), ...notes(4, 5, 6)] })
    expect(shown()).toHaveLength(6)
    expect(document.body).toHaveFocus()
    expect(root().querySelector('li[tabindex]')).toBeNull()
  })

  it('takes the focus only once', async () => {
    const { update } = setup({ entries: notes(1, 2, 3, 4, 5, 6), foldEntries: fold })
    expander()?.focus()
    expand()
    // The root would take a lost focus only now.
    await act(async () => {})
    expect(items()[1]).toHaveFocus()

    update({ entries: notes(1, 3, 4, 5, 6) })
    await waitFor(() => expect(root()).toHaveFocus())
    update({ entries: notes(1, 2, 3, 4, 5, 6) })
    expect(shown()).toEqual([1, 2, 3, 4, 5, 6])
    expect(root()).toHaveFocus()
  })

  it('hydrates a folded list', async () => {
    const replies = [note(1, { replies: notes(11) }), ...notes(2, 3, 4, 5, 6)]
    const timeline = <Timeline label="Notes" {...thread(replies)} />
    const container = document.createElement('div')
    container.innerHTML = renderToString(timeline)
    expect(container.querySelectorAll('article')).toHaveLength(5)
    const button = container.querySelector('[data-slot=thread-expander]') as HTMLElement

    const onRecoverableError = vi.fn()
    const hydrated = await act(() => hydrateRoot(container, timeline, { onRecoverableError }))
    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(container.querySelector('[data-slot=thread-expander]')).toBe(button)
    document.body.append(container)
    fireEvent.click(button)
    expect(container.querySelectorAll('article')).toHaveLength(8)
    act(() => hydrated.unmount())
    container.remove()
  })
})
