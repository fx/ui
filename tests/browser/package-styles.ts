import { join } from 'node:path'
import type { Page } from '@playwright/test'
import { compile } from '@tailwindcss/node'

/** Adds rules after all others. The policy of the page refuses a `<style>`. */
export const addCss = (page: Page, css: string) =>
  page.evaluate((text) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(text)
    document.adoptedStyleSheets.push(sheet)
  }, css)

/** The stylesheet of the npm package, with the classes that the page uses, in place of the other. */
export async function switchToPackageStyles(page: Page) {
  const compiler = await compile('@import "./src/styles/globals.css";', {
    base: join(import.meta.dirname, '../..'),
    onDependency() {},
  })
  const classes = await page.evaluate(() =>
    [...document.querySelectorAll('[class]')].flatMap((node) => [...node.classList]),
  )
  const css = compiler.build(classes).replace(/@font-face \{[^}]*\}/g, '')
  await page.evaluate(() => {
    for (const sheet of document.styleSheets) sheet.disabled = true
  })
  await addCss(page, css)
}
