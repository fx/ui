// Type-checks a consumer that has only the browser build's declarations and React's types.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const fixture = mkdtempSync(join(tmpdir(), 'fx-ui-browser-types-'))
const copy = (from, to) =>
  cpSync(join(root, from), join(fixture, to), { recursive: true, dereference: true })

try {
  copy('tests/browser/types', '.')
  for (const name of ['core', 'charts', 'markdown'])
    copy(`dist-browser/${name}.d.ts`, `ui/${name}.d.ts`)
  for (const name of ['@types/react', 'csstype'])
    copy(`node_modules/${name}`, `node_modules/${name}`)
  execFileSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', fixture], {
    stdio: 'inherit',
  })
  console.log('Browser type declarations verified')
} finally {
  rmSync(fixture, { recursive: true, force: true })
}
