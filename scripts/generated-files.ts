import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')

interface GeneratedFiles {
  /** What the files are generated from. */
  source: string
  command: string
  /** Path from the repository root, and content. */
  outputs: readonly (readonly [path: string, content: string])[]
}

function read(path: string): string | undefined {
  try {
    return readFileSync(join(root, path), 'utf8')
  } catch {
    return undefined
  }
}

/** Writes the files. With `--check` it writes nothing and fails if one is out of date. */
export function writeOrCheck({ source, command, outputs }: GeneratedFiles): void {
  if (!process.argv.includes('--check')) {
    for (const [path, content] of outputs) {
      writeFileSync(join(root, path), content)
      console.log(`Wrote ${path}`)
    }
    return
  }
  const stale = outputs.filter(([path, content]) => read(path) !== content)
  for (const [path] of stale) console.error(`${path} is out of date with ${source}.`)
  if (stale.length > 0) {
    console.error(`Run \`${command}\` and commit the result.`)
    process.exit(1)
  }
  console.log(`Files generated from ${source} are up to date.`)
}
