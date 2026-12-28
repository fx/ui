import {
  controlSizes,
  radius,
  radiusScale,
  type ThemeColor,
  type ThemeName,
  themeColors,
  themeNames,
  themeTokens,
} from './themes'
import {
  type AnimationToken,
  animations,
  type ColorToken,
  fonts,
  type HostRole,
  hostRoles,
  type Oklch,
  type TextSize,
  textSizes,
} from './tokens'

export type Mode = 'light' | 'dark'

export type Colors = Readonly<Record<string, ColorToken>>

/**
 * The luminance where 1.05 / (y + 0.05) equals (y + 0.05) / 0.05, so that white and black read
 * equally well.
 */
const CROSSOVER = (Math.sqrt(1.05 * 0.05) - 0.05).toFixed(7)

/**
 * CSS for 1 when the relative luminance `y` is below that, else 0. A finite factor would leave a
 * narrow ramp of unreadable greys around the point. At the point itself the product is NaN, which
 * CSS turns into 0.
 */
const WHITE_IF_DARK = `clamp(0, (${CROSSOVER} - y) * infinity, 1)`

export function oklch({ l, c, h, alpha }: Oklch): string {
  return `oklch(${l} ${c} ${h}${alpha === undefined ? '' : ` / ${Math.round(alpha * 100)}%`})`
}

/** The role behind a token's `legibleOn` fill. */
function fillRole(colors: Colors, token: ColorToken): HostRole | undefined {
  if (token.legibleOn === undefined) return undefined
  const role = colors[token.legibleOn]?.role
  if (!role) throw new Error(`legibleOn: "${token.legibleOn}" takes no host role`)
  return role
}

/** The token's own value, or the host's colour in its place. */
function withHost(colors: Colors, token: ColorToken, own: string): string {
  if (token.sameAs) return `var(--${token.sameAs})`
  if (token.role) {
    const raw = `var(--tx-${token.role}, ${own})`
    return token.opaque ? `var(--bar-tx-${token.role}, ${token.needsInk ? own : raw})` : raw
  }
  const role = fillRole(colors, token)
  return role ? `var(--on-tx-${role}, ${own})` : own
}

export function colorDeclarations(colors: Colors, mode: Mode): string[] {
  return Object.entries(colors).map(
    ([name, token]) => `  --${name}: ${withHost(colors, token, oklch(token[mode]))};`,
  )
}

/** The variables that hold black or white for a role's colour, and that role. */
function inks(palettes: readonly Colors[]): Map<string, HostRole> {
  const roles = palettes.flatMap((colors) =>
    Object.values(colors).map((token) => fillRole(colors, token)),
  )
  return new Map(
    roles.filter((role) => role !== undefined).map((role) => [`--on-tx-${role}`, role]),
  )
}

/** The variables that hold a role's colour without its opacity, for derived text, and that role. */
function bars(palettes: readonly Colors[]): Map<string, HostRole> {
  const tokens = palettes.flatMap(Object.values<ColorToken>).filter(({ opaque }) => opaque)
  return new Map(tokens.flatMap(({ role }) => (role ? [[`--bar-tx-${role}`, role]] : [])))
}

/**
 * Black or white, whichever reads on the role's colour, and opaque also when that is not.
 * While the role is unset the variable is invalid, so a `var()` naming it uses its fallback.
 */
export function legibleRules(palettes: readonly Colors[]): string[] {
  return [
    '@supports (color: color(from red xyz-d65 x y z)) {',
    '  :root,',
    '  .dark {',
    ...[...bars(palettes)].map(
      ([name, role]) => `    ${name}: color(from var(--tx-${role}) xyz-d65 x y z / 1);`,
    ),
    ...[...inks(palettes)].flatMap(([name, role]) => [
      `    ${name}: color(`,
      `      from var(--tx-${role}) xyz-d65 calc(0.9505 * ${WHITE_IF_DARK})`,
      // Broken over lines the way Biome does, so that lint accepts the file.
      `        ${WHITE_IF_DARK}`,
      `        calc(1.089 * ${WHITE_IF_DARK}) /`,
      '      1',
      '    );',
    ]),
    '  }',
    '}',
  ]
}

export function fontStack(families: readonly string[]): string {
  return families.map((name) => (name.includes(' ') ? `"${name}"` : name)).join(', ')
}

export function animationValue({ keyframes, durationMs, easing }: AnimationToken): string {
  return `${keyframes} ${durationMs / 1000}s ${easing}`
}

/*
 * Every selector counts as one class, `:where()` as none. The later of two rules wins, and a
 * page's own `:root` or `.dark` rule after the stylesheet wins over all of them.
 */
