import { expect, type Locator, type Page } from '@playwright/test'
import { themeNames } from '../../src/tokens/themes'
import { test } from './fixtures'

const viewport = { width: 900, height: 600 }

test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } })

interface Address {
  kind: string
  left?: number
  top?: number
  width?: number
  items?: 'short' | 'long' | 'many'
  dir?: 'rtl'
  class?: string
  search?: string
}

const trigger = (page: Page) =>
  page.getByRole('main').locator('[aria-haspopup], [data-slot=combobox-input]').first()
const popup = (page: Page) =>
  page.locator('[data-slot$=-content]').and(page.locator('[data-side]')).first()
const options = (page: Page) =>
  page.locator('[role=option], [role=menuitem], [role=menuitemcheckbox]').filter({ visible: true })

async function visit(page: Page, { kind, ...rest }: Address, theme = 'webtui', mode = 'light') {
  const query = new URLSearchParams({ kind })
  for (const [name, value] of Object.entries(rest)) query.set(name, String(value))
  await page.goto(`/lists.html?${query}`)
  await page.evaluate(
    ([name, scheme]) => {
      document.documentElement.dataset.fxTheme = name
      document.documentElement.style.colorScheme = scheme
    },
    [theme, mode] as const,
  )
}

/** Waits until every open popup is in its place, and nothing scales or fades. */
const settled = (page: Page) =>
  page.waitForFunction(
    () =>
      !document.querySelector('[data-starting-style], [data-ending-style]') &&
      document.getAnimations().every(({ playState }) => playState !== 'running') &&
      [...document.querySelectorAll<HTMLElement>('[data-open][data-side]')].every(
        (part) => part.style.opacity !== '0',
      ),
  )

async function open(page: Page, address: Address, theme?: string, mode?: string) {
  await visit(page, address, theme, mode)
  await trigger(page).click()
  await expect(popup(page)).toBeVisible()
  await settled(page)
}

interface Part {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  joined: string | undefined
  /** From the top left corner, clockwise. */
  corners: number[]
  /** Colours of the edges from the top, clockwise. */
  edges: string[]
  widths: string[]
}

/** The box that the list belongs to, and the list, at the same moment. */
async function measure(page: Page): Promise<{ box: Part; list: Part }> {
  await settled(page)
  return page.evaluate(() => {
    const read = (element: Element | null | undefined) => {
      if (!(element instanceof HTMLElement)) throw new Error('Not on the page')
      const { left, right, top, bottom, width } = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      return {
        left,
        right,
        top,
        bottom,
        width,
        joined: element.dataset.joined,
        corners: [
          style.borderTopLeftRadius,
          style.borderTopRightRadius,
          style.borderBottomRightRadius,
          style.borderBottomLeftRadius,
        ].map(Number.parseFloat),
        edges: [
          style.borderTopColor,
          style.borderRightColor,
          style.borderBottomColor,
          style.borderLeftColor,
        ],
        widths: [
          style.borderTopWidth,
          style.borderRightWidth,
          style.borderBottomWidth,
          style.borderLeftWidth,
        ],
      }
    }
    const control = document.querySelector('main [aria-haspopup], main [data-slot=combobox-input]')
    return {
      box: read(control?.closest('[data-slot=combobox-anchor]') ?? control),
      list: read(document.querySelector('[data-slot$=-content][data-side]')),
    }
  })
}

const round = (part: Part) => part.corners.map((corner) => corner > 0)

/** The two share the line between them, their start edge and one colour. */
async function expectJoined(page: Page, side: 'top' | 'bottom', start: 'left' | 'right' = 'left') {
  await expect(async () => {
    const { box, list } = await measure(page)
    expect([box.joined, list.joined]).toEqual([side, side])
    expect(Math.abs(list[start] - box[start])).toBeLessThanOrEqual(0.5)
    const overlap = side === 'bottom' ? box.bottom - list.top : list.bottom - box.top
    expect(Math.abs(overlap - 1)).toBeLessThanOrEqual(0.5)
    expect(list.widths).toEqual(['1px', '1px', '1px', '1px'])
    expect(new Set([...list.edges, ...box.edges]).size).toBe(1)
  }).toPass({ timeout: 3000 })
  return measure(page)
}

