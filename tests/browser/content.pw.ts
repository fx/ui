import { expect, type Locator, type Page } from '@playwright/test'
import { type ThemeName, themeColors, themeNames } from '../../src/tokens/themes'
import { paintContrast, textContrasts } from './contrast'
import { test } from './fixtures'
import { addCss, switchToPackageStyles } from './package-styles'

type Mode = 'light' | 'dark'
const combinations = themeNames.flatMap((theme) =>
  (['light', 'dark'] as const).map((mode) => ({ theme, mode })),
)

async function setLook(page: Page, theme: ThemeName, mode: Mode) {
  await page.evaluate(
    ([name, scheme]) => {
      document.documentElement.dataset.fxTheme = name
      document.documentElement.style.colorScheme = scheme
    },
    [theme, mode] as const,
  )
  await settle(page)
}

/** Waits for transitions, which a new theme starts too. */
const settle = (page: Page) =>
  page.evaluate(async () => {
    getComputedStyle(document.body).color
    const running = document.getAnimations().filter((one) => one instanceof CSSTransition)
    await Promise.all(running.map(({ finished }) => finished.catch(() => {})))
  })

async function open(
  page: Page,
  theme: ThemeName = 'webtui',
  mode: Mode = 'light',
  path = '/content.html',
) {
  await page.goto(path)
  await expect(page.locator('#bar')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await setLook(page, theme, mode)
}

/** The oldest Recharts that the library supports, which is the locked one, and the newest. */
const versions = ['locked', 'newest'] as const
type Version = (typeof versions)[number]
const everyChart = versions.flatMap((version) => combinations.map((look) => ({ version, ...look })))

async function openCharts(page: Page, version: Version, theme: ThemeName, mode: Mode) {
  const newest = version === 'newest'
  await open(page, theme, mode, newest ? '/recharts-newest/content.html' : '/content.html')
  // Only Recharts 3.11 and later write the colour of a text as an inline style.
  const tick = page.locator('#chart .recharts-cartesian-axis-tick-value').first()
  expect(await tick.evaluate((text: SVGElement) => text.style.fill)).toBe(
    newest ? 'rgb(102, 102, 102)' : '',
  )
}

function token(page: Page, name: string, theme: ThemeName, mode: Mode): Promise<string> {
  const value = themeColors(theme)[name]?.[mode]
  if (!value) throw new Error(`Unknown token ${name}`)
  return page.evaluate(
    (color) => {
      const probe = document.createElement('span')
      probe.style.color = color
      document.body.append(probe)
      const result = getComputedStyle(probe).color
      probe.remove()
      return result
    },
    `oklch(${value.l} ${value.c} ${value.h} / ${value.alpha ?? 1})`,
  )
}

async function expectReadable(scope: Locator, atLeast: number) {
  const contrasts = await textContrasts(scope)
  expect(contrasts.length).toBeGreaterThanOrEqual(atLeast)
  expect(contrasts.filter(({ ratio }) => ratio < 4.5)).toEqual([])
}

for (const { theme, mode } of combinations) {
  test(`draws a selected row as a bar in ${theme} ${mode}`, async ({ page }) => {
    await open(page, theme, mode)
    for (const id of ['state', 'aria', 'current']) {
      const row = page.locator(`#${id}`)
      const fill = await token(page, 'selected', theme, mode)
      await expect(row).toHaveCSS('background-color', fill)
      await expectReadable(row, 3)
      for (const icon of await row.locator('svg').all())
        expect(await paintContrast(icon, 'color')).toBeGreaterThanOrEqual(3)
      expect(await paintContrast(row.getByRole('checkbox'), 'background-color')).toBeGreaterThan(3)

      // The mark is on the first cell, and webtui needs none.
      const mark = await row
        .getByRole('cell')
        .first()
        .evaluate((cell) => {
          const { borderLeftWidth, borderLeftColor, height } = getComputedStyle(cell, '::before')
          return {
            borderLeftWidth,
            borderLeftColor,
            isFull: cell.clientHeight - parseFloat(height),
          }
        })
      expect(mark.borderLeftWidth).toBe('2px')
      expect(mark.isFull).toBeLessThanOrEqual(1)
      expect(mark.borderLeftColor).toBe(await token(page, 'selection-mark', theme, mode))

      // Pointing at the row does not take the bar away.
      await row.getByRole('cell', { name: 'North bed' }).hover()
      await expect(row).toHaveCSS('background-color', fill)
    }

    await expect(page.locator('#not-current')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

    const plain = page.locator('#plain')
    await plain.getByRole('cell', { name: 'North bed' }).hover()
    await expect(plain).toHaveCSS('background-color', await token(page, 'accent', theme, mode))
    await expectReadable(plain, 3)
  })

  test(`keeps prose readable on every surface in ${theme} ${mode}`, async ({ page }) => {
    await open(page, theme, mode)
    for (const id of ['page', 'card', 'inset', 'popover', 'bar', 'outdated', 'muted']) {
      const prose = page.locator(`#${id} [data-slot=prose]`)
      await expectReadable(prose, 15)
      // One of the two shows where a code block is.
      const pre = prose.locator('pre')
      const [edge, fill] = [
        await paintContrast(pre, 'border-left-color'),
        await paintContrast(pre, 'background-color'),
      ]
      if (theme === 'webtui') expect([edge > 1.8, fill]).toEqual([true, 1])
      else expect([edge, fill > 1.1]).toEqual([1, true])
      await expect(pre).toHaveCSS('border-top-left-radius', theme === 'webtui' ? '0px' : '4px')
    }
  })

  test(`keeps comments and commands readable in ${theme} ${mode}`, async ({ page }) => {
    await open(page, theme, mode)
    await expectReadable(page.locator('#comment'), 3)
    expect(await paintContrast(page.locator('#comment'), 'border-left-color')).toBeGreaterThan(3)
    const command = page.locator('#command')
    await expectReadable(command, 3)
    // As it was given.
    await expect(command.getByText('Quick Start')).toHaveCSS('text-transform', 'none')
    await expect(command.getByText('Quick Start')).toHaveCSS('letter-spacing', 'normal')
  })
}

for (const { version, theme, mode } of everyChart) {
  test(`keeps charts readable with the ${version} Recharts in ${theme} ${mode}`, async ({
    page,
  }) => {
    await openCharts(page, version, theme, mode)
    const chart = page.locator('#chart')
    await expectReadable(chart.locator('[data-slot=chart-tooltip-content]'), 12)
    await expectReadable(chart.locator('[data-slot=chart-legend-content]'), 6)
    await expect(chart.locator('[data-slot=chart-tooltip-content]')).toHaveCSS('box-shadow', 'none')
    const labels = chart.locator('svg text')
    await expect(labels).toHaveText(['July', '0', '3', '6', '9', '12'])
    const muted = await token(page, 'muted-foreground', theme, mode)
    for (const text of await labels.all()) {
      await expect(text).toBeVisible()
      await expect(text).toHaveCSS('fill', muted)
      expect(await paintContrast(text, 'fill')).toBeGreaterThanOrEqual(4.5)
    }
    await expect(chart.locator('.recharts-cartesian-axis-line')).toHaveCount(2)
    await expect(chart.locator('.recharts-cartesian-axis-tick-line')).toHaveCount(6)
    for (const line of await chart.locator('.recharts-cartesian-axis line').all()) {
      expect(await paintContrast(line, 'stroke')).toBeGreaterThanOrEqual(3)
      for (const [name, value] of [
        ['stroke-width', '1px'],
        ['stroke-opacity', '1'],
        ['opacity', '1'],
        ['visibility', 'visible'],
        ['display', 'inline'],
      ] as const)
        await expect(line).toHaveCSS(name, value)
    }
    const marks = await chart.locator('.recharts-bar-rectangle path').all()
    expect(marks).toHaveLength(6)
    // Not the last one, whose colour is that of the page.
    for (const mark of marks.slice(0, 5))
      expect(await paintContrast(mark, 'fill')).toBeGreaterThanOrEqual(3)

    // Each swatch of the tooltip has the colour of its series.
    const swatches = await chart.locator('[data-slot=chart-tooltip-content] [style]').all()
    expect(swatches).toHaveLength(6)
    for (const [index, swatch] of swatches.entries()) {
      const fill = await marks[index]?.evaluate((mark) => getComputedStyle(mark).fill)
      await expect(swatch).toHaveCSS('background-color', fill ?? '')
      const { width, height } = (await swatch.boundingBox()) ?? expect.fail()
      expect([width, height]).toEqual([10, 10])
      if (index < 5)
        expect(await paintContrast(swatch, 'background-color')).toBeGreaterThanOrEqual(3)
    }
  })
}

const roles = { success: 'positive', warning: 'caution', destructive: 'danger' } as const

for (const { theme, mode } of combinations) {
  test(`takes the colour of each status from its host role in ${theme} ${mode}`, async ({
    page,
  }) => {
    await open(page, theme, mode)
    const statuses = ['success', 'warning', 'info', 'destructive'] as const
    /** The text and the fill of the badge and the alert of each status, as the screen shows them. */
    const looks = () =>
      page.locator('#statuses').evaluate((scope) => {
        const context = document.createElement('canvas').getContext('2d')
        if (!context) throw new Error('No canvas')
        const painted = (color: string) => {
          context.fillStyle = color
          context.fillRect(0, 0, 1, 1)
          return [...context.getImageData(0, 0, 1, 1).data].join()
        }
        return [...scope.children].map((group) =>
          [...group.children].map((element) => {
            const { color, backgroundColor } = getComputedStyle(element)
            return { color: painted(color), backgroundColor: painted(backgroundColor) }
          }),
        )
      })
    const own = (await looks()).map(([badge]) => badge ?? expect.fail())
    for (const name of statuses) {
      const badge = page.locator(`#statuses [data-status=${name}] [data-slot=badge]`)
      await expect(badge).toHaveCSS('color', await token(page, name, theme, mode))
      const surface = await token(page, `${name}-surface`, theme, mode)
      await expect(badge).toHaveCSS('background-color', surface)
    }
    // The badge and the alert of a status are the same pair.
    expect(await looks()).toEqual(own.map((pair) => [pair, pair]))
    await expectReadable(page.locator('#statuses'), 12)

    for (const [status, role] of Object.entries(roles)) {
      await page.evaluate((name) => {
        document.documentElement.style.setProperty(name, 'rgb(1, 2, 3)')
      }, `--tx-${role}`)
      await settle(page)
      const expected = own.map((pair, index) =>
        statuses[index] === status ? { ...pair, color: '1,2,3,255' } : pair,
      )
      expect(await looks(), role).toEqual(expected.map((pair) => [pair, pair]))
      await page.evaluate((name) => {
        document.documentElement.style.removeProperty(name)
      }, `--tx-${role}`)
    }
  })
}

for (const theme of themeNames)
  test(`keeps the colour that a page gives a series when the mode changes in ${theme}`, async ({
    page,
  }) => {
    await open(page, theme, 'light')
    const marks = page.locator('#chart .recharts-bar-rectangle path')
    const fills = () => marks.evaluateAll((all) => all.map((mark) => getComputedStyle(mark).fill))
    const expected = async (mode: Mode) => [
      ...(await Promise.all([1, 2, 3, 4, 5].map((n) => token(page, `chart-${n}`, theme, mode)))),
      'rgb(200, 0, 100)',
    ]
    expect(await fills()).toEqual(await expected('light'))
    await setLook(page, theme, 'dark')
    expect(await fills()).toEqual(await expected('dark'))
  })

for (const { version, theme, mode } of everyChart)
  test(`draws polar charts and data labels with the ${version} Recharts in ${theme} ${mode}`, async ({
    page,
  }) => {
    await openCharts(page, version, theme, mode)
    const own = 'rgb(200, 0, 100)'
    const axis = '.recharts-polar-angle-axis'
    const angles = page.locator(`#radar :is(${axis}-line, ${axis}-tick-line)`)
    await expect(angles).toHaveCount(4)
    for (const line of await angles.all())
      expect(await paintContrast(line, 'stroke')).toBeGreaterThanOrEqual(3)
    expect(
      await paintContrast(page.locator('#radar .recharts-polar-radius-axis-line'), 'stroke'),
    ).toBeGreaterThanOrEqual(3)
    const texts = page.locator('#radar svg text, #pie svg text')
    await expect(texts.filter({ hasText: 'North' })).toBeVisible()
    await expect(page.locator('#pie svg text')).toHaveText(['4', '6', '5'])
    for (const text of await texts.all())
      await expect(text).toHaveCSS('fill', await token(page, 'muted-foreground', theme, mode))

    const ownLines = page.locator(`#own-radar :is(${axis}-line, ${axis}-tick-line)`)
    await expect(ownLines).toHaveCount(4)
    for (const line of await ownLines.all()) await expect(line).toHaveCSS('stroke', own)
    const ownTexts = page.locator('#own-radar svg text, #own-pie svg text')
    await expect(ownTexts).toHaveCount(6)
    for (const text of await ownTexts.all()) await expect(text).toHaveCSS('fill', own)

    const muted = await token(page, 'muted', theme, mode)
    const tracks = page.locator('#radial .recharts-radial-bar-background-sector')
    await expect(tracks).toHaveCount(6)
    for (const [index, track] of (await tracks.all()).entries())
      await expect(track).toHaveCSS('fill', index < 3 ? muted : own)
    const backgrounds = page.locator('#labels .recharts-bar-background-rectangle')
    await expect(backgrounds).toHaveCount(3)
    for (const track of await backgrounds.all()) await expect(track).toHaveCSS('fill', muted)
    await expect(page.locator('#labels .recharts-tooltip-cursor')).toHaveCSS('fill', own)

    // An edge in the colour of the page makes a label readable on its bar too.
    const lists = page.locator('#labels .recharts-label-list')
    await expect(lists).toHaveCount(3)
    for (const index of [0, 1]) {
      await expect(lists.nth(index).locator('text')).toHaveText(['4', '6', '5'])
      for (const label of await lists.nth(index).locator('text').all()) {
        await expect(label).toHaveCSS('fill', await token(page, 'foreground', theme, mode))
        await expect(label).toHaveCSS('stroke', await token(page, 'background', theme, mode))
        await expect(label).toHaveCSS('stroke-width', '3px')
        await expect(label).toHaveCSS('paint-order', /^stroke/)
      }
    }
    await expect(lists.nth(1).locator('.own-label')).toHaveCount(3)
    for (const label of await lists.nth(2).locator('text').all()) {
      await expect(label).toHaveCSS('fill', own)
      await expect(label).toHaveCSS('stroke', 'none')
    }
  })

/** Checks the texts in the colours of Recharts, which are those of the theme, and in others. */
async function expectTextColours(page: Page, theme: ThemeName, mode: Mode) {
  const own = 'rgb(200, 0, 100)'
  const muted = await token(page, 'muted-foreground', theme, mode)
  const texts = page.locator('#texts svg text:not(.own-fill)')
  await expect(texts).toHaveText(['North', 'South', 'Shed', 'Beds', 'Enough', '4', '6', '5'])
  for (const text of await texts.all()) await expect(text).toHaveCSS('fill', muted)
  await expect(page.locator('#texts .own-fill')).toHaveCount(3)
  for (const by of ['fill', 'style', 'property', 'stroke', 'rule'])
    await expect(page.locator(`#own-texts .by-${by}`)).toHaveCount(3)
  await expect(page.locator('#own-texts .by-label')).toHaveCount(1)
  const coloured = page.locator('#texts .own-fill, #own-texts svg text:not(.by-class)')
  for (const text of await coloured.all()) await expect(text).toHaveCSS('fill', own)
}

const ownTextRules = `
  .own-fill { fill: rgb(200, 0, 100) }
  .by-rule { fill: rgb(200, 0, 100) !important }
`

for (const { version, theme, mode } of everyChart)
  test(`colours the texts of charts with the ${version} Recharts in ${theme} ${mode}`, async ({
    page,
  }) => {
    await openCharts(page, version, theme, mode)
    await addCss(page, ownTextRules)
    await expectTextColours(page, theme, mode)
  })

for (const version of versions)
  test(`colours the texts of charts from the npm package with the ${version} Recharts`, async ({
    page,
  }) => {
    await openCharts(page, version, 'webtui', 'light')
    await switchToPackageStyles(page)
    await addCss(page, ownTextRules)
    for (const { theme, mode } of combinations) {
      await page.evaluate(
        (dark) => document.documentElement.classList.toggle('dark', dark),
        mode === 'dark',
      )
      await setLook(page, theme, mode)
      await expectTextColours(page, theme, mode)
      const ticks = page.locator('#own-texts .by-class')
      await expect(ticks).toHaveCount(3)
      for (const text of await ticks.all())
        await expect(text).toHaveCSS('fill', await token(page, 'primary', theme, mode))
    }
  })

for (const version of versions)
  test(`leaves data in the default colours of the ${version} Recharts as it is`, async ({
    page,
  }) => {
    await openCharts(page, version, 'flat', 'dark')
    const chart = page.locator('#same')
    const [white, dark, light] = ['rgb(255, 255, 255)', 'rgb(102, 102, 102)', 'rgb(204, 204, 204)']
    await expect(chart.locator('.recharts-area-area')).toHaveCSS('fill', white)
    await expect(chart.locator('.recharts-area-curve')).toHaveCSS('stroke', dark)
    const strokes = chart.locator('.recharts-line-curve')
    await expect(strokes).toHaveCount(3)
    for (const [index, stroke] of [dark, white, light].entries())
      await expect(strokes.nth(index)).toHaveCSS('stroke', stroke)

    const background = await token(page, 'background', 'flat', 'dark')
    const dots = async (selector: string, fill: string, stroke: string) => {
      const all = await chart.locator(`${selector} .recharts-dot`).all()
      expect(all).toHaveLength(2)
      for (const dot of all) {
        await expect(dot).toHaveCSS('fill', fill)
        await expect(dot).toHaveCSS('stroke', stroke)
      }
    }
    await dots('.recharts-area-dots', white, dark)
    // The fill of these is the default, for which the theme has its own.
    const lines = (index: number) => `:nth-match(.recharts-line-dots, ${index})`
    await dots(lines(1), background, dark)
    await dots(lines(2), background, white)
    await dots(lines(3), dark, dark)

    await expect(chart.locator('#dark-text')).toHaveCSS('fill', dark)
    await expect(chart.locator('#grey-text')).toHaveCSS('fill', 'rgb(128, 128, 128)')
    await expect(chart.locator('.recharts-active-dot .recharts-dot').first()).toHaveCSS(
      'stroke',
      'rgba(0, 0, 0, 0)',
    )
  })

test('marks a selected or current row in forced colours, which remove the bar', async ({
  page,
}) => {
  await open(page)
  await page.emulateMedia({ forcedColors: 'active' })
  const mark = (id: string) =>
    page.locator(`#${id} > :first-child`).evaluate((cell) => {
      const { borderLeftWidth, content } = getComputedStyle(cell, '::before')
      return content === 'none' ? 'none' : borderLeftWidth
    })
  for (const id of ['state', 'aria', 'current']) expect(await mark(id)).toBe('2px')
  for (const id of ['plain', 'not-current']) expect(await mark(id)).toBe('none')
})

test('shows the chevron of a disclosure as asked', async ({ page }) => {
  await open(page)
  const chevron = (name: string) =>
    page.getByRole('button', { name, exact: true }).locator('[data-slot=collapsible-indicator]')
  await expect(chevron('Plain trigger')).toBeVisible()
  await expect(chevron('With icon')).toBeHidden()
  await expect(chevron('Both icons')).toBeVisible()
  await expect(chevron('No indicator')).toHaveCount(0)
})

const boxOf = async (element: Locator) => (await element.boundingBox()) ?? expect.fail()
const middleOf = async (element: Locator) => {
  const { y, height } = await boxOf(element)
  return y + height / 2
}
const parts = (lane: Locator) => ({
  title: lane.locator('[data-frame-title]'),
  count: lane.locator('[data-slot=board-lane-count]'),
})

for (const { theme, mode } of combinations)
  test(`titles the lanes of a board in ${theme} ${mode}`, async ({ page }) => {
    // Wide enough for three lanes, whose last label still needs two lines.
    await page.setViewportSize({ width: 1000, height: 900 })
    await open(page, theme, mode)
    const onFrame = async (element: Locator, lane: Locator) =>
      expect(async () => {
        const off = (await middleOf(element)) - (await boxOf(lane)).y
        if (theme === 'webtui') expect(Math.abs(off)).toBeLessThanOrEqual(1)
        else expect(off).toBeCloseTo(18, 0)
      }).toPass({ timeout: 5000 })
    for (const id of ['lanes', 'nested-lanes', 'pending-lanes']) {
      const lanes = await page.locator(`#${id} [data-slot=board-lane]`).all()
      expect(lanes).toHaveLength(3)
      const top = (await boxOf(lanes[0] ?? expect.fail())).y
      for (const [index, lane] of lanes.entries()) {
        expect((await boxOf(lane)).y).toBe(top)
        const { title, count } = parts(lane)
        await expect(count).toHaveText(id === 'pending-lanes' ? '' : `${[2, 1, 0][index]}`)
        if (id === 'lanes' && index === 2) continue
        await onFrame(title, lane)
        if (id === 'pending-lanes') continue
        await onFrame(count, lane)
        // The line shows between the two, which hide it behind them.
        const [start, end] = [await boxOf(title), await boxOf(count)]
        expect(end.x - start.x - start.width).toBeGreaterThan(24)
        expect((await textContrasts(lane)).every(({ ratio }) => ratio >= 4.5)).toBe(true)
        if (theme === 'webtui') {
          const fill = await token(page, 'card', theme, mode)
          for (const text of [title, count]) await expect(text).toHaveCSS('background-color', fill)
        }
        // The first card is clear of both.
        const card = lane.locator('[data-slot=board-card]').first()
        if (await card.count())
          expect((await boxOf(card)).y - start.y - start.height).toBeGreaterThanOrEqual(6)
      }
    }

    // A label of two lines stands in the lane, with its count beside it.
    const long = page.locator('#lanes [data-slot=board-lane]').last()
    const { title, count } = parts(long)
    await expect(title).not.toHaveAttribute('data-on-frame')
    const [lane, text, number] = [await boxOf(long), await boxOf(title), await boxOf(count)]
    expect(text.height).toBeGreaterThan(30)
    expect(text.y - lane.y).toBeGreaterThan(5)
    expect(number.y).toBeCloseTo(text.y, 0)
    expect(number.x).toBeGreaterThanOrEqual(text.x + text.width)

    // Cards keep their tone, also where a panel in a panel would get another one.
    const card = page.locator('#lanes [data-slot=board-card]').first()
    await expect(card).toHaveCSS('background-color', await token(page, 'card', theme, mode))
  })

test('cuts off nothing of the title of a lane', async ({ page }) => {
  await open(page)
  const lanes = page.locator('#lanes [data-slot=board-lanes]')
  const { title } = parts(lanes.locator('[data-slot=board-lane]').first())
  for (const size of ['100%', '200%']) {
    await page.evaluate((value) => {
      document.documentElement.style.fontSize = value
    }, size)
    await expect(title).toHaveAttribute('data-on-frame')
    expect((await boxOf(title)).y).toBeGreaterThanOrEqual((await boxOf(lanes)).y)
    expect(await lanes.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0)
  }
})

test('keeps the title of a lane above the sign of where a card lands', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 })
  await open(page)
  const lanes = page.locator('#lanes [data-slot=board-lane]')
  await lanes.first().locator('[data-slot=board-card]').first().hover()
  await page.mouse.down()
  const target = lanes.nth(1)
  await target.hover({ position: { x: 100, y: 60 } })
  await target.hover({ position: { x: 110, y: 70 } })
  await expect(target.locator('[data-slot=board-landing]')).toBeVisible()
  const { title, count } = parts(target)
  await expect(title).toHaveAttribute('data-on-frame')
  // The sign lets the pointer through, so give it one to find out what is on top.
  await page.evaluate(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('[data-slot=board-landing] { pointer-events: auto !important }')
    document.adoptedStyleSheets = [sheet]
  })
  for (const text of [title, count]) {
    const { x, y, width, height } = await boxOf(text)
    const top = await page.evaluate(
      ([left, up]) => document.elementFromPoint(left, up)?.outerHTML,
      [x + width / 2, y + height / 2] as const,
    )
    expect(top).toBe(await text.evaluate((node) => node.outerHTML))
  }
  await page.mouse.up()
})

