#!/usr/bin/env bash
#------------------------------------------------------------------------------
#
# fork-pages-publish.sh: update the fork's gh-pages branch (GitHub Pages).
#
# Usage:
#   scripts/fork-pages-publish.sh "<commit message>" OPERATION...
#
# Operations, applied in order:
#   put <source-dir> <dest>   Replace <dest> on gh-pages with <source-dir>
#   remove <dest>             Delete <dest> from gh-pages (if present)
#
# Every run also writes the site root: .nojekyll and an index.html that
# redirects to main's preview.
#
# gh-pages holds only generated files, so it is kept as a single commit with
# no history (#7): each update replaces it with a fresh parentless commit.
# The force push carries a lease on the commit that was live when this run
# read gh-pages. Several workflows publish here (branch previews, visual
# regression reports), so if another run updated gh-pages first, the lease
# rejects the push and this script starts over from the new gh-pages, rather
# than dropping the other run's change.
#
# Run from the root of a checkout whose `origin` can push to gh-pages.
#
#------------------------------------------------------------------------------

set -euo pipefail

errorexit () {
  echo "** $1" >&2
  exit 1
}

[ $# -ge 2 ] || errorexit 'Usage: fork-pages-publish.sh "<message>" (put <src> <dest> | remove <dest>)...'
message="$1"
shift

# Check the operations before touching anything.
ops=("$@")
i=0
while [ $i -lt ${#ops[@]} ]; do
  case "${ops[$i]}" in
    put)
      [ $((i + 2)) -lt ${#ops[@]} ] || errorexit "put needs <source-dir> <dest>"
      [ -d "${ops[$((i + 1))]}" ] || errorexit "put: '${ops[$((i + 1))]}' is not a directory"
      dest="${ops[$((i + 2))]}"
      i=$((i + 3))
      ;;
    remove)
      [ $((i + 1)) -lt ${#ops[@]} ] || errorexit "remove needs <dest>"
      dest="${ops[$((i + 1))]}"
      i=$((i + 2))
      ;;
    *)
      errorexit "Unknown operation '${ops[$i]}'"
      ;;
  esac
  case "/${dest}/" in
    */../*|*/./*|//) errorexit "Bad destination '${dest}'" ;;
  esac
  [ "${dest#/}" = "$dest" ] || errorexit "Destination must be relative: '${dest}'"
done

pages="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/fork-gh-pages-$$"
cleanup () {
  git worktree remove --force "$pages" > /dev/null 2>&1 || true
  rm -rf "$pages"
  git worktree prune
}
trap cleanup EXIT

apply_ops () {
  local j=0 src dst
  while [ $j -lt ${#ops[@]} ]; do
    if [ "${ops[$j]}" = put ]; then
      src="${ops[$((j + 1))]}"
      dst="${pages}/${ops[$((j + 2))]}"
      rm -rf "$dst"
      mkdir -p "$(dirname "$dst")"
      cp -R "$src" "$dst"
      j=$((j + 3))
    else
      rm -rf "${pages}/${ops[$((j + 1))]}"
      j=$((j + 2))
    fi
  done
}

write_root () {
  # Serve files as they are (no Jekyll processing).
  touch "${pages}/.nojekyll"
  # Root page: send visitors to main's preview, the fork's current docs.
  cat > "${pages}/index.html" <<'HTML'
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Redirecting to main</title>
<meta http-equiv="refresh" content="0; url=main/">
<link rel="canonical" href="main/">
</head>
<body>
<p>Redirecting to the <a href="main/">main branch preview</a>.</p>
</body>
</html>
HTML
}

attempts=5
for attempt in $(seq 1 $attempts); do
  cleanup
  # Read the live gh-pages, or start empty on the first run.
  if git ls-remote --exit-code --heads origin gh-pages > /dev/null; then
    git fetch -q --depth=1 origin gh-pages
    live=$(git rev-parse FETCH_HEAD)
    git worktree add -q --detach "$pages" "$live"
  else
    live=''
    git worktree add -q --detach "$pages" HEAD
    git -C "$pages" rm -rq --ignore-unmatch .
  fi

  apply_ops
  write_root

  git -C "$pages" add -A
  if [ -n "$live" ] && git -C "$pages" diff --cached --quiet; then
    echo "gh-pages is already up to date."
    exit 0
  fi

  tree=$(git -C "$pages" write-tree)
  commit=$(git -C "$pages" \
    -c user.name="${GIT_AUTHOR_NAME:-github-actions}" \
    -c user.email="${GIT_AUTHOR_EMAIL:-github-actions@github.com}" \
    commit-tree "$tree" -m "$message")
  if git push -q --force-with-lease="gh-pages:${live}" origin "${commit}:refs/heads/gh-pages"; then
    echo "Published to gh-pages: ${message}"
    exit 0
  fi
  echo "gh-pages changed during this run (attempt ${attempt} of ${attempts}); starting over from the new gh-pages." >&2
  sleep $((attempt * 3))
done

errorexit "Couldn't update gh-pages after ${attempts} attempts"
