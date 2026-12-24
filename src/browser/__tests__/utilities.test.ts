import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { compile } from '@tailwindcss/node'
import { describe, expect, it } from 'vitest'
import { expandPattern, utilityClasses } from '../utilities'

describe('expandPattern', () => {
  it('returns a plain class as it is', () => {
    expect(expandPattern('grow')).toEqual(['grow'])
  })

  it('combines the options of every brace', () => {
    expect(expandPattern('{sm,md}:gap-{0,1}')).toEqual([
      'sm:gap-0',
      'sm:gap-1',
      'md:gap-0',
      'md:gap-1',
    ])
  })
})

describe('utility classes', () => {
  const classes = utilityClasses()

  it('lists each class once', () => {
    expect(classes).toEqual([...new Set(classes)])
  })

  it('has a rule in the stylesheet for every class', async () => {
    const base = join(import.meta.dirname, '..')
    const compiler = await compile(readFileSync(join(base, 'index.css'), 'utf8'), {
      base,
      onDependency() {},
    })
    const css = compiler.build(classes)
    const selectors = new Set([...css.matchAll(/\.((?:[\w-]|\\.)+)/g)].map(([, name]) => name))
    const missing = classes.filter((name) => !selectors.has(name.replace(':', '\\:')))
    expect(missing).toEqual([])
  })
})
