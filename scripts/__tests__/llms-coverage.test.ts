// @vitest-environment node
// Checks the guide and compares the public reference and component inventory with the exports.
// Independent of the generator, so a mistake there shows up here.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

interface Export {
  name: string
  isType: boolean
  /** Where the entry takes it from. */
  from: string
}

function readExports(file: string): Export[] {
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest)
  return source.statements.flatMap((statement) => {
    // Anything else, such as `export *`, would hide names from this test.
    if (
      !ts.isExportDeclaration(statement) ||
      !statement.exportClause ||
      !ts.isNamedExports(statement.exportClause) ||
      !statement.moduleSpecifier ||
      !ts.isStringLiteral(statement.moduleSpecifier)
    )
      throw new Error(`${file} has a statement that is not \`export { … } from '…'\``)
    const { exportClause, moduleSpecifier, isTypeOnly } = statement
    return exportClause.elements.map((element) => ({
      name: element.name.text,
      isType: isTypeOnly || element.isTypeOnly,
      from: moduleSpecifier.text,
    }))
  })
}

/** The import paths of the package, each with its file in `src/`. */
const entries = Object.entries(JSON.parse(read('package.json')).exports as Record<string, unknown>)
  .filter(([, target]) => typeof target === 'object')
  .map(([path, target]) => {
    const built = (target as { import: { default: string } }).import.default
    const file = built.replace(/^\.\/dist\/(.*)\.js$/, 'src/$1.ts')
    // index.ts only passes on core.ts.
    return { path: path.replace('.', '@fx/ui'), file: file.replace('/index.ts', '/core.ts') }
  })

/** The part of llms.txt with this `#` title. */
function part(title: string): string {
  return read('llms.txt').split(`\n# ${title}\n`)[1]?.split('\n# ')[0] ?? ''
}

/** The names in the `###` titles of the part of llms.txt about an entry. */
function documentedNames(path: string): string[] {
  const lines = read('llms.txt').split('\n')
  const start = lines.indexOf(`# Exports of ${path}`)
  if (start === -1) return []
  const length = lines.slice(start + 1).findIndex((line) => line.startsWith('# '))
  return lines
    .slice(start + 1, length === -1 ? undefined : start + 1 + length)
    .filter((line) => line.startsWith('### '))
    .flatMap((line) => line.slice('### '.length).split(', '))
}

describe('entries', () => {
  it('are the same in the package and in the browser build', () => {
    expect(read('src/index.ts').trim()).toBe("export * from './core'")
    const build = read('scripts/build-browser.ts').match(/const entries = \{([^}]*)\}/)?.[1] ?? ''
    const files = [...build.matchAll(/'([\w-]+\.ts)'/g)].map(([, file]) => `src/${file}`)
    expect(entries.map(({ file }) => file).sort()).toEqual(files.sort())
  })

  it('are all in llms.txt', () => {
    const parts = [...read('llms.txt').matchAll(/^# Exports of (.*)$/gm)].map(([, path]) => path)
    expect(parts).toEqual(entries.map(({ path }) => path))
  })
})

describe.each(entries)('llms.txt on $path', ({ path, file }) => {
  it('has each export once, and nothing else', () => {
    const names = readExports(file).map(({ name }) => name)
    expect(names.length).toBeGreaterThan(0)
    expect(documentedNames(path).sort()).toEqual(names.sort())
  })
})

describe('the guide in llms.txt', () => {
  it('covers the setup, styling and component recipes', () => {
    const titles = [...part('Guide').matchAll(/^## (.+)$/gm)].map(([, title]) => title)
    expect(titles).toEqual([
      'Installation',
      'Setup',
      'Composing with `render`',
      'Themes',
      'Light and dark',
      'Following a host theme',
      'Right to left',
      'Without a bundler',
      'Patterns',
      'Charts',
      'Markdown',
      'Status colours',
      'Tables',
      'Collapsible',
      'Combobox',
      'Toasts',
      'Confirmations and sheets',
      'Toggle groups',
      'Date ranges',
      'Copy buttons',
      'Links in text',
      'Comment threads',
    ])
  })
})

describe('the utility classes of llms.txt', () => {
  it('include every one that the stylesheet defines', () => {
    const [, ...definitions] = read('src/styles/globals.css').split('@utility ')
    const names = definitions.map((definition) => definition.split('{')[0]?.trim())
    const text = part('Utility classes')
    expect(names.filter((name) => !text.includes(`\n- \`${name}\` `))).toEqual([])
  })
})

describe('the functions for tx plugins in llms.txt', () => {
  const text = part('Functions of the tx plugin `ui`')
  const source = ts.createSourceFile(
    'api.ts',
    read('src/cells/api.ts'),
    ts.ScriptTarget.Latest,
    true,
  )
  const types = source.statements.filter(
    (statement) => ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement),
  )
  const cells = types.find(({ name }) => name.text === 'Cells')
  const methods = cells && ts.isInterfaceDeclaration(cells) ? [...cells.members] : []

  it('have a section and an example each', () => {
    const names = methods.map(({ name }) => name?.getText() ?? '')
    expect(names.length).toBeGreaterThan(0)
    const sections = [...text.matchAll(/^#### (\w+)\n\n```ts\n[\s\S]*?```/gm)]
    expect(sections.map(([, name]) => name)).toEqual(names)
    for (const [index, [section]] of sections.entries())
      expect(section).toContain(`ui.${names[index]}(`)
  })

  it('have every exported type, as the source has it', () => {
    expect(types).toHaveLength(source.statements.length)
    for (const type of types) expect(text).toContain(`\nexport ${type.getText().slice(7)}\n`)
  })

  it('have a description for each type and function', () => {
    const undescribed = [...types, ...methods].filter(
      (node) => ts.getJSDocCommentsAndTags(node).length === 0,
    )
    expect(undescribed.map(({ name }) => name?.getText())).toEqual([])
  })
})

describe('the component table of README.md', () => {
  const table = read('README.md').match(/^\| Category \| Components \|\n([\s\S]*?)\n\n/m)?.[1] ?? ''
  const listed = table
    .split('\n')
    .slice(1)
    .flatMap((row) => row.split('|')[2]?.split(', ') ?? [])
    .map((cell) => cell.replace(/\(.*\)/, '').trim())
  const values = entries.flatMap(({ file }) => readExports(file)).filter(({ isType }) => !isType)
  /** The modules with components, by the name of their file: `toggle-group` is `ToggleGroup`. */
  const modules = [...new Set(values.map(({ from }) => from))]
    .filter((from) => existsSync(join(root, 'src', `${from}.tsx`)))
    .map((from) => from.replace(/^.*\//, '').replace(/(?:^|-)(\w)/g, (_, c) => c.toUpperCase()))

  it('has every component and pattern', () => {
    expect(modules.length).toBeGreaterThan(0)
    expect(modules.filter((name) => !listed.includes(name))).toEqual([])
  })

  it('has nothing that is not there', () => {
    const known = new Set([...modules, ...values.map(({ name }) => name)])
    expect(listed.filter((name) => !known.has(name))).toEqual([])
    expect(new Set(listed).size).toBe(listed.length)
  })
})
