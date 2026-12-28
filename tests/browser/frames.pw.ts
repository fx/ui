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
    Promise.allSettled(element.getAnimations({ subtree: true }).map(({ finished }) => finished)),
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
  for (const name of [
    'clear',
    'cut',
    'scrolled',
    'borderless',
    'second',
    'ellipsis',
    'header',
    'clamped',
    'limited',
    'fill',
  ]) {
    await expectInside(page.getByTestId(name))
  }
})

test('covers the line behind the title with the colour of the panel', async ({
  page,
  browserName,
}) => {
  for (const name of ['short', 'tone', 'surface', 'dark']) {
    const title = titleOf(page.getByTestId(name))
    await title.scrollIntoViewIfNeeded()
    await expectOnFrame(page.getByTestId(name))
    const cover = await title.evaluate((node) => getComputedStyle(node).backgroundColor)
    await expect(page.getByTestId(name)).toHaveCSS('background-color', cover)
    // The pictures of WebKit need an inline style, which the policy of the page refuses.
    if (browserName === 'webkit') continue
    const at = await box(title)
    const row = async (x: number) => {
      // What is above the line, the line itself, and the panel below it.
      const picture = await page.screenshot({
        clip: { x: Math.round(x), y: Math.round(at.y + at.height / 2) - 4, width: 2, height: 12 },
      })
      return page.evaluate(async (source) => {
        const image = await createImageBitmap(
          new Blob([Uint8Array.from(atob(source), (part) => part.charCodeAt(0))]),
        )
        const canvas = new OffscreenCanvas(2, 12)
        const context = canvas.getContext('2d')
        context?.drawImage(image, 0, 0)
        const pixels = context?.getImageData(0, 0, 2, 12).data ?? new Uint8ClampedArray()
        const pixel = (y: number) => [...pixels.slice(y * 8, y * 8 + 3)].join()
        return { above: pixel(0), line: pixel(4), panel: pixel(10) }
      }, picture.toString('base64'))
    }
    const beside = await row(at.right + 20)
    expect(beside.line, name).not.toBe(beside.panel)
    // Between the end of the text and the line.
    const behind = await row(at.right - 3)
    expect(behind, name).toEqual({
      above: beside.panel,
      line: beside.panel,
      panel: beside.panel,
    })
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

test('takes a title into the flow while its header has a colour of its own', async ({ page }) => {
  const dialog = await openWindow(page, 'Rename')
  const header = dialog.locator('[data-frame-header]')
  await expectOnFrame(dialog)
  await header.evaluate((node) => {
    node.style.backgroundColor = 'rgb(200, 220, 240)'
  })
  await expectInside(dialog)
  await header.evaluate((node) => {
    node.style.backgroundColor = ''
  })
  await expectOnFrame(dialog)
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
      observer.observe(document.body, { subtree: true, attributeFilter: ['data-on-frame'] })
      for (let frame = 0; frame < 6; frame++) await new Promise(requestAnimationFrame)
      observer.disconnect()
      return seen
    })
    expect(changes, `at ${width}`).toEqual([])
    const flow = (await titleOf(card).getAttribute('data-on-frame')) === null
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

test('follows a sheet that changes its side, and keeps every row reachable', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 })
  const sheet = await openWindow(page, 'Beds')
  await button(sheet, 'More rows').click()
  await button(sheet, 'bottom').click()
  await sheet.evaluate((element) =>
    Promise.allSettled(element.getAnimations().map(({ finished }) => finished)),
  )
  await expectInside(sheet)
  const last = sheet.getByText('Row 60')
  await last.scrollIntoViewIfNeeded()
  await expect(last).toBeInViewport({ ratio: 1 })
  await button(sheet, 'Fewer rows').click()
  await expectOnFrame(sheet)
  await button(sheet, 'right').click()
  await expectInside(sheet)
  expect((await box(titleOf(sheet))).y).toBeGreaterThan(5)
})

test('leaves titles inside and lets windows scroll without measurements', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, 'ResizeObserver'))
  await page.reload()
  await page.setViewportSize({ width: 800, height: 500 })
  await expectInside(page.getByTestId('short'))
  const dialog = await openWindow(page, 'Rename')
  await button(dialog, 'More rows').click()
  await expectInside(dialog)
  await dialog.getByText('Row 60').scrollIntoViewIfNeeded()
  await expect(dialog.getByText('Row 60')).toBeInViewport({ ratio: 1 })
})

