import { expect, type Locator, type Page } from '@playwright/test'
import { contrastRatio, hexLuminance } from '../../src/tokens/__tests__/contrast'
import { themeNames } from '../../src/tokens/themes'
import { test } from './fixtures'

/** Opens the page with the page's own `css` after the stylesheet of the library. */
async function open(page: Page, { theme = 'webtui', mode = 'light', css = '' } = {}) {
  await page.goto('/controls.html')
  await page.evaluate(
    ([name, scheme, text]) => {
      document.documentElement.dataset.fxTheme = name
      document.documentElement.style.colorScheme = scheme
      const sheet = new CSSStyleSheet()
      sheet.replaceSync(text)
      document.adoptedStyleSheets = [sheet]
    },
    [theme, mode, css] as const,
  )
  await expect(page.getByRole('main')).toBeVisible()
  // Colours fade from those that the page had before, a link's after those of the bar around it.
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0)
}

async function size(element: Locator) {
  const box = await element.boundingBox()
  if (!box) throw new Error('The element is not visible')
  return { width: Math.round(box.width), height: Math.round(box.height) }
}

const heights = (page: Page, name: string) =>
  page
    .locator(`#sizes [data-size=${name}]`)
    .evaluateAll((elements) =>
      elements.map((node) => Math.round(node.getBoundingClientRect().height)),
    )

const fine = { xs: 24, sm: 28, default: 28, lg: 32 }

for (const theme of themeNames) {
  test(`has the same heights for controls of a size in ${theme}`, async ({ page }) => {
    await open(page, { theme })
    for (const [name, height] of Object.entries(fine)) {
      const found = await heights(page, name)
      expect(found.length, name).toBeGreaterThan(1)
      expect(new Set(found), name).toEqual(new Set([height]))
      const square = page.locator(`[data-square=${name === 'default' ? 'icon' : `icon-${name}`}]`)
      expect(await size(square)).toEqual({ width: height, height })
    }
  })
}

test('makes every control 40px high for a coarse pointer', async ({ browser, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox cannot emulate a coarse pointer.')
  const context = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 1000, height: 900 },
  })
  const page = await context.newPage()
  await open(page)
  test.skip(!(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)))
  for (const name of Object.keys(fine)) {
    for (const height of await heights(page, name)) expect(height, name).toBe(40)
  }
  for (const square of await page.locator('[data-square]').all())
    expect(await size(square)).toEqual({ width: 40, height: 40 })

  // The box and the switch stay small, but react to a touch around them.
  for (const control of [
    page.getByRole('checkbox', { name: 'Checkbox' }),
    page.getByRole('switch', { name: 'Switch', exact: true }),
    page.getByRole('switch', { name: 'Small switch' }),
  ]) {
    await control.scrollIntoViewIfNeeded()
    const box = await control.boundingBox()
    if (!box) throw new Error('The control is not visible')
    expect(box.height).toBeLessThan(21)
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    const hit = (dy: number) =>
      control.evaluate((node, [x, y]) => node.contains(document.elementFromPoint(x, y)), [
        middle.x,
        middle.y + dy,
      ] as const)
    expect(await hit(-19)).toBe(true)
    expect(await hit(19)).toBe(true)
    await page.touchscreen.tap(middle.x, middle.y + 18)
    await expect(control).toBeChecked()
  }
  // A phone zooms into a field with smaller text.
  await expect(page.getByRole('textbox', { name: 'Invalid' })).toHaveCSS('font-size', '16px')
  await context.close()
})

test('lets plain CSS of the page set a height, and grows with text', async ({ page }) => {
  await open(page, {
    css: '.tall { height: 20px } .narrow { width: 90px } .wraps { white-space: normal }',
  })
  expect((await size(page.getByRole('button', { name: 'Tall' }))).height).toBe(20)
  const wrapping = page.getByRole('button', { name: 'Water the ferns now' })
  expect((await size(wrapping)).height).toBeGreaterThanOrEqual(28 + 18)
  expect(await wrapping.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0)

  // Text enlarged to 200%.
  await open(page, { css: ':root { font-size: 200% }' })
  expect(new Set(await heights(page, 'default'))).toEqual(new Set([56]))
})