test('lets a class of the page colour a selected row', async ({ page }) => {
  await open(page)
  await page.evaluate(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('.own-row { background-color: #abcdef; color: #123456 }')
    document.adoptedStyleSheets = [sheet]
  })
  await expect(page.locator('#own')).toHaveCSS('background-color', 'rgb(171, 205, 239)')
  await expect(page.locator('#own')).toHaveCSS('color', 'rgb(18, 52, 86)')
})

for (const { theme, mode } of combinations)
  test(`draws a line between rows in ${theme} ${mode}`, async ({ page }) => {
    await open(page, theme, mode)
    const row = page.locator('#plain')
    await expect(row).toHaveCSS('border-bottom-width', '1px')
    await expect(row).toHaveCSS('border-bottom-style', 'solid')
    await expect(row).toHaveCSS('border-bottom-color', await token(page, 'border', theme, mode))
    expect(await paintContrast(row, 'border-bottom-color')).toBeGreaterThan(1.2)
  })

test('gives rows and code the density of the library', async ({ page }) => {
  await open(page)
  for (const block of [page.locator('#command pre'), page.locator('#log pre')]) {
    await expect(block).toHaveCSS('font-size', '13px')
    await expect(block).toHaveCSS('line-height', '18px')
    await expect(block).toHaveCSS('height', '36px')
  }
  const code = page.locator('#page pre')
  await expect(code).toHaveCSS('font-size', '13px')
  await expect(code).toHaveCSS('line-height', /^18\.(2|19)\d*px$/)
  await expect(code).toHaveCSS('padding-top', '8px')
  await expect(code).toHaveCSS('padding-bottom', '8px')
  const next = page.locator('#next')
  await expect(next).toHaveCSS('height', '28px')
  await expect(next.getByRole('cell')).toHaveCSS('font-size', '13px')
  await expect(next.getByRole('cell')).toHaveCSS('line-height', '18px')
  // Rows are apart by lines, columns are not.
  await expect(next.getByRole('cell')).toHaveCSS('border-right-width', '0px')
})

