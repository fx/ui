import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(import.meta.dirname, '../..')
const css = readFileSync(join(src, 'browser/index.css'), 'utf8')

/** Every class with a `dark:` variant in the files the stylesheet is built from. */
function darkClasses(): string[] {
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter(
    (path) => /\.tsx?$/.test(path) && !/__tests__|\.stories\.|^browser/.test(path),
  )
  const classes = files.flatMap(
    (path) => readFileSync(join(src, path), 'utf8').match(/[^\s"'`]*\bdark:[^\s"'`]+/g) ?? [],
  )
  return [...new Set(classes)]
}

describe('dark: classes in the browser stylesheet', () => {
  it('finds the classes that components use', () => {
    expect(darkClasses()).toContain('dark:scheme-dark')
  })

  it.each(darkClasses())('has a rule that makes %s follow color-scheme', (name) => {
    const escaped = name.replace(/[^\w-]/g, '\\$&')
    const selectors = [...css.matchAll(/\.((?:[\w-]|\\.)+)/g)].map(([, selector]) => selector)
    expect(selectors).toContain(escaped)
  })
})
