#!/bin/bash
# Go back to an earlier version of the Super Dungeon Crawl Mac app.
#
# Double-click this file in Finder (it opens in Terminal), or run it in
# Terminal:  ./build-earlier-version.command
#
# It lists the recent versions of the code, newest first, and asks which
# one you want:
#   - "ready": built on this Mac before, its disk image was kept in
#     dist/kept, so it opens at once;
#   - the others are built now (about as long as a normal build), in a
#     folder of their own inside the build folder, then kept as well.
# This folder itself stays on the newest code: build-mac-app.command still
# builds the newest version, and opening a "ready" newer one goes forward
# again. Saves, settings and backups are never touched.
#
# Env (optional): as build-mac-app.command (SDC_BUILD, SDC_CRAWL_REF,
# SDC_MAC_ARCH).
set -Eeuo pipefail  # -E: the ERR trap also works inside main()

main() {
  cd "$(dirname "$0")"
  HERE="$(pwd)"
  start=$SECONDS
  # shellcheck source=scripts/ui.sh
  . scripts/ui.sh
  # shellcheck source=scripts/kept-builds.sh
  . scripts/kept-builds.sh

  export SDC_BUILD="${SDC_BUILD:-$(cd .. && pwd)/sdc-build}"
  export SDC_CRAWL_REF="${SDC_CRAWL_REF:-0.35.0}"
  export SDC_MAC_ARCH="${SDC_MAC_ARCH:-$(uname -m)}"
  WT="$SDC_BUILD/earlier-code"   # the earlier code is checked out here

  stopped() {
    [ "$?" != 130 ] || exit 130
    ui_fail "Stopped after $(ui_dur $((SECONDS - start)))."
    printf '    The red lines above say why. Your folder still has the newest code,\n' >&2
    printf '    and build-mac-app.command builds it as usual.\n\n' >&2
    exit 1
  }
  trap stopped ERR

  ui_title "Super Dungeon Crawl ${UI_DOT} go back to an earlier version"

  if ! [ -d .git ] || ! command -v git >/dev/null 2>&1; then
    trap - ERR
    ui_fail "This folder isn't a git checkout, so there are no earlier versions to list."
    exit 1
  fi
  if ! xcode-select -p >/dev/null 2>&1; then
    xcode-select --install >/dev/null 2>&1 || true
    trap - ERR
    ui_fail "Apple's command-line tools aren't installed yet."
    printf '    A window has opened to install them. When it has finished, run this again.\n\n' >&2
    exit 1
  fi

  # The versions: commits that changed the game or the app, newest first.
  # Commits marked [skip ci] only changed build scripts or test helpers.
  # Nothing older than ca7db8a: before it a Mac with only Apple's tools
  # built an app without its tile pictures.
  local floor="" c n=0 subj
  git cat-file -e ca7db8a^{commit} 2>/dev/null && floor=ca7db8a
  LIST=()
  for c in $(git log --format=%h --abbrev=7 --no-merges -n 60 HEAD -- . \
               ':!tools' ':!*.md' ':!CLAUDE.md' 2>/dev/null); do
    [ -z "$floor" ] || git merge-base --is-ancestor "$floor" "$c" || break
    subj="$(git log -1 --format=%s "$c")"
    case "$subj" in *"[skip ci]"*) continue ;; esac
    LIST+=("$c")
    n=$((n + 1))
    [ "$n" -lt 12 ] || break
  done
  if [ "${#LIST[@]}" = 0 ]; then
    trap - ERR
    ui_fail "Found no earlier versions in this folder's history."
    exit 1
  fi

  printf '\n'
  local i=0 when ver tag ready
  for c in "${LIST[@]}"; do
    i=$((i + 1))
    when="$(git log -1 --format=%cd --date=format-local:'%b %d %H:%M' "$c")"
    ver="$(git show "$c:macos/VERSION" 2>/dev/null | tr -d ' \n' | sed 's/^.*-//')"
    subj="$(git log -1 --format=%s "$c")"
    [ "${#subj}" -le 52 ] || subj="${subj:0:49}..."
    ready="$(kept_for "$c")"
    if [ -n "$ready" ]; then tag="${UI_G}ready${UI_0}"; else tag=""; fi
    printf '  %s%2d%s  %s%s%s  %-7s %-52s  %s\n' "$UI_B" "$i" "$UI_0" \
      "$UI_D" "$when" "$UI_0" "${ver:-?}" "$subj" "$tag"
  done
  printf '\n'
  ui_info "\"ready\" opens at once; the others are built first."
  ui_info "1 is the newest. Your folder stays on the newest code either way."
  printf '\n'

  local pick=""
  printf '  Which one? Type its number (Enter to cancel): '
  read -r pick || pick=""
  pick="$(printf '%s' "$pick" | tr -d ' ')"
  [ -n "$pick" ] || { trap - ERR; printf '  Okay, nothing changed.\n\n'; exit 0; }
  case "$pick" in
    *[!0-9]*) c="" ;;
    *) [ "$pick" -ge 1 ] && [ "$pick" -le "${#LIST[@]}" ] && c="${LIST[$((pick - 1))]}" || c="" ;;
  esac
  if [ -z "$c" ]; then
    trap - ERR
    ui_fail "\"$pick\" isn't one of the numbers above. Nothing changed."
    exit 1
  fi
  subj="$(git log -1 --format=%s "$c")"
  ver="$(git show "$c:macos/VERSION" 2>/dev/null | tr -d ' \n')"

  # Same Stone Soup version as now, or say that saves may not carry over
  if ! git show "$c:build-mac-app.command" 2>/dev/null \
       | grep -q "SDC_CRAWL_REF:-$SDC_CRAWL_REF}"; then
    ui_warn "This version uses a different Stone Soup version; saves from"
    ui_warn "newer builds may not load in it."
  fi

  local dmg
  dmg="$(kept_for "$c")"
  if [ -n "$dmg" ]; then
    ui_ok "Opening the kept build of $c  $subj"
  else
    printf '\n'
    ui_kv "Version" "${ver:-?}  $c  $subj"
    ui_kv "Build folder" "$SDC_BUILD"
    # A folder of its own for the earlier code, so this one stays as it is
    mkdir -p "$SDC_BUILD"
    git worktree remove --force "$WT" >/dev/null 2>&1 || true
    rm -rf "$WT"
    git worktree prune >/dev/null 2>&1 || true
    ui_run "Getting the code of $c" "$SDC_BUILD/mac-earlier.log" \
      git worktree add --detach "$WT" "$c"
    local out="$SDC_BUILD/earlier-dist"
    rm -rf "$out"
    (cd "$WT" && SDC_DIST="$out" bash scripts/build-macos.sh all)
    dmg="$(keep_dmg "$c" "${ver:-build}" "$out/super-dungeon-crawl-macos-$SDC_MAC_ARCH.dmg" move)"
    rm -rf "$out"
    git worktree remove --force "$WT" >/dev/null 2>&1 || true
    git worktree prune >/dev/null 2>&1 || true
  fi

  trap - ERR
  ui_kv "Disk image" "$dmg"
  ui_kv "Next" "drag the app onto Applications in the window that opens"
  ui_kv "" "(replacing the app keeps your saves, settings and backups)"
  ui_kv "Newest again" "double-click build-mac-app.command, or pick 1 here"
  printf '\n'
  open "$dmg"
}
main "$@"
exit
