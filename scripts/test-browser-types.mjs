// Type-checks code that has only the browser build's declarations and React's types: a consumer, and
// the web face that docs/web-faces.md builds, after each section of the guide.
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const root = join(import.meta.dirname, '..')

/**
 * Removes the global `React` from a copy of React's types. The declarations must import the types that
 * they use, because a consumer's React types may have no such global.
 */
function removeGlobalReact(directory) {
  const line = /^export as namespace React;\r?\n/m
  let found = false
  for (const name of readdirSync(directory, { recursive: true })) {
    if (!name.endsWith('.d.ts')) continue
    const path = join(directory, name)
    const text = readFileSync(path, 'utf8')
    if (!line.test(text)) continue
    writeFileSync(path, text.replace(line, ''))
    found = true
  }
  if (!found) throw new Error('@types/react has no line "export as namespace React;" to remove')
}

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
    removeGlobalReact(join(fixture, 'node_modules/@types/react'))
    run(fixture, typecheck)
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
}

/**
 * The text of a diff without the lines that it removes (`-`) or adds (`+`). Throws for a line
 * without a mark.
 */
const without = (diff, sign) =>
  diff
    .split(/^/m)
    .filter((line) => !line.startsWith(sign))
    .map((line) => line.match(/^[ +-](.*\n)/)[1])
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
      const parts = text.split(without(code, '+'))
      if (parts.length !== 2)
        throw new Error(`The text of this edit is not in ${path} exactly once:\n${code}`)
      writeFileSync(path, parts.join(without(code, '-')))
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
    typecheck()
  }
})
console.log('Browser type declarations verified')