const ROOT: Record<ThemeName, string> = {
  webtui: ':root',
  flat: ':root:where([data-fx-theme="flat"])',
}
const DARK: Record<ThemeName, string> = {
  webtui: '.dark',
  flat: '.dark:where(:root[data-fx-theme="flat"], :root[data-fx-theme="flat"] *)',
}

const palettes = themeNames.map((theme) => ({ theme, colors: themeColors(theme) }))

const everyPalette = palettes.map(({ colors }) => colors)

function controlDeclarations(): string[] {
  const { lineRem, steps } = controlSizes
  return [
    ...Object.entries(steps).map(([step, { rem }]) => `  --control-${step}: ${rem}rem;`),
    // What a line of text and two borders of 1px leave above and below.
    ...Object.keys(steps).map(
      (step) =>
        `  --control-pad-${step}: calc((var(--control-${step}) - ${lineRem}rem) / 2 - 1px);`,
    ),
    ...coarseTexts.flatMap(([name, size]) => textDeclarations(name, size)),
  ]
}

/** Text sizes that are larger for a coarse pointer, so that they need a variable. */
const coarseTexts = Object.entries(textSizes).filter(([, { coarse }]) => coarse)

const textDeclarations = (name: string, { rem, lineRem }: Omit<TextSize, 'description'>) => [
  `  --${name}-size: ${rem}rem;`,
  `  --${name}-line: ${lineRem}rem;`,
]

/** What Tailwind makes a `text-*` class of. */
function textTheme([name, { rem, lineRem, coarse }]: readonly [string, TextSize]): string[] {
  const [size, line] = coarse
    ? [`var(--${name}-size)`, `var(--${name}-line)`]
    : [`${rem}rem`, `${lineRem}rem`]
  return [`  --${name}: ${size};`, `  --${name}--line-height: ${line};`]
}

function radiusStep(share: number): string {
  return share === 1 ? 'var(--radius)' : `calc(var(--radius) * ${share})`
}

/** The colours that a bar changes for what is in it, and keeps in `--off-bar-*`. See globals.css. */
export const barColors: readonly string[] = [
  'foreground',
  'muted-foreground',
  'destructive',
  'ring',
  'input',
  'primary',
  'primary-foreground',
  'destructive-foreground',
  'destructive-surface',
  'success',
  'success-surface',
  'warning',
  'warning-surface',
  'info',
  'info-surface',
  'selection-mark',
]
const offBar = barColors.map((name) => `--off-bar-${name}`)

/** The package stylesheet with both themes, where the `dark` class selects the dark values. */
export function renderCss(): string {
  return [
    '/* Generated from src/tokens by `bun run tokens`. Do not edit. */',
    ...palettes.flatMap(({ theme, colors }) => [
      '',
      `${ROOT[theme]} {`,
      ...colorDeclarations(colors, 'light'),
      `  --radius: ${radius.rem[theme]}rem;`,
      ...(theme === themeNames[0] ? controlDeclarations() : []),
      '}',
    ]),
    ...palettes.flatMap(({ theme, colors }) => [
      '',
      `${DARK[theme]} {`,
      ...colorDeclarations(colors, 'dark'),
      '}',
    ]),
    '',
    '/* A dark section has colours of its own, not those outside a bar around the section. */',
    '.dark {',
    ...offBar.map((name) => `  ${name}: initial;`),
    '}',
    '',
    '@media (pointer: coarse) {',
    '  :root {',
    ...Object.keys(controlSizes.steps).map(
      (step) => `    --control-${step}: ${controlSizes.coarseRem}rem;`,
    ),
    ...coarseTexts.flatMap(([name, { coarse }]) =>
      coarse ? textDeclarations(name, coarse).map((line) => `  ${line}`) : [],
    ),
    '  }',
    '}',
    '',
    '/* Host colours that need a text colour on them, and that text: black or white, whichever reads. */',
    ...legibleRules(everyPalette),
    '',
    '@theme inline {',
    ...Object.keys(palettes[0]?.colors ?? {}).map((name) => `  --color-${name}: var(--${name});`),
    ...Object.entries(radiusScale).map(([name, { share }]) => `  --${name}: ${radiusStep(share)};`),
    ...Object.entries(textSizes).flatMap(textTheme),
    ...Object.entries(fonts).map(([name, { families }]) => `  --${name}: ${fontStack(families)};`),
    ...Object.entries(animations).map(([name, token]) => `  --${name}: ${animationValue(token)};`),
    '}',
    '',
  ].join('\n')
}

/** Both values of a token in one; the browser picks by `color-scheme`. */
function lightDark(token: ColorToken): string {
  const [light, dark] = [oklch(token.light), oklch(token.dark)]
  return light === dark ? light : `light-dark(${light}, ${dark})`
}

function browserColorValue(colors: Colors, token: ColorToken): string {
  const value = withHost(colors, token, lightDark(token))
  return token.canvas ? `var(--tx-${token.canvas}, ${value})` : value
}

