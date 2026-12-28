import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { compile } from '@tailwindcss/node'
import { transform } from 'lightningcss'
import { describe, expect, it } from 'vitest'
import { barColors, type Mode, oklch, renderBrowserCss, renderCss, renderDocs } from '../render'
import {
  controlSizes,
  radius,
  radiusScale,
  type ThemeName,
  themeColors,
  themeNames,
  themeTokens,
} from '../themes'
import { animations, fonts, type HostRole, hostRoles, textSizes } from '../tokens'
import { type Browser, customProperty, inScheme, modernBrowser, parseRules } from './cascade'
import { contrastRatio, hexLuminance, inSrgb, oklchHex, oklchLuminance } from './contrast'

const modes: Mode[] = ['light', 'dark']
const combinations = themeNames.flatMap((theme) => modes.map((mode) => [theme, mode] as const))
const palettes = { webtui: themeColors('webtui'), flat: themeColors('flat') }
const names = Object.keys(themeTokens)
const roles = Object.keys(hostRoles) as HostRole[]

function token(theme: ThemeName, name: string) {
  const found = palettes[theme][name]
  if (!found) throw new Error(`Unknown token ${name}`)
  return found
}

const own = (theme: ThemeName, mode: Mode, name: string) => oklch(token(theme, name)[mode])

/** What each distribution gives a page. The browser stylesheet comes after that of the package. */
const stylesheets = {
  package: renderCss(),
  browser: renderCss() + renderBrowserCss(),
}
type Distribution = keyof typeof stylesheets
const distributions = Object.keys(stylesheets) as Distribution[]
const parsed = {
  package: parseRules(stylesheets.package),
  browser: parseRules(stylesheets.browser),
}

interface PageOptions {
  /** The value of `data-fx-theme`, absent when undefined. */
  theme?: string | undefined
  mode?: Mode
  distribution?: Distribution
  /** Values of `--tx-*` variables on the root element. */
  host?: Record<string, string>
  browser?: Partial<Browser>
  /** The page's own rules, after the library's. */
  css?: string
}

function openPage({
  theme,
  mode = 'light',
  distribution = 'package',
  host = {},
  browser: changes,
  css = '',
}: PageOptions = {}) {
  const page = document.implementation.createHTMLDocument()
  const root = page.documentElement
  page.body.innerHTML = '<section><p></p></section>'
  const browser = { ...modernBrowser, ...changes }
  const byScheme = distribution === 'browser' && browser.lightDark
  if (theme !== undefined) root.dataset.fxTheme = theme
  if (!byScheme) root.classList.toggle('dark', mode === 'dark')
  for (const [role, value] of Object.entries(host)) root.style.setProperty(`--tx-${role}`, value)
  const rules = css ? [...parsed[distribution], ...parseRules(css)] : parsed[distribution]
  const cache = new Map<string, string | undefined>()
  return {
    root,
    body: page.body,
    section: page.querySelector('section') as HTMLElement,
    text: page.querySelector('p') as HTMLElement,
    /** The value of `--<name>` on the root element, or on another one under its own scheme. */
    value(name: string, element: Element = root, scheme = mode): string | undefined {
      const read = () => customProperty(rules, element, `--${name}`, browser)
      if (element !== root) {
        const value = read()
        return value && inScheme(value, scheme)
      }
      if (!cache.has(name)) cache.set(name, read())
      const value = cache.get(name)
      return value && inScheme(value, scheme)
    },
  }
}
type Page = ReturnType<typeof openPage>

/** The same colour as another one, without its opacity. */
const OPAQUE = /^color\(from (.+) xyz-d65 x y z \/ 1\)$/

