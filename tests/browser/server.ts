// Serves the pages in site/, the built library and React, with a strict content security policy.
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { buildReact } from './react-modules'

const site = join(import.meta.dirname, 'site')
const library = join(import.meta.dirname, '../../dist-browser')
const react = await buildReact()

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

async function load(path: string): Promise<string | Buffer | undefined> {
  if (path.startsWith('/react/')) return react.get(path.slice('/react/'.length))
  const file = path.startsWith('/ui/') ? join(library, path.slice('/ui'.length)) : join(site, path)
  return readFile(file).catch(() => undefined)
}

createServer(async (request, response) => {
  const path = normalize(new URL(request.url ?? '/', 'http://localhost').pathname)
  const body = await load(path)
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
