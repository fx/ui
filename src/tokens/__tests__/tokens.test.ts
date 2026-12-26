import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { renderBrowserCss, renderCss, renderDocs } from '../render'
import {
  animations,
  colors,
  fonts,
  type HostRole,
  hostRoles,
  type Oklch,
  radiusScale,
} from '../tokens'
import { contrastRatio, hexLuminance, oklchLuminance } from './contrast'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, '../../styles/tokens.css'), 'utf8')
const globalsCss = readFileSync(join(here, '../../styles/globals.css'), 'utf8')

type Mode = 'light' | 'dark'
type Host = Partial<Record<HostRole, string>>

const modes: Mode[] = ['light', 'dark']
const entries = Object.entries(colors)

/** tx's default theme: its foreground, its dimmed colour for the dim roles, its status colours. */
const txDefaults: Record<HostRole, string> = {
  chrome: '#8a8a8a',
  content: '#d4d4d4',
  cursor: '#d4d4d4',
  marker: '#8a8a8a',
  muted: '#8a8a8a',
  strong: '#d4d4d4',
  positive: '#6ed892',
  caution: '#f7d710',
  danger: '#fb5c3d',
}

function token(name: string) {
  const found = colors[name]
  if (!found) throw new Error(`Unknown token ${name}`)
  return found
}

function oklchText({ l, c, h, alpha }: Oklch): string {
  return `oklch(${l} ${c} ${h}${alpha === undefined ? '' : ` / ${Math.round(alpha * 100)}%`})`
}

/** Relative luminance of a `#rrggbb` or `color(xyz-d65 …)` colour; for the latter it is Y. */
function colorLuminance(value: string): number {
  return value.startsWith('#') ? hexLuminance(value) : Number(value.split(' ')[2])
}

/** Evaluates the generated rule for text on the host's danger colour. */
function legibleOnDanger(fill: string): string {
  const step = 'clamp\\(0, \\(([\\d.]+) - y\\) \\* (-?[\\w.]+), 1\\)'
  const scaled = `calc\\(([\\d.]+) \\* ${step}\\)`
  const rule = `--on-tx-danger: color\\( from var\\(--tx-danger\\) xyz-d65 ${scaled} ${step} ${scaled} \\);`
  const found = css.replace(/\s+/g, ' ').match(new RegExp(rule))
  if (!found) throw new Error('The --on-tx-danger rule does not have the expected form')
  const [, xFactor, xLimit, xSlope, yLimit, ySlope, zFactor, zLimit, zSlope] = found
  const y = colorLuminance(fill)
  const channel = (limit = '', slope = '', factor = '1') => {
    const steepness = Number(slope.replace('infinity', 'Infinity'))
    if (Number.isNaN(steepness)) throw new Error(`Unknown multiplier ${slope}`)
    // CSS turns the NaN of 0 * infinity into 0.
    return Number(factor) * (Math.min(1, Math.max(0, (Number(limit) - y) * steepness)) || 0)
  }
  return `color(xyz-d65 ${channel(xLimit, xSlope, xFactor)} ${channel(yLimit, ySlope)} ${channel(zLimit, zSlope, zFactor)})`
}

/** What the generated declaration computes to when the host sets `host`. */
function resolve(name: string, mode: Mode, host: Host = {}): string {
  const start = css.indexOf(mode === 'light' ? ':root {' : '.dark {')
  const block = css.slice(start, css.indexOf('}', start))
  const value = block.match(new RegExp(`--${name}: (.+);`))?.[1]
  if (value === undefined) throw new Error(`Missing --${name} in ${mode}`)
  const reference = value.match(/^var\(--(on-)?tx-(\w+), (.+)\)$/)
  if (!reference) return value
  const supplied = host[reference[2] as HostRole]
  if (supplied === undefined) return reference[3] ?? ''
  return reference[1] ? legibleOnDanger(supplied) : supplied
}

function luminance(name: string, mode: Mode, host: Host = {}): number {
  const value = resolve(name, mode, host)
  return value.startsWith('oklch') ? oklchLuminance(token(name)[mode]) : colorLuminance(value)
}

function contrast(text: string, surface: string, mode: Mode, host: Host = {}): number {
  return contrastRatio(luminance(text, mode, host), luminance(surface, mode, host))
}

describe('token data', () => {
  it('describes every token', () => {
    const docs = renderDocs()
    for (const [name, { description }] of [
      ...entries,
      ...Object.entries(radiusScale),
      ...Object.entries(fonts),
      ...Object.entries(animations),
    ]) {
      expect(description, name).not.toBe('')
      expect(docs).toContain(`\`--${name}\``)
      expect(docs).toContain(description)
    }
  })

  it.each(Object.entries(animations))('names existing keyframes for %s', (_, { keyframes }) => {
    expect(globalsCss).toContain(`@keyframes ${keyframes} {`)
  })

  it('refers only to tokens that exist, and gives each at most one way to follow the host', () => {
    for (const [name, { on = [], legibleOn, role }] of entries) {
      for (const surface of on) expect(colors, name).toHaveProperty(surface)
      if (legibleOn !== undefined) {
        expect(token(legibleOn).role, name).toBeDefined()
        expect(role, name).toBeUndefined()
      }
    }
  })

  it('accounts for every host role: a token takes it, or it says why none does', () => {
    for (const [role, { unused }] of Object.entries(hostRoles)) {
      const taken = entries.some(([, color]) => color.role === role)
      expect(unused !== undefined, role).toBe(!taken)
    }
  })
})

