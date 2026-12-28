import { expect, type Locator, type Page } from '@playwright/test'
import { type ThemeName, themeColors, themeNames } from '../../src/tokens/themes'
import { paintContrast, textContrasts } from './contrast'
import { test } from './fixtures'

type Mode = 'light' | 'dark'
const combinations = themeNames.flatMap((theme) =>
  (['light', 'dark'] as const).map((mode) => ({ theme, mode })),
)

async function setLook(page: Page, theme: ThemeName, mode: Mode) {
  await page.evaluate(
    ([name, scheme]) => {
      document.documentElement.dataset.fxTheme = name
      document.documentElement.style.colorScheme = scheme
    },
    [theme, mode] as const,
  )
  await settle(page)
}

/** Waits for transitions, which a new theme starts too. */
const settle = (page: Page) =>
  page.evaluate(async () => {
    getComputedStyle(document.body).color
    await Promise.all(document.getAnimations().map(({ finished }) => finished.catch(() => {})))
  })

async function open(page: Page, theme: ThemeName = 'webtui', mode: Mode = 'light') {
  await page.goto('/content.html')
  await expect(page.locator('#bar')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await setLook(page, theme, mode)
}

function token(page: Page, name: string, theme: ThemeName, mode: Mode): Promise<string> {
  const value = themeColors(theme)[name]?.[mode]
  if (!value) throw new Error(`Unknown token ${name}`)
  return page.evaluate(
    (color) => {
      const probe = document.createElement('span')
      probe.style.color = color
      document.body.append(probe)
      const result = getComputedStyle(probe).color
      probe.remove()
      return result
    },
    `oklch(${value.l} ${value.c} ${value.h} / ${value.alpha ?? 1})`,
  )
}

async function expectReadable(scope: Locator, atLeast: number) {
  const contrasts = await textContrasts(scope)
  expect(contrasts.length).toBeGreaterThanOrEqual(atLeast)
  expect(contrasts.filter(({ ratio }) => ratio < 4.5)).toEqual([])
}

for (const { theme, mode } of combinations) {
  test(`draws a selected row as a bar in ${theme} ${mode}`, async ({ page }) => {
    await open(page, theme, mode)
    for (const id of ['state', 'aria']) {
      const row = page.locator(`#${id}`)
      const fill = await token(page, 'selected', theme, mode)
      await expect(row).toHaveCSS('background-color', fill)
      await expectReadable(row, 3)
      for (const icon of await row.locator('svg').all())
        expect(await paintContrast(icon, 'color')).toBeGreaterThanOrEqual(3)
      expect(await paintContrast(row.getByRole('checkbox'), 'background-color')).toBeGreaterThan(3)

      // The mark is on the first cell, and webtui needs none.
      const mark = await row
        .getByRole('cell')
        .first()
        .evaluate((cell) => {
          const { borderLeftWidth, borderLeftColor, height } = getComputedStyle(cell, '::before')
          return {
            borderLeftWidth,
            borderLeftColor,
            isFull: cell.clientHeight - parseFloat(height),
          }
        })
      expect(mark.borderLeftWidth).toBe('2px')
      expect(mark.isFull).toBeLessThanOrEqual(1)
      expect(mark.borderLeftColor).toBe(await token(page, 'selection-mark', theme, mode))

      // Pointing at the row does not take the bar away.
      await row.getByRole('cell', { name: 'North bed' }).hover()
      await expect(row).toHaveCSS('background-color', fill)
    }

    const plain = page.locator('#plain')
    await plain.getByRole('cell', { name: 'North bed' }).hover()
    await expect(plain).toHaveCSS('background-color', await token(page, 'accent', theme, mode))
    await expectReadable(plain, 3)
  })

  test(`keeps prose readable on every surface in ${theme} ${mode}`, async ({ page }) => {
    await open(page, theme, mode)
    for (const id of ['page', 'card', 'inset', 'popover', 'bar']) {
      const prose = page.locator(`#${id} [data-slot=prose]`)
      await expectReadable(prose, 15)
      // One of the two shows where a code block is.
      const pre = prose.locator('pre')
      const [edge, fill] = [
        await paintContrast(pre, 'border-left-color'),
        await paintContrast(pre, 'background-color'),
      ]
      if (theme === 'webtui') expect([edge > 1.8, fill]).toEqual([true, 1])
      else expect([edge, fill > 1.1]).toEqual([1, true])
      await expect(pre).toHaveCSS('border-top-left-radius', theme === 'webtui' ? '0px' : '4px')
    }
  })

  test(`keeps comments, commands and charts readable in ${theme} ${mode}`, async ({ page }) => {
    await open(page, theme, mode)
    await expectReadable(page.locator('#comment'), 3)
    expect(await paintContrast(page.locator('#comment'), 'border-left-color')).toBeGreaterThan(3)
    const command = page.locator('#command')
    await expectReadable(command, 3)
    // As it was given.
    await expect(command.getByText('Quick Start')).toHaveCSS('text-transform', 'none')
    await expect(command.getByText('Quick Start')).toHaveCSS('letter-spacing', 'normal')

    const chart = page.locator('#chart')
    await expectReadable(chart.locator('[data-slot=chart-tooltip-content]'), 12)
    await expectReadable(chart.locator('[data-slot=chart-legend-content]'), 6)
    await expect(chart.locator('[data-slot=chart-tooltip-content]')).toHaveCSS('box-shadow', 'none')
    for (const text of await chart.locator('svg text').all())
      expect(await paintContrast(text, 'fill')).toBeGreaterThanOrEqual(4.5)
    const marks = await chart.locator('.recharts-bar-rectangle path').all()
    expect(marks).toHaveLength(6)
    // Not the last one, whose colour is that of the page.
    for (const mark of marks.slice(0, 5))
      expect(await paintContrast(mark, 'fill')).toBeGreaterThanOrEqual(3)
  })
}

test('keeps the colour that a page gives a series when the mode changes', async ({ page }) => {
  await open(page, 'flat', 'light')
  const marks = page.locator('#chart .recharts-bar-rectangle path')
  const fills = () => marks.evaluateAll((all) => all.map((mark) => getComputedStyle(mark).fill))
  const expected = async (mode: Mode) => [
    ...(await Promise.all([1, 2, 3, 4, 5].map((n) => token(page, `chart-${n}`, 'flat', mode)))),
    'rgb(200, 0, 100)',
  ]
  expect(await fills()).toEqual(await expected('light'))
  await setLook(page, 'flat', 'dark')
  expect(await fills()).toEqual(await expected('dark'))
})

test('lets a class of the page colour a selected row', async ({ page }) => {
  await open(page)
  await page.evaluate(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('.own-row { background-color: #abcdef; color: #123456 }')
    document.adoptedStyleSheets = [sheet]
  })
  await expect(page.locator('#own')).toHaveCSS('background-color', 'rgb(171, 205, 239)')
  await expect(page.locator('#own')).toHaveCSS('color', 'rgb(18, 52, 86)')
})

