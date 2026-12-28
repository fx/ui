import { expect, type Locator, type Page } from '@playwright/test'
import { contrastRatio, hexLuminance } from '../../src/tokens/__tests__/contrast'
import { type ThemeName, themeColors, themeNames } from '../../src/tokens/themes'
import { textContrasts } from './contrast'
import { test } from './fixtures'
import { addCss, switchToPackageStyles } from './package-styles'

type Mode = 'light' | 'dark'

const modes: Mode[] = ['light', 'dark']
const combinations = themeNames.flatMap((theme) => modes.map((mode) => ({ theme, mode })))

/** Sets `data-fx-theme` on `<html>`, or removes it for `undefined`. */
const setTheme = (page: Page, theme: string | undefined) =>
  page.evaluate((name) => {
    if (name === undefined) delete document.documentElement.dataset.fxTheme
    else document.documentElement.dataset.fxTheme = name
  }, theme)

/** Opens the page with `css` as its own stylesheet, after the library's. */
async function open(page: Page, css: string, theme?: string) {
  await page.goto('/colours.html')
  if (theme !== undefined) await setTheme(page, theme)
  await page.evaluate((text) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(text)
    document.adoptedStyleSheets = [sheet]
  }, css)
  await expect(page.getByRole('main')).toBeVisible()
}

function token(name: string, mode: Mode, theme: ThemeName = 'webtui'): string {
  const value = themeColors(theme)[name]?.[mode]
  if (!value) throw new Error(`Unknown token ${name}`)
  return `oklch(${value.l} ${value.c} ${value.h} / ${value.alpha ?? 1})`
}

/** The colour as this browser writes it in a computed style. */
function computed(page: Page, color: string): Promise<string> {
  return page.evaluate((value) => {
    const probe = document.createElement('span')
    probe.style.color = value
    document.body.append(probe)
    const result = getComputedStyle(probe).color
    probe.remove()
    return result
  }, color)
}

/** The host's colour as a fill below derived text paints it. */
const opaque = (color: string) => `color(from ${color} xyz-d65 x y z / 1)`

async function expectColour(element: Locator, property: string, color: string) {
  await expect(element).toHaveCSS(property, await computed(element.page(), color))
}

async function expectSurface(
  element: Locator,
  surface: string,
  text: string,
  mode: Mode,
  theme?: ThemeName,
) {
  await expectColour(element, 'background-color', token(surface, mode, theme))
  await expectColour(element, 'color', token(text, mode, theme))
}

const button = (scope: Locator, name: string) => scope.getByRole('button', { name, exact: true })
const dateField = (scope: Locator) => scope.locator('input[type=date]').first()

async function expectOutline(element: Locator, width: string, color: string) {
  await expect(element).toHaveCSS('outline-style', 'solid')
  await expect(element).toHaveCSS('outline-width', width)
  await expectColour(element, 'outline-color', color)
}

/** The error stays on the edge of the field, and the focus goes around it. */
async function expectFocusedError(field: Locator, mode: Mode, theme?: ThemeName) {
  await field.focus()
  await expectColour(field, 'border-top-color', token('destructive', mode, theme))
  await expectOutline(field, '2px', token('ring', mode, theme))
}

/** Components that set both their surface and their text, or a line. */
async function expectComponents(scope: Locator, mode: Mode, theme?: ThemeName) {
  await expectSurface(scope.locator('[data-slot=card]'), 'card', 'card-foreground', mode, theme)
  await expectSurface(button(scope, 'Primary'), 'primary', 'primary-foreground', mode, theme)
  await expectSurface(button(scope, 'Outline'), 'field', 'field-foreground', mode, theme)
  await expectColour(dateField(scope), 'border-top-color', token('input', mode, theme))
  await expectFocusedError(scope.getByRole('textbox', { name: 'Invalid' }), mode, theme)
}

/** Controls that set their own fill and text colour, on whatever they are placed. */
const controls = (scope: Locator) => [
  button(scope, 'Outline'),
  button(scope, 'Outline toggle'),
  scope.getByRole('textbox', { name: 'Invalid' }),
  scope.getByRole('textbox', { name: 'Notes' }),
  scope.getByRole('combobox', { name: 'Size' }),
  scope.locator('[data-slot=combobox-anchor]').first(),
  scope.locator('[data-slot=combobox-anchor]').last(),
  scope.locator('[data-slot=command-block]'),
  scope.locator('[data-slot=text-block]'),
]

