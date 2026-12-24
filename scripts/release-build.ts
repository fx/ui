// Makes the commit behind a version tag, which has the browser modules, and records releases.
// See docs/releasing.md. Uses only Node's own modules, so that it runs without an install.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

interface Manifest {
  version?: string
  tx: string
  versions?: { version: string; ref: string; tx: string }[]
  plugins: object[]
}

const manifestPath = '.tx/config.json'

/** The first tx that accepts a plugin with only a browser module is 3.4.0. */
const supportedTx = '^3.4.0'

/** What `bun run build:browser` makes, except the fonts, which the stylesheet names. */
export const builtFiles = [
  'core.js',
  'charts.js',
  'shared.js',
  'index.css',
  'core.d.ts',
  'charts.d.ts',
  'THIRD-PARTY-LICENSES.txt',
].map((file) => `dist-browser/${file}`)

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function git(dir: string, args: string[], options: { input?: string; index?: string } = {}) {
  const { input = '', index } = options
  const env = index ? { ...process.env, GIT_INDEX_FILE: index } : process.env
  return execFileSync('git', args, { cwd: dir, env, input, encoding: 'utf8', stdio: 'pipe' }).trim()
}

/** Semantic versioning without build metadata, because versions that differ only there are equal. */
function checkVersion(version: string): void {
  const number = '(0|[1-9]\\d*)'
  const identifier = `(${number}|\\d*[a-zA-Z-][\\da-zA-Z-]*)`
  const pattern = `^${number}\\.${number}\\.${number}(-${identifier}(\\.${identifier})*)?$`
  assert(new RegExp(pattern).test(version), `${JSON.stringify(version)} is not a version`)
}

function checkBuild(dir: string): void {
  const check = (file: string) => assert(existsSync(join(dir, file)), `${file} is missing`)
  builtFiles.forEach(check)
  const css = readFileSync(join(dir, 'dist-browser/index.css'), 'utf8')
  for (const [, font] of css.matchAll(/url\((fonts\/[^)]+)\)/g)) check(`dist-browser/${font}`)
}

const readManifest = (dir: string, ref: string): Manifest =>
  JSON.parse(git(dir, ['show', `${ref}:${manifestPath}`]))

const serialize = (manifest: Manifest) => `${JSON.stringify(manifest, null, 2)}\n`

/** The newest version tag that has a build. Tags from before the first build have none. */
function previousBuild(dir: string): string | undefined {
  const format = '--format=%(refname)'
  const tags = git(dir, ['for-each-ref', '--sort=-creatordate', format, 'refs/tags/v*'])
  return tags
    .split('\n')
    .find((tag) => tag && git(dir, ['ls-tree', '--name-only', tag, 'dist-browser']))
}

function writeTree(dir: string, manifest: Manifest): string {
  const temporary = mkdtempSync(join(tmpdir(), 'fx-ui-index-'))
  const index = join(temporary, 'index')
  try {
    git(dir, ['read-tree', 'HEAD'], { index })
    // The token of a workflow may not push workflow files that differ from the main branch.
    git(dir, ['rm', '-r', '--cached', '--quiet', '--ignore-unmatch', '.github/workflows'], {
      index,
    })
    git(dir, ['add', '--force', 'dist-browser'], { index })
    const blob = git(dir, ['hash-object', '-w', '--stdin'], { input: serialize(manifest) })
    git(dir, ['update-index', '--add', '--cacheinfo', `100644,${blob},${manifestPath}`], { index })
    return git(dir, ['write-tree'], { index })
  } finally {
    rmSync(temporary, { recursive: true, force: true })
  }
}

/** Commits HEAD with dist-browser/ beside the branch, and tags the commit `v<version>`. */
export function commitBuild(dir: string, version: string): void {
  checkVersion(version)
  checkBuild(dir)
  const tree = writeTree(dir, {
    version,
    tx: supportedTx,
    plugins: readManifest(dir, 'HEAD').plugins.map((plugin) => ({
      ...plugin,
      provides: { version },
    })),
  })
  // `tx update` only moves to a commit that has the installed one in its history.
  const parents = [previousBuild(dir), 'HEAD'].filter((parent) => parent !== undefined)
  const commit = git(dir, [
    'commit-tree',
    ...parents.flatMap((parent) => ['-p', git(dir, ['rev-parse', `${parent}^{commit}`])]),
    '-m',
    `build: ${version}`,
    tree,
  ])
  git(dir, ['tag', '--no-sign', `v${version}`, commit])
}

/** Adds a release to the list in which tx finds the newest version it can install. */
export function recordRelease(dir: string, version: string): void {
  checkVersion(version)
  assert(!version.includes('-'), `${version} is a pre-release`)
  const path = join(dir, manifestPath)
  const manifest: Manifest = JSON.parse(readFileSync(path, 'utf8'))
  const { versions = [] } = manifest
  assert(!versions.some((entry) => entry.version === version), `${version} is already recorded`)
  const ref = git(dir, ['rev-parse', '--verify', `refs/tags/v${version}^{commit}`])
  const { tx } = readManifest(dir, ref)
  writeFileSync(path, serialize({ ...manifest, versions: [{ version, ref, tx }, ...versions] }))
}

if (import.meta.main) {
  const [command, version = ''] = process.argv.slice(2)
  const run = { commit: commitBuild, record: recordRelease }[command ?? '']
  assert(run, 'Usage: bun scripts/release-build.ts commit|record <version>')
  run(join(import.meta.dirname, '..'), version)
}
