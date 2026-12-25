// A plugin that has only the public types of the cells and those of tx.
import type { Cells, KeyHintsRequest, Role, Row, Rows, Text } from '../../src/cells/api.ts'

const ui = tx.use<Cells>('ui')

/** The results are nodes of tx, alone and inside other nodes. */
export const draw = async (width: number): Promise<Node> => {
  const [tabs, text, hints]: [Row, Text, Rows] = await Promise.all([
    ui.tabs({ tabs: [{ id: 'a', label: 'One' }], active: 'a', width, focused: false }),
    ui.wrap({ text: 'Water the tomatoes', width, rows: 3 }),
    ui.keyHints({ hints: [{ key: 'Esc', label: 'close', id: 'close' }], width, click: 'key:' }),
  ])
  const part: Node = { ...hints, children: hints.children.slice(0, 1), height: 1 }
  const styled: Node = { ...text, variable: 'muted', bold: true }
  return { type: 'col', children: [tabs, styled, part] }
}

/** The roles are the theme variables of tx, no more and no less. */
export const toVariable = (role: Role): ThemeVariable => role
export const toRole = (variable: ThemeVariable): Role => variable

// @ts-expect-error A key hint needs a label.
export const incomplete: KeyHintsRequest = { hints: [{ key: 'Esc' }] }
// @ts-expect-error tx refuses `undefined`: leave the member out instead.
export const undefinedWidth: KeyHintsRequest = { hints: [], width: undefined }
