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

/**
 * Runs `run` in a copy of the directory `source`. `declarations` says where the copy has each file of
 * the browser build.
 */
function check(source, declarations, run) {
  const fixture = mkdtempSync(join(tmpdir(), 'fx-ui-browser-types-'))
  const copy = (from, to) =>
    cpSync(join(root, from), join(fixture, to), { recursive: true, dereference: true })
  const typecheck = () =>
    execFileSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', fixture], {
      stdio: 'inherit',
    })
  try {
    copy(source, '.')
    for (const [name, to] of Object.entries(declarations)) copy(`dist-browser/${name}`, to)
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

const consumer = {
  'core.d.ts': 'ui/core.d.ts',
  'charts.d.ts': 'ui/charts.d.ts',
  'markdown.d.ts': 'ui/markdown.d.ts',
}
check('tests/browser/types', consumer, (_fixture, typecheck) => typecheck())

// The paths where the guide saves what `tx web types` prints
const face = {
  'core.d.ts': 'types/ui.d.ts',
  'charts.d.ts': 'types/ui-charts.d.ts',
  'markdown.d.ts': 'types/ui-markdown.d.ts',
}
check('tests/browser/face', face, (fixture, typecheck) => {
  const guide = readFileSync(join(root, 'docs/web-faces.md'), 'utf8')
  // The tsconfig.json of the fixture is stricter than the one that the guide writes near its end
  for (const section of guide.split(/^(?=## )/m)) {
    follow(section, fixture)
    typecheck()
  }
})
console.log('Browser type declarations verified')
