// The entry of the tx plugin `ui`. tx fetches this directory alone, removes the types and runs it,
// so nothing here may import a file from outside it or a package. See docs/cells.md.
import type { Cells, KeyHintsRequest, TabsRequest, WrapRequest } from './api.ts'
import { keyHints } from './key-hints.ts'
import { tabs } from './tabs.ts'
import { wrap } from './wrap.ts'

type Provided = {
  [Name in keyof Cells]: (call: unknown, request: unknown) => Awaited<ReturnType<Cells[Name]>>
}

declare const tx: { provide(functions: Provided): void }

const kinds = {
  text: { words: 'text', is: (value: unknown) => typeof value === 'string' },
  name: { words: 'text that is not empty', is: (value: unknown) => value !== '' },
  list: { words: 'a list', is: Array.isArray },
  flag: { words: 'true or false', is: (value: unknown) => typeof value === 'boolean' },
  size: {
    words: 'a whole number above 0',
    is: (value: unknown) => Number.isSafeInteger(value) && Number(value) > 0,
  },
}

type Members = Record<string, keyof typeof kinds | `${keyof typeof kinds}?`>

const maxText = 50_000

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

/** Checks the members of an object. Those with a `?` can be missing, and others are ignored. */
function check(owner: string, value: unknown, members: Members, item = ''): void {
  assert(typeof value === 'object' && value, `${owner}: ${item || 'the request'} must be an object`)
  for (const [name, kind] of Object.entries(members)) {
    const member = (value as Record<string, unknown>)[name]
    if (kind.endsWith('?') && member === undefined) continue
    const { is, words } = kinds[kind.replace('?', '') as keyof typeof kinds]
    assert(is(member), `${owner}: ${item && `${item}.`}${name} must be ${words}`)
  }
}

tx.provide({
  tabs: (_call, value) => {
    check('tabs', value, {
      tabs: 'list',
      active: 'text?',
      width: 'size?',
      focused: 'flag?',
      click: 'text?',
    })
    const request = value as TabsRequest
    const needsId = request.click !== undefined || request.active !== undefined
    for (const [index, tab] of request.tabs.entries()) {
      check('tabs', tab, { id: 'text', label: 'text' }, `tabs[${index}]`)
      if (needsId) check('tabs', tab, { id: 'name' }, `tabs[${index}]`)
    }
    return tabs(request)
  },
  wrap: (_call, value) => {
    check('wrap', value, { text: 'text', width: 'size', rows: 'size?' })
    const request = value as WrapRequest
    assert(request.text.length <= maxText, 'wrap: text must be at most 50,000 UTF-16 units long')
    return wrap(request)
  },
  keyHints: (_call, value) => {
    check('keyHints', value, { hints: 'list', width: 'size?', rows: 'size?', click: 'text?' })
    const request = value as KeyHintsRequest
    for (const [index, hint] of request.hints.entries()) {
      check('keyHints', hint, { key: 'text', label: 'text', id: 'text?' }, `hints[${index}]`)
      if (request.click !== undefined) check('keyHints', hint, { id: 'name?' }, `hints[${index}]`)
    }
    return keyHints(request)
  },
})