for (const theme of themeNames)
  test(`opens a disclosure in a table from the keyboard in ${theme}`, async ({ page }) => {
    await open(page, theme)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // Text at 200%.
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    const table = page.getByRole('table', { name: 'Compact' })
    const trigger = table.getByRole('button', { name: 'Fern' })
    const indicator = trigger.locator('[data-slot=collapsible-indicator]')
    const top = async (element: Locator) => (await element.boundingBox())?.y ?? expect.fail()
    const [before, below] = [await top(trigger), await top(page.locator('#next'))]
    await expect(indicator).toHaveCSS('rotate', 'none')

    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(indicator).toHaveCSS('rotate', '180deg')
    const content = table.locator('[data-slot=collapsible-content]')
    await expect(content).toBeVisible()
    await expect(trigger).toBeFocused()

    // In place: the trigger stays, the content is in its cell, and the next row makes room.
    expect(await top(trigger)).toBe(before)
    const height = (await content.boundingBox())?.height ?? expect.fail()
    expect(height).toBeGreaterThan(36)
    expect(await top(page.locator('#next'))).toBeCloseTo(below + height, 0)
    for (const element of [trigger, content])
      expect(
        await element.evaluate((node) => [
          node.scrollHeight - node.clientHeight,
          node.scrollWidth - node.clientWidth,
        ]),
      ).toEqual([0, 0])

    await page.keyboard.press('Space')
    await expect(content).toHaveCount(0)
    await expect(indicator).toHaveCSS('rotate', 'none')
  })

