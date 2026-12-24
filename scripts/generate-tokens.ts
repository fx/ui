import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderCss, renderDocs } from '../src/tokens/render'

const root = join(import.meta.dirname, '..')
const outputs = [
  ['src/styles/tokens.css', renderCss()],
  ['docs/tokens.md', renderDocs()],
] as const

function read(path: string): string | undefined {
  try {
    return readFileSync(join(root, path), 'utf8')
  } catch {
    return undefined
  }
}

if (process.argv.includes('--check')) {
  const stale = outputs.filter(([path, content]) => read(path) !== content)
  for (const [path] of stale) {
    console.error(`${path} is out of date with src/tokens/tokens.ts.`)
  }
  if (stale.length > 0) {
    console.error('Run `bun run tokens` and commit the result.')
    process.exit(1)
  }
  console.log('Generated token files are up to date.')
} else {
  for (const [path, content] of outputs) {
    writeFileSync(join(root, path), content)
    console.log(`Wrote ${path}`)
  }
}
