// Browser checks for the spike. Needs `node spike/serve.mjs` running and Playwright available:
//   npm i --no-save playwright && npx playwright install chromium && node spike/check.mjs
import { chromium } from 'playwright'

const b = await chromium.launch(),
  O = 'http://localhost:4173'
async function run(label, { style = 'link', frame = '', dup = false } = {}) {
  const ctx = await b.newContext()
  const p = await ctx.newPage()
  const errs = [],
    reqs = []
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
  p.on(
    'console',
    (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text().slice(0, 220)),
  )
  p.on('request', (r) => reqs.push(new URL(r.url()).pathname))
  await p.addInitScript(() => {
    window.renderers = []
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber: true,
      renderers: new Map(),
      inject(r) {
        window.renderers.push(r.version)
        return window.renderers.length
      },
      onCommitFiberRoot() {},
      onCommitFiberUnmount() {},
      onPostCommitFiberRoot() {},
      checkDCE() {},
    }
  })
  if (dup)
    await p.route('**/vendor2/**', async (r) => {
      const u = r.request().url().replace('vendor2', 'vendor')
      r.fulfill({ response: await ctx.request.get(u) })
    })
  if (dup)
    await p.route(
      (u) => u.pathname === '/' && !u.searchParams.get('frame'),
      async (r) => {
        const res = await ctx.request.get(r.request().url())
        let t = await res.text()
        const h = res.headers()
        if (dup)
          t = t.replace(
            /"imports":\{(.*?)\}\}/,
            (_m, i) =>
              `"imports":{${i}},"scopes":{"${O}/ui/":{${i.replaceAll('/vendor/', '/vendor2/')}}}}`,
          )
        r.fulfill({ status: 200, headers: h, body: t })
      },
    )
  await p.goto(`${O}/?style=${style}${frame ? '&frame=1' : ''}`)
  const f = frame ? p.frames()[1] : p.mainFrame()
  const out = {}
  try {
    await f.waitForSelector('#title', { timeout: 4000 })
    const act = () =>
      f.evaluate(() => {
        const a = document.activeElement
        return (
          a.id ||
          a.getAttribute('name') ||
          a.dataset.slot ||
          a.textContent.slice(0, 20) ||
          a.tagName
        )
      })
    out.renderers = await f.evaluate(() => window.renderers)
    out.reactFiles = [...new Set(reqs.filter((r) => /vendor/.test(r)))].length
    await f.focus('#open')
    await p.keyboard.press('Enter')
    await f.waitForSelector('[role=dialog]', { timeout: 4000 })
    await p.waitForTimeout(500)
    out.dialogOutsideRoot = await f.evaluate(
      () => !document.getElementById('root').contains(document.querySelector('[role=dialog]')),
    )
    out.labelled = await f.evaluate(
      () =>
        document.getElementById(
          document.querySelector('[role=dialog]').getAttribute('aria-labelledby'),
        )?.textContent,
    )
    out.focusOnOpen = await act()
    const seq = []
    for (let i = 0; i < 8; i++) {
      await p.keyboard.press('Tab')
      seq.push(await act())
    }
    out.tab = seq
    out.focusStaysInside = await f.evaluate(() =>
      document.querySelector('[role=dialog]').contains(document.activeElement),
    )
    out.background = await f.evaluate(() => {
      const e = document.getElementById('root')
      return `${e.getAttribute('aria-hidden') || e.inert || ''}`
    })
    await f.focus('#light')
    await p.keyboard.press('Enter')
    await f.waitForSelector('[role=option]')
    await p.waitForTimeout(300)
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('Enter')
    await p.waitForTimeout(400)
    out.selected = await f.textContent('#light')
    out.focusAfterSelect = await act()
    await p.keyboard.press('Escape')
    await p.waitForTimeout(500)
    out.closed = (await f.locator('[role=dialog]').count()) === 0
    out.focusReturned = await act()
    await f.click('#open')
    await f.fill('#name', 'Aloe')
    await f.click('#light')
    await f.click('[role=option]:has-text("bright")')
    await f.click('[role=checkbox]')
    await p.waitForTimeout(200)
    await f.click('#save')
    await p.waitForTimeout(500)
    out.lastRow = (await f.locator('tbody tr').last().locator('td').allTextContents()).join('|')
    await f
      .hover('tbody tr:last-child [data-slot=badge], tbody tr:last-child button')
      .catch(() => {})
    await p.waitForTimeout(900)
    out.tooltip = await f.locator('[data-slot=tooltip-content]').count()
  } catch (e) {
    out.fail = e.message.split('\n')[0]
  }
  out.violations = await f.evaluate(() => [...new Set(window.violations)]).catch(() => null)
  out.errors = [...new Set(errs)]
  console.log(label, JSON.stringify(out, null, 1).replace(/\n */g, ' '))
  await ctx.close()
}
await run('page')
await run('frame without an origin', { frame: true })
await run('two Reacts (control, must fail)', { dup: true })
// charts
const p = await b.newPage()
const reqs = [],
  errs = []
p.on('request', (r) => reqs.push(new URL(r.url()).pathname))
p.on('pageerror', (e) => errs.push(e.message))
p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 200)))
await p.goto(`${O}/?screen=chart`)
await p.waitForTimeout(1500)
console.log(
  'charts: bars',
  await p.locator('.recharts-bar-rectangle').count(),
  'files',
  reqs.filter((r) => /^\/ui\/.*js/.test(r)),
  errs,
  await p.evaluate(() => window.violations),
)
await b.close()