describe.each(modes)('host theme (%s)', (mode) => {
  it.each(entries)('keeps its own value for %s when the host sets nothing', (name, color) => {
    expect(resolve(name, mode)).toBe(oklchText(color[mode]))
  })

  it.each(entries)('gives %s the colour of its role, and of no other', (name, color) => {
    for (const role of Object.keys(hostRoles) as HostRole[]) {
      const value = resolve(name, mode, { [role]: '#123456' })
      if (color.role === role) expect(value).toBe('#123456')
      else if (color.legibleOn && token(color.legibleOn).role === role)
        expect(value).toBe('color(xyz-d65 0.9505 1 1.089)')
      else expect(value).toBe(oklchText(color[mode]))
    }
  })
})

describe('browser stylesheet', () => {
  const browserCss = renderBrowserCss()
    .replace(/\s+/g, ' ')
    .replace(/\( | (?=\))/g, (space) => space.trim())
  const lightDark = (name: string) =>
    `light-dark(${oklchText(token(name).light)}, ${oklchText(token(name).dark)})`

  const declaration = (selector: string, name: string) => {
    const start = browserCss.indexOf(`${selector} {`)
    const block = start < 0 ? '' : browserCss.slice(start, browserCss.indexOf('}', start))
    return block.match(new RegExp(` --${name}: (.+?);`))?.[1]
  }

  it.each(entries)('has both values of %s, behind the host colours it takes', (name, color) => {
    let value =
      oklchText(color.light) === oklchText(color.dark) ? oklchText(color.light) : lightDark(name)
    if (color.role) value = `var(--tx-${color.role}, ${value})`
    if (color.legibleOn) value = `var(--on-tx-${token(color.legibleOn).role}, ${value})`
    if (color.canvas) value = `var(--tx-${color.canvas}, ${value})`
    expect(declaration(':root', name)).toBe(value)
  })

  it.each(entries)('inherits %s below the root element', (name) => {
    expect(declaration('.dark:where(:not(:root))', name)).toBe('inherit')
  })

  it('inherits every legible text colour below the root element', () => {
    const names = [...renderCss().matchAll(/--(on-tx-[\w-]+):/g)].map(([, name = '']) => name)
    expect(names).not.toHaveLength(0)
    for (const name of names) expect(declaration('.dark:where(:not(:root))', name)).toBe('inherit')
  })

  it("prefers the page's own background and text colours", () => {
    expect(browserCss).toContain(`--background: var(--tx-background, ${lightDark('background')});`)
    expect(browserCss).toContain(
      `--foreground: var(--tx-foreground, var(--tx-content, ${lightDark('foreground')}));`,
    )
  })
})

describe('readability with a host theme', () => {
  const pairs = entries.flatMap(([name, { role, on = [] }]) =>
    role ? on.map((surface) => [name, surface] as const) : [],
  )
  // Already below 4.5:1 without a host; a host must not make them worse.
  const quiet = (name: string, surface: string) =>
    name === 'muted-foreground' && (surface === 'muted' || surface === 'accent')

  it('covers the mapped text tokens', () => {
    expect(new Set(pairs.map(([name]) => name))).toEqual(
      new Set([
        'foreground',
        'card-foreground',
        'popover-foreground',
        'secondary-foreground',
        'muted-foreground',
        'accent-foreground',
        'destructive',
      ]),
    )
  })

  it.each(pairs)("keeps %s readable on %s with tx's default colours", (name, surface) => {
    const minimum = quiet(name, surface) ? contrast(name, surface, 'light') : 4.5
    expect(contrast(name, surface, 'dark', txDefaults)).toBeGreaterThanOrEqual(minimum)
  })

  it.each(['background', 'card', 'popover'])('keeps the focus ring visible on %s', (surface) => {
    expect(contrast('ring', surface, 'dark', txDefaults)).toBeGreaterThanOrEqual(3)
  })

  it.each(modes)('keeps destructive-foreground at 4.5:1 or more on its own fill (%s)', (mode) => {
    expect(contrast('destructive-foreground', 'destructive', mode)).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps destructive-foreground at 4.5:1 or more on any danger colour', () => {
    const steps = ['00', '20', '40', '60', '80', 'a0', 'c0', 'e0', 'ff']
    const fills = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => `#${r}${g}${b}`)))
    // Every grey as well, for a fine sweep across the threshold.
    for (let v = 0; v < 256; v++) fills.push(`#${v.toString(16).padStart(2, '0').repeat(3)}`)
    for (const danger of fills) {
      expect(
        contrast('destructive-foreground', 'destructive', 'dark', { danger }),
        danger,
      ).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each([
    0, 0.178, 0.1789995, 0.179, 0.1790005, 0.18, 1,
  ])('picks exactly black or white for a danger luminance of %d', (y) => {
    const host = { danger: `color(xyz-d65 ${0.9505 * y} ${y} ${1.089 * y})` }
    expect([0, 1]).toContain(luminance('destructive-foreground', 'dark', host))
    expect(contrast('destructive-foreground', 'destructive', 'dark', host)).toBeGreaterThanOrEqual(
      4.5,
    )
  })
})
