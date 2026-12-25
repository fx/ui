// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import ts from 'typescript'
import { beforeAll, describe, expect, it, vi } from 'vitest'

type Provided = Record<string, (call: unknown, request: unknown) => unknown>

const directory = join(import.meta.dirname, '..')
const call = { caller: { marketplace: 'garden', plugin: 'beds' } }
let provided: Provided

const run = (name: string, request: unknown) => provided[name]?.(call, request)

beforeAll(async () => {
  const provide = vi.fn<(functions: Provided) => void>()
  vi.stubGlobal('tx', { provide })
  await import('../index')
  vi.unstubAllGlobals()
  expect(provide).toHaveBeenCalledOnce()
  provided = provide.mock.calls[0]?.[0] ?? {}
})

const tabs = [{ id: 'a', label: 'One' }]
const hints = [{ key: 'Esc', label: 'close' }]

describe('the provided functions', () => {
  it('are those of the public types', () => {
    expect(Object.keys(provided)).toEqual(['tabs', 'wrap', 'keyHints'])
  })

  it.each([
    ['tabs', { tabs, active: 'a', width: 9, focused: false, click: 'tab:' }],
    ['tabs', { tabs: [{ id: 'a\nb', label: '\ud83d' }], click: 'tab:' }],
    ['tabs', { tabs: [] }],
    ['wrap', { text: 'a\ud83d b', width: 1, rows: 1 }],
    ['wrap', { text: '', width: 1 }],
    [
      'keyHints',
      { hints: [{ ...hints[0], id: 'close', label: '\ud83d' }], width: 3, rows: 1, click: 'key:' },
    ],
    ['keyHints', { hints }],
  ])('%s returns data that tx takes', (name, request) => {
    const visit = (value: unknown): void => {
      if (typeof value === 'string') expect(value).not.toMatch(/\p{Surrogate}/u)
      else if (typeof value === 'number')
        expect(Number.isInteger(value) && !Object.is(value, -0)).toBe(true)
      else if (typeof value === 'object' && value) Object.values(value).forEach(visit)
      else expect(value).toBeTypeOf('boolean')
    }
    visit(run(name, request))
  })

  it('ignore members that they do not know', () => {
    const extra = { colour: 1 }
    expect(run('tabs', { tabs: [{ ...tabs[0], ...extra }], ...extra })).toEqual(
      run('tabs', { tabs }),
    )
  })

  it.each([
    ['tabs', undefined, 'the request must be an object'],
    ['wrap', 'text', 'the request must be an object'],
    ['keyHints', null, 'the request must be an object'],
    ['tabs', {}, 'tabs must be a list'],
    ['tabs', { tabs: [null] }, 'tabs[0] must be an object'],
    ['tabs', { tabs: [...tabs, { id: 'b' }] }, 'tabs[1].label must be text'],
    ['tabs', { tabs: [{ id: 1, label: '' }] }, 'tabs[0].id must be text'],
    ['tabs', { tabs, active: 1 }, 'active must be text'],
    ['tabs', { tabs, width: 0 }, 'width must be a whole number above 0'],
    ['tabs', { tabs, width: 1.5 }, 'width must be a whole number above 0'],
    ['tabs', { tabs, width: null }, 'width must be a whole number above 0'],
    ['tabs', { tabs, focused: 'yes' }, 'focused must be true or false'],
    ['tabs', { tabs, click: true }, 'click must be text'],
    [
      'tabs',
      { tabs: [{ id: '', label: '' }], click: 'a' },
      'tabs[0].id must be text that is not empty',
    ],
    [
      'tabs',
      { tabs: [{ id: '', label: '' }], active: '' },
      'tabs[0].id must be text that is not empty',
    ],
    ['wrap', { width: 1 }, 'text must be text'],
    ['wrap', { text: '' }, 'width must be a whole number above 0'],
    ['wrap', { text: '', width: 1, rows: -1 }, 'rows must be a whole number above 0'],
    [
      'wrap',
      { text: 'a'.repeat(50_001), width: 1 },
      'text must be at most 50,000 UTF-16 units long',
    ],
    ['keyHints', { hints: 'Esc' }, 'hints must be a list'],
    ['keyHints', { hints: [{ key: 'Esc' }] }, 'hints[0].label must be text'],
    ['keyHints', { hints: [{ ...hints[0], id: 1 }] }, 'hints[0].id must be text'],
    [
      'keyHints',
      { hints: [{ ...hints[0], id: '' }], click: 'a' },
      'hints[0].id must be text that is not empty',
    ],
    ['keyHints', { hints, rows: '1' }, 'rows must be a whole number above 0'],
  ])('%s refuses %j', (name, request, message) => {
    expect(() => run(name, request)).toThrow(new Error(`${name}: ${message}`))
  })

  it('take an empty id that nothing needs, and the longest text', () => {
    expect(() => run('tabs', { tabs: [{ id: '', label: '' }] })).not.toThrow()
    expect(() => run('keyHints', { hints: [{ ...hints[0], id: '' }] })).not.toThrow()
    expect(() => run('wrap', { text: 'a'.repeat(50_000), width: 9 })).not.toThrow()
  })
})

// tx fetches only the directory of the entry, removes the types and runs the rest as it is.
describe('the source', () => {
  const files = readdirSync(directory).filter((name) => name.endsWith('.ts'))
  const read = (name: string) => readFileSync(join(directory, name), 'utf8')

  it.each(files)('%s imports only files beside it, by their full name', (name) => {
    const { importedFiles } = ts.preProcessFile(read(name))
    for (const { fileName } of importedFiles) {
      expect(fileName).toMatch(/^\.\/[\w-]+\.ts$/)
      expect(existsSync(join(directory, dirname(name), fileName))).toBe(true)
    }
  })

  it.each(files)('%s does not use Intl, which tx does not have', (name) => {
    const code = read(name).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    expect(code).not.toMatch(/\bIntl\b|\blocale|toLocale/i)
  })

  it('has public types that need no other file', () => {
    expect(ts.preProcessFile(read('api.ts')).importedFiles).toEqual([])
  })
})
