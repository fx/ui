// Exploration only, not part of the package. Run `bun install`, then `node spike/build.mjs`,
// then `node spike/serve.mjs` and open http://localhost:4173.
//
// Builds the library as browser modules with one compiled stylesheet, into spike/dist.
//   vendor/  React as browser modules
//   ui/      core module, charts module, shared chunk, stylesheet, fonts
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { compile, optimize } from '@tailwindcss/node'
import { Scanner } from '@tailwindcss/oxide'
import { build as esbuild, transform } from 'esbuild'
import { build as vite } from 'vite'

const require = createRequire(import.meta.url)
const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const dist = resolve(here, 'dist')
rmSync(dist, { recursive: true, force: true })
const define = { 'process.env.NODE_ENV': '"production"' }

// React publishes CommonJS only. One build with a shared chunk keeps a single copy of it.
process.env.NODE_ENV = 'production'
const react = {
  react: 'react',
  'react-jsx-runtime': 'react/jsx-runtime',
  'react-dom': 'react-dom',
  'react-dom-client': 'react-dom/client',
}
const stubs = Object.fromEntries(
  Object.entries(react).map(([file, id]) => {
    const names = Object.keys(require(id)).filter((name) => name !== 'default')
    return [
      file,
      `import m from '${id}'\nexport default m\nexport const { ${names.join(', ')} } = m\n`,
    ]
  }),
)
await esbuild({
  entryPoints: Object.fromEntries(Object.keys(react).map((name) => [name, `stub:${name}`])),
  outdir: resolve(dist, 'vendor'),
  bundle: true,
  splitting: true,
  format: 'esm',
  minify: true,
  define,
  chunkNames: 'chunk-[hash]',
  plugins: [
    {
      name: 'stub',
      setup(b) {
        b.onResolve({ filter: /^stub:/ }, (a) => ({ path: a.path.slice(5), namespace: 'stub' }))
        b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({
          contents: stubs[a.path],
          resolveDir: root,
        }))
      },
    },
  ],
})

const external = /^react(-dom)?(\/|$)/
await vite({
  root,
  configFile: false,
  logLevel: 'warn',
  define,
  resolve: { alias: { '@': resolve(root, 'src') } },
  esbuild: { jsx: 'automatic', jsxDev: false },
  build: {
    outDir: resolve(dist, 'ui'),
    minify: 'esbuild',
    target: 'es2022',
    lib: {
      entry: { ui: resolve(here, 'src/core.ts'), charts: resolve(here, 'src/charts.ts') },
      formats: ['es'],
    },
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning)
      },
      external: (id) => external.test(id),
      output: { entryFileNames: '[name].js', chunkFileNames: 'shared.js' },
    },
  },
})

// Vite keeps whitespace in ES library output; these files go straight to a browser.
for (const file of ['ui.js', 'charts.js', 'shared.js']) {
  const path = resolve(dist, 'ui', file)
  const { code } = await transform(readFileSync(path, 'utf8'), { minify: true, format: 'esm' })
  writeFileSync(path, code)
}

// One stylesheet: what the components use, plus the utilities a consumer may use.
const globals = readFileSync(resolve(root, 'src/styles/globals.css'), 'utf8')
const safelist = readFileSync(resolve(here, 'src/utilities.txt'), 'utf8')
  .split(/\s+/)
  .filter(Boolean)
async function stylesheet(inline) {
  const css = globals + inline.map((c) => `\n@source inline("${c}");`).join('')
  const compiler = await compile(css, { base: resolve(root, 'src/styles'), onDependency() {} })
  const scanner = new Scanner({
    sources: [
      { base: resolve(root, 'src'), pattern: '**/*.tsx', negated: false },
      { base: resolve(root, 'src'), pattern: '**/*.stories.tsx', negated: true },
      { base: resolve(root, 'src'), pattern: '**/__tests__/**', negated: true },
    ],
  })
  let out = optimize(compiler.build(scanner.scan()), { minify: true }).code
  // Fonts travel beside the stylesheet; every browser with import maps reads woff2.
  out = out.replace(/,\s*url\([^)]*\.woff\)\s*format\("?woff"?\)/g, '')
  return out
}
const fonts = resolve(root, 'node_modules/@fontsource/jetbrains-mono/files')
mkdirSync(resolve(dist, 'ui/fonts'), { recursive: true })
const relocated = (css) =>
  css.replace(/url\("?[^")]*?([\w-]+\.woff2)"?\)/g, (_, file) => {
    cpSync(resolve(fonts, file), resolve(dist, 'ui/fonts', file))
    return `url(fonts/${file})`
  })
const componentsOnly = relocated(await stylesheet([]))
writeFileSync(resolve(dist, 'ui/ui.css'), relocated(await stylesheet(safelist)))

const row = (name, data) => {
  const bytes = Buffer.from(data)
  console.log(
    name.padEnd(34),
    String(bytes.length).padStart(8),
    String(gzipSync(bytes, { level: 9 }).length).padStart(8),
    String(brotliCompressSync(bytes).length).padStart(8),
  )
}
console.log('file'.padEnd(34), '     raw  gzip -9 brotli 11')
for (const dir of ['vendor', 'ui', 'ui/fonts'])
  for (const file of readdirSync(resolve(dist, dir)))
    if (/\.\w+$/.test(file)) row(`${dir}/${file}`, readFileSync(resolve(dist, dir, file)))
row('(stylesheet, components only)', componentsOnly)
