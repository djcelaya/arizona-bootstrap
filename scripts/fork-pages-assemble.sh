#!/usr/bin/env bash
#------------------------------------------------------------------------------
#
# fork-pages-assemble.sh: put the fork's GitHub Pages site together from
# workflow artifacts (see .github/workflows/fork-pages.yml).
#
# Usage:
#   scripts/fork-pages-assemble.sh <output-dir>
#
# For every branch of the repository, takes the newest unexpired artifact
#   pages-preview-<slug>     -> <output-dir>/<slug>/
#   pages-vr-report-<slug>   -> <output-dir>/vr-reports/<slug>/
# where <slug> is the branch name with anything but A-Z a-z 0-9 . _ -
# turned into -. Artifacts of deleted branches are left out, so a deleted
# branch disappears from the site. The site root redirects to main/.
#
# GitHub Pages sites are limited to 1 GB. A visual regression report over
# VR_REPORT_MAX_MB (default 300) is replaced by a page that links to the
# report's artifact for download, and so is the largest report while the
# whole site is over SITE_MAX_MB (default 950).
#
# Needs: gh (authenticated, e.g. GH_TOKEN), unzip, and GITHUB_REPOSITORY
# (owner/repo), which GitHub Actions sets.
#
#------------------------------------------------------------------------------

set -euo pipefail

errorexit () {
  echo "** $1" >&2
  exit 1
}

[ $# -eq 1 ] || errorexit 'Usage: scripts/fork-pages-assemble.sh <output-dir>'
[ -n "${GITHUB_REPOSITORY:-}" ] || errorexit 'Set GITHUB_REPOSITORY to owner/repo.'

site="$1"
repo="$GITHUB_REPOSITORY"
server="${GITHUB_SERVER_URL:-https://github.com}"
report_max_mb="${VR_REPORT_MAX_MB:-300}"
site_max_mb="${SITE_MAX_MB:-950}"
work="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/fork-pages-assemble-$$"

rm -rf "$site" "$work"
mkdir -p "$site/vr-reports" "$work"
trap 'rm -rf "$work"' EXIT

size_mb () {
  du -sm "$1" | cut -f1
}

# Newest unexpired artifact with this exact name, as "<id> <run id>", or
# nothing. The API's name filter is an exact match.
newest_artifact () {
  gh api -X GET "repos/${repo}/actions/artifacts" -f name="$1" -f per_page=100 \
    --jq '[.artifacts[] | select(.expired | not)] | sort_by(.created_at) | last | select(. != null) | "\(.id) \(.workflow_run.id)"'
}

# Download artifact <id> and unpack it into <dir>.
unpack () {
  local id="$1" dir="$2"
  gh api "repos/${repo}/actions/artifacts/${id}/zip" > "${work}/artifact.zip"
  mkdir -p "$dir"
  unzip -q "${work}/artifact.zip" -d "$dir"
  rm -f "${work}/artifact.zip"
}

# Replace a report too big for Pages with a page linking to its download.
stub_report () {
  local dir="$1" slug="$2" why="$3" link="$4"
  rm -rf "$dir"
  mkdir -p "$dir"
  cat > "${dir}/index.html" <<HTML
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Visual regression report: ${slug}</title></head>
<body>
<h1>Visual regression report: ${slug}</h1>
<p>This report is ${why}, too large for GitHub Pages.
<a href="${link}">Download it from the workflow run</a> and open <code>index.html</code>.</p>
</body>
</html>
HTML
}

declare -A report_link=()
declare -A report_branch=()

branches=$(gh api --paginate "repos/${repo}/branches?per_page=100" --jq '.[].name')
while IFS= read -r branch; do
  [ -n "$branch" ] || continue
  slug=$(printf '%s' "$branch" | sed -e 's#[^A-Za-z0-9._-]#-#g')
  case "$slug" in
    ''|.|..|vr-reports|gh-pages)
      echo "Skipping branch '${branch}': no site folder can be named '${slug}'."
      continue ;;
  esac

  found=$(newest_artifact "pages-preview-${slug}")
  if [ -n "$found" ]; then
    read -r id run <<< "$found"
    unpack "$id" "${site}/${slug}"
    echo "Preview:   ${branch} (run ${run})"
  fi

  found=$(newest_artifact "pages-vr-report-${slug}")
  if [ -n "$found" ]; then
    read -r id run <<< "$found"
    dir="${site}/vr-reports/${slug}"
    unpack "$id" "$dir"
    link="${server}/${repo}/actions/runs/${run}/artifacts/${id}"
    mb=$(size_mb "$dir")
    if [ "$mb" -gt "$report_max_mb" ]; then
      stub_report "$dir" "$slug" "${mb} MB" "$link"
      echo "VR report: ${branch} (run ${run}): ${mb} MB, linked for download instead"
    else
      report_link[$slug]="$link"
      report_branch[$slug]="$branch"
      echo "VR report: ${branch} (run ${run}): ${mb} MB"
    fi
  fi
done <<< "$branches"

# Keep the whole site under the Pages limit, largest reports first.
while [ "$(size_mb "$site")" -gt "$site_max_mb" ]; do
  largest=''
  largest_mb=0
  for slug in "${!report_link[@]}"; do
    mb=$(size_mb "${site}/vr-reports/${slug}")
    if [ "$mb" -gt "$largest_mb" ]; then
      largest="$slug"
      largest_mb="$mb"
    fi
  done
  [ -n "$largest" ] || errorexit "The site is $(size_mb "$site") MB without any report, over the ${site_max_mb} MB limit."
  stub_report "${site}/vr-reports/${largest}" "$largest" "${largest_mb} MB" "${report_link[$largest]}"
  unset "report_link[$largest]"
  echo "Site over ${site_max_mb} MB: the ${largest_mb} MB report of ${report_branch[$largest]} is linked for download instead."
done

cat > "${site}/index.html" <<'HTML'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Redirecting to the main branch preview</title>
<meta http-equiv="refresh" content="0; url=main/">
<link rel="canonical" href="main/">
</head>
<body>
<p>Redirecting to the <a href="main/">main branch preview</a>.</p>
</body>
</html>
HTML

echo "Site: $(size_mb "$site") MB"
