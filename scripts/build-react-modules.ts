// Builds React as browser modules, into dist-react/. See docs/browser-modules.md.
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { build } from 'vite'
import { bundledFiles, writeLicenses } from './licenses'

const require = createRequire(import.meta.url)
const root = join(import.meta.dirname, '..')
const outDir = join(root, 'dist-react')
const packages = {
  react: 'react',
  'react-jsx-runtime': 'react/jsx-runtime',
  'react-dom': 'react-dom',
  'react-dom-client': 'react-dom/client',
}

// React publishes CommonJS only, so a page needs it built as ES modules. One build for all
// four entries keeps a single copy of React.
process.env.NODE_ENV = 'production'
await build({
  root,
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir,
    emptyOutDir: true,
    modulePreload: false,
    rollupOptions: {
      input: Object.fromEntries(Object.entries(packages).map(([file, id]) => [file, `es:${id}`])),
      preserveEntrySignatures: 'strict',
      output: { entryFileNames: '[name].js', chunkFileNames: '[name]-[hash].js' },
    },
  },
  plugins: [
    {
      name: 'es-entries',
      resolveId: (id) => (id.startsWith('es:') ? id : undefined),
      load(id) {
        if (!id.startsWith('es:')) return
        const name = id.slice('es:'.length)
        const exports = Object.keys(require(name)).filter((key) => key !== 'default')
        return `import all from '${name}'\nexport default all\nexport const { ${exports} } = all\n`
      },
    },
    {
      name: 'licenses',
      writeBundle: (_, bundle) => writeLicenses(outDir, bundledFiles(Object.values(bundle))),
    },
  ],
})
console.log('Wrote dist-react/')