test.describe('with a coarse pointer', () => {
  // Firefox cannot be a phone.
  test.skip(({ browserName }) => browserName === 'firefox')
  test.use({ hasTouch: true, isMobile: true })

  test('gives a disclosure in a table and a sort button 40 pixels', async ({ page }) => {
    await open(page)
    const trigger = page.getByRole('button', { name: 'Fern', exact: true })
    await expect(trigger).toHaveCSS('height', '40px')
    const height = async (element: Locator) => (await element.boundingBox())?.height
    for (const name of ['Plain trigger', 'Link trigger']) {
      expect(await height(page.getByRole('button', { name }))).toBeGreaterThanOrEqual(40)
      expect(await height(page.getByRole('button', { name }))).toBeLessThan(41)
    }
    // The height of a page wins, and below the padding it needs less of that too.
    const sizes = `.own-tall { height: 60px } .own-low { height: 20px; padding-block: 0 }
      #ids th:nth-child(1) button { height: 60px }
      #ids th:nth-child(2) button { height: 20px; padding-block: 0 }`
    const style = () =>
      page.evaluate((css) => {
        const sheet = new CSSStyleSheet()
        sheet.replaceSync(css)
        document.adoptedStyleSheets = [sheet]
      }, sizes)
    await style()
    await expect(page.getByRole('button', { name: 'Tall trigger' })).toHaveCSS('height', '60px')
    await expect(page.getByRole('button', { name: 'Low trigger' })).toHaveCSS('height', '20px')
    await page.goto('/resource-list.html')
    const sort = page.locator('#ids thead button').first()
    await expect(sort).toBeVisible()
    expect(await height(sort)).toBe(40)
    await style()
    await expect(sort).toHaveCSS('height', '60px')
    await expect(page.locator('#ids thead button').nth(1)).toHaveCSS('height', '20px')
  })
})

test('marks where clamped content is cut, without a gradient', async ({ page }) => {
  await open(page, 'flat', 'dark')
  const cut = page.locator('#clamped [data-slot=clamped-content-fade]')
  await expect(cut).toBeVisible()
  await expect(cut).toHaveCSS('background-image', 'none')
  await expect(cut).toHaveCSS('border-top-style', 'dashed')
  await expect(cut).toHaveCSS('background-color', await token(page, 'card', 'flat', 'dark'))
  await page.locator('#clamped').getByRole('button', { name: 'Show more' }).click()
  await expect(cut).toHaveCount(0)
})
