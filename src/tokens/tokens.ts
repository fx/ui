/**
 * Every design token, as data. `bun run tokens` renders this file to
 * `src/styles/tokens.css`, `src/browser/tokens.css` and `docs/tokens.md`; edit this
 * file, never those three.
 *
 * Colours are numbers rather than CSS strings, so a renderer for something other
 * than CSS can convert them without parsing.
 */

export interface Oklch {
  readonly l: number
  readonly c: number
  readonly h: number
  /** Opacity from 0 to 1. Opaque when absent. */
  readonly alpha?: number
}

/** The theme roles tx defines: https://github.com/fx/tx/blob/main/docs/specs/theming/index.md */
export type HostRole =
  | 'chrome'
  | 'content'
  | 'cursor'
  | 'marker'
  | 'muted'
  | 'strong'
  | 'positive'
  | 'caution'
  | 'danger'

export interface HostRoleInfo {
  /** What the role names in the host's theme. */
  readonly meaning: string
  /** Why no token takes the role. Required exactly when none does. */
  readonly unused?: string
}

export interface ColorToken {
  readonly description: string
  readonly light: Oklch
  readonly dark: Oklch
  /** For text: the surface tokens it is drawn on. */
  readonly on?: readonly string[]
  /** For a line, mark or fill that must be seen: the tokens that lie beside it. */
  readonly edgeOn?: readonly string[]
  /** Takes the host's colour for this role, and its own value when the host sets none. */
  readonly role?: HostRole
  /**
   * A fill that takes a role. This token is then black or white, whichever reads
   * on the host's colour. Never set together with `role`.
   */
  readonly legibleOn?: string
  /**
   * A fill that text is derived from: paints the host's colour without its opacity, so that the
   * text is on the colour it was chosen for. Browsers that cannot derive text take the colour as
   * it is. Only together with `role`.
   */
  readonly opaque?: true
  /**
   * An `opaque` fill that takes the host's colour only where the browser can derive the text on
   * it, because no fixed text colour reads on every host colour.
   */
  readonly needsInk?: true
  /**
   * In the browser stylesheet, takes the page's own `--tx-background` or
   * `--tx-foreground` before anything else. The two belong together.
   */
  readonly canvas?: 'background' | 'foreground'
  /** Why it takes the role, or why no role fits. */
  readonly reason: string
}

export const hostRoles: Readonly<Record<HostRole, HostRoleInfo>> = {
  chrome: { meaning: 'What a surface draws around its content: frame edges, dividers, titles.' },
  content: { meaning: "A surface's own text." },
  cursor: { meaning: 'The bar marking the active row. The variable holds the colour of the bar.' },
  marker: {
    meaning: 'A glyph that annotates a row rather than belonging to it.',
    unused: 'Icons here take the colour of the text beside them; no token is only for glyphs.',
  },
  muted: { meaning: 'Content de-emphasized relative to `content`.' },
  strong: {
    meaning: 'Content emphasized relative to `content`.',
    unused: 'Emphasis here is font weight, not a colour.',
  },
  positive: {
    meaning: 'Content whose state is good.',
    unused: 'There is no success colour here.',
  },
  caution: {
    meaning: 'Content whose state needs attention.',
    unused: 'There is no warning colour here.',
  },
  danger: { meaning: 'Content whose state is bad.' },
}

const grey = (l: number, alpha?: number): Oklch =>
  alpha === undefined ? { l, c: 0, h: 0 } : { l, c: 0, h: 0, alpha }

const color = (l: number, c: number, h: number): Oklch => ({ l, c, h })

const SURFACE = 'A surface; every host role names text or lines.'
const CHART = 'Tells data series apart, which no role means.'
const IDENTITY = 'Tells people apart, which no role means.'

const identityFill = (hue: string, h: number): ColorToken => ({
  description: `${hue} accent for a person or other identity.`,
  light: color(0.52, 0.13, h),
  dark: color(0.78, 0.11, h),
  reason: IDENTITY,
})