/** The opacity of a host colour, or of the text derived from one, which has its own or the same. */
function opacity(value = ''): number {
  const own = value.match(/ \/ ([\d.]+)\)$/)
  if (own) return Number(own[1])
  const source = value.match(/^color\(from (#\w+|color\([^)]*\)) /)
  if (source) return opacity(source[1])
  return /^#\w{8}$/.test(value) ? Number.parseInt(value.slice(7), 16) / 255 : 1
}

/** Relative luminance of a colour apart from its opacity, or undefined for a clear one. */
function luminance(value: string | undefined): number | undefined {
  if (value === undefined) throw new Error('The value is invalid')
  if (value.startsWith('#')) return hexLuminance(value)
  const y = value.match(/^color\(xyz-d65 [\d.]+ ([\d.]+) /)
  if (y) return Number(y[1])
  const fill = value.match(OPAQUE)
  if (fill) return luminance(fill[1])
  const channels = value.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)( \/ 0%)?\)$/)
  if (channels) {
    const [l = 0, c = 0, h = 0] = channels.slice(1, 4).map(Number)
    return channels[4] ? undefined : oklchLuminance({ l, c, h })
  }
  // Black or white text: every channel is a factor times the same step of the fill's luminance.
  const step = 'clamp\\(0, \\(([\\d.]+) - y\\) \\* infinity, 1\\)'
  const scaled = (factor: string) => `calc\\(${factor} \\* ${step}\\)`
  const ink = value.match(
    new RegExp(
      `^color\\(from (.+) xyz-d65 ${scaled('0\\.9505')} ${step} ${scaled('1\\.089')}(?: / 1)?\\)$`,
    ),
  )
  const below = ink && luminance(ink[1])
  if (!ink || below === undefined) throw new Error(`Cannot read the colour ${value}`)
  const on = ink.slice(2).map((limit) => (below < Number(limit) ? 1 : 0))
  if (new Set(on).size !== 1) throw new Error(`Neither black nor white: ${value}`)
  return on[0]
}

function contrast(page: Page, first: string, second: string): number {
  const [x, y] = [luminance(page.value(first)), luminance(page.value(second))]
  // A clear colour is not seen at all.
  return x === undefined || y === undefined ? 1 : contrastRatio(x, y)
}

type Pair = readonly [string, string]

const textPairs = (theme: ThemeName): Pair[] =>
  names.flatMap((name) => (token(theme, name).on ?? []).map((surface) => [name, surface] as const))

const edgePairs = (theme: ThemeName): Pair[] =>
  names.flatMap((name) => (token(theme, name).edgeOn ?? []).map((side) => [name, side] as const))

/** The pairs that miss the minimum, so that a failure names every one of them. */
const failing = (page: Page, pairs: readonly Pair[], minimum: number) =>
  pairs.flatMap(([first, second]) => {
    const ratio = contrast(page, first, second)
    return ratio >= minimum ? [] : [`${first} on ${second}: ${ratio.toFixed(2)}`]
  })

const cross = (first: readonly string[], second: readonly string[]): Pair[] =>
  first.flatMap((x) => second.map((y) => [x, y] as const))

const statuses = ['destructive', 'success', 'warning', 'info']
const grounds = ['background', 'card', 'popover', 'muted']
const fills = [...grounds, 'field', 'secondary', 'accent']
const bars = ['highlight', 'selected']
const inks = ['foreground', 'muted', 'destructive']

describe('theme data', () => {
  it('gives both themes the same tokens', () => {
    expect(Object.keys(palettes.flat)).toEqual(Object.keys(palettes.webtui))
  })

  it('has every token in the documentation, with its description and values', () => {
    const docs = renderDocs()
    const described = {
      ...themeTokens,
      radius,
      ...radiusScale,
      ...textSizes,
      ...fonts,
      ...animations,
    }
    for (const [name, { description }] of Object.entries(described)) {
      expect(description, name).not.toBe('')
      expect(docs).toContain(`\`--${name}\``)
      expect(docs).toContain(description)
    }
    for (const [theme, mode] of combinations)
      for (const name of names)
        if (token(theme, name)[mode].alpha !== 0) expect(docs).toContain(own(theme, mode, name))
  })

  it.each(themeNames)('describes every token of %s and refers only to existing ones', (theme) => {
    for (const name of names) {
      const {
        description,
        reason,
        on = [],
        edgeOn = [],
        role,
        legibleOn,
        needsInk,
        sameAs,
        opaque,
      } = token(theme, name)
      expect(description, name).not.toBe('')
      expect(reason, name).not.toBe('')
      for (const other of [...on, ...edgeOn]) expect(names, name).toContain(other)
      if (legibleOn !== undefined) {
        expect(role, name).toBeUndefined()
        expect(on, name).toEqual([legibleOn])
        expect(token(theme, legibleOn).role, name).toBeDefined()
      }
      if (opaque) expect(role, name).toBeDefined()
      if (needsInk) expect(opaque, name).toBe(true)
      // Text is derived only from a fill that is as opaque as the text takes it to be.
      const derived = names.some((other) => token(theme, other).legibleOn === name)
      expect(opaque ?? false, name).toBe(derived)
      if (sameAs !== undefined) {
        const { light, dark, role: sourceRole } = token(theme, sameAs)
        expect(token(theme, name), name).toMatchObject({ light, dark })
        expect(role, name).toBe(sourceRole)
      }
    }
  })

  it.each(themeNames)('uses only colours of %s that sRGB has', (theme) => {
    for (const mode of modes)
      expect(names.filter((name) => !inSrgb(token(theme, name)[mode]))).toEqual([])
  })

  it.each([
    ['webtui', 'light', '#fafafa', '#fafafa', '#f0f0f0', '#fafafa', '#202020', '#202020'],
    ['webtui', 'dark', '#121212', '#121212', '#1c1c1c', '#121212', '#d4d4d4', '#d4d4d4'],
    ['flat', 'light', '#edf1f4', '#ffffff', '#e4ebef', '#ffffff', '#18242c', '#085d80'],
    ['flat', 'dark', '#14171a', '#1c2024', '#22272b', '#282d32', '#e3e6e8', '#8fc7dc'],
  ] as const)('has the main colours of %s in %s', (theme, mode, ...expected) => {
    const main = ['background', 'card', 'muted', 'popover', 'foreground', 'primary']
    expect(main.map((name) => oklchHex(token(theme, name)[mode]))).toEqual(expected)
  })

  it('keeps webtui grey, apart from states, identities and charts', () => {
    const hued = names.filter((name) => modes.some((mode) => token('webtui', name)[mode].c > 0))
    expect(hued.filter((name) => !/^(chart|identity)-\d$/.test(name))).toEqual([
      ...statuses,
      'field-destructive',
    ])
  })

  it('accounts for every host role: a token takes it, or it says why none does', () => {
    for (const role of roles) {
      const taken = themeNames.some((theme) =>
        names.some((name) => token(theme, name).role === role),
      )
      expect(hostRoles[role].unused !== undefined, role).toBe(!taken)
    }
  })
})

