import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'

const combobox = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true })
const options = (page: Page) => page.getByRole('option')
const chips = (page: Page) => page.locator('[data-slot=combobox-chip]')

test.beforeEach(({ page }) => page.goto('/combobox.html'))

test('filters while typing and picks with the keyboard', async ({ page }) => {
  const fruit = combobox(page, 'Fruit')
  await fruit.focus()
  await page.keyboard.type('b')
  await expect(options(page)).toHaveText(['Banana', 'Blueberry'])
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(options(page)).toHaveCount(0)
  await expect(fruit).toHaveValue('Blueberry')
  await expect(fruit).toBeFocused()
})

test('opens a popup as wide as the box, from the arrow and from the box', async ({ page }) => {
  const box = page.locator('[data-slot=combobox-anchor]').first()
  const popup = page.locator('[data-slot=combobox-content]')
  await expect(box).toHaveCSS('width', '320px')

  await box.getByRole('button', { name: 'Show options' }).click()
  await expect(popup).toHaveCSS('width', '320px')
  await expect(combobox(page, 'Fruit')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(popup).toHaveCount(0)

  // Just inside the border, where neither the input nor the arrow is.
  await box.click({ position: { x: 100, y: 2 } })
  await expect(popup).toHaveCSS('width', '320px')
  await expect(combobox(page, 'Fruit')).toBeFocused()
})

test('adds and removes chips with the keyboard', async ({ page }) => {
  await combobox(page, 'Basket').focus()
  await page.keyboard.type('gr')
  await expect(options(page)).toHaveText(['Grape'])
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(chips(page)).toHaveText(['Apple', 'Cherry', 'Grape'])
  await expect(options(page)).toHaveCount(0)
  await expect(combobox(page, 'Basket')).toHaveValue('')

  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(chips(page).nth(1)).toBeFocused()
  await page.keyboard.press('Delete')
  await expect(chips(page)).toHaveText(['Apple', 'Grape'])

  await page.keyboard.press('ArrowRight')
  await expect(combobox(page, 'Basket')).toBeFocused()
  await page.keyboard.press('Backspace')
  await expect(chips(page)).toHaveText(['Apple'])
  await page.getByRole('button', { name: 'Remove Apple' }).click()
  await expect(chips(page)).toHaveCount(0)
})

test('opens a dropdown and searches in it', async ({ page }) => {
  const snack = combobox(page, 'Snack')
  await expect(snack).toHaveText('Pick a snack')
  await snack.focus()
  await page.keyboard.press('Enter')
  await expect(combobox(page, 'Search snacks')).toBeFocused()
  await page.keyboard.type('ch')
  await expect(options(page)).toHaveText(['Cherry'])
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(options(page)).toHaveCount(0)
  await expect(snack).toHaveText('Cherry')
  await expect(snack).toBeFocused()
})

const box = (page: Page, name: string) =>
  page.locator('[data-slot=combobox-anchor]').filter({ has: combobox(page, name) })

for (const name of ['Disabled', 'Disabled dropdown'])
  test(`ignores presses and the pointer on the box: ${name}`, async ({ page }) => {
    const control = box(page, name)
    const { x, y, width, height } = (await control.boundingBox()) ?? expect.fail()
    const look = () =>
      control.evaluate((element) => {
        const { backgroundColor, borderColor } = getComputedStyle(element)
        return { backgroundColor, borderColor }
      })
    const before = await look()
    for (const [left, top] of [
      [x + width / 2, y + 0.5],
      [x + 2, y + height / 2],
      [x + width / 2, y + height / 2],
      [x + width - 12, y + height / 2],
    ] as const) {
      await page.mouse.click(left, top)
      // Longer than the colour transition.
      await page.waitForTimeout(250)
      expect(await look()).toEqual(before)
      await expect(options(page)).toHaveCount(0)
    }
  })

for (const name of ['Invalid', 'Invalid dropdown'])
  test(`keeps the destructive border under the pointer and while open: ${name}`, async ({
    page,
  }) => {
    const control = box(page, name)
    const destructive = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('div'))
      probe.className = 'text-destructive'
      const { color } = getComputedStyle(probe)
      probe.remove()
      return color
    })
    await expect(control).toHaveCSS('border-top-color', destructive)
    await control.hover()
    await page.waitForTimeout(250)
    await expect(control).toHaveCSS('border-top-color', destructive)
    await combobox(page, name).click()
    await expect(options(page)).not.toHaveCount(0)
    await page.waitForTimeout(250)
    await expect(control).toHaveCSS('border-top-color', destructive)
  })

test('looks enabled and valid when only another element in the box is not', async ({ page }) => {
  const control = box(page, 'Other parts')
  const borderColor = await box(page, 'Fruit').evaluate(
    (element) => getComputedStyle(element).borderTopColor,
  )
  await expect(control).toHaveCSS('border-top-color', borderColor)
  await expect(control).toHaveCSS('opacity', '1')
  await expect(control).toHaveCSS('pointer-events', 'auto')
})
