#!/usr/bin/env bash
# Tries, in a scratch clone, a release whose tag carries the build while main carries only source.
#   spike/release-tag.sh <scratch directory> [path to a tx 3.2 executable]
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
scratch=$1
tx=${2:-}
mkdir "$scratch"
git clone -q --no-hardlinks "$root" "$scratch/src"
cd "$scratch/src"
git checkout -q -B main
git remote remove origin
git config user.name Example
git config user.email dev@example.com
git config core.hooksPath /dev/null

never='<0.0.0-0' # no tx satisfies it, so an install without a ref picks from `versions`
previous=''
history=''

manifest() { # version, tx range, versions
  mkdir -p .tx
  cat > .tx/config.json <<JSON
{ "version": "$1", "tx": "$2", "versions": [$3],
  "plugins": [{ "name": "ui", "description": "React components", "entry": "plugin/ui.ts",
    "provides": { "version": "$1" },
    "web": { "module": "plugin/ui.js", "styles": ["plugin/ui.css"] } }] }
JSON
}

release() {
  manifest "$1" "$never" "$history"
  echo "// $1" >> src/index.ts
  git add -A && git commit -qm "chore(main): release $1" && git tag "source-v$1"
  local source build
  source=$(git rev-parse HEAD)
  # The build commit: parents are the previous build and the source it was made from.
  git checkout -q --detach
  mkdir -p plugin && cp -r "$root"/spike/dist/ui/* plugin/
  echo 'export default null' > plugin/ui.ts # tx 3.2 still requires an entry
  manifest "$1" '^3.0.0' ''
  git add -A -f .tx plugin
  build=$(git commit-tree "$(git write-tree)" ${previous:+-p "$previous"} -p "$source" -m "build: $1")
  previous=$build
  git reset -q --hard && git tag "v$1" "$build" && git checkout -q main
  # A later commit on main records the release.
  history="{\"version\":\"$1\",\"ref\":\"$build\",\"tx\":\"^3.0.0\"}${history:+,$history}"
  manifest "$1" "$never" "$history"
  git add -A && git commit -qm "ci: record $1"
}

release 2.0.0
git clone -q --bare . ../ui.git
git remote add origin ../ui.git
if [ -n "$tx" ]; then
  as() { local home=$scratch/$1; shift; mkdir -p "$home"; HOME=$home XDG_DATA_HOME=$home/data XDG_CONFIG_HOME=$home/config "$tx" "$@"; }
  as pinned marketplace add "file://$scratch/ui.git@2.0.0"
  as following marketplace add "file://$scratch/ui.git"
fi
release 2.0.1
git push -q origin main --tags
if [ -n "$tx" ]; then
  for home in pinned following; do as "$home" update; as "$home" marketplace list; done
fi
echo "built files on main: $(git ls-tree -r --name-only main | grep -c '^plugin/' || true)"
git log --oneline --graph --all | head -8
