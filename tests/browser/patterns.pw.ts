import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'

const rose = 'Climbing rose that has covered most of the wall behind the shed since last summer'

const names = (page: Page) => page.getByRole('rowheader')

test.beforeEach(({ page }) => page.goto('/patterns.html'))

test('names the page and its links', async ({ page }) => {
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plants')
  const views = page.getByRole('navigation', { name: 'Views' }).getByRole('link')
  await expect(views).toHaveText(['List', 'Fern', /^ClimbingRose/])
  await expect(views.first()).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('main')).not.toBeFocused()
})

for (const width of [1280, 360])
  test(`fits a width of ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const pageWidth = () => page.evaluate(() => document.documentElement.scrollWidth)
    // The table scrolls and the long link wraps, so the page keeps its width.
    await expect(names(page)).toHaveCount(3)
    expect(await pageWidth()).toBe(width)

    await names(page).getByRole('link', { name: rose }).click()
    const title = page.getByRole('heading', { level: 1 })
    await expect(title).toHaveText(rose)
    expect(await pageWidth()).toBe(width)
    if (width === 360) expect((await title.boundingBox())?.height).toBeGreaterThan(40)
  })

test('shows the focus on its links', async ({ page }) => {
  const link = page.getByRole('navigation', { name: 'Views' }).getByRole('link', { name: 'Fern' })
  await expect(link).toHaveCSS('outline-style', 'none')
  await link.focus()
  await expect(link).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fern')
})

test('navigates without loading the page again', async ({ page }) => {
  await page.evaluate(() => document.body.setAttribute('data-kept', ''))
  await page.getByRole('link', { name: rose }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(rose)
  await expect(page.getByRole('region', { name: 'Care' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Notes' })).toHaveText(/No notes yet/)
  await expect(page.getByRole('main')).toBeFocused()
  await expect(page.getByRole('main')).toHaveCSS('outline-style', 'none')
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link').click()
  await expect(names(page)).toHaveCount(3)
  await expect(page.getByRole('main')).toBeFocused()
  await expect(page.locator('body')).toHaveAttribute('data-kept')
})

test('leaves a modified click to the browser', async ({ page, context }) => {
  const opened = context.waitForEvent('page')
  await names(page)
    .getByRole('link', { name: 'Fern' })
    .click({ modifiers: ['ControlOrMeta'] })
  const tab = await opened
  await expect(tab).toHaveURL(/\?plant=1$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plants')
})

for (const colorScheme of ['light', 'dark'] as const)
  test(`follows the ${colorScheme} colour scheme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    const lightness = (property: 'color' | 'backgroundColor') =>
      page.locator('body').evaluate((body, name) => {
        const context = document.createElement('canvas').getContext('2d')
        if (!context) throw new Error('No canvas')
        context.fillStyle = getComputedStyle(body)[name]
        context.fillRect(0, 0, 1, 1)
        return context.getImageData(0, 0, 1, 1).data[0]
      }, property)
    const [text, background] = [await lightness('color'), await lightness('backgroundColor')]
    if (colorScheme === 'dark') expect(text).toBeGreaterThan(200)
    else expect(text).toBeLessThan(50)
    if (colorScheme === 'dark') expect(background).toBeLessThan(50)
    else expect(background).toBeGreaterThan(200)
  })

test('works when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, name, {
        get() {
          throw new DOMException('Blocked', 'SecurityError')
        },
      })
  })
  await page.reload()
  expect(
    await page.evaluate(() => {
      try {
        return Boolean(localStorage)
      } catch {
        return false
      }
    }),
  ).toBe(false)
  await names(page).getByRole('link', { name: 'Fern' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fern')
})
