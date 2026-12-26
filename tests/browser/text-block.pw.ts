import { expect, type Locator, type Page } from '@playwright/test'
import { test } from './fixtures'

/** Opens the page at a width, and waits for the font that the text is measured in. */
async function open(page: Page, width: number) {
  await page.setViewportSize({ width, height: 1000 })
  await page.goto('/text-block.html')
  await expect(page.locator('[data-slot=text-block]')).toHaveCount(12)
  await page.evaluate(() => document.fonts.ready)
}

/** Scrolls to a part of the way in both directions, from 0 to 1, and measures the visible text. */
function measure(block: Locator, across: number, down: number) {
  return block.evaluate(
    (element, { across, down }) => {
      const pre = element.querySelector('pre')
      const code = element.querySelector('code')
      const button = element.querySelector('button')?.getBoundingClientRect()
      if (!pre || !code || !button) throw new Error('No text or no button')
      const distance = {
        x: pre.scrollWidth - pre.clientWidth,
        y: pre.scrollHeight - pre.clientHeight,
      }
      pre.scrollLeft = distance.x * across
      pre.scrollTop = distance.y * down
      const box = pre.getBoundingClientRect()
      const left = box.left + pre.clientLeft
      const top = box.top + pre.clientTop
      const right = left + pre.clientWidth
      const bottom = top + pre.clientHeight
      const range = document.createRange()
      range.selectNodeContents(code)
      const lines = [...range.getClientRects()]
      // How far visible text reaches under the button, in the lines beside it.
      const covered = lines
        .filter(
          (line) =>
            Math.max(line.top, top) < button.bottom && Math.min(line.bottom, bottom) > button.top,
        )
        .map(
          (line) =>
            Math.min(line.right, right, button.right) - Math.max(line.left, left, button.left),
        )
      return {
        distance,
        covered: Math.max(0, ...covered),
        hidden: {
          x: Math.max(...lines.map((line) => line.right)) - right,
          y: Math.max(...lines.map((line) => line.bottom)) - bottom,
        },
      }
    },
    { across, down },
  )
}

const scroll = (pre: Locator) => pre.evaluate(({ scrollLeft: x, scrollTop: y }) => ({ x, y }))

for (const width of [320, 375, 1000]) {
  test(`keeps text clear of the copy button at ${width}px`, async ({ page }) => {
    await open(page, width)
    for (const name of ['short', 'wide', 'tall', 'both']) {
      for (const id of [name, `${name}-label`]) {
        const block = page.locator(`#${id}`)
        for (const across of [0, 0.5, 1]) {
          for (const down of [0, 0.5, 1]) {
            const { covered, distance } = await measure(block, across, down)
            expect.soft(covered, `${id} scrolled to ${across}, ${down}`).toBe(0)
            if (name === 'wide' || name === 'both') expect(distance.x).toBeGreaterThan(100)
            else expect(distance.x).toBe(0)
            if (name === 'tall' || name === 'both') expect(distance.y).toBeGreaterThan(100)
            else expect(distance.y).toBe(0)
          }
        }
        // The end of the text is in view with its padding, but for the rounding of the position.
        const { hidden } = await measure(block, 1, 1)
        expect(hidden.x, `${id} at its right end`).toBeLessThanOrEqual(-15)
        expect(hidden.y, `${id} at its bottom`).toBeLessThanOrEqual(-11)
      }
    }
  })

  test(`keeps the label and the button in view at ${width}px`, async ({ page }) => {
    await open(page, width)
    for (const id of ['tall-label', 'both-label', 'in-grid', 'in-row', 'low']) {
      const block = page.locator(`#${id}`)
      const { distance } = await measure(block, 1, 1)
      expect(distance.y).toBeGreaterThan(100)
      const box = await block.boundingBox()
      if (!box) throw new Error('No block')
      expect(box.height, id).toBeCloseTo(id === 'low' ? 96 : 320, 0)
      expect(box.x + box.width, id).toBeLessThanOrEqual(width)
      for (const part of [block.getByText('Garden', { exact: true }), block.getByRole('button')]) {
        const inner = await part.boundingBox()
        if (!inner) throw new Error('Not visible')
        expect(inner.x, id).toBeGreaterThanOrEqual(box.x)
        expect(inner.y, id).toBeGreaterThanOrEqual(box.y)
        expect(inner.x + inner.width, id).toBeLessThanOrEqual(box.x + box.width)
        expect(inner.y + inner.height, id).toBeLessThanOrEqual(box.y + box.height)
      }
    }
    // A short text keeps its own height.
    expect((await page.locator('#short').boundingBox())?.height).toBeLessThan(200)
  })
}

test('scrolls in both directions with the keyboard', async ({ page }) => {
  await open(page, 320)
  const pre = page.locator('#both pre')
  await page.locator('#tall-label button').focus()
  await page.keyboard.press('Tab')
  await expect(pre).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect.poll(async () => (await scroll(pre)).x).toBeGreaterThan(0)
  await page.keyboard.press('ArrowDown')
  await expect.poll(async () => (await scroll(pre)).y).toBeGreaterThan(0)
  await page.keyboard.press('Tab')
  await expect(page.locator('#both button')).toBeFocused()
})

test('is no tab stop while all of the text fits', async ({ page }) => {
  await open(page, 1000)
  for (const id of ['short', 'short-label']) {
    await page.keyboard.press('Tab')
    await expect(page.locator(`#${id} button`)).toBeFocused()
  }
  await page.keyboard.press('Tab')
  await expect(page.locator('#wide pre')).toBeFocused()

  // At widths that are no whole pixels either.
  const pre = page.locator('#short pre')
  for (let width = 300; width < 302; width += 0.15) {
    await page.locator('#short').evaluate((element, width) => {
      element.style.width = `${width}px`
      return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    }, width)
    await expect(pre, `${width}px`).toHaveAttribute('tabindex', '-1')
  }
  await page.locator('#short').evaluate((element) => {
    element.style.width = '120px'
  })
  await expect(pre).toHaveAttribute('tabindex', '0')
})

test('keeps the focus when the text gets short', async ({ page }) => {
  await open(page, 1000)
  const pre = page.locator('#shrinking pre')
  await expect(pre).toHaveAttribute('tabindex', '0')
  await pre.focus()
  await page.evaluate(() => (window as unknown as { shrink(): void }).shrink())
  await expect(pre).toHaveAttribute('tabindex', '-1')
  await expect(pre).toBeFocused()
})

test('copies all of the text', async ({ page }) => {
  await open(page, 320)
  await page.locator('#both button').click()
  const { copied, texts } = await page.evaluate(() => {
    const { copied, texts } = window as unknown as { copied: string; texts: { both: string } }
    return { copied, texts }
  })
  expect(copied).toBe(texts.both)
  expect(await page.locator('#both pre').evaluate((pre) => pre.textContent)).toBe(texts.both)
})