test('has titles on their frames when they first appear', async ({ page }) => {
  const first = await page.evaluate(async () => {
    const more = [...document.querySelectorAll('button')].find(
      ({ textContent }) => textContent === '10 cards',
    )
    more?.click()
    await new Promise(requestAnimationFrame)
    return document.querySelectorAll('[data-testid=many] [data-on-frame]').length
  })
  expect(first).toBe(10)
})

test('measures again when only the look of the frame changes', async ({ page }) => {
  const card = page.getByTestId('short')
  await expectOnFrame(card)
  await card.evaluate((element) => {
    element.style.backgroundColor = 'transparent'
  })
  await expectInside(card)
  await card.evaluate((element) => element.style.removeProperty('background-color'))
  await expectOnFrame(card)
  await card.evaluate((element) => element.classList.add('bg-transparent'))
  await expectInside(card)
})

test('keeps a title on its frame wherever the box around it is scrolled', async ({ page }) => {
  const [box, card] = [page.getByTestId('scroller'), page.getByTestId('below')]
  await expectOnFrame(card)
  // Past the upper edge of the box, with a new measurement there.
  for (const top of [170, 0]) {
    const scrolled = await box.evaluate((element, value) => {
      element.scrollTop = value
      return element.scrollTop
    }, top)
    expect(scrolled).toBe(top)
    await card.evaluate((element) => element.classList.toggle('py-8'))
    await measured(page)
    await expect(titleOf(card)).toHaveAttribute('data-on-frame')
    await expectOnFrame(card)
  }
})

test('separates each level of nested panels in flat', async ({ page }) => {
  await setTheme(page, 'flat')
  const look = (name: string) =>
    page.getByTestId(name).evaluate((element) => {
      const { backgroundColor, borderTopColor } = getComputedStyle(element)
      return { fill: backgroundColor, edge: !/\/ 0\)|, 0\)$/.test(borderTopColor) }
    })
  const [first, second, third, fourth] = [
    await look('first'),
    await look('level-2'),
    await look('level-3'),
    await look('level-4'),
  ]
  expect(first.edge).toBe(false)
  expect(second.edge).toBe(false)
  expect(second.fill).not.toBe(first.fill)
  expect(third).toEqual({ fill: second.fill, edge: true })
  expect(fourth).toEqual(third)
})

test('lays out the page a fixed number of times for any number of titles', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Only Chromium counts its layouts.')
  const session = await page.context().newCDPSession(page)
  await session.send('Performance.enable')
  const layouts = async () => {
    const { metrics } = await session.send('Performance.getMetrics')
    return metrics.find(({ name }) => name === 'LayoutCount')?.value ?? expect.fail()
  }
  const many = page.getByTestId('many')
  const counts: number[] = []
  for (const count of [10, 200]) {
    await button(page, `${count} cards`).click()
    await measured(page)
    const before = await layouts()
    // Puts every title into the flow.
    await many.evaluate((element) => {
      element.style.width = '180px'
    })
    await measured(page)
    await expect(many.locator('[data-on-frame]')).toHaveCount(0)
    await many.evaluate((element) => element.style.removeProperty('width'))
    await measured(page)
    await expect(many.locator('[data-on-frame]')).toHaveCount(count)
    counts.push((await layouts()) - before)
  }
  const [few, all] = counts
  expect(all).toBeLessThanOrEqual((few ?? 0) + 4)
  expect(all).toBeLessThan(40)
})

/** What the close button of a popup covers: texts, line by line, and fields. */
const underClose = async (popup: Locator, close: Locator) =>
  close.evaluate(
    (button, root) => {
      const target = button.getBoundingClientRect()
      const hits: string[] = []
      const check = (rects: Iterable<DOMRect>, name: string) => {
        for (const rect of rects) {
          const width = Math.min(rect.right, target.right) - Math.max(rect.left, target.left)
          const height = Math.min(rect.bottom, target.bottom) - Math.max(rect.top, target.top)
          if (width > 0.5 && height > 0.5) hits.push(name)
        }
      }
      const texts = document.createTreeWalker(root as Element, NodeFilter.SHOW_TEXT)
      while (texts.nextNode()) {
        if (button.contains(texts.currentNode)) continue
        const range = document.createRange()
        range.selectNodeContents(texts.currentNode)
        check(range.getClientRects(), texts.currentNode.textContent ?? '')
      }
      for (const field of (root as Element).querySelectorAll('input:not([type=hidden])')) {
        // With its outline.
        const { left, top, width, height } = field.getBoundingClientRect()
        check([new DOMRect(left - 3, top - 3, width + 6, height + 6)], 'field')
      }
      return hits
    },
    await popup.elementHandle(),
  )

