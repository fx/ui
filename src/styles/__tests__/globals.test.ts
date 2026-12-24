import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from '@tailwindcss/node'
import { describe, expect, it } from 'vitest'
import packageJson from '../../../package.json'
import { contrastRatio, oklchLuminance } from '../../tokens/__tests__/contrast'
import type { Oklch } from '../../tokens/tokens'

/**
 * `globals.css` and the `tokens.css` it imports are published and re-parsed inside the consumer's Tailwind
 * build, so every bare specifier it names is resolved from the *consumer's*
 * `node_modules`. Anything it references therefore has to reach them as a
 * runtime dependency; a devDependency fails their build outright with
 * "Can't resolve ...".
 *
 * Tailwind itself is the exception: it is the compiler running the build, so
 * it is necessarily already installed and cannot be supplied from here.
 */
const CONSUMER_PROVIDED = new Set(['tailwindcss'])

const here = dirname(fileURLToPath(import.meta.url))
const globalsCss = readFileSync(join(here, '..', 'globals.css'), 'utf8')
const tokensCss = readFileSync(join(here, '..', 'tokens.css'), 'utf8')

function packageNameOf(specifier: string): string {
  const segments = specifier.split('/')
  return specifier.startsWith('@') ? segments.slice(0, 2).join('/') : (segments[0] ?? specifier)
}

function referencedPackages(): string[] {
  const references = `${globalsCss}\n${tokensCss}`.matchAll(
    /^\s*@(?:import|plugin)\s+["']([^"']+)["']/gm,
  )
  const names = [...references]
    .map((match) => match[1] ?? '')
    .filter(
      (specifier) => specifier !== '' && !specifier.startsWith('.') && !specifier.startsWith('/'),
    )
    .map(packageNameOf)
    .filter((name) => !CONSUMER_PROVIDED.has(name))
  return [...new Set(names)]
}

function ruleBlock(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`)
  if (start === -1) throw new Error(`Missing ${selector} block`)
  return css.slice(start, css.indexOf('}', start))
}

function oklchVar(block: string, name: string): Oklch {
  const match = block.match(new RegExp(`--${name}:\\s*oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\);`))
  if (!match) throw new Error(`Missing opaque oklch value for --${name}`)
  return { l: Number(match[1]), c: Number(match[2]), h: Number(match[3]) }
}

function contrast(x: Oklch, y: Oklch): number {
  return contrastRatio(oklchLuminance(x), oklchLuminance(y))
}

const identityTones = [1, 2, 3, 4, 5, 6, 7, 8]

describe.each([
  ['light', ':root'],
  ['dark', '.dark'],
])('identity tokens (%s)', (_, selector) => {
  const block = ruleBlock(tokensCss, selector)

  it('calibrates its contrast maths against known values', () => {
    expect(contrast({ l: 1, c: 0, h: 0 }, { l: 0, c: 0, h: 0 })).toBeCloseTo(21, 1)
  })

  it.each(identityTones)('keeps identity-%i foreground text at 4.5:1 or more', (tone) => {
    const fill = oklchVar(block, `identity-${tone}`)
    const text = oklchVar(block, `identity-${tone}-foreground`)
    expect(contrast(fill, text)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(identityTones)('keeps identity-%i at 3:1 or more against the card', (tone) => {
    expect(
      contrast(oklchVar(block, `identity-${tone}`), oklchVar(block, 'card')),
    ).toBeGreaterThanOrEqual(3)
  })
})

describe('globals.css', () => {
  it('registers imported theme tokens, typography, and animations in Tailwind', async () => {
    const compiler = await compile('@import "./src/styles/globals.css";', {
      base: join(here, '../../..'),
      onDependency() {},
    })
    const css = compiler.build([
      'bg-primary',
      'prose',
      'animate-collapsible-down',
      'motion-reduce:transition-none',
      'bg-identity-3',
      'text-identity-3-foreground',
      'hover:bg-destructive-hover',
    ])
    expect(css).toContain('background-color: var(--primary)')
    expect(css).toContain('.prose')
    expect(css).toContain('animation: collapsible-panel-down')
    expect(css).toContain('prefers-reduced-motion: reduce')
    expect(css).toContain('transition-property: none')
    expect(css).toContain('background-color: var(--identity-3)')
    expect(css).toContain('color: var(--identity-3-foreground)')
    expect(css).toContain('var(--destructive) 90%')
  })

  it('maps Prose typography colours onto theme tokens', () => {
    const block = ruleBlock(globalsCss, '[data-slot="prose"]')
    for (const [name, token] of [
      ['body', 'foreground'],
      ['headings', 'foreground'],
      ['links', 'foreground'],
      ['code', 'foreground'],
      ['pre-code', 'foreground'],
      ['bullets', 'muted-foreground'],
      ['quotes', 'muted-foreground'],
      ['hr', 'border'],
      ['td-borders', 'border'],
      ['pre-bg', 'muted'],
      ['kbd-shadows', 'border'],
    ]) {
      expect(block).toContain(`--tw-prose-${name}: var(--${token});`)
    }
  })

  it('references at least one external package', () => {
    // Guards the guard: a regex that silently stops matching would otherwise
    // turn this suite into a no-op.
    expect(referencedPackages().length).toBeGreaterThan(0)
  })

  it.each(referencedPackages())('declares %s as a runtime dependency', (name) => {
    // Defaulted so a missing field fails on the assertion rather than throwing
    // a TypeError that hides which package is actually undeclared.
    expect(Object.keys(packageJson.dependencies ?? {})).toContain(name)
  })

  it.each(referencedPackages())('does not leave %s in devDependencies only', (name) => {
    expect(Object.keys(packageJson.devDependencies ?? {})).not.toContain(name)
  })
})
