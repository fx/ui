// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'

const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8')

afterEach(() => {
  vi.unstubAllGlobals()
})

it('docs/cells.md shows the example that the type check covers', () => {
  const [, example] =
    read('../../docs/cells.md').match(/## Example[\s\S]*?```ts\n([\s\S]*?)```/) ?? []
  expect(example).toBe(read('example.ts').replace('../../src/cells/api.ts', './ui-cells.ts'))
})

it('the example stays on the tab of the first click of a double click', async () => {
  const mount = vi.fn()
  vi.stubGlobal('tx', {
    use: () => ({ tabs: async () => ({ type: 'text', text: '' }) }),
    sleep: async () => {},
    mount,
  })
  await import('./example.ts')
  const [screen] = mount.mock.calls[0]

  // The tabs can scroll after the first click, which puts another one under the mouse
  screen.event({ type: 'click', id: 'tab:tools', count: 1 })
  screen.event({ type: 'click', id: 'tab:seeds', count: 2 })

  const { children } = screen.view({ columns: 10, rows: 2 })
  expect(children[1].text).toBe('The tools go here')
})
