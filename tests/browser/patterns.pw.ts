import { expect, type Locator, type Page } from '@playwright/test'
import { test } from './fixtures'

const rose = 'Climbing rose that has covered most of the wall behind the shed since last summer'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const search = (page: Page) => page.getByRole('searchbox', { name: 'Search plants' })
const option = (page: Page, name: string) =>
  page.getByRole('menuitemcheckbox', { name, exact: true })
const names = (page: Page) => page.getByRole('rowheader')
const count = (page: Page) => page.getByRole('status')
const lastMessage = (page: Page) => count(page).locator('span').last()

test.beforeEach(({ page }) => page.goto('/patterns.html'))

test('names the page and the table', async ({ page }) => {
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plants')
  const views = page.getByRole('navigation', { name: 'Views' }).getByRole('link')
  await expect(views).toHaveText(['List', 'Board', 'Fern', /^ClimbingRose/])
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

test('says what caused a change, with the keyboard and the mouse', async ({ page }) => {
  await page.goto('/patterns.html?causes')
  const cause = page.locator('pre')
  await search(page).focus()
  await page.keyboard.type('f')
  await expect(cause).toHaveText('{"type":"search"}')
  await button(page, 'Filter Status').click()
  await option(page, 'Growing').click()
  await expect(cause).toHaveText('{"type":"filter","field":"status"}')
  await page.keyboard.press('Escape')
  await button(page, 'Height (cm)').focus()
  await page.keyboard.press('Enter')
  await expect(cause).toHaveText('{"type":"sort","field":"height"}')
  await button(page, 'Clear').click()
  await expect(cause).toHaveText('{"type":"clear"}')
  await page.keyboard.type('cactus')
  await expect(cause).toHaveText('{"type":"search"}')
  await button(page, 'Clear search and filters').focus()
  await page.keyboard.press('Enter')
  await expect(cause).toHaveText('{"type":"clear"}')
})

test.describe('filters of other kinds', () => {
  const popup = (page: Page) => page.locator('[data-slot=combobox-content]')
  const choice = (page: Page, name: string) => page.getByRole('option', { name, exact: true })
  const radio = (page: Page, name: string) => page.getByRole('menuitemradio', { name, exact: true })
  const highlighted = (page: Page) => page.locator('[role=option][data-highlighted]')

  /** All of it, not cut off by the list that scrolls. */
  async function expectInside(inner: Locator, outer: Locator) {
    await expect(async () => {
      const a = (await inner.boundingBox()) ?? expect.fail()
      const b = (await outer.boundingBox()) ?? expect.fail()
      expect(a.y).toBeGreaterThanOrEqual(b.y - 1)
      expect(a.y + a.height).toBeLessThanOrEqual(b.y + b.height + 1)
    }).toPass({ timeout: 5000 })
  }

  test.beforeEach(({ page }) => page.goto('/patterns.html?filters'))

  test('allows one value, with the keyboard', async ({ page }) => {
    await button(page, 'Filter Status').focus()
    await page.keyboard.press('Enter')
    await expect(radio(page, 'Any')).toBeFocused()
    await expect(radio(page, 'Any')).toBeChecked()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(radio(page, 'Growing')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(button(page, 'Filter Status: Growing')).toBeFocused()
    await expect(names(page)).toHaveText(['Fern', 'Lavender', 'Moss'])

    await page.keyboard.press('Enter')
    await expect(radio(page, 'Growing')).toBeChecked()
    await page.keyboard.press('Escape')
    await expect(button(page, 'Filter Status: Growing')).toBeFocused()
  })

  test('allows one value, with the mouse', async ({ page }) => {
    await button(page, 'Filter Status').click()
    await radio(page, 'Growing').click()
    await button(page, 'Filter Status: Growing').click()
    await radio(page, 'Seedling').click()
    await expect(names(page)).toHaveText(['Basil'])
    await button(page, 'Filter Status: Seedling').click()
    await radio(page, 'Any').click()
    await expect(button(page, 'Filter Status')).toBeFocused()
    await expect(names(page)).toHaveCount(5)
  })

  test('searches 100 values with the keyboard in a small window', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 500 })
    const field = page.getByRole('combobox', { name: 'Search Pot' })
    await button(page, 'Filter Pot').focus()
    await page.keyboard.press('Enter')
    await expect(field).toBeFocused()
    await expect(page.getByRole('option')).toHaveCount(100)
    const box = (await popup(page).boundingBox()) ?? expect.fail()
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(360)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.y + box.height).toBeLessThanOrEqual(500)

    const list = page.getByRole('listbox', { name: 'Pot' })
    for (let press = 0; press < 30; press++) await page.keyboard.press('ArrowDown')
    await expect(highlighted(page)).toHaveText('Pot 30')
    await expectInside(highlighted(page), list)
    await expectInside(field, popup(page))
    await expect(field).toBeInViewport({ ratio: 1 })

    await page.keyboard.type('pot 5')
    await expect(page.getByRole('option')).toHaveCount(11)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(highlighted(page)).toHaveText('Pot 50')
    await page.keyboard.press('Enter')
    await expect(choice(page, 'Pot 50')).toHaveAttribute('aria-selected', 'true')
    await expect(field).toHaveValue('')
    await page.keyboard.type('10')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(choice(page, 'Pot 10')).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Escape')
    await expect(popup(page)).toHaveCount(0)
    await expect(button(page, 'Filter Pot (2)')).toBeFocused()
    await expect(names(page)).toHaveText(['Fern', 'Moss'])
  })

  test('searches with the mouse for one value with a long label', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 500 })
    await button(page, 'Filter Name').click()
    await page.getByRole('combobox', { name: 'Search Name' }).fill('rose')
    await choice(page, rose).click()
    await expect(popup(page)).toHaveCount(0)
    const chosen = button(page, `Filter Name: ${rose}`)
    await expect(chosen).toBeFocused()
    await expect(names(page)).toHaveText([rose])
    expect((await chosen.boundingBox())?.width).toBeLessThan(260)

    await chosen.click()
    await expect(page.getByRole('option')).toHaveCount(6)
    await page.keyboard.press('Escape')
    // The first control is a filter with a search.
    await button(page, 'Clear').click()
    await expect(button(page, 'Filter Name')).toBeFocused()
    await expect(names(page)).toHaveCount(5)
  })

  for (const field of ['Spot', 'Pot'])
    test(`opens at the marked value on the first opening: ${field}`, async ({ page }) => {
      await page.goto('/patterns.html?filters=chosen')
      await page.setViewportSize({ width: 360, height: 500 })
      await page.getByRole('button', { name: `Filter ${field}` }).focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('option', { selected: true })).toHaveText(`${field} 50`)
      await expect(highlighted(page)).toHaveText(`${field} 50`)
      await expectInside(highlighted(page), page.getByRole('listbox', { name: field }))
      await page.keyboard.press('ArrowDown')
      await expect(highlighted(page)).toHaveText(`${field} 51`)
    })

  test('scrolls to a value with the wheel and checks it', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 500 })
    await button(page, 'Filter Pot').click()
    await choice(page, 'Pot 20').hover()
    await page.mouse.wheel(0, 5000)
    await expect(choice(page, 'Pot 100')).toBeInViewport()
    await expect(page.getByRole('combobox', { name: 'Search Pot' })).toBeInViewport({ ratio: 1 })
    await choice(page, 'Pot 100').click()
    await expect(choice(page, 'Pot 100')).toHaveAttribute('aria-selected', 'true')
    await expect(button(page, 'Filter Pot (1)')).toBeVisible()
    await expect(page.getByText('No matches')).toBeVisible()
  })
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

test('sorts again with the keyboard after loading failed', async ({ page }) => {
  await page.goto('/patterns.html?failing')
  const height = button(page, 'Height (cm)')
  const head = page.getByRole('columnheader', { name: 'Height (cm)' })
  await height.focus()
  await page.keyboard.press('Enter')
  await expect(count(page)).toHaveText('Loading')
  await page.keyboard.press('f')
  await expect(page.getByRole('alert')).toHaveText('The garden is closed')
  await expect(page.getByRole('cell')).toHaveText(['No items loaded'])
  await expect(head).toHaveAttribute('aria-sort', 'ascending')
  await expect(height).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(head).toHaveAttribute('aria-sort', 'descending')
  await expect(height).toBeFocused()
  await page.keyboard.press('a')
  await expect(names(page)).toHaveText([rose, 'Fern', 'Lavender', 'Basil', 'Moss'])
  await expect(height).toBeFocused()
})

