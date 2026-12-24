// Builds the library as browser modules with one compiled stylesheet, into dist-browser/.
// See docs/browser-modules.md.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile, optimize } from '@tailwindcss/node'
import { Scanner } from '@tailwindcss/oxide'
import { type OutputBundle, type OutputChunk, rollup } from 'rollup'
import { dts } from 'rollup-plugin-dts'
import { build as viteBuild } from 'vite'
import { utilityClasses } from '../src/browser/utilities'

const root = join(import.meta.dirname, '..')
const src = join(root, 'src')
const outDir = join(root, 'dist-browser')

const entries = { core: join(src, 'core.ts'), charts: join(src, 'browser/charts.ts') }

/** The page provides React, so that it and the library share one copy. */
const isReact = (id: string) => /^react(-dom)?(\/|$)/.test(id)

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

const isChunk = (file: OutputBundle[string]): file is OutputChunk => file.type === 'chunk'

/** Builds core.js, charts.js and shared.js. Returns the modules they contain. */
async function buildModules(): Promise<string[]> {
  process.env.NODE_ENV = 'production'
  const result = await viteBuild({
    root,
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    mode: 'production',
    resolve: { alias: { '@': src } },
    build: {
      outDir,
      emptyOutDir: false,
      target: 'es2022',
      modulePreload: false,
      rollupOptions: {
        input: entries,
        external: isReact,
        preserveEntrySignatures: 'strict',
        onwarn(warning, warn) {
          // "use client" means nothing in a browser.
          if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning)
        },
        output: { entryFileNames: '[name].js', chunkFileNames: 'shared.js' },
      },
    },
  })
  assert('output' in result, 'Expected one build result.')
  const chunks = result.output.filter(isChunk)
  checkModules(chunks)
  return chunks.flatMap(({ modules }) =>
    Object.keys(modules).filter((id) => modules[id]?.renderedLength),
  )
}

function checkModules(chunks: OutputChunk[]): void {
  const files = chunks.map(({ fileName }) => fileName).sort()
  assert(files.join() === 'charts.js,core.js,shared.js', `Unexpected modules: ${files}`)
  for (const { fileName, code, imports, dynamicImports } of chunks) {
    for (const id of [...imports, ...dynamicImports])
      assert(isReact(id) || files.includes(id), `${fileName} imports ${id}`)
    assert(!/\bprocess\./.test(code), `${fileName} refers to process`)
    assert(fileName === 'charts.js' || !imports.includes('charts.js'), `${fileName} loads charts`)
  }
}

/** Builds index.css and fonts/. Returns the files the stylesheet is made from. */
async function buildStylesheet(): Promise<string[]> {
  // Tailwind reports the files it imports, but not its plugins.
  const sources = [fileURLToPath(import.meta.resolve('@tailwindcss/typography'))]
  const entry = join(src, 'browser/index.css')
  const compiler = await compile(readFileSync(entry, 'utf8'), {
    base: dirname(entry),
    from: entry,
    onDependency: (path) => sources.push(path),
    shouldRewriteUrls: true,
  })
  const components = new Scanner({
    sources: [
      { base: src, pattern: '**/*.{ts,tsx}', negated: false },
      { base: src, pattern: '**/*.stories.tsx', negated: true },
      { base: src, pattern: '**/__tests__/**', negated: true },
      { base: src, pattern: 'browser/**', negated: true },
    ],
  })
  const css = compiler.build([...components.scan(), ...utilityClasses()])
  writeFileSync(join(outDir, 'index.css'), copyFonts(optimize(css, { minify: true }).code))
  return sources
}

/** Puts the fonts beside the stylesheet. Every browser with import maps reads woff2. */
function copyFonts(css: string): string {
  mkdirSync(join(outDir, 'fonts'))
  const result = css
    .replace(/,\s*url\([^)]*\.woff\)\s*format\("?woff"?\)/g, '')
    .replace(/url\("?([^")]+\.woff2)"?\)/g, (_, path: string) => {
      const file = basename(path)
      copyFileSync(join(src, 'browser', path), join(outDir, 'fonts', file))
      return `url(fonts/${file})`
    })
  for (const [, url] of result.matchAll(/url\(([^)]*)\)/g))
    assert(url?.startsWith('fonts/'), `The stylesheet refers to ${url}`)
  return result
}

/** Builds core.d.ts and charts.d.ts, which import nothing but React's types. */
async function buildTypes(): Promise<string[]> {
  const modules: string[] = []
  for (const [name, input] of Object.entries(entries)) {
    const bundle = await rollup({
      input,
      external: isReact,
      plugins: [dts({ respectExternal: true, tsconfig: join(root, 'tsconfig.json') })],
    })
    const { output } = await bundle.write({ file: join(outDir, `${name}.d.ts`), format: 'es' })
    await bundle.close()
    for (const { imports, modules: included } of output.filter(isChunk)) {
      for (const id of imports) assert(isReact(id), `${name}.d.ts imports ${id}`)
      modules.push(...Object.keys(included))
    }
  }
  return modules
}

/** The directory of the package a file belongs to, or nothing for the library's own files. */
const packageDir = (file: string) => file.match(/\/.*\/node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0]

/** Minifying drops licence comments, so the licences travel in a file of their own. */
function writeLicenses(files: string[]): void {
  const dirs = new Set(files.map(packageDir).filter((dir) => dir !== undefined))
  const licenses = [...dirs].map((dir) => {
    const { name, version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    const file = readdirSync(dir).find((entry) => /^licen[cs]e/i.test(entry))
    assert(file, `${name} has no licence file`)
    return `${name} ${version}\n\n${readFileSync(join(dir, file), 'utf8').trim()}\n`
  })
  const text = [...new Set(licenses)].sort().join(`\n${'-'.repeat(80)}\n\n`)
  writeFileSync(join(outDir, 'THIRD-PARTY-LICENSES.txt'), text)
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir)
writeLicenses([...(await buildModules()), ...(await buildStylesheet()), ...(await buildTypes())])
console.log('Wrote dist-browser/')
