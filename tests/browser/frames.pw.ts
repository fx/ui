import { expect, type Locator, type Page } from '@playwright/test'
import { test } from './fixtures'

const button = (scope: Page | Locator, name: string) =>
  scope.getByRole('button', { name, exact: true })
const titleOf = (scope: Locator) => scope.locator('[data-frame-title]').first()
const section = (page: Page, name: string) => page.getByRole('region', { name })

const setTheme = (page: Page, theme: string | undefined) =>
  page.evaluate((name) => {
    if (name === undefined) delete document.documentElement.dataset.fxTheme
    else document.documentElement.dataset.fxTheme = name
  }, theme)

async function box(element: Locator) {
  const { x, y, width, height } = (await element.boundingBox()) ?? expect.fail()
  return { x, y, width, height, right: x + width, bottom: y + height }
}

/** Waits for the measurement after a change, which takes two frames. */
const measured = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 4; frame++) await new Promise(requestAnimationFrame)
  })

/** How far the middle of the title is below the upper edge of its frame. */
async function offset(frame: Locator) {
  const [outer, title] = [await box(frame), await box(titleOf(frame))]
  return title.y + title.height / 2 - outer.y
}
const expectOnFrame = (frame: Locator) =>
  expect(async () => {
    expect(Math.abs(await offset(frame))).toBeLessThanOrEqual(1)
  }).toPass({ timeout: 5000 })
const expectInside = (frame: Locator) =>
  expect(async () => {
    expect((await box(titleOf(frame))).y - (await box(frame)).y).toBeGreaterThan(5)
  }).toPass({ timeout: 5000 })

async function openWindow(page: Page, name: string): Promise<Locator> {
  await button(page, name).click()
  const popup = page.getByRole('dialog')
  await expect(popup).toBeVisible()
  await expect(popup).not.toHaveAttribute('data-starting-style')
  await popup.evaluate((element) =>
    Promise.all(element.getAnimations({ subtree: true }).map(({ finished }) => finished)),
  )
  return popup
}

test.beforeEach(({ page }) => page.goto('/frames.html'))

test('sets short titles into their frames, whatever the padding, surface and direction', async ({
  page,
}) => {
  await expectOnFrame(section(page, 'Tasks'))
  await expectOnFrame(section(page, 'Plants before winter'))
  for (const name of ['nested', 'short', 'action', 'surface', 'padded', 'bare', 'tone', 'rtl']) {
    await expectOnFrame(page.getByTestId(name))
  }
  // It starts where the content starts.
  for (const name of ['short', 'rtl']) {
    const card = page.getByTestId(name)
    const [title, content] = [
      await box(titleOf(card)),
      await box(card.locator('[data-slot=card-content]')),
    ]
    // The content has 12px of padding, and the title 4px around its text.
    if (name === 'rtl') expect(content.right - 12 - (title.right - 4)).toBeCloseTo(0, 0)
    else expect(title.x + 4 - (content.x + 12)).toBeCloseTo(0, 0)
  }
})

test('puts a title inside that cannot stand on its frame', async ({ page }) => {
  for (const name of ['clear', 'cut', 'scrolled', 'borderless', 'second']) {
    await expectInside(page.getByTestId(name))
  }
})

test('covers the line behind the title with the colour of the panel', async ({
  page,
  browserName,
}) => {
  for (const name of ['short', 'tone', 'surface']) {
    const title = titleOf(page.getByTestId(name))
    await title.scrollIntoViewIfNeeded()
    await expectOnFrame(page.getByTestId(name))
    const cover = await title.evaluate((node) => getComputedStyle(node, '::before').backgroundColor)
    await expect(page.getByTestId(name)).toHaveCSS('background-color', cover)
    // The pictures of WebKit need an inline style, which the policy of the page refuses.
    if (browserName === 'webkit') continue
    const at = await box(title)
    const row = async (x: number) => {
      // The line, and the first pixels of the panel below it.
      const picture = await page.screenshot({
        clip: { x: Math.round(x), y: Math.round(at.y + at.height / 2), width: 2, height: 8 },
      })
      return page.evaluate(async (source) => {
        const image = await createImageBitmap(
          new Blob([Uint8Array.from(atob(source), (part) => part.charCodeAt(0))]),
        )
        const canvas = new OffscreenCanvas(2, 8)
        const context = canvas.getContext('2d')
        context?.drawImage(image, 0, 0)
        const pixels = context?.getImageData(0, 0, 2, 8).data ?? new Uint8ClampedArray()
        const pixel = (y: number) => [...pixels.slice(y * 8, y * 8 + 3)].join()
        return { line: pixel(0), panel: pixel(6) }
      }, picture.toString('base64'))
    }
    const beside = await row(at.right + 20)
    expect(beside.line, name).not.toBe(beside.panel)
    // Between the end of the text and the line.
    const behind = await row(at.right - 3)
    expect(behind.line, name).toBe(beside.panel)
  }
})