test('dims outdated items in place until the next ones arrive', async ({ page }) => {
  await page.goto('/patterns.html?outdated')
  const table = page.getByRole('table')
  const lanes = page.getByRole('group', { name: 'plants' })
  const row = page.locator('[data-slot=resource-tree-row]').last()
  const paint = (element: Locator) => element.evaluate((node) => getComputedStyle(node).color)
  const [plain, muted] = [await paint(page.locator('body')), await paint(count(page).first())]
  expect(muted).not.toBe(plain)
  // The rows get a muted text, and stay readable.
  const expectSign = async (dimmed: boolean, texts: string[]) => {
    await expect(count(page)).toHaveText([...texts, texts.at(-1) ?? ''])
    for (const content of [
      table,
      table.getByRole('link').first(),
      lanes,
      card(page, 'Moss'),
      row,
    ]) {
      await expect(content).toHaveCSS('color', dimmed ? muted : plain)
      await expect(content).toHaveCSS('opacity', '1')
    }
  }
  const boxes = () =>
    page
      .locator('main [data-slot]')
      .evaluateAll((all) => all.map((element) => JSON.stringify(element.getBoundingClientRect())))
  await expectSign(false, ['5', ''])
  const before = await boxes()

  const height = button(page, 'Height (cm)')
  await height.focus()
  await page.keyboard.press('Enter')
  await expectSign(true, ['Showing earlier results 5', 'Showing earlier results'])
  await expect(page.locator('[data-slot=resource-list-toolbar]')).toHaveCSS('color', plain)
  expect(await boxes()).toEqual(before)
  await expect(height).toBeFocused()
  await page.keyboard.press('a')
  await expectSign(false, ['Showing current results 5', 'Showing current results'])
  await expect(names(page)).toHaveText(['Moss', 'Basil', 'Lavender', 'Fern', rose])
  await expect(height).toBeFocused()

  // The menu opens above the dimmed table, and another filter leaves the sign as it is.
  await height.click()
  await expectSign(true, ['Showing earlier results 5', 'Showing earlier results'])
  await button(page, 'Filter Status').click()
  await option(page, 'Growing').click()
  await expect(option(page, 'Growing')).toBeChecked()
  await expectSign(true, ['Showing earlier results 5', 'Showing earlier results'])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)

  const link = lanes.getByRole('link', { name: 'Fern' })
  await link.focus()
  await page.keyboard.press('a')
  await expectSign(false, ['Showing current results 3', 'Showing current results'])
  await expect(names(page)).toHaveText(['Fern', 'Lavender', 'Moss'])
  await expect(link).toBeFocused()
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

test('fits placeholders in a very narrow space', async ({ page }) => {
  await page.setViewportSize({ width: 222, height: 800 })
  await page.goto('/patterns.html?loading')
  const properties = page.locator('[data-slot=detail-view-properties]')
  await expect(properties).toBeVisible()
  expect((await properties.boundingBox())?.width).toBe(190)
  const right = (box: { x: number; width: number } | null) => box && box.x + box.width
  await expect(page.locator('[data-slot=timeline] [data-slot=skeleton]')).toHaveCount(3)
  for (const skeleton of await page.locator('[data-slot=skeleton]').all())
    expect(right(await skeleton.boundingBox())).toBeLessThanOrEqual(206)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(222)
})

const notes = (page: Page) => page.getByRole('list', { name: 'Notes' })
const note = (page: Page) => notes(page).getByRole('listitem')

test('shows comments and events in one list', async ({ page }) => {
  await page.goto('/patterns.html?plant=1')
  await expect(note(page)).toHaveCount(4)
  await expect(notes(page).getByRole('article')).toHaveCount(2)
  await expect(note(page).first()).toHaveText(/^Ada Lovelace planted it ./)
  await expect(note(page).first().getByRole('time')).toHaveAttribute(
    'datetime',
    new Date(2026, 2, 14, 12).toISOString(),
  )
  await expect(note(page).nth(2)).toHaveText(/^Grace Hopper moved it .* sun 1d ago$/)
  const comment = notes(page).getByRole('article', { name: 'Ada Lovelace' })
  await expect(comment).toContainText('The lower leaves turn yellow.')
  await expect(comment.getByRole('time')).toHaveText('2d ago')
  await expect(comment.getByRole('button', { name: 'Remove' })).toBeVisible()

  // The names of events and comments stand below each other.
  const names = notes(page).getByText(/^(Ada Lovelace|Grace Hopper)$/)
  const lefts = await names.evaluateAll((all) => all.map((one) => one.getBoundingClientRect().left))
  expect(lefts).toHaveLength(4)
  expect(Math.max(...lefts) - Math.min(...lefts)).toBeLessThan(1)
})

test('adds and removes a comment with the keyboard alone', async ({ page }) => {
  await page.goto('/patterns.html?plant=4')
  await expect(page.getByText('No notes yet')).toBeVisible()
  const text = page.getByRole('textbox', { name: 'New note' })
  await text.focus()
  await page.keyboard.type('It smells good.')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(note(page)).toHaveText([/It smells good\.$/])
  await expect(note(page).getByRole('time')).toHaveText(/^now$|s ago$/)
  await expect(page.getByText('No notes yet')).toHaveCount(0)
  await expect(text).toHaveValue('')
  await expect(button(page, 'Add note')).toBeFocused()

  await button(page, 'Remove').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('No notes yet')).toBeVisible()
  await expect(page.locator('[data-slot=timeline]')).toBeFocused()
})

test('wraps long words and lines of a timeline in a width of 360', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/patterns.html?plant=1')
  await expect(note(page)).toHaveCount(4)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  const overflow = (locator: Locator) =>
    locator.evaluate((element) => element.scrollWidth - element.clientWidth)
  const texts = page.locator('[data-slot=comment-body], [data-slot=timeline-event]')
  await expect(texts).toHaveCount(4)
  for (const text of await texts.all()) expect(await overflow(text)).toBe(0)

  // The date of an event wraps too.
  const event = page.locator('[data-slot=timeline-event]').first()
  await event.evaluate((element) => element.style.setProperty('width', '90px'))
  expect(await overflow(event)).toBe(0)
})

test('fits five levels of replies in a width of 360', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/patterns.html?replies')
  const comments = notes(page).getByRole('article')
  await expect(comments).toHaveCount(6)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  const texts = page.locator('[data-slot=comment-body], [data-slot=timeline-event-details]')
  await expect(texts).toHaveCount(7)
  for (const text of await texts.all())
    expect(await text.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)

  // The last level is not indented any further.
  const lefts = await comments.evaluateAll((all) =>
    all.map((one) => one.getBoundingClientRect().left),
  )
  expect(new Set(lefts.slice(0, 5)).size).toBe(5)
  expect(lefts[5]).toBe(lefts[4])

  // Nothing cuts off the ring, which is drawn around the comment.
  const isClipped = await comments.last().evaluate((comment) => {
    const { left, right, bottom } = comment.getBoundingClientRect()
    for (let box = comment.parentElement; box; box = box.parentElement) {
      if (getComputedStyle(box).overflowX === 'visible') continue
      const outer = box.getBoundingClientRect()
      if (outer.left > left - 2 || outer.right < right + 2 || outer.bottom < bottom + 2) return true
    }
    return false
  })
  expect(isClipped).toBe(false)
})

test('folds replies with the keyboard', async ({ page }) => {
  await page.goto('/patterns.html?replies')
  const comments = notes(page).getByRole('article')
  const toggle = button(page, '5 replies to Ada Lovelace')
  await expect(toggle).toHaveText(/^5 replies/)
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(comments).toHaveCount(6)
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(comments).toHaveCount(1)
  await expect(page.getByText('Level 1')).toBeHidden()
  await expect(toggle).toBeFocused()
  await page.keyboard.press('Space')
  await expect(comments).toHaveCount(6)
  // The next stop is in the replies.
  await page.keyboard.press('Tab')
  await expect(button(page, '4 replies to Grace Hopper')).toBeFocused()
})

