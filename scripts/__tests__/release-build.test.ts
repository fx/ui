// @vitest-environment node
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  advanceRelease,
  builtFiles,
  commitBuild,
  planRelease,
  recordRelease,
  verifyRelease,
} from '../release-build'

const root = join(import.meta.dirname, '../..')
const manifestPath = '.tx/config.json'
const sourceManifest = readFileSync(join(root, manifestPath), 'utf8')
/** The manifest of the temporary repositories. The real one gains a version with each release. */
const startManifest = `${JSON.stringify({ ...JSON.parse(sourceManifest), versions: [] }, null, 2)}\n`
const font = 'dist-browser/fonts/mono.woff2'
const entry = 'src/cells/index.ts'

// The tests run many Git commands, which take long on a busy machine.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 })

let repo: string

const git = (...args: string[]) =>
  execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: 'pipe' }).trim()

function write(path: string, content: string): void {
  mkdirSync(dirname(join(repo, path)), { recursive: true })
  writeFileSync(join(repo, path), content)
}

function commitSource(message: string): string {
  git('add', '--all')
  git('commit', '--quiet', '--allow-empty', '--message', message)
  return git('rev-parse', 'HEAD')
}

const parents = (ref: string) => git('show', '--no-patch', '--format=%P', ref).split(' ')
const manifestAt = (ref: string) => JSON.parse(git('show', `${ref}:${manifestPath}`))
const readManifest = () => readFileSync(join(repo, manifestPath), 'utf8')

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'fx-ui-release-build-'))
  git('init', '--quiet', '--initial-branch=main')
  git('config', 'user.name', 'Example')
  git('config', 'user.email', 'dev@example.com')
  git('config', 'commit.gpgsign', 'false')
  write('.gitignore', 'dist-browser/\n')
  write('.github/workflows/ci.yml', 'name: CI\n')
  write('.github/notes.txt', 'notes\n')
  write('package.json', '{"name":"example","version":"1.0.0"}\n')
  write('.release-please-manifest.json', '{".":"1.0.0"}\n')
  write('src/core.ts', 'export {}\n')
  write(entry, 'tx.provide({})\n')
  write(manifestPath, startManifest)
  commitSource('source')
  for (const file of builtFiles) write(file, `${file}\n`)
  write('dist-browser/index.css', '@font-face{src:url(fonts/mono.woff2)}')
  write(font, 'font')
})

afterEach(() => {
  rmSync(repo, { recursive: true, force: true })
})