describe.each(distributions)('theme selection (%s)', (distribution) => {
  it.each(combinations)('gives %s in %s all its own colours', (theme, mode) => {
    const page = openPage({ theme, mode, distribution })
    for (const name of names) expect(page.value(name), name).toBe(own(theme, mode, name))
    expect(page.value('radius')).toBe(`${radius.rem[theme]}rem`)
  })

  // Not `Flat`: jsdom ignores case in every attribute selector, browsers only in some.
  it.each([undefined, '', 'unknown', 'flat '])('takes %j for webtui', (theme) => {
    for (const mode of modes) {
      const page = openPage({ theme, mode, distribution })
      for (const name of names) expect(page.value(name), name).toBe(own('webtui', mode, name))
      expect(page.value('radius')).toBe('0rem')
    }
  })

  it('ignores the attribute below the root element', () => {
    const page = openPage({ distribution })
    page.section.dataset.fxTheme = 'flat'
    if (distribution === 'package') page.section.classList.add('dark')
    for (const name of names)
      expect(page.value(name, page.text, 'dark'), name).toBe(own('webtui', 'dark', name))
  })

  it.each(themeNames)('keeps a dark section of a light page in %s', (theme) => {
    const page = openPage({ theme, distribution })
    // In the browser build the class must not matter, only the scheme.
    page.section.classList.add('dark')
    for (const name of names) {
      expect(page.value(name, page.text, 'dark'), name).toBe(own(theme, 'dark', name))
      expect(page.value(name, page.body), name).toBe(own(theme, 'light', name))
      if (distribution === 'browser')
        expect(page.value(name, page.text, 'light'), name).toBe(own(theme, 'light', name))
    }
  })

  it.each(combinations)("lets the page's own rules win over %s in %s", (theme, mode) => {
    const css = ':root { --card: #111111; --border: #222222; } .dark { --card: #333333; }'
    const page = openPage({ theme, mode, distribution, css, host: { chrome: '#444444' } })
    const byClass = distribution === 'package' && mode === 'dark'
    expect(page.value('card')).toBe(byClass ? '#333333' : '#111111')
    expect(page.value('border')).toBe('#222222')
    expect(page.value('input')).toBe('#444444')
  })

  it('keeps the text of fields where something inside the page changes the tokens', () => {
    const css = ':root { --muted-foreground: #111111; } section { --muted-foreground: #222222; }'
    const page = openPage({ distribution, css })
    expect(page.value('muted-foreground', page.text)).toBe('#222222')
    expect(page.value('field-muted', page.text)).toBe('#111111')
  })

  it('has only selectors as specific as one class', () => {
    for (const { selector } of parsed[distribution]) {
      for (const part of selector.split(/,(?![^(]*\))/))
        expect(part.trim().replace(/:where\(.*\)$/, '')).toMatch(/^(:root|\.dark)$/)
    }
  })
})