test('opens the address of a hidden reply', async ({ page }) => {
  await page.goto('/patterns.html?thread#note-6-7-5')
  const reply = page.locator('#note-6-7-5')
  await expect(reply).toBeInViewport({ ratio: 1 })
  await expect(reply).toHaveCSS('box-shadow', /2px/)
  // The lists that it is not in stay folded.
  await expect(page.getByRole('button', { name: /^Show/ })).toHaveText([/^Show 18 more replies/])
})

test('reports a click on the time of a comment', async ({ page }) => {
  await page.goto('/patterns.html?thread')
  await expect(page.getByRole('article')).toHaveCount(6)
  await page.evaluate(() => Object.assign(window, { sameDocument: true }))
  await page.locator('#note-12-12').getByRole('link').click()
  await expect(page.locator('pre')).toHaveText('#note-12-12')
  await expect(page.locator('#note-12-12')).toBeInViewport({ ratio: 1 })
  await expect(page).toHaveURL(/\?thread#note-12-12$/)
  expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true)
})

for (const [mode, query] of [
  ['the browser', '?answers'],
  ['a router', '?answers=router'],
]) {
  test.describe(`a link to a reply, followed by ${mode}`, () => {
    const comment = (page: Page, id: string) => page.locator(`[id="${id}"]`)
    const link = (page: Page, id: string) =>
      page.getByRole('link', { name: `See ${id}`, exact: true })
    const toggle = (page: Page, count: string) => button(page, `${count} to Ada Lovelace`)
    /** Folds all replies to the rose, from the inside, and goes back up to the links. */
    async function fold(page: Page, depth: number) {
      for (const count of ['1 reply', '2 replies', '3 replies'].slice(3 - depth)) {
        await toggle(page, count).click()
        await expect(toggle(page, count)).toHaveAttribute('aria-expanded', 'false')
      }
      await expect(comment(page, 'rose-1')).toBeHidden()
      await page.evaluate(() => scrollTo(0, 0))
    }
    /** The comment is in view and has the focus. */
    async function expectReached(page: Page, id: string) {
      await expect(comment(page, id)).toBeFocused()
      await expect(comment(page, id)).toBeInViewport({ ratio: 0.9 })
    }

    for (const [index, id] of ['rose-1', 'rose-1-1', 'rose-1-1-1'].entries()) {
      for (const way of ['the mouse', 'Enter', 'a script']) {
        test(`opens the replies again at depth ${index + 1} with ${way}`, async ({ page }) => {
          const follow = async () => {
            if (way === 'the mouse') await link(page, id).click()
            else if (way === 'a script')
              await link(page, id).evaluate((element: HTMLElement) => element.click())
            else {
              await link(page, id).focus()
              await page.keyboard.press('Enter')
            }
          }
          await page.goto(`/patterns.html${query}`)
          await expect(comment(page, 'rose-1')).toBeHidden()
          await follow()
          await expectReached(page, id)
          for (let round = 0; round < 2; round++) {
            await fold(page, index + 1)
            await follow()
            await expectReached(page, id)
          }
          // The replies to the comment itself stay folded.
          await expect(page.locator('[data-slot=timeline] [aria-expanded=false]')).toHaveCount(
            2 - index,
          )
        })
      }
    }

    test('opens the replies again for an encoded link', async ({ page }) => {
      await page.goto(`/patterns.html${query}#rose-1`)
      await expectReached(page, 'rose-1')
      await fold(page, 1)
      await link(page, 'rose%2D1').click()
      await expectReached(page, 'rose-1')
      await expect(page).toHaveURL(/#rose%2D1$/)
    })

    test('stays folded by hand while the page renders again', async ({ page }) => {
      await page.goto(`/patterns.html${query}#rose-1-1`)
      await expectReached(page, 'rose-1-1')
      await fold(page, 2)
      await toggle(page, '3 replies').focus()
      await page.keyboard.press('r')
      await page.keyboard.press('r')
      await expect(page.locator('pre')).toHaveText('Renders: 2')
      await expect(toggle(page, '3 replies')).toHaveAttribute('aria-expanded', 'false')
      await expect(toggle(page, '3 replies')).toBeFocused()
      await expect(comment(page, 'rose-1')).toBeHidden()
      // It opens by hand too, and the replies in it are still folded.
      await page.keyboard.press('Enter')
      await expect(comment(page, 'rose-1')).toBeVisible()
      await expect(comment(page, 'rose-1-1')).toBeHidden()
    })
  })
}

test('focuses a linked comment without a stop for Tab', async ({ page }) => {
  await page.goto('/patterns.html?answers')
  const comment = page.locator('#moss')
  const time = (id: string) => page.locator(`#${id}`).getByRole('link')
  await expect(comment).toHaveCSS('outline-style', 'none')
  await time('fern').focus()
  // Safari goes to links with Option and Tab.
  await page.keyboard.press(test.info().project.name === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(time('moss')).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(comment).toBeFocused()
  await expect(page.getByRole('article', { name: 'Ada Lovelace' }).nth(1)).toBeFocused()
  // Beside the ring of the highlight, not in its place.
  await expect(comment).toHaveCSS('box-shadow', /0px 0px 0px 2px/)
  await expect(comment).toHaveCSS('outline-style', 'solid')
  await expect(comment).toHaveCSS('outline-width', '2px')
  await expect(comment).toHaveCSS('outline-offset', '4px')
  await page.emulateMedia({ forcedColors: 'active' })
  await expect(comment).toHaveCSS('outline-style', 'solid')
  await expect(comment).toHaveCSS('outline-width', '3px')
})

test('shows the hidden middle of a list with the mouse and the keyboard', async ({ page }) => {
  await page.goto('/patterns.html?thread')
  const item = (id: string) => page.locator('li', { has: page.locator(`> #${id}`) })
  const entries = button(page, 'Show 9 more entries')
  await entries.click()
  await expect(entries).toHaveCount(0)
  await expect(item('note-2')).toBeFocused()
  await expect(item('note-2')).toHaveCSS('outline-style', 'none')

  const replies = page.locator('#note-12-1').locator('xpath=../..').getByRole('button')
  await expect(replies).toHaveAccessibleName('Show 18 more replies to Grace Hopper')
  await replies.focus()
  const top = () => page.evaluate(() => scrollY)
  const before = await top()
  await page.keyboard.press('Enter')
  await expect(item('note-12-2')).toBeFocused()
  await expect(item('note-12-2')).toHaveCSS('outline', /solid 1px|1px solid/)
  expect(await top()).toBe(before)
  await page.emulateMedia({ forcedColors: 'active' })
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true)
  await expect(item('note-12-2')).toHaveCSS('outline', /solid 3px|3px solid/)
  // The next stop is in the first reply that was hidden.
  await page.keyboard.press('Tab')
  const link = page.locator('#note-12-2').getByRole('link')
  await expect(link).toBeFocused()
  await expect(link).toHaveCSS('outline', /solid 3px|3px solid/)
})

test('fits a folded thread in a width of 360', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/patterns.html?thread#note-6-7-5')
  await expect(page.locator('#note-6-7-5')).toBeInViewport()
  await expect(page.locator('[data-slot=thread-expander]')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  for (const text of await page.locator('[data-slot=comment], [data-slot=thread-expander]').all())
    expect(await text.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
})

test('folds and unfolds a tree with the keyboard and the mouse', async ({ page }) => {
  await page.goto('/patterns.html?tree')
  const north = button(page, 'North')
  await north.focus()
  await page.keyboard.press('Enter')
  await expect(north).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('list', { name: 'North' }).getByRole('listitem')).toHaveCount(1)
  // The next stops are the title, and then the branch in this one.
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'North' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: /^Level 1/ })).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: /^Level 2/ })).toBeVisible()

  // The page closes the branch around the focus.
  await page.keyboard.press('c')
  await expect(north).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('[data-slot=resource-tree]')).toBeFocused()

  const box = (await north.boundingBox()) ?? expect.fail()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24)
  await page.mouse.click(box.x + 1, box.y + 1)
  await expect(north).toHaveAttribute('aria-expanded', 'true')
  await north.click()
  await expect(north).toHaveAttribute('aria-expanded', 'false')
})

