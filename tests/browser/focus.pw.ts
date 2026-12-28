import { expect, type Locator, type Page } from '@playwright/test'
import { themeNames } from '../../src/tokens/themes'
import { test } from './fixtures'

const slot = (page: Page, name: string) => page.locator(`[data-slot=${name}]`)
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

interface Control {
  name: string
  /** Goes from a new page to the control, with the keyboard. */
  reach: (page: Page) => Promise<void>
  /** The element with the outline. */
  shows: (page: Page) => Locator
  /** The outline is inside the element, because something clips what is outside. */
  inset?: boolean
}

/** Presses Tab until the element, or something in it, has the focus. */
async function tabTo(page: Page, element: Locator) {
  await expect(element).toBeVisible()
  for (let presses = 0; presses < 40; presses++) {
    await page.keyboard.press('Tab')
    if (await element.evaluate((node) => node.contains(document.activeElement))) return
  }
  throw new Error('Tab does not reach the element')
}

/** Waits until a popup is open: it starts transparent or outside the page, even without motion. */
async function settled(page: Page) {
  await expect(page.locator('[data-starting-style]')).toHaveCount(0)
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map(({ finished }) => finished.catch(() => {}))),
  )
}

function tabStop(name: string, shows: Control['shows'], inset = false): Control {
  return { name, shows, inset, reach: (page) => tabTo(page, shows(page)) }
}

/** An option of a popup. It is highlighted after the key was pressed often enough. */
function option(name: string, trigger: Control['shows'], shows: Control['shows']): Control {
  return {
    name,
    shows,
    inset: true,
    reach: async (page) => {
      await tabTo(page, trigger(page))
      await page.keyboard.press('ArrowDown')
      await expect(shows(page)).toBeVisible()
      await settled(page)
      await expect(async () => {
        const highlighted = await shows(page).getAttribute('data-highlighted')
        if (highlighted === null) await page.keyboard.press('ArrowDown')
        await expect(shows(page)).toHaveAttribute('data-highlighted', '', { timeout: 200 })
      }).toPass()
    },
  }
}

/** The content of a popup. It takes the focus when the popup opens, because it scrolls. */
function body(name: string, dataSlot: string): Control {
  return {
    name: `body of the ${name.toLowerCase()}`,
    inset: true,
    shows: (page) => slot(page, dataSlot),
    reach: async (page) => {
      await tabTo(page, button(page, name))
      await page.keyboard.press('Enter')
      await expect(slot(page, dataSlot)).toBeFocused()
      await settled(page)
    },
  }
}

const menu = (page: Page) => button(page, 'Menu')
const select = (page: Page) => page.getByRole('combobox', { name: 'Select', exact: true })
const combobox = (page: Page, name: string) =>
  slot(page, 'combobox-anchor').filter({ has: page.getByRole('combobox', { name }) })
const removeApple = (page: Page) => slot(page, 'combobox-chip-remove')

