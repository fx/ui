import * as React from 'react'
import {
  entryKey,
  fieldEntries,
  filterChoices,
  type ResourceField,
  type ResourceItem,
} from './resource'

type OnMove<Item> = (
  item: Item,
  move: { lane: string; before: Item | null; from: string },
) => void | Promise<void>

/** How many items a lane has in all, or `'more'` than those that the board got. */
type LaneTotal = (lane: string) => number | 'more' | undefined

/** What the user can move, and where to. */
interface MoveRules<Item> {
  onMove: OnMove<Item> | undefined
  canMove: ((item: Item) => boolean) | undefined
  fixedOrder: boolean
}

interface Lane<Item> {
  value: string
  label: string
  /** Not an option, but a value that some items have. It takes no cards from other lanes. */
  extra: boolean
  items: Item[]
  /** Only if it has more than `items`. */
  total?: number | 'more'
}

interface Move<Item extends ResourceItem> {
  item: Item
  lane: string
  before: Item['id'] | null
  /** The `items` that it was made on. */
  base: readonly Item[]
  /** What to announce if it fails. */
  failure: string
  saved: boolean
}

/** The moves of the user, and the items that they start from. */
interface Log<Item extends ResourceItem> {
  /** The id of the field that the lanes come from. */
  field: string
  /** The `items` at the first move, then those that were new at a later one. */
  snapshot: readonly Item[]
  moves: readonly Move<Item>[]
}

interface MoveState<Item extends ResourceItem> {
  log: Log<Item>
  /** The last few, newest last. A new key announces the same text again. */
  messages: readonly { key: number; text: string }[]
}

type MoveAction<Item extends ResourceItem> =
  | { type: 'start'; move: Move<Item>; field: string }
  | { type: 'save' | 'fail'; move: Move<Item> }
  | { type: 'settle' }

const noMoves = { field: '', snapshot: [], moves: [] }

function findCard<Item extends ResourceItem>(
  lanes: readonly Lane<Item>[],
  id: Item['id'] | undefined,
) {
  for (const lane of lanes) {
    const index = lane.items.findIndex((item) => item.id === id)
    const item = lane.items[index]
    if (item) return { lane, index, item }
  }
  return undefined
}

function addNew<Item extends ResourceItem>(snapshot: readonly Item[], items: readonly Item[]) {
  const known = new Set(snapshot.map(({ id }) => id))
  return [...snapshot, ...items.filter(({ id }) => !known.has(id))]
}

/** The value of the lane that an item has by itself, without the moves. */
function ownLane<Item>(field: ResourceField<Item>, item: Item) {
  const [entry] = fieldEntries(field, item)
  return entry === undefined ? '' : entryKey(entry)
}

/** Repeats the moves on the snapshot, then shows the cards as they are in `items` now. */
function arrange<Item extends ResourceItem>(
  field: ResourceField<Item>,
  items: readonly Item[],
  laneTotal: LaneTotal | undefined,
  log: Log<Item>,
): Lane<Item>[] {
  const { snapshot, moves } = log.field === field.id ? log : noMoves
  const current = new Map(items.map((item) => [item.id, item]))
  const lanes = filterChoices(field, items, ['']).map<Lane<Item>>(({ value, label }) => ({
    value,
    label,
    extra: !field.options?.some((option) => option.value === value),
    items: [],
  }))
  // Not the lane of a value that items have only after another one: no card belongs there.
  const own = new Set(['', ...items.map((item) => ownLane(field, item))])
  const byValue = new Map(
    lanes.filter(({ value, extra }) => !extra || own.has(value)).map((lane) => [lane.value, lane]),
  )
  // Not shown: the cards whose lane has gone. A later move can bring them back, or be in front of one.
  const gone: Lane<Item> = { value: '', label: '', extra: true, items: [] }
  for (const item of addNew(snapshot, items)) {
    // If the lane that it had has gone, the one that it has now.
    const now = current.get(item.id)
    const lane =
      byValue.get(ownLane(field, item)) ?? (now && byValue.get(ownLane(field, now))) ?? gone
    lane.items.push(item)
  }
  for (const move of moves) {
    const card = findCard([...lanes, gone], move.item.id)
    if (!card) continue
    const to = byValue.get(move.lane) ?? gone
    card.lane.items.splice(card.index, 1)
    const index = to.items.findIndex(({ id }) => id === move.before)
    to.items.splice(index === -1 ? to.items.length : index, 0, card.item)
  }
  // Only now, because a move may be in front of a card that has gone since then.
  for (const lane of lanes)
    lane.items = lane.items.map(({ id }) => current.get(id)).filter((item) => item !== undefined)
  for (const lane of lanes) {
    const total = laneTotal?.(lane.value)
    if (total === 'more') lane.total = total
    else if (total !== undefined) {
      // It is the total of `items`, without the moves.
      const missing = total - items.filter((item) => ownLane(field, item) === lane.value).length
      if (missing > 0) lane.total = lane.items.length + missing
    }
  }
  return lanes.filter((lane) => !lane.extra || lane.items.length > 0 || lane.total !== undefined)
}

