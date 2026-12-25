import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'

const rose = 'Climbing rose that has covered most of the wall behind the shed since last summer'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const search = (page: Page) => page.getByRole('searchbox', { name: 'Search plants' })
const option = (page: Page, name: string) =>
  page.getByRole('menuitemcheckbox', { name, exact: true })
const names = (page: Page) => page.getByRole('rowheader')
const count = (page: Page) => page.getByRole('status')

test.beforeEach(({ page }) => page.goto('/patterns.html'))

test('names the page and the table', async ({ page }) => {
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plants')
  const views = page.getByRole('navigation', { name: 'Views' }).getByRole('link')
  await expect(views).toHaveText(['List', 'Fern', /^ClimbingRose/])
  await expect(views.first()).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('main')).not.toBeFocused()
  const table = page.getByRole('table', { name: 'plants' })
  await expect(table.getByRole('columnheader')).toHaveCount(6)
  await expect(table.getByRole('row', { name: /Basil/ })).toContainText('May 2, 2026')
  await expect(count(page)).toHaveText('5')
})

test('filters with the mouse and clears', async ({ page }) => {
  await button(page, 'Filter Status').click()
  await option(page, 'Growing').click()
  await option(page, 'Resting').click()
  await expect(option(page, 'Resting')).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(names(page)).toHaveText(['Fern', rose, 'Lavender', 'Moss'])
  await expect(count(page)).toHaveText('4 of 5')

  await button(page, 'Filter Spot').click()
  await option(page, 'Spot 2').click()
  await page.keyboard.press('Escape')
  await expect(names(page)).toHaveText(['Fern', 'Moss'])

  await button(page, 'Clear').click()
  await expect(names(page)).toHaveCount(5)
  await expect(search(page)).toBeFocused()
  await expect(button(page, 'Clear')).toHaveCount(0)
})