describe('commitBuild', () => {
  it('tags a commit with the source, the build and no workflows', () => {
    commitBuild(repo, '2.0.0-rc.1')
    expect(git('ls-tree', '-r', '--name-only', 'v2.0.0-rc.1').split('\n').sort()).toEqual(
      [
        '.github/notes.txt',
        '.gitignore',
        '.release-please-manifest.json',
        manifestPath,
        'package.json',
        entry,
        'src/core.ts',
        font,
        ...builtFiles,
      ].sort(),
    )
    expect(git('show', `v2.0.0-rc.1:${entry}`)).toBe('tx.provide({})')
    expect(git('show', 'v2.0.0-rc.1:dist-browser/core.js')).toBe('dist-browser/core.js')
    expect(git('show', '--no-patch', '--format=%B', 'v2.0.0-rc.1')).toBe('build: 2.0.0-rc.1')
    expect(git('cat-file', '-t', 'v2.0.0-rc.1')).toBe('commit')
  })

  it('writes the version and the supported tx versions to the manifest', () => {
    commitBuild(repo, '2.0.0')
    const { plugins } = JSON.parse(startManifest)
    expect(manifestAt('v2.0.0')).toEqual({
      version: '2.0.0',
      tx: '^3.4.0',
      plugins: plugins.map((plugin: object) => ({ ...plugin, provides: { version: '2.0.0' } })),
    })
  })

  it('leaves the branch, the index and the working tree alone', () => {
    write('src/staged.ts', 'export {}\n')
    git('add', 'src/staged.ts')
    write('src/core.ts', 'changed\n')
    const state = () => [git('rev-parse', 'main'), git('status', '--porcelain')]
    const before = state()
    commitBuild(repo, '2.0.0')
    expect(state()).toEqual(before)
    expect(git('ls-tree', '--name-only', 'v2.0.0', 'src/')).toBe('src/cells\nsrc/core.ts')
    expect(git('show', 'v2.0.0:src/core.ts')).toBe('export {}')
  })

  it('follows the previous build, whether a pre-release or a release', () => {
    git('tag', 'v1.0.0')
    commitBuild(repo, '2.0.0-rc.1')
    expect(parents('v2.0.0-rc.1')).toEqual([git('rev-parse', 'main')])

    for (const [version, previous] of [
      ['2.0.0', 'v2.0.0-rc.1'],
      ['2.1.0-rc.1', 'v2.0.0'],
      ['2.0.1', 'v2.1.0-rc.1'],
    ] as const) {
      const source = commitSource(`source of ${version}`)
      commitBuild(repo, version)
      expect(parents(`v${version}`)).toEqual([git('rev-parse', previous), source])
    }
  })

  it('joins builds that do not follow each other', () => {
    commitBuild(repo, '2.0.0')
    const first = git('rev-parse', 'v2.0.0')
    git('tag', '--delete', 'v2.0.0')
    commitSource('change')
    commitBuild(repo, '2.1.0')
    git('tag', 'v2.0.0', first)
    const second = git('rev-parse', 'v2.1.0')

    commitBuild(repo, '2.2.0')
    const joined = parents('v2.2.0')
    expect(joined.slice(0, -1).sort()).toEqual([first, second].sort())
    expect(joined.at(-1)).toBe(git('rev-parse', 'main'))

    commitBuild(repo, '2.3.0')
    expect(parents('v2.3.0')).toEqual([git('rev-parse', 'v2.2.0'), git('rev-parse', 'main')])
  })

  it.each([
    '',
    '2.0',
    'v2.0.0',
    '2.0.0-01',
    '2.0.0-',
    '2.0.0+build',
    '2.0.0\n',
  ])('refuses the version %j', (version) => {
    expect(() => commitBuild(repo, version)).toThrow('is not a version')
    expect(git('tag')).toBe('')
  })

  it('refuses a version that has a tag', () => {
    git('tag', 'v2.0.0')
    expect(() => commitBuild(repo, '2.0.0')).toThrow('already exists')
    expect(git('rev-parse', 'v2.0.0')).toBe(git('rev-parse', 'main'))
  })

  it.each([...builtFiles, font])('refuses a build without %s', (file) => {
    rmSync(join(repo, file))
    expect(() => commitBuild(repo, '2.0.0')).toThrow(`${file} is missing`)
    expect(git('tag')).toBe('')
  })
})

describe('the entry of a plugin', () => {
  const refuses = () => {
    expect(() => commitBuild(repo, '2.0.0')).toThrow(`${entry} is not a file in the commit`)
    expect(git('tag')).toBe('')
  }

  it('must be in the current commit, not only on disk', () => {
    git('rm', '--quiet', '--cached', entry)
    git('commit', '--quiet', '--message', 'remove')
    expect(existsSync(join(repo, entry))).toBe(true)
    refuses()
  })

  it.each(['directory', 'link'])('must not be a %s', (kind) => {
    rmSync(join(repo, entry))
    if (kind === 'link') symlinkSync('../core.ts', join(repo, entry))
    else write(`${entry}/index.ts`, 'tx.provide({})\n')
    commitSource(kind)
    refuses()
  })
})

describe('the entry in the manifest', () => {
  it.each([
    ':/src/cells/index.ts',
    './src/cells/index.ts',
    'src/cells/*.ts',
    '.github/workflows/ci.yml',
  ])('must be the path of a file in the tagged commit, not %s', (path) => {
    write(manifestPath, startManifest.replace(entry, path))
    commitSource('manifest')
    expect(() => commitBuild(repo, '2.0.0')).toThrow(`${path} is not a file in the commit`)
    expect(git('tag')).toBe('')
  })
})

