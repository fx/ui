import { createRequire } from 'node:module'
import { join } from 'node:path'
import { build } from 'vite'

const require = createRequire(import.meta.url)
const packages = {
  react: 'react',
  'react-jsx-runtime': 'react/jsx-runtime',
  'react-dom': 'react-dom',
  'react-dom-client': 'react-dom/client',
}

/**
 * React publishes CommonJS only, so a page needs it built as ES modules. One build for all
 * four entries keeps a single copy of React. Returns the code by file name.
 */
export async function buildReact(): Promise<Map<string, string>> {
  process.env.NODE_ENV = 'production'
  const result = await build({
    root: join(import.meta.dirname, '../..'),
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    build: {
      write: false,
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
    ],
  })
  if (!('output' in result)) throw new Error('Expected one build result.')
  return new Map(
    result.output.flatMap((file) => (file.type === 'chunk' ? [[file.fileName, file.code]] : [])),
  )
}
