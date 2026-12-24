import { expect, type Page } from '@playwright/test'
import { test } from './fixtures'

/** Presses the trigger, and gives the animation that starts and the height halfway through it. */
function toggle(page: Page) {
  return page.evaluate(async () => {
    const started = new Promise<string>((resolve) => {
      document.addEventListener('animationstart', (event) => resolve(event.animationName), {
        once: true,
      })
    })
    document.querySelector<HTMLElement>('[data-slot=collapsible-trigger]')?.click()
    const name = await started
    const panel = document.querySelector<HTMLElement>('[data-slot=collapsible-content]')
    const animation = panel?.getAnimations()[0]
    if (!panel || !animation) throw new Error('No animation')
    animation.pause()
    animation.currentTime = 5000
    const halfway = panel.offsetHeight
    animation.finish()
    return { name, halfway }
  })
}

test('animates the height of a collapsible both ways', async ({ page }) => {
  await page.goto('/colours.html')
  // Slow enough to be caught halfway.
  await page.evaluate(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('[data-slot=collapsible-content] { animation-duration: 10s !important }')
    document.adoptedStyleSheets = [sheet]
  })
  const panel = page.locator('[data-slot=collapsible-content]')
  await expect(page.getByRole('button', { name: 'More' })).toBeVisible()

  const opening = await toggle(page)
  const height = await panel.evaluate((node) => node.scrollHeight)
  expect(opening.name).toBe('collapsible-panel-down')
  expect(opening.halfway).toBeGreaterThan(0)
  expect(opening.halfway).toBeLessThan(height)
  await expect(panel).toHaveCSS('height', `${height}px`)

  const closing = await toggle(page)
  expect(closing.name).toBe('collapsible-panel-up')
  expect(closing.halfway).toBeGreaterThan(0)
  expect(closing.halfway).toBeLessThan(height)
  await expect(panel).toHaveCount(0)
})

test('opens and closes a collapsible at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/colours.html')
  await page.evaluate(() => {
    document.addEventListener('animationstart', () => document.body.classList.add('animated'))
  })
  const trigger = page.getByRole('button', { name: 'More' })
  const panel = page.locator('[data-slot=collapsible-content]')
  await trigger.click()
  await expect(panel).toBeVisible()
  await trigger.click()
  await expect(panel).toHaveCount(0)
  await expect(page.locator('body')).not.toHaveClass(/animated/)
})