describe('recordRelease', () => {
  it('adds releases to the manifest, newest first', () => {
    commitBuild(repo, '2.0.0')
    commitBuild(repo, '2.1.0')
    recordRelease(repo, '2.0.0')
    recordRelease(repo, '2.1.0')
    expect(JSON.parse(readManifest())).toEqual({
      ...JSON.parse(startManifest),
      versions: [
        { version: '2.1.0', ref: git('rev-parse', 'v2.1.0'), tx: '^3.4.0' },
        { version: '2.0.0', ref: git('rev-parse', 'v2.0.0'), tx: '^3.4.0' },
      ],
    })
  })

  it('keeps the format the linter expects', () => {
    commitBuild(repo, '2.0.0')
    recordRelease(repo, '2.0.0')
    const recorded = readManifest()
    const formatted = execFileSync(
      join(root, 'node_modules/.bin/biome'),
      ['format', `--stdin-file-path=${manifestPath}`],
      { cwd: root, encoding: 'utf8', input: recorded },
    )
    expect(formatted).toBe(recorded)
  })

  it('changes nothing when the release is already recorded', () => {
    commitBuild(repo, '2.0.0')
    commitBuild(repo, '2.1.0')
    recordRelease(repo, '2.0.0')
    recordRelease(repo, '2.1.0')
    const recorded = readManifest()
    recordRelease(repo, '2.0.0')
    expect(readManifest()).toBe(recorded)
  })

  it('replaces the entry when release preparation is repeated', () => {
    commitBuild(repo, '1.9.0')
    recordRelease(repo, '1.9.0')
    commitBuild(repo, '2.0.0')
    recordRelease(repo, '2.0.0')
    const original = git('rev-parse', 'v2.0.0')
    git('update-ref', 'refs/heads/release-builds/2.0.0', original)
    git('tag', '--delete', 'v2.0.0')
    commitSource('source changed')
    commitBuild(repo, '2.0.0')
    recordRelease(repo, '2.0.0')
    expect(JSON.parse(readManifest()).versions).toEqual([
      { version: '2.0.0', ref: git('rev-parse', 'v2.0.0'), tx: '^3.4.0' },
      { version: '1.9.0', ref: git('rev-parse', 'v1.9.0'), tx: '^3.4.0' },
    ])
    expect(git('merge-base', original, 'v2.0.0')).toBe(original)
  })

  it('refuses a pre-release and a version without a tag', () => {
    commitBuild(repo, '2.0.0-rc.1')
    commitBuild(repo, '2.0.0')
    recordRelease(repo, '2.0.0')
    const recorded = readManifest()
    expect(() => recordRelease(repo, '2.0.0-rc.1')).toThrow('is a pre-release')
    expect(() => recordRelease(repo, '2.1.0')).toThrow('v2.1.0')
    expect(readManifest()).toBe(recorded)
  })
})

