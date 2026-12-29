// Makes the commit behind a version tag, which has the browser modules, and records releases.
// See docs/releasing.md. Uses only Node's own modules, so that it runs without an install.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'

interface ReleaseEntry {
  version: string
  ref: string
  tx: string
}

interface Manifest {
  version?: string
  tx: string
  versions?: ReleaseEntry[]
  plugins: { entry?: string }[]
}

const manifestPath = '.tx/config.json'
const versionPath = '.release-please-manifest.json'
const buildBranches = 'refs/heads/release-builds/'
const remoteBuildBranches = 'refs/remotes/origin/release-builds/'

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

const mainVersion = (dir: string, ref: string): string =>
  JSON.parse(git(dir, ['show', `${ref}:${versionPath}`]))['.']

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

function buildRefs(dir: string, ...patterns: string[]): string[] {
  return git(dir, ['for-each-ref', '--format=%(refname)', ...patterns])
    .split('\n')
    .filter((ref) => ref && git(dir, ['ls-tree', '--name-only', ref, 'dist-browser']))
}

function isAncestor(dir: string, ancestor: string, ref: string): boolean {
  return git(dir, ['merge-base', '--all', ancestor, ref]).split('\n').includes(ancestor)
}

function sourceParent(dir: string, build: string): string {
  const source = git(dir, ['rev-parse', `${build}^@`])
    .split('\n')
    .at(-1)
  assert(source, `Build ${build} has no source commit`)
  return source
}

/**
 * Builds available by tag or by their preparation branch, without those another build follows.
 * Tags from before the first build have none.
 */
