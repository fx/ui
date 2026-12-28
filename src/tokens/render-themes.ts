import {
  animationValue,
  browserDeclarations,
  colorDeclarations,
  fontStack,
  inheritDeclarations,
  legibleRules,
} from './render'
import {
  controlSizes,
  type ThemeName,
  themeColors,
  themeNames,
  themeRadius,
  themeRadiusScale,
} from './themes'
import { animations, fonts } from './tokens'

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
  ]
}

function radiusStep(share: number): string {
  return share === 1 ? 'var(--radius)' : `calc(var(--radius) * ${share})`
}

/** The package stylesheet with both themes, where the `dark` class selects the dark values. */
export function renderThemeCss(): string {
  return [
    '/* Generated from src/tokens/themes.ts by `bun run tokens`. Do not edit. */',
    ...palettes.flatMap(({ theme, colors }) => [
      '',
      `${ROOT[theme]} {`,
      ...colorDeclarations(colors, 'light'),
      `  --radius: ${themeRadius.rem[theme]}rem;`,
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
    '@media (pointer: coarse) {',
    '  :root {',
    ...Object.keys(controlSizes.steps).map(
      (step) => `    --control-${step}: ${controlSizes.coarseRem}rem;`,
    ),
    '  }',
    '}',
    '',
    '/* Host colours that need a text colour on them, and that text: black or white, whichever reads. */',
    ...legibleRules(everyPalette),
    '',
    '@theme inline {',
    ...Object.keys(palettes[0]?.colors ?? {}).map((name) => `  --color-${name}: var(--${name});`),
    ...Object.entries(themeRadiusScale).map(
      ([name, { share }]) => `  --${name}: ${radiusStep(share)};`,
    ),
    ...Object.entries(fonts).map(([name, { families }]) => `  --${name}: ${fontStack(families)};`),
    ...Object.entries(animations).map(([name, token]) => `  --${name}: ${animationValue(token)};`),
    '}',
    '',
  ].join('\n')
}

/** Overrides the colours of `renderThemeCss()` in the browser stylesheet. */
export function renderBrowserThemeCss(): string {
  return [
    '/* Generated from src/tokens/themes.ts by `bun run tokens`. Do not edit. */',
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
