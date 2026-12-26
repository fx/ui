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

/** Repeats the moves on the snapshot, then shows the cards as they are in `items` now. */
function arrange<Item extends ResourceItem>(
  field: ResourceField<Item>,
  items: readonly Item[],
  log: Log<Item>,
): Lane<Item>[] {
  const { snapshot, moves } = log.field === field.id ? log : noMoves
  const cards = addNew(snapshot, items)
  const lanes = filterChoices(field, cards, []).map<Lane<Item>>(({ value, label }) => ({
    value,
    label,
    extra: !field.options?.some((option) => option.value === value),
    items: [],
  }))
  const byValue = new Map(lanes.map((lane) => [lane.value, lane]))
  for (const item of cards) {
    const [entry] = fieldEntries(field, item)
    byValue.get(entry === undefined ? '' : entryKey(entry))?.items.push(item)
  }
  for (const move of moves) {
    const card = findCard(lanes, move.item.id)
    const to = byValue.get(move.lane)
    if (!card || !to) continue
    card.lane.items.splice(card.index, 1)
    const index = to.items.findIndex(({ id }) => id === move.before)
    to.items.splice(index === -1 ? to.items.length : index, 0, card.item)
  }
  // Only now, because a move may be in front of a card that has gone since then.
  const current = new Map(items.map((item) => [item.id, item]))
  for (const lane of lanes)
    lane.items = lane.items.map(({ id }) => current.get(id)).filter((item) => item !== undefined)
  return lanes.filter((lane) => !lane.extra || lane.items.length > 0)
}

/**
 * The lanes of a board, and what to announce of its moves. While any save is under way, the board
 * shows the arrangement that the user made. When every move has settled, `items` count.
 * Internal: a part of `Board`.
 */
function useMoves<Item extends ResourceItem>(
  items: readonly Item[],
  laneField: ResourceField<Item>,
  titleText: (item: Item) => string,
  { onMove, canMove, fixedOrder }: MoveRules<Item>,
) {
  // React calls this while it renders, so it knows the current items.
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
      const card = field === laneField.id && findCard(arrange(laneField, items, log), move.item.id)
      if (!card) return { ...state, log }
      const { label, items: others } = card.lane
      const place = fixedOrder ? label : `${label}, ${card.index + 1} of ${others.length}`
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
  const lanes = arrange(laneField, items, log)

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
export type { Lane, OnMove }