describe('the prepared release', () => {
  const version = '2.0.0'
  const candidate = 'refs/heads/release-builds/2.0.0'
  function bumpVersion() {
    write('package.json', '{"name":"example","version":"2.0.0"}\n')
    write('.release-please-manifest.json', '{".":"2.0.0"}\n')
    return commitSource('chore: release 2.0.0')
  }
  function prepare() {
    commitBuild(repo, version)
    recordRelease(repo, version)
    const build = git('rev-parse', `v${version}`)
    git('update-ref', candidate, build)
    git('tag', '--delete', `v${version}`)
    commitSource('ci: prepare the release')
    return build
  }

  it('publishes the rebuilt candidate and recovers a failed tag without writing to main', () => {
    // The bare remote lives inside the git directory so it cannot enter a commit.
    const remote = join(repo, '.git', 'remote.git')
    git('init', '--bare', '--initial-branch=main', remote)
    git('remote', 'add', 'origin', remote)
    git('push', 'origin', 'main')
    git('switch', '-c', 'release')
    bumpVersion()
    const stale = prepare()
    git('push', 'origin', 'release', candidate)

    git('switch', 'main')
    write('src/core.ts', 'export const released = true\n')
    commitSource('main advanced')
    git('push', 'origin', 'main')
    commitBuild(repo, '2.0.0-rc.1')
    git('push', 'origin', 'refs/tags/v2.0.0-rc.1')
    expect(git('merge-base', stale, 'v2.0.0-rc.1')).toBe(stale)

    // Check the exact tree GitHub would present for a merge at this point.
    git('switch', 'release')
    git('merge', '--no-edit', 'main')
    expect(() => verifyRelease(repo, version)).toThrow('out of date')
    git('reset', '--hard', 'main')
    bumpVersion()
    git('push', '--force', 'origin', 'release')
    expect(() => verifyRelease(repo, version)).toThrow('exactly one entry')
    const rebuilt = prepare()
    expect(git('merge-base', rebuilt, 'v2.0.0-rc.1')).toBe(git('rev-parse', 'v2.0.0-rc.1'))
    git('push', '--atomic', 'origin', 'release', candidate)
    const prepared = git('rev-parse', 'release')

    git('switch', 'main')
    commitBuild(repo, '2.0.0-rc.2')
    const rc = git('rev-parse', 'v2.0.0-rc.2')
    git('switch', 'release')
    expect(() => verifyRelease(repo, version)).toThrow('does not follow refs/tags/v2.0.0-rc.2')
    expect(advanceRelease(repo, version)).toBe(true)
    const build = git('rev-parse', 'v2.0.0')
    expect(git('rev-parse', `${build}^{tree}`)).toBe(git('rev-parse', `${rebuilt}^{tree}`))
    expect(git('merge-base', build, rc)).toBe(rc)
    git('tag', '--delete', 'v2.0.0')
    git('update-ref', candidate, build)
    commitSource('ci: advance the release build')
    const publish = (expected: string) =>
      git(
        'push',
        '--atomic',
        `--force-with-lease=refs/heads/release:${expected}`,
        'origin',
        'release',
        candidate,
        'refs/tags/v2.0.0-rc.2',
      )
    expect(() => publish(rebuilt)).toThrow()
    expect(git('ls-remote', 'origin', 'refs/tags/v2.0.0-rc.2')).toBe('')
    expect(git('ls-remote', 'origin', candidate).split('\t')[0]).toBe(rebuilt)
    publish(prepared)
    expect(verifyRelease(repo, version)).toBe(build)

    git('switch', 'main')
    git('merge', '--squash', 'release')
    const source = commitSource('chore: release 2.0.0')
    git('push', 'origin', 'main')
    expect(planRelease(repo)).toEqual({ source, version, build })
    git('tag', 'ui-v2.0.0', source)
    git('push', 'origin', 'refs/tags/ui-v2.0.0')

    // A run failed after the source tag. More commits on main and a later RC
    // do not change which tree and build a new run must publish.
    write('src/core.ts', 'export const released = false\n')
    const later = commitSource('next change')
    git('push', 'origin', 'main')
    commitBuild(repo, '2.1.0-rc.1')
    git('push', 'origin', 'refs/tags/v2.1.0-rc.1')
    expect(git('merge-base', build, 'v2.1.0-rc.1')).toBe(build)
    expect(planRelease(repo)).toEqual({ source, version, build })
    git('tag', 'v2.0.0', build)
    git('push', 'origin', 'refs/tags/v2.0.0')
    expect(planRelease(repo)).toEqual({ source, version })
    expect(git('ls-remote', 'origin', 'refs/heads/main').split('\t')[0]).toBe(later)
    expect(git('ls-remote', 'origin', candidate).split('\t')[0]).toBe(build)
    expect(git('ls-remote', 'origin', 'refs/tags/v2.0.0').split('\t')[0]).toBe(build)
  })

  it('refuses an invalid merge and prepares the version again after its revert', () => {
    git('tag', 'ui-v1.0.0')
    git('tag', 'v1.0.0')
    const previous = git('rev-parse', 'main')
    git('switch', '-c', 'release')
    bumpVersion()
    expect(() => planRelease(repo)).toThrow('exactly one entry')
    prepare()
    git('switch', 'main')
    git('merge', '--squash', 'release')
    write('src/core.ts', 'changed after preparing\n')
    const merged = commitSource('squash with additional source')
    expect(() => planRelease(repo)).toThrow('out of date')
    expect(git('tag', '--list', 'v2.0.0')).toBe('')

    git('revert', '--no-edit', merged)
    expect(planRelease(repo)).toEqual({ version: '1.0.0', source: previous })
    git('switch', '-C', 'release', 'main')
    bumpVersion()
    const build = prepare()
    git('switch', 'main')
    git('merge', '--squash', 'release')
    const source = commitSource('chore: release 2.0.0')
    expect(planRelease(repo)).toEqual({ source, version, build })
  })

  it('requires an advertised build even when the object exists locally', () => {
    bumpVersion()
    prepare()
    git('update-ref', '-d', candidate)
    expect(() => verifyRelease(repo, version)).toThrow('not reachable')
  })
})

describe('the manifest on the main branch', () => {
  const manifest = JSON.parse(sourceManifest)

  it('offers the components, the charts and Markdown, from files the build makes', () => {
    expect(manifest.plugins.map(({ name }: { name: string }) => name)).toEqual([
      'ui',
      'ui-charts',
      'ui-markdown',
    ])
    for (const { web } of manifest.plugins)
      for (const file of [web.module, web.types, ...web.styles]) expect(builtFiles).toContain(file)
  })

  it('has functions for plugins only in `ui`, from a file in the source', () => {
    const entries = manifest.plugins.map((plugin: { entry?: string }) => plugin.entry)
    expect(entries).toEqual([entry, undefined, undefined])
    expect(existsSync(join(root, entry))).toBe(true)
  })

  it('supports no version of tx, because the branch has no build', () => {
    expect(manifest.tx).toBe('<0.0.0-0')
  })

  it('has the format that a record writes', () => {
    expect(sourceManifest).toBe(`${JSON.stringify(manifest, null, 2)}\n`)
  })
})