/** The list has a complete outline of its own, and all of it is on the screen. */
async function expectApart(page: Page, theme: string) {
  await expect(async () => {
    const { box, list } = await measure(page)
    expect([box.joined, list.joined]).toEqual([undefined, undefined])
    expect(list.widths).toEqual(['1px', '1px', '1px', '1px'])
    expect(new Set(list.edges).size).toBe(1)
    expect(round(list)).toEqual(Array(4).fill(theme === 'flat'))
    expect(round(box)).toEqual(Array(4).fill(theme === 'flat'))
  }).toPass({ timeout: 3000 })
  const { box, list } = await measure(page)
  const screen = page.viewportSize() ?? viewport
  expect(list.left).toBeGreaterThanOrEqual(0)
  expect(list.top).toBeGreaterThanOrEqual(0)
  expect(list.right).toBeLessThanOrEqual(screen.width)
  expect(list.bottom).toBeLessThanOrEqual(screen.height)
  return { box, list }
}

/** A list below its trigger, in a place of its own. */
const expectGap = (page: Page) =>
  expect(async () => {
    const { box, list } = await measure(page)
    expect(list.top - box.bottom).toBeCloseTo(4, 0)
  }).toPass({ timeout: 3000 })

/** The list does not go back and forth between two places. */
async function expectStill(page: Page) {
  const tops = await popup(page).evaluate(async (node) => {
    const found = new Set<number>()
    for (let frame = 0; frame < 12; frame++) {
      await new Promise(requestAnimationFrame)
      found.add(node.getBoundingClientRect().top)
    }
    return found.size
  })
  expect(tops).toBe(1)
}

/** Scrolls the list to its last choice, which is then on the screen. */
async function expectReachable(page: Page) {
  const last = options(page).last()
  await last.scrollIntoViewIfNeeded()
  await expect(last).toBeInViewport({ ratio: 0.99 })
  await last.click({ trial: true })
}

const joinedKinds = [
  'menu',
  'ghost menu',
  'menu with every item',
  'select',
  'select of several',
  'combobox',
  'small combobox',
  'combobox of several',
  'dropdown',
  'small dropdown',
  'dropdown of several',
  'select without a value',
  'dropdown without a value',
]

