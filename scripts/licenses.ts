import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, sep } from 'node:path'
import type { OutputAsset, OutputChunk } from 'rollup'

/** The modules whose code is in a build's output. */
export const bundledFiles = (output: (OutputAsset | OutputChunk)[]): string[] =>
  output.flatMap((file) =>
    file.type === 'chunk'
      ? Object.keys(file.modules).filter((id) => file.modules[id]?.renderedLength)
      : [],
  )

/**
 * The directory of the package a file belongs to, or nothing for the library's own files.
 * Also reads module ids with a `\0` prefix or a query, which bundler plugins add. Windows paths
 * come back with forward slashes; elsewhere a backslash is an ordinary character.
 */
export const packageDir = (file: string, separator: string = sep) =>
  (separator === '\\' ? file.replaceAll('\\', '/') : file).match(
    /(?:\b[a-z]:)?\/.*\/node_modules\/(?:@[^/]+\/)?[^/]+/i,
  )?.[0]

/** Minifying drops licence comments, so the licences travel in a file of their own. */
export function writeLicenses(outDir: string, files: string[]): void {
  const dirs = new Set(files.map((file) => packageDir(file)).filter((dir) => dir !== undefined))
  const licenses = [...dirs].map((dir) => {
    const { name, version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    const file = readdirSync(dir).find((entry) => /^licen[cs]e/i.test(entry))
    if (!file) throw new Error(`${name} has no licence file`)
    return `${name} ${version}\n\n${readFileSync(join(dir, file), 'utf8').trim()}\n`
  })
  const text = [...new Set(licenses)].sort().join(`\n${'-'.repeat(80)}\n\n`)
  writeFileSync(join(outDir, 'THIRD-PARTY-LICENSES.txt'), text)
}
