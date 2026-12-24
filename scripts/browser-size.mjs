// Records the size of dist-browser/ in browser-size.json, or with --check compares the two.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { compareSizes } from './compare-sizes.mjs'

const root = join(import.meta.dirname, '..')
const dist = join(root, 'dist-browser')
const recordPath = join(root, 'browser-size.json')

function measure() {
  const files = readdirSync(dist).filter((file) => /\.(js|css)$/.test(file))
  const sizes = files.sort().map((file) => {
    const data = readFileSync(join(dist, file))
    return [
      file,
      {
        raw: data.length,
        gzip: gzipSync(data, { level: 9 }).length,
        brotli: brotliCompressSync(data).length,
      },
    ]
  })
  // Font files are compressed already.
  const fonts = readdirSync(join(dist, 'fonts')).map((file) => statSync(join(dist, 'fonts', file)))
  const raw = fonts.reduce((total, { size }) => total + size, 0)
  return Object.fromEntries([...sizes, ['fonts', { files: fonts.length, raw }]])
}

const measured = measure()
console.table(measured)
if (process.argv.includes('--check')) {
  const differences = compareSizes(JSON.parse(readFileSync(recordPath, 'utf8')), measured)
  for (const difference of differences) console.error(difference)
  if (differences.length > 0) {
    console.error('If this is intended, run `bun run size` and commit browser-size.json.')
    process.exit(1)
  }
} else {
  writeFileSync(recordPath, `${JSON.stringify(measured, null, 2)}\n`)
}
