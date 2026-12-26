import { expect } from '@playwright/test'
import { recordRequests, test } from './fixtures'

test('runs and loads nothing from untrusted text', async ({ page }) => {
  const requests = recordRequests(page)
  await page.goto('/markdown.html')
  const text = page.getByRole('main')
  await expect(text.getByRole('heading')).toHaveText('Not harmful & readable')
  await expect(text).toContainText('<script>window.harmed = true</script>')
  await expect(text.locator('script, iframe, img, link, b')).toHaveCount(0)
  await expect(text.getByRole('link')).toHaveText([
    'picture',
    'link',
    'https://example.com/bare_link',
  ])
  await expect(text).toContainText('script mixed entity line data reference javascript:window')
  await text.getByRole('link', { name: 'link', exact: true }).click()
  await expect(page).toHaveURL(/\/markdown\.html#there$/)

  await expect(page.getByRole('img', { name: 'A leaf' })).toHaveJSProperty('complete', true)
  expect(await page.evaluate('window.harmed')).toBeUndefined()
  expect(requests.filter((path) => path.includes('harm') || path === '/core.html')).toEqual([])
  const library = requests.filter((path) => /^\/ui\/.*\.js$/.test(path))
  expect(library.sort()).toEqual(['/ui/markdown.js', '/ui/shared.js'])
})

test('links only the match that stands alone', async ({ page }) => {
  await page.goto('/markdown.html')
  const text = page.getByRole('contentinfo')
  await expect(text).toHaveText('Not BED-1, aBED-2, bBED-3 or BED-4c, but BED-5.')
  await expect(text.getByRole('link')).toHaveText(['b', 'BED-5'])
  await text.getByRole('link', { name: 'BED-5' }).click()
  await expect(page).toHaveURL(/#BED-5$/)
})

test('scrolls a wide table with the keyboard, and not the page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/patterns.html?plant=1')
  const table = page.getByRole('group', { name: 'Table' })
  await expect(table.getByRole('row')).toHaveCount(3)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await table.focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => table.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
  await expect(table.getByRole('columnheader', { name: 'Water' })).toHaveCSS('text-align', 'right')
})

test('shows Markdown in the details and the comments of a plant', async ({ page }) => {
  await page.goto('/patterns.html?plant=1')
  const task = page.getByRole('listitem').filter({ hasText: 'into the shade' })
  await expect(task.getByRole('img', { name: 'Done', exact: true })).toBeVisible()
  const comment = page.getByRole('article', { name: 'Ada Lovelace' })
  await expect(comment.getByRole('emphasis')).toHaveText('yellow')
  await page.evaluate(() => document.body.setAttribute('data-kept', ''))
  await page.getByRole('link', { name: "climbing rose's" }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Climbing rose/)
  await expect(page.locator('body')).toHaveAttribute('data-kept')
})
