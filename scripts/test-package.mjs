import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { transform } from 'lightningcss'
import { parseAst } from 'rollup/parseAst'

const root = process.cwd()
const recharts = 'recharts@3.7.0'
const fixture = await mkdtemp(join(tmpdir(), 'fx-ui-package-test-'))
const run = (command, args, cwd = fixture) =>
  execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

try {
  run('npm', ['pack', '--ignore-scripts', '--pack-destination', fixture], root)
  const { version, dependencies, peerDependencies } = JSON.parse(
    await readFile(join(root, 'package.json'), 'utf8'),
  )
  const tarballs = (await readdir(fixture)).filter((name) => name.endsWith('.tgz'))
  assert.deepEqual(tarballs, [`fx-ui-${version}.tgz`])
  const [packed] = tarballs
  const destination = join(fixture, 'node_modules/@fx/ui')
  await writeFile(
    join(fixture, 'package.json'),
    JSON.stringify({
      private: true,
      dependencies: { '@fx/ui': `file:./${packed}`, react: '19.2.4', 'react-dom': '19.2.4' },
    }),
  )
  run('npm', [
    'install',
    '--install-strategy=nested',
    '--install-strategy=nested',
    '--ignore-scripts',
    '--no-package-lock',
    '--no-audit',
    '--no-fund',
  ])
  for (const file of ['README.md', 'llms.txt', 'LICENSE'])
    assert.equal(
      await readFile(join(destination, file), 'utf8'),
      await readFile(join(root, file), 'utf8'),
      `${file} is not in the package`,
    )
  const files = await readdir(join(destination, 'dist'))
  assert.deepEqual(files.sort(), [
    'charts.cjs',
    'charts.d.cts',
    'charts.d.ts',
    'charts.js',
    'index.cjs',
    'index.d.cts',
    'index.d.ts',
    'index.js',
    'markdown.cjs',
    'markdown.d.cts',
    'markdown.d.ts',
    'markdown.js',
    'shared.cjs',
    'shared.js',
    'styles',
  ])
  const styles = await readdir(join(destination, 'dist/styles'))
  assert.deepEqual(styles.sort(), ['globals.css', 'tokens.css'])

  const declared = Object.keys({ ...dependencies, ...peerDependencies })
  function inspectImports(node, file) {
    if (!node || typeof node !== 'object') return
    let specifier
    if (
      node.type === 'ImportDeclaration' ||
      node.type === 'ExportNamedDeclaration' ||
      node.type === 'ExportAllDeclaration'
    )
      specifier = node.source?.value
    if (node.type === 'ImportExpression') specifier = node.source?.value
    if (node.type === 'CallExpression' && node.callee?.name === 'require')
      specifier = node.arguments[0]?.value
    if (
      typeof specifier === 'string' &&
      !specifier.startsWith('.') &&
      !specifier.startsWith('node:')
    ) {
      assert.ok(
        declared.some((name) => specifier === name || specifier.startsWith(`${name}/`)),
        `${file}: undeclared import ${specifier}`,
      )
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) for (const child of value) inspectImports(child, file)
      else if (value && typeof value === 'object') inspectImports(value, file)
    }
  }
  for (const file of files.filter((name) => /\.(js|cjs)$/.test(name))) {
    inspectImports(parseAst(await readFile(join(destination, 'dist', file), 'utf8')), file)
  }

  for (const file of files.filter((name) => /^(index|markdown|shared)\./.test(name)))
    assert.ok(
      !(await readFile(join(destination, 'dist', file), 'utf8')).includes('recharts'),
      `${file} refers to recharts`,
    )
  const assertNoRecharts = (directory) =>
    assert.ok(!existsSync(join(directory, 'node_modules/recharts')), 'Recharts is not optional')
  assertNoRecharts(fixture)
  assertNoRecharts(destination)

  await writeFile(
    join(fixture, 'esm.mjs'),
    "import { Button, buttonVariants } from '@fx/ui'; if (!Button || !buttonVariants({variant:'destructive'}).includes('bg-destructive')) throw Error('ESM exports');\n",
  )
  await writeFile(
    join(fixture, 'cjs.cjs'),
    "const { Button, buttonVariants } = require('@fx/ui'); if (!Button || !buttonVariants({size:'icon-lg'}).includes('size-(--control-lg)')) throw Error('CJS exports');\n",
  )
  await writeFile(
    join(fixture, 'charts-esm.mjs'),
    "import { BarChart, ChartContainer } from '@fx/ui/charts'; import * as recharts from 'recharts'; if (!ChartContainer || BarChart !== recharts.BarChart) throw Error('ESM charts exports');\n",
  )
  await writeFile(
    join(fixture, 'charts-cjs.cjs'),
    "const { BarChart, ChartContainer } = require('@fx/ui/charts'); if (!ChartContainer || BarChart !== require('recharts').BarChart) throw Error('CJS charts exports');\n",
  )
  await writeFile(
    join(fixture, 'markdown-esm.mjs'),
    "import { Markdown } from '@fx/ui/markdown'; import { createElement } from 'react'; import { renderToString } from 'react-dom/server'; if (!renderToString(createElement(Markdown, null, '*a* &amp;')).includes('<em>a</em> &amp;')) throw Error('ESM Markdown');\n",
  )
  await writeFile(
    join(fixture, 'markdown-cjs.cjs'),
    "const { Markdown } = require('@fx/ui/markdown'); const { createElement } = require('react'); const { renderToString } = require('react-dom/server'); if (!renderToString(createElement(Markdown, null, '*a*')).includes('<em>a</em>')) throw Error('CJS Markdown');\n",
  )
  const scripts = ['esm.mjs', 'cjs.cjs', 'markdown-esm.mjs', 'markdown-cjs.cjs']
  for (const script of scripts) run(process.execPath, [script])

  run('npm', [
    'install',
    '--install-strategy=nested',
    '--ignore-scripts',
    '--no-package-lock',
    '--no-audit',
    '--no-fund',
    '--no-save',
    '@types/react@19.2.14',
    '@types/react-dom@19.2.3',
    'typescript@5.9.3',
    'vite@7.3.1',
    '@tailwindcss/vite@4.2.1',
    '@testing-library/react@16',
    '@testing-library/user-event@14',
    'jsdom@27',
    recharts,
  ])
  run(process.execPath, ['charts-esm.mjs'])
  run(process.execPath, ['charts-cjs.cjs'])

  await writeFile(
    join(fixture, 'accessibility.mjs'),
    await readFile(join(root, 'scripts/test-packed-accessibility.mjs')),
  )
  run(process.execPath, ['accessibility.mjs', 'esm'])
  run(process.execPath, ['accessibility.mjs', 'cjs'])

  await writeFile(
    join(fixture, 'consumer.mts'),
    `import { Button, type ButtonProps } from '@fx/ui'
import { Markdown, type MarkdownProps } from '@fx/ui/markdown'
const props: ButtonProps = { variant: 'destructive', size: 'icon-lg' }
// @ts-expect-error unknown button variant
const bad: ButtonProps = { variant: 'unknown' }
const markdown: MarkdownProps = { children: '*a*', images: true }
void [Button, props, bad, Markdown, markdown]
`,
  )
  await writeFile(
    join(fixture, 'consumer.cts'),
    `import ui = require('@fx/ui')
const props: ui.ButtonProps = { variant: 'outline' }
void [ui.Button, props]
`,
  )
  await writeFile(
    join(fixture, 'charts.mts'),
    `import { BarChart, type ChartConfig, ChartContainer } from '@fx/ui/charts'
const config: ChartConfig = { rain: { label: 'Rain', color: 'var(--chart-1)' } }
// @ts-expect-error a label is not a colour
const bad: ChartConfig = { rain: { color: 1 } }
void [BarChart, ChartContainer, config, bad]
`,
  )
  await writeFile(
    join(fixture, 'charts.cts'),
    `import charts = require('@fx/ui/charts')
const config: charts.ChartConfig = { rain: { label: 'Rain' } }
void [charts.BarChart, charts.ChartContainer, config]
`,
  )
  const chartGuide = await readFile(join(root, 'docs/manual/charts.md'), 'utf8')
  const example = chartGuide.match(/^# Charts[\s\S]*?```tsx\n([\s\S]*?)```/)
  assert.ok(example, 'Missing documented chart example')
  await writeFile(join(fixture, 'example.tsx'), example[1])
  await writeFile(
    join(fixture, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        target: 'ES2022',
        strict: true,
        noEmit: true,
        skipLibCheck: false,
      },
      files: ['consumer.mts', 'consumer.cts'],
    }),
  )
  await writeFile(
    join(fixture, 'tsconfig-charts.json'),
    JSON.stringify({ extends: './tsconfig.json', files: ['charts.mts', 'charts.cts'] }),
  )
  run(join(fixture, 'node_modules/.bin/tsc'), ['-p', 'tsconfig.json'])
  run(join(fixture, 'node_modules/.bin/tsc'), ['-p', 'tsconfig-charts.json'])
  await writeFile(
    join(fixture, 'tsconfig-bundler.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'Bundler',
        target: 'ES2022',
        strict: true,
        noEmit: true,
        skipLibCheck: false,
      },
      files: ['consumer.mts'],
    }),
  )
  await writeFile(
    join(fixture, 'tsconfig-charts-bundler.json'),
    JSON.stringify({
      extends: './tsconfig-bundler.json',
      compilerOptions: { jsx: 'react-jsx' },
      files: ['charts.mts', 'example.tsx'],
    }),
  )
  run(join(fixture, 'node_modules/.bin/tsc'), ['-p', 'tsconfig-bundler.json'])
  run(join(fixture, 'node_modules/.bin/tsc'), ['-p', 'tsconfig-charts-bundler.json'])

  // pnpm resolves dependencies from isolated realpaths, unlike npm's nested layout.
  const isolated = join(fixture, 'pnpm-consumer')
  await mkdir(isolated)
  await writeFile(
    join(isolated, 'package.json'),
    JSON.stringify({
      private: true,
      dependencies: {
        '@fx/ui': `file:../${packed}`,
        react: '19.2.4',
        'react-dom': '19.2.4',
        '@types/react': '19.2.14',
        '@types/react-dom': '19.2.3',
        typescript: '5.9.3',
      },
    }),
  )
  for (const file of [
    'consumer.mts',
    'consumer.cts',
    'tsconfig.json',
    'tsconfig-bundler.json',
    ...scripts,
    'charts.mts',
    'charts.cts',
    'example.tsx',
    'tsconfig-charts.json',
    'tsconfig-charts-bundler.json',
    'charts-esm.mjs',
    'charts-cjs.cjs',
  ]) {
    await writeFile(join(isolated, file), await readFile(join(fixture, file)))
  }
  const pnpm = (...args) =>
    run(
      'npm',
      [
        'exec',
        '--yes',
        '--package',
        'pnpm@10.34.9',
        '--',
        'pnpm',
        ...args,
        '--config.node-linker=isolated',
        '--config.hoist=false',
        '--ignore-scripts',
      ],
      isolated,
    )
  pnpm('install')
  assertNoRecharts(isolated)
  const isolatedTsc = join(isolated, 'node_modules/.bin/tsc')
  run(isolatedTsc, ['-p', 'tsconfig.json'], isolated)
  run(isolatedTsc, ['-p', 'tsconfig-bundler.json'], isolated)
  for (const script of scripts) run(process.execPath, [script], isolated)
  pnpm('add', recharts)
  run(isolatedTsc, ['-p', 'tsconfig-charts.json'], isolated)
  run(isolatedTsc, ['-p', 'tsconfig-charts-bundler.json'], isolated)
  run(process.execPath, ['charts-esm.mjs'], isolated)
  run(process.execPath, ['charts-cjs.cjs'], isolated)

  await mkdir(join(fixture, 'src'))
  const setupGuide = await readFile(join(root, 'docs/manual/getting-started.md'), 'utf8')
  const recipe = setupGuide.match(
    /### 1\. Create your app CSS entrypoint[\s\S]*?```css\n([\s\S]*?)```/,
  )
  assert.ok(recipe, 'Missing documented CSS recipe')
  await writeFile(join(fixture, 'src/index.css'), recipe[1])
  await writeFile(
    join(fixture, 'src/main.js'),
    "import './index.css'\nimport { buttonVariants } from '@fx/ui'\nconsole.log(buttonVariants({ variant: 'destructive', size: 'icon-lg' }))\n",
  )
  await writeFile(
    join(fixture, 'index.html'),
    '<div class="bg-[#123456]"></div><script type="module" src="/src/main.js"></script>\n',
  )
  await writeFile(
    join(fixture, 'vite.config.mjs'),
    "import { defineConfig } from 'vite'\nimport tailwindcss from '@tailwindcss/vite'\nexport default defineConfig({ plugins: [tailwindcss()] })\n",
  )
  run(join(fixture, 'node_modules/.bin/vite'), ['build'])
  const assets = join(fixture, 'dist/assets')
  const cssName = (await readdir(assets)).find((name) => name.endsWith('.css'))
  assert.ok(cssName)
  const css = await readFile(join(assets, cssName))
  const output = css.toString()
  for (const token of [
    'bg-\\[\\#123456\\]',
    'bg-destructive',
    'hover\\:bg-destructive',
    'size-\\(--control-lg\\)',
    '[stroke="#ccc"]',
    '[stroke="#fff"]',
    'background-color:var(--indicator-color)',
    'bg-identity-1',
    'text-identity-8-foreground',
    'border-l-identity-8',
    'prose-sm',
  ]) {
    assert.ok(output.includes(token), `Missing generated CSS: ${token}`)
  }
  assert.ok(!output.includes('hsl(var(--primary))'), 'Invalid nested theme color')
  assert.ok(output.includes('background-color:var(--primary)'), 'Missing usable primary background')
  assert.ok(output.includes('background-color:var(--identity-1)'), 'Missing identity background')
  assert.ok(output.includes('var(--tx-danger'), 'Missing host theme variables')
  assert.match(
    output,
    /--on-tx-danger:\s*color\(\s*from var\(--tx-danger\) xyz-d65(?:[^;}]*\(0?\.1791\d* - y\)\s*\*\s*infinity\b){3}/,
    'Missing legible text on the host danger colour',
  )
  assert.ok(output.includes('[data-slot=prose]'), 'Missing Prose token mapping')
  assert.deepEqual(
    transform({ filename: 'consumer.css', code: css, errorRecovery: true }).warnings,
    [],
  )
  console.log(
    `Packed ESM, CJS, types, charts, Markdown, and Tailwind CSS verified (${css.length} bytes)`,
  )
} finally {
  await rm(fixture, { recursive: true, force: true })
}