const controls: Control[] = [
  tabStop('sort button of a list', (page) => button(page, 'Name'), true),
  tabStop('link of a list', (page) =>
    page.getByRole('table', { name: 'plants', exact: true }).getByRole('link'),
  ),
  tabStop('cut link of a list', (page) =>
    page.getByRole('table', { name: 'cut plants' }).getByRole('link'),
  ),
  tabStop('link of a board', (page) => slot(page, 'board').getByRole('link')),
  tabStop('lanes of a board', (page) => page.getByRole('group', { name: 'still plants' }), true),
  tabStop('link of a tree', (page) => slot(page, 'resource-tree').getByRole('link')),
  tabStop('badge', (page) => page.getByRole('link', { name: 'Badge' })),
  tabStop('toggle', (page) => button(page, 'Toggle')),
  tabStop('toggle of a group', (page) => button(page, 'Large')),
  tabStop('checkbox', (page) => page.getByRole('checkbox')),
  tabStop('switch', (page) => page.getByRole('switch')),
  tabStop('slider', (page) => slot(page, 'slider-thumb')),
  tabStop('expander of a thread', (page) => slot(page, 'thread-expander')),
  tabStop('input', (page) => page.getByRole('textbox', { name: 'Input' })),
  tabStop('textarea', (page) => page.getByRole('textbox', { name: 'Textarea' })),
  tabStop('text block', (page) => page.getByRole('group', { name: 'Log' }), true),
  tabStop('select', select),
  tabStop('select drawn as a button', (page) =>
    page.getByRole('combobox', { name: 'Select button' }),
  ),
  tabStop('combobox', (page) => combobox(page, 'Combobox')),
  tabStop('dropdown combobox', (page) => combobox(page, 'Dropdown')),
  {
    name: 'remove button of a chip',
    inset: true,
    shows: removeApple,
    // The keyboard goes to the chip. Only assistive technology goes on to the button in it.
    reach: async (page) => {
      await tabTo(page, combobox(page, 'Basket'))
      await removeApple(page).focus()
    },
  },
  {
    name: 'toast',
    shows: (page) => slot(page, 'toast'),
    reach: async (page) => {
      await tabTo(page, button(page, 'Toast'))
      await page.keyboard.press('Enter')
      await expect(slot(page, 'toast')).toBeVisible()
      await settled(page)
      await page.keyboard.press('F6')
      await page.keyboard.press('Tab')
      await expect(slot(page, 'toast')).toBeFocused()
    },
  },
  option('menu item', menu, (page) => page.getByRole('menuitem', { name: 'Prune' })),
  option('checkbox item', menu, (page) => page.getByRole('menuitemcheckbox')),
  option('radio item', menu, (page) => page.getByRole('menuitemradio')),
  option('submenu trigger', menu, (page) => page.getByRole('menuitem', { name: 'Move to' })),
  option('submenu trigger drawn as a button', menu, (page) =>
    page.getByRole('menuitem', { name: 'Copy to' }),
  ),
  option('select item', select, (page) => page.getByRole('option', { name: 'Banana' })),
  option(
    'combobox item',
    (page) => combobox(page, 'Combobox'),
    (page) => page.getByRole('option', { name: 'Banana' }),
  ),
  option(
    'dropdown combobox item',
    (page) => combobox(page, 'Dropdown'),
    (page) => page.getByRole('option', { name: 'Banana' }),
  ),
  body('Dialog', 'dialog-body'),
  body('Confirm', 'confirm-dialog-body'),
  body('Sheet', 'sheet-body'),
  body('Flush sheet', 'sheet-body'),
]

const outline = (element: Locator) =>
  element.evaluate((node) => {
    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(node)
    return { style: outlineStyle, width: outlineWidth, offset: outlineOffset }
  })

/** How much of each edge differs between two pictures, from 0 to 1. An edge is 3px wide. */
async function changedEdges(page: Page, pictures: Buffer[]) {
  // A page without a content security policy, to read the pictures in.
  const reader = await page.context().newPage()
  const edges = await reader.evaluate(
    async (sources) => {
      const [first, second] = await Promise.all(
        sources.map(async (source) => {
          const image = new Image()
          image.src = `data:image/png;base64,${source}`
          await image.decode()
          const canvas = document.createElement('canvas')
          canvas.width = image.width
          canvas.height = image.height
          const context = canvas.getContext('2d')
          context?.drawImage(image, 0, 0)
          return context?.getImageData(0, 0, image.width, image.height)
        }),
      )
      if (!first || !second) throw new Error('No pictures')
      const { width, height } = first
      const [left, right] = [new Set<number>(), new Set<number>()]
      const [top, bottom] = [new Set<number>(), new Set<number>()]
      for (let index = 0; index < first.data.length; index += 4) {
        if ([0, 1, 2].every((part) => first.data[index + part] === second.data[index + part]))
          continue
        const x = (index / 4) % width
        const y = Math.floor(index / 4 / width)
        if (x < 3) left.add(y)
        if (x >= width - 3) right.add(y)
        if (y < 3) top.add(x)
        if (y >= height - 3) bottom.add(x)
      }
      return {
        left: left.size / height,
        right: right.size / height,
        top: top.size / width,
        bottom: bottom.size / width,
      }
    },
    pictures.map((picture) => picture.toString('base64')),
  )
  await reader.close()
  return edges
}

/** The outline itself is visible, on all four sides. The control stays as it is without it. */
async function expectDrawn(page: Page, { shows, inset }: Control) {
  const box = await shows(page).boundingBox()
  if (!box) throw new Error('The control is not visible')
  const { offset, width } = await outline(shows(page))
  const reach = inset ? 0 : Number.parseInt(width, 10) + Number.parseInt(offset, 10)
  const x = Math.floor(box.x - reach)
  const y = Math.floor(box.y - reach)
  const clip = {
    x,
    y,
    width: Math.ceil(box.x + box.width + reach) - x,
    height: Math.ceil(box.y + box.height + reach) - y,
  }
  const picture = () => page.screenshot({ clip, animations: 'disabled' })
  const outlined = await picture()
  await shows(page).evaluate((element: HTMLElement) => {
    element.style.outlineStyle = 'none'
  })
  const edges = await changedEdges(page, [outlined, await picture()])
  // Not all of an edge, because of round corners and what lies on top of a popup.
  for (const [edge, changed] of Object.entries(edges))
    expect(changed, `${edge} edge`).toBeGreaterThan(0.5)
}