for (const theme of themeNames) {
  for (const kind of joinedKinds) {
    test(`joins trigger and list in ${theme}: ${kind}`, async ({ page }) => {
      await open(page, { kind }, theme)
      const { box, list } = await expectJoined(page, 'bottom')
      expect(Math.abs(list.width - box.width)).toBeLessThanOrEqual(0.5)
      const flat = theme === 'flat'
      expect(round(box)).toEqual([flat, flat, false, false])
      expect(round(list)).toEqual([false, false, flat, flat])

      await page.keyboard.press('Escape')
      await expect(popup(page)).toBeHidden()
      expect(await trigger(page).evaluate((node) => node.closest('[data-joined]'))).toBeNull()
      await trigger(page).click()
      await expectJoined(page, 'bottom')
    })
  }

  for (const kind of ['menu', 'select', 'combobox', 'dropdown']) {
    test(`moves the seam of ${kind} to the top of the trigger in ${theme}`, async ({ page }) => {
      await open(page, { kind, top: 500, dir: 'rtl' }, theme)
      const { box, list } = await expectJoined(page, 'top', 'right')
      expect(Math.abs(list.left - box.left)).toBeLessThanOrEqual(0.5)
      const flat = theme === 'flat'
      expect(round(box)).toEqual([false, false, flat, flat])
      expect(round(list)).toEqual([flat, flat, false, false])
    })

    test(`gives ${kind} a complete outline in ${theme} when the screen moves it`, async ({
      page,
    }) => {
      // At the end of the screen in either direction, where a long label has no room.
      for (const address of [
        { kind, items: 'long', left: 760, width: 120 },
        { kind, items: 'long', left: 20, width: 120, dir: 'rtl' },
      ] as const) {
        await open(page, address, theme)
        const { box, list } = await expectApart(page, theme)
        expect(list.width).toBeGreaterThan(box.width)
        await expectGap(page)
        await expectStill(page)
        await expectReachable(page)
      }
    })

    test(`keeps the start edge of ${kind} in ${theme} when a long label makes it wider`, async ({
      page,
    }) => {
      const flat = theme === 'flat'
      for (const [dir, start, corners] of [
        [undefined, 'left', [false, flat, flat, flat]],
        ['rtl', 'right', [flat, false, flat, flat]],
      ] as const) {
        await open(page, { kind, items: 'long', left: 400, width: 120, ...(dir && { dir }) }, theme)
        const { box, list } = await expectJoined(page, 'bottom', start)
        expect(list.width).toBeGreaterThan(300)
        expect(list.width).toBeLessThanOrEqual(384)
        expect(round(list)).toEqual(corners)
        expect(round(box)).toEqual([flat, flat, false, false])
        await expectReachable(page)
      }
    })
  }

  for (const kind of [
    'icon',
    'icon with a hidden text',
    'icon select',
    'icon select with a hidden value',
    'icon select without its value',
    'icon dropdown',
  ]) {
    test(`opens a list apart from an ${kind} in ${theme}`, async ({ page }) => {
      await open(page, { kind }, theme)
      const { box, list } = await expectApart(page, theme)
      expect(list.top - box.bottom).toBeCloseTo(4, 0)
      expect(Math.abs(list.left - box.left)).toBeLessThanOrEqual(0.5)
    })
  }

  test(`opens a submenu with its own outline in ${theme}`, async ({ page }) => {
    await visit(page, { kind: 'menu with a submenu' }, theme)
    await trigger(page).press('Enter')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    const submenu = page.locator('[data-slot=dropdown-menu-sub-content]')
    await expect(submenu).toBeVisible()
    await expectJoined(page, 'bottom')
    await expect(submenu).not.toHaveAttribute('data-joined')
    const flat = theme === 'flat' ? '4px' : '0px'
    for (const corner of ['top-left', 'top-right', 'bottom-right', 'bottom-left'])
      await expect(submenu).toHaveCSS(`border-${corner}-radius`, flat)
    await settled(page)
    const [menu, sub] = [await popup(page).boundingBox(), await submenu.boundingBox()]
    if (!menu || !sub) throw new Error('Not visible')
    // One line between the two.
    expect(Math.abs(menu.x + menu.width - 1 - sub.x)).toBeLessThanOrEqual(0.5)
  })

  test(`keeps a popover apart in ${theme}`, async ({ page }) => {
    await open(page, { kind: 'popover' }, theme)
    const { box, list } = await expectApart(page, theme)
    expect(list.top - box.bottom).toBeCloseTo(8, 0)
    expect(Math.abs(list.left + list.right - box.left - box.right)).toBeLessThanOrEqual(2)
    // The arrow is in the gap, and its two outer edges continue the edge of the popup.
    const arrow = page.locator('[data-slot=popover-arrow]')
    const point = (await arrow.boundingBox()) ?? expect.fail()
    expect(point.y).toBeGreaterThan(box.bottom)
    expect(point.y).toBeLessThan(list.top)
    await expect(arrow).toHaveCSS('border-top-color', list.edges[0] ?? '')
    await expect(arrow).toHaveCSS('border-left-color', list.edges[0] ?? '')
  })
}

test('joins at a trigger between two pixels', async ({ page }) => {
  for (const kind of ['menu', 'select', 'combobox', 'dropdown']) {
    await open(page, { kind, left: 200.4, top: 100.6, width: 240.3 })
    const { box, list } = await expectJoined(page, 'bottom')
    expect(Math.abs(list.right - box.right)).toBeLessThanOrEqual(0.5)
  }
})