describe('without light-dark()', () => {
  it.each(combinations)('follows the dark class for %s in %s', (theme, mode) => {
    const page = openPage({ theme, mode, distribution: 'browser', browser: { lightDark: false } })
    for (const name of names) expect(page.value(name), name).toBe(own(theme, mode, name))
  })
})

/** Which token takes which host variable, in words of the contract and not of the data. */
const hostTokens: Record<ThemeName, Partial<Record<HostRole, string[]>>> = {
  webtui: {
    content: [
      'foreground',
      'card-foreground',
      'popover-foreground',
      'secondary-foreground',
      'accent-foreground',
      'field-foreground',
      'inset-foreground',
    ],
    muted: ['muted-foreground', 'field-muted'],
    chrome: ['border', 'frame', 'popover-border', 'input'],
    cursor: ['highlight', 'selected', 'ring'],
    positive: ['success'],
    caution: ['warning'],
    danger: ['destructive', 'field-destructive'],
  },
  flat: {
    content: [
      'foreground',
      'card-foreground',
      'popover-foreground',
      'secondary-foreground',
      'accent-foreground',
      'field-foreground',
      'highlight-foreground',
      'selected-foreground',
      'inset-foreground',
    ],
    muted: ['muted-foreground', 'highlight-muted', 'selected-muted', 'field-muted'],
    chrome: ['border', 'popover-border', 'input'],
    cursor: ['ring'],
    positive: ['success'],
    caution: ['warning'],
    danger: ['destructive', 'highlight-destructive', 'selected-destructive', 'field-destructive'],
  },
}
/** The text that is black or white on a host colour. */
const hostInks: Record<ThemeName, Partial<Record<HostRole, string[]>>> = {
  webtui: {
    cursor: bars.flatMap((bar) => inks.map((ink) => `${bar}-${ink}`)),
    danger: ['destructive-foreground'],
  },
  flat: { danger: ['destructive-foreground'] },
}

/** The fills among them that text is derived from. They leave out the opacity of the host's colour. */
const hostFills: Record<ThemeName, Partial<Record<HostRole, string[]>>> = {
  webtui: { cursor: bars, danger: ['destructive', 'field-destructive'] },
  flat: { danger: ['destructive', 'field-destructive'] },
}

describe.each(distributions)('host theme (%s)', (distribution) => {
  it.each(combinations)('gives each role to its tokens only, in %s %s', (theme, mode) => {
    for (const role of roles) {
      const page = openPage({ theme, mode, distribution, host: { [role]: '#123456' } })
      const opaque = names.filter((name) => OPAQUE.test(page.value(name) ?? ''))
      const taking = names.filter((name) => page.value(name) === '#123456').concat(opaque)
      expect(taking.sort(), role).toEqual([...(hostTokens[theme][role] ?? [])].sort())
      const derived = names.filter(
        (name) => page.value(name)?.startsWith('color(') && !opaque.includes(name),
      )
      expect(opaque.sort(), role).toEqual([...(hostFills[theme][role] ?? [])].sort())
      expect(derived.sort(), role).toEqual([...(hostInks[theme][role] ?? [])].sort())
      for (const name of derived) expect(luminance(page.value(name)), name).toBe(1)
      for (const name of names)
        if (!taking.includes(name) && !derived.includes(name))
          expect(page.value(name), `${name} with ${role}`).toBe(own(theme, mode, name))
    }
  })

  it.each(
    combinations,
  )('keeps both the bar and its text without relative colours, in %s %s', (theme, mode) => {
    const page = openPage({
      theme,
      mode,
      distribution,
      host: { cursor: '#80808080', danger: '#80808080' },
      browser: { relativeColors: false },
    })
    for (const bar of bars)
      for (const name of [bar, ...inks.map((ink) => `${bar}-${ink}`)])
        if (token(theme, name).role !== 'danger')
          expect(page.value(name), name).toBe(own(theme, mode, name))
    expect(page.value('destructive-foreground')).toBe(own(theme, mode, 'destructive-foreground'))
    expect(page.value('destructive')).toBe('#80808080')
    expect(page.value('ring')).toBe('#80808080')
  })

  it('takes no role for the status surfaces, tracks, charts and identities', () => {
    const host = Object.fromEntries(roles.map((role) => [role, '#123456']))
    for (const [theme, mode] of combinations) {
      const page = openPage({ theme, mode, distribution, host })
      for (const name of names.filter((n) => /-surface$|^(track|info|chart|identity)/.test(n)))
        expect(page.value(name), name).toBe(own(theme, mode, name))
    }
  })
})