/** Splits a long `var()` over lines the way Biome does, so that lint accepts the file. */
function wrapVar(line: string): string {
  if (line.length <= 100) return line
  return line.replace(/^( *)(.+?: var\()(.+?), (.+)\);$/, '$1$2\n$1  $3,\n$1  $4\n$1);')
}

/** Declarations for `color-scheme` to choose from, inside `@supports`. */
export function browserDeclarations(colors: Colors): string[] {
  return Object.entries(colors).map(([name, token]) =>
    wrapVar(`    --${name}: ${browserColorValue(colors, token)};`),
  )
}

/** Gives every colour the value of the parent element, inside `@supports`. */
export function inheritDeclarations(palettes: readonly Colors[]): string[] {
  const names = new Set(palettes.flatMap(Object.keys).map((name) => `--${name}`))
  return [...names, ...bars(palettes).keys(), ...inks(palettes).keys(), ...offBar].map(
    (name) => `    ${name}: inherit;`,
  )
}

/** Overrides the colours of `renderCss()` in the browser stylesheet. */
export function renderBrowserCss(): string {
  return [
    '/* Generated from src/tokens by `bun run tokens`. Do not edit. */',
    '',
    '/* Colours follow `color-scheme`. Without light-dark(), the `dark` class still switches them. */',
    '@supports (color: light-dark(red, red)) {',
    ...palettes.flatMap(({ theme, colors }) => [
      `  ${ROOT[theme]} {`,
      ...browserDeclarations(colors),
      '  }',
      '',
    ]),
    "  /* Undoes the `.dark` rules of globals.css, so that the root element's values apply here too. */",
    '  .dark:where(:not(:root)) {',
    ...inheritDeclarations(everyPalette),
    '  }',
    '}',
    '',
  ].join('\n')
}

function table(header: readonly string[], rows: readonly (readonly string[])[]): string[] {
  return [header, header.map(() => '---'), ...rows].map((cells) => `| ${cells.join(' | ')} |`)
}

function hostCell(colors: Colors, token: ColorToken): string {
  if (token.sameAs) return `as \`--${token.sameAs}\``
  if (token.role) return `\`${token.role}\`${token.needsInk ? ', where the text can follow' : ''}`
  const role = fillRole(colors, token)
  return role ? `legible on \`${role}\`` : 'none'
}

const docsColor = (color: Oklch) => `\`${color.alpha === 0 ? 'transparent' : oklch(color)}\``

const themeTitles: Readonly<Record<ThemeName, string>> = {
  webtui: 'webtui, the default',
  flat: 'flat, with `data-fx-theme="flat"` on the root element',
}

function themeDocs({ theme, colors }: { theme: ThemeName; colors: Colors }): string[] {
  return [
    `### ${themeTitles[theme]}`,
    '',
    ...table(
      ['Token', 'Light', 'Dark', 'Host role', 'Why'],
      Object.entries(colors).map(([name, token]) => [
        `\`--${name}\``,
        docsColor(token.light),
        docsColor(token.dark),
        hostCell(colors, token),
        token.reason,
      ]),
    ),
    '',
  ]
}

/** The tokens that take a role, with the theme where only one of them does. */
function tokensTaking(role: HostRole): string {
  const takes = ({ role: own }: ThemeColor) => own === role
  return Object.entries(themeTokens)
    .flatMap(([name, token]) => {
      const taking = themeNames.filter((theme) => takes(token[theme]))
      if (taking.length === 0) return []
      return [`\`--${name}\`${taking.length < themeNames.length ? ` (${taking.join()})` : ''}`]
    })
    .join(', ')
}

const pixels = (rem: number) => `${rem * 16}px`

