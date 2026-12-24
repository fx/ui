import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(import.meta.dirname, '../..')
const css = readFileSync(join(src, 'browser/index.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** The class each selector starts with. Leaves out selectors that also need another element. */
const answered = [...css.matchAll(/([^{};]+)\{/g)]
  .flatMap(([, selectors = '']) => selectors.split(','))
  .map((selector) => selector.trim())
  .filter((selector) => !/[\s>+~]/.test(selector))
  .map((selector) => selector.match(/^\.((?:[\w-]|\\.)+)/)?.[1])

/** Every class with a `dark:` variant in the files the stylesheet is built from. */
function darkClasses(): string[] {
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter(
    (path) => /\.tsx?$/.test(path) && !/__tests__|\.stories\.|^browser/.test(path),
  )
  const classes = files.flatMap(
    (path) => readFileSync(join(src, path), 'utf8').match(/[^\s"'`]*\bdark:[^\s"'`]+/g) ?? [],
  )
  // A leading dot makes it a selector, such as the one in src/tokens/render.ts.
  return [...new Set(classes)].filter((name) => !name.startsWith('.'))
}

describe('dark: classes in the browser stylesheet', () => {
  it('finds the classes that components use', () => {
    expect(darkClasses()).toContain('dark:scheme-dark')
  })

  it.each(darkClasses())('has a rule that makes %s follow color-scheme', (name) => {
    const escaped = name.replace(/[^\w-]/g, '\\$&')
    expect(answered).toContain(escaped)
  })
})
