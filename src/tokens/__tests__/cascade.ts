/** A small CSS cascade, enough to work out what the generated stylesheets give an element. */

interface Rule {
  /** The conditions of the at-rules around it. */
  readonly conditions: readonly string[]
  readonly selector: string
  readonly declarations: ReadonlyMap<string, string>
}

export interface Browser {
  readonly lightDark: boolean
  readonly relativeColors: boolean
  readonly coarsePointer: boolean
}

export const modernBrowser: Browser = {
  lightDark: true,
  relativeColors: true,
  coarsePointer: false,
}

/** The index of the bracket that closes the one at `open`. */
function closing(text: string, open: number): number {
  const pair = text[open] === '{' ? '{}' : '()'
  let depth = 0
  for (let i = open; i < text.length; i++) {
    if (text[i] === pair[0]) depth++
    if (text[i] === pair[1] && --depth === 0) return i
  }
  throw new Error(`Unclosed bracket in ${text.slice(open, open + 40)}`)
}

export function parseRules(css: string, conditions: readonly string[] = []): Rule[] {
  const text = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\( | (?=\))/g, (space) => space.trim())
  const rules: Rule[] = []
  let at = 0
  for (let open = text.indexOf('{'); open >= 0; open = text.indexOf('{', at)) {
    const end = closing(text, open)
    const prelude = text.slice(at, open).trim()
    const body = text.slice(open + 1, end)
    at = end + 1
    if (/^@(supports|media)/.test(prelude)) {
      rules.push(...parseRules(body, [...conditions, prelude]))
    } else if (!prelude.startsWith('@')) {
      const declarations = body.split(';').flatMap((line) => {
        const [, name, value] = line.match(/^ *(--[\w-]+): (.+?) *$/) ?? []
        if (name && value) return [[name, value] as const]
        if (line.trim()) throw new Error(`Unexpected declaration ${line}`)
        return []
      })
      rules.push({ conditions, selector: prelude, declarations: new Map(declarations) })
    }
  }
  return rules
}

function holds(condition: string, browser: Browser): boolean {
  if (condition === '@supports (color: light-dark(red, red))') return browser.lightDark
  if (condition === '@supports (color: color(from red xyz-d65 x y z))')
    return browser.relativeColors
  if (condition === '@media (pointer: coarse)') return browser.coarsePointer
  throw new Error(`Unknown condition ${condition}`)
}

/** Splits `first, rest` at the first comma outside brackets. */
function splitComma(text: string): [string, string | undefined] {
  let depth = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    if (text[i] === ')') depth--
    if (text[i] === ',' && depth === 0) return [text.slice(0, i).trim(), text.slice(i + 1).trim()]
  }
  return [text.trim(), undefined]
}

/**
 * The computed value of a custom property, undefined when it is unset or invalid. The later of
 * two rules wins, which is right only while all selectors have the same specificity.
 * What the host sets is in the `style` of an element.
 */
export function customProperty(
  rules: readonly Rule[],
  element: Element,
  name: string,
  browser: Browser = modernBrowser,
): string | undefined {
  const inherited = () =>
    element.parentElement ? customProperty(rules, element.parentElement, name, browser) : undefined
  const own = (element as HTMLElement).style.getPropertyValue(name)
  const declared =
    own ||
    rules
      .filter(
        ({ conditions, selector, declarations }) =>
          declarations.has(name) &&
          conditions.every((condition) => holds(condition, browser)) &&
          element.matches(selector),
      )
      .pop()
      ?.declarations.get(name)
  if (declared === undefined || declared === 'inherit') return inherited()

  const substitute = (value: string): string | undefined => {
    const start = value.indexOf('var(')
    if (start < 0) return value
    const end = closing(value, start + 3)
    const [reference, fallback] = splitComma(value.slice(start + 4, end))
    const found =
      customProperty(rules, element, reference, browser) ??
      (fallback === undefined ? undefined : substitute(fallback))
    return found && substitute(value.slice(0, start) + found + value.slice(end + 1))
  }
  return substitute(declared)
}

/** The value `light-dark()` has under a colour scheme. */
export function inScheme(value: string, scheme: 'light' | 'dark'): string {
  if (!value.startsWith('light-dark(')) return value
  const [light, dark = ''] = splitComma(value.slice('light-dark('.length, -1))
  return scheme === 'light' ? light : dark
}
