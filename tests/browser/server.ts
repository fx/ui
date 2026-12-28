// Serves the pages in site/, the built library and React, with a strict content security policy.
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, posix } from 'node:path'
import { build } from 'vite'

const site = join(import.meta.dirname, 'site')
const library = join(import.meta.dirname, '../../dist-browser')
const react = join(import.meta.dirname, '../../dist-react')

const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

// The nonce is for the inline import map. A real server makes a new one for every response.
const policy = [
  "default-src 'none'",
  "script-src 'self' 'nonce-import-map'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

/** The charts of the library with the newest Recharts it supports, instead of the locked one. */
async function buildNewestCharts(): Promise<string> {
  process.env.NODE_ENV = 'production'
  const src = join(import.meta.dirname, '../../src')
  const result = await build({
    root: join(src, '..'),
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    resolve: {
      alias: [
        { find: '@', replacement: src },
        { find: /^recharts$/, replacement: 'recharts-newest' },
      ],
    },
    build: {
      write: false,
      target: 'es2022',
      modulePreload: false,
      rollupOptions: {
        input: join(src, 'charts.ts'),
        external: /^react(-dom)?(\/|$)/,
        preserveEntrySignatures: 'strict',
      },
    },
  })
  const [module, ...others] = 'output' in result ? result.output : []
  if (module?.type !== 'chunk' || others.length > 0) throw new Error('Expected one module.')
  return module.code
}

const newest = '/recharts-newest/'
const newestCharts = await buildNewestCharts()

/** The same page, with the charts of `buildNewestCharts`. */
function withNewestCharts(page: string): string {
  const parts = page.split('"/ui/charts.js"')
  if (parts.length !== 2) throw new Error('Expected one address of the charts in the page.')
  return parts.join(`"${newest}charts.js"`)
}

async function read(path: string): Promise<string | Buffer> {
  if (path === `${newest}charts.js`) return newestCharts
  if (path.startsWith(newest) && path.endsWith('.html'))
    return withNewestCharts(await readFile(join(site, path.slice(newest.length)), 'utf8'))
  return readFile(locate(path))
}

function locate(path: string): string {
  if (path.startsWith('/ui/')) return join(library, path.slice('/ui'.length))
  if (path.startsWith('/react/')) return join(react, path.slice('/react'.length))
  return join(site, path)
}

createServer(async (request, response) => {
  const path = posix.normalize(new URL(request.url ?? '/', 'http://localhost').pathname)
  const body = await read(path).catch((error) => {
    // A missing file is only a wrong address.
    if (error.code !== 'ENOENT') console.error(error)
  })
  if (body === undefined) {
    response.writeHead(404).end()
    return
  }
  response.writeHead(200, {
    'content-type': types[extname(path)] ?? 'application/octet-stream',
    'content-security-policy': policy,
  })
  response.end(body)
}).listen(4173, 'localhost')
