#!/usr/bin/env bash
# Build the standalone macOS app: crawl (native, webtiles) + crawlhost + the
# Super Dungeon Crawl client + a small launcher (macos/), no server needed.
# Run it on a Mac with the Xcode Command Line Tools (xcode-select --install);
# nothing else for the Mac's own chip. Building for the other chip or both
# (SDC_MAC_ARCH) also needs Homebrew's pkg-config and libpng.
#
#   build-macos.sh init      one time: Python venv with PyYAML and tornado
#   build-macos.sh build     crawl, crawlhost, then stage (~10 min)
#   build-macos.sh stage     re-stage only the client / game data
#   build-macos.sh app       launcher + "Super Dungeon Crawl.app" (signed)
#   build-macos.sh package   -> dist/super-dungeon-crawl-macos-<arch>.dmg
#   build-macos.sh run       start the built app from this terminal (--debug)
#   build-macos.sh all       init (if needed), build, app, package
#
# Env:
#   SDC_BUILD        work root (default ~/sdc-build); crawl is $SDC_BUILD/crawl
#   SDC_CRAWL_REF    crawl commit, branch or tag (default master's head)
#   SDC_JOBS         parallel build jobs (default: all cores)
#   SDC_MAC_ARCH     arm64 (default, Apple silicon), x86_64, or universal
#   SDC_DIST         where the .dmg goes (default dist/ in the checkout)
#   SDC_VERSION      version shown in Finder (default: macos/VERSION, else
#                    git describe)
#   SDC_MAC_SIGN_ID  codesign identity, e.g. "Developer ID Application: Name
#                    (TEAMID)"; default "-" (ad-hoc: runs, but Gatekeeper
#                    warns on other Macs)
#   SDC_NOTARY_APPLE_ID, SDC_NOTARY_TEAM_ID, SDC_NOTARY_PASSWORD
#                    with a Developer ID: notarize and staple the .dmg
#                    (the password is an app-specific password)
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ROOT="${SDC_BUILD:-$HOME/sdc-build}"
SRC="$ROOT/crawl"
OUT="$ROOT/macos"
GAME="$OUT/game"
VENV="$ROOT/mac-venv"
APP_NAME="Super Dungeon Crawl"
APP="$OUT/$APP_NAME.app"
ARCH="${SDC_MAC_ARCH:-arm64}"
DIST="${SDC_DIST:-$HERE/dist}"
JOBS="${SDC_JOBS:-$(sysctl -n hw.ncpu 2>/dev/null || echo 4)}"
SIGN_ID="${SDC_MAC_SIGN_ID:--}"
MIN_MACOS=11.0

case "$ARCH" in
  arm64)     ARCH_FLAGS=(-arch arm64) ;;
  x86_64)    ARCH_FLAGS=(-arch x86_64) ;;
  universal) ARCH_FLAGS=(-arch arm64 -arch x86_64) ;;
  *) echo "SDC_MAC_ARCH must be arm64, x86_64 or universal" >&2; exit 2 ;;
esac

need_mac() {
  [ "$(uname -s)" = Darwin ] || { echo "build-macos.sh runs on macOS" >&2; exit 1; }
  xcode-select -p >/dev/null 2>&1 \
    || { echo "Install the Xcode Command Line Tools first: xcode-select --install" >&2; exit 1; }
}

use_venv() {
  [ -x "$VENV/bin/python3" ] || init
  # crawl's Makefile and stage_client.sh call python3: make it the venv's
  export PATH="$VENV/bin:$PATH"
}

# "==> [3/6] Compiling Stone Soup" for build-macos.sh all
STEP=0 STEPS=0
step() {
  [ "$STEPS" -gt 0 ] || return 0
  STEP=$((STEP + 1))
  printf '\n==> [%d/%d] %s\n' "$STEP" "$STEPS" "$*"
}

