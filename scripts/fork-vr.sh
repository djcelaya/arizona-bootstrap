#!/usr/bin/env bash
#------------------------------------------------------------------------------
#
# fork-vr.sh: visual regression between two versions of the docs, both built
# and served on this machine.
#
# Usage:
#   scripts/fork-vr.sh [--base <git-revision> | --astro] [--grep <pattern>]
#
#   --base   What to compare against (default: origin/main). It is checked
#            out into a temporary git worktree and built there.
#   --astro  Compare this checkout's Hugo docs ("before") with its Astro docs
#            (site/astro.config.ts, "after"), for the Hugo-to-Astro
#            migration. Pages only Astro builds are reported as new, pages
#            only Hugo builds as removed.
#   --grep   Only compare pages whose path matches (Playwright's --grep),
#            e.g. --grep components/buttons
#
# The "after" side is this checkout as it is. Both builds are served on
# localhost and the browser loads nothing else (no web fonts, no CDN
# scripts), so the comparison doesn't depend on the network or its timing.
# Results go under .vr-baselines/ (gitignored): report/ (HTML report),
# summary.json, and the screenshots.
#
# Environment (all optional):
#   VR_WORKERS        Pages screenshotted at once (default 4)
#   VR_CHROMIUM_PATH  Use this Chromium binary instead of Playwright's own
#   VR_ALLOW_EXTERNAL Set to 1 to also load web fonts and CDN scripts (closer
#                     to the real docs, but timing-dependent)
#
# Exits 0 when the comparison ran, whether or not pages changed, and 1 when
# something broke (build failure, page failing to load, crash).
#
# Needs: npm dependencies installed in this checkout, Playwright's Chromium
# (npx playwright install chromium), python3 (to serve the builds).
#
#------------------------------------------------------------------------------

set -euo pipefail

cd "$(dirname "$0")/.."
root=$(pwd)

errorexit () {
  echo "** $1" >&2
  exit 1
}

usage='Usage: scripts/fork-vr.sh [--base <git-revision> | --astro] [--grep <pattern>]'
base_rev='origin/main'
base_given=false
astro=false
grep_args=()
while [ $# -gt 0 ]; do
  case "$1" in
    --base) [ $# -ge 2 ] || errorexit "--base needs a revision." ; base_rev="$2" ; base_given=true ; shift 2 ;;
    --base=*) base_rev="${1#*=}" ; base_given=true ; shift ;;
    --astro) astro=true ; shift ;;
    --grep) [ $# -ge 2 ] || errorexit "--grep needs a pattern." ; grep_args=(--grep "$2") ; shift 2 ;;
    --grep=*) grep_args=(--grep "${1#*=}") ; shift ;;
    -h|--help) echo "$usage" ; exit 0 ;;
    *) errorexit "Unknown argument '$1'. ${usage}" ;;
  esac
done

if [ "$astro" = true ]; then
  [ "$base_given" = false ] || errorexit "--astro compares this checkout with itself; it can't take --base."
  [ -f site/astro.config.ts ] || errorexit "--astro needs the Astro docs site (site/astro.config.ts)."
else
  git rev-parse --verify -q "${base_rev}^{commit}" > /dev/null \
    || errorexit "Can't find the base revision '${base_rev}' (fetch it first)."
fi

out="${root}/.vr-baselines"
# Outside the repo, so local lint runs never scan it.
base_dir="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/fork-vr-base-$$"
before_port=9101
after_port=9102
pids=()

cleanup () {
  for pid in "${pids[@]}"; do
    kill "$pid" 2> /dev/null || true
  done
  git worktree remove --force "$base_dir" > /dev/null 2>&1 || true
  git worktree prune
}
trap cleanup EXIT

rm -rf "$out"
mkdir -p "$out"

# Build CSS, JS and docs in a directory, for serving on a localhost port.
build_docs () {
  local dir="$1" port="$2"
  (
    cd "$dir"
    export AZ_SITE_HOST="http://localhost:${port}" AZ_SITE_BASE_URL='' AZ_QUIET=1
    npm run --silent docs-serve-config
    npm run --silent dist > /dev/null
    npm run --silent docs-build > /dev/null
  ) || errorexit "Building the docs in ${dir} failed."
}

if [ "$astro" = true ]; then
  # Both sides come from this checkout: Hugo builds to _site, Astro to
  # _site-astro, each for its own port.
  echo "Building this checkout's Hugo docs..." >&2
  build_docs "$root" "$before_port"
  echo "Building this checkout's Astro docs..." >&2
  (
    export AZ_SITE_HOST="http://localhost:${after_port}" AZ_SITE_BASE_URL=''
    npm run --silent astro-build > /dev/null
  ) || errorexit "Building the Astro docs failed."
  before_site="${root}/_site"
  after_site="${root}/_site-astro"
else
  echo "Checking out the base (${base_rev})..." >&2
  git worktree add -q --detach "$base_dir" "$base_rev"
  # The base gets its own install: Hugo refuses to read files that resolve
  # outside the folder it builds, so this checkout's node_modules can't be
  # shared, and the base should build with the dependencies it declares.
  echo "Installing the base's dependencies..." >&2
  (cd "$base_dir" && npm ci --no-audit --no-fund --silent) \
    || errorexit "Installing the base's dependencies failed."

  echo "Building the base docs..." >&2
  build_docs "$base_dir" "$before_port"
  echo "Building this checkout's docs..." >&2
  build_docs "$root" "$after_port"
  before_site="${base_dir}/_site"
  after_site="${root}/_site"
fi

serve () {
  local dir="$1" port="$2"
  python3 -m http.server "$port" --bind 127.0.0.1 --directory "$dir" > /dev/null 2>&1 &
  pids+=("$!")
  for _ in $(seq 1 50); do
    curl -sf -o /dev/null "http://localhost:${port}/" && return 0
    sleep 0.2
  done
  errorexit "The local server for ${dir} didn't start on port ${port}."
}
serve "$before_site" "$before_port"
serve "$after_site" "$after_port"

export VR_BEFORE_URL="http://localhost:${before_port}"
export VR_AFTER_URL="http://localhost:${after_port}"
export VR_SITE_DIR="$after_site"
export VR_PAGES_FILE="${out}/pages.json"
config='playwright.fork-vr.config.ts'

# Failures in either pass are sorted out by the summary below.
echo "Screenshotting the base..." >&2
VR_PASS=before npx playwright test -c "$config" --update-snapshots=all ${grep_args[@]+"${grep_args[@]}"} || true
echo "Screenshotting this checkout and comparing..." >&2
VR_PASS=after npx playwright test -c "$config" ${grep_args[@]+"${grep_args[@]}"} || true

echo >&2
node scripts/fork-vr-summary.mjs "$before_site" "$after_site"
