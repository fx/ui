import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { pages } from './routes'

const root = import.meta.dirname
const repository = resolve(root, '../..')
const output = resolve(root, 'dist')

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export default defineConfig({
  root,
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'documentation-routes',
      apply: 'build',
      closeBundle() {
        const index = readFileSync(resolve(output, 'index.html'), 'utf8')
        for (const page of pages) {
          if (page.path === '/') continue
          const file = resolve(output, `.${page.path}index.html`)
          mkdirSync(dirname(file), { recursive: true })
          writeFileSync(
            file,
            index.replace(
              '<title>@fx/ui</title>',
              `<title>${escapeHtml(page.title)} · @fx/ui</title>`,
            ),
          )
        }
        writeFileSync(
          resolve(output, '404.html'),
          index.replace('<title>@fx/ui</title>', '<title>Page not found · @fx/ui</title>'),
        )
        copyFileSync(resolve(repository, 'llms.txt'), resolve(output, 'llms.txt'))
      },
    },
  ],
  resolve: {
    alias: [
      { find: '@fx/ui/charts', replacement: resolve(repository, 'src/charts.ts') },
      { find: '@fx/ui/markdown', replacement: resolve(repository, 'src/markdown.ts') },
      { find: '@fx/ui', replacement: resolve(repository, 'src/index.ts') },
      { find: '@', replacement: resolve(repository, 'src') },
    ],
  },
  build: { outDir: output },
})