describe('host theme on a dark section', () => {
  const open = (distribution: Distribution) => {
    const page = openPage({ distribution })
    page.section.classList.add('dark')
    page.section.style.setProperty('--tx-cursor', '#123456')
    page.section.style.setProperty('--tx-danger', '#123456')
    return page
  }

  /** The variables behind the tokens, from the stylesheet itself. */
  const derivedNames = [
    ...new Set(
      [...stylesheets.package.matchAll(/--((?:bar|on)-tx-\w+):/g)].map(([, name = '']) => name),
    ),
  ]

  it('derives a fill and a text colour for each role below text', () => {
    expect(derivedNames.sort()).toEqual([
      'bar-tx-cursor',
      'bar-tx-danger',
      'on-tx-cursor',
      'on-tx-danger',
    ])
  })

  it('applies there in the package', () => {
    const page = open('package')
    expect(page.value('highlight', page.text)).toBe('color(from #123456 xyz-d65 x y z / 1)')
    expect(luminance(page.value('highlight-muted', page.text))).toBe(1)
    expect(luminance(page.value('destructive-foreground', page.text))).toBe(1)
    expect(page.value('highlight', page.body)).toBe(own('webtui', 'light', 'highlight'))
  })

  it('has no effect in the browser build, not even on what is derived', () => {
    const page = open('browser')
    for (const name of [...names, ...derivedNames])
      expect(page.value(name, page.text), name).toBe(page.value(name))
  })
})

describe('page colours of the browser build', () => {
  it.each(combinations)('come before the host and %s in %s', (theme, mode) => {
    const host = { background: '#010203', foreground: '#040506', content: '#070809' }
    const page = openPage({ theme, mode, distribution: 'browser', host })
    expect(page.value('background')).toBe('#010203')
    expect(page.value('foreground')).toBe('#040506')
    expect(page.value('card')).toBe(own(theme, mode, 'card'))
    expect(page.value('card-foreground')).toBe('#070809')
    expect(openPage({ theme, mode, host }).value('background')).toBe(own(theme, mode, 'background'))
  })
})

/** What must be readable or visible, apart from the data, so that no pair is dropped there. */
const requiredText: Record<ThemeName, Pair[]> = {
  webtui: [
    ...cross(['foreground', 'muted-foreground', 'primary', ...statuses], fills),
    ...cross(
      ['foreground', 'muted-foreground'],
      statuses.map((name) => `${name}-surface`),
    ),
    ...statuses.map((name) => [name, `${name}-surface`] as const),
    ['field-muted', 'field'],
    ['inset-foreground', 'inset'],
    ...bars.flatMap((bar) => inks.map((ink) => [`${bar}-${ink}`, bar] as const)),
    ...['card', 'popover', 'primary', 'secondary', 'accent', 'field', 'destructive'].map(
      (name) => [`${name}-foreground`, name] as const,
    ),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => [`identity-${n}-foreground`, `identity-${n}`] as const),
  ],
  flat: cross(statuses, bars),
}
requiredText.flat.push(...requiredText.webtui)

const requiredEdges: Record<ThemeName, Pair[]> = {
  webtui: [
    ...cross(['input', 'ring', 'primary', 'destructive', ...bars], fills),
    ...cross(['input', 'ring', 'primary', 'destructive', 'field-foreground'], ['track']),
    ...cross(['popover-border'], [...grounds, 'field']),
    // Inside a bar, its text colour also draws focus and the edges of controls.
    ...bars.map((bar) => [`${bar}-foreground`, bar] as const),
    ['field-destructive', 'field'],
    ...cross(
      [1, 2, 3, 4, 5].map((n) => `chart-${n}`),
      ['background', 'card', 'popover'],
    ),
    ...cross(
      [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `identity-${n}`),
      grounds,
    ),
  ],
  flat: [
    ...cross(['input', 'ring', 'primary', 'destructive', 'selection-mark'], bars),
    ...cross(['selection-mark'], fills),
  ],
}
// The tones of flat are fainter than 3:1 on purpose; `selection-mark` shows what is selected.
requiredEdges.flat.push(...requiredEdges.webtui.filter(([name]) => !bars.includes(name)))