/** A computed colour as `#rrggbbaa`. */
function hex(element: Locator, property: 'color' | 'backgroundColor'): Promise<string> {
  return element.evaluate((node, name) => {
    const context = document.createElement('canvas').getContext('2d')
    if (!context) throw new Error('No canvas')
    context.fillStyle = getComputedStyle(node)[name]
    context.fillRect(0, 0, 1, 1)
    const bytes = [...context.getImageData(0, 0, 1, 1).data]
    return `#${bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')}`
  }, property)
}

/** Waits for colour transitions, which the page's own stylesheet starts too. */
async function settle(element: Locator) {
  await element.evaluate(async (node) => {
    getComputedStyle(node).backgroundColor
    await Promise.all(node.getAnimations().map((animation) => animation.finished))
  })
}

/** The contrast of an element's text on its own fill, which must be opaque. */
async function measure(element: Locator): Promise<{ fill: string; ratio: number }> {
  await settle(element)
  const fill = await hex(element, 'backgroundColor')
  expect(fill).toMatch(/ff$/)
  const text = await hex(element, 'color')
  return { fill, ratio: contrastRatio(hexLuminance(text), hexLuminance(fill)) }
}

async function expectReadableControls(scope: Locator, mode: Mode, theme?: ThemeName) {
  for (const control of controls(scope)) {
    expect((await measure(control)).ratio).toBeGreaterThanOrEqual(4.5)
    await control.hover()
    expect((await measure(control)).ratio).toBeGreaterThanOrEqual(4.5)
  }
  const toggle = button(scope, 'Outline toggle')
  await toggle.click()
  await expectSurface(toggle, 'selected', 'selected-foreground', mode, theme)
}

async function openSelect(scope: Locator): Promise<Locator> {
  await scope.getByRole('combobox', { name: 'Size' }).click()
  const popup = scope.page().locator('[data-slot=select-content]')
  await expect(popup).toBeVisible()
  return popup
}

async function openDialog(page: Page, scope = page.getByRole('main')): Promise<Locator> {
  await button(scope, 'Open').click()
  const dialog = page.getByRole('dialog', { name: 'Dialog' })
  await expect(dialog).toBeVisible()
  return dialog
}

const roots: { name: string; css: string; dark?: boolean; system?: Mode; mode: Mode }[] = [
  { name: 'dark', css: ':root { color-scheme: dark }', mode: 'dark' },
  { name: 'light', css: ':root { color-scheme: light }', system: 'dark', mode: 'light' },
  { name: 'no color-scheme', css: '', system: 'dark', mode: 'light' },
  {
    name: 'light dark on a dark system',
    css: ':root { color-scheme: light dark }',
    system: 'dark',
    mode: 'dark',
  },
  {
    name: 'light dark on a light system',
    css: ':root { color-scheme: light dark }',
    mode: 'light',
  },
  { name: 'only the dark class', css: '', dark: true, mode: 'light' },
  {
    name: 'the dark class and a rule for it',
    css: ':root { color-scheme: light } .dark { color-scheme: dark }',
    dark: true,
    mode: 'dark',
  },
]

for (const { theme, name, css, dark = false, system = 'light', mode } of themeNames.flatMap(
  (theme) => roots.map((root) => ({ ...root, theme })),
)) {
  test(`draws ${mode} colours of ${theme} for a root with ${name}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: system })
    await open(page, css, theme)
    if (dark) await page.evaluate(() => document.documentElement.classList.add('dark'))

    const main = page.getByRole('main')
    await expectSurface(page.locator('body'), 'background', 'foreground', mode, theme)
    await expectComponents(main, mode, theme)
    await button(main, 'Delete').focus()
    await expectOutline(button(main, 'Delete'), '1px', token('ring', mode, theme))

    const rootScheme = await page.evaluate(
      () => getComputedStyle(document.documentElement).colorScheme,
    )
    if (css === '') expect(rootScheme).toBe('normal')
    await expect(dateField(main)).toHaveCSS('color-scheme', rootScheme)

    const dialog = await openDialog(page)
    await expectSurface(dialog, 'popover', 'popover-foreground', mode, theme)
    await expectSurface(await openSelect(dialog), 'popover', 'popover-foreground', mode, theme)
  })
}

for (const { theme, root, nested } of themeNames.flatMap((theme) => [
  { theme, root: 'light', nested: 'dark' } as const,
  { theme, root: 'dark', nested: 'light' } as const,
])) {
  test(`draws ${nested} components in a ${nested} section of a ${root} page in ${theme}`, async ({
    page,
  }) => {
    const css = `:root { color-scheme: ${root} } #plain, #painted { color-scheme: ${nested} }`
    await open(page, css, theme)
    const plain = page.locator('#plain')
    const painted = page.locator('#painted')
    for (const section of [plain, painted]) {
      await expectComponents(section, nested, theme)
      await expect(dateField(section)).toHaveCSS('color-scheme', nested)
    }

    for (const control of [...controls(plain), ...controls(painted)]) {
      await expectColour(control, 'color', token('foreground', nested, theme))
    }
    await expectReadableControls(plain, nested, theme)

    // Inherited text keeps the colour computed outside the section, unless the section sets it.
    await expectColour(plain.locator('legend'), 'color', token('foreground', root, theme))
    await expectColour(painted.locator('legend'), 'color', token('foreground', nested, theme))
    await expectSurface(painted, 'background', 'foreground', nested, theme)

    // A popup is drawn in the body, so it follows the root.
    await expectSurface(await openSelect(painted), 'popover', 'popover-foreground', root, theme)
    // When the whole page changes, so does the open list.
    await page.evaluate((scheme) => {
      document.documentElement.style.colorScheme = scheme
    }, nested)
    const popup = page.locator('[data-slot=select-content]')
    await expectSurface(popup, 'popover', 'popover-foreground', nested, theme)
  })
}