export function renderDocs(): string {
  return [
    '<!-- Generated from src/tokens by `bun run tokens`. Do not edit. -->',
    '',
    '# Design tokens',
    '',
    'Every token is a CSS variable. Consumers can override the colours, sizes and `--radius` in their own `:root` and `.dark` rules, and the radius steps, text sizes, fonts and animations in an `@theme inline` block. Load the `:root` and `.dark` rules after the library stylesheet, because the later rule wins. Tailwind utilities such as `bg-card`, `rounded-md`, `text-ui`, `font-mono` and `animate-collapsible-down` use them.',
    '',
    'There are two themes, `webtui` and `flat`, each with light and dark values. `data-fx-theme="flat"` on the root element selects the second one. Without the attribute, or with any other value, it is `webtui`.',
    '',
    'This page describes the package stylesheet, where the `dark` class selects the dark values. In the stylesheet of the browser modules `color-scheme` selects them, and the page can also supply its background; see [Colour scheme](browser-modules.md#colour-scheme).',
    '',
    '## Colours',
    '',
    ...table(
      ['Token', 'Description'],
      Object.entries(themeTokens).map(([name, { description }]) => [`\`--${name}\``, description]),
    ),
    '',
    'The values below apply when the host sets no `--tx-*` variable. "Host role" is the role a token follows when the host does; see [Host theme](#host-theme).',
    '',
    ...palettes.flatMap(themeDocs),
    '## Radius',
    '',
    ...table(
      ['Token', 'Value', 'Description'],
      [
        [
          '`--radius`',
          themeNames.map((theme) => `\`${radius.rem[theme]}rem\` in ${theme}`).join(', '),
          radius.description,
        ],
        ...Object.entries(radiusScale).map(([name, { description, share }]) => [
          `\`--${name}\``,
          `\`${radiusStep(share)}\``,
          description,
        ]),
      ],
    ),
    '',
    '## Control sizes',
    '',
    `The outer height of single-line controls, the same in both themes. For a coarse pointer each is \`${controlSizes.coarseRem}rem\` (${pixels(controlSizes.coarseRem)}). \`--control-pad-*\` is the padding above and below a line of \`${controlSizes.lineRem}rem\` in a control of that size, so that one with more or larger text grows.`,
    '',
    ...table(
      ['Token', 'Value', 'Description'],
      Object.entries(controlSizes.steps).map(([step, { description, rem }]) => [
        `\`--control-${step}\``,
        `\`${rem}rem\` (${pixels(rem)})`,
        description,
      ]),
    ),
    '',
    '## Text sizes',
    '',
    ...table(
      ['Token', 'Size and line height', 'Description'],
      Object.entries(textSizes).map(([name, { description, rem, lineRem, coarse }]) => [
        `\`--${name}\``,
        `\`${rem}rem\` / \`${lineRem}rem\`${
          coarse ? `, coarse pointer: \`${coarse.rem}rem\` / \`${coarse.lineRem}rem\`` : ''
        }`,
        description,
      ]),
    ),
    '',
    '## Fonts',
    '',
    ...table(
      ['Token', 'Value', 'Description'],
      Object.entries(fonts).map(([name, { description, families }]) => [
        `\`--${name}\``,
        `\`${fontStack(families)}\``,
        description,
      ]),
    ),
    '',
    '## Animations',
    '',
    ...table(
      ['Token', 'Value', 'Description'],
      Object.entries(animations).map(([name, token]) => [
        `\`--${name}\``,
        `\`${animationValue(token)}\``,
        token.description,
      ]),
    ),
    '',
    '## Host theme',
    '',
    'An application drawn inside a host can take its text and line colours from the host. The host sets one `--tx-<role>` variable per role it wants to supply. The roles are those of the [tx theme](https://github.com/fx/tx/blob/main/docs/specs/theming/index.md), and tokens map to them by meaning, not by name.',
    '',
    ...table(
      ['Variable', 'Meaning', 'Tokens'],
      Object.entries(hostRoles).map(([role, { meaning, unused }]) => [
        `\`--tx-${role}\``,
        meaning,
        unused === undefined ? tokensTaking(role as HostRole) : `None. ${unused}`,
      ]),
    ),
    '',
    '- Every variable is optional. A token whose variable is not set keeps its own value.',
    '- Each value is one opaque CSS colour. An empty or invalid value does not count as unset: the tokens that use it become invalid instead of falling back.',
    '- Surfaces do not follow the host, because no role names one. The exception is `--background` in the browser stylesheet, which takes `--tx-background`. With the package stylesheet, a host with a dark theme must also put the `dark` class on the root element; a host with a light theme must not. With the browser stylesheet, the host sets `color-scheme` instead. Some fills do follow, because their token takes a role: `destructive` (`danger`), the thumb of a switch (`content`), and in webtui the bars `highlight` and `selected` (`cursor`).',
    "- Text is drawn on the surfaces listed above, not on the host's own background, unless the host supplies it to the browser stylesheet. Choose text colours that reach 4.5:1 on those too: in the dark mode, `secondary` and `accent` are the lightest, and in flat also `highlight`, `selected` and the surfaces of the statuses.",
    '- `cursor` colours the bars of webtui only where the browser can derive the text on them: black or white, whichever reads better. All text on a bar takes that colour, status colours included. Other browsers keep the bar and the text of the theme.',
    '- Set the variables on the root element. With the package stylesheet, the element that carries `dark` works too. The tokens are resolved there, so a variable set further down has no effect on them.',
    '- With `--tx-danger` set, `--destructive-foreground` becomes black or white, whichever reads better on that colour. Browsers without relative colour syntax keep its own value.',
    "- A `:root` or `.dark` override in the consumer's own CSS still wins over the host. Override a fill and its `-foreground` together.",
    '',
  ].join('\n')
}
