import {
  type AnimationToken,
  animations,
  type ColorToken,
  colors,
  fonts,
  type HostRole,
  hostRoles,
  type Oklch,
  radius,
  radiusScale,
} from './tokens'

export type Mode = 'light' | 'dark'

export type Colors = Readonly<Record<string, ColorToken>>

/**
 * CSS for 1 when the relative luminance `y` is below the limit, else 0. The limit is where
 * 1.05 / (y + 0.05) equals (y + 0.05) / 0.05, sqrt(1.05 * 0.05) - 0.05: white and black read
 * equally well. A finite factor would leave a narrow ramp of unreadable greys around that point.
 * At exactly the limit the product is NaN, which CSS turns into 0.
 */
const whiteIfDark = (limit: number) => `clamp(0, (${limit} - y) * infinity, 1)`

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

/** The variables that hold a role's colour without its opacity, below derived text, and that role. */
function bars(palettes: readonly Colors[]): Map<string, HostRole> {
  const tokens = palettes.flatMap(Object.values<ColorToken>).filter(({ opaque }) => opaque)
  return new Map(tokens.flatMap(({ role }) => (role ? [[`--bar-tx-${role}`, role]] : [])))
}

/**
 * Black or white, whichever reads on the role's colour. While the role is unset
 * the variable is invalid, so a `var()` naming it uses its fallback.
 *
 * `published` keeps the form that `renderCss()` has always had, and goes away with it: a rounded
 * limit, and no opacity, so that the text is as translucent as the host's colour.
 */
export function legibleRules(palettes: readonly Colors[], published = false): string[] {
  const white = whiteIfDark(published ? 0.179 : 0.1791288)
  // Broken over lines the way Biome does, so that lint accepts the file.
  const end = published
    ? [`        ${white} calc(1.089 * ${white})`]
    : [`        ${white}`, `        calc(1.089 * ${white}) /`, '      1']
  return [
    '@supports (color: color(from red xyz-d65 x y z)) {',
    '  :root,',
    '  .dark {',
    ...[...bars(palettes)].map(
      ([name, role]) => `    ${name}: color(from var(--tx-${role}) xyz-d65 x y z / 1);`,
    ),
    ...[...inks(palettes)].flatMap(([name, role]) => [
      `    ${name}: color(`,
      `      from var(--tx-${role}) xyz-d65 calc(0.9505 * ${white})`,
      ...end,
      '    );',
    ]),
    '  }',
    '}',
  ]
}

function radiusStep(offsetPx: number): string {
  if (offsetPx === 0) return 'var(--radius)'
  return `calc(var(--radius) ${offsetPx < 0 ? '-' : '+'} ${Math.abs(offsetPx)}px)`
}

export function fontStack(families: readonly string[]): string {
  return families.map((name) => (name.includes(' ') ? `"${name}"` : name)).join(', ')
}

export function animationValue({ keyframes, durationMs, easing }: AnimationToken): string {
  return `${keyframes} ${durationMs / 1000}s ${easing}`
}