const identityText = (fill: string): ColorToken => ({
  description: `Text on \`${fill}\`.`,
  light: grey(0.985),
  dark: grey(0.145),
  on: [fill],
  reason: `Follows \`${fill}\`, which takes no role.`,
})

export const colors: Readonly<Record<string, ColorToken>> = {
  background: {
    description: 'The page behind everything.',
    light: grey(1),
    dark: grey(0.145),
    canvas: 'background',
    reason: SURFACE,
  },
  foreground: {
    description: 'Default text.',
    light: grey(0.145),
    dark: grey(0.985),
    on: ['background', 'muted'],
    canvas: 'foreground',
    role: 'content',
    reason: "The page's own text.",
  },
  card: {
    description: 'Cards, alerts and other raised panels.',
    light: grey(1),
    dark: grey(0.205),
    reason: SURFACE,
  },
  'card-foreground': {
    description: 'Text on `card`.',
    light: grey(0.145),
    dark: grey(0.985),
    on: ['card'],
    role: 'content',
    reason: "The card's own text.",
  },
  popover: {
    description: 'Popovers, menus and select lists.',
    light: grey(1),
    dark: grey(0.145),
    reason: SURFACE,
  },
  'popover-foreground': {
    description: 'Text on `popover`.',
    light: grey(0.145),
    dark: grey(0.985),
    on: ['popover'],
    role: 'content',
    reason: "The popover's own text.",
  },
  primary: {
    description: 'Fill of the main action and of checked controls.',
    light: grey(0.205),
    dark: grey(0.922),
    reason: 'A fill for the main action, not emphasized text, so `strong` does not fit.',
  },
  'primary-foreground': {
    description: 'Text on `primary`.',
    light: grey(0.985),
    dark: grey(0.205),
    on: ['primary'],
    reason: 'Follows `primary`, which takes no role; `content` would vanish on it.',
  },
  secondary: {
    description: 'Fill of less prominent actions and badges.',
    light: grey(0.97),
    dark: grey(0.269),
    reason: SURFACE,
  },
  'secondary-foreground': {
    description: 'Text on `secondary`.',
    light: grey(0.205),
    dark: grey(0.985),
    on: ['secondary'],
    role: 'content',
    reason: 'Ordinary text on a neutral surface.',
  },
  muted: {
    description: 'Quiet background for tracks, code blocks and table footers.',
    light: grey(0.97),
    dark: grey(0.269),
    reason: 'A surface. The `muted` role is text: `muted-foreground` takes it.',
  },
  'muted-foreground': {
    description: 'Secondary text: descriptions, placeholders, captions.',
    light: grey(0.556),
    dark: grey(0.708),
    on: ['background', 'card', 'popover', 'muted', 'accent'],
    role: 'muted',
    reason:
      "De-emphasized text. The role's exact colour is used, not a mix, so the host's choice stands; on `muted` and `accent` the default tx theme gives 4.38:1, just above the 4.34:1 of the light theme here.",
  },
  accent: {
    description: 'Background of the hovered or highlighted item.',
    light: grey(0.97),
    dark: grey(0.269),
    reason:
      'Marks the active row, but `cursor` is an inverted bar, and muted text, icons and shortcuts are drawn on this and would be unreadable.',
  },
  'accent-foreground': {
    description: 'Text on `accent`.',
    light: grey(0.205),
    dark: grey(0.985),
    on: ['accent'],
    role: 'content',
    reason: 'Ordinary text on a neutral surface.',
  },
  destructive: {
    description: 'Errors and destructive actions, as text and as a fill.',
    light: color(0.577, 0.245, 27.325),
    dark: color(0.704, 0.191, 22.216),
    on: ['background', 'card', 'popover'],
    role: 'danger',
    reason:
      'Content whose state is bad. When the host gives `danger` no hue, errors look like ordinary text; that is its choice and is not compensated.',
  },
  'destructive-foreground': {
    description: 'Text on `destructive`.',
    light: grey(0.985),
    dark: grey(0.145),
    on: ['destructive'],
    legibleOn: 'destructive',
    reason: 'No role names text on a `danger` fill, so it is derived from that fill.',
  },
  border: {
    description: 'Borders and dividers.',
    light: grey(0.922),
    dark: grey(1, 0.1),
    role: 'chrome',
    reason: 'Frame edges and dividers.',
  },
  input: {
    description: 'Borders of form controls, and the track of an unchecked switch.',
    light: grey(0.922),
    dark: grey(1, 0.15),
    role: 'chrome',
    reason:
      'The frame of a control. It also fills the unchecked switch track, where the position of the thumb still shows the state.',
  },
  ring: {
    description: 'Focus indicator.',
    light: grey(0.708),
    dark: grey(0.556),
    role: 'cursor',
    reason: 'Marks where the keyboard is.',
  },
  'chart-1': {
    description: 'First chart series.',
    light: color(0.646, 0.222, 41.116),
    dark: color(0.488, 0.243, 264.376),
    reason: CHART,
  },
  'chart-2': {
    description: 'Second chart series.',
    light: color(0.6, 0.118, 184.704),
    dark: color(0.696, 0.17, 162.48),
    reason: CHART,
  },
  'chart-3': {
    description: 'Third chart series.',
    light: color(0.398, 0.07, 227.392),
    dark: color(0.769, 0.188, 70.08),
    reason: CHART,
  },
  'chart-4': {
    description: 'Fourth chart series.',
    light: color(0.828, 0.189, 84.429),
    dark: color(0.627, 0.265, 303.9),
    reason: CHART,
  },
  'chart-5': {
    description: 'Fifth chart series.',
    light: color(0.769, 0.188, 70.08),
    dark: color(0.645, 0.246, 16.439),
    reason: CHART,
  },
  'identity-1': identityFill('Red', 25),
  'identity-1-foreground': identityText('identity-1'),
  'identity-2': identityFill('Amber', 70),
  'identity-2-foreground': identityText('identity-2'),
  'identity-3': identityFill('Green', 140),
  'identity-3-foreground': identityText('identity-3'),
  'identity-4': identityFill('Teal', 185),
  'identity-4-foreground': identityText('identity-4'),
  'identity-5': identityFill('Sky blue', 230),
  'identity-5-foreground': identityText('identity-5'),
  'identity-6': identityFill('Blue', 265),
  'identity-6-foreground': identityText('identity-6'),
  'identity-7': identityFill('Purple', 300),
  'identity-7-foreground': identityText('identity-7'),
  'identity-8': identityFill('Pink', 345),
  'identity-8-foreground': identityText('identity-8'),
}