for (const pointer of ['fine', 'coarse']) {
  for (const [direction, theme] of [
    ['ltr', 'webtui'],
    ['ltr', 'flat'],
    ['rtl', 'webtui'],
    ['rtl', 'flat'],
  ] as const) {
    test(`keeps text clear of the close button for a ${pointer} pointer in ${direction} in ${theme}`, async ({
      browser,
      browserName,
    }) => {
      const coarse = pointer === 'coarse'
      test.skip(coarse && browserName === 'firefox', 'Firefox cannot emulate a coarse pointer.')
      const context = await browser.newContext({
        viewport: { width: 360, height: 300 },
        reducedMotion: 'reduce',
        ...(coarse && { isMobile: true, hasTouch: true }),
      })
      const page = await context.newPage()
      await page.goto('/frames.html')
      await page.evaluate((dir) => {
        document.documentElement.dir = dir
      }, direction)
      if (coarse) {
        expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)
      }
      const size = coarse ? 40 : 24
      const expectClear = async (popup: Locator, name: string) => {
        const close = button(popup, 'Close')
        const [target, outer] = [await box(close), await box(popup)]
        expect(target.width, name).toBeCloseTo(size, 0)
        const inset = direction === 'ltr' ? outer.right - target.right : target.x - outer.x
        expect(inset, name).toBeLessThan(10)
        expect(outer.bottom - target.bottom, name).toBeGreaterThan(5)
        expect(await underClose(popup, close), name).toEqual([])
        // A low window scrolls, and does not squeeze its header.
        for (const header of await popup.locator('[data-frame-header]').all()) {
          expect(await header.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0)
        }
        return target
      }
      await setTheme(page, theme)
      for (const name of [
        'Long dialog',
        'Short dialog',
        'Described dialog',
        'Untitled dialog',
        'Hidden title dialog',
        'Long right sheet',
        'Long bottom sheet',
        'Short sheet',
        'Footer dialog',
        'Flush right sheet',
        'Flush bottom sheet',
        'Flush right padded',
        'Flush bottom padded',
        'Flush title sheet',
      ]) {
        const popup = await openWindow(page, name)
        await measured(page)
        await expectClear(popup, `${name} in ${theme}`)
        // Content scrolls beneath it, so it has the opaque colour of the popup.
        const colour = await popup.evaluate((node) => getComputedStyle(node).backgroundColor)
        expect(colour, name).not.toMatch(/^(rgba|transparent)|\//)
        await expect(button(popup, 'Close'), name).toHaveCSS('background-color', colour)
        await page.keyboard.press('Escape')
        await expect(popup).toHaveCount(0)
      }
      for (const name of ['Long toast', 'Short toast']) {
        await button(page, name).click()
        const popup = page.locator('[data-slot=toast]')
        await expect(popup).toBeVisible()
        await measured(page)
        await expectClear(popup, `${name} in ${theme}`)
        await button(popup, 'Close').click()
        await expect(popup).toHaveCount(0)
      }
      // The room stays while the button is away.
      const form = await openWindow(page, 'Long form')
      const lines = async (popup: Locator) => {
        const { width, height } = await box(titleOf(popup))
        return { width, height }
      }
      await expectClear(form, 'Long form')
      const before = await lines(form)
      await form.locator('button[type=submit]').click()
      await expect(button(form, 'Close')).toHaveCount(0)
      expect(await lines(form)).toEqual(before)

      await page.goto('/frames.html')
      await setTheme(page, theme)
      await page.evaluate((dir) => {
        document.documentElement.dir = dir
      }, direction)
      await button(page, 'Long question').click()
      const question = page.getByRole('alertdialog')
      await expect(question).toBeVisible()
      await measured(page)
      await expectClear(question, 'Long question')
      const asked = await lines(question)
      await question.locator('[data-slot=confirm-dialog-confirm]').click()
      await expect(button(question, 'Close')).toHaveCount(0)
      expect(await lines(question)).toEqual(asked)
      await context.close()
    })
  }
}
