// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const read = (path: string) => readFileSync(join(import.meta.dirname, path), 'utf8')

it('docs/cells.md shows the example that the type check covers', () => {
  const [, example] =
    read('../../docs/cells.md').match(/## Example[\s\S]*?```ts\n([\s\S]*?)```/) ?? []
  expect(example).toBe(read('example.ts').replace('../../src/cells/api.ts', './ui-cells.ts'))
})
