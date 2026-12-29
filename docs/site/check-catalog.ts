import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import ts from 'typescript'
import { examples, pages } from './routes'

const site = import.meta.dirname
const repository = resolve(site, '../..')

function readSource(file: string) {
  return ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest)
}

function visitExports(file: string, visited: Set<string>, componentFiles: Set<string>) {
  if (visited.has(file)) return
  visited.add(file)

  for (const statement of readSource(file).statements) {
    if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) continue
    const { moduleSpecifier, exportClause } = statement
    if (!moduleSpecifier || !ts.isStringLiteral(moduleSpecifier)) continue
    if (!moduleSpecifier.text.startsWith('.')) continue
    if (
      exportClause &&
      ts.isNamedExports(exportClause) &&
      exportClause.elements.every((element) => element.isTypeOnly)
    )
      continue

    const path = resolve(dirname(file), moduleSpecifier.text)
    if (existsSync(`${path}.tsx`)) componentFiles.add(`${path}.tsx`)
    else if (existsSync(`${path}.ts`)) visitExports(`${path}.ts`, visited, componentFiles)
    else throw new Error(`Cannot follow local export ${moduleSpecifier.text}`)
  }
}

const { exports: entries } = JSON.parse(readFileSync(join(repository, 'package.json'), 'utf8')) as {
  exports: Record<string, string | { import: { default: string } }>
}
const visited = new Set<string>()
const componentFiles = new Set<string>()
for (const entry of Object.values(entries)) {
  if (typeof entry === 'string') continue
  const file = entry.import.default.replace(/^\.\/dist\/(.*)\.js$/, 'src/$1.ts')
  visitExports(join(repository, file), visited, componentFiles)
}

const modules = [...componentFiles].map((file) => basename(file, '.tsx'))
assert.ok(modules.length > 0, 'The package exports no authored TSX components')
assert.equal(modules.length, new Set(modules).size, 'Public component module names must be unique')
const listed = examples.flatMap(({ module }) => (module ? [module] : []))
assert.deepEqual(
  listed.sort(),
  modules.sort(),
  'Catalog modules must match public component modules',
)

const paths = pages.map(({ path }) => path)
assert.equal(new Set(paths).size, paths.length, 'Duplicate documentation route')
const routes = new Set(paths)
for (const { path, guide, group, module, source } of examples) {
  assert.match(path, /^\/(components|patterns|examples)\/[a-z0-9-]+\/$/, 'Invalid example route')
  assert.equal(
    group === 'Example screens',
    module === undefined,
    `Missing component module for ${path}`,
  )
  assert.ok(routes.has(guide.split('#')[0] ?? ''), `Guide target does not exist for ${path}`)
  const sample = readSource(join(site, source))
  assert.ok(
    sample.statements.some(
      (statement) =>
        ts.isFunctionDeclaration(statement) &&
        statement.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.DefaultKeyword),
    ),
    `The example at ${source} must export a default component function`,
  )
}

const files = readdirSync(join(site, 'examples'), { recursive: true })
  .filter((file) => file.endsWith('.tsx'))
  .map((file) => `./examples/${file}`)
assert.deepEqual(
  examples.map(({ source }) => source).sort(),
  files.sort(),
  'Every example source must belong to a single route',
)

console.log(
  `Verified ${modules.length} public component modules and ${examples.length} example routes.`,
)
