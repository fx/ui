# Releasing

The `main` branch has only source code. The built [browser modules](browser-modules.md) are in the commits behind the version tags, which are not on `main`. The [functions for tx plugins](cells.md) in `src/cells/` need no build: tx runs the source as the tag has it.

| Tag | Commit |
| --- | --- |
| `v2.0.0`, `v2.0.0-rc.1` | The source, all of `dist-browser/`, and a `.tx/config.json` with the version. It leaves out `.github/workflows/` |
| `ui-v2.0.0` | The release commit on `main`. release-please reads this tag to find the last release |

`v1.0.0` is older than the browser modules: it is a commit on `main` without them.

## Make a pre-release

Run the **Build Tag** workflow on `main` with a pre-release version, without the `v`:

```sh
gh workflow run build-tag.yml --ref main -f version=2.0.0-rc.1
```

It builds the current commit, tests the files in three browsers and pushes the tag `v2.0.0-rc.1`. It refuses a version that already has a `v` tag. Do not make or move version tags by hand.

## Make a release

Merge the pull request that release-please keeps open. The **Release** workflow then:

1. tags the release commit `ui-v<version>` and publishes the npm package,
2. runs **Build Tag**, which builds and tests the browser modules from that tag and pushes the tag `v<version>`,
3. adds the version to `versions` in `.tx/config.json` on `main`, where tx finds the newest release.

If a job fails, use **Re-run failed jobs**. Do not re-run all jobs: release-please would find no new release, and the other jobs would not run.

GitHub allows a re-run only for a limited time, and the built files are kept between jobs for 7 days. After that, finish a release that has no `v<version>` tag yet with:

```sh
gh workflow run build-tag.yml --ref main -f version=2.0.0
```

Do the same if the job says that another version was published after the build was made.

This does steps 2 and 3 from the tag `ui-v2.0.0`. If the tag `v2.0.0` is there and only step 3 is missing, run `git fetch --tags && bun scripts/release-build.ts record 2.0.0` and open a pull request with the change.

## The manifest on main

`.tx/config.json` on `main` names files that only the tags have. Its `tx` range, `<0.0.0-0`, matches no version of tx, so tx never installs `main` itself. It takes the newest release in `versions` instead.

The `entry` of a plugin is source code. The script that makes the commit behind a tag refuses one that is not a file in the current commit. For an entry, tx may fetch only its directory, so nothing in `src/cells/` imports a file from outside it.

Each build commit has all earlier builds in its history, so that `tx update` can move from one to the next.

## Try it locally

```sh
bun run build:browser
bun scripts/release-build.ts commit 0.0.0-test.1
git ls-tree -r --name-only v0.0.0-test.1 .tx dist-browser src/cells
git tag --delete v0.0.0-test.1
```

The script commits what is in `dist-browser/` and changes neither your branch nor your files. It pushes nothing.