test('loads a branch of a tree when it opens', async ({ page }) => {
  await page.goto('/patterns.html?tree')
  await button(page, 'Shed').focus()
  await page.keyboard.press('Enter')
  await expect(count(page)).toHaveText('Loading Shed')
  await expect(page.locator('[data-slot=skeleton]')).toHaveCount(2)

  await page.keyboard.press('l')
  await expect(page.getByRole('alert')).toContainText('The door is stuck')
  await expect(count(page)).toBeEmpty()
  await expect(button(page, 'Shed')).toBeFocused()
  await button(page, 'Try again').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.locator('[data-slot=resource-tree]')).toBeFocused()

  await page.keyboard.press('l')
  await expect(page.getByRole('list', { name: 'Shed' }).getByRole('link')).toHaveText(['Fern'])
  await button(page, 'Compost').click()
  await page.keyboard.press('l')
  await expect(page.getByText('Nothing here', { exact: true })).toBeVisible()
  await expect(count(page)).toHaveText('Compost is empty')
})

/** Opens the ten levels in the first item. Returns how far each title is to the right of its parent's. */
async function openDeepTree(page: Page, address = '?tree') {
  await page.goto(`/patterns.html${address}`)
  await button(page, 'North').click()
  for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9])
    await page.getByRole('button', { name: new RegExp(`^Level ${level}\\b`) }).click()
  const titles = page.getByRole('list', { name: 'North' }).getByRole('link')
  await expect(titles).toHaveCount(10)
  const lefts = await page
    .getByRole('link', { name: /^(North|Level)/ })
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().left))
  return lefts.slice(1).map((left, index) => left - (lefts[index] ?? 0))
}

test('fits a deep tree in a width of 320', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const steps = await openDeepTree(page)
  // Smaller further in, but always to be seen.
  expect(Math.min(...steps)).toBeGreaterThan(8)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const rows = page.locator('[data-slot=resource-tree-row]')
  for (const row of await rows.all())
    expect(await row.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
  const deepest = await page.getByRole('link', { name: /^Level 10 / }).boundingBox()
  expect(deepest?.width).toBeGreaterThan(110)
})

test('indents every level of a deep tree by the same width where there is room', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 800 })
  const steps = await openDeepTree(page)
  expect(steps.map((step) => Math.round(step))).toEqual(Array(10).fill(24))
})

test('makes room for a deep tree that is as wide as its content', async ({ page }) => {
  const steps = await openDeepTree(page, '?tree=short')
  expect(Math.min(...steps)).toBeGreaterThan(8)
  for (const row of await page.locator('[data-slot=resource-tree-row]').all())
    expect(await row.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
  const deepest = page.getByRole('link', { name: 'Level 10' })
  expect(await deepest.evaluate((element) => element.getClientRects().length)).toBe(1)
})

test('indents a tree from the right in a page that reads from right to left', async ({ page }) => {
  await openDeepTree(page, '?tree=short')
  await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'))
  const rights = await page
    .getByRole('link', { name: /^(North|Level)/ })
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().right))
  const steps = rights.slice(1).map((right, index) => (rights[index] ?? 0) - right)
  expect(steps).toHaveLength(10)
  expect(Math.min(...steps)).toBeGreaterThan(8)
})

const lane = (page: Page, name: string) => page.getByRole('list', { name, exact: true })
const card = (page: Page, name: string) =>
  page.locator('[data-slot=board-card]').filter({ has: page.getByRole('link', { name }) })
const cards = (page: Page, name: string) => lane(page, name).getByRole('link')
const landing = (page: Page) => page.locator('[data-slot=board-landing]')

/** Drags with the real mouse, from the lower part of a card. The mouse stays pressed. */
async function dragCard(page: Page, name: string, to: Locator, height: number) {
  const from = (await card(page, name).boundingBox()) ?? expect.fail()
  const target = (await to.boundingBox()) ?? expect.fail()
  await page.mouse.move(from.x + from.width / 2, from.y + from.height - 8)
  await page.mouse.down()
  // The first moves start the drag, the last one is over the target.
  await page.mouse.move(from.x + from.width / 2 + 10, from.y + from.height - 12, { steps: 3 })
  const [x, y] = [target.x + target.width / 2, target.y + target.height * height]
  await page.mouse.move(x, y, { steps: 5 })
  await page.mouse.move(x + 1, y)
}

test('moves a card to another lane with the mouse', async ({ page }) => {
  await page.goto('/patterns.html?board')
  await expect(cards(page, 'Growing')).toHaveText(['Fern', 'Lavender', 'Moss'])
  await dragCard(page, 'Lavender', card(page, 'Basil'), 0.2)
  await expect(landing(page)).toHaveCount(1)
  await expect(card(page, 'Basil').locator(landing(page))).toBeVisible()
  await expect(card(page, 'Lavender')).toHaveCSS('opacity', '0.5')
  await page.mouse.up()
  await expect(cards(page, 'Seedling')).toHaveText(['Lavender', 'Basil'])
  await expect(cards(page, 'Growing')).toHaveText(['Fern', 'Moss'])
  await expect(count(page)).toHaveText('Lavender moved to Seedling, 1 of 2')
  await expect(landing(page)).toHaveCount(0)
  await expect(card(page, 'Lavender')).toHaveCSS('opacity', '1')
  await expect(button(page, 'Move Lavender')).toBeFocused()

  // Below the cards, and with a card that the last drag has drawn anew.
  await dragCard(page, 'Lavender', page.locator('[data-slot=board-lane]').last(), 0.95)
  await page.mouse.up()
  await expect(cards(page, 'Resting')).toHaveText([rose, 'Lavender'])
  await expect(button(page, 'Move Lavender')).toBeFocused()

  // The page has it too.
  await page.getByRole('link', { name: 'List' }).click()
  await expect(page.getByRole('row', { name: /Lavender/ })).toContainText('Resting')
})

test('moves a card in its lane with the mouse, and gives up with Escape', async ({ page }) => {
  await page.goto('/patterns.html?board')
  await dragCard(page, 'Moss', card(page, 'Fern'), 0.2)
  await page.mouse.up()
  await expect(cards(page, 'Growing')).toHaveText(['Moss', 'Fern', 'Lavender'])
  await expect(count(page)).toHaveText('Moss moved to Growing, 1 of 3')
  await expect(button(page, 'Move Moss')).toBeFocused()

  await dragCard(page, 'Moss', card(page, 'Basil'), 0.2)
  await expect(landing(page)).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(landing(page)).toHaveCount(0)
  await page.mouse.up()
  await expect(cards(page, 'Growing')).toHaveText(['Moss', 'Fern', 'Lavender'])
})

test('keeps the order of the cards when a plant is edited', async ({ page }) => {
  await page.goto('/patterns.html?board')
  await button(page, 'Move Fern').click()
  await page.getByRole('menuitem', { name: 'Move down' }).click()
  await expect(cards(page, 'Growing')).toHaveText(['Lavender', 'Fern', 'Moss'])
  // Until the page has the new order.
  await page.waitForTimeout(400)
  await cards(page, 'Growing').filter({ hasText: 'Moss' }).click()
  await button(page, 'Edit').click()
  await dialog(page).getByRole('button', { name: 'Little' }).click()
  await field(page, 'Name').fill('Peat moss')
  await button(page, 'Save').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Peat moss')
  await page.getByRole('link', { name: 'Plants' }).click()
  await page.getByRole('link', { name: 'Board' }).click()
  await expect(cards(page, 'Growing')).toHaveText(['Lavender', 'Fern', 'Peat moss'])
})

test('drags a card by its link', async ({ page }) => {
  await page.goto('/patterns.html?board')
  const link = cards(page, 'Growing').filter({ hasText: 'Moss' })
  await link.hover()
  await page.mouse.down()
  const target = (await card(page, 'Basil').boundingBox()) ?? expect.fail()
  await page.mouse.move(target.x + 50, target.y + target.height - 10, { steps: 8 })
  await page.mouse.move(target.x + 51, target.y + target.height - 10)
  await page.mouse.up()
  await expect(cards(page, 'Seedling')).toHaveText(['Basil', 'Moss'])
  await expect(page).toHaveURL(/\?board$/)
})