test('is as wide as a narrow trigger if the options fit', async ({ page }) => {
  for (const [kind, width] of [
    ['menu', 90],
    ['select', 100],
    ['combobox', 110],
    ['dropdown', 200],
  ] as const) {
    await open(page, { kind, width })
    const { box, list } = await expectJoined(page, 'bottom')
    expect(Math.abs(list.width - box.width)).toBeLessThanOrEqual(0.5)
  }
})

test('joins the filters of a list of items', async ({ page }) => {
  await open(page, { kind: 'filter' })
  await expectJoined(page, 'bottom')
  await open(page, { kind: 'filter', search: 'true' })
  await expectJoined(page, 'bottom')
})

test('follows a trigger whose text changes while the list is open', async ({ page }) => {
  await open(page, { kind: 'select as wide as its values' })
  const before = await expectJoined(page, 'bottom')
  for (const option of await options(page).all()) await option.click()
  await expect(async () => {
    const { box, list } = await measure(page)
    expect(box.width).toBeGreaterThan(before.box.width + 20)
    expect(Math.abs(list.width - box.width)).toBeLessThanOrEqual(0.5)
  }).toPass({ timeout: 3000 })
  await expectJoined(page, 'bottom')
})

test('follows a screen that changes while the list is open', async ({ page }) => {
  await open(page, { kind: 'select', items: 'long', left: 300, width: 120 }, 'flat')
  await expectJoined(page, 'bottom')
  await page.setViewportSize({ width: 500, height: 600 })
  await expectApart(page, 'flat')
  await expectGap(page)
  await page.setViewportSize(viewport)
  await expectJoined(page, 'bottom')
})

for (const [kind, expected] of [
  ['centred select', (box: Part, list: Part) => list.left + list.right - box.left - box.right],
  ['select at its end', (box: Part, list: Part) => list.right - box.right],
  ['select above', (box: Part, list: Part) => list.left - box.left],
] as const) {
  for (const width of ['narrow', 'wide']) {
    test(`leaves the place of a ${kind} to the page: ${width}`, async ({ page }) => {
      await open(page, { kind, class: width, left: 300, top: 300 }, 'flat')
      const { box, list } = await expectApart(page, 'flat')
      expect(Math.abs(expected(box, list))).toBeLessThanOrEqual(1)
      expect(list.width).toBe(width === 'narrow' ? 128 : 384)
      if (kind === 'select above') expect(box.top - list.bottom).toBeCloseTo(4, 0)
      else expect(list.top - box.bottom).toBeCloseTo(4, 0)
    })
  }
}

test('opens an item-aligned select over its trigger', async ({ page }) => {
  await open(page, { kind: 'item-aligned select', top: 250 }, 'flat')
  const { box, list } = await expectApart(page, 'flat')
  expect(list.top).toBeLessThan(box.top)
  expect(list.bottom).toBeGreaterThan(box.bottom)
})

test('scrolls a list that is taller than the screen', async ({ page }) => {
  for (const kind of ['menu', 'select', 'combobox', 'dropdown'])
    for (const top of [20, 550]) {
      await open(page, { kind, items: 'many', top })
      await expectJoined(page, top === 20 ? 'bottom' : 'top')
      const { list } = await measure(page)
      expect(list.top).toBeGreaterThanOrEqual(0)
      expect(list.bottom).toBeLessThanOrEqual(viewport.height)
      await expectReachable(page)
    }
})

test('keeps the search field over the options that scroll', async ({ page }) => {
  await open(page, { kind: 'dropdown', items: 'many' })
  const search = page.locator('[data-slot=combobox-search]')
  const before = await search.boundingBox()
  await expectReachable(page)
  expect(await search.boundingBox()).toEqual(before)
  await expect(page.getByRole('combobox', { name: 'Search' })).toBeFocused()
  // Going up with the keyboard, the highlighted option stays below the field.
  for (let presses = 0; presses < 40; presses++) await page.keyboard.press('ArrowUp')
  const option = await page.locator('[role=option][data-highlighted]').boundingBox()
  expect(option?.y).toBeGreaterThanOrEqual((before?.y ?? 0) + (before?.height ?? 0))
})

