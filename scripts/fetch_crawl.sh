#!/usr/bin/env bash
# Clone or update a shallow crawl checkout (with submodules) in DIR.
#
#   fetch_crawl.sh DIR
#
# Env: SDC_CRAWL_REF   commit, branch or tag to check out (default master's
#                      head). Builds that should share saves must use the
#                      same commit, so release builds pin it.
#
# A fixed version (a release number such as 0.35.0, or a full 40-character
# commit) that this checkout already holds from a finished earlier fetch is
# not fetched again: the checkout is only reset, so builds after the first
# need no network. Branches (master...) move, so they are always fetched.
# The record of the last finished fetch is .git/sdc-fetched ("REF COMMIT").
set -euo pipefail

CRAWL="${1:?usage: fetch_crawl.sh DIR}"
REF="${SDC_CRAWL_REF:-master}"
URL=https://github.com/crawl/crawl.git

RECORD="$CRAWL/.git/sdc-fetched"

if [ ! -d "$CRAWL/.git" ]; then
  mkdir -p "$CRAWL"
  git -C "$CRAWL" init -q
  git -C "$CRAWL" remote add origin "$URL"
else
  # drop local edits (patches, the patched client); they are re-applied
  git -C "$CRAWL" checkout -q -- . 2>/dev/null || true
  # ...and the files the patches added: left in place, they stop those
  # patches applying again (a second build in the same folder failed at
  # zz-clown-leprechaun.patch). Build products stay, so the compile resumes.
  for p in "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"/patches/*.patch; do
    [ -f "$p" ] || continue
    git -C "$CRAWL" apply --summary "$p" 2>/dev/null | awk '$1 == "create" { print $NF }'
  done | while IFS= read -r f; do
    git -C "$CRAWL" ls-files --error-unmatch -- "$f" >/dev/null 2>&1 || rm -f "$CRAWL/$f"
  done
fi
# Already here? Only for a fixed version, and only if the record of the last
# finished fetch names this very ref and the commit checked out now (a
# checkout of master is tagged locally with the latest release number, so a
# tag alone could pass master's code off as the release).
fixed=0
case "$REF" in
  [0-9]*.[0-9]*) fixed=1 ;;  # release tags: 0.35.0, 0.35-a0
esac
if printf '%s' "$REF" | grep -Eq '^[0-9a-f]{40}$'; then fixed=1; fi
head="$(git -C "$CRAWL" rev-parse -q --verify HEAD 2>/dev/null || true)"
if [ "$fixed" = 1 ] && [ -n "$head" ] && [ -f "$RECORD" ] \
   && [ "$(cat "$RECORD")" = "$REF $head" ]; then
  latest="$(git -C "$CRAWL" describe --tags --exact-match HEAD 2>/dev/null || echo "$REF")"
  echo "crawl $(git -C "$CRAWL" rev-parse --short HEAD) ($latest) in $CRAWL, already here"
  exit 0
fi

rm -f "$RECORD"
git -C "$CRAWL" fetch -q --depth 1 origin "$REF"
git -C "$CRAWL" -c advice.detachedHead=false checkout -q --detach FETCH_HEAD
git -C "$CRAWL" submodule update -q --init --recursive --depth 1

# The shallow clone has no tags, but the build needs `git describe` to work.
# Tag HEAD locally: with the upstream version tag that points at this very
# commit if there is one (a pinned release such as 0.35.0 then reports its
# own version), otherwise with the latest upstream version tag.
tags="$(git -C "$CRAWL" ls-remote --tags origin || true)"
head="$(git -C "$CRAWL" rev-parse HEAD)"
pick() { grep -oE 'refs/tags/0\.[0-9]+[^{^]*' | sed 's,refs/tags/,,' | sort -uV | tail -1 || true; }
latest="$(printf '%s\n' "$tags" | { grep "^$head" || true; } | pick)"
[ -n "$latest" ] || latest="$(printf '%s\n' "$tags" | pick)"
git -C "$CRAWL" -c user.name=local -c user.email=local@localhost \
  tag -f -a "${latest:-0.0-local}" -m local HEAD >/dev/null
# written last: only a fetch that got this far counts as finished
echo "$REF $(git -C "$CRAWL" rev-parse HEAD)" > "$RECORD"
echo "crawl $(git -C "$CRAWL" rev-parse --short HEAD) (${latest:-0.0-local}) in $CRAWL, downloaded"