test('moves cards with the keyboard alone', async ({ page }) => {
  await page.goto('/patterns.html?board')
  const choose = async (name: string) => {
    await page.keyboard.press('Enter')
    await expect(page.locator('[role=menuitem]:focus')).toHaveCount(1)
    while ((await page.locator('[role=menuitem]:focus').textContent()) !== name)
      await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toHaveCount(0)
  }
  await cards(page, 'Growing').first().focus()
  if (test.info().project.name === 'webkit') await button(page, 'Move Fern').focus()
  else await page.keyboard.press('Tab')
  await expect(button(page, 'Move Fern')).toBeFocused()

  await choose('Move down')
  await expect(cards(page, 'Growing')).toHaveText(['Lavender', 'Fern', 'Moss'])
  await expect(lastMessage(page)).toHaveText('Fern moved to Growing, 2 of 3')
  await expect(button(page, 'Move Fern')).toBeFocused()

  await choose('Resting')
  await expect(cards(page, 'Resting')).toHaveText([rose, 'Fern'])
  await expect(lastMessage(page)).toHaveText('Fern moved to Resting, 2 of 2')
  await expect(button(page, 'Move Fern')).toBeFocused()
  // Also after the page has the new items.
  await page.waitForTimeout(400)
  await expect(button(page, 'Move Fern')).toBeFocused()
  await expect(cards(page, 'Resting')).toHaveText([rose, 'Fern'])
})

test('moves cards between sorted lanes with the mouse', async ({ page }) => {
  await page.goto('/patterns.html?board=sorted')
  const lanes = page.locator('[data-slot=board-lane]')
  await expect(cards(page, 'Growing')).toHaveText(['Fern', 'Lavender', 'Moss'])
  await dragCard(page, 'Lavender', card(page, 'Fern'), 0.2)
  await expect(landing(page)).toHaveCount(0)
  await page.mouse.up()
  await expect(cards(page, 'Growing')).toHaveText(['Fern', 'Lavender', 'Moss'])

  // Below the cards, where the lane is marked too.
  await dragCard(page, 'Fern', lanes.first(), 0.95)
  await expect(landing(page)).toHaveCount(1)
  await expect(landing(page)).toBeVisible()
  expect(await landing(page).boundingBox()).toEqual(await lanes.first().boundingBox())
  await page.mouse.up()
  await expect(landing(page)).toHaveCount(0)
  await expect(cards(page, 'Seedling')).toHaveText(['Basil', 'Fern'])
  await expect(count(page)).toHaveText('Fern moved to Seedling')
  await expect(button(page, 'Move Fern')).toBeFocused()
})