/** How the element shows its focus outside forced colours: by an outline, a ring or a fill. */
const indicators = (element: Locator) =>
  element.evaluate((node) => {
    const { outlineStyle, outlineWidth, boxShadow, backgroundColor } = getComputedStyle(node)
    const clear = /^(rgba\(0, 0, 0, 0\)|transparent)$/
    return [
      outlineStyle !== 'none' && Number.parseFloat(outlineWidth) > 0 && 'outline',
      /0px 0px 0px [1-9]/.test(boxShadow) && 'ring',
      node.hasAttribute('data-highlighted') && !clear.test(backgroundColor) && 'fill',
    ].filter(Boolean)
  })

for (const control of controls) {
  test(`shows the focus in forced colours: ${control.name}`, async ({ page, browserName }) => {
    // Tall enough for all of the page, but not for the content of the popups.
    await page.setViewportSize({ width: 1000, height: 2000 })
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    await page.goto('/focus.html')
    await control.reach(page)
    await expect
      .poll(() => outline(control.shows(page)))
      .toMatchObject({
        style: 'solid',
        width: '3px',
        // Up to 2px from an action. Chromium adds 1px at links.
        offset: control.inset ? '-3px' : expect.stringMatching(/^[0-3]px$/),
      })
    // Only Chromium draws with forced colours here.
    if (browserName === 'chromium') await expectDrawn(page, control)

    await page.emulateMedia({ forcedColors: 'none' })
    await page.goto('/focus.html')
    await control.reach(page)
    await expect.poll(() => indicators(control.shows(page))).not.toEqual([])
  })
}

test('leaves the outlines of a page alone', async ({ page }) => {
  await page.goto('/focus.html')
  const input = page.getByRole('textbox', { name: 'Own outline' })
  await tabTo(page, input)
  await expect(input).toHaveCSS('outline-style', 'solid')
  const box = combobox(page, 'Own focus')
  await expect(box).toHaveCSS('outline-style', 'none')
  await tabTo(page, box)
  await expect(box).toHaveCSS('outline-style', 'solid')
  await expect(box).toHaveCSS('outline-width', '2px')
})

/** The controls that show the focus with an outline in the ring colour, and which kind it is. */
const outlined: Record<string, 'edge' | 'around'> = {
  'sort button of a list': 'around',
  'link of a list': 'around',
  'cut link of a list': 'around',
  'link of a board': 'around',
  'lanes of a board': 'around',
  'link of a tree': 'around',
  'expander of a thread': 'around',
  'text block': 'around',
  badge: 'around',
  toggle: 'around',
  'toggle of a group': 'around',
  checkbox: 'around',
  switch: 'around',
  slider: 'around',
  input: 'edge',
  textarea: 'edge',
  select: 'edge',
  combobox: 'edge',
  'dropdown combobox': 'edge',
  'remove button of a chip': 'around',
  toast: 'around',
  'body of the dialog': 'around',
  'body of the confirm': 'around',
  'body of the sheet': 'around',
}

for (const theme of themeNames) {
  for (const mode of ['light', 'dark'] as const) {
    for (const control of controls.filter(({ name }) => outlined[name])) {
      test(`shows the focus in ${theme} ${mode}: ${control.name}`, async ({
        page,
        browserName,
      }) => {
        await page.setViewportSize({ width: 1000, height: 2000 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto('/focus.html')
        await page.evaluate(
          ([name, scheme]) => {
            document.documentElement.dataset.fxTheme = name
            document.documentElement.style.colorScheme = scheme
          },
          [theme, mode] as const,
        )
        const element = control.shows(page)
        // What a button opens is not there yet.
        const before = (await element.count()) > 0 && (await element.boundingBox())
        await control.reach(page)
        const ring = await page.evaluate(() => {
          const probe = document.createElement('span')
          probe.style.color = 'var(--ring)'
          document.body.append(probe)
          return getComputedStyle(probe).color
        })
        await expect(element).toHaveCSS('outline-color', ring)
        await expect(element).toHaveCSS('outline-width', '1px')
        await expect(element).toHaveCSS('outline-style', 'solid')
        if (outlined[control.name] === 'edge') {
          await expect(element).toHaveCSS('border-top-color', ring)
          await expect(element).toHaveCSS('outline-offset', '0px')
        }
        if (before) expect(await element.boundingBox()).toEqual(before)
        // The pictures of WebKit need an inline style, which the policy of the page refuses.
        if (browserName !== 'webkit') await expectDrawn(page, control)
      })
    }
  }
}