test('keeps controls readable in a card with its own colours', async ({ page }) => {
  await open(page, '#in-card { --card: #111; --card-foreground: #eee }')
  const section = page.locator('#in-card')
  await expectColour(section.locator('legend'), 'color', '#eee')
  await expectReadableControls(section, 'light')
})

for (const theme of themeNames)
  test(`takes the page's own background and text colours in ${theme}`, async ({ page }) => {
    await open(
      page,
      ':root { color-scheme: dark; --tx-background: #102030; --tx-foreground: #ffeedd; --tx-content: #abcdef; --tx-danger: #800000 }',
      theme,
    )
    const main = page.getByRole('main')
    const card = main.locator('[data-slot=card]')
    await expectColour(page.locator('body'), 'background-color', '#102030')
    await expectColour(page.locator('body'), 'color', '#ffeedd')
    await expectColour(card, 'background-color', token('card', 'dark', theme))
    await expectColour(card, 'color', '#abcdef')
    // Panels in panels, and what is set into them, have the text colour of a panel too.
    const outer = page.locator('#in-card [data-slot=card]').first()
    await expectColour(outer.locator('[data-slot=card]'), 'color', '#abcdef')
    for (const part of [main, outer])
      for (const slot of ['command-block', 'text-block'])
        await expectColour(part.locator(`[data-slot=${slot}]`), 'color', '#abcdef')
    await expectColour(button(main, 'Delete'), 'background-color', opaque('#800000'))
    const dialog = await openDialog(page)
    await expectColour(dialog, 'background-color', token('popover', 'dark', theme))
    await expectColour(dialog, 'color', '#abcdef')
  })

test('takes the content colour for page text without a foreground colour', async ({ page }) => {
  await open(page, ':root { color-scheme: dark; --tx-content: #abcdef }')
  await expectColour(page.locator('body'), 'color', '#abcdef')
})