describe('contrast', () => {
  it.each(themeNames)('has every pair that is drawn in the data of %s', (theme) => {
    const join = (pairs: readonly Pair[]) => pairs.map((pair) => pair.join(' on '))
    expect(join(textPairs(theme))).toEqual(expect.arrayContaining(join(requiredText[theme])))
    expect(join(edgePairs(theme))).toEqual(expect.arrayContaining(join(requiredEdges[theme])))
  })

  it.each(combinations)('keeps text at 4.5:1 or more in %s %s', (theme, mode) => {
    expect(failing(openPage({ theme, mode }), textPairs(theme), 4.5)).toEqual([])
  })

  it.each(combinations)('keeps edges, focus and marks at 3:1 or more in %s %s', (theme, mode) => {
    expect(failing(openPage({ theme, mode }), edgePairs(theme), 3)).toEqual([])
  })
})

describe('contrast with a host theme', () => {
  const steps = ['00', '20', '40', '60', '80', 'a0', 'c0', 'e0', 'ff']
  const hostColors = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => `#${r}${g}${b}`)))
  // Every grey as well, for a fine sweep across the point where the ink changes.
  for (let v = 0; v < 256; v++) hostColors.push(`#${v.toString(16).padStart(2, '0').repeat(3)}`)

  it.each(themeNames)('keeps derived text of %s at 4.5:1 or more on any host colour', (theme) => {
    const pairs = textPairs(theme).filter(([name]) => token(theme, name).legibleOn)
    expect(pairs).toHaveLength(theme === 'webtui' ? 7 : 1)
    for (const color of hostColors) {
      const page = openPage({ theme, mode: 'dark', host: { cursor: color, danger: color } })
      expect(failing(page, pairs, 4.5), color).toEqual([])
    }
  })

  it.each(
    distributions.flatMap((distribution) =>
      combinations.map((combination) => [distribution, ...combination] as const),
    ),
  )('paints an opaque fill below derived text: %s, %s in %s', (distribution, theme, mode) => {
    const pairs = names.flatMap((name) => {
      const fill = token(theme, name).legibleOn
      return fill ? [[name, fill] as const] : []
    })
    expect(pairs).toHaveLength(theme === 'webtui' ? 7 : 1)
    for (const base of ['#d4d4d4', '#123456', '#000000', '#ffffff', '#fb5c3d'])
      for (const alpha of ['00', '01', '1a', '80', 'fe']) {
        const color = base + alpha
        const host = { cursor: color, danger: color }
        const page = openPage({ theme, mode, distribution, host })
        for (const name of pairs.flat()) {
          expect(page.value(name), name).toContain(color)
          expect(opacity(page.value(name)), `${name} with ${color}`).toBe(1)
        }
        expect(failing(page, pairs, 4.5), color).toEqual([])
      }
  })

  it.each([
    [-1e-6, 1],
    [1e-6, 0],
  ])('takes the better of black and white %d beside the point where both are equal', (step, ink) => {
    const y = Math.sqrt(1.05 * 0.05) - 0.05 + step
    expect(contrastRatio(y, ink)).toBeGreaterThan(contrastRatio(y, 1 - ink))
    const color = `color(xyz-d65 ${0.9505 * y} ${y} ${1.089 * y})`
    for (const theme of themeNames) {
      const page = openPage({ theme, host: { cursor: color, danger: color } })
      for (const name of names.filter((name) => token(theme, name).legibleOn))
        expect(luminance(page.value(name)), name).toBe(ink)
    }
  })

  it('turns the text on a light host bar black', () => {
    const host = { cursor: '#d4d4d4', content: '#d4d4d4', muted: '#8a8a8a', danger: '#fb5c3d' }
    const page = openPage({ mode: 'dark', host })
    expect(page.value('highlight')).toBe('color(from #d4d4d4 xyz-d65 x y z / 1)')
    for (const ink of inks) expect(luminance(page.value(`highlight-${ink}`)), ink).toBe(0)
    expect(page.value('destructive')).toBe('color(from #fb5c3d xyz-d65 x y z / 1)')
  })

  it.each(themeNames)("keeps text of %s readable with tx's default colours", (theme) => {
    const host = {
      chrome: '#8a8a8a',
      content: '#d4d4d4',
      cursor: '#d4d4d4',
      muted: '#8a8a8a',
      positive: '#6ed892',
      caution: '#f7d710',
      danger: '#fb5c3d',
    }
    const page = openPage({ theme, mode: 'dark', host })
    // Those are text colours for a dark page. On lighter tones a dim one can fall below 4.5:1.
    const dim = theme === 'webtui' ? ['muted'] : ['muted', 'danger']
    const quiet = ([name]: Pair) => dim.includes(token(theme, name).role ?? '')
    const main = ([, surface]: Pair) => ['background', 'card', 'field'].includes(surface)
    const pairs = textPairs(theme)
    const readable = pairs.filter((pair) => !quiet(pair) || main(pair))
    expect(failing(page, readable, 4.5)).toEqual([])
    expect(failing(page, pairs, 3)).toEqual([])
    expect(failing(page, edgePairs(theme), 3)).toEqual([])
  })
})

