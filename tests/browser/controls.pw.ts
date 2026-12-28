import { type Browser, expect, type Locator, type Page } from '@playwright/test'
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

/** Adds rules after all others. The policy of the page refuses a `<style>`. */
const addCss = (page: Page, css: string) =>
  page.evaluate((text) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(text)
    document.adoptedStyleSheets.push(sheet)
  }, css)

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

/** Does `check` with a fine pointer, and with a coarse one where the browser has it. */
async function withBothPointers(
  { browser, browserName }: { browser: Browser; browserName: string },
  check: (page: Page, coarse: boolean) => Promise<void>,
) {
  // Firefox cannot emulate a coarse pointer.
  for (const coarse of browserName === 'firefox' ? [false] : [false, true]) {
    const context = await browser.newContext({
      ...(coarse && { isMobile: true, hasTouch: true }),
      viewport: { width: 1000, height: 900 },
    })
    const page = await context.newPage()
    await open(page)
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(coarse)
    await check(page, coarse)
    await context.close()
  }
}

test('makes every control 40px high for a coarse pointer', async ({ browser, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox cannot emulate a coarse pointer.')
  await withBothPointers({ browser, browserName }, async (page, coarse) => {
    if (!coarse) return
    for (const name of Object.keys(fine)) {
      for (const height of await heights(page, name)) expect(height, name).toBe(40)
    }
    for (const square of await page.locator('[data-square]').all())
      expect(await size(square)).toEqual({ width: 40, height: 40 })
    // A phone zooms into a field with smaller text.
    await expect(page.getByRole('textbox', { name: 'Invalid' })).toHaveCSS('font-size', '16px')
  })
})

test('leaves every point of a small control to that control', async ({ browser, browserName }) => {
  await withBothPointers({ browser, browserName }, async (page) => {
    const controls = page.locator('[data-stacked]')
    await controls.first().scrollIntoViewIfNeeded()
    expect(await controls.count()).toBe(6)
    // From the upper to the lower edge, also of the thumb of a slider, which is higher than its track.
    const misses = await controls.evaluateAll((elements) =>
      elements.flatMap((element) =>
        [element, ...element.querySelectorAll('[data-slot=slider-thumb]')].flatMap((part) => {
          const { left, top, width, height } = part.getBoundingClientRect()
          return [0.05, 0.5, 0.95]
            .map((share) => document.elementFromPoint(left + width / 2, top + height * share))
            .filter((hit) => !element.contains(hit))
            .map((hit) => `${element.getAttribute('data-stacked')}: ${hit?.outerHTML}`)
        }),
      ),
    )
    expect(misses).toEqual([])
    for (const role of ['checkbox', 'switch'] as const) {
      const pair = page.locator('#stack').getByRole(role)
      await pair.first().click()
      await expect(pair.first()).toBeChecked()
      await expect(pair.last()).not.toBeChecked()
    }
  })
})

test('gives a field of any type the height of a button', async ({ browser, browserName }) => {
  await withBothPointers({ browser, browserName }, async (page, coarse) => {
    const fields = page.locator('#types input:not(#large)')
    const found = async () =>
      Object.fromEntries(
        await fields.evaluateAll((nodes) =>
          nodes.map((node) => [
            node.getAttribute('type'),
            Math.round(node.getBoundingClientRect().height * 10) / 10,
          ]),
        ),
      )
    const all = (height: number) =>
      Object.fromEntries(
        ['text', 'search', 'number', 'date', 'time', 'datetime-local', 'file'].map((type) => [
          type,
          height,
        ]),
      )
    expect(await found()).toEqual(all(coarse ? 40 : 28))

    // Larger text alone, as when a browser zooms only the text: 18px or 24px of line become 48px.
    await addCss(page, '#types input { font-size: 32px; line-height: 48px }')
    expect(await found()).toEqual(all(coarse ? 64 : 58))
  })
})

test('grows a field with a class for larger text', async ({ page }) => {
  await open(page)
  expect((await size(page.locator('#large'))).height).toBe(28 - 18 + 32)
})

test('lets plain CSS of the page set a height', async ({ browser, browserName }) => {
  await withBothPointers({ browser, browserName }, async (page) => {
    await addCss(page, '.tall, #large { height: 24px }')
    expect((await size(page.getByRole('button', { name: 'Tall' }))).height).toBe(24)
    expect((await size(page.locator('#large'))).height).toBe(24)
  })
})

test('grows with a label on more lines and with the text of the root', async ({ page }) => {
  await open(page, { css: '.narrow { width: 90px } .wraps { white-space: normal }' })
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

for (const theme of themeNames) {
  for (const mode of ['light', 'dark']) {
    test(`draws the edge of secondary actions in ${theme} ${mode}`, async ({ page }) => {
      await open(page, { theme, mode })
      const hex = async (element: Locator, property: 'borderTopColor' | 'backgroundColor') => {
        const color = await element.evaluate((node, name) => getComputedStyle(node)[name], property)
        const bytes = (await pixel(page, color)).slice(0, 3)
        return `#${bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')}`
      }
      const ground = await hex(page.locator('body'), 'backgroundColor')
      for (const name of ['Secondary action', 'Outline action']) {
        const edge = await hex(page.getByRole('button', { name }), 'borderTopColor')
        const ratio = contrastRatio(hexLuminance(edge), hexLuminance(ground))
        expect(ratio, name).toBeGreaterThanOrEqual(3)
      }
    })

    test(`keeps an alert on a bar readable in ${theme} ${mode}`, async ({ page }) => {
      await open(page, { theme, mode })
      const found = await textContrasts(page.locator('#alert-on-bar'))
      expect(found.map(({ text }) => text)).toEqual(['Title', 'Description'])
      expect(found.filter(({ ratio }) => ratio < 4.5)).toEqual([])
    })
  }
}

test('follows a muted colour that a section sets', async ({ page }) => {
  await open(page, { css: 'main { --muted-foreground: #123456 }' })
  const description = page.locator('#plain-alert [data-slot=alert-description]')
  await expect(description).toHaveCSS('color', 'rgb(18, 52, 86)')
})

test('gives the text of a status alert its colour, or that of the caller', async ({ page }) => {
  await open(page)
  const color = (selector: string) =>
    page.locator(selector).evaluate((node) => getComputedStyle(node).color)
  const description = '[data-slot=alert-description]'
  expect(await color(`#alert ${description}`)).toBe(await color('#alert'))
  expect(await color(`#own-colour ${description}`)).toBe(await color('#info'))
  expect(await color('#info')).not.toBe(await color('#own-colour'))
})

test('makes a badge square for an icon alone', async ({ page }) => {
  await open(page)
  const sizes = (kind: string) =>
    page.locator(`[data-badge=${kind}]`).evaluateAll((nodes) =>
      nodes.map((node) => {
        const { width, height } = node.getBoundingClientRect()
        return [Math.round(width), Math.round(height)] as const
      }),
    )
  expect(await sizes('icon')).toEqual(Array(3).fill([20, 20]))
  const texts = await sizes('text')
  expect(texts).toHaveLength(3)
  expect(new Set(texts.map(String)).size).toBe(1)
  for (const [width, height] of texts) {
    expect(height).toBe(20)
    expect(width).toBeGreaterThan(60)
  }
})

for (const kind of ['input', 'date', 'textarea', 'checkbox', 'button']) {
  test(`tells an invalid ${kind} apart in forced colours`, async ({ page, browserName }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    await open(page)
    const control = (state: string) => page.locator(`[data-kind="${kind} ${state}"]`)
    const look = (element: Locator) =>
      element.evaluate((node) => {
        const { borderTopStyle, outlineStyle, outlineOffset } = getComputedStyle(node)
        return { edge: borderTopStyle, outline: outlineStyle, offset: outlineOffset }
      })
    const picture = async (element: Locator) => {
      const box = await element.boundingBox()
      if (!box) throw new Error('The control is not visible')
      const { x, y, width, height } = box
      const clip = { x: x - 6, y: y - 6, width: width + 12, height: height + 12 }
      return page.screenshot({ clip, animations: 'disabled', caret: 'hide' })
    }
    const [valid, invalid] = [control('valid'), control('invalid')]
    await invalid.scrollIntoViewIfNeeded()
    await expect.poll(() => look(valid)).toMatchObject({ edge: 'solid', outline: 'none' })
    await expect.poll(() => look(invalid)).toMatchObject({ edge: 'dashed', outline: 'none' })
    const looks = browserName === 'chromium' ? [await picture(valid), await picture(invalid)] : []

    await page.keyboard.press('Tab')
    await valid.focus()
    await expect.poll(() => look(valid)).toMatchObject({ edge: 'solid', outline: 'solid' })
    if (browserName === 'chromium') looks.push(await picture(valid))
    await invalid.focus()
    // The outline leaves a gap, so that the dashes stay visible inside it.
    await expect
      .poll(() => look(invalid))
      .toEqual({ edge: 'dashed', outline: 'solid', offset: '2px' })
    if (browserName !== 'chromium') return
    // Only Chromium draws with forced colours here.
    looks.push(await picture(invalid))
    expect(new Set(looks.map((buffer) => buffer.toString('base64'))).size).toBe(4)
  })
}
