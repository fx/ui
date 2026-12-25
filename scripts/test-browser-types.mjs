// Type-checks code that has only the browser build's declarations and React's types: a consumer, and
// the web face that docs/web-faces.md builds, after each section of the guide.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const root = join(import.meta.dirname, '..')

function check(source, run) {
  const fixture = mkdtempSync(join(tmpdir(), 'fx-ui-browser-types-'))
  const copy = (from, to) =>
    cpSync(join(root, from), join(fixture, to), { recursive: true, dereference: true })
  const typecheck = () =>
    execFileSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', fixture], {
      stdio: 'inherit',
    })
  try {
    copy(source, '.')
    for (const name of ['core', 'charts', 'markdown'])
      copy(`dist-browser/${name}.d.ts`, `ui/${name}.d.ts`)
    for (const name of ['@types/react', 'csstype'])
      copy(`node_modules/${name}`, `node_modules/${name}`)
    run(fixture, typecheck)
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
}

/** The lines of a diff that are there before it (`-`) or after it (`+`). */
const side = (diff, sign) =>
  diff
    .split('\n')
    .filter((line) => line.startsWith(' ') || line.startsWith(sign))
    .map((line) => `${line.slice(1)}\n`)
    .join('')

/** Does what a section of the guide says. A line with only a path in backticks names the file of the blocks after it. */
function follow(section, fixture) {
  let path
  for (const [, name, language, code] of section.matchAll(
    /^`([^`\n]+)`:$|^```(\w+)\n([\s\S]*?)^```$/gm,
  )) {
    if (name) path = join(fixture, name)
    else if (language === 'diff') {
      const text = readFileSync(path, 'utf8')
      const parts = text.split(side(code, '-'))
      if (parts.length !== 2)
        throw new Error(`The text of this edit is not in ${path} exactly once:\n${code}`)
      writeFileSync(path, parts.join(side(code, '+')))
    } else if (language !== 'sh' && language !== 'text') {
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, code)
    }
  }
}

check('tests/browser/types', (_fixture, typecheck) => typecheck())
check('tests/browser/face', (fixture, typecheck) => {
  const guide = readFileSync(join(root, 'docs/web-faces.md'), 'utf8')
  for (const section of guide.split(/^(?=## )/m)) {
    follow(section, fixture)
    if (/^```tsx?$/m.test(section)) typecheck()
  }
})
console.log('Browser type declarations verified')