describe('inside a bar', async () => {
  /** What the class `name` of globals.css does to the tokens, without nested rules. */
  const barRules = async (name: string) => {
    const base = join(import.meta.dirname, '../../..')
    const compiler = await compile('@import "./src/styles/globals.css";', {
      base,
      onDependency() {},
    })
    const { code } = transform({
      filename: 'bar.css',
      code: Buffer.from(compiler.build([name])),
      targets: { chrome: 100 << 16 },
    })
    const rules = [...code.toString().matchAll(/^ *([^{}\n]*\.bar-[^{}\n]*) \{([^{}]*)\}/gm)]
    return rules
      .map(
        ([, selector, body = '']) =>
          `${selector} {${(body.match(/--[\w-]+: [^;]+;/g) ?? []).join(' ')}}`,
      )
      .join('\n')
  }
  const css = {
    highlight: await barRules('bar-highlight'),
    selected: await barRules('bar-selected'),
  }
  const hosts = [
    {},
    { cursor: '#d4d4d4', content: '#d4d4d4', muted: '#8a8a8a', danger: '#fb5c3d' },
    { cursor: '#203040' },
    { cursor: '#808080', positive: '#6ed892', caution: '#f7d710' },
  ]
  const cases = (['highlight', 'selected'] as const).flatMap((bar) =>
    combinations.map(([theme, mode]) => [bar, theme, mode] as const),
  )

  /** A page whose section is the bar, and the contrast of two tokens on what is in the section. */
  const openBar = (bar: keyof typeof css, options: PageOptions) => {
    const page = openPage({ ...options, css: css[bar] })
    page.section.classList.add(`bar-${bar}`)
    const value = (name: string, element: Element = page.text) => page.value(name, element)
    const ratio = (first: string, second: string) => {
      const [x = 0, y = 0] = [luminance(value(first)), luminance(value(second))]
      return contrastRatio(x, y)
    }
    return { ...page, value, ratio }
  }

  it.each(
    cases,
  )('keeps text, lines and controls apart from a %s bar of %s %s', (bar, theme, mode) => {
    // The roles of a host are colours for a dark page, or replace the bar of webtui only.
    for (const host of theme === 'webtui' && mode === 'dark' ? hosts : [{}]) {
      const { ratio } = openBar(bar, { theme, mode, host })
      const inkPairs = ['foreground', 'muted-foreground', 'primary', ...statuses].map(
        (name) => [name, bar] as const,
      )
      const ownPairs = [
        ['primary-foreground', 'primary'],
        ['destructive-foreground', 'destructive'],
        ['field-foreground', 'field'],
        ['secondary-foreground', 'secondary'],
        ...statuses.map((name) => [name, `${name}-surface`] as const),
      ] as const
      for (const [text, fill] of [...inkPairs, ...ownPairs])
        expect(ratio(text, fill), `${text} on ${fill}`).toBeGreaterThanOrEqual(4.5)
      for (const edge of ['ring', 'input']) expect(ratio(edge, bar), edge).toBeGreaterThanOrEqual(3)
    }
  })

  it('takes one ink for every text in webtui, and keeps colours of statuses in flat', () => {
    const inkOf = (theme: ThemeName) => {
      const { value } = openBar('selected', { theme })
      const ink = value('selected-foreground')
      return ['muted-foreground', ...statuses].filter((name) => value(name) === ink)
    }
    expect(inkOf('webtui')).toEqual(['muted-foreground', ...statuses])
    expect(inkOf('flat')).toEqual([])
  })

  it('keeps each colour that it changes, and a dark section forgets them', () => {
    const globals = readFileSync(join(import.meta.dirname, '../../styles/globals.css'), 'utf8')
    const block = (start: string) => globals.slice(globals.indexOf(start)).split('\n}\n')[0] ?? ''
    const [bar, surface] = [block('@utility bar {'), block('@utility own-surface {')]
    const set = (css: string) =>
      new Set([...css.matchAll(/^ +--([\w-]+):/gm)].map(([, name = '']) => name))
    const kept = barColors.map((name) => `off-bar-${name}`)
    expect([...set(bar)].sort()).toEqual([...barColors, ...kept].sort())
    for (const name of barColors)
      expect(surface).toContain(`--${name}: var(--off-bar-${name}, inherit);`)
    for (const name of kept) {
      expect(renderCss()).toContain(`  --${name}: initial;`)
      expect(renderBrowserCss()).toContain(`    --${name}: inherit;`)
    }
  })

  it('leaves the focus colour of the bar itself, whose outline is outside', () => {
    const { value, section } = openBar('selected', { mode: 'dark' })
    expect(value('ring', section)).toBe(own('webtui', 'dark', 'ring'))
    expect(value('ring')).toBe(own('webtui', 'dark', 'selected-foreground'))
  })

  it('leaves the placeholder and the error edge of a field in it', () => {
    const { value } = openBar('highlight', {})
    expect(value('field-muted')).toBe(own('webtui', 'light', 'muted-foreground'))
    expect(value('field-destructive')).toBe(own('webtui', 'light', 'destructive'))
  })
})

