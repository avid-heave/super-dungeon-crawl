#!/bin/bash
# Build the Super Dungeon Crawl Mac app on this Mac, in one go.
#
# Double-click this file in Finder (it opens in Terminal), or run it in
# Terminal:  ./build-mac-app.command
#
# It checks for Apple's command-line tools, updates this folder to the
# newest code of its branch, builds Stone Soup 0.35.0 with the fork's
# changes, and opens the finished disk image. Build files go to a folder
# "sdc-build" next to this one; delete it any time (the next build is
# then slower). Saves are never touched.
#
# Each build also keeps a copy of its disk image in dist/kept (the newest
# six): build-earlier-version.command reopens one at once, or builds an
# earlier version, if something in a new build is broken.
#
# Env (optional): SDC_BUILD (build folder), SDC_CRAWL_REF (Stone Soup
# version, default 0.35.0), SDC_NO_UPDATE=1 (build this folder as it is).
set -Eeuo pipefail  # -E: the ERR trap also works inside main()

# All of it inside a function, read in full before anything runs: the
# "git pull" below can replace this very file, and bash reads a script as
# it goes, so a changed file would otherwise run half-old, half-new lines.
main() {
  cd "$(dirname "$0")"
  HERE="$(pwd)"
  start=$SECONDS
  # shellcheck source=scripts/ui.sh
  . scripts/ui.sh
  # shellcheck source=scripts/kept-builds.sh
  . scripts/kept-builds.sh

  stopped() {
    [ "$?" != 130 ] || exit 130  # Ctrl+C: build-macos.sh already said so
    ui_fail "The build stopped after $(ui_dur $((SECONDS - start)))."
    printf '    The red lines above say why. To get help, share them and the\n' >&2
    printf '    log file named there.\n\n' >&2
    exit 1
  }
  trap stopped ERR

  ui_title "Super Dungeon Crawl ${UI_DOT} building the Mac app"

  # 1. Apple's command-line tools (compiler, git, make)
  if ! xcode-select -p >/dev/null 2>&1; then
    xcode-select --install >/dev/null 2>&1 || true
    trap - ERR
    ui_fail "Apple's command-line tools aren't installed yet."
    printf '    A window has opened to install them. When it has finished, run this again.\n\n' >&2
    exit 1
  fi

  # 2. The newest code of this branch
  if [ -z "${SDC_NO_UPDATE:-}" ] && [ -d .git ]; then
    if out="$(git pull --ff-only 2>&1)"; then
      case "$out" in
        *"Already up to date"*) ui_ok "Code is up to date" ;;
        *) ui_ok "Got the newest code" ;;
      esac
    else
      ui_warn "Couldn't update; building the code that's here."
      printf '%s\n' "$out" | tail -3 | sed 's/^/    /' >&2
    fi
  fi
  ui_kv "Build" "$(tr -d ' \n' < macos/VERSION 2>/dev/null || echo '?')"
  subject="$(git log -1 --format=%s 2>/dev/null || true)"
  [ "${#subject}" -le 60 ] || subject="${subject:0:57}..."
  ui_kv "Code" "$(git rev-parse --short HEAD 2>/dev/null || echo '?')  $subject"

  # 3. Build: Stone Soup, the app, the disk image (prints its own progress)
  export SDC_BUILD="${SDC_BUILD:-$(cd .. && pwd)/sdc-build}"
  export SDC_CRAWL_REF="${SDC_CRAWL_REF:-0.35.0}"
  # this Mac's own chip (arm64 on Apple silicon): needs nothing but Apple's tools
  export SDC_MAC_ARCH="${SDC_MAC_ARCH:-$(uname -m)}"
  ui_kv "Build folder" "$SDC_BUILD"
  bash scripts/build-macos.sh all

  # 4. Done: keep a copy for going back later, open the disk image (drag
  # the app to Applications to install)
  trap - ERR
  dmg="$HERE/dist/super-dungeon-crawl-macos-$SDC_MAC_ARCH.dmg"
  if [ -d .git ] && [ -z "$(git status --porcelain --untracked-files=no 2>/dev/null)" ]; then
    keep_dmg "$(git rev-parse --short=7 HEAD)" \
      "$(tr -d ' \n' < macos/VERSION 2>/dev/null || echo build)" "$dmg" >/dev/null \
      || ui_warn "Couldn't keep a copy of this build in dist/kept."
  fi
  ui_kv "Next" "drag the app onto Applications in the window that opens"
  ui_kv "" "(replacing the old app keeps your saves, settings and backups)"
  ui_kv "Go back" "if this build is broken, double-click build-earlier-version.command"
  printf '\n'
  open "$dmg"
}
main "$@"
exit
