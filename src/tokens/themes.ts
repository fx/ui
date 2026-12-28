/**
 * The two visual themes, as data. Every colour has a value for each theme in light and in dark.
 *
 * Each `--tx-*` value is one concrete, opaque sRGB colour. `currentColor` and colours outside sRGB
 * are not supported: `currentColor` resolves differently for a fill and for the text derived from
 * it, and a colour outside sRGB is painted differently than it was measured.
 *
 * A translucent value loses its opacity where text is derived from it, in browsers that can derive
 * it: in the bars that take `cursor`, and in `destructive`, which is one token and so is opaque as
 * text and as a line too. Any other token that takes a role as text or as a line keeps the opacity,
 * and its contrast is then up to the host.
 */

import type { ColorToken, Oklch } from './tokens'

/** The values of `data-fx-theme` on the root element. Any other value means the first. */
export const themeNames = ['webtui', 'flat'] as const

export type ThemeName = (typeof themeNames)[number]

/** What can differ between the themes: the two values, how they follow the host, and why. */
export type ThemeColor = Omit<ColorToken, 'description' | 'canvas'>

export interface ThemeToken
  extends Pick<ColorToken, 'description' | 'canvas'>,
    Readonly<Record<ThemeName, ThemeColor>> {}

type Values = Pick<ThemeColor, 'light' | 'dark'> & Partial<ThemeColor>
type Common = Omit<ThemeColor, 'light' | 'dark'>

const grey = (l: number): Oklch => ({ l, c: 0, h: 0 })
const color = (l: number, c: number, h: number): Oklch => ({ l, c, h })
const CLEAR: Oklch = { l: 0, c: 0, h: 0, alpha: 0 }

/** A token whose themes share what `common` says, unless one of them says otherwise. */
const token = (
  description: string,
  common: Common,
  { webtui, flat }: Record<ThemeName, Values>,
): ThemeToken => ({
  description,
  webtui: { ...common, ...webtui },
  flat: { ...common, ...flat },
})

/** Surfaces that hold content. */
const GROUNDS = ['background', 'card', 'popover', 'muted'] as const
/** Those, and the fills of controls and of hovered items. */
const FILLS = [...GROUNDS, 'field', 'secondary', 'accent'] as const
const BARS = ['highlight', 'selected'] as const
const STATUS_SURFACES = [
  'destructive-surface',
  'success-surface',
  'warning-surface',
  'info-surface',
] as const

const SURFACE = 'A surface; every host role names text or lines.'
const CHART = 'Tells data series apart, which no role means.'
const IDENTITY = 'Tells people apart, which no role means.'
const BAR =
  "Marks the active row, which is the inverse bar that `cursor` colours. It takes the host's colour only where the text on it can be derived from it."
const TONE =
  'A tone behind ordinary text. `cursor` is the colour of an inverse bar, on which that text would vanish.'
const BAR_TEXT =
  'No role names text on a `cursor` bar, so it is derived from that bar. Labels and icons keep the meaning that the colour gives elsewhere.'

const bar = (description: string, flat: Values): ThemeToken =>
  token(
    description,
    { reason: TONE },
    {
      webtui: {
        light: grey(0.244),
        dark: grey(0.87),
        role: 'cursor',
        opaque: true,
        needsInk: true,
        edgeOn: FILLS,
        reason: BAR,
      },
      flat,
    },
  )

/** Text, icons and edges alike: `ring` and `input` can have the colour of the bar itself. */
const barText = (description: string, fill: string, flat: Values & { reason: string }) =>
  token(
    description,
    { on: [fill], edgeOn: [fill], reason: flat.reason },
    {
      webtui: { light: grey(0.985), dark: grey(0.18), legibleOn: fill, reason: BAR_TEXT },
      flat,
    },
  )

const status = (
  description: string,
  surface: string,
  host: Pick<ThemeColor, 'role' | 'opaque' | 'reason'>,
  { webtui, flat }: Record<ThemeName, Values>,
): ThemeToken =>
  token(
    description,
    { ...host, on: [...FILLS, surface] },
    {
      webtui,
      flat: { ...flat, on: [...FILLS, surface, ...BARS] },
    },
  )