export function renderCss(): string {
  return [
    '/* Generated from src/tokens/tokens.ts by `bun run tokens`. Do not edit. */',
    '',
    ':root {',
    ...colorDeclarations(colors, 'light'),
    `  --radius: ${radius.rem}rem;`,
    '}',
    '',
    '.dark {',
    ...colorDeclarations(colors, 'dark'),
    '}',
    '',
    '/* Black or white text, whichever reads on the host colour behind it. */',
    ...legibleRules([colors], true),
    '',
    '@theme inline {',
    ...Object.keys(colors).map((name) => `  --color-${name}: var(--${name});`),
    ...Object.entries(radiusScale).map(
      ([name, { offsetPx }]) => `  --${name}: ${radiusStep(offsetPx)};`,
    ),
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
  return [...names, ...bars(palettes).keys(), ...inks(palettes).keys()].map(
    (name) => `    ${name}: inherit;`,
  )
}

/** Overrides the colours of `renderCss()` in the browser stylesheet. */
export function renderBrowserCss(): string {
  return [
    '/* Generated from src/tokens/tokens.ts by `bun run tokens`. Do not edit. */',
    '',
    '/* Colours follow `color-scheme`. Without light-dark(), the `dark` class still switches them. */',
    '@supports (color: light-dark(red, red)) {',
    '  :root {',
    ...browserDeclarations(colors),
    '  }',
    '',
    "  /* Undoes the `.dark` rules of globals.css, so that the root element's values apply here too. */",
    '  .dark:where(:not(:root)) {',
    ...inheritDeclarations([colors]),
    '  }',
    '}',
    '',
  ].join('\n')
}

function table(header: readonly string[], rows: readonly (readonly string[])[]): string[] {
  return [header, header.map(() => '---'), ...rows].map((cells) => `| ${cells.join(' | ')} |`)
}

function hostCell(token: ColorToken): string {
  if (token.role) return `\`${token.role}\``
  const role = fillRole(colors, token)
  return role ? `legible on \`${role}\`` : 'none'
}

function tokensTaking(role: HostRole): string {
  return Object.entries(colors)
    .filter(([, token]) => token.role === role)
    .map(([name]) => `\`--${name}\``)
    .join(', ')
}

export function renderDocs(): string {
  return [
    '<!-- Generated from src/tokens/tokens.ts by `bun run tokens`. Do not edit. -->',
    '',
    '# Design tokens',
    '',
    'Every token is a CSS variable. Consumers can override the colours and `--radius` in their own `:root` and `.dark` rules, and the radius steps, fonts and animations in an `@theme inline` block. Load the `:root` and `.dark` rules after the library stylesheet, because the later rule wins. Tailwind utilities such as `bg-card`, `rounded-md`, `font-mono` and `animate-collapsible-down` use them.',
    '',
    'This page describes the package stylesheet, where the `dark` class selects the dark values. In the stylesheet of the browser modules `color-scheme` selects them, and the page can also supply its background; see [Colour scheme](browser-modules.md#colour-scheme).',
    '',
    '## Colours',
    '',
    'The values shown apply when the host sets no `--tx-*` variable. "Host role" is the role a token follows when the host does; see [Host theme](#host-theme).',
    '',
    ...table(
      ['Token', 'Light', 'Dark', 'Description', 'Host role', 'Why'],
      Object.entries(colors).map(([name, token]) => [
        `\`--${name}\``,
        `\`${oklch(token.light)}\``,
        `\`${oklch(token.dark)}\``,
        token.description,
        hostCell(token),
        token.reason,
      ]),
    ),
    '',
    '## Radius',
    '',
    ...table(
      ['Token', 'Value', 'Description'],
      [
        ['`--radius`', `\`${radius.rem}rem\``, radius.description],
        ...Object.entries(radiusScale).map(([name, { description, offsetPx }]) => [
          `\`--${name}\``,
          `\`${radiusStep(offsetPx)}\``,
          description,
        ]),
      ],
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
    '- Surfaces do not follow the host, because no role names one. The exception is `--background` in the browser stylesheet, which takes `--tx-background`. With the package stylesheet, a host with a dark theme must also put the `dark` class on the root element; a host with a light theme must not. With the browser stylesheet, the host sets `color-scheme` instead. Three small fills do follow, because their token takes a role: the `destructive` fill (`danger`), the track of an unchecked switch (`chrome`) and the inverse avatar (`content`).',
    "- Text is drawn on the surfaces listed above, not on the host's own background, unless the host supplies it to the browser stylesheet. Choose text colours that reach 4.5:1 on those too: in the dark theme, `muted`, `secondary` and `accent` are the lightest.",
    '- Set the variables on the root element. With the package stylesheet, the element that carries `dark` works too. The tokens are resolved there, so a variable set further down has no effect on them.',
    '- With `--tx-danger` set, `--destructive-foreground` becomes black or white, whichever reads better on that colour. Browsers without relative colour syntax keep its own value.',
    "- A `:root` or `.dark` override in the consumer's own CSS still wins over the host. Override a fill and its `-foreground` together.",
    '',
  ].join('\n')
}
