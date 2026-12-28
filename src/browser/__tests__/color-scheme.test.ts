import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(import.meta.dirname, '../..')
const read = (path: string) => readFileSync(join(src, path), 'utf8')

/** Every class with a `dark:` variant in the files the stylesheets are built from. */
function darkClasses(): string[] {
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter(
    (path) => /\.tsx?$/.test(path) && !/__tests__|\.stories\.|^browser/.test(path),
  )
  const classes = files.flatMap((path) => read(path).match(/[^\s"'`]*\bdark:[^\s"'`]+/g) ?? [])
  // A leading dot makes it a selector, such as the one in src/tokens/render.ts.
  return [...new Set(classes)].filter((name) => !name.startsWith('.'))
}

describe('dark: classes', () => {
  // In the browser stylesheet the colours follow `color-scheme`, so a `dark:` class would need a
  // rule of its own there. What differs between the modes is the value of a token instead.
  it('are not used by components, but for the scheme of native controls', () => {
    expect(darkClasses()).toEqual(['dark:scheme-dark'])
  })

  it('have a rule that makes that one follow color-scheme', () => {
    expect(read('browser/index.css')).toContain('.dark\\:scheme-dark {')
  })
})