const statusSurface = (name: string, light: Oklch, dark: Oklch): ThemeToken =>
  token(
    `Behind \`${name}\` text in badges and messages.`,
    { reason: SURFACE },
    { webtui: { light: grey(0.985), dark: grey(0.18) }, flat: { light, dark } },
  )

const series = (nth: string, light: Oklch, dark: Oklch): ThemeToken =>
  token(
    `${nth} chart series.`,
    { edgeOn: ['background', 'card', 'popover'], reason: CHART },
    { webtui: { light, dark }, flat: { light, dark } },
  )

/** `chroma` is the highest up to 0.13 that sRGB has at the light value's lightness. */
const identity = (n: number, hue: string, h: number, chroma: number) => {
  const fill = { light: color(0.52, chroma, h), dark: color(0.78, 0.11, h) }
  const text = { light: grey(0.985), dark: grey(0.18) }
  return {
    [`identity-${n}`]: token(
      `${hue} accent for a person or other identity.`,
      { edgeOn: GROUNDS, reason: IDENTITY },
      { webtui: fill, flat: fill },
    ),
    [`identity-${n}-foreground`]: token(
      `Text on \`identity-${n}\`.`,
      { on: [`identity-${n}`], reason: `Follows \`identity-${n}\`, which takes no role.` },
      { webtui: text, flat: text },
    ),
  }
}