test('filters with the keyboard', async ({ page }) => {
  await button(page, 'Filter Spot').focus()
  await page.keyboard.press('Enter')
  await expect(option(page, 'Spot 1')).toBeFocused()
  // Past the options, for plants without a spot.
  await page.keyboard.press('End')
  await expect(option(page, 'None')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(option(page, 'None')).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(names(page)).toHaveText(['Basil'])
  await expect(button(page, 'Filter Spot (1)')).toBeFocused()
})

test('sorts with the mouse and the keyboard', async ({ page }) => {
  const height = page.getByRole('columnheader', { name: 'Height (cm)' })
  await button(page, 'Height (cm)').click()
  await expect(height).toHaveAttribute('aria-sort', 'ascending')
  await expect(names(page)).toHaveText(['Moss', 'Basil', 'Lavender', 'Fern', rose])
  await page.keyboard.press('Enter')
  await expect(height).toHaveAttribute('aria-sort', 'descending')
  await expect(names(page)).toHaveText([rose, 'Fern', 'Lavender', 'Basil', 'Moss'])
  await page.keyboard.press('Space')
  await expect(height).not.toHaveAttribute('aria-sort')
  await expect(names(page)).toHaveText(['Fern', rose, 'Basil', 'Lavender', 'Moss'])

  // By the order of the options, not of the letters.
  await button(page, 'Status').focus()
  await page.keyboard.press('Enter')
  await expect(names(page)).toHaveText(['Basil', 'Fern', 'Lavender', 'Moss', rose])
})

test('searches what is shown', async ({ page }) => {
  await search(page).focus()
  await page.keyboard.type('growing 2026')
  await expect(names(page)).toHaveText(['Fern'])
  await page.keyboard.type(' cactus')
  await expect(page.getByText('No matches')).toBeVisible()
  await expect(count(page)).toHaveText('0 of 5')
  await button(page, 'Clear search and filters').click()
  await expect(names(page)).toHaveCount(5)
  await expect(search(page)).toBeFocused()
})

test('keeps the focus on a new try until its button goes', async ({ page }) => {
  await page.goto('/patterns.html?broken')
  await button(page, 'Try again').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toContainText('closed (1)')
  await expect(button(page, 'Try again')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.locator('[data-slot=resource-list]')).toBeFocused()
})

test('keeps the focus in the list when a link or a sort button goes', async ({ page }) => {
  await page.goto('/patterns.html?dwindling')
  const list = page.locator('[data-slot=resource-list]')
  await names(page).getByRole('link', { name: 'Fern' }).focus()
  await page.keyboard.press('d')
  await expect(names(page)).toHaveText([rose])
  await expect(list).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Filter Status')).toBeFocused()

  await button(page, 'Height (cm)').focus()
  await page.keyboard.press('d')
  await expect(page.getByText('Nothing here yet')).toBeVisible()
  await expect(count(page)).toHaveText('Empty')
  await expect(list).toBeFocused()
})

for (const width of [1280, 360])
  test(`wraps only the title at a width of ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    // A date has several words, so it would wrap if it could.
    const cells = page.getByRole('row', { name: /Climbing/ }).getByRole('cell')
    const lines = await cells.last().evaluate((cell) => {
      const range = document.createRange()
      range.selectNodeContents(cell)
      return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size
    })
    expect(lines).toBe(1)
    const title = names(page).filter({ hasText: 'Climbing' }).locator('div')
    expect((await title.boundingBox())?.width).toBeGreaterThanOrEqual(192)
    if (width === 360) expect((await title.boundingBox())?.height).toBeGreaterThan(40)
  })

for (const width of [1280, 360])
  test(`fits a width of ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const pageWidth = () => page.evaluate(() => document.documentElement.scrollWidth)
    // The table scrolls and the long link wraps, so the page keeps its width.
    await expect(names(page)).toHaveCount(5)
    expect(await pageWidth()).toBe(width)

    await names(page).getByRole('link', { name: rose }).click()
    const title = page.getByRole('heading', { level: 1 })
    await expect(title).toHaveText(rose)
    expect(await pageWidth()).toBe(width)
    if (width === 360) expect((await title.boundingBox())?.height).toBeGreaterThan(40)
  })