test('has 13px text on 18px lines, and leaves the sizes of Tailwind alone', async ({ page }) => {
  await open(page)
  await expect(page.locator('#text')).toHaveCSS('font-size', '13px')
  await expect(page.locator('#text')).toHaveCSS('line-height', '18px')
  await expect(page.locator('#own-text')).toHaveCSS('font-size', '14px')
})

/** The contrast of each text in the element with the nearest fill behind it. */
async function textContrasts(scope: Locator) {
  const samples = await scope.evaluate((root) => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('No canvas')
    const paint = (color: string) => {
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const bytes = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
      return `#${bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')}`
    }
    const paintFills = (element: Element): string => {
      if (element.parentElement) paintFills(element.parentElement)
      return paint(getComputedStyle(element).backgroundColor)
    }
    return [...root.children].map((element) => ({
      text: `${element.textContent}`,
      fill: paintFills(element),
      color: paint(getComputedStyle(element).color),
    }))
  })
  return samples.map(({ text, fill, color }) => ({
    text,
    color,
    ratio: contrastRatio(hexLuminance(color), hexLuminance(fill)),
  }))
}

for (const theme of themeNames) {
  for (const mode of ['light', 'dark']) {
    test(`keeps what is on a selected bar readable in ${theme} ${mode}`, async ({ page }) => {
      await open(page, { theme, mode })
      const found = await textContrasts(page.locator('#bar'))
      expect(found.length).toBeGreaterThan(14)
      expect(found.filter(({ ratio }) => ratio < 4.5)).toEqual([])
    })
  }
}

/** Red, green, blue and opacity of a colour as the browser paints it. */
const pixel = (page: Page, color: string) =>
  page.evaluate((value) => {
    const context = document.createElement('canvas').getContext('2d')
    if (!context) throw new Error('No canvas')
    context.fillStyle = value
    context.fillRect(0, 0, 1, 1)
    return [...context.getImageData(0, 0, 1, 1).data]
  }, color)

test('takes the bar of webtui from the host, with black or white on it', async ({ page }) => {
  await open(page, {
    mode: 'dark',
    css: ':root { --tx-cursor: #d4d4d480; --tx-content: #d4d4d4; --tx-danger: #fb5c3d }',
  })
  const bar = page.locator('#bar')
  // Written in another colour space than the host's value, so compared as pixels.
  const fill = await bar.evaluate((node) => getComputedStyle(node).backgroundColor)
  expect(await pixel(page, fill)).toEqual([212, 212, 212, 255])
  const found = await textContrasts(bar)
  const onBar = found.filter(({ text }) => ['Secondary', 'Bad', 'success', 'Fern'].includes(text))
  expect(onBar.map(({ color }) => color)).toEqual(['#000000', '#000000', '#000000', '#000000'])
  expect(found.filter(({ ratio }) => ratio < 4.5)).toEqual([])

  // A focus outline inside the bar would vanish in the colour that the bar has too.
  const link = bar.getByRole('link')
  await page.keyboard.press('Tab')
  await link.focus()
  await expect(link).toHaveCSS('outline-style', 'solid')
  const outline = await link.evaluate((node) => getComputedStyle(node).outlineColor)
  expect(await pixel(page, outline)).toEqual([0, 0, 0, 255])
})

test('marks a pressed toggle in forced colours, which remove the bar', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await open(page)
  const mark = (name: string) =>
    page
      .getByRole('button', { name, exact: true })
      .evaluate((node) => getComputedStyle(node, '::before').borderBottomWidth)
  expect(await mark('Pressed')).toBe('2px')
})
