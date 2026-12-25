import { test as base, expect, type Page } from '@playwright/test'
import { recordRequests, test, watchProblems } from './fixtures'

const trigger = (page: Page) => page.getByRole('button', { name: 'Add plant' })
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Add a plant' })
const light = (page: Page) => page.getByRole('combobox', { name: 'Light' })

async function openDialog(page: Page) {
  await page.goto('/core.html')
  await trigger(page).focus()
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toBeVisible()
}

test('uses the one copy of React that the page provides', async ({ page }) => {
  await page.addInitScript(() => {
    const renderers: unknown[] = []
    Object.assign(window, {
      renderers,
      __REACT_DEVTOOLS_GLOBAL_HOOK__: {
        supportsFiber: true,
        inject: (renderer: unknown) => renderers.push(renderer),
        onCommitFiberRoot() {},
        onCommitFiberUnmount() {},
        onPostCommitFiberRoot() {},
      },
    })
  })
  const requests = recordRequests(page)
  await openDialog(page)

  expect(await page.evaluate('renderers.length')).toBe(1)
  const react = requests.filter((path) => path.startsWith('/react/'))
  expect(react).toContain('/react/react.js')
  expect(react).toEqual([...new Set(react)])
})

test('does not load the charts module without a chart', async ({ page }) => {
  const requests = recordRequests(page)
  await openDialog(page)
  const library = requests.filter((path) => /^\/ui\/.*\.js$/.test(path))
  expect(library.sort()).toEqual(['/ui/core.js', '/ui/shared.js'])
})

test('applies a utility class and the font', async ({ page }) => {
  await page.goto('/core.html')
  await expect(page.getByRole('main')).toHaveCSS('max-width', '1152px')
  const heading = page.getByRole('heading', { name: 'Plants' })
  await expect(heading).toHaveCSS('font-family', /^"?JetBrains Mono/)
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts].filter(({ status }) => status === 'loaded').length
  })
  expect(loaded).toBeGreaterThan(0)
})

test('opens a labelled dialog in a portal, keeps focus in it and returns it', async ({ page }) => {
  await openDialog(page)
  await expect(page.locator('#root').getByRole('dialog', { includeHidden: true })).toHaveCount(0)

  const name = dialog(page).getByRole('textbox', { name: 'Name' })
  await expect(name).toBeFocused()

  const visited: (string | undefined)[] = []
  for (let press = 0; press < 12; press++) {
    // Focus guards need a moment to send focus back from the end to the start.
    await page.keyboard.press('Tab', { delay: 20 })
    await expect(dialog(page).locator(':focus')).toHaveCount(1)
    visited.push(await page.evaluate(() => document.activeElement?.id))
  }
  expect(visited, 'Tab wraps around to the first field').toContain('name')
  expect(new Set(visited).size, 'Tab moves').toBeGreaterThan(1)

  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await expect(trigger(page)).toBeFocused()
})

test('selects with the keyboard', async ({ page }) => {
  await openDialog(page)
  await light(page).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('option', { name: 'medium' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('option', { name: 'bright' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('option')).toHaveCount(0)
  await expect(light(page)).toHaveText('bright')
  await expect(light(page)).toBeFocused()
})

test('hides the scrollbar of a select popup that is aligned with its trigger', async ({ page }) => {
  await openDialog(page)
  await light(page).click()
  const popup = page.locator('.base-ui-disable-scrollbar')
  await expect(popup).toBeVisible()
  await expect(popup).toHaveCSS('scrollbar-width', 'none')
})

test('submits a form with a select and a checkbox', async ({ page }) => {
  await openDialog(page)
  await page.getByRole('textbox', { name: 'Name' }).fill('Fern')
  await light(page).click()
  await page.getByRole('option', { name: 'low' }).click()
  await expect(light(page)).toHaveText('low')
  await page.getByRole('checkbox', { name: 'Indoor' }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(dialog(page)).toHaveCount(0)
  const values = await page.getByRole('status').textContent()
  expect(JSON.parse(values ?? '')).toEqual({ name: 'Fern', light: 'low', indoor: 'on' })
})

test('draws a chart with its tooltip', async ({ page }) => {
  const warnings: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'warning') warnings.push(message.text())
  })
  await page.goto('/charts.html')
  const bars = page.locator('.recharts-bar-rectangle')
  await expect(bars).toHaveCount(3)
  await bars.nth(1).hover()
  const tooltip = page.locator('[data-slot=chart-tooltip-content]')
  await expect(tooltip).toHaveText(/Feb.*Rain.*65/)

  const colour = await bars
    .nth(1)
    .locator('path')
    .evaluate((bar) => getComputedStyle(bar).fill)
  const indicator = tooltip.locator('[style*="--indicator-color"]')
  await expect(indicator).toHaveCSS('background-color', colour)
  expect(warnings).toEqual([])
})

// Proves that the other tests would notice a blocked inline style.
base('reports an inline style element as a violation', async ({ page }) => {
  const problems = await watchProblems(page)
  await page.goto('/core.html')
  await expect(trigger(page)).toBeVisible()
  expect(problems).toEqual([])
  await page.evaluate(() => {
    const style = document.createElement('style')
    style.textContent = 'main { color: red }'
    document.head.append(style)
  })
  await expect.poll(() => problems).toContain('violation: style-src-elem inline')
})
