import { expect, type Locator, type Page } from '@playwright/test'
import { test } from './fixtures'

const button = (scope: Page | Locator, name: string) =>
  scope.getByRole('button', { name, exact: true })

async function open(page: Page, name: string, role: 'dialog' | 'alertdialog'): Promise<Locator> {
  await page.goto('/overlays.html')
  await button(page, name).click()
  const popup = page.getByRole(role, { name: /greenhouse/ })
  await expect(popup).toBeVisible()
  await settled(popup)
  return popup
}

/** Waits until the popup has finished opening. */
const settled = (popup: Locator) =>
  popup.evaluate((element) =>
    Promise.all(element.getAnimations({ subtree: true }).map(({ finished }) => finished)),
  )

const viewports = [
  { width: 1280, height: 720 },
  { width: 375, height: 360 },
  { width: 375, height: 400 },
  { width: 900, height: 400 },
]

async function box(element: Locator) {
  const result = await element.boundingBox()
  if (!result) throw new Error('The element is not visible')
  return { ...result, right: result.x + result.width, bottom: result.y + result.height }
}

async function expectInViewport(element: Locator) {
  // Allows for edges at fractions of a pixel.
  await expect(element).toBeInViewport({ ratio: 0.99 })
}

/** Is at the point of its centre, so nothing covers it. */
async function expectOnTop(element: Locator) {
  const onTop = await element.evaluate((node) => {
    const { x, y, width, height } = node.getBoundingClientRect()
    return node.contains(document.elementFromPoint(x + width / 2, y + height / 2))
  })
  expect(onTop).toBe(true)
}

const scrollTop = (body: Locator) => body.evaluate((element) => element.scrollTop)

for (const size of viewports) {
  test.describe(`at ${size.width}x${size.height}`, () => {
    test.use({ viewport: size })

    test('scrolls a long confirmation between its close button and its actions', async ({
      page,
    }) => {
      const dialog = await open(page, 'Long confirmation', 'alertdialog')
      const body = dialog.locator('[data-slot=confirm-dialog-body]')
      const controls = ['Cancel', 'Remove', 'Close'].map((name) => button(dialog, name))
      const checkControls = async () => {
        await expectInViewport(dialog)
        for (const control of controls) {
          await expectInViewport(control)
          await expectOnTop(control)
          await control.click({ trial: true })
        }
      }
      await expect(body).toBeFocused()
      await checkControls()
      const before = await Promise.all(controls.map(box))
      await dialog.getByText('Last line').scrollIntoViewIfNeeded()
      expect(await scrollTop(body)).toBeGreaterThan(0)
      await expect(dialog.getByText('Last line')).toBeInViewport()
      await expectOnTop(dialog.getByText('Last line'))
      await checkControls()
      expect(await Promise.all(controls.map(box))).toEqual(before)
    })

    for (const side of ['top', 'right', 'bottom', 'left']) {
      test(`scrolls a long ${side} sheet beneath its close button`, async ({ page }) => {
        const sheet = await open(page, `Long ${side}`, 'dialog')
        const body = sheet.locator('[data-slot=sheet-body]')
        const close = button(sheet, 'Close')
        await expect(body).toBeFocused()
        await expectInViewport(sheet)
        await expectInViewport(close)
        await expectOnTop(close)
        const before = await box(close)

        await button(sheet, 'Done').scrollIntoViewIfNeeded()
        expect(await scrollTop(body)).toBeGreaterThan(0)
        await expect(sheet.getByText('Last line')).toBeInViewport()
        await expectInViewport(button(sheet, 'Done'))
        await expectOnTop(button(sheet, 'Done'))
        expect(await box(close)).toEqual(before)
        await expectOnTop(close)
        await close.click()
        await expect(sheet).toHaveCount(0)
      })
    }
  })
}

test('closes a confirmation with Escape, not with a click outside, and returns the focus', async ({
  page,
}) => {
  const dialog = await open(page, 'Short confirmation', 'alertdialog')
  await page.mouse.click(5, 5)
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(button(page, 'Short confirmation')).toBeFocused()
})

