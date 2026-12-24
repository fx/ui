import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { renderDocs } from '../render'
import { colors, fonts, type HostRole, hostRoles, type Oklch, radiusScale } from '../tokens'
import { contrastRatio, hexLuminance, oklchLuminance } from './contrast'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, '../../styles/tokens.css'), 'utf8')

type Mode = 'light' | 'dark'
type Host = Partial<Record<HostRole, string>>

const modes: Mode[] = ['light', 'dark']
const entries = Object.entries(colors)

/** tx's default theme: its foreground, and its dimmed colour for the dim roles. */
const txDefaults: Record<HostRole, string> = {
  chrome: '#8a8a8a',
  content: '#d4d4d4',
  cursor: '#d4d4d4',
  marker: '#8a8a8a',
  muted: '#8a8a8a',
  strong: '#d4d4d4',
  positive: '#d4d4d4',
  caution: '#d4d4d4',
  danger: '#d4d4d4',
}

function token(name: string) {
  const found = colors[name]
  if (!found) throw new Error(`Unknown token ${name}`)
  return found
}

function oklchText({ l, c, h, alpha }: Oklch): string {
  return `oklch(${l} ${c} ${h}${alpha === undefined ? '' : ` / ${Math.round(alpha * 100)}%`})`
}

/** The luminance below which the generated rule picks white. */
function whiteThreshold(): number {
  const match = css.match(/--on-tx-danger: color\(\s*from var\(--tx-danger\)[^;]*\(([\d.]+) - y\)/)
  if (!match) throw new Error('Missing the --on-tx-danger rule')
  return Number(match[1])
}

function legibleHex(fill: string): string {
  return hexLuminance(fill) < whiteThreshold() ? '#ffffff' : '#000000'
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
  return reference[1] ? legibleHex(supplied) : supplied
}

function luminance(name: string, mode: Mode, host: Host = {}): number {
  const value = resolve(name, mode, host)
  return value.startsWith('#') ? hexLuminance(value) : oklchLuminance(token(name)[mode])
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
    ]) {
      expect(description, name).not.toBe('')
      expect(docs).toContain(`\`--${name}\``)
      expect(docs).toContain(description)
    }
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
        expect(value).toBe('#ffffff')
      else expect(value).toBe(oklchText(color[mode]))
    }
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
})