# Run make (its output goes to LOG) and show how far it got: compiled files
# out of the source files, as a bar on a terminal ("\r" redraws it) or a
# line a minute elsewhere (CI logs). Returns make's exit status.
make_with_progress() { # LOG make-args...
  local log="$1"; shift
  local total done_n pct bar w=30 start=$SECONDS last=-60 el
  total=$( (ls ./*.cc 2>/dev/null || true) | wc -l | tr -d ' ')
  [ "$total" -gt 0 ] || total=1
  make "$@" > "$log" 2>&1 &
  local pid=$!
  while kill -0 "$pid" 2>/dev/null; do
    done_n=$( (ls ./*.o 2>/dev/null || true) | wc -l | tr -d ' ')
    [ "$done_n" -le "$total" ] || done_n=$total
    pct=$((done_n * 100 / total))
    el=$((SECONDS - start))
    if [ -t 1 ]; then
      bar=$(printf '%*s' $((pct * w / 100)) '' | tr ' ' '#')
      printf '\r  [%-*s] %3d%%  %d of %d files  %dm%02ds ' "$w" "$bar" "$pct" \
        "$done_n" "$total" $((el / 60)) $((el % 60))
    elif [ $((el - last)) -ge 60 ]; then
      last=$el
      echo "  compiling: $done_n of $total files ($pct%), $((el / 60)) min"
    fi
    sleep 2
  done
  local rc=0
  wait "$pid" || rc=$?
  [ -t 1 ] && printf '\n'
  return "$rc"
}

init() {
  need_mac
  mkdir -p "$ROOT"
  python3 -m venv "$VENV"
  "$VENV/bin/python3" -m pip install -q --upgrade pip
  # PyYAML: crawl's build; tornado: rendering the client page (stage_client.sh)
  "$VENV/bin/python3" -m pip install -q 'PyYAML==6.0.2' 'tornado==6.5.2'
  echo "Python venv ready in $VENV"
}

prepare_tree() {
  mkdir -p "$ROOT"
  # first build, or a pinned commit (SDC_CRAWL_REF): fetch; otherwise keep
  # the checkout as it is
  if [ ! -d "$SRC/.git" ] || [ -n "${SDC_CRAWL_REF:-}" ]; then
    bash "$HERE/scripts/fetch_crawl.sh" "$SRC"
  fi
  bash "$HERE/scripts/apply_patches.sh" "$SRC"
}

build_crawl() {
  cd "$SRC/crawl-ref/source"
  python3 util/status-icon-sizes-gen.py rltiles/icon-sizes.txt
  # Lua, SQLite, zlib and PCRE from crawl's contribs: the binary needs only
  # macOS's own libraries (ncurses, libc++)
  local flags=(WEBTILES=y BUILD_LUA=y BUILD_SQLITE=y BUILD_ZLIB=y BUILD_PCRE=y)
  # For this Mac's own chip, crawl's plain build: it uses crawl's bundled
  # libpng for its tile tool. crawl's named mac targets (for another chip,
  # or both) make that tool look for libpng through pkg-config, i.e.
  # Homebrew: fine on GitHub's Macs, but a Mac with only the Command Line
  # Tools stopped with "_png_... referenced from tile.o" (session 09).
  local target host
  host="$(uname -m)"
  case "$ARCH" in
    arm64)     target=crawl-arm64-apple-macos11 ;;
    x86_64)    target=crawl-x86_64-apple-macos10.7 ;;
    universal) target=crawl-universal ;;
  esac
  [ "$ARCH" != "$host" ] || target=crawl
  echo "Building crawl ($(git describe), $ARCH) - this takes a few minutes."
  echo "  (every compiler line: $ROOT/mac-crawl.log)"
  make_with_progress "$ROOT/mac-crawl.log" -j"$JOBS" "${flags[@]}" "$target" \
    || { echo "The build stopped. The last lines of the log:"; tail -40 "$ROOT/mac-crawl.log"; exit 1; }
  mkdir -p "$GAME/bin"
  cp "$target" "$GAME/bin/crawl"
  strip -x "$GAME/bin/crawl"
  # the same crawlhost as the Android app and the Windows exe
  clang -O2 -Wall "${ARCH_FLAGS[@]}" -mmacosx-version-min="$MIN_MACOS" \
    -o "$GAME/bin/crawlhost" "$HERE/android/native/crawlhost.c"
  lipo -info "$GAME/bin/crawl" "$GAME/bin/crawlhost"
}

stage() {
  # client + game data, laid out like the Windows package: crawl/, web/
  bash "$HERE/scripts/stage_client.sh" "$SRC" "$GAME"
  # the staging tree must not ship a player's files
  rm -rf "$GAME/crawl/saves" "$GAME/crawl/morgue" "$GAME/crawl/sock" \
    "$GAME/crawl/rcs/player.rc" "$GAME/crawl/rcs/player.macro"
  git -C "$SRC" rev-parse --short HEAD > "$GAME/crawl/VERSION"
  du -sh "$GAME/bin" "$GAME/crawl" "$GAME/web"
}

version() {
  # SDC_VERSION, else the fork's build number in macos/VERSION (raised by
  # hand for each build handed to players), else git describe
  local v="${SDC_VERSION:-}"
  [ -n "$v" ] || [ ! -s "$HERE/macos/VERSION" ] || v="$(tr -d ' \n' < "$HERE/macos/VERSION")"
  [ -n "$v" ] || v="$(git -C "$HERE" describe --tags --always 2>/dev/null || echo dev)"
  echo "${v#v}"
}

sign() { # sign FILE...
  local opts=(--force --sign "$SIGN_ID")
  # a real identity gets the hardened runtime and a timestamp (notarization)
  [ "$SIGN_ID" = - ] || opts+=(--options runtime --timestamp)
  codesign "${opts[@]}" "$@"
}

build_app() {
  [ -x "$GAME/bin/crawl" ] || { echo "run build first" >&2; exit 1; }
  local v short
  v="$(version)"
  # CFBundleShortVersionString wants numbers: 1.7.1-3-gabc -> 1.7.1
  short="$(sed -E 's/^([0-9]+(\.[0-9]+){0,2}).*/\1/' <<<"$v")"
  [[ "$short" =~ ^[0-9] ]] || short=0.0
  # the Stone Soup version, for the lobby's corner ("0.35.0" for a release)
  local crawl_v
  crawl_v="$(git -C "$SRC" describe --tags 2>/dev/null || true)"

  rm -rf "$APP"
  mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/game"
  clang -fobjc-arc -O2 -Wall "${ARCH_FLAGS[@]}" -mmacosx-version-min="$MIN_MACOS" \
    -o "$APP/Contents/MacOS/super-dungeon-crawl" \
    "$HERE/macos/main.m" "$HERE/macos/localserver.c" \
    -framework Cocoa -framework WebKit
  sed -e "s/@VERSION@/$short/g" -e "s/@BUILD@/$v/g" -e "s/@MIN_MACOS@/$MIN_MACOS/g" \
      -e "s/@CRAWL@/$crawl_v/g" \
    "$HERE/macos/Info.plist" > "$APP/Contents/Info.plist"
  plutil -lint "$APP/Contents/Info.plist" >/dev/null
  cp "$HERE/macos/AppIcon.icns" "$APP/Contents/Resources/"
  cp "$HERE/LICENSE" "$HERE/NOTICE" "$APP/Contents/Resources/"
  # programs go next to the launcher (code belongs in Contents/MacOS), the
  # game data and the client in Resources
  cp "$GAME/bin/crawl" "$GAME/bin/crawlhost" "$APP/Contents/MacOS/"
  rsync -a "$GAME/crawl" "$GAME/web" "$APP/Contents/Resources/game/"

  # inside out: the helper programs, then the app
  sign "$APP/Contents/MacOS/crawl" "$APP/Contents/MacOS/crawlhost"
  sign "$APP"
  codesign --verify --strict --deep "$APP"
  echo "Built: $APP ($v, $ARCH, signed: $SIGN_ID)"
}

package() {
  [ -d "$APP" ] || { echo "run app first" >&2; exit 1; }
  mkdir -p "$DIST"
  local dmg="$DIST/super-dungeon-crawl-macos-$ARCH.dmg" tmp="$OUT/dmg"
  rm -rf "$tmp" "$dmg"
  mkdir -p "$tmp"
  ditto "$APP" "$tmp/$APP_NAME.app"
  ln -s /Applications "$tmp/Applications"
  hdiutil create -quiet -volname "$APP_NAME" -srcfolder "$tmp" -fs HFS+ \
    -format UDZO -ov "$dmg"
  rm -rf "$tmp"
  if [ "$SIGN_ID" != - ]; then
    codesign --force --sign "$SIGN_ID" --timestamp "$dmg"
    if [ -n "${SDC_NOTARY_APPLE_ID:-}" ]; then
      xcrun notarytool submit "$dmg" --apple-id "$SDC_NOTARY_APPLE_ID" \
        --team-id "${SDC_NOTARY_TEAM_ID:?}" --password "${SDC_NOTARY_PASSWORD:?}" --wait
      xcrun stapler staple "$dmg"
    fi
  fi
  ls -lh "$dmg"
}

run_app() {
  [ -d "$APP" ] || { echo "run app first" >&2; exit 1; }
  exec "$APP/Contents/MacOS/super-dungeon-crawl" --debug "$@"
}

case "${1:-}" in
  init)    init ;;
  build)   need_mac; use_venv; prepare_tree; build_crawl; stage ;;
  stage)   need_mac; use_venv; stage ;;
  app)     need_mac; build_app ;;
  package) need_mac; package ;;
  run)     shift; run_app "$@" ;;
  all)     need_mac; STEPS=6
           step "Python helpers"; use_venv
           step "Stone Soup source and the fork's patches"; prepare_tree
           step "Compiling Stone Soup (the long part)"; build_crawl
           step "Game data and the game page"; stage
           step "The app"; build_app
           step "The disk image"; package ;;
  *) echo "usage: build-macos.sh init|build|stage|app|package|run|all  (work dir: $ROOT)" >&2; exit 2 ;;
esac