test('moves a card between sorted lanes with the keyboard', async ({ page }) => {
  await page.goto('/patterns.html?board=sorted')
  await button(page, 'Move Basil').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem')).toHaveText(['Growing', 'Resting'])
  await expect(page.getByRole('menuitem', { name: 'Growing' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(lastMessage(page)).toHaveText('Basil moved to Growing')
  // Last at first, then where the page sorts it.
  await expect(cards(page, 'Growing')).toHaveText(['Basil', 'Fern', 'Lavender', 'Moss'])
  await expect(button(page, 'Move Basil')).toBeFocused()
})

test('does not drag a fixed card', async ({ page }) => {
  await page.goto('/patterns.html?board=sorted')
  await expect(button(page, 'Move Fern')).toBeVisible()
  await expect(button(page, 'Move Moss')).toHaveCount(0)
  await dragCard(page, 'Moss', card(page, 'Basil'), 0.2)
  await expect(landing(page)).toHaveCount(0)
  await page.mouse.up()
  await expect(cards(page, 'Growing')).toHaveText(['Fern', 'Lavender', 'Moss'])
  await expect(cards(page, 'Seedling')).toHaveText(['Basil'])
})

test('puts a card back when saving fails', async ({ page }) => {
  await page.goto('/patterns.html?board')
  await button(page, 'Lock the garden').click()
  await button(page, 'Move Fern').focus()
  await page.keyboard.press('Enter')
  await page.getByRole('menuitem', { name: 'Seedling' }).click()
  await expect(lastMessage(page)).toHaveText('Fern could not be moved to Seedling.')
  await expect(cards(page, 'Growing')).toHaveText(['Fern', 'Lavender', 'Moss'])
  await expect(cards(page, 'Seedling')).toHaveText(['Basil'])
  await expect(button(page, 'Move Fern')).toBeFocused()
})

test('filters the cards of a board', async ({ page }) => {
  await page.goto('/patterns.html?board')
  await search(page).fill('moss')
  await expect(cards(page, 'Growing')).toHaveText(['Moss'])
  await expect(lane(page, 'Seedling').getByRole('listitem')).toHaveCount(0)
  await dragCard(page, 'Moss', page.locator('[data-slot=board-lane]').first(), 0.8)
  await page.mouse.up()
  await expect(cards(page, 'Seedling')).toHaveText(['Moss'])
})

const laneBox = (page: Page, name: string) =>
  page.locator('[data-slot=board-lane]').filter({ has: page.getByText(name, { exact: true }) })

test('shows more cards of a lane with the keyboard', async ({ page }) => {
  await page.goto('/patterns.html?board=partial')
  await expect(laneBox(page, 'Growing')).toContainText('Growing1 of 3')
  await expect(laneBox(page, 'Seedling')).toContainText('Seedling1Basil')
  await button(page, 'Show more growing').focus()
  await page.keyboard.press('Enter')
  await expect(cards(page, 'Growing')).toHaveText(['Fern', 'Lavender'])
  await expect(laneBox(page, 'Growing')).toContainText('Growing2 of 3')
  await expect(button(page, 'Show more growing')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(cards(page, 'Growing')).toHaveText(['Fern', 'Lavender', 'Moss'])
  await expect(laneBox(page, 'Growing')).toContainText('Growing3Fern')
  // There is no more, so the button is gone.
  await expect(page.locator('[data-slot=board-lane-footer]')).toHaveCount(0)
  await expect(page.locator('[data-slot=board]')).toBeFocused()
})

test('takes a card on what is below the cards of a lane', async ({ page }) => {
  await page.goto('/patterns.html?board=partial')
  await dragCard(page, 'Basil', button(page, 'Show more growing'), 0.5)
  await expect(landing(page)).toHaveCount(1)
  expect(await landing(page).boundingBox()).toEqual(await laneBox(page, 'Growing').boundingBox())
  await page.mouse.up()
  await expect(count(page)).toHaveText('Basil moved to Growing')
  await expect(laneBox(page, 'Seedling')).toContainText('Seedling0')
  // The page still loads one card of the lane, and that is Basil now.
  await expect(laneBox(page, 'Growing')).toContainText('Growing1 of 4')
  await expect(cards(page, 'Growing')).toHaveText(['Basil'])
  await expect(button(page, 'Move Basil')).toBeFocused()
})

test('fits a board with more to show in a width of 360', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/patterns.html?board=partial')
  await expect(button(page, 'Show more growing')).toHaveCount(1)
  const lane = laneBox(page, 'Growing')
  expect(await lane.evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

for (const width of [1280, 360])
  test(`fits a board in a width of ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/patterns.html?board')
    const lanes = page.locator('[data-slot=board-lane]')
    await expect(lanes).toHaveCount(3)
    const widths = await lanes.evaluateAll((all) => all.map((one) => one.clientWidth))
    expect(new Set(widths).size).toBe(1)
    expect(widths[0]).toBeGreaterThan(250)
    const board = page.locator('[data-slot=board-lanes]')
    const hidden = await board.evaluate((region) => region.scrollWidth - region.clientWidth)
    if (width === 360) expect(hidden).toBeGreaterThan(300)
    else expect(hidden).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

    // The card stays in view with the focus on it.
    await button(page, 'Move Basil').click()
    await page.getByRole('menuitem', { name: 'Resting' }).click()
    await expect(button(page, 'Move Basil')).toBeFocused()
    await expect(button(page, 'Move Basil')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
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

const diaryFields = ['Planted', 'Watered', 'Potted', 'Cut']
const fieldError = (page: Page) => page.locator('[data-slot=form-dialog-field-error]')

/** Types all parts of an empty date and time, or date, with the keyboard. */
async function typeMoment(page: Page, browserName: string, time = true) {
  await page.keyboard.type('03/14/2026')
  if (!time) return
  // Only Firefox goes on by itself after a year and after the minutes.
  const next = async () => browserName !== 'firefox' && (await page.keyboard.press('ArrowRight'))
  await next()
  await page.keyboard.type('09:30')
  await next()
  await page.keyboard.type('AM')
}

test('takes dates and times', async ({ page, browserName }) => {
  await page.goto('/patterns.html?times')
  await button(page, 'New entry').click()
  await expect(field(page, 'Planted')).toBeFocused()
  await typeMoment(page, browserName, false)
  await field(page, 'Watered').focus()
  await typeMoment(page, browserName)
  await field(page, 'Potted').fill('2026-04-01T18:05')
  await field(page, 'Cut').fill('2026-05-02T00:00')
  await page.keyboard.press('Enter')
  await expect(page.locator('output')).toHaveText(
    JSON.stringify({
      planted: '2026-03-14',
      watered: '2026-03-14T09:30',
      potted: '2026-04-01T18:05',
      cut: '2026-05-02T00:00',
    }),
  )
})

for (const name of diaryFields)
  test(`says that a half-typed date is not complete: ${name}`, async ({ page, browserName }) => {
    await page.goto('/patterns.html?times')
    await button(page, 'New entry').click()
    await field(page, name).focus()
    await page.keyboard.type('03')
    for (const submit of [() => page.keyboard.press('Enter'), () => button(page, 'Save').click()]) {
      await submit()
      await expect(field(page, name)).toBeFocused()
      await expect(field(page, name)).toHaveAttribute('aria-invalid', 'true')
      await expect(field(page, name)).toHaveAccessibleDescription(/\w/)
      await expect(fieldError(page)).toHaveCount(1)
      await expect(fieldError(page)).toBeVisible()
    }

    await field(page, name).blur()
    await field(page, name).focus()
    await typeMoment(page, browserName, name !== 'Planted')
    await expect(fieldError(page)).toHaveCount(0)
    await expect(field(page, name)).not.toHaveAttribute('aria-invalid', 'true')
    // Enter in the AM/PM part submits no form in WebKit.
    await button(page, 'Save').click()
    await expect(page.locator('output')).toContainText(
      `"${name.toLowerCase()}":"2026-03-14${name === 'Planted' ? '' : 'T09:30'}"`,
    )
    await expect(dialog(page)).toHaveCount(0)
  })

test('takes no date where a half-typed one was cleared', async ({ page }) => {
  await page.goto('/patterns.html?times')
  await button(page, 'New entry').click()
  for (const name of diaryFields) {
    await field(page, name).focus()
    await page.keyboard.type('03')
  }
  await page.keyboard.press('Enter')
  await expect(fieldError(page)).toHaveCount(4)
  await expect(field(page, 'Planted')).toBeFocused()
  for (const name of diaryFields) {
    await field(page, name).blur()
    await field(page, name).focus()
    await page.keyboard.press('Backspace')
  }
  await page.keyboard.press('Enter')
  await expect(page.locator('output')).toHaveText('{"planted":"","watered":""}')
  await expect(dialog(page)).toHaveCount(0)
})

test('shows why a control in a custom field stops the submission', async ({ page }) => {
  await page.goto('/patterns.html?times')
  await button(page, 'New entry').click()
  await field(page, 'Cut').fill('2019-05-02T10:00')
  await button(page, 'Save').click()
  await expect(field(page, 'Cut')).toBeFocused()
  await expect(field(page, 'Cut')).toHaveAccessibleDescription(/\w/)
  await expect(fieldError(page)).toHaveCount(1)
  await field(page, 'Cut').fill('2026-05-02T10:00')
  await expect(fieldError(page)).toHaveCount(0)
  await button(page, 'Save').click()
  await expect(page.locator('output')).toContainText('"cut":"2026-05-02T10:00"')
})

/** Expects the control with the focus, the error of its field and the action there in view. */
async function expectInView(control: Locator, { actions = false, ratio = 1 } = {}) {
  const error = control
    .locator('xpath=ancestor::*[@data-slot="form-dialog-field"]')
    .locator(fieldError(control.page()))
  await expect(control).toBeFocused()
  await expect(control).toBeInViewport({ ratio })
  const parts = [control, error]
  // It appears a moment later.
  if (actions) parts.push(error.locator('xpath=following-sibling::*').getByRole('button'))
  for (const element of parts.slice(1)) await expect(element).toBeInViewport({ ratio: 1 })
  // None is behind something else, once the page has scrolled.
  for (const element of parts)
    await expect
      .poll(() =>
        element.evaluate(
          (node, parts) => {
            const { left, top, width, height } = node.getBoundingClientRect()
            return parts.every((part) =>
              node.contains(document.elementFromPoint(left + width / 2, top + height * part)),
            )
          },
          ratio === 1 ? [0.1, 0.5, 0.9] : [0.9],
        ),
      )
      .toBe(true)
}

for (const actions of [false, true])
  test(`keeps the error of a tall field and the control with the focus in view${actions ? ', with actions' : ''}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 480 })
    await page.goto(`/patterns.html?refused${actions ? '=actions' : ''}`)
    await button(page, 'New plant').click()
    await expect(field(page, 'Name')).toBeFocused()
    const body = dialog(page).locator('[data-slot=dialog-body]')
    const bed = (number: number) => button(page, `Bed ${number}`)
    // The browser's own check
    await page.keyboard.press('Enter')
    await expectInView(field(page, 'Name'), { actions })
    await page.keyboard.type('Fern')
    await page.keyboard.press('Enter')
    await expectInView(bed(1), { actions })
    await page.keyboard.press('Space')
    await expect(bed(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(bed(1)).toBeInViewport({ ratio: 1 })
    await expect(fieldError(page)).toHaveCount(0)

    // What the submission returns
    await bed(14).click()
    await button(page, 'Save').click()
    await expect(fieldError(page)).toHaveText(/^The bed is full/)
    // Two lines, or four
    expect((await fieldError(page).boundingBox())?.height).toBeGreaterThan(actions ? 60 : 30)
    await expectInView(bed(1), { actions })
    for (let number = 2; number <= 14; number++) {
      await page.keyboard.press('Tab')
      await expectInView(bed(number), { actions })
    }
    for (let number = 13; number >= 1; number--) {
      await page.keyboard.press('Shift+Tab')
      // Firefox leaves a control where it is that the upper edge only cuts off.
      await expectInView(bed(number), { actions, ratio: 0.5 })
    }
    await page.keyboard.press('Space')
    await expect(bed(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(bed(1)).toBeInViewport({ ratio: 0.5 })
    await expect(fieldError(page)).toHaveCount(0)
    expect(await body.evaluate((region) => region.scrollWidth - region.clientWidth)).toBe(0)
  })

for (const actions of [false, true])
  test(`leaves room for the control with the focus in a small viewport${actions ? ', with actions' : ''}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 220 })
    await page.goto(`/patterns.html?refused${actions ? '=actions' : ''}`)
    await button(page, 'New plant').click()
    await expect(field(page, 'Name')).toBeFocused()
    await page.keyboard.press('Enter')
    await expectInView(field(page, 'Name'), { actions })
    await page.keyboard.type('Fern')
    await button(page, 'Bed 14').click()
    await button(page, 'Save').click()
    await expect(fieldError(page)).toHaveText(/^The bed is full/)
    await expectInView(button(page, 'Bed 1'), { actions })
    await page.keyboard.press('Tab')
    await expectInView(button(page, 'Bed 2'), { actions })
  })

/** A control of any kind, but not the hidden input behind it. */
const control = (page: Page, name: string) =>
  (['spinbutton', 'combobox', 'checkbox'] as const).reduce(
    (found, role) => found.or(dialog(page).getByRole(role, { name })),
    field(page, name),
  )

const presses = {
  mouse: (_: Page, control: Locator) => control.click(),
  keyboard: async (page: Page, control: Locator) => {
    await expect(async () => {
      await page.keyboard.press('Tab')
      await expect(control).toBeFocused({ timeout: 100 })
    }).toPass({ intervals: [0] })
    await page.keyboard.press('Enter')
  },
}

for (const [device, press] of Object.entries(presses)) {
  test(`adds a missing option in a dialog beside the error with the ${device}`, async ({
    page,
  }) => {
    await page.goto('/patterns.html?missing')
    await button(page, 'New plant').click()
    const bed = page.getByRole('combobox', { name: 'Bed' })
    await expect(bed).toBeFocused()
    await press(page, button(page, 'Save'))
    await expect(bed).toBeFocused()
    await expect(fieldError(page)).toHaveCount(1)
    await expect(bed).toHaveAccessibleDescription((await fieldError(page).textContent()) as string)

    await press(page, button(page, 'New bed'))
    const added = page.getByRole('dialog', { name: 'New bed' })
    const name = added.getByRole('textbox', { name: 'Name' })
    await expect(name).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(added).toHaveCount(0)
    await expect(button(page, 'New bed')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(name).toBeFocused()
    // It has the name of the field, whose error is not its own.
    await expect(name).not.toHaveAttribute('aria-invalid', 'true')
    await page.keyboard.type('So')
    // The page renders again in the meantime.
    await expect(page.locator('output')).toHaveText('1')
    await page.evaluate(() => dispatchEvent(new Event('water')))
    await expect(page.locator('output')).toHaveText('2')
    await page.keyboard.type('uth')
    await expect(name).toHaveValue('South')
    if (device === 'keyboard') await page.keyboard.press('Enter')
    else await button(page, 'Add').click()
    await expect(added).toHaveCount(0)
    await expect(fieldError(page)).toHaveCount(1)

    await press(page, bed)
    await page.getByRole('option', { name: 'South' }).click()
    await expect(bed).toHaveText('South')
    await expect(fieldError(page)).toHaveCount(0)
    await expect(button(page, 'New bed')).toHaveCount(0)
    await button(page, 'Save').click()
    await expect(page.locator('output')).toHaveText('{"bed":"South"}')
    await expect(dialog(page)).toHaveCount(0)
  })

  test(`chooses the missing option that it adds with the ${device}`, async ({ page }) => {
    await page.goto('/patterns.html?missing=chosen')
    await button(page, 'New plant').click()
    await press(page, button(page, 'Save'))
    await press(page, button(page, 'New bed'))
    const added = page.getByRole('dialog', { name: 'New bed' })
    await expect(added.getByRole('textbox')).toBeFocused()
    await page.keyboard.type('South')
    await press(page, button(page, 'Add'))
    await expect(added).toHaveCount(0)
    await expect(fieldError(page)).toHaveCount(0)
    await expect(control(page, 'Bed')).toHaveText('South')
    await expect(control(page, 'Bed')).toBeFocused()
    await press(page, button(page, 'Save'))
    await expect(page.locator('output')).toHaveText('{"bed":"South"}')
    await expect(dialog(page)).toHaveCount(0)
  })

  test(`sets every kind of value from an action with the ${device}`, async ({ page }) => {
    await page.goto('/patterns.html?fixes')
    await button(page, 'New plant').click()
    await expect(field(page, 'Name')).toBeFocused()
    // The browser's own check
    await page.keyboard.press('Enter')
    await expect(fieldError(page)).toHaveCount(2)
    await press(page, button(page, 'Call it Fern'))
    await expect(field(page, 'Name')).toBeFocused()
    await expect(field(page, 'Name')).toHaveValue('Fern')
    await expect(fieldError(page)).toHaveCount(1)
    await press(page, button(page, 'Take bed 3'))
    await expect(button(page, 'Bed 3')).toBeFocused()
    await expect(button(page, 'Bed 3')).toHaveAttribute('aria-pressed', 'true')
    await expect(fieldError(page)).toHaveCount(0)
    await button(page, 'Save').click()
    await expect(fieldError(page)).toHaveCount(10)
    let left = 10
    const actions = {
      Height: 'Leave out the height',
      Planted: 'Planted in March',
      Watered: 'Watered in March',
      Notes: 'Say it is new',
      Status: 'Growing now',
      Tags: 'Put it in a pot',
      Edible: 'It is edible',
    }
    for (const [name, action] of Object.entries(actions)) {
      await control(page, name).focus()
      await press(page, button(page, action))
      await expect(control(page, name)).toBeFocused()
      await expect(control(page, name)).not.toHaveAttribute('aria-invalid', 'true')
      await expect(control(page, name)).toHaveAccessibleDescription('')
      left -= 1
      await expect(fieldError(page)).toHaveCount(left)
    }

    // An action that opens a dialog keeps the focus out of the field until it sets a value.
    await field(page, 'Gardener').focus()
    await press(page, button(page, 'New gardener'))
    const added = page.getByRole('dialog', { name: 'New gardener' })
    await expect(added.getByRole('textbox')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(added).toHaveCount(0)
    await expect(button(page, 'New gardener')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(added.getByRole('textbox')).toBeFocused()
    await page.keyboard.type('Ada')
    await page.keyboard.press('Enter')
    await expect(added).toHaveCount(0)
    await expect(field(page, 'Gardener')).toHaveValue('Ada')
    await expect(field(page, 'Gardener')).toBeFocused()
    await button(page, 'Save').click()
    await expect(page.locator('output')).toHaveText(
      JSON.stringify({
        name: 'Fern',
        bed: 3,
        height: null,
        planted: '2026-03-14',
        watered: '2026-03-14T09:30',
        notes: 'New',
        status: 'growing',
        tags: ['pot'],
        edible: true,
        gardener: 'Ada',
      }),
    )
    await expect(dialog(page)).toHaveCount(0)
  })
}

for (const [name, half, next] of [
  ['Height', '1e', 200],
  ['Planted', '03', '2026-03-14'],
  ['Watered', '03', '2026-03-14T09:30'],
] as const)
  for (const value of [null, next])
    test(`sets ${value} from an action in a half-typed field: ${name}`, async ({ page }) => {
      await page.goto('/patterns.html?halves')
      await button(page, 'New size').click()
      const input = control(page, name)
      const badInput = () =>
        input.evaluate((element) => (element as HTMLInputElement).validity.badInput)
      await input.focus()
      await page.keyboard.type(half)
      expect(await badInput()).toBe(true)
      await button(page, 'Save').click()
      await expect(fieldError(page)).toHaveCount(1)
      await button(page, `${name}: ${value ?? 'none'}`).click()
      await expect(input).toBeFocused()
      await expect(input).toHaveValue(String(value ?? ''))
      expect(await badInput()).toBe(false)
      await expect(input).not.toHaveAttribute('aria-invalid', 'true')
      await expect(fieldError(page)).toHaveCount(0)
      await button(page, 'Save').click()
      const submitted = value ?? (name === 'Height' ? null : '')
      await expect(page.locator('output')).toContainText(
        `"${name.toLowerCase()}":${JSON.stringify(submitted)}`,
      )
    })

for (const place of ['action', 'custom field', 'description', 'children'])
  for (const way of ['Enter', 'a click'])
    test(`stays open when a form in a dialog is submitted: ${place}, ${way}`, async ({ page }) => {
      await page.goto('/patterns.html?forms')
      await button(page, 'New plant').click()
      const outer = page.getByRole('dialog', { name: 'New plant' })
      const inner = page.getByRole('dialog', { name: `New bed: ${place}` })
      await button(page, 'Save').click()
      await expect(fieldError(page)).toHaveCount(1)
      // Nothing but the forms themselves may keep the dialog open.
      const bed = outer.getByRole('textbox', { name: 'Bed' })
      if (place !== 'action') await bed.fill('North')
      await button(page, `New bed: ${place}`).click()
      await expect(inner.getByRole('textbox')).toBeFocused()
      await page.keyboard.type('South')
      if (way === 'Enter') await page.keyboard.press('Enter')
      else await button(page, 'Add').click()
      await expect(inner).toHaveCount(0)
      const pot = outer.getByRole('textbox', { name: 'Pot' })
      await expect(pot).toHaveValue('South')
      // Long enough for the dialog to close, if it did.
      await page.waitForTimeout(300)
      await expect(outer).toBeVisible()
      await expect(page.locator('output')).toHaveText('[]')

      if (place === 'action') await bed.fill('North')
      await button(page, 'Save').click()
      await expect(outer).toHaveCount(0)
      await expect(page.locator('output')).toHaveText(
        JSON.stringify([{ bed: 'North', pot: 'South' }]),
      )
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

const question = (page: Page) => page.getByRole('alertdialog', { name: 'Discard your changes?' })

test('asks before Escape drops a text, with the keyboard alone', async ({ page }) => {
  await page.goto('/patterns.html?discard')
  await button(page, 'New note').focus()
  await page.keyboard.press('Enter')
  await expect(field(page, 'Text')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await expect(question(page)).toHaveCount(0)
  await expect(page.locator('output')).toHaveText('1')
  await expect(button(page, 'New note')).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(field(page, 'Text')).toBeFocused()
  await page.keyboard.type('Water the fern')
  await page.keyboard.press('Escape')
  await expect(question(page)).toBeVisible()
  await expect(button(page, 'Keep editing')).toBeFocused()
  // The form is still there, out of reach.
  await expect(page.locator('[data-slot=form-dialog]')).toBeVisible()
  await expect(dialog(page)).toHaveCount(0)
  for (const name of ['Discard', 'Keep editing', 'Discard']) {
    await page.keyboard.press('Tab')
    await expect(button(page, name)).toBeFocused()
  }
  await page.keyboard.press('Escape')
  await expect(question(page)).toHaveCount(0)
  await expect(field(page, 'Text')).toBeFocused()
  await page.keyboard.type(' twice')
  await expect(field(page, 'Text')).toHaveValue('Water the fern twice')

  await page.keyboard.press('Escape')
  await expect(button(page, 'Keep editing')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(question(page)).toHaveCount(0)
  await expect(field(page, 'Text')).toBeFocused()
  await expect(page.locator('output')).toHaveText('1')

  await page.keyboard.press('Escape')
  await expect(button(page, 'Keep editing')).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-slot=form-dialog]')).toHaveCount(0)
  await expect(question(page)).toHaveCount(0)
  await expect(page.locator('output')).toHaveText('2')
  await expect(button(page, 'New note')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(field(page, 'Text')).toHaveValue('')
})

test('asks before a click drops a text, in a small viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 320 })
  await page.goto('/patterns.html?discard')
  await button(page, 'New note').click()
  await field(page, 'Text').fill('Water the fern')
  await page.mouse.click(3, 3)
  await expect(question(page)).toHaveCount(0)
  for (const name of ['Close', 'Cancel']) {
    await button(page, name).click()
    await expect(question(page)).toBeInViewport({ ratio: 1 })
    // A press outside answers nothing.
    await page.mouse.click(3, 3)
    await button(page, 'Keep editing').click()
    await expect(question(page)).toHaveCount(0)
    await expect(field(page, 'Text')).toHaveValue('Water the fern')
    expect(await dialog(page).evaluate((element) => element.contains(document.activeElement))).toBe(
      true,
    )
  }
  await expect(page.locator('output')).toHaveText('0')
  await button(page, 'Cancel').click()
  await button(page, 'Discard').click()
  await expect(page.locator('[data-slot=form-dialog]')).toHaveCount(0)
  await expect(page.locator('output')).toHaveText('1')
  await expect(button(page, 'New note')).toBeFocused()
})

for (const name of ['Planted', 'Height'])
  test(`asks before it drops a half-typed value: ${name}`, async ({ page, browserName }) => {
    await page.goto('/patterns.html?discard')
    await button(page, 'New note').click()
    const control = dialog(page).getByLabel(name)
    await control.focus()
    await page.keyboard.type(name === 'Planted' ? '03' : '-')
    await page.keyboard.press('Escape')
    await expect(question(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(question(page)).toHaveCount(0)
    await expect(control).toBeFocused()
    expect(await control.evaluate((input: HTMLInputElement) => input.validity.badInput)).toBe(true)
    if (name === 'Planted') {
      await control.blur()
      await control.focus()
      await typeMoment(page, browserName, false)
      await expect(control).toHaveValue('2026-03-14')
      await control.fill('')
    } else {
      await page.keyboard.press('Backspace')
    }
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await expect(question(page)).toHaveCount(0)
    await expect(page.locator('output')).toHaveText('1')
  })

test('loses nothing when Escape is pressed quickly', async ({ page }) => {
  await page.goto('/patterns.html?discard')
  await button(page, 'New note').click()
  await field(page, 'Text').fill('Water the fern')
  for (let round = 0; round < 3; round++) {
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await expect(question(page)).toHaveCount(0)
    await expect(field(page, 'Text')).toBeFocused()
    await expect(field(page, 'Text')).toHaveValue('Water the fern')
  }
  await expect(page.locator('output')).toHaveText('0')
})

test('asks for each of two nested forms by itself', async ({ page }) => {
  await page.goto('/patterns.html?discard')
  await button(page, 'New note').click()
  await field(page, 'Text').fill('Water the fern')
  await button(page, 'New gardener').click()
  await field(page, 'Name').fill('Ada')
  await page.keyboard.press('Escape')
  await expect(button(page, 'Keep editing')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(question(page)).toHaveCount(0)
  await expect(field(page, 'Name')).toBeFocused()
  await page.keyboard.press('Escape')
  await button(page, 'Discard').click()
  await expect(question(page)).toHaveCount(0)
  await expect(dialog(page)).toHaveAccessibleName('New note')
  await expect(button(page, 'New gardener')).toBeFocused()
  await expect(field(page, 'Text')).toHaveValue('Water the fern')
  await page.keyboard.press('Escape')
  await expect(question(page)).toBeVisible()
  await button(page, 'Discard').click()
  await expect(button(page, 'New note')).toBeFocused()
  await expect(page.locator('output')).toHaveText('1')
})

test('closes a list with Escape before it asks', async ({ page }) => {
  await page.goto('/patterns.html?discard')
  await button(page, 'New note').click()
  await field(page, 'Text').fill('Water the fern')
  for (const name of ['Status', 'Tags']) {
    const box = dialog(page).getByRole('combobox', { name })
    await box.click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await expect(question(page)).toHaveCount(0)
    await expect(box).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(question(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(question(page)).toHaveCount(0)
    await expect(box).toBeFocused()
  }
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

const areas = (page: Page) => page.getByRole('navigation', { name: 'App' }).getByRole('link')

test('starts the areas where the title starts', async ({ page }) => {
  const textLeft = (locator: Locator) =>
    locator.evaluate((element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      return range.getBoundingClientRect().left
    })
  for (const address of ['?areas', '?areas=narrow', '?areas=full']) {
    await page.goto(`/patterns.html${address}`)
    for (const width of [320, 1600]) {
      await page.setViewportSize({ width, height: 600 })
      const title = await textLeft(page.getByRole('heading', { level: 1 }))
      const first = await textLeft(areas(page).first())
      expect(Math.abs(first - title), `${address} at ${width}`).toBeLessThanOrEqual(1)
    }
  }
})

test('wraps many areas in a width of 320', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/patterns.html?areas=many')
  await expect(areas(page)).toHaveCount(9)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const boxes = await areas(page).evaluateAll((links) =>
    links.map((link) => {
      const { top, right, height } = link.getBoundingClientRect()
      return { top, right, height }
    }),
  )
  expect(new Set(boxes.map(({ top }) => top)).size).toBeGreaterThan(2)
  for (const { right, height } of boxes) {
    expect(right).toBeLessThanOrEqual(320 - 16)
    expect(height).toBeGreaterThanOrEqual(24)
  }
})

test('keeps the focus on an area while the page changes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/patterns.html?areas')
  // Whether something around a link cuts off its outline, which is along its inner edge.
  const isClipped = (link: Locator) =>
    link.evaluate((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect()
      if (left < 0 || top < 0 || right > innerWidth) return true
      for (let box = element.parentElement; box; box = box.parentElement) {
        if (getComputedStyle(box).overflowX === 'visible') continue
        const outer = box.getBoundingClientRect()
        if (outer.left > left || outer.right < right) return true
        if (outer.top > top || outer.bottom < bottom) return true
      }
      return false
    })
  const [garden, tools] = [areas(page).first(), areas(page).nth(1)]
  await garden.focus()
  // WebKit reaches links with Tab only if a setting says so.
  await page.keyboard.press('Shift')
  await expect(garden).toHaveCSS('outline-style', 'solid')
  expect(await isClipped(garden)).toBe(false)

  await tools.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tools')
  await expect(page.getByRole('region', { name: 'All of Tools' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(0)
  await expect(tools).toBeFocused()
  await expect(tools).toHaveAttribute('aria-current', 'true')
  await expect(garden).not.toHaveAttribute('aria-current')
  await expect(tools).toHaveCSS('outline-style', 'solid')
  expect(await isClipped(tools)).toBe(false)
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
