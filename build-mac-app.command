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
# Env (optional): SDC_BUILD (build folder), SDC_CRAWL_REF (Stone Soup
# version, default 0.35.0), SDC_NO_UPDATE=1 (build this folder as it is).
set -euo pipefail

cd "$(dirname "$0")"
HERE="$(pwd)"
start=$SECONDS

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
fail() {
  printf '\n\033[1;31m%s\033[0m\n' "$*"
  exit 1
}
trap 'fail "The build stopped. The lines above say why."' ERR

say "Super Dungeon Crawl: building the Mac app"

# 1. Apple's command-line tools (compiler, git, make)
if ! xcode-select -p >/dev/null 2>&1; then
  xcode-select --install >/dev/null 2>&1 || true
  trap - ERR
  fail "Apple's command-line tools aren't installed yet. A window has opened to install them; when it has finished, run this again."
fi

# 2. The newest code of this branch
if [ -z "${SDC_NO_UPDATE:-}" ] && [ -d .git ]; then
  say "Getting the newest code"
  if ! git pull --ff-only; then
    echo "(Couldn't update - building the code that's here.)"
  fi
fi
echo "Build $(tr -d ' \n' < macos/VERSION 2>/dev/null || echo '?'), code $(git rev-parse --short HEAD 2>/dev/null || echo '?')"

# 3. Build: Stone Soup, the app, the disk image (prints its own progress)
export SDC_BUILD="${SDC_BUILD:-$(cd .. && pwd)/sdc-build}"
export SDC_CRAWL_REF="${SDC_CRAWL_REF:-0.35.0}"
# this Mac's own chip (arm64 on Apple silicon): needs nothing but Apple's tools
export SDC_MAC_ARCH="${SDC_MAC_ARCH:-$(uname -m)}"
bash scripts/build-macos.sh all

# 4. Done: open the disk image (drag the app to Applications to install)
dmg="$HERE/dist/super-dungeon-crawl-macos-$SDC_MAC_ARCH.dmg"
el=$((SECONDS - start))
trap - ERR
say "Done in $((el / 60)) min $((el % 60)) s: $dmg"
echo "Opening it: drag the app onto Applications (replacing the old one keeps your saves)."
open "$dmg"