describe('sizes', () => {
  const css = stylesheets.package
  /** Pixels of a length in rem, px or `calc()` at the default text size. */
  const pixels = (value = ''): number => {
    const plain = value.match(/^([\d.]+)rem$/)
    if (plain) return Number(plain[1]) * 16
    const pad = value.match(/^calc\(\(([\d.]+)rem - ([\d.]+)rem\) \/ 2 - 1px\)$/)
    if (!pad) throw new Error(`Cannot read the length ${value}`)
    return ((Number(pad[1]) - Number(pad[2])) * 16) / 2 - 1
  }

  it.each([
    [false, { xs: 24, sm: 28, md: 28, lg: 32 }],
    [true, { xs: 40, sm: 40, md: 40, lg: 40 }],
  ])('fits a line, its padding and borders into each control (coarse: %s)', (coarsePointer, sizes) => {
    expect(Object.keys(controlSizes.steps)).toEqual(Object.keys(sizes))
    for (const theme of themeNames) {
      const page = openPage({ theme, mode: 'dark', browser: { coarsePointer } })
      for (const [step, size] of Object.entries(sizes)) {
        expect(pixels(page.value(`control-${step}`)), step).toBe(size)
        expect(pixels(page.value(`control-pad-${step}`)) * 2 + 18 + 2, step).toBe(size)
      }
    }
  })

  it('makes typed text larger for a coarse pointer only', () => {
    const size = (coarsePointer: boolean) => {
      const page = openPage({ browser: { coarsePointer } })
      return [pixels(page.value('text-entry-size')), pixels(page.value('text-entry-line'))]
    }
    expect(size(false)).toEqual([13, 18])
    expect(size(true)).toEqual([16, 24])
  })

  it('keeps every corner at 0 in webtui and at 3 or 4 pixels in flat', () => {
    const shares = [
      ...css.matchAll(/--radius-\w+: (?:calc\(var\(--radius\) \* ([\d.]+)\)|var\(--radius\));/g),
    ]
    expect(shares).toHaveLength(4)
    for (const [, share = '1'] of shares) {
      expect(pixels(openPage().value('radius')) * Number(share)).toBe(0)
      expect([3, 4]).toContain(pixels(openPage({ theme: 'flat' }).value('radius')) * Number(share))
    }
  })
})

describe('Tailwind', () => {
  it('gets a class for every token', async () => {
    const base = join(import.meta.dirname, '../../..')
    const compiler = await compile(`@import "tailwindcss"; ${stylesheets.browser}`, {
      base,
      onDependency() {},
    })
    const css = compiler.build([...names.map((name) => `bg-${name}`), 'rounded-md', 'text-ui'])
    for (const name of names) expect(css, name).toContain(`background-color: var(--${name})`)
    expect(css).toContain('border-radius: calc(var(--radius) * 0.75)')
    expect(css).toMatch(/font-size: 0\.8125rem;\s+line-height: var\(--tw-leading, 1\.125rem\)/)
  })

  it('finds the keyframes that the animations name', () => {
    const globals = readFileSync(join(import.meta.dirname, '../../styles/globals.css'), 'utf8')
    for (const [, name] of stylesheets.package.matchAll(/--animate-[\w-]+: ([\w-]+)/g))
      expect(globals).toContain(`@keyframes ${name} {`)
  })
})