for (const theme of ['webtui', 'flat'])
  test(`keeps a long title clear of the close button in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    for (const [name, role] of [
      ['Short confirmation', 'alertdialog'],
      ['Short right', 'dialog'],
      ['Flush', 'dialog'],
    ] as const) {
      const popup = await open(page, name, role)
      await page.evaluate((value) => {
        document.documentElement.dataset.fxTheme = value
      }, theme)
      // The box of the text itself, without padding.
      const textRight = await popup.getByRole('heading').evaluate((heading) => {
        const range = document.createRange()
        range.selectNodeContents(heading)
        return range.getBoundingClientRect().right
      })
      expect(textRight, name).toBeLessThanOrEqual((await box(button(popup, 'Close'))).x)
    }
  })

test('scrolls a confirmation with the keyboard, also after visiting the actions', async ({
  page,
}) => {
  const dialog = await open(page, 'Long confirmation', 'alertdialog')
  const body = dialog.locator('[data-slot=confirm-dialog-body]')
  await page.keyboard.press('End')
  await expect(dialog.getByText('Last line')).toBeInViewport()

  await button(dialog, 'Cancel').focus()
  await expect(body).toHaveAttribute('tabindex', '0')
  await page.keyboard.press('Shift+Tab')
  await expect(body).toBeFocused()
  await page.keyboard.press('Home')
  await expect.poll(() => scrollTop(body)).toBe(0)
})

test('scrolls a sheet with the keyboard, also after visiting the close button', async ({
  page,
}) => {
  const sheet = await open(page, 'Long right', 'dialog')
  const body = sheet.locator('[data-slot=sheet-body]')
  await page.keyboard.press('End')
  await expect(sheet.getByText('Last line')).toBeInViewport()
  await expect(body).toHaveAttribute('tabindex', '0')
  await button(sheet, 'Close').focus()
  await body.focus()
  await page.keyboard.press('Home')
  await expect.poll(() => scrollTop(body)).toBe(0)
})

test('puts a sheet in the tab order while its content has grown too tall', async ({ page }) => {
  const sheet = await open(page, 'Growing', 'dialog')
  const body = sheet.locator('[data-slot=sheet-body]')
  await expect(body).toHaveAttribute('tabindex', '-1')
  await button(sheet, 'Add rows').click()
  await expect(body).toHaveAttribute('tabindex', '0')
  await button(sheet, 'Remove rows').click()
  await expect(body).toHaveAttribute('tabindex', '-1')
})

test('shows an error that appears at the end of a confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 400 })
  const dialog = await open(page, 'Long confirmation', 'alertdialog')
  await button(dialog, 'Remove').click()
  await expect(dialog.getByRole('alert')).toBeInViewport()
  await button(dialog, 'Remove').click()
  await expect(page.getByRole('status', { name: 'Long confirmation result' })).toHaveText(
    'Confirmed',
  )
})

test('keeps a short popup out of the tab order and as tall as its content', async ({ page }) => {
  const dialog = await open(page, 'Short confirmation', 'alertdialog')
  const body = dialog.locator('[data-slot=confirm-dialog-body]')
  await expect(body).toHaveAttribute('tabindex', '-1')
  await expect(button(dialog, 'Cancel')).toBeFocused()
  expect((await box(dialog)).height).toBeLessThan(400)
  expect(await body.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0)
})

test('puts the footer of a short side sheet at its bottom', async ({ page }) => {
  for (const side of ['left', 'right']) {
    const sheet = await open(page, `Short ${side}`, 'dialog')
    const { bottom } = await box(sheet)
    expect(bottom - (await box(button(sheet, 'Done'))).bottom).toBeCloseTo(12, 0)
  }
})

test('lets flush content reach the edges of the sheet', async ({ page }) => {
  const sheet = await open(page, 'Flush', 'dialog')
  const outer = await box(sheet)
  const body = await box(sheet.locator('[data-slot=sheet-body]'))
  expect(body.x).toBeCloseTo(outer.x, 0)
  expect(body.right).toBeCloseTo(outer.right, 0)
  expect(body.bottom).toBeCloseTo(outer.bottom, 0)
})

test('moves through a toggle group with the arrow keys', async ({ page }) => {
  await page.goto('/overlays.html')
  const group = page.getByRole('group', { name: 'Alignment' })
  await button(group, 'left').focus()
  await page.keyboard.press('ArrowRight')
  await expect(button(group, 'centre')).toBeFocused()
  await expect(button(group, 'left')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Space')
  await expect(button(group, 'centre')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(group, 'left')).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(button(group, 'left')).toBeFocused()

  const background = (name: string) =>
    button(group, name).evaluate((element) => getComputedStyle(element).backgroundColor)
  await expect.poll(() => background('centre')).not.toBe(await background('right'))
})

const toastNamed = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true })

test('shows a toast from before the Toaster listened, until it is closed', async ({ page }) => {
  await page.goto('/overlays.html#welcome')
  const welcome = toastNamed(page, 'Welcome')
  await expect(welcome).toHaveCount(1)
  await settled(welcome)
  await expectInViewport(welcome)
  const close = button(welcome, 'Close')
  await expect(close).toHaveCSS('opacity', '1')
  await close.focus()
  await page.keyboard.press('Enter')
  await expect(welcome).toHaveCount(0)
})

test('shows a toast that closes by itself', async ({ page }) => {
  await page.goto('/overlays.html')
  await button(page, 'Save').click()
  await expect(toastNamed(page, 'Saved')).toBeVisible()
  await expect(toastNamed(page, 'Saved')).toHaveCount(0)
})

for (const width of [1280, 375]) {
  test(`wraps long text and swipes a toast away at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 })
    await page.goto('/overlays.html')
    // At 375px the toasts are on top of the buttons.
    await button(page, 'Fail').press('Enter')
    const failed = toastNamed(page, 'Failed')
    await expect(failed).toBeVisible()
    await settled(failed)
    await expectInViewport(failed)
    const text = failed.getByText('xxx')
    expect(await text.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0)
    expect((await box(text)).right).toBeLessThanOrEqual((await box(button(failed, 'Close'))).x)

    const { x, y } = await box(text)
    await page.mouse.move(x + 20, y + 10)
    await page.mouse.down()
    await page.mouse.move(x + 60, y + 10, { steps: 4 })
    await expect(failed).toHaveAttribute('data-swiping')
    expect((await box(text)).x).toBeGreaterThan(x + 20)
    await page.mouse.move(x + 160, y + 10, { steps: 4 })
    await page.mouse.up()
    await expect(failed).toHaveCount(0)
  })
}