const highlighted = (page: Page) => page.locator('[data-highlighted]')
const box = (option: Locator) => option.locator('[data-slot=option-box]')

for (const kind of [
  'select of several',
  'combobox of several',
  'dropdown of several',
  'menu with every item',
])
  test(`checks the box of a highlighted option with the keyboard: ${kind}`, async ({ page }) => {
    const [checked, name] = kind.startsWith('menu') ? ['Shade', 'Pot'] : ['Ivy', 'Rose']
    const state = kind.startsWith('menu') ? 'aria-checked' : 'aria-selected'
    await visit(page, { kind })
    await trigger(page).focus()
    await page.keyboard.press(kind.startsWith('combobox') ? 'ArrowDown' : 'Enter')
    await expect(popup(page)).toBeVisible()
    const option = options(page).filter({ hasText: name })
    await expect(async () => {
      if ((await option.getAttribute('data-highlighted')) === null)
        await page.keyboard.press('ArrowDown')
      await expect(option).toHaveAttribute('data-highlighted', '', { timeout: 200 })
    }).toPass()

    // Highlighted is not selected, and the option that is selected keeps its mark.
    await expect(option).toHaveAttribute(state, 'false')
    await expect(box(option)).toBeVisible()
    await expect(box(option).locator('svg')).toBeHidden()
    const other = options(page).filter({ hasText: checked })
    await expect(other).toHaveAttribute(state, 'true')
    await expect(box(other).locator('svg')).toBeVisible()

    await page.keyboard.press('Enter')
    await expect(option).toHaveAttribute(state, 'true')
    await expect(box(option).locator('svg')).toBeVisible()
    await expect(highlighted(page)).toHaveText(name)
    // The option is all there is: the box has no role and takes no focus.
    expect(await option.locator('[tabindex], [role], button, input').count()).toBe(0)
    await expect(box(option)).toHaveAttribute('aria-hidden', 'true')
    await page.keyboard.press('Enter')
    await expect(option).toHaveAttribute(state, 'false')
  })

/** A colour as the screen shows it. */
const painted = (element: Locator, property: 'color' | 'backgroundColor') =>
  element.evaluate((node, name) => {
    const context = document.createElement('canvas').getContext('2d')
    if (!context) throw new Error('No canvas')
    context.fillStyle = getComputedStyle(node)[name]
    context.fillRect(0, 0, 1, 1)
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)]
  }, property)

test('writes on the bar of a highlighted option in black where the host makes it light', async ({
  page,
}) => {
  await visit(page, { kind: 'menu with every item' }, 'webtui', 'dark')
  await page.evaluate(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(':root { --tx-cursor: #d4d4d4; --tx-content: #d4d4d4; --tx-danger: #e06c75 }')
    document.adoptedStyleSheets.push(sheet)
  })
  await trigger(page).press('Enter')
  const remove = page.getByRole('menuitem', { name: 'Remove' })
  const parts = [
    remove,
    remove.locator('[data-slot=dropdown-menu-shortcut]'),
    remove.locator('svg'),
  ]
  const colours = () => Promise.all(parts.map((part) => painted(part, 'color')))
  const before = await colours()
  expect(before[0]).toEqual([0xe0, 0x6c, 0x75])

  await page.keyboard.press('End')
  await expect(remove).toHaveAttribute('data-highlighted')
  expect(await painted(remove, 'backgroundColor')).toEqual([0xd4, 0xd4, 0xd4])
  expect(await colours()).toEqual(Array(3).fill([0, 0, 0]))

  await page.keyboard.press('ArrowUp')
  await expect(remove).not.toHaveAttribute('data-highlighted')
  expect(await colours()).toEqual(before)
})