const ownTokens: Readonly<Record<string, ThemeToken>> = {
  background: {
    canvas: 'background',
    ...token(
      'The page behind everything.',
      { reason: SURFACE },
      {
        webtui: { light: grey(0.985), dark: grey(0.18) },
        flat: { light: color(0.956, 0.006, 239.8), dark: color(0.203, 0.008, 248.2) },
      },
    ),
  },
  foreground: {
    canvas: 'foreground',
    ...token(
      'Default text.',
      {
        on: [...FILLS, ...STATUS_SURFACES],
        role: 'content',
        reason: "The page's own text.",
      },
      {
        webtui: { light: grey(0.244), dark: grey(0.87) },
        flat: { light: color(0.253, 0.023, 238), dark: color(0.923, 0.004, 236.5) },
      },
    ),
  },
  card: token(
    'Cards, sections and other panels.',
    { reason: SURFACE },
    {
      webtui: { light: grey(0.985), dark: grey(0.18) },
      flat: { light: grey(1), dark: color(0.241, 0.01, 248.2) },
    },
  ),
  'card-foreground': token(
    'Text on `card`.',
    { on: ['card', 'muted'], role: 'content', reason: "The card's own text." },
    {
      webtui: { light: grey(0.244), dark: grey(0.87) },
      flat: { light: color(0.253, 0.023, 238), dark: color(0.923, 0.004, 236.5) },
    },
  ),
  popover: token(
    'Popovers, menus, dialogs and select lists.',
    { reason: SURFACE },
    {
      webtui: { light: grey(0.985), dark: grey(0.18) },
      flat: { light: grey(1), dark: color(0.294, 0.012, 248.2) },
    },
  ),
  'popover-foreground': token(
    'Text on `popover`.',
    { on: ['popover', 'muted'], role: 'content', reason: "The popover's own text." },
    {
      webtui: { light: grey(0.244), dark: grey(0.87) },
      flat: { light: color(0.253, 0.023, 238), dark: color(0.923, 0.004, 236.5) },
    },
  ),
  primary: token(
    'The main action, links and the filled part of checked controls, sliders and progress bars.',
    {
      on: FILLS,
      edgeOn: [...FILLS, 'track'],
      reason: 'Names the main action, not emphasized text, so `strong` does not fit.',
    },
    {
      webtui: { light: grey(0.244), dark: grey(0.87) },
      flat: {
        light: color(0.451, 0.0912, 233.7),
        dark: color(0.798, 0.065, 223.2),
        edgeOn: [...FILLS, 'track', ...BARS],
      },
    },
  ),
  'primary-foreground': token(
    'Text on `primary`.',
    {
      on: ['primary'],
      reason: 'Follows `primary`, which takes no role; `content` would vanish on it.',
    },
    {
      webtui: { light: grey(0.985), dark: grey(0.18) },
      flat: { light: grey(1), dark: color(0.241, 0.029, 231.5) },
    },
  ),
  secondary: token(
    'Fill of neutral badges and other quiet labels.',
    { reason: SURFACE },
    {
      webtui: { light: grey(0.925), dark: grey(0.285) },
      flat: { light: color(0.91, 0.014, 233.8), dark: color(0.344, 0.016, 244.7) },
    },
  ),
  'secondary-foreground': token(
    'Text on `secondary`.',
    { on: ['secondary'], role: 'content', reason: 'Ordinary text on a neutral surface.' },
    {
      webtui: { light: grey(0.244), dark: grey(0.87) },
      flat: { light: color(0.253, 0.023, 238), dark: color(0.923, 0.004, 236.5) },
    },
  ),
  muted: token(
    'Inset surface: code blocks, table heads and footers.',
    { reason: 'A surface. The `muted` role is text: `muted-foreground` takes it.' },
    {
      webtui: { light: grey(0.955), dark: grey(0.226) },
      flat: { light: color(0.936, 0.009, 232.4), dark: color(0.269, 0.01, 242.1) },
    },
  ),
  'muted-foreground': token(
    'Secondary text: descriptions, placeholders, captions.',
    {
      on: [...FILLS, ...STATUS_SURFACES],
      role: 'muted',
      reason:
        "De-emphasized text. The role's exact colour is used, not a mix, so the host's choice stands.",
    },
    {
      webtui: { light: grey(0.475), dark: grey(0.686) },
      flat: { light: color(0.469, 0.027, 238.2), dark: color(0.742, 0.016, 241.9) },
    },
  ),
  accent: token(
    'Background of a hovered item.',
    {
      reason:
        'Follows the pointer, not the active row that `cursor` marks, and keeps ordinary text on it.',
    },
    {
      webtui: { light: grey(0.93), dark: grey(0.27) },
      flat: { light: color(0.926, 0.013, 236.6), dark: color(0.329, 0.014, 244.1) },
    },
  ),
  'accent-foreground': token(
    'Text on `accent`.',
    { on: ['accent'], role: 'content', reason: 'Ordinary text on a neutral surface.' },
    {
      webtui: { light: grey(0.244), dark: grey(0.87) },
      flat: { light: color(0.253, 0.023, 238), dark: color(0.923, 0.004, 236.5) },
    },
  ),
  field: token(
    'Fill of form fields and of secondary actions.',
    { reason: SURFACE },
    {
      webtui: { light: grey(0.985), dark: grey(0.18) },
      flat: { light: color(0.971, 0.004, 236.5), dark: color(0.203, 0.008, 248.2) },
    },
  ),
  'field-foreground': token(
    'Text on `field`, and the thumb on `track`.',
    {
      on: ['field'],
      edgeOn: ['track'],
      role: 'content',
      reason: 'Ordinary text on a neutral surface.',
    },
    {
      webtui: { light: grey(0.244), dark: grey(0.87) },
      flat: { light: color(0.253, 0.023, 238), dark: color(0.923, 0.004, 236.5) },
    },
  ),
  track: token(
    'The unfilled part of a switch, slider or progress bar.',
    {
      reason:
        'A fill between two others. `chrome` colours the line around it, which would vanish on a track of the same colour.',
    },
    {
      webtui: { light: grey(0.858), dark: grey(0.35) },
      flat: { light: color(0.866, 0.016, 233.1), dark: color(0.358, 0.017, 241.4) },
    },
  ),
  highlight: bar('The highlighted option of a list.', {
    light: color(0.926, 0.013, 236.6),
    dark: color(0.358, 0.017, 241.4),
  }),
  'highlight-foreground': barText(
    'Text, control edges and focus indicator on `highlight`.',
    'highlight',
    {
      light: color(0.253, 0.023, 238),
      dark: color(0.923, 0.004, 236.5),
      role: 'content',
      reason: 'Ordinary text on a tone.',
    },
  ),
  'highlight-muted': barText('Secondary text and shortcuts on `highlight`.', 'highlight', {
    light: color(0.469, 0.027, 238.2),
    dark: color(0.742, 0.016, 241.9),
    role: 'muted',
    reason: 'De-emphasized text on a tone.',
  }),
  'highlight-destructive': barText('Destructive labels on `highlight`.', 'highlight', {
    light: color(0.471, 0.169, 27),
    dark: color(0.776, 0.109, 24),
    role: 'danger',
    reason: 'Content whose state is bad, on a tone.',
  }),
  selected: bar('The current page, active tab, pressed toggle or selected row.', {
    light: color(0.914, 0.024, 227.7),
    dark: color(0.355, 0.042, 228.6),
  }),
  'selected-foreground': barText(
    'Text, control edges and focus indicator on `selected`.',
    'selected',
    {
      light: color(0.341, 0.065, 235.3),
      dark: color(0.927, 0.026, 224.2),
      role: 'content',
      reason: 'Ordinary text on a tone.',
    },
  ),
  'selected-muted': barText('Secondary text on `selected`.', 'selected', {
    light: color(0.469, 0.027, 238.2),
    dark: color(0.742, 0.016, 241.9),
    role: 'muted',
    reason: 'De-emphasized text on a tone.',
  }),
  'selected-destructive': barText('Destructive labels on `selected`.', 'selected', {
    light: color(0.471, 0.169, 27),
    dark: color(0.776, 0.109, 24),
    role: 'danger',
    reason: 'Content whose state is bad, on a tone.',
  }),
  'selection-mark': token(
    'The mark beside a selected or current item. Clear where the bar already shows it.',
    { reason: 'An accent of the theme. The tone it stands on does not follow `cursor` either.' },
    {
      webtui: {
        light: CLEAR,
        dark: CLEAR,
        reason: 'Not drawn: the bar shows the selection, and `cursor` colours that.',
      },
      flat: {
        light: color(0.451, 0.0912, 233.7),
        dark: color(0.798, 0.065, 223.2),
        edgeOn: [...FILLS, ...BARS],
      },
    },
  ),
  destructive: status(
    'Errors and destructive actions, as text, as a fill and as the edge of an invalid control.',
    'destructive-surface',
    {
      role: 'danger',
      opaque: true,
      reason:
        'Content whose state is bad. When the host gives `danger` no hue, errors look like ordinary text; that is its choice and is not compensated.',
    },
    {
      webtui: {
        light: color(0.462, 0.175, 26.6),
        dark: color(0.725, 0.137, 23.7),
        edgeOn: [...FILLS, 'track'],
      },
      flat: {
        light: color(0.471, 0.169, 27),
        dark: color(0.776, 0.109, 24),
        edgeOn: [...FILLS, 'track', ...BARS],
      },
    },
  ),
  'destructive-foreground': token(
    'Text on `destructive`.',
    {
      on: ['destructive'],
      legibleOn: 'destructive',
      reason: 'No role names text on a `danger` fill, so it is derived from that fill.',
    },
    {
      webtui: { light: grey(0.985), dark: grey(0.18) },
      flat: { light: grey(1), dark: color(0.203, 0.008, 248.2) },
    },
  ),
  'destructive-surface': statusSurface(
    'destructive',
    color(0.937, 0.025, 23.6),
    color(0.295, 0.044, 15.7),
  ),
  success: status(
    'Text for a good state.',
    'success-surface',
    { role: 'positive', reason: 'Content whose state is good.' },
    {
      webtui: { light: color(0.443, 0.107, 149), dark: color(0.759, 0.102, 153.1) },
      flat: { light: color(0.436, 0.096, 152.3), dark: color(0.786, 0.093, 153.1) },
    },
  ),
  'success-surface': statusSurface(
    'success',
    color(0.936, 0.029, 153.3),
    color(0.307, 0.042, 156.6),
  ),
  warning: status(
    'Text for a state that needs attention.',
    'warning-surface',
    { role: 'caution', reason: 'Content whose state needs attention.' },
    {
      webtui: { light: color(0.456, 0.0994, 69.1), dark: color(0.775, 0.1186, 81.7) },
      flat: { light: color(0.448, 0.0943, 70.6), dark: color(0.795, 0.1095, 81.3) },
    },
  ),
  'warning-surface': statusSurface('warning', color(0.944, 0.043, 84.6), color(0.31, 0.041, 80.6)),
  info: status(
    'Text for neutral information.',
    'info-surface',
    { reason: 'No role means information; `content` would make it ordinary text.' },
    {
      webtui: { light: color(0.453, 0.1, 246.5), dark: color(0.748, 0.08, 241.7) },
      flat: { light: color(0.444, 0.101, 247.5), dark: color(0.785, 0.075, 243.4) },
    },
  ),
  'info-surface': statusSurface('info', color(0.933, 0.024, 244.1), color(0.312, 0.046, 246.2)),
  border: token(
    'Dividers. Decorative, so it can be faint.',
    { role: 'chrome', reason: 'Lines between parts of a surface.' },
    {
      webtui: { light: grey(0.833), dark: grey(0.32) },
      flat: { light: color(0.889, 0.013, 236.6), dark: color(0.352, 0.014, 244) },
    },
  ),
  frame: token(
    'The edge around panels. Decorative, and clear where the fill sets a panel apart.',
    {
      reason: 'Not drawn: the fill sets panels apart, and a host colour would bring the edge back.',
    },
    {
      webtui: {
        light: grey(0.65),
        dark: grey(0.428),
        role: 'chrome',
        reason: 'The edge a surface draws around its content.',
      },
      flat: { light: CLEAR, dark: CLEAR },
    },
  ),
  'popover-border': token(
    'The edge around menus, dialogs and other floating surfaces. Often their only outline.',
    {
      edgeOn: [...GROUNDS, 'field'],
      role: 'chrome',
      reason: 'The edge a surface draws around its content.',
    },
    {
      webtui: { light: grey(0.244), dark: grey(0.77) },
      // The same as `input`, so that a list and its trigger share one line.
      flat: { light: color(0.554, 0.029, 232.1), dark: color(0.634, 0.018, 239.3) },
    },
  ),
  input: token(
    'The edge of form controls. On an inverse bar, use the text colour of the bar instead.',
    {
      edgeOn: [...FILLS, 'track'],
      role: 'chrome',
      reason: 'The frame of a control. Its fill is `field`, which stays apart from this line.',
    },
    {
      webtui: { light: grey(0.545), dark: grey(0.62) },
      flat: {
        light: color(0.554, 0.029, 232.1),
        dark: color(0.634, 0.018, 239.3),
        edgeOn: [...FILLS, 'track', ...BARS],
      },
    },
  ),
  ring: token(
    'Focus indicator. Inside `highlight` or `selected`, the text colour of the bar takes its place.',
    { edgeOn: [...FILLS, 'track'], role: 'cursor', reason: 'Marks where the keyboard is.' },
    {
      webtui: { light: grey(0.244), dark: grey(0.87) },
      flat: {
        light: color(0.451, 0.0912, 233.7),
        dark: color(0.798, 0.065, 223.2),
        edgeOn: [...FILLS, 'track', ...BARS],
      },
    },
  ),
  // Chosen so that any two of the five also stay apart for red-green colour blindness.
  'chart-1': series('First', color(0.449, 0.121, 254.5), color(0.592, 0.137, 249)),
  'chart-2': series('Second', color(0.611, 0.1434, 53.3), color(0.767, 0.131, 63.9)),
  'chart-3': series('Third', color(0.594, 0.108, 175.2), color(0.744, 0.1355, 168.9)),
  'chart-4': series('Fourth', color(0.623, 0.144, 308.9), color(0.78, 0.103, 296.1)),
  'chart-5': series('Fifth', color(0.429, 0.144, 2.3), color(0.613, 0.157, 358.4)),
  ...identity(1, 'Red', 25, 0.13),
  ...identity(2, 'Amber', 70, 0.11),
  ...identity(3, 'Green', 140, 0.13),
  ...identity(4, 'Teal', 185, 0.09),
  ...identity(5, 'Sky blue', 230, 0.1),
  ...identity(6, 'Blue', 265, 0.13),
  ...identity(7, 'Purple', 300, 0.13),
  ...identity(8, 'Pink', 345, 0.13),
}

