import * as React from 'react'
import {
  entryKey,
  fieldEntries,
  filterChoices,
  type ResourceField,
  type ResourceItem,
} from './resource'

type OnMove<Item> = (item: Item, to: { lane: string; before: Item | null }) => void | Promise<void>

interface Lane<Item> {
  value: string
  label: string
  /** Not an option, but a value that some items have. It takes no cards from other lanes. */
  extra: boolean
  items: Item[]
}

/** A move that `items` may not have yet. */
interface Move<Item extends ResourceItem> {
  item: Item
  /** The id of the field that the lanes come from. */
  field: string
  lane: string
  before: Item['id'] | null
  /** The `items` that it was made on. */
  base: readonly Item[]
  saved: boolean
}

interface MoveState<Item extends ResourceItem> {
  moves: readonly Move<Item>[]
  message: string
  /** Counts the messages, to announce the same one again. */
  messageId: number
}

type MoveAction<Item extends ResourceItem> =
  | { type: 'start' | 'save' | 'fail'; move: Move<Item> }
  | { type: 'prune' }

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

/** Puts the items in their lanes, then repeats the moves between these in order. */
function arrange<Item extends ResourceItem>(
  field: ResourceField<Item>,
  items: readonly Item[],
  moves: readonly Move<Item>[],
): Lane<Item>[] {
  const lanes = filterChoices(field, items, []).map<Lane<Item>>(({ value, label }) => ({
    value,
    label,
    extra: !field.options?.some((option) => option.value === value),
    items: [],
  }))
  const byValue = new Map(lanes.map((lane) => [lane.value, lane]))
  for (const item of items) {
    const [entry] = fieldEntries(field, item)
    byValue.get(entry === undefined ? '' : entryKey(entry))?.items.push(item)
  }
  for (const move of moves) {
    if (move.field !== field.id) continue
    const card = findCard(lanes, move.item.id)
    const to = byValue.get(move.lane)
    if (!card || !to) continue
    card.lane.items.splice(card.index, 1)
    const index = to.items.findIndex(({ id }) => id === move.before)
    to.items.splice(index === -1 ? to.items.length : index, 0, card.item)
  }
  return lanes.filter(({ extra, items: cards }) => !extra || cards.length > 0)
}

/**
 * The lanes of a board with the moves that `items` may not have yet, and what to announce of them.
 * Internal: a part of `Board`.
 */
function useMoves<Item extends ResourceItem>(
  items: readonly Item[],
  laneField: ResourceField<Item>,
  titleText: (item: Item) => string,
  onMove: OnMove<Item> | undefined,
) {
  // A saved move stays until the parent has new items. Then those count.
  const isCurrent = ({ saved, base }: Move<Item>) => !saved || base === items
  // React calls this while it renders, so it knows the current items.
  const reduce = (state: MoveState<Item>, action: MoveAction<Item>): MoveState<Item> => {
    if (action.type === 'prune') return { ...state, moves: state.moves.filter(isCurrent) }
    const { type, move } = action
    const index = state.moves.indexOf(move)
    // Saved already, together with a later move of the card.
    if (type !== 'start' && index === -1) return state
    const isSameCard = ({ item, field }: Move<Item>) =>
      item.id === move.item.id && field === move.field
    if (type === 'save') {
      // The older moves of the card count as saved too. They stay, as other moves may need them.
      const moves = state.moves.map((other, at) =>
        at <= index && isSameCard(other) ? { ...other, base: move.base, saved: true } : other,
      )
      return { ...state, moves }
    }
    const failed = type === 'fail'
    const moves = failed ? state.moves.filter((other) => other !== move) : [...state.moves, move]
    const lanes = move.field === laneField.id ? arrange(laneField, items, moves) : []
    const card = findCard(lanes, move.item.id)
    const title = titleText(move.item)
    let message = failed ? `${title} could not be moved.` : ''
    if (card && failed) {
      // Not back if it was moved again since then.
      const movedAgain = moves.slice(index).some(isSameCard)
      message += ` It is ${movedAgain ? '' : 'back '}in ${card.lane.label}.`
    } else if (card) {
      message = `${title} moved to ${card.lane.label}, ${card.index + 1} of ${card.lane.items.length}`
    }
    return { moves, message, messageId: state.messageId + 1 }
  }
  const [{ moves, message, messageId }, dispatch] = React.useReducer(reduce, {
    moves: [],
    message: '',
    messageId: 0,
  })
  if (!moves.every(isCurrent)) dispatch({ type: 'prune' })
  const lanes = arrange(laneField, items, moves)

  /** Returns false if the card is there already. */
  const moveCard = (item: Item, lane: string, before: Item | null) => {
    const card = findCard(lanes, item.id)
    if (!onMove || !card) return false
    const next = card.lane.items[card.index + 1] ?? null
    if (card.lane.value === lane && next === before) return false
    const move = {
      item,
      field: laneField.id,
      lane,
      before: before?.id ?? null,
      base: items,
      saved: false,
    }
    dispatch({ type: 'start', move })
    // Async, to catch what `onMove` throws too.
    const save = async () => onMove(item, { lane, before })
    save().then(
      () => dispatch({ type: 'save', move }),
      () => dispatch({ type: 'fail', move }),
    )
    return true
  }

  return { lanes, moveCard, message, messageId }
}

export { findCard, useMoves }
export type { Lane, OnMove }
