import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile, optimize } from '@tailwindcss/node'
import { describe, expect, it } from 'vitest'
import packageJson from '../../../package.json'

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

  it('outlines a highlighted option in flat, and only there', async () => {
    const compiler = await compile('@import "./src/styles/globals.css";', {
      base: join(here, '../../..'),
      onDependency() {},
    })
    const css = compiler.build(['bar-highlight', 'bar-selected'])
    expect(css.match(/outline: .+ solid .+;/g)).toEqual(['outline: 1px solid var(--ring);'])
    const outline = css.indexOf('outline: 1px solid')
    expect(css.lastIndexOf('.bar-highlight {', outline)).toBeGreaterThan(
      css.lastIndexOf('.bar-selected {', outline),
    )
    const block = ruleBlock(css, ':where(:root[data-fx-theme="flat"]) &')
    expect(block).toContain('outline: 1px solid var(--ring);')
    expect(block).toContain('outline-offset: -1px;')
  })

  it('replaces the text colours of Recharts in no layer and without specificity, so that an !important class wins', async () => {
    const compiler = await compile('@import "./src/styles/globals.css";', {
      base: join(here, '../../..'),
      onDependency() {},
    })
    const css = optimize(compiler.build([]), { minify: true }).code
    const start = css.indexOf(':where([data-slot=chart])')
    expect(start).toBeGreaterThan(-1)
    const before = css.slice(0, start)
    expect(before.match(/\{/g)?.length).toBe(before.match(/\}/g)?.length)

    const rule = css.slice(start, css.indexOf('}', start) + 1)
    // Nothing outside `:where()`, which would add specificity.
    expect(rule).toMatch(
      /^:where\(\[data-slot=chart\]\) :where\(.+\)\{fill:var\(--muted-foreground\)!important\}$/,
    )
    // Exactly as browsers write the colours into the attribute, and only for `fill` itself.
    expect(rule.match(/style.="[^"]+"/g)).toEqual([
      'style^="fill: rgb(102, 102, 102)"',
      'style*="; fill: rgb(102, 102, 102)"',
      'style^="fill: rgb(204, 204, 204)"',
      'style*="; fill: rgb(204, 204, 204)"',
      'style^="fill: rgb(128, 128, 128)"',
      'style*="; fill: rgb(128, 128, 128)"',
    ])
  })

  it('derives every Prose colour from the text colour around it', () => {
    const block = ruleBlock(globalsCss, '[data-slot="prose"]')
    const colors = [...block.matchAll(/--tw-prose-([\w-]+): (.+);/g)].map((match) => match.slice(1))
    expect(colors).toHaveLength(18)
    for (const [name, value] of colors)
      expect(value, name).toMatch(
        /^(currentColor|color-mix\(in oklab, currentColor (\d+%|var\(--prose-muted, 80%\)), transparent\))$/,
      )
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