test('gives rows and code the density of the library', async ({ page }) => {
  await open(page)
  const next = page.locator('#next')
  await expect(next).toHaveCSS('height', '28px')
  await expect(next.getByRole('cell')).toHaveCSS('font-size', '13px')
  await expect(next.getByRole('cell')).toHaveCSS('line-height', '18px')
  // Rows are apart by lines, columns are not.
  await expect(next.getByRole('cell')).toHaveCSS('border-right-width', '0px')
})

for (const theme of themeNames)
  test(`opens a disclosure in a table from the keyboard in ${theme}`, async ({ page }) => {
    await open(page, theme)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // Text at 200%.
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    const table = page.getByRole('table', { name: 'Compact' })
    const trigger = table.getByRole('button', { name: 'Fern' })
    const indicator = trigger.locator('[data-slot=collapsible-indicator]')
    const top = async (element: Locator) => (await element.boundingBox())?.y ?? expect.fail()
    const [before, below] = [await top(trigger), await top(page.locator('#next'))]
    await expect(indicator).toHaveCSS('rotate', 'none')

    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(indicator).toHaveCSS('rotate', '180deg')
    const content = table.locator('[data-slot=collapsible-content]')
    await expect(content).toBeVisible()
    await expect(trigger).toBeFocused()

    // In place: the trigger stays, the content is in its cell, and the next row makes room.
    expect(await top(trigger)).toBe(before)
    const height = (await content.boundingBox())?.height ?? expect.fail()
    expect(height).toBeGreaterThan(36)
    expect(await top(page.locator('#next'))).toBeCloseTo(below + height, 0)
    for (const element of [trigger, content])
      expect(
        await element.evaluate((node) => [
          node.scrollHeight - node.clientHeight,
          node.scrollWidth - node.clientWidth,
        ]),
      ).toEqual([0, 0])

    await page.keyboard.press('Space')
    await expect(content).toHaveCount(0)
    await expect(indicator).toHaveCSS('rotate', 'none')
  })

test.describe('with a coarse pointer', () => {
  // Firefox cannot be a phone.
  test.skip(({ browserName }) => browserName === 'firefox')
  test.use({ hasTouch: true, isMobile: true })

  test('gives a disclosure in a table and a sort button 40 pixels', async ({ page }) => {
    await open(page)
    const trigger = page.getByRole('button', { name: 'Fern', exact: true })
    await expect(trigger).toHaveCSS('height', '40px')
    await page.goto('/resource-list.html')
    const sort = page.locator('#ids thead button').first()
    await expect(sort).toBeVisible()
    expect((await sort.boundingBox())?.height).toBeGreaterThanOrEqual(40)
  })
})

test('marks where clamped content is cut, without a gradient', async ({ page }) => {
  await open(page, 'flat', 'dark')
  const cut = page.locator('#clamped [data-slot=clamped-content-fade]')
  await expect(cut).toBeVisible()
  await expect(cut).toHaveCSS('background-image', 'none')
  await expect(cut).toHaveCSS('border-top-style', 'dashed')
  await expect(cut).toHaveCSS('background-color', await token(page, 'card', 'flat', 'dark'))
  await page.locator('#clamped').getByRole('button', { name: 'Show more' }).click()
  await expect(cut).toHaveCount(0)
})