for (const width of [1280, 360])
  test(`lays out the details at a width of ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/patterns.html?plant=1')
    const box = async (slot: string) =>
      (await page.locator(`[data-slot=detail-view-${slot}]`).boundingBox()) ?? expect.fail()
    const [properties, content] = [await box('properties'), await box('content')]
    if (width === 360) {
      expect(properties.y + properties.height).toBeLessThan(content.y)
      expect(properties.width).toBe(content.width)
    } else {
      expect(properties.y).toBe(content.y)
      expect(content.x + content.width).toBeLessThan(properties.x)
      expect(content.width).toBeGreaterThan(properties.width * 2)
    }
    await expect(page.getByRole('term')).toHaveText([
      'Status',
      'Spot',
      'Tags',
      'Height (cm)',
      'Planted',
    ])
    await expect(page.getByRole('definition')).toHaveText([
      'Growing',
      'Spot 2',
      'Likes shade',
      '45',
      'Mar 14, 2026',
    ])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })

test('fits placeholders of details in a very narrow space', async ({ page }) => {
  await page.setViewportSize({ width: 222, height: 800 })
  await page.goto('/patterns.html?loading')
  const properties = page.locator('[data-slot=detail-view-properties]')
  await expect(properties).toBeVisible()
  expect((await properties.boundingBox())?.width).toBe(190)
  const right = (box: { x: number; width: number } | null) => box && box.x + box.width
  for (const skeleton of await page.locator('[data-slot=skeleton]').all())
    expect(right(await skeleton.boundingBox())).toBeLessThanOrEqual(206)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(222)
})

const dialog = (page: Page) => page.getByRole('dialog')
const field = (page: Page, name: string) => dialog(page).getByRole('textbox', { name })

test('adds a plant with the keyboard alone', async ({ page }) => {
  await button(page, 'New plant').focus()
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toHaveAccessibleName('New plant')
  await expect(field(page, 'Name')).toBeFocused()

  // Without a name, and without the choice in the control of its own.
  await page.keyboard.press('Enter')
  await expect(field(page, 'Name')).toBeFocused()
  await expect(field(page, 'Name')).toHaveAccessibleDescription(/\w/)
  await page.keyboard.type('Mint')
  await expect(field(page, 'Name')).not.toHaveAttribute('aria-invalid')
  await page.keyboard.press('Enter')
  const little = dialog(page).getByRole('button', { name: 'Little' })
  await expect(little).toBeFocused()
  const water = dialog(page).getByRole('group', { name: 'Water' })
  await expect(water).toHaveAttribute('aria-invalid', 'true')
  await expect(water).toHaveAccessibleDescription(/^\S.* Required$/)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(water).toHaveAttribute('aria-invalid', 'false')
  await expect(water).toHaveAccessibleDescription('Required')

  await page.keyboard.press('Tab')
  await expect(dialog(page).getByRole('checkbox', { name: 'Edible' })).toBeFocused()
  await page.keyboard.press('Space')
  await page.keyboard.press('Tab')
  await expect(button(page, 'Cancel')).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')

  await expect(dialog(page)).toHaveCount(0)
  await expect(button(page, 'New plant')).toBeFocused()
  await expect(names(page)).toHaveText(['Fern', rose, 'Basil', 'Lavender', 'Moss', 'Mint'])
  await expect(page.getByRole('row', { name: /Mint/ })).toContainText('Jun 1, 2026')
})

test('edits a plant with every kind of control', async ({ page }) => {
  await page.goto('/patterns.html?plant=1')
  await button(page, 'Edit').click()
  const box = (name: string) => dialog(page).getByRole('combobox', { name })
  await expect(field(page, 'Name')).toHaveValue('Fern')
  await expect(box('Status')).toHaveText('Growing')

  await dialog(page).locator('[data-slot=form-dialog-label]', { hasText: 'Status' }).click()
  await expect(box('Status')).toBeFocused()
  await box('Status').click()
  await expect(page.getByRole('listbox')).toBeVisible()
  // Only the list closes.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(dialog(page)).toBeVisible()
  await box('Status').click()
  await page.getByRole('option', { name: 'Resting' }).click()
  await expect(box('Status')).toHaveText('Resting')

  await box('Spot').click()
  await page.getByRole('option', { name: 'None' }).click()

  await box('Tags').click()
  await page.getByRole('option', { name: 'Winter hardy' }).click()
  await page.getByRole('option', { name: 'In a pot' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await dialog(page).getByRole('button', { name: 'Remove Likes shade' }).click()

  await dialog(page).getByRole('spinbutton').fill('47.5')
  await dialog(page).getByLabel('Planted').fill('2026-04-01')
  await dialog(page).getByRole('button', { name: 'Much' }).click()
  await dialog(page).getByText('Edible').click()
  await expect(dialog(page).getByRole('checkbox')).toBeChecked()
  await button(page, 'Save').click()

  await expect(dialog(page)).toHaveCount(0)
  await expect(button(page, 'Edit')).toBeFocused()
  await expect(page.getByRole('definition')).toHaveText([
    'Resting',
    '–None',
    'Winter hardy, In a pot',
    '47.5',
    'Apr 1, 2026',
  ])
  await expect(page.getByRole('region', { name: 'Care' })).toContainText('Needs much water.')
  await page.getByRole('link', { name: 'Plants' }).click()
  await expect(page.getByRole('row', { name: /Fern/ })).toContainText('Resting')
})

test('shows what a submission returns, and takes the next one', async ({ page }) => {
  await page.goto('/patterns.html?plant=4')
  await button(page, 'Edit').click()
  await dialog(page).getByRole('button', { name: 'Little' }).click()
  await field(page, 'Name').fill('Moss')
  await button(page, 'Save').click()
  await expect(field(page, 'Name')).toHaveAccessibleDescription(
    'There is already a plant called Moss',
  )
  await expect(field(page, 'Name')).toBeFocused()

  await page.keyboard.type('Cactus')
  await expect(field(page, 'Name')).toHaveAccessibleDescription('')
  await button(page, 'Save').click()
  await expect(dialog(page).getByRole('alert')).toHaveText('Too dry for the garden')
  await expect(button(page, 'Save')).toBeFocused()

  // A press outside loses nothing. Escape does.
  await page.mouse.click(5, 5)
  await expect(field(page, 'Name')).toHaveValue('Cactus')
  await field(page, 'Name').fill('Sage')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sage')

  await button(page, 'Edit').click()
  await field(page, 'Name').fill('Thyme')
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await button(page, 'Edit').click()
  await expect(field(page, 'Name')).toHaveValue('Sage')
})

test('returns the focus to its button in the toolbar of a list', async ({ page }) => {
  await page.goto('/patterns.html?toolbar')
  const list = page.locator('[data-slot=resource-list]')
  await list.evaluate((root) =>
    root.addEventListener('focus', () => root.setAttribute('data-took-focus', '')),
  )
  for (const name of ['Mint', 'Sage']) {
    await button(page, 'New plant').focus()
    await page.keyboard.press('Enter')
    await expect(field(page, 'Name')).toBeFocused()
    await page.keyboard.type(name)
    await page.keyboard.press('Enter')
    await expect(dialog(page)).toHaveCount(0)
    await expect(button(page, 'New plant')).toBeFocused()
  }
  await expect(names(page)).toHaveText(['Sage', 'Mint'])

  await page.keyboard.press('Enter')
  await expect(field(page, 'Name')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await expect(button(page, 'New plant')).toBeFocused()
  await expect(list).not.toHaveAttribute('data-took-focus')
})

test('scrolls a long form inside a small viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 480 })
  await button(page, 'New plant').click()
  await expect(dialog(page)).toBeVisible()
  const submit = button(page, 'Add plant')
  await expect(submit).not.toBeInViewport()
  await submit.click()
  await expect(field(page, 'Name')).toBeFocused()
  await expect(field(page, 'Name')).toBeInViewport()
  const body = dialog(page).locator('[data-slot=dialog-body]')
  expect(await body.evaluate((region) => region.scrollWidth - region.clientWidth)).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('shows the focus on its links', async ({ page }) => {
  const link = page.getByRole('navigation', { name: 'Views' }).getByRole('link', { name: 'Fern' })
  await expect(link).toHaveCSS('outline-style', 'none')
  await link.focus()
  await expect(link).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fern')
})

test('scrolls a long filter menu inside the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 420 })
  await button(page, 'Filter Spot').click()
  const menu = page.getByRole('menu', { name: 'Filter Spot' })
  await expect(menu).toBeVisible()
  const box = (await menu.boundingBox()) ?? expect.fail()
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.y + box.height).toBeLessThanOrEqual(420)
  await option(page, 'Spot 60').click()
  await expect(option(page, 'Spot 60')).toBeInViewport()
  await expect(option(page, 'Spot 60')).toBeChecked()
})

test('navigates without loading the page again', async ({ page }) => {
  await page.evaluate(() => document.body.setAttribute('data-kept', ''))
  await page.getByRole('link', { name: rose }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(rose)
  await expect(page.getByRole('region', { name: 'Care' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Notes' })).toHaveText(/No notes yet/)
  await expect(page.getByRole('main')).toBeFocused()
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link').click()
  await expect(names(page)).toHaveCount(5)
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
  await search(page).fill('fern')
  await expect(names(page)).toHaveText(['Fern'])
  await button(page, 'Name').click()
  await names(page).getByRole('link').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fern')
  await button(page, 'Edit').click()
  await expect(field(page, 'Name')).toHaveValue('Fern')
})
