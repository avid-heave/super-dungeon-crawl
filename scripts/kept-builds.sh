# Disk images of earlier builds, kept so an earlier version can be reopened
# at once (sourced by build-mac-app.command and build-earlier-version.command;
# bash 3.2 compatible, as macOS's /bin/bash is).
#
# Each successful build leaves a copy in dist/kept/, named
#   "Super Dungeon Crawl 1.0.0 build 20 f3e5ca2.dmg"   (version, build, commit)
# (builds before 1.0.0: "Super Dungeon Crawl 1.7.1-mac.18 f3e5ca2.dmg")
# The newest KEPT_MAX copies stay; building the same commit again replaces
# its copy. dist/ is ignored by git, so checkouts and pulls never touch it.

KEPT_MAX=6

# The port's version and build number, from macos/VERSION and macos/BUILD of
# COMMIT (or of the folder as it is): "1.0.0 (build 20)". Builds before
# 1.0.0 had only macos/VERSION, as "1.7.1-mac.18". With "short": "1.0.0 (20)"
# or "mac.18", for lists.
version_label() { # [COMMIT] [short]
  local v b
  if [ -n "${1:-}" ]; then
    # (older commits have no macos/BUILD: not an error)
    v="$(git show "$1:macos/VERSION" 2>/dev/null | tr -d ' \n' || true)"
    b="$(git show "$1:macos/BUILD" 2>/dev/null | tr -d ' \n' || true)"
  else
    v="$(tr -d ' \n' < macos/VERSION 2>/dev/null || true)"
    b="$(tr -d ' \n' < macos/BUILD 2>/dev/null || true)"
  fi
  if [ -n "$b" ]; then
    if [ "${2:-}" = short ]; then printf '%s (%s)' "$v" "$b"
    else printf '%s (build %s)' "$v" "$b"; fi
  elif [ "${2:-}" = short ]; then printf '%s' "${v##*-}"
  else printf '%s' "${v:-?}"; fi
}

kept_dir() { printf '%s/dist/kept' "$HERE"; }

# The kept disk image for COMMIT (7-character id), or nothing
kept_for() { # COMMIT
  local f
  for f in "$(kept_dir)"/*" $1.dmg"; do
    [ -f "$f" ] && { printf '%s' "$f"; return 0; }
  done
  return 0
}

# Copy (or move, with "move") DMG into the kept folder as COMMIT's build,
# then drop all but the newest KEPT_MAX. Prints the kept file's path.
keep_dmg() { # COMMIT VERSION DMG [move]
  local commit=$1 version=$2 dmg=$3 dir old n=0 f
  dir="$(kept_dir)"
  mkdir -p "$dir"
  old="$(kept_for "$commit")"
  [ -z "$old" ] || rm -f "$old"
  f="$dir/Super Dungeon Crawl $version $commit.dmg"
  if [ "${4:-}" = move ]; then mv -f "$dmg" "$f"; else cp -f "$dmg" "$f"; fi
  touch "$f"
  # newest first; names have no newlines
  ls -t "$dir"/*.dmg 2>/dev/null | while IFS= read -r old; do
    n=$((n + 1))
    [ "$n" -le "$KEPT_MAX" ] || rm -f "$old"
  done
  printf '%s' "$f"
}
