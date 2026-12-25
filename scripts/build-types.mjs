import { rm } from 'node:fs/promises'
import { rollup } from 'rollup'
import { dts } from 'rollup-plugin-dts'

// Recharts declarations are inlined with the ones they use: its published types import an
// undeclared redux dependency, and a consumer may not be able to resolve its own dependencies.
const inlined = ['recharts', 'victory-vendor', 'd3-shape', 'd3-path']

for (const name of ['index', 'charts', 'markdown']) {
  const bundle = await rollup({
    input: `dist/types/${name}.d.ts`,
    external: (id) =>
      !/^[./]/.test(id) && !inlined.some((from) => id === from || id.startsWith(`${from}/`)),
    plugins: [dts({ includeExternal: [...inlined, '@types/d3-shape', '@types/d3-path'] })],
  })
  try {
    await bundle.write({ file: `dist/${name}.d.ts`, format: 'es' })
    await bundle.write({ file: `dist/${name}.d.cts`, format: 'es' })
  } finally {
    await bundle.close()
  }
}
await rm('dist/types', { recursive: true })