test('moves a title into the flow and back when its text changes', async ({ page }) => {
  const card = page.getByTestId('changing')
  await expectOnFrame(card)
  const before = await box(card)
  for (let round = 0; round < 2; round++) {
    await button(page, 'Lengthen').click()
    await expectInside(card)
    await button(page, 'Shorten').click()
    await expectOnFrame(card)
  }
  expect((await box(card)).height).toBe(before.height)
})

test('does not go back and forth at any width', async ({ page }) => {
  const card = page.getByTestId('action')
  const heading = section(page, 'Plants before winter')
  const states = new Set<string>()
  for (let width = 420; width >= 260; width -= 5) {
    await page.setViewportSize({ width, height: 800 })
    await measured(page)
    const changes = await page.evaluate(async () => {
      const seen: string[] = []
      const observer = new MutationObserver((records) => {
        for (const { target } of records) seen.push((target as Element).textContent ?? '')
      })
      observer.observe(document.body, { subtree: true, attributeFilter: ['data-in-flow'] })
      for (let frame = 0; frame < 6; frame++) await new Promise(requestAnimationFrame)
      observer.disconnect()
      return seen
    })
    expect(changes, `at ${width}`).toEqual([])
    const flow = (await titleOf(card).getAttribute('data-in-flow')) !== null
    states.add(flow ? 'flow' : 'frame')
    if (flow) await expectInside(card)
    else await expectOnFrame(card)
    const title = await box(titleOf(card))
    const action = await box(button(card, 'Move'))
    if (flow) expect(title.right, `at ${width}`).toBeLessThanOrEqual(action.x)
    // A title takes one line on the frame.
    if (!flow) expect(title.height).toBeLessThan(20)
    await expect(heading).toBeVisible()
  }
  expect([...states]).toEqual(['frame', 'flow'])
})

test('compares the same page in both themes', async ({ page }) => {
  const card = page.getByTestId('short')
  const current = page.getByRole('link', { name: 'Plants', exact: true })
  const style = (element: Locator, name: string) =>
    element.evaluate((node, property) => getComputedStyle(node).getPropertyValue(property), name)
  const row = page.getByRole('row', { name: 'Olive' })
  const mark = () =>
    row
      .getByRole('cell')
      .evaluate((cell) => getComputedStyle(cell, '::before').borderInlineStartColor)
  await button(page, 'More').click()
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  const isClear = /\/ 0\)|, 0\)$/
  for (const scheme of ['light', 'dark']) {
    await page.evaluate((value) => {
      document.documentElement.style.colorScheme = value
    }, scheme)
    await setTheme(page, undefined)
    await expectOnFrame(card)
    await expectOnFrame(section(page, 'Tasks'))
    await expect(card).toHaveCSS('border-top-left-radius', '0px')
    expect(await style(card, 'border-top-color')).not.toMatch(isClear)
    const bar = await style(current, 'background-color')
    await expect(row).toHaveCSS('background-color', bar)
    expect(await mark()).toMatch(isClear)
    await expect(menu).toHaveCSS('border-bottom-left-radius', '0px')

    await setTheme(page, 'flat')
    await expectInside(card)
    await expectInside(section(page, 'Tasks'))
    await expect(card).toHaveCSS('border-top-left-radius', '4px')
    expect(await style(card, 'border-top-color')).toMatch(isClear)
    expect(await style(card, 'background-color')).not.toBe(
      await style(page.locator('body'), 'background-color'),
    )
    // A panel in a panel has another tone.
    expect(await style(page.getByTestId('nested'), 'background-color')).not.toBe(
      await style(card, 'background-color'),
    )
    expect(await style(current, 'background-color')).not.toBe(bar)
    await expect(current).toHaveAttribute('aria-current', 'page')
    await expect(row).toHaveCSS('background-color', await style(current, 'background-color'))
    expect(await mark()).not.toMatch(isClear)
    await expect(menu).toHaveCSS('border-bottom-left-radius', '4px')
    expect(await style(menu, 'border-bottom-color')).not.toMatch(isClear)
  }
})

