import { expect, type Locator, type Page } from '@playwright/test'
import { test } from './fixtures'

const cells = (page: Page, id: string) => page.locator(`#${id} tbody tr:first-child > *`)

async function open(page: Page, width: number) {
  await page.setViewportSize({ width, height: 800 })
  await page.goto('/resource-list.html')
  await expect(cells(page, 'render')).toHaveCount(5)
  await page.evaluate(() => document.fonts.ready)
}

async function box(element: Locator) {
  const box = await element.boundingBox()
  if (!box) throw new Error('Not visible')
  return { ...box, right: box.x + box.width, bottom: box.y + box.height }
}

const widths = (page: Page, id: string) =>
  cells(page, id).evaluateAll((all) => all.map((cell) => cell.getBoundingClientRect().width))

/** How far a table reaches out of the box that scrolls it. */
const overflow = (page: Page, id: string) =>
  page
    .locator(`#${id} [data-slot=table-wrapper]`)
    .evaluate((wrapper) => wrapper.scrollWidth - wrapper.clientWidth)

const kinds = ['spaces', 'word']
const lists = (longText: string) =>
  kinds.flatMap((kind) => ['title', 'other', 'two'].map((name) => `${name}-${longText}-${kind}`))

test('keeps five columns in view beside long texts', async ({ page }) => {
  await open(page, 1280)
  for (const id of [...lists('cut'), ...lists('wrap'), 'both-spaces', 'both-word'])
    expect.soft(await overflow(page, id), id).toBe(0)
})

for (const [width, panel] of [
  [850, 850],
  [1024, 1024],
  [1280, 850],
] as const)
  test(`keeps two long texts in view in ${panel}px of a ${width}px window`, async ({ page }) => {
    await open(page, width)
    await page.locator('#root').evaluate((root, panel) => {
      root.style.width = `${panel}px`
    }, panel)
    for (const id of [...lists('cut'), ...lists('wrap')].filter((id) => id.startsWith('two')))
      expect.soft(await overflow(page, id), id).toBe(0)
  })

for (const width of [320, 1280])
  test(`cuts to one line, or wraps, at ${width}px`, async ({ page }) => {
    await open(page, width)
    const plain = (await box(cells(page, 'loading').first())).height
    for (const id of lists('cut')) {
      const cell = cells(page, id).nth(id.startsWith('title') ? 0 : 1)
      const text = cell.locator(id.startsWith('title') ? 'a' : 'div')
      expect.soft((await box(cell)).height, id).toBeLessThanOrEqual(plain + 2)
      await expect.soft(text, id).toHaveCSS('text-overflow', 'ellipsis')
      const hidden = await text.evaluate((element) => element.scrollWidth - element.clientWidth)
      expect.soft(hidden, id).toBeGreaterThan(100)
    }
    for (const id of lists('wrap')) {
      const cell = cells(page, id).nth(id.startsWith('title') ? 0 : 1)
      expect.soft((await box(cell)).height, id).toBeGreaterThan(plain + 15)
      expect.soft((await box(cell)).width, id).toBeGreaterThanOrEqual(192)
    }
    // Only the tables scroll sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })

for (const width of [375, 1280])
  test(`keeps ids to their content at ${width}px`, async ({ page }) => {
    await open(page, width)
    for (const id of ['ids', 'loading']) {
      const [first = 0, second, ...others] = await widths(page, id)
      expect.soft(first, id).toBeLessThan(100)
      expect.soft(second, id).toBeGreaterThan(Math.max(first, ...others))
    }
  })

test('keeps ids to their content when loading failed', async ({ page }) => {
  await open(page, 1280)
  const [first = 0, second, ...others] = await page
    .locator('#failed thead th')
    .evaluateAll((all) => all.map((head) => head.getBoundingClientRect().width))
  expect(first).toBeLessThan(100)
  expect(second).toBeGreaterThan(Math.max(first, ...others))
})

test('fills the head of every column with its sort button', async ({ page }) => {
  await open(page, 1280)
  for (const id of ['ids', 'both-spaces']) {
    const heads = await page.locator(`#${id} thead th`).evaluateAll((all) =>
      all.map((head) => {
        const button = head.querySelector('button')?.getBoundingClientRect().width ?? 0
        return head.getBoundingClientRect().width - button
      }),
    )
    // The border takes the rest.
    for (const rest of heads) expect.soft(rest, id).toBeLessThanOrEqual(2)
  }
  const head = page.locator('#ids thead th').first()
  await head.getByRole('button').click()
  await expect(head).toHaveAttribute('aria-sort', 'ascending')
})

test('puts short and cut texts at the end', async ({ page }) => {
  await open(page, 1280)
  // The space at the end of a cell that is aligned without the settings.
  const space = await cells(page, 'end')
    .nth(2)
    .evaluate((cell) => {
      const range = document.createRange()
      range.selectNodeContents(cell)
      return cell.getBoundingClientRect().right - range.getBoundingClientRect().right
    })
  const title = cells(page, 'end').first()
  expect((await box(title)).right - (await box(title.locator('a'))).right).toBeCloseTo(space, 0)
  const cut = cells(page, 'end').nth(3)
  // Its padding is 5px.
  expect((await box(cut)).right - (await box(cut.locator('div'))).right).toBeCloseTo(space - 5, 0)
  expect(await overflow(page, 'end')).toBe(0)
})

test('shows what render returns, cut where it is long', async ({ page }) => {
  await open(page, 1280)
  const badge = cells(page, 'render').nth(2)
  const inner = await box(badge.locator('[data-slot=badge]'))
  const outer = await box(badge.locator('div').first())
  expect(inner.x).toBeGreaterThanOrEqual(outer.x)
  expect(inner.right).toBeLessThanOrEqual(outer.right)
  const link = cells(page, 'render').nth(4).getByRole('link')
  expect(await link.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(100)
  await expect(link).toHaveCSS('text-overflow', 'ellipsis')
  expect(await overflow(page, 'render')).toBe(0)
})

test('has room for the whole focus outline of a cut link', async ({ page }) => {
  await open(page, 1280)
  for (const id of ['title-cut-spaces', 'both-word', 'end']) {
    const title = cells(page, id).first()
    const link = title.getByRole('link')
    // The keyboard, so that the outline shows.
    await page.locator(`#${id} thead button`).last().focus()
    await page.keyboard.press('Tab')
    await expect(link).toBeFocused()
    await expect(link).toHaveCSS('outline-style', 'solid')
    await expect(link).toHaveCSS('outline-offset', '2px')
    const [inner, outer] = [await box(link), await box(title.locator('div'))]
    expect.soft(inner.x - outer.x, id).toBeGreaterThanOrEqual(5)
    expect.soft(outer.right - inner.right, id).toBeGreaterThanOrEqual(5)
  }
})