/** A token that keeps the value of another one inside a bar, for what paints its own fill there. */
const kept = (name: string, description: string, use: Partial<ThemeColor>): ThemeToken => {
  const source = ownTokens[name]
  if (!source) throw new Error(`Unknown token ${name}`)
  const reason = `The value of \`${name}\`, which an inverse bar replaces by its own text colour.`
  const values = ({ light, dark, role }: ThemeColor): ThemeColor => ({
    light,
    dark,
    ...(role && { role }),
    sameAs: name,
    reason,
    ...use,
  })
  return { description, webtui: values(source.webtui), flat: values(source.flat) }
}

/** A token that keeps the value of a different one in each theme. */
const setIn = (
  description: string,
  sources: Record<ThemeName, string>,
  use: Partial<ThemeColor>,
): ThemeToken => {
  const { webtui, flat } = sources
  const reason = 'What webtui draws on the ground of a panel, flat gives a tone of its own.'
  return {
    description,
    webtui: kept(webtui, description, { ...use, reason }).webtui,
    flat: kept(flat, description, { ...use, reason }).flat,
  }
}

export const themeTokens: Readonly<Record<string, ThemeToken>> = {
  ...ownTokens,
  inset: setIn(
    'Parts set into a page or a panel: code blocks, board lanes, the heads of tables and comments.',
    { webtui: 'card', flat: 'muted' },
    {},
  ),
  'inset-foreground': setIn(
    'Text on `inset`.',
    { webtui: 'card-foreground', flat: 'card-foreground' },
    { on: ['inset'] },
  ),
  'field-muted': kept('muted-foreground', 'Placeholders on `field`.', { on: ['field'] }),
  'field-destructive': kept('destructive', 'The edge of an invalid field.', { edgeOn: ['field'] }),
}

