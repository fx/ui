# Releasing

The `main` branch has only source code. The built [browser modules](browser-modules.md) are in the commits behind the version tags, which are not on `main`.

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

It builds the current commit, tests the files in three browsers and pushes the tag `v2.0.0-rc.1`. It refuses a version that already has a tag. Do not make or move version tags by hand.

## Make a release

Merge the pull request that release-please keeps open. The **Release** workflow then:

1. tags the release commit `ui-v<version>` and publishes the npm package,
2. builds and tests the browser modules and pushes the tag `v<version>`,
3. adds the version to `versions` in `.tx/config.json` on `main`, where tx finds the newest release.

If a job fails, use **Re-run failed jobs**. Do not re-run all jobs: release-please would find no new release, and the other jobs would not run.

## The manifest on main

`.tx/config.json` on `main` names files that only the tags have. Its `tx` range, `<0.0.0-0`, matches no version of tx, so tx never installs `main` itself. It takes the newest release in `versions` instead.

Each build commit has the previous build as a parent, so that `tx update` can move from one to the next.

## Try it locally

```sh
bun run build:browser
bun scripts/release-build.ts commit 0.0.0-test.1
git ls-tree -r --name-only v0.0.0-test.1 .tx dist-browser
git tag --delete v0.0.0-test.1
```

The script commits what is in `dist-browser/` and changes neither your branch nor your files. It pushes nothing.