for (const theme of ['webtui', 'flat']) {
  test(`wraps long headings clear of their actions at 200% text zoom in ${theme}`, async ({
    page,
  }) => {
    await setTheme(page, theme)
    await page.setViewportSize({ width: 900, height: 800 })
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    await measured(page)
    const heading = page.getByRole('heading', { level: 1 })
    expect((await box(heading)).height).toBeGreaterThan(90)
    const scopes: [Locator, Locator][] = [
      [heading, button(page, 'New task')],
      [titleOf(section(page, 'Plants before winter')), button(page, 'Move all')],
      [titleOf(page.getByTestId('action')), button(page.getByTestId('action'), 'Move')],
    ]
    for (const [text, action] of scopes) {
      const [a, b] = [await box(text), await box(action)]
      expect(a.right <= b.x || a.bottom <= b.y).toBe(true)
      expect(await text.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThan(2)
    }
    if (theme === 'webtui') await expectOnFrame(page.getByTestId('short'))
    await page.setViewportSize({ width: 400, height: 800 })
    await expectInside(page.getByTestId('action'))
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(400)
  })
}

test('takes the title of a window into the flow while its content scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 500 })
  const dialog = await openWindow(page, 'Rename')
  const body = dialog.locator('[data-slot=dialog-body]')
  await expectOnFrame(dialog)
  await button(dialog, 'More rows').click()
  await expectInside(dialog)
  await dialog.getByText('Row 60').scrollIntoViewIfNeeded()
  expect(await body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
  // The title scrolls with the text, inside the window.
  await expect(titleOf(dialog)).not.toBeInViewport()
  const outer = await box(dialog)
  expect(outer.y).toBeGreaterThanOrEqual(0)
  expect(outer.bottom).toBeLessThanOrEqual(500)
  await button(dialog, 'Fewer rows').click()
  await expectOnFrame(dialog)
})

test('sets the title of a bottom sheet and of a form into the frame', async ({ page }) => {
  for (const [name, title] of [
    ['Care', 'Care'],
    ['New plant', 'New plant'],
  ] as const) {
    const popup = await openWindow(page, name)
    await expect(popup).toHaveAccessibleName(title)
    await expectOnFrame(popup)
    await page.keyboard.press('Escape')
    await expect(popup).toHaveCount(0)
  }
})

test('switches the theme while a field in a dialog is being edited', async ({ page }) => {
  await page.evaluate(() => {
    document.documentElement.style.colorScheme = 'dark'
  })
  const dialog = await openWindow(page, 'Rename')
  const name = dialog.getByRole('textbox', { name: 'Name' })
  await name.fill('Fern of the north')
  await name.press('Home')
  await name.press('ArrowRight')
  const surface = () => dialog.evaluate((node) => getComputedStyle(node).backgroundColor)
  await expectOnFrame(dialog)
  await expect(dialog).toHaveCSS('border-top-left-radius', '0px')
  const dark = await surface()
  const expectCaret = async () => {
    await expect(name).toBeFocused()
    await expect(name).toHaveValue('Fern of the north')
    expect(
      await name.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd]),
    ).toEqual([1, 1])
  }
  for (const other of [undefined, 'unknown']) {
    await setTheme(page, 'flat')
    await expectInside(dialog)
    await expect(dialog).toHaveCSS('border-top-left-radius', '4px')
    expect(await surface()).not.toBe(dark)
    await expectCaret()
    await setTheme(page, other)
    await expectOnFrame(dialog)
    await expect(dialog).toHaveCSS('border-top-left-radius', '0px')
    expect(await surface()).toBe(dark)
    await expectCaret()
  }
})

for (const theme of ['webtui', 'flat']) {
  test(`recovers from an error in forced colours in ${theme}`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    await setTheme(page, theme)
    const dialog = await openWindow(page, 'New plant')
    const name = dialog.getByRole('textbox', { name: 'Name' })
    await expect(name).toBeFocused()
    await page.keyboard.type('Fern')
    await page.keyboard.press('Enter')
    const error = dialog.getByText('There is already a plant called Fern')
    await expect(error).toBeInViewport({ ratio: 1 })
    await expect(name).toBeFocused()
    await expect(name).toHaveAttribute('aria-invalid', 'true')
    await expect(name).toHaveCSS('outline-style', 'solid')
    // The outline of the field ends above the message.
    const reach = await name.evaluate((node) => {
      const { outlineWidth, outlineOffset } = getComputedStyle(node)
      return Number.parseFloat(outlineWidth) + Number.parseFloat(outlineOffset)
    })
    expect((await box(name)).bottom + reach).toBeLessThanOrEqual((await box(error)).y)

    await page.keyboard.press('Tab')
    const cancel = button(dialog, 'Cancel')
    await expect(cancel).toBeFocused()
    await expect(cancel).toHaveCSS('outline-style', 'solid')
    await expect(cancel).toHaveCSS('outline-width', '3px')
    // Nothing cuts the outline off, on any side.
    const [inner, outer] = [await box(cancel), await box(dialog)]
    expect(inner.x - outer.x).toBeGreaterThanOrEqual(5)
    expect(outer.right - inner.right).toBeGreaterThanOrEqual(5)
    expect(outer.bottom - inner.bottom).toBeGreaterThanOrEqual(5)
    expect(inner.y - (await box(error)).bottom).toBeGreaterThanOrEqual(5)
  })
}
