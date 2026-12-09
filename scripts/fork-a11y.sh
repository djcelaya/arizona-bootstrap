#!/usr/bin/env bash
#------------------------------------------------------------------------------
#
# a11y.sh: automated accessibility check of the docs with axe-core.
#
# Usage:
#   scripts/fork-a11y.sh [--base <git-revision> | --no-base] [--grep <regex>]
#
#   --base     What to compare against (default: origin/main). It is checked
#              out into a temporary git worktree and built there.
#   --no-base  Don't compare; just scan this checkout and list every issue.
#   --grep     Only scan pages whose path matches this regular expression,
#              e.g. --grep components/buttons
#
# Builds this checkout's docs (and the base's), serves them on localhost,
# scans every page with axe-core's WCAG 2.0-2.2 A and AA rules, and compares
# the two: an issue is "new" when this checkout has it and the base doesn't.
# Results go under .a11y/ (gitignored): comment.md (the PR comment),
# summary.json, and the raw scans before.json and after.json.
#
# Exit status:
#   0  no new serious or critical issues (or --no-base)
#   1  new serious or critical issues
#   2  something broke (build failure, page failing to load, crash)
#
# Environment (all optional):
#   A11Y_WORKERS          Pages scanned at once (default 4)
#   A11Y_CHROMIUM_PATH    Use this Chromium binary instead of Playwright's own
#   A11Y_ALLOW_EXTERNAL   Set to 1 to also load web fonts and CDN scripts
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
  exit 2
}

usage='Usage: scripts/fork-a11y.sh [--base <git-revision> | --no-base] [--grep <regex>]'
base_rev='origin/main'
grep_arg=''
while [ $# -gt 0 ]; do
  case "$1" in
    --base) [ $# -ge 2 ] || errorexit "--base needs a revision." ; base_rev="$2" ; shift 2 ;;
    --base=*) base_rev="${1#*=}" ; shift ;;
    --no-base) base_rev='' ; shift ;;
    --grep) [ $# -ge 2 ] || errorexit "--grep needs a pattern." ; grep_arg="$2" ; shift 2 ;;
    --grep=*) grep_arg="${1#*=}" ; shift ;;
    -h|--help) echo "$usage" ; exit 0 ;;
    *) errorexit "Unknown argument '$1'. ${usage}" ;;
  esac
done

if [ -n "$base_rev" ]; then
  git rev-parse --verify -q "${base_rev}^{commit}" > /dev/null \
    || errorexit "Can't find the base revision '${base_rev}' (fetch it first)."
fi

out="${root}/.a11y"
# Outside the repo, so local lint runs never scan it.
base_dir="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/fork-a11y-base-$$"
before_port=9111
after_port=9112
pids=()

cleanup () {
  for pid in "${pids[@]}"; do
    kill "$pid" 2> /dev/null || true
  done
  if [ -n "$base_rev" ]; then
    git worktree remove --force "$base_dir" > /dev/null 2>&1 || true
    git worktree prune
  fi
}
trap cleanup EXIT

rm -rf "$out"
mkdir -p "$out"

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

scan () {
  node scripts/fork-a11y-scan.mjs "$1" "http://localhost:$2" "$3" "$grep_arg" \
    || errorexit "Scanning ${1} failed."
}

if [ -n "$base_rev" ]; then
  echo "Checking out the base (${base_rev})..." >&2
  git worktree add -q --detach "$base_dir" "$base_rev"
  # The base gets its own install: Hugo refuses to read files that resolve
  # outside the folder it builds, and the base should build with the
  # dependencies it declares.
  echo "Installing the base's dependencies..." >&2
  (cd "$base_dir" && npm ci --no-audit --no-fund --silent) \
    || errorexit "Installing the base's dependencies failed."
  echo "Building the base docs..." >&2
  build_docs "$base_dir" "$before_port"
fi
echo "Building this checkout's docs..." >&2
build_docs "$root" "$after_port"

serve "${root}/_site" "$after_port"
echo "Scanning this checkout's docs..." >&2
scan "${root}/_site" "$after_port" "${out}/after.json"

before='-'
if [ -n "$base_rev" ]; then
  serve "${base_dir}/_site" "$before_port"
  # The base is scanned with this checkout's scanner and axe version, so a
  # PR that upgrades axe shows the upgrade's new findings as new.
  echo "Scanning the base docs..." >&2
  scan "${base_dir}/_site" "$before_port" "${out}/before.json"
  before="${out}/before.json"
fi

echo >&2
node scripts/fork-a11y-compare.mjs "$before" "${out}/after.json" "$out"

node -e '
  const s = require(process.argv[1]);
  process.exit(s.errors.length ? 2 : s.blocking ? 1 : 0);
' "${out}/summary.json"