test('keeps the list, its focus and its place while the theme and the mode change', async ({
  page,
}) => {
  for (const kind of ['menu', 'select', 'combobox', 'dropdown']) {
    await visit(page, { kind })
    await trigger(page).focus()
    await page.keyboard.press('ArrowDown')
    await expect(popup(page)).toBeVisible()
    await expect(async () => {
      if ((await highlighted(page).count()) === 0) await page.keyboard.press('ArrowDown')
      await expect(highlighted(page)).toHaveCount(1, { timeout: 200 })
    }).toPass()
    // The focus arrives in the list a moment after the highlight. A search field keeps it.
    if (kind === 'menu' || kind === 'select') await expect(highlighted(page)).toBeFocused()
    else await expect(page.locator('input:focus')).toHaveAttribute('role', 'combobox')
    const focus = await page.evaluateHandle(() => document.activeElement)
    const name = await highlighted(page).textContent()
    for (const [theme, mode] of [
      ['flat', 'light'],
      ['flat', 'dark'],
      ['webtui', 'dark'],
      ['webtui', 'light'],
    ] as const) {
      await page.evaluate(
        ([next, scheme]) => {
          document.documentElement.dataset.fxTheme = next
          document.documentElement.style.colorScheme = scheme
        },
        [theme, mode] as const,
      )
      const { list } = await expectJoined(page, 'bottom')
      expect(round(list)).toEqual([false, false, theme === 'flat', theme === 'flat'])
      expect(await focus.evaluate((element) => element === document.activeElement)).toBe(true)
      await expect(highlighted(page)).toHaveText(name ?? '')
    }
  }
})

test('outlines a popup that has the focus only until an option is highlighted', async ({
  page,
}) => {
  await visit(page, { kind: 'select' })
  await trigger(page).focus()
  await page.keyboard.press('Enter')
  await expect(popup(page)).toBeVisible()
  await expect(async () => {
    if ((await highlighted(page).count()) === 0) await page.keyboard.press('ArrowDown')
    await expect(highlighted(page)).toHaveCount(1, { timeout: 200 })
  }).toPass()
  await expect(popup(page)).toHaveCSS('outline-style', 'none')
  // The box of a combobox keeps the caret, and the common frame has the colour of the focus.
  await visit(page, { kind: 'combobox' })
  await trigger(page).focus()
  const control = page.locator('[data-slot=combobox-anchor]')
  await expect(control).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('ArrowDown')
  await expectJoined(page, 'bottom')
  await expect(control).toHaveCSS('outline-style', 'none')
  // An error stays on the edge of the box.
  await visit(page, { kind: 'invalid combobox' })
  const edge = await control.evaluate((node) => getComputedStyle(node).borderTopColor)
  await trigger(page).focus()
  await page.keyboard.press('ArrowDown')
  await expect(control).toHaveAttribute('data-joined', 'bottom')
  await expect(control).toHaveCSS('border-top-color', edge)
})

const outline = (element: Locator) =>
  element.evaluate((node) => {
    const { outlineStyle, outlineWidth } = getComputedStyle(node)
    return outlineStyle === 'solid' ? outlineWidth : 'none'
  })

for (const [forcedColors, field, surface] of [
  ['none', '1px', '2px'],
  ['active', '3px', '3px'],
] as const) {
  test(`shows the focus while no option is highlighted, forced colours ${forcedColors}`, async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors })
    for (const kind of ['combobox', 'combobox of several']) {
      await visit(page, { kind })
      await trigger(page).focus()
      await page.keyboard.type('nothing like this')
      await expect(page.getByText('No results found.')).toBeVisible()
      const control = page.locator('[data-slot=combobox-anchor]')
      await expect(control).toHaveAttribute('data-joined', 'bottom')
      await expect.poll(() => outline(control)).toBe(field)
    }

    await visit(page, { kind: 'popover' })
    await trigger(page).press('Enter')
    await expect(popup(page)).toBeFocused()
    await expect.poll(() => outline(popup(page))).toBe(surface)
  })
}