for (const mode of ['light', 'dark'] as const) {
  for (const host of [
    '',
    '--tx-danger: #ff9999',
    '--tx-danger: #757575',
    '--tx-danger: #600000',
    '--destructive: #000080; --destructive-foreground: #ff00c0',
    '--destructive: #200020; --destructive-foreground: #2a9030',
    '--destructive: #ffffff; --destructive-foreground: #767676',
    '--destructive: #000000; --destructive-foreground: #757575',
  ]) {
    test(`keeps a destructive button readable on a ${mode} page with ${host || 'its own colours'}`, async ({
      page,
    }) => {
      await open(page, `:root { color-scheme: ${mode}; ${host} }`)
      const remove = button(page.getByRole('main'), 'Delete')
      const rest = await measure(remove)
      expect(rest.ratio).toBeGreaterThanOrEqual(4.5)

      await remove.hover()
      const hovered = await measure(remove)
      // Pure black and white cannot move any further from their text.
      if (!/^#(000000|ffffff)/.test(rest.fill)) expect(hovered.fill).not.toBe(rest.fill)
      expect(hovered.ratio).toBeGreaterThanOrEqual(rest.ratio)
    })
  }

  test(`draws the edge of a key in prose on a ${mode} page`, async ({ page }) => {
    await open(page, `:root { color-scheme: ${mode} }`)
    const key = page.getByRole('main').locator('kbd')
    const edge = await computed(
      page,
      `color-mix(in oklab, ${token('foreground', mode)} 40%, transparent)`,
    )
    await expect(key).toHaveCSS('border-top-color', edge)
    await expect(key).toHaveCSS('border-top-width', '1px')
    await expect(key).not.toHaveCSS('box-shadow', /[1-9]\d*px/)
  })
}

for (const mode of ['light', 'dark'] as const) {
  test(`draws prose in the text colour of its card on a ${mode} page`, async ({ page }) => {
    await open(page, `:root { color-scheme: ${mode} }`)
    const card = page.locator('#inverted-article [data-slot=card]')
    await expectSurface(card, 'primary', 'primary-foreground', mode)
    for (const article of [page.locator('#article'), card]) {
      const contrasts = await textContrasts(article)
      expect(contrasts.length).toBeGreaterThan(30)
      expect(contrasts.filter(({ ratio }) => ratio < 4.5)).toEqual([])
    }
    await expectColour(card.locator('h1'), 'color', token('primary-foreground', mode))

    // Muted text in muted text is not muted twice.
    const muted = `color-mix(in oklab, ${token('primary-foreground', mode)} 80%, transparent)`
    for (const name of ['blockquote', 'blockquote blockquote', '.lead', 'figcaption'])
      for (const element of await card.locator(name).all())
        await expectColour(element, 'color', muted)
    for (const item of await card.locator('li').all()) {
      const marker = await item.evaluate((node) => getComputedStyle(node, '::marker').color)
      expect(marker).toBe(await computed(page, muted))
    }
  })
}

test('marks the item of an open submenu', async ({ page }) => {
  await open(page, '')
  await button(page.getByRole('main'), 'Menu').press('Enter')
  const item = page.getByRole('menuitem', { name: 'Share' })
  await item.press('ArrowRight')
  await expect(page.getByRole('menuitem', { name: 'By link' })).toBeFocused()
  await expect(item).not.toHaveAttribute('data-highlighted')
  await expectSurface(item, 'accent', 'accent-foreground', 'light')
})

test('lets the page override a token for both schemes', async ({ page }) => {
  await open(
    page,
    ':root { color-scheme: light; --card: light-dark(#fafafa, #202020) } #plain { color-scheme: dark }',
  )
  const card = (scope: Locator) => scope.locator('[data-slot=card]')
  await expectColour(card(page.getByRole('main')), 'background-color', '#fafafa')
  await expectColour(card(page.locator('#plain')), 'background-color', '#202020')
})

test('lets a class of the page set the colour of the focus', async ({ page }) => {
  await open(page, ':root { color-scheme: dark } .custom { outline-color: #123456 }')
  const input = page.getByRole('main').getByRole('textbox', { name: 'Invalid' })
  await input.evaluate((node) => node.classList.add('custom'))
  for (const [element, width] of [
    [input, '2px'],
    [button(page.getByRole('main'), 'Custom focus'), '1px'],
  ] as const) {
    await element.focus()
    await expectOutline(element, width, '#123456')
  }
})

for (const { name, css, mode, card } of [
  { name: 'alone changes nothing', css: '', mode: 'light', card: '#fafafa' },
  {
    name: 'with a rule for it draws dark colours',
    css: '.dark { color-scheme: dark }',
    mode: 'dark',
    card: '#202020',
  },
] as const) {
  test(`keeps the page's own colours where a nested dark class ${name}`, async ({ page }) => {
    await open(page, `:root { --card: light-dark(#fafafa, #202020) } ${css}`)
    const plain = page.locator('#plain')
    await plain.evaluate((section) => {
      section.classList.add('dark')
      section.firstElementChild?.classList.add('dark')
    })
    await expectColour(plain.locator('[data-slot=card]'), 'background-color', card)
    await expectSurface(button(plain, 'Primary'), 'primary', 'primary-foreground', mode)
    await expectFocusedError(plain.getByRole('textbox', { name: 'Invalid' }), mode)
  })
}

for (const { theme, mode } of combinations) {
  test(`keeps every control readable in ${theme} ${mode}`, async ({ page }) => {
    await open(page, `:root { color-scheme: ${mode} }`, theme)
    for (const control of controls(page.locator('#plain'))) {
      expect((await measure(control)).ratio).toBeGreaterThanOrEqual(4.5)
      await control.hover()
      expect((await measure(control)).ratio).toBeGreaterThanOrEqual(4.5)
    }
  })
}

test.describe('the theme attribute', () => {
  for (const name of ['', 'webtui', 'Flat', 'FLAT', 'flat ', 'unknown']) {
    test(`means webtui for "${name}"`, async ({ page }) => {
      await open(page, ':root { color-scheme: dark }', name)
      const primary = button(page.getByRole('main'), 'Primary')
      await expectSurface(primary, 'primary', 'primary-foreground', 'dark', 'webtui')
      await expect(primary).toHaveCSS('border-top-left-radius', '0px')
      const toggle = button(page.getByRole('main'), 'Outline toggle')
      await toggle.click()
      await expectSurface(toggle, 'selected', 'selected-foreground', 'dark', 'webtui')
    })
  }

  test('has no effect below the root element', async ({ page }) => {
    await open(page, '')
    const plain = page.locator('#plain')
    await plain.evaluate((section) => {
      section.dataset.fxTheme = 'flat'
    })
    await expectComponents(plain, 'light', 'webtui')
    await setTheme(page, 'flat')
    await plain.evaluate((section) => {
      section.dataset.fxTheme = 'webtui'
    })
    await expectComponents(plain, 'light', 'flat')
  })

  test("lets the page's own tokens win over both themes", async ({ page }) => {
    await open(page, ':root { --card: #abcdef; --radius: 10px }', 'flat')
    const main = page.getByRole('main')
    const card = main.locator('[data-slot=card]')
    for (const theme of ['flat', undefined]) {
      await setTheme(page, theme)
      await expectColour(card, 'background-color', '#abcdef')
      await expect(button(main, 'Primary')).toHaveCSS('border-top-left-radius', '7.5px')
    }
  })
})

test('switches the theme and the mode of a page in use', async ({ page }) => {
  await open(page, ':root { color-scheme: dark } .light { color-scheme: light }')
  const dialog = await openDialog(page)
  const popup = await openSelect(dialog)
  const setLight = (light: boolean) =>
    page.evaluate((on) => document.documentElement.classList.toggle('light', on), light)
  for (const [theme, mode] of [
    ['flat', 'dark'],
    ['flat', 'light'],
    ['unknown', 'light'],
    ['flat', 'light'],
    [undefined, 'dark'],
  ] as const) {
    await setTheme(page, theme)
    await setLight(mode === 'light')
    const expected = theme === 'flat' ? 'flat' : 'webtui'
    await expectSurface(popup, 'popover', 'popover-foreground', mode, expected)
    await expectSurface(dialog, 'popover', 'popover-foreground', mode, expected)
  }
  await page.keyboard.press('Escape')
  await expect(popup).toBeHidden()
  await expect(dialog).toBeVisible()
})

test('keeps the text, the caret and the focus of a field while the theme changes', async ({
  page,
}) => {
  await open(page, ':root { color-scheme: dark }')
  const notes = page.getByRole('main').getByRole('textbox', { name: 'Notes' })
  await notes.fill('Water the ferns')
  await notes.press('Home')
  await notes.press('ArrowRight')
  for (const theme of ['flat', undefined, 'flat'] as const) {
    await setTheme(page, theme)
    await expect(notes).toBeFocused()
    await expectColour(notes, 'background-color', token('field', 'dark', theme ?? 'webtui'))
    await expectColour(notes, 'border-top-color', token('ring', 'dark', theme ?? 'webtui'))
  }
  await page.keyboard.type('-')
  await expect(notes).toHaveValue('W-ater the ferns')
})

for (const theme of themeNames) {
  test(`opens a light dialog from a dark section with the package styles in ${theme}`, async ({
    page,
  }) => {
    await open(page, '', theme)
    const section = page.locator('#painted')
    await section.evaluate((node) => node.classList.add('dark'))
    const dialog = await openDialog(page, section)
    const popup = await openSelect(dialog)
    // With the popups open, so that their classes are in the stylesheet too.
    await switchToPackageStyles(page)
    await addCss(page, '* { transition: none !important }')

    // Both are in the body, which is light.
    await expectSurface(dialog, 'popover', 'popover-foreground', 'light', theme)
    await expectSurface(popup, 'popover', 'popover-foreground', 'light', theme)
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    await expectColour(
      dialog.getByRole('combobox', { name: 'Size' }),
      'background-color',
      token('field', 'light', theme),
    )
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await expectSurface(section, 'background', 'foreground', 'dark', theme)
    await expectComponents(section, 'dark', theme)
    await expectComponents(page.locator('#plain'), 'light', theme)

    // The class on the root turns the page and its popups dark.
    await page.evaluate(() => document.documentElement.classList.add('dark'))
    await expectComponents(page.locator('#plain'), 'dark', theme)
    await expectSurface(await openDialog(page), 'popover', 'popover-foreground', 'dark', theme)
  })
}