/** The colours of one theme. */
export function themeColors(theme: ThemeName): Readonly<Record<string, ColorToken>> {
  return Object.fromEntries(
    Object.entries(themeTokens).map(([name, { description, canvas, [theme]: values }]) => [
      name,
      { description, ...(canvas && { canvas }), ...values },
    ]),
  )
}

export const radius = {
  description: 'Base corner radius. Every step below derives from it.',
  rem: { webtui: 0, flat: 0.25 },
} satisfies { description: string; rem: Record<ThemeName, number> }

/** Steps of the radius scale, as shares of the base radius, so that 0 keeps every corner square. */
export const radiusScale: Readonly<Record<string, { description: string; share: number }>> = {
  'radius-sm': { description: 'Corners of the smallest elements.', share: 0.75 },
  'radius-md': { description: 'Corners of buttons and form controls.', share: 0.75 },
  'radius-lg': { description: 'The base radius itself, for panels.', share: 1 },
  'radius-xl': { description: 'Corners of the largest panels.', share: 1 },
}

/** Outer sizes of single-line controls, the same in both themes. */
export const controlSizes = {
  /** The line of text in a control. The padding above and below fills the rest. */
  lineRem: 1.125,
  /** The size of all of them for a coarse pointer. */
  coarseRem: 2.5,
  steps: {
    xs: { description: 'The smallest controls.', rem: 1.5 },
    sm: { description: 'Small controls.', rem: 1.75 },
    md: { description: 'Controls of the default size.', rem: 1.75 },
    lg: { description: 'Large controls.', rem: 2 },
  } as Readonly<Record<string, { description: string; rem: number }>>,
}
