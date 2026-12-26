import { expect, type Locator } from '@playwright/test'
import { test } from './fixtures'

/** Scrolls to a part of the way, from 0 to 1, and measures the text that is visible there. */
function measure(block: Locator, part: number) {
  return block.evaluate((element, part) => {
    const pre = element.querySelector('pre')
    const button = element.querySelector('button')?.getBoundingClientRect()
    if (!pre || !button) throw new Error('No command or no button')
    const distance = pre.scrollWidth - pre.clientWidth
    pre.scrollLeft = distance * part
    const left = pre.getBoundingClientRect().left + pre.clientLeft
    const right = left + pre.clientWidth
    const range = document.createRange()
    const lines = [...pre.querySelectorAll('code')].flatMap((code) => {
      range.selectNodeContents(code)
      return [...range.getClientRects()]
    })
    // How far visible text reaches under the button, in the lines beside it.
    const covered = lines
      .filter((line) => line.top < button.bottom && line.bottom > button.top)
      .map(
        (line) =>
          Math.min(line.right, right, button.right) - Math.max(line.left, left, button.left),
      )
    return {
      distance,
      covered: Math.max(0, ...covered),
      hidden: Math.max(...lines.map((line) => line.right)) - right,
    }
  }, part)
}

for (const width of [320, 375, 1000]) {
  test(`keeps commands clear of the copy button at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/command-block.html')
    await expect(page.locator('[data-slot=command-block]')).toHaveCount(6)
    await page.evaluate(() => document.fonts.ready)

    for (const name of ['short', 'long', 'lines']) {
      for (const id of [name, `${name}-label`]) {
        const block = page.locator(`#${id}`)
        for (const part of [0, 0.5, 1]) {
          const { covered, distance } = await measure(block, part)
          expect.soft(covered, `${id} scrolled to ${part}`).toBe(0)
          if (name === 'short') expect(distance).toBe(0)
          else expect(distance).toBeGreaterThan(100)
        }
        // The end of the longest line is in view, but for the rounding of the scroll position.
        expect((await measure(block, 1)).hidden, `${id} at its end`).toBeLessThanOrEqual(1)
      }
    }
  })
}

test('scrolls long commands with the keyboard', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 1000 })
  await page.goto('/command-block.html')
  const pre = page.locator('#long pre')
  await page.locator('#short-label button').focus()
  await page.keyboard.press('Tab')
  // WebKit gives the focus to the button instead: what scrolls is no tab stop there.
  if (browserName === 'webkit') return expect(page.locator('#long button')).toBeFocused()
  await expect(pre).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => pre.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
})

test('copies all commands', async ({ page }) => {
  await page.goto('/command-block.html')
  await page.locator('#lines button').click()
  const copied = await page.evaluate(() => (window as unknown as { copied: string }).copied)
  const commands = copied.split('\n')
  expect(commands).toHaveLength(3)
  await expect(page.locator('#lines code')).toHaveText(commands.map((command) => `$ ${command}`))
})
