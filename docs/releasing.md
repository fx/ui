# Releasing

The `main` branch has only source code. The commits behind the version tags contain the built [browser modules](browser-modules.md). The [functions for tx plugins](cells.md) in `src/cells/` need no build because tx runs their source.

| Tag | Commit |
| --- | --- |
| `v2.0.0`, `v2.0.0-rc.1` | The source, all of `dist-browser/`, and a `.tx/config.json` with the version. It leaves out `.github/workflows/` |
| `ui-v2.0.0` | The release commit on `main`. Release Please reads it to find the last release |

`v1.0.0` is older than the browser modules: it is a commit on `main` without them.

## Make a pre-release

Run the **Build Tag** workflow on `main` with a pre-release version, without the `v`:

```sh
gh workflow run build-tag.yml --ref main -f version=2.0.0-rc.1
```

It builds the current commit, tests the files in three browsers and pushes the tag `v2.0.0-rc.1`. It refuses a version that already has a `v` tag. Do not make or move version tags by hand.

## Make a release

The **Release** workflow maintains one Release Please pull request. It builds the browser modules from the prospective merge and checks their sizes, declarations and behavior in three browsers. It then pushes the build commit to `release-builds/<version>` and records its full hash in the pull request's `.tx/config.json`. A change to the release source needs a fresh build. Keep the build branches available so tx can fetch the recorded commit as soon as the pull request merges.

After a push to `main`, wait for **Release** to prepare the pull request against the latest `main`. GitHub's checks can still show a result from the previous base until the pull request updates. Wait for **Verify Prepared Release** and the other CI checks to pass on the updated revision before merging. The release App starts CI automatically. When the workflow uses GitHub's default token, a maintainer may have to approve the resulting CI run.

Merging that pull request brings the version entry to `main`. The **Release** workflow verifies that the merged source matches the prepared build, publishes the npm package to GitHub Packages, creates the GitHub release at `ui-v<version>`, and tags the same browser build commit as `v<version>`. Publication stops if the entry is missing or stale. The release pull request is the only change to `main`.

If a job fails, use **Re-run failed jobs**. You can also run **Release** on `main` again, including after the original artifacts expire:

```sh
gh workflow run release.yml --ref main
```

The workflow resumes the current release using the source commit that introduced the version and the browser build already recorded there.

If **Verify Merged Release** rejects the merge because the pull request had a stale or missing build entry, revert that squash merge and remove the `autorelease: pending` label from the reverted pull request. Run **Release** to propose the version again from the updated `main`.

## The manifest on main

`.tx/config.json` on `main` names files that only the tags have. Its `tx` range, `<0.0.0-0`, matches no version of tx, so tx never installs `main` itself. It takes the newest release in `versions` instead.

The `entry` of a plugin is source code. The script that makes the commit behind a tag refuses one that is not a file in that commit. For an entry, tx may fetch only its directory, so nothing in `src/cells/` imports a file from outside it.

Each build commit follows earlier prepared builds and tagged builds. When a pre-release is tagged while a tested stable release is waiting to merge, the workflow also advances the stable candidate to follow that pre-release. It keeps the tested stable files and updates the pull request's entry as part of the same push.

## Try it locally

```sh
bun run build:browser
bun scripts/release-build.ts commit 0.0.0-test.1
git ls-tree -r --name-only v0.0.0-test.1 .tx dist-browser src/cells
git tag --delete v0.0.0-test.1
```

The script commits what is in `dist-browser/` and changes neither your branch nor your files. It pushes nothing.
