import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import { sharedChunk } from './scripts/shared-chunk'

const __dirname = dirname(fileURLToPath(import.meta.url))
const manifest = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8'))
const externalPackages = Object.keys({
  ...manifest.dependencies,
  ...manifest.peerDependencies,
})

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    dts({
      include: ['src'],
      exclude: [
        'src/cells/**',
        '**/*.test-d.tsx',
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/*.stories.tsx',
      ],
      outDir: 'dist/types',
      rollupTypes: false,
      compilerOptions: { declarationMap: false },
    }),
  ],
  build: {
    lib: {
      entry: {
        index: resolve(__dirname, 'src/index.ts'),
        charts: resolve(__dirname, 'src/charts.ts'),
        markdown: resolve(__dirname, 'src/markdown.ts'),
      },
    },
    rollupOptions: {
      external: (id) => externalPackages.some((name) => id === name || id.startsWith(`${name}/`)),
      output: [
        {
          format: 'es',
          entryFileNames: '[name].js',
          chunkFileNames: 'shared.js',
          manualChunks: sharedChunk,
        },
        {
          format: 'cjs',
          entryFileNames: '[name].cjs',
          chunkFileNames: 'shared.cjs',
          manualChunks: sharedChunk,
        },
      ],
    },
    cssCodeSplit: false,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
})