function latestBuilds(dir: string): string[] {
  const builds = buildRefs(dir, 'refs/tags/v*', buildBranches, remoteBuildBranches).map((ref) =>
    git(dir, ['rev-parse', `${ref}^{commit}`]),
  )
  return builds.length ? git(dir, ['merge-base', '--independent', ...builds]).split('\n') : []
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

function buildManifest(source: Manifest, version: string): Manifest {
  return {
    version,
    tx: supportedTx,
    plugins: source.plugins.map((plugin) => ({ ...plugin, provides: { version } })),
  }
}

function tagBuild(dir: string, version: string, tree: string): void {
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

/** Commits HEAD with dist-browser/ beside the branch, and tags the commit `v<version>`. */
export function commitBuild(dir: string, version: string): void {
  checkVersion(version)
  checkBuild(dir)
  const source = readManifest(dir, 'HEAD')
  const tree = writeTree(dir, buildManifest(source, version))
  checkEntries(dir, tree, source)
  tagBuild(dir, version, tree)
}

function withoutRelease(manifest: Manifest, version: string): Manifest {
  const { versions = [], ...configuration } = manifest
  return { ...configuration, versions: versions.filter((entry) => entry.version !== version) }
}

/** Records the new build on the release branch, replacing an earlier build of this version. */
export function recordRelease(dir: string, version: string): void {
  checkVersion(version)
  assert(!version.includes('-'), `${version} is a pre-release`)
  const path = join(dir, manifestPath)
  const manifest: Manifest = JSON.parse(readFileSync(path, 'utf8'))
  const { versions = [] } = withoutRelease(manifest, version)
  const ref = git(dir, ['rev-parse', '--verify', `refs/tags/v${version}^{commit}`])
  const { tx } = readManifest(dir, ref)
  const existing = manifest.versions?.filter((entry) => entry.version === version)
  if (existing?.length === 1 && existing[0]?.ref === ref && existing[0]?.tx === tx) return
  writeFileSync(path, serialize({ ...manifest, versions: [{ version, ref, tx }, ...versions] }))
}

function tagCommit(dir: string, tag: string): string {
  const ref = `refs/tags/${tag}`
  const refs = git(dir, ['for-each-ref', '--format=%(refname)', ref])
  return refs.split('\n').includes(ref) ? git(dir, ['rev-parse', `${ref}^{commit}`]) : ''
}

function verifyPreparedRelease(dir: string, version: string, revision: string): string {
  checkVersion(version)
  assert(!version.includes('-'), `${version} is a pre-release`)
  const pkg = JSON.parse(git(dir, ['show', `${revision}:package.json`]))
  assert(
    mainVersion(dir, revision) === version && pkg.version === version,
    `The release and package versions must both be ${version}`,
  )
  const manifest = readManifest(dir, revision)
  const entries = manifest.versions?.filter((entry) => entry.version === version) ?? []
  const entry = entries[0]
  assert(entry && entries.length === 1, `The manifest needs exactly one entry for ${version}`)
  const { ref, tx } = entry
  assert(/^[0-9a-f]{40}$/.test(ref) && tx === supportedTx, `Invalid build entry for ${version}`)

  const published = tagCommit(dir, `v${version}`)
  if (published) assert(published === ref, `v${version} points to a different build`)
  const branches = git(dir, [
    'for-each-ref',
    '--format=%(refname)',
    `${buildBranches}${version}`,
    `${remoteBuildBranches}${version}`,
  ])
    .split('\n')
    .filter(
      (branch) =>
        branch === `${buildBranches}${version}` || branch === `${remoteBuildBranches}${version}`,
    )
  if (published !== ref) {
    const reachable = branches.some((branch) => isAncestor(dir, ref, branch))
    assert(reachable, `Build ${ref} is not reachable from a release build branch`)
  }

  // The final parent is the source tree used to build. A squash merge changes the
  // commit ID, so compare trees, allowing precisely the prepared versions entry.
  const source = sourceParent(dir, ref)
  assert(
    !git(dir, [
      'diff',
      '--no-ext-diff',
      '--name-only',
      source,
      revision,
      '--',
      '.',
      `:(exclude)${manifestPath}`,
    ]),
    `Build ${ref} is out of date with the release source`,
  )
  assert(
    isDeepStrictEqual(
      withoutRelease(readManifest(dir, source), version),
      withoutRelease(manifest, version),
    ),
    `Build ${ref} is out of date with the release manifest`,
  )
  assert(
    isDeepStrictEqual(readManifest(dir, ref), buildManifest(manifest, version)),
    `Build ${ref} has the wrong marketplace manifest`,
  )
  for (const file of builtFiles) git(dir, ['cat-file', '-e', `${ref}:${file}`])
  return ref
}

function checkAncestry(dir: string, build: string, mergedSource?: string): void {
  for (const tag of buildRefs(dir, 'refs/tags/v*')) {
    const previous = git(dir, ['rev-parse', `${tag}^{commit}`])
    if (isAncestor(dir, previous, build)) continue
    // A pre-release from main after the stable merge already follows the stable
    // build. Its tag can appear before recovery publishes the stable tag.
    if (
      mergedSource &&
      tag.includes('-') &&
      isAncestor(dir, build, previous) &&
      isAncestor(dir, mergedSource, sourceParent(dir, previous))
    )
      continue
    throw new Error(`Build ${build} does not follow ${tag}`)
  }
}

/** Verifies the prospective merge against the tested build and already tagged builds. */
export function verifyRelease(dir: string, version: string, revision = 'HEAD'): string {
  const build = verifyPreparedRelease(dir, version, revision)
  checkAncestry(dir, build)
  return build
}

/** Prepares the same tested tree after a new pre-release, with that build in its history. */
export function advanceRelease(dir: string, version: string): boolean {
  let previous: string
  try {
    previous = verifyPreparedRelease(dir, version, 'HEAD')
  } catch {
    // A missing or stale tree has to go through the ordinary preparation build.
    return false
  }
  tagBuild(dir, version, git(dir, ['rev-parse', `${previous}^{tree}`]))
  recordRelease(dir, version)
  return true
}

/** Finds the current stable release and verifies its merged source if publication is incomplete. */
export function planRelease(dir: string): { version: string; source: string; build?: string } {
  const version = mainVersion(dir, 'HEAD')
  checkVersion(version)
  const tag = tagCommit(dir, `ui-v${version}`)
  if (tag && tagCommit(dir, `v${version}`)) return { version, source: tag }
  const source = git(dir, ['log', '--first-parent', '-1', '--format=%H', 'HEAD', '--', versionPath])
  assert(source && (!tag || tag === source), `ui-v${version} points to a different source commit`)
  const build = verifyPreparedRelease(dir, version, source)
  checkAncestry(dir, build, source)
  return { version, source, build }
}

if (import.meta.main) {
  const [command, version = ''] = process.argv.slice(2)
  const dir = join(import.meta.dirname, '..')
  if (command === 'commit') commitBuild(dir, version)
  else if (command === 'record') recordRelease(dir, version)
  else if (command === 'verify') console.log(verifyRelease(dir, version))
  else if (command === 'advance') console.log(advanceRelease(dir, version))
  else if (command === 'plan') console.log(JSON.stringify(planRelease(dir)))
  else
    assert(
      false,
      'Usage: bun scripts/release-build.ts commit|record|verify|advance <version>, or plan',
    )
}
