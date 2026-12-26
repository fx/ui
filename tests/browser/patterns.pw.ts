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

/** Expects the focus on `control`, which is in view together with its error and `more`. */
async function expectInView(page: Page, control: Locator, ratio = 1, more: Locator[] = []) {
  const error = control
    .locator('xpath=ancestor::*[@data-slot="form-dialog-field"]')
    .locator(fieldError(page))
  await expect(control).toBeFocused()
  await expect(control).toBeInViewport({ ratio })
  for (const element of [error, ...more]) await expect(element).toBeInViewport({ ratio: 1 })
  // None is behind something else.
  for (const element of [control, error, ...more])
    expect(
      await element.evaluate(
        (node, parts) => {
          const { left, top, width, height } = node.getBoundingClientRect()
          return parts.every((part) =>
            node.contains(document.elementFromPoint(left + width / 2, top + height * part)),
          )
        },
        ratio === 1 ? [0.1, 0.5, 0.9] : [0.9],
      ),
    ).toBe(true)
}

test('keeps the error of a tall field and the control with the focus in view', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 480 })
  await page.goto('/patterns.html?refused')
  await button(page, 'New plant').click()
  await expect(field(page, 'Name')).toBeFocused()
  const body = dialog(page).locator('[data-slot=dialog-body]')
  const bed = (number: number) => button(page, `Bed ${number}`)
  // The browser's own check
  await page.keyboard.press('Enter')
  await expectInView(page, field(page, 'Name'))
  await page.keyboard.type('Fern')
  await page.keyboard.press('Enter')
  await expectInView(page, bed(1))
  await page.keyboard.press('Space')
  await expect(bed(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(bed(1)).toBeInViewport({ ratio: 1 })
  await expect(fieldError(page)).toHaveCount(0)

  // What the submission returns, in two lines
  await bed(14).click()
  await button(page, 'Save').click()
  await expect(fieldError(page)).toHaveText(/^The bed is full/)
  expect((await fieldError(page).boundingBox())?.height).toBeGreaterThan(30)
  await expectInView(page, bed(1))
  for (let number = 2; number <= 14; number++) {
    await page.keyboard.press('Tab')
    await expectInView(page, bed(number))
  }
  for (let number = 13; number >= 1; number--) {
    await page.keyboard.press('Shift+Tab')
    // Firefox leaves a control where it is that the upper edge only cuts off.
    await expectInView(page, bed(number), 0.5)
  }
  await page.keyboard.press('Space')
  await expect(bed(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(bed(1)).toBeInViewport({ ratio: 1 })
  await expect(fieldError(page)).toHaveCount(0)
  expect(await body.evaluate((region) => region.scrollWidth - region.clientWidth)).toBe(0)
})

/** Opens the long form in a small window. */
async function openFixes(page: Page) {
  await page.setViewportSize({ width: 360, height: 480 })
  await page.goto('/patterns.html?fixes')
  await button(page, 'New plant').click()
  await expect(field(page, 'Name')).toBeFocused()
}

/** A control of any kind, but not the hidden input behind it. */
const control = (page: Page, name: string) =>
  (['spinbutton', 'combobox', 'checkbox'] as const).reduce(
    (found, role) => found.or(dialog(page).getByRole(role, { name })),
    field(page, name),
  )

const presses = {
  mouse: (page: Page, name: string) => button(page, name).click(),
  keyboard: async (page: Page, name: string) => {
    // Some controls have several stops.
    await expect(async () => {
      await page.keyboard.press('Tab')
      await expect(button(page, name)).toBeFocused({ timeout: 100 })
    }).toPass({ intervals: [0] })
    await page.keyboard.press('Enter')
  },
}

for (const [device, press] of Object.entries(presses)) {
  test(`shows a tall field with its error and action, which works with the ${device}`, async ({
    page,
  }) => {
    await openFixes(page)
    const body = dialog(page).locator('[data-slot=dialog-body]')
    const bed = button(page, 'Bed 1')
    // The browser's own check
    await page.keyboard.press('Enter')
    await expectInView(page, field(page, 'Name'), 1, [button(page, 'Call it Fern')])
    await expect(field(page, 'Name')).toBeFocused()
    await press(page, 'Call it Fern')
    await expect(field(page, 'Name')).toBeFocused()
    await expect(field(page, 'Name')).toHaveValue('Fern')
    await expect(fieldError(page)).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expectInView(page, bed, 1, [button(page, 'Take bed 3')])
    expect(await body.evaluate((region) => region.scrollWidth - region.clientWidth)).toBe(0)

    await field(page, 'Name').click()
    await bed.click()
    await expect(fieldError(page)).toHaveCount(0)
    await field(page, 'Name').focus()

    // What the submission returns
    await page.keyboard.press('Enter')
    await expect(fieldError(page)).toHaveCount(10)
    await expect(field(page, 'Name')).toBeFocused()
    await expectInView(page, field(page, 'Name'), 1, [button(page, 'Call it Fern')])
    await bed.focus()
    await expectInView(page, bed, 1, [button(page, 'Take bed 3')])
    await press(page, 'Take bed 3')
    await expect(bed).toBeFocused()
    await expect(button(page, 'Bed 3')).toHaveAttribute('aria-pressed', 'true')
    await expect(fieldError(page)).toHaveCount(9)
  })

  test(`sets every kind of value from an action with the ${device}`, async ({ page }) => {
    await openFixes(page)
    await page.keyboard.type('Moss')
    await button(page, 'Bed 1').click()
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
      await press(page, action)
      await expect(control(page, name)).toBeFocused()
      await expect(control(page, name)).not.toHaveAttribute('aria-invalid', 'true')
      await expect(control(page, name)).toHaveAccessibleDescription('')
      left -= 1
      await expect(fieldError(page)).toHaveCount(left)
    }

    // An action that opens a dialog keeps the focus out of the field until it sets a value.
    await field(page, 'Gardener').focus()
    await press(page, 'New gardener')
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
    await page.waitForTimeout(100)
    await expect(field(page, 'Gardener')).toBeFocused()
    await button(page, 'Save').click()
    await expect(page.locator('output')).toHaveText(
      JSON.stringify({
        name: 'Moss',
        bed: 1,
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

for (const [place, address] of [
  ['beside the error', '?names'],
  ['in a dialog', '?names=dialog'],
] as const)
  test(`keeps what is typed in an input with the name of the field ${place}`, async ({ page }) => {
    await page.goto(`/patterns.html${address}`)
    await button(page, 'New plant').click()
    await button(page, 'Save').click()
    await expect(fieldError(page)).toHaveText('Taken')
    const outer = page.getByRole('dialog', { name: 'New plant' })
    if (address === '?names=dialog') await button(page, 'Other name').click()
    const other = page.getByRole('textbox', { name: 'Other name' })
    await other.click()
    await expect(other).not.toHaveAttribute('aria-invalid', 'true')
    await page.keyboard.type('Moss')
    await expect(other).toHaveValue('Moss')
    await expect(fieldError(page)).toHaveText('Taken')
    await button(page, 'Rename').click()
    const name = outer.getByRole('textbox', { name: 'Name', exact: true })
    await expect(name).toHaveValue('Moss')
    await expect(name).toBeFocused()
    await expect(fieldError(page)).toHaveCount(0)
    await expect(outer).toBeVisible()
    await expect(page.locator('output')).toHaveText('[{"name":"Fern"}]')
    await button(page, 'Save').click()
    await expect(outer).toHaveCount(0)
    await expect(page.locator('output')).toHaveText('[{"name":"Fern"},{"name":"Moss"}]')
  })

test('keeps the draft in an action when Enter is pressed', async ({ page }) => {
  await page.goto('/patterns.html?names')
  await button(page, 'New plant').click()
  await button(page, 'Save').click()
  const other = page.getByRole('textbox', { name: 'Other name' })
  await other.click()
  await page.keyboard.type('Moss')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  await expect(other).toHaveValue('Moss')
  await expect(other).toBeFocused()
  await expect(fieldError(page)).toHaveText('Taken')
  await expect(page.locator('output')).toHaveText('[{"name":"Fern"}]')
  await button(page, 'Rename').focus()
  await page.keyboard.press('Enter')
  await expect(field(page, 'Name')).toHaveValue('Moss')
  await expect(field(page, 'Name')).toBeFocused()
  await expect(page.locator('output')).toHaveText('[{"name":"Fern"}]')
  await page.keyboard.press('Enter')
  await expect(page.locator('output')).toHaveText('[{"name":"Fern"},{"name":"Moss"}]')
})

test('checks a field again when an action keeps its value', async ({ page }) => {
  await page.goto('/patterns.html?keep')
  await button(page, 'New size').click()
  await button(page, 'Save').click()
  await expect(fieldError(page)).toHaveCount(1)
  await button(page, 'Allow this height').click()
  await expect(control(page, 'Height')).toBeFocused()
  await expect(fieldError(page)).toHaveCount(0)
  await button(page, 'Save').click()
  await expect(fieldError(page)).toHaveText(['Taken', 'Not now'])
  await button(page, 'Keep the name').click()
  await expect(control(page, 'Name')).toBeFocused()
  await expect(fieldError(page)).toHaveText(['Not now'])
  await button(page, 'Keep the status').click()
  await expect(control(page, 'Status')).toBeFocused()
  await expect(fieldError(page)).toHaveCount(0)
  await button(page, 'Save').click()
  await expect(dialog(page)).toHaveCount(0)
  const values = '{"name":"Fern","status":"growing","height":300}'
  await expect(page.locator('output')).toHaveText(`[${values},${values}]`)
})

test('sets a value in the control that an action brings in, and lets it close the dialog', async ({
  page,
}) => {
  await page.goto('/patterns.html?swap')
  await button(page, 'New size').click()
  await button(page, 'Save').click()
  await button(page, 'Do it later').click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(button(page, 'New size')).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(control(page, 'Height')).toHaveValue('300')
  await button(page, 'Save').click()
  await button(page, 'Not known').click()
  await expect(field(page, 'Height')).toHaveValue('Unknown')
  await expect(field(page, 'Height')).toBeFocused()
  await expect(fieldError(page)).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(page.locator('output')).toHaveText('{"height":"Unknown"}')
})

test('submits past an empty required input in an action', async ({ page }) => {
  await page.goto('/patterns.html?names')
  await button(page, 'New plant').click()
  await button(page, 'Save').click()
  await expect(page.getByRole('textbox', { name: 'Other name' })).toBeVisible()
  await button(page, 'Save').click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.locator('output')).toHaveText('[{"name":"Fern"},{"name":"Fern"}]')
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
      if (place !== 'action') await outer.getByRole('textbox', { name: 'Bed' }).fill('North')
      await button(page, `New bed: ${place}`).click()
      await expect(inner.getByRole('textbox')).toBeFocused()
      await page.keyboard.type('South')
      if (way === 'Enter') await page.keyboard.press('Enter')
      else await button(page, 'Add').click()
      await expect(inner).toHaveCount(0)
      const bed = outer.getByRole('textbox', { name: place === 'action' ? 'Bed' : 'Pot' })
      await expect(bed).toHaveValue('South')
      // Long enough for the dialog to close, if it did.
      await page.waitForTimeout(300)
      await expect(outer).toBeVisible()
      await expect(page.locator('output')).toHaveText('[]')

      await button(page, 'Save').click()
      await expect(outer).toHaveCount(0)
      await expect(page.locator('output')).toHaveText(
        JSON.stringify([place === 'action' ? { bed: 'South' } : { bed: 'North', pot: 'South' }]),
      )
    })

test('replaces and clears half-typed values from an action', async ({ page }) => {
  await openFixes(page)
  await page.keyboard.type('Moss')
  await button(page, 'Bed 1').click()
  await control(page, 'Height').fill('')
  await control(page, 'Height').focus()
  await page.keyboard.type('1e')
  await field(page, 'Planted').focus()
  await page.keyboard.type('03')
  await page.keyboard.press('Enter')
  await expect(control(page, 'Height')).toBeFocused()
  await expect(fieldError(page)).toHaveCount(2)
  await expectInView(page, control(page, 'Height'), 1, [button(page, 'Leave out the height')])
  await button(page, 'Leave out the height').click()
  await expect(control(page, 'Height')).toBeFocused()
  await expect(fieldError(page)).toHaveCount(1)
  await button(page, 'Planted in March').click()
  await expect(field(page, 'Planted')).toBeFocused()
  await expect(field(page, 'Planted')).toHaveValue('2026-03-14')
  await expect(fieldError(page)).toHaveCount(0)
  await button(page, 'Save').click()
  await expect(fieldError(page)).toHaveCount(10)
  await button(page, 'Save').click()
  await expect(page.locator('output')).toContainText('"height":null,"planted":"2026-03-14"')
})

for (const [name, half, next] of [
  ['Height', '1e', 200],
  ['Width', '1e', 80],
  ['Planted', '03', '2026-03-14'],
  ['Potted', '03', '2026-04-01'],
  ['Watered', '03', '2026-03-14T09:30'],
  ['Cut', '03', '2026-05-02'],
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
      // A date field has an empty text for no value.
      const submitted = value ?? (['Watered', 'Cut'].includes(name) ? '' : null)
      await expect(page.locator('output')).toContainText(
        `"${name.toLowerCase()}":${JSON.stringify(submitted)}`,
      )
    })

for (const [name, other] of [
  ['Height', 'Depth'],
  ['Depth', 'Height'],
] as const)
  test(`leaves half-typed inputs beside the control alone: ${name}`, async ({ page }) => {
    await page.goto('/patterns.html?asides')
    await button(page, 'New size').click()
    const input = (label: string) =>
      dialog(page).getByRole('spinbutton', { name: label, exact: true })
    const expectHalfTyped = async (label: string) =>
      expect(
        await input(label).evaluate((element) => (element as HTMLInputElement).validity.badInput),
      ).toBe(true)
    await input(other).fill('7')
    await input(`${name} in inches`).focus()
    await page.keyboard.type('1e')
    await button(page, 'Save').click()
    await expect(fieldError(page)).toHaveCount(1)
    await expect(input(name)).toBeFocused()

    await input(`${name} in feet`).focus()
    await page.keyboard.type('1e')
    await button(page, 'Save').click()
    await expect(input(name)).toBeFocused()
    await button(page, `No ${name.toLowerCase()}`).click()
    await expect(input(name)).toBeFocused()
    await expect(fieldError(page)).toHaveCount(1)
    await expectHalfTyped(`${name} in feet`)
    await expectHalfTyped(`${name} in inches`)

    await button(page, `Usual ${name.toLowerCase()}`).click()
    await expect(input(name)).toHaveValue('20')
    await expect(fieldError(page)).toHaveCount(0)
    await expectHalfTyped(`${name} in inches`)
    await button(page, 'Save').click()
    await expect(page.locator('output')).toContainText(`"${name.toLowerCase()}":20`)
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