test('puts a long action below the text of a toast, and a short one beside it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto('/overlays.html')
  await button(page, 'Actions').press('Enter')

  const short = toastNamed(page, 'Short label')
  await settled(short)
  const undo = await box(button(short, 'Undo'))
  const shortText = await box(short.locator('[data-slot=toast-content]'))
  expect(undo.x).toBeGreaterThanOrEqual(shortText.right)
  expect(undo.y).toBeLessThan(shortText.bottom)
  expect(undo.height).toBeCloseTo(24, 0)

  const long = toastNamed(page, 'Long label')
  await settled(long)
  const restore = button(long, 'Restore the previous version and reopen the file')
  const action = await box(restore)
  const longText = await box(long.locator('[data-slot=toast-content]'))
  expect(longText.width).toBeGreaterThanOrEqual(160)
  expect(action.y).toBeGreaterThanOrEqual(longText.bottom)
  expect(action.right).toBeLessThanOrEqual((await box(long)).right)
  // The label wraps inside the button.
  expect(action.height).toBeGreaterThan(undo.height)
  expect(await restore.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0)
  await expectInViewport(restore)
  await restore.click()
  await expect(long).toHaveCount(0)
})

for (const { width, height } of [
  { width: 375, height: 320 },
  { width: 900, height: 300 },
]) {
  test(`scrolls a stack of toasts taller than ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/overlays.html')
    await button(page, 'Stack').press('Enter')
    const toasts = [1, 2, 3].map((number) => toastNamed(page, `Export ${number} failed`))
    const [oldest, , newest] = toasts as [Locator, Locator, Locator]
    await settled(newest)
    await expectInViewport(newest)

    const { x, y } = await box(newest)
    await page.mouse.move(x + 20, y + 20)
    await page.mouse.wheel(0, 1000)
    await expectInViewport(oldest)
    // Reachable with the keyboard too.
    for (const item of [newest, oldest]) {
      await button(item, 'Retry').focus()
      await expectInViewport(button(item, 'Retry'))
      await expectOnTop(button(item, 'Retry'))
    }
    for (const item of toasts) {
      await button(item, 'Close').click()
      await expect(item).toHaveCount(0)
    }
  })
}

for (const [width, side] of [
  [1280, 'bottom'],
  [375, 'top'],
] as const) {
  test(`keeps few toasts at the ${side} of the screen at ${width}px, without scrolling`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 })
    await page.goto('/overlays.html')
    await button(page, 'Fail').press('Enter')
    const failed = toastNamed(page, 'Failed')
    await settled(failed)
    const edges = await box(failed)
    expect(side === 'top' ? edges.y : 700 - edges.bottom).toBeCloseTo(16, 0)
    const viewport = page.locator('[data-slot=toast-viewport]')
    const [scrollable, bar] = await viewport.evaluate((element) => [
      element.scrollHeight - element.clientHeight,
      element.offsetWidth - element.clientWidth,
    ])
    expect(scrollable).toBe(0)
    expect(bar).toBe(0)
  })
}

test('keeps a toast usable above an open dialog', async ({ page }) => {
  await page.goto('/overlays.html')
  await button(page, 'Dialog').click()
  const dialog = page.getByRole('dialog', { name: 'Dialog' })
  await button(dialog, 'Remove').click()
  const removed = toastNamed(page, 'Removed')
  await expect(removed).toBeVisible()
  await button(removed, 'Undo').click()
  await expect(removed).toHaveCount(0)
  await expect(dialog).toBeVisible()
})

/** Moves the mouse to the centre of an element, over everything on the way. */
async function moveOnto(page: Page, element: Locator) {
  const { x, y, width, height } = await box(element)
  await page.mouse.move(x + width / 2, y + height / 2, { steps: 12 })
}

test('chooses an item of a submenu with the mouse', async ({ page }) => {
  await page.goto('/overlays.html')
  await button(page, 'Plant').click()
  const trigger = page.getByRole('menuitem', { name: 'Move to' })
  await settled(page.locator('[data-slot=dropdown-menu-content]'))
  await moveOnto(page, trigger)
  const submenu = page.locator('[data-slot=dropdown-menu-sub-content]')
  await expect(submenu).toBeVisible()
  await settled(submenu)
  await expectOnTop(trigger)

  const item = submenu.getByRole('menuitem', { name: 'Kitchen' })
  await moveOnto(page, item)
  await expect(item).toHaveAttribute('data-highlighted')
  await page.mouse.down()
  await page.mouse.up()
  await expect(page.getByRole('status', { name: 'Chosen' })).toHaveText('Kitchen')
  await expect(page.getByRole('menuitem')).toHaveCount(0)
})

async function openCare(page: Page) {
  await page.goto('/overlays.html')
  await button(page, 'Care').click()
  const popover = page.locator('[data-slot=popover-content]')
  await expect(popover).toBeVisible()
  await settled(popover)
  return { popover, log: page.locator('#care-log') }
}

test('keeps a tooltip in a popover open, and what is around it clickable', async ({ page }) => {
  const { popover, log } = await openCare(page)
  const trigger = button(popover, 'Mist')
  await moveOnto(page, trigger)
  const tooltip = page.locator('[data-slot=tooltip-content]')
  await expect(tooltip).toBeVisible()
  await settled(tooltip)
  await expectOnTop(trigger)
  await expectOnTop(button(popover, 'Feed'))
  const { x, y } = await box(trigger)
  await page.mouse.move(x + 8, y + 8, { steps: 8 })
  await expect(tooltip).toBeVisible()
  await expect(log).toHaveText('tooltip opens')

  await page.mouse.down()
  await page.mouse.up()
  await expect(log).toContainText('mist')
  await button(popover, 'Feed').click()
  await expect(log).toContainText('feed')
  await expect(popover).toBeVisible()
})

test('opens a usable dialog from a popover', async ({ page }) => {
  const { popover, log } = await openCare(page)
  await button(popover, 'Repot').click()
  const dialog = page.getByRole('dialog', { name: 'Choose a pot' })
  await expect(dialog).toBeVisible()
  await settled(dialog)
  await button(dialog, 'Clay').click()
  await expect(log).toHaveText('clay')
  await button(dialog, 'Close').click()
  await expect(dialog).toHaveCount(0)
  await expect(popover).toBeVisible()
})

test('puts a popover at its anchor, and without one at its trigger', async ({ page }) => {
  await page.goto('/overlays.html')
  const trigger = button(page, 'Edit')
  const popover = page.locator('[data-slot=popover-content]')
  const expectAt = (element: Locator) =>
    expect(async () => {
      const [at, popup] = [await box(element), await box(popover)]
      expect(Math.abs(at.x + at.width / 2 - (popup.x + popup.width / 2))).toBeLessThan(2)
      const gap = Math.min(Math.abs(popup.y - at.bottom), Math.abs(at.y - popup.bottom))
      // The arrow is between the two.
      expect(Math.abs(gap - 8)).toBeLessThan(2)
    }).toPass({ timeout: 5000 })

  await trigger.click()
  await expect(popover).toBeVisible()
  await settled(popover)
  await expectAt(page.locator('#plant-name'))
  await button(popover, 'Leave the name').click()
  await expectAt(trigger)
})

test('copies with the function of the page, within the click', async ({ page }) => {
  await page.goto('/overlays.html')
  await page.locator('#copies').getByRole('button').click()
  await expect(page.getByRole('status', { name: 'Copied text' })).toHaveText('fern')
  await expect(button(page, 'Copied')).toBeVisible()
})
