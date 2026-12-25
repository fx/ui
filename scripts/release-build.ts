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
  plugins: { entry?: string }[]
}

const manifestPath = '.tx/config.json'

/** The first tx that accepts a plugin with only a browser module, such as `ui-charts`, is 3.4.0. */
const supportedTx = '^3.4.0'

/** What `bun run build:browser` makes, except the fonts, which the stylesheet names. */
export const builtFiles = [
  'core.js',
  'charts.js',
  'markdown.js',
  'shared.js',
  'index.css',
  'core.d.ts',
  'charts.d.ts',
  'markdown.d.ts',
  'llms.txt',
  'LICENSE',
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

/** The tree has the source of HEAD, without workflows. A link or a directory is no entry. */
function checkEntries(dir: string, tree: string, { plugins }: Manifest): void {
  // Each line is `<mode> <type> <object>\t<path>`, and the mode of a file starts with 100.
  const files = git(dir, ['ls-tree', '-r', '-z', tree])
    .split('\0')
    .filter((line) => line.startsWith('100'))
    .map((line) => line.slice(line.indexOf('\t') + 1))
  for (const { entry } of plugins)
    if (entry !== undefined) assert(files.includes(entry), `${entry} is not a file in the commit`)
}

const serialize = (manifest: Manifest) => `${JSON.stringify(manifest, null, 2)}\n`

/**
 * The commits of the version tags that have a build, without those another one already follows:
 * one commit, or more when builds do not follow each other. Tags from before the first build have none.
 */
function latestBuilds(dir: string): string[] {
  const lines = (text: string) => text.split('\n').filter(Boolean)
  const builds = lines(git(dir, ['for-each-ref', '--format=%(refname)', 'refs/tags/v*']))
    .filter((tag) => git(dir, ['ls-tree', '--name-only', tag, 'dist-browser']))
    .map((tag) => git(dir, ['rev-parse', `${tag}^{commit}`]))
  return builds.length ? lines(git(dir, ['merge-base', '--independent', ...builds])) : []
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
  const source = readManifest(dir, 'HEAD')
  const tree = writeTree(dir, {
    version,
    tx: supportedTx,
    plugins: source.plugins.map((plugin) => ({
      ...plugin,
      provides: { version },
    })),
  })
  checkEntries(dir, tree, source)
  // `tx update` only moves to a commit that has the installed one in its history.
  const parents = [...latestBuilds(dir), git(dir, ['rev-parse', 'HEAD'])]
  const commit = git(dir, [
    'commit-tree',
    ...parents.flatMap((parent) => ['-p', parent]),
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
  const ref = git(dir, ['rev-parse', '--verify', `refs/tags/v${version}^{commit}`])
  const { tx } = readManifest(dir, ref)
  const recorded = versions.find((entry) => entry.version === version)
  if (recorded) {
    const same = recorded.ref === ref && recorded.tx === tx
    assert(same, `${version} is already recorded differently`)
    return
  }
  writeFileSync(path, serialize({ ...manifest, versions: [{ version, ref, tx }, ...versions] }))
}

if (import.meta.main) {
  const [command, version = ''] = process.argv.slice(2)
  const run = { commit: commitBuild, record: recordRelease }[command ?? '']
  assert(run, 'Usage: bun scripts/release-build.ts commit|record <version>')
  run(join(import.meta.dirname, '..'), version)
}
