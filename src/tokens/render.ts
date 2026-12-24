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

type Mode = 'light' | 'dark'

/**
 * CSS for 1 when the relative luminance `y` is below 0.179, else 0. At 0.179,
 * 1.05 / (y + 0.05) equals (y + 0.05) / 0.05: white and black read equally well.
 * A finite factor would leave a narrow ramp of unreadable greys around that point.
 * At exactly 0.179 the product is NaN, which CSS turns into 0.
 */
const WHITE_IF_DARK = 'clamp(0, (0.179 - y) * infinity, 1)'

function oklch({ l, c, h, alpha }: Oklch): string {
  return `oklch(${l} ${c} ${h}${alpha === undefined ? '' : ` / ${Math.round(alpha * 100)}%`})`
}

/** The role behind a token's `legibleOn` fill. */
function fillRole(token: ColorToken): HostRole | undefined {
  if (token.legibleOn === undefined) return undefined
  const role = colors[token.legibleOn]?.role
  if (!role) throw new Error(`legibleOn: "${token.legibleOn}" takes no host role`)
  return role
}

/** The token's own value, or the host's colour in its place. */
function withHost(token: ColorToken, own: string): string {
  if (token.role) return `var(--tx-${token.role}, ${own})`
  const role = fillRole(token)
  return role ? `var(--on-tx-${role}, ${own})` : own
}

function colorDeclarations(mode: Mode): string[] {
  return Object.entries(colors).map(
    ([name, token]) => `  --${name}: ${withHost(token, oklch(token[mode]))};`,
  )
}

/** The roles that have an `--on-tx-<role>` variable. */
const legibleRoles = [...new Set(Object.values(colors).map(fillRole))].filter(
  (role) => role !== undefined,
)

/**
 * Black or white, whichever reads on the role's colour. While the role is unset
 * the variable is invalid, so a `var()` naming it uses its fallback.
 */
function legibleRules(): string[] {
  return [
    '@supports (color: color(from red xyz-d65 x y z)) {',
    '  :root,',
    '  .dark {',
    ...legibleRoles.flatMap((role) => [
      `    --on-tx-${role}: color(`,
      `      from var(--tx-${role}) xyz-d65 calc(0.9505 * ${WHITE_IF_DARK})`,
      `        ${WHITE_IF_DARK} calc(1.089 * ${WHITE_IF_DARK})`,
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

function fontStack(families: readonly string[]): string {
  return families.map((name) => (name.includes(' ') ? `"${name}"` : name)).join(', ')
}

function animationValue({ keyframes, durationMs, easing }: AnimationToken): string {
  return `${keyframes} ${durationMs / 1000}s ${easing}`
}

export function renderCss(): string {
  return [
    '/* Generated from src/tokens/tokens.ts by `bun run tokens`. Do not edit. */',
    '',
    ':root {',
    ...colorDeclarations('light'),
    `  --radius: ${radius.rem}rem;`,
    '}',
    '',
    '.dark {',
    ...colorDeclarations('dark'),
    '}',
    '',
    '/* Black or white text, whichever reads on the host colour behind it. */',
    ...legibleRules(),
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

function browserColorValue(token: ColorToken): string {
  const value = withHost(token, lightDark(token))
  return token.canvas ? `var(--tx-${token.canvas}, ${value})` : value
}

/** Splits a long `var()` over lines the way Biome does, so that lint accepts the file. */
function wrapVar(line: string): string {
  if (line.length <= 100) return line
  return line.replace(/^( *)(.+?: var\()(.+?), (.+)\);$/, '$1$2\n$1  $3,\n$1  $4\n$1);')
}

/** Overrides the colours of `renderCss()` in the browser stylesheet. */
export function renderBrowserCss(): string {
  return [
    '/* Generated from src/tokens/tokens.ts by `bun run tokens`. Do not edit. */',
    '',
    '/* Colours follow `color-scheme`. Without light-dark(), the `dark` class still switches them. */',
    '@supports (color: light-dark(red, red)) {',
    '  :root {',
    ...Object.entries(colors).map(([name, token]) =>
      wrapVar(`    --${name}: ${browserColorValue(token)};`),
    ),
    '  }',
    '',
    "  /* Undoes the `.dark` rules of globals.css, so that the root element's values apply here too. */",
    '  .dark:where(:not(:root)) {',
    ...Object.keys(colors).map((name) => `    --${name}: inherit;`),
    ...legibleRoles.map((role) => `    --on-tx-${role}: inherit;`),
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
  const role = fillRole(token)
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
