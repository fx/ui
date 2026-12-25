// Builds the library as browser modules with one compiled stylesheet, into dist-browser/.
// See docs/browser-modules.md.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile, optimize } from '@tailwindcss/node'
import { Scanner } from '@tailwindcss/oxide'
import { type OutputBundle, type OutputChunk, rollup } from 'rollup'
import { dts } from 'rollup-plugin-dts'
import { build as viteBuild } from 'vite'
import { utilityClasses } from '../src/browser/utilities'
import { bundledFiles, writeLicenses } from './licenses'
import { sharedChunk } from './shared-chunk'

const root = join(import.meta.dirname, '..')
const src = join(root, 'src')
const outDir = join(root, 'dist-browser')

const entries = {
  core: join(src, 'core.ts'),
  charts: join(src, 'charts.ts'),
  markdown: join(src, 'markdown.ts'),
}

const entityDecoder = fileURLToPath(import.meta.resolve('decode-named-character-reference'))

/** The page provides React, so that it and the library share one copy. */
const isReact = (id: string) => /^react(-dom)?(\/|$)/.test(id)

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

const isChunk = (file: OutputBundle[string]): file is OutputChunk => file.type === 'chunk'

/** Builds a module for each entry, and shared.js. Returns the modules they contain. */
async function buildModules(): Promise<string[]> {
  process.env.NODE_ENV = 'production'
  const result = await viteBuild({
    root,
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    mode: 'production',
    resolve: {
      alias: {
        '@': src,
        // Its build for browsers sets `innerHTML`, which a page can forbid with Trusted Types.
        'decode-named-character-reference': entityDecoder,
      },
    },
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
        output: {
          entryFileNames: '[name].js',
          chunkFileNames: 'shared.js',
          manualChunks: sharedChunk,
        },
      },
    },
  })
  assert('output' in result, 'Expected one build result.')
  checkModules(result.output.filter(isChunk))
  return bundledFiles(result.output)
}

function checkModules(chunks: OutputChunk[]): void {
  const files = chunks.map(({ fileName }) => fileName).sort()
  assert(files.join() === 'charts.js,core.js,markdown.js,shared.js', `Unexpected modules: ${files}`)
  for (const { fileName, code, imports, dynamicImports } of chunks) {
    for (const id of [...imports, ...dynamicImports])
      assert(isReact(id) || id === 'shared.js', `${fileName} imports ${id}`)
    assert(!/\bprocess\./.test(code), `${fileName} refers to process`)
    if (fileName === 'markdown.js')
      assert(!/innerHTML|document\.createElement/.test(code), 'markdown.js makes HTML')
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
      { base: src, pattern: 'cells/**', negated: true },
    ],
  })
  const css = compiler.build([...components.scan(), ...utilityClasses()])
  const minified = optimize(css, { minify: true }).code
  checkColorScheme(minified)
  writeFileSync(join(outDir, 'index.css'), copyFonts(minified))
  return sources
}

/** The page alone sets `--tx-*` and, except on elements with a `scheme-…` class, `color-scheme`. */
function checkColorScheme(css: string): void {
  assert(css.includes('--card:light-dark('), 'The minifier replaced light-dark().')
  assert(
    css.includes('.dark\\:scheme-dark{color-scheme:var(--fx-none,inherit)}'),
    'Date fields do not inherit color-scheme.',
  )
  const hostVariable = css.match(/--tx-[\w-]+\s*:/)?.[0]
  assert(!hostVariable, `The stylesheet sets ${hostVariable}`)
  for (const [, selectors = ''] of css.matchAll(/([^{};]+)\{[^{}]*(?<![\w-])color-scheme:/g))
    for (const selector of selectors.split(','))
      assert(
        /^\.(dark\\:)?scheme-[\w-]+(:is\(\.dark \*\))?$/.test(selector.trim()),
        `The stylesheet sets color-scheme on ${selector}`,
      )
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

/** Builds the types of each entry, which import nothing but React's types. */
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

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir)
for (const file of ['llms.txt', 'LICENSE']) copyFileSync(join(root, file), join(outDir, file))
writeLicenses(outDir, [
  ...(await buildModules()),
  ...(await buildStylesheet()),
  ...(await buildTypes()),
])
console.log('Wrote dist-browser/')
