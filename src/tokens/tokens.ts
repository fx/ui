/**
 * What the design tokens are made of, and those that both themes share. The colours, corners and
 * control sizes of the themes are in `themes.ts`. `bun run tokens` renders the two files to
 * `src/styles/tokens.css`, `src/browser/tokens.css` and `docs/tokens.md`; edit these, never those.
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
   * Another token whose value this one has on the root element or the dark scope. It keeps that
   * value where a bar gives the other one a new value, and follows a page that overrides it.
   */
  readonly sameAs?: string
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
  positive: { meaning: 'Content whose state is good.' },
  caution: { meaning: 'Content whose state needs attention.' },
  danger: { meaning: 'Content whose state is bad.' },
}

export interface TextSize {
  readonly description: string
  readonly rem: number
  readonly lineRem: number
  /** For a coarse pointer, when it differs. */
  readonly coarse?: { readonly rem: number; readonly lineRem: number }
}

/** Font sizes of the library, beside those of Tailwind, which keep their values. */
export const textSizes: Readonly<Record<string, TextSize>> = {
  'text-ui': { description: 'Interface text.', rem: 0.8125, lineRem: 1.125 },
  'text-ui-sm': {
    description: 'Captions, labels and the smallest controls.',
    rem: 0.75,
    lineRem: 1.125,
  },
  'text-entry': {
    description:
      'Text that is typed. Larger for a coarse pointer, because phones zoom into a field with smaller text.',
    rem: 0.8125,
    lineRem: 1.125,
    coarse: { rem: 1, lineRem: 1.5 },
  },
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