/** Where a moved card is now, for a screen reader. */
function placeText({ label, items, total = items.length }: Lane<unknown>, index: number) {
  return `${label}, ${index + 1} of ${total === 'more' ? `more than ${items.length}` : total}`
}

/**
 * The lanes of a board, and what to announce of its moves. While any save is under way, the board
 * shows the arrangement that the user made. When every move has settled, `items` count.
 * Internal: a part of `Board`.
 */
function useMoves<Item extends ResourceItem>(
  items: readonly Item[],
  laneField: ResourceField<Item>,
  laneTotal: LaneTotal | undefined,
  titleText: (item: Item) => string,
  { onMove, canMove, fixedOrder }: MoveRules<Item>,
) {
  // React calls this while it renders, so it knows the current items and totals.
  const reduce = (state: MoveState<Item>, action: MoveAction<Item>): MoveState<Item> => {
    if (action.type === 'settle') return { ...state, log: noMoves }
    const { type, move } = action
    const announce = (text: string) =>
      [...state.messages, { key: (state.messages.at(-1)?.key ?? 0) + 1, text }].slice(-5)
    if (type === 'start') {
      const { field } = action
      // A move under another field starts a new log.
      const { snapshot, moves } = field === state.log.field ? state.log : noMoves
      const log = { field, snapshot: addNew(snapshot, move.base), moves: [...moves, move] }
      const card =
        field === laneField.id && findCard(arrange(laneField, items, laneTotal, log), move.item.id)
      if (!card) return { ...state, log }
      const place = fixedOrder ? card.lane.label : placeText(card.lane, card.index)
      return { log, messages: announce(`${titleText(move.item)} moved to ${place}`) }
    }
    const { log } = state
    if (type === 'save') {
      const moves = log.moves.map((other) => (other === move ? { ...move, saved: true } : other))
      return { ...state, log: { ...log, moves } }
    }
    const moves = log.moves.filter((other) => other !== move)
    return { log: { ...log, moves }, messages: announce(move.failure) }
  }
  const [{ log, messages }, dispatch] = React.useReducer(reduce, { log: noMoves, messages: [] })
  // The moves go when all are saved and the parent has new items.
  const settled = log.moves.every(({ saved }) => saved) && log.moves.at(-1)?.base !== items
  if (settled && log !== noMoves) dispatch({ type: 'settle' })
  const lanes = arrange(laneField, items, laneTotal, log)

  /** The lanes that take a card, with its own if it can move in there. None if it is fixed. */
  const findTargets = (item: Item, own: Lane<Item>) => {
    if (!onMove || !(canMove?.(item) ?? true)) return []
    return lanes.filter((lane) => (lane === own ? !fixedOrder : !lane.extra))
  }

  /** Returns false if the card is there already, or cannot go there. */
  const moveCard = (item: Item, lane: string, before: Item | null) => {
    const card = findCard(lanes, item.id)
    const to = lanes.find(({ value }) => value === lane)
    if (!onMove || !card || !to || !findTargets(card.item, card.lane).includes(to)) return false
    const from = card.lane.value
    const next = card.lane.items[card.index + 1] ?? null
    if (from === lane && next === before) return false
    const failure = `${titleText(item)} could not be moved to ${to.label}.`
    const move = { item, lane, before: before?.id ?? null, base: items, failure, saved: false }
    dispatch({ type: 'start', move, field: laneField.id })
    // Async, to catch what `onMove` throws too.
    const save = async () => onMove(item, { lane, before, from })
    save().then(
      () => dispatch({ type: 'save', move }),
      () => dispatch({ type: 'fail', move }),
    )
    return true
  }

  return { lanes, findTargets, moveCard, messages }
}

export { findCard, useMoves }
export type { Lane, LaneTotal, OnMove }