test('draws one edge around a tooltip and its arrow', async ({ page }) => {
  await visit(page, { kind: 'tooltip' })
  const tooltip = page.locator('[data-slot=tooltip-content]')
  await expect(tooltip).toBeVisible()
  for (const forcedColors of ['none', 'active'] as const) {
    await page.emulateMedia({ forcedColors })
    const [body, arrow] = await Promise.all(
      [tooltip, page.locator('[data-slot=tooltip-arrow]')].map((part) =>
        part.evaluate((node) => {
          const { borderBottomWidth, borderBottomStyle, borderBottomColor } = getComputedStyle(node)
          return [borderBottomWidth, borderBottomStyle, borderBottomColor]
        }),
      ),
    )
    expect(body?.slice(0, 2)).toEqual(['1px', 'solid'])
    expect(arrow).toEqual(body)
  }
})

for (const kind of ['menu with long labels', 'select', 'select of several', 'combobox', 'dropdown'])
  test(`breaks a long word in a label: ${kind}`, async ({ page }) => {
    await open(page, { kind, items: 'word' })
    const cut = await popup(page).evaluate((list) =>
      [list, ...list.querySelectorAll('*')]
        .filter((node) => node.scrollWidth > node.clientWidth && node.clientWidth > 1)
        .map((node) => node.textContent),
    )
    expect(cut).toEqual([])
    const { list } = await measure(page)
    expect(list.width).toBeLessThanOrEqual(384)
  })

for (const kind of ['menu', 'select', 'combobox', 'dropdown'])
  test(`does not join a list that the page made narrower than its trigger: ${kind}`, async ({
    page,
  }) => {
    for (const dir of [undefined, 'rtl'] as const) {
      await open(page, { kind, class: 'narrow', ...(dir && { dir }) }, 'flat')
      const { box, list } = await expectApart(page, 'flat')
      expect(list.width).toBe(128)
      expect(list.top - box.bottom).toBeCloseTo(4, 0)
      const start = dir ? 'right' : 'left'
      expect(Math.abs(list[start] - box[start])).toBeLessThanOrEqual(0.5)
    }
  })

