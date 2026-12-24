import { test as base, expect, type Page } from '@playwright/test'

/** Collects content security policy violations, page errors and console errors as they happen. */
export async function watchProblems(page: Page): Promise<string[]> {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`)
  })
  await page.exposeFunction('reportViolation', (text: string) => problems.push(text))
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const { reportViolation } = window as unknown as { reportViolation(text: string): void }
      reportViolation(`violation: ${event.effectiveDirective} ${event.blockedURI}`)
    })
  })
  return problems
}

/** A page that fails its test if it had any problem. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const problems = await watchProblems(page)
    await use(page)
    expect(problems).toEqual([])
  },
})

/** Paths the page asks for from now on. */
export function recordRequests(page: Page): string[] {
  const paths: string[] = []
  page.on('request', (request) => paths.push(new URL(request.url()).pathname))
  return paths
}