export const radius = {
  description: 'Base corner radius. Square by default; every step below derives from it.',
  rem: 0,
}

/** Steps of the radius scale, as pixels added to the base radius. */
export const radiusScale: Readonly<Record<string, { description: string; offsetPx: number }>> = {
  'radius-sm': { description: 'Corners of the smallest elements.', offsetPx: -4 },
  'radius-md': { description: 'Corners of buttons and form controls.', offsetPx: -2 },
  'radius-lg': { description: 'The base radius itself.', offsetPx: 0 },
  'radius-xl': { description: 'Corners of the largest panels.', offsetPx: 4 },
}

/** Font stacks, in order of preference. */
export const fonts: Readonly<Record<string, { description: string; families: readonly string[] }>> =
  {
    'font-sans': {
      description: 'Interface text. Monospaced on purpose.',
      families: ['JetBrains Mono', 'monospace'],
    },
    'font-mono': {
      description: 'Code.',
      families: ['JetBrains Mono', 'monospace'],
    },
  }

export interface AnimationToken {
  readonly description: string
  readonly keyframes: string
  readonly durationMs: number
  readonly easing: string
}

/** Animations. The `@keyframes` they name are not tokens and live in `src/styles/globals.css`. */
export const animations: Readonly<Record<string, AnimationToken>> = {
  'animate-collapsible-down': {
    description: 'Opens a collapsible panel.',
    keyframes: 'collapsible-panel-down',
    durationMs: 200,
    easing: 'ease-out',
  },
  'animate-collapsible-up': {
    description: 'Closes a collapsible panel.',
    keyframes: 'collapsible-panel-up',
    durationMs: 200,
    easing: 'ease-out',
  },
}
