// A page host with no bundler: modules by address, an import map, one stylesheet.
//   /?style=link|module|inject|string|none&screen=screen|chart&frame=1&csp=0&self=1&css=<delay ms>
// CORS=0 in the environment drops the cross-origin header.
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transform } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const types = { js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' }
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

const wrappers = {
  // `with { type: "css" }`: the browser parses the sheet as a module.
  module: `import sheet from './ui.css' with { type: 'css' }
document.adoptedStyleSheets.push(sheet)
export * from './ui.js'`,
  // The module adds its own <link> and waits for it.
  inject: `const link = document.createElement('link')
link.rel = 'stylesheet'
link.href = new URL('./ui.css', import.meta.url).href
await new Promise((done, fail) => { link.onload = done; link.onerror = fail; document.head.append(link) })
export * from './ui.js'`,
  // The sheet as a string inside a script, in a <style> element.
  string: () => `const style = document.createElement('style')
style.textContent = ${JSON.stringify(readFileSync(resolve(here, 'dist/ui/ui.css'), 'utf8'))}
document.head.append(style)
export * from './ui.js'`,
}

function page(query, origin) {
  const style = query.get('style') ?? 'link'
  const at = (path) => `${origin}${path}`
  const delay = query.get('css') ? `?css=${query.get('css')}` : ''
  const imports = {
    react: at('/vendor/react.js'),
    'react/jsx-runtime': at('/vendor/react-jsx-runtime.js'),
    'react-dom': at('/vendor/react-dom.js'),
    'react-dom/client': at('/vendor/react-dom-client.js'),
    'tx:ui': at(wrappers[style] ? `/ui/ui.${style}.js` : '/ui/ui.js'),
    'tx:ui-charts': at('/ui/charts.js'),
  }
  const self = query.get('self') ? "'self'" : origin
  const csp = `default-src 'none'; script-src ${self} 'nonce-n'; style-src ${self}; font-src ${self}; img-src ${self}; connect-src ${self}; frame-src 'self'`
  const body = `<!doctype html><html><head><meta charset="utf-8"><title>Browser modules</title>
<script nonce="n">window.violations=[];document.addEventListener('securitypolicyviolation',(e)=>violations.push(e.effectiveDirective+' '+e.blockedURI+' '+e.sample))</script>
<script nonce="n" type="importmap">${JSON.stringify({ imports })}</script>
${style === 'link' ? `<link rel="stylesheet" href="${at(`/ui/ui.css${delay}`)}">` : ''}
</head><body><div id="root"></div>
<script nonce="n" type="module">
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import Screen from '${at(`/site/${query.get('screen') ?? 'screen'}.tsx`)}'
createRoot(document.getElementById('root')).render(createElement(Screen))
</script></body></html>`
  return { csp, body }
}

createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`)
  const query = url.searchParams
  const send = (type, body, extra = {}) => {
    response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store', ...extra })
    response.end(body)
  }
  // A frame without an origin fetches modules and fonts as cross-origin requests.
  const open = process.env.CORS === '0' ? {} : { 'access-control-allow-origin': '*' }
  try {
    if (url.pathname === '/') {
      const { csp, body } = page(query, url.origin)
      const policy = query.get('csp') === '0' ? {} : { 'content-security-policy': csp }
      if (!query.get('frame')) return send('text/html', body, policy)
      query.delete('frame')
      return send(
        'text/html',
        `<!doctype html><iframe sandbox="allow-scripts allow-forms" style="width:1000px;height:700px;border:0" src="/?${query}"></iframe>`,
      )
    }
    const wrapper = url.pathname.match(/^\/ui\/ui\.(\w+)\.js$/)?.[1]
    if (wrapper) {
      const source = wrappers[wrapper]
      return send(types.js, typeof source === 'string' ? source : source(), open)
    }
    if (url.pathname.startsWith('/site/')) {
      const source = readFileSync(resolve(here, `.${url.pathname}`), 'utf8')
      const { code } = await transform(source, { loader: 'tsx', jsx: 'automatic' })
      return send(types.js, code, open)
    }
    if (/^\/(ui|vendor)\/[\w./-]+$/.test(url.pathname) && !url.pathname.includes('..')) {
      if (query.get('css')) await wait(Number(query.get('css')))
      const extension = url.pathname.split('.').pop()
      return send(types[extension], readFileSync(resolve(here, `dist${url.pathname}`)), open)
    }
  } catch (error) {
    console.error(error.message)
  }
  response.writeHead(404).end()
}).listen(Number(process.env.PORT ?? 4173))