for (const kind of ['menu', 'select', 'combobox', 'dropdown']) {
  test(`keeps the list of a trigger wider than the screen on the screen: ${kind}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 300, height: 600 })
    for (const [left, dir] of [
      [0, undefined],
      [-10, undefined],
      [-10, 'rtl'],
    ] as const)
      for (const items of ['short', 'long'] as const) {
        await open(page, { kind, items, left, width: 310, ...(dir && { dir }) })
        await expect(async () => {
          const { list } = await measure(page)
          expect(list.left).toBeCloseTo(5, 0)
          expect(list.right).toBeCloseTo(295, 0)
        }).toPass({ timeout: 3000 })
        await expectGap(page)
        await expectStill(page)
      }
  })

  test(`moves a list that the page makes narrower while it is open: ${kind}`, async ({ page }) => {
    await open(page, { kind }, 'flat')
    await expectJoined(page, 'bottom')
    await popup(page).evaluate((node) => node.classList.add('narrow'))
    await expect(async () => {
      const { box, list } = await expectApart(page, 'flat')
      expect(list.top - box.bottom).toBeCloseTo(4, 0)
    }).toPass({ timeout: 3000 })
    await popup(page).evaluate((node) => node.classList.remove('narrow'))
    await expectJoined(page, 'bottom')
  })
}

test('wraps the keys of an item that do not fit beside its label', async ({ page }) => {
  const lines = (text: string) =>
    page.getByRole('menuitem', { name: text }).evaluate((item) => {
      const label = [...item.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)
      const range = document.createRange()
      if (label) range.selectNode(label)
      return new Set([...range.getClientRects()].map((line) => line.top)).size
    })
  const keys = page.locator('[data-slot=dropdown-menu-shortcut]')
  const cut = () =>
    popup(page).evaluate((list) =>
      [list, ...list.querySelectorAll('[role=menuitem]')].some(
        (node) => node.scrollWidth > node.clientWidth,
      ),
    )
  // With room, one line each, in a list as narrow as that allows.
  await open(page, { kind: 'menu with several keys', width: 60 })
  expect(await cut()).toBe(false)
  for (const key of await keys.all()) expect(await height(key)).toBeLessThanOrEqual(18)
  expect([await lines('Save'), await lines('Cut')]).toEqual([1, 1])

  await open(page, { kind: 'menu with several keys', class: 'narrow' })
  expect(await cut()).toBe(false)
  expect(await height(keys.first())).toBeGreaterThan(18)
  expect(await height(keys.last())).toBeLessThanOrEqual(18)
  expect([await lines('Save'), await lines('Cut')]).toEqual([1, 1])

  await open(page, { kind: 'menu with short keys', class: 'tiny' })
  expect(await cut()).toBe(false)
  expect(await lines('Go')).toBe(1)
})

for (const dir of [undefined, 'rtl'] as const)
  test(`does not move a narrow list sideways for its search field, ${dir ?? 'ltr'}`, async ({
    page,
  }) => {
    await open(page, { kind: 'dropdown', class: 'narrow', ...(dir && { dir }) })
    await expect(page.locator('[data-slot=combobox-search] input')).toBeFocused()
    await page.keyboard.type('i')
    const found = await popup(page).evaluate((list) => {
      const { left, right } = list.getBoundingClientRect()
      return {
        moved: list.scrollLeft,
        hidden: list.scrollWidth - list.clientWidth,
        cut: [...list.querySelectorAll('svg, input, [role=option]')].filter((part) => {
          const box = part.getBoundingClientRect()
          return box.left < left || box.right > right
        }).length,
      }
    })
    expect(found).toEqual({ moved: 0, hidden: 0, cut: 0 })
  })

test('points and opens a submenu to the same side without a direction from the page', async ({
  page,
}) => {
  await visit(page, { kind: 'menu with a submenu', dir: 'rtl' })
  await trigger(page).press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  const submenu = page.locator('[data-slot=dropdown-menu-sub-content]')
  await expect(submenu).toHaveAttribute('data-side', 'inline-end')
  await settled(page)
  const [menu, sub] = [await popup(page).boundingBox(), await submenu.boundingBox()]
  expect(sub?.x).toBeGreaterThan(menu?.x ?? 0)
  await expect(page.locator('[data-slot=dropdown-menu-sub-trigger] svg')).toHaveCSS(
    'rotate',
    'none',
  )
})

/** In hundredths of a pixel, as browsers compute with fractions. */
const height = async (element: Locator) =>
  Math.round(((await element.boundingBox())?.height ?? 0) * 100) / 100

for (const [kind, control, row] of [
  ['menu', 28, 28],
  ['select', 28, 28],
  ['combobox', 28, 28],
  ['small combobox', 24, 24],
  ['dropdown', 28, 28],
  ['small dropdown', 24, 24],
  ['combobox of several', 28, 28],
] as const) {
  test(`has the sizes for a mouse: ${kind}`, async ({ page }) => {
    await open(page, { kind })
    const { box } = await measure(page)
    expect(box.bottom - box.top).toBeCloseTo(control, 1)
    expect(await height(options(page).first())).toBeCloseTo(row, 1)
  })

  test(`has the sizes for a finger: ${kind}`, async ({ browser, browserName }) => {
    // Firefox has no option for a coarse pointer.
    const context = await browser.newContext({
      viewport,
      hasTouch: true,
      ...(browserName !== 'firefox' && { isMobile: true }),
    })
    const page = await context.newPage()
    await open(page, { kind })
    if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) {
      const { box } = await measure(page)
      expect(box.bottom - box.top).toBeGreaterThanOrEqual(40)
      expect(await height(options(page).first())).toBeGreaterThanOrEqual(40)
      const search = page.locator('[data-slot=combobox-search] input')
      if (await search.count()) expect(await height(search)).toBeGreaterThanOrEqual(40)
      const remove = page.locator('[data-slot=combobox-chip-remove]')
      if (await remove.count()) {
        const target = await remove.boundingBox()
        expect(target?.width).toBeGreaterThanOrEqual(40)
        expect(target?.height).toBeCloseTo(40, 1)
      }
    } else expect(browserName).toBe('firefox')
    await context.close()
  })
}
