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
#   SDC_VERSION      the port's version, shown in Finder (default:
#                    macos/VERSION, else git describe)
#   SDC_BUILD_NUMBER the build number (default: macos/BUILD, else 0)
#   SDC_MAC_SIGN_ID  codesign identity, e.g. "Developer ID Application: Name
#                    (TEAMID)"; default "-" (ad-hoc: runs, but Gatekeeper
#                    warns on other Macs)
#   SDC_NOTARY_APPLE_ID, SDC_NOTARY_TEAM_ID, SDC_NOTARY_PASSWORD
#                    with a Developer ID: notarize and staple the .dmg
#                    (the password is an app-specific password)
#   SDC_VERBOSE=1    show every command's output instead of a spinner
#   NO_COLOR=1       no colour
#
# On a terminal each step runs behind a spinner (its output in a log in the
# work root, shown if it fails) and the compile shows a progress bar. Off a
# terminal (CI) the output is plain, as it comes.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=ui.sh
. "$HERE/scripts/ui.sh"
# never stop without saying where (set -E: also inside functions)
set -E
trap 'rc=$?; ui_fail "build-macos.sh stopped at line $LINENO (status $rc)${STEP_TITLE:+, step: $STEP_TITLE}"' ERR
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
  *) ui_fail "SDC_MAC_ARCH must be arm64, x86_64 or universal"; exit 2 ;;
esac

need_mac() {
  [ "$(uname -s)" = Darwin ] || { ui_fail "build-macos.sh runs on macOS"; exit 1; }
  xcode-select -p >/dev/null 2>&1 \
    || { ui_fail "Install the Xcode Command Line Tools first: xcode-select --install"; exit 1; }
}

use_venv() {
  if [ -x "$VENV/bin/python3" ]; then
    ui_ok "Already set up ${UI_D}${UI_DOT} $VENV${UI_0}"
  else
    init
  fi
  # crawl's Makefile and stage_client.sh call python3: make it the venv's
  export PATH="$VENV/bin:$PATH"
}

# "[3/6] Compiling Stone Soup" for build-macos.sh all
STEP=0 STEPS=0 STEP_TITLE=
step() { # TITLE [NOTE]
  [ "$STEPS" -gt 0 ] || return 0
  STEP=$((STEP + 1)) STEP_TITLE="$1"
  ui_step "$STEP" "$STEPS" "$@"
}

# Run make in crawl's source folder (its output goes to LOG) with a progress
# bar: crawl's own files compiled out of those this build needs. The
# Makefile itself lists the files and says whether the build flags changed
# (then every file recompiles); buildui.py counts the rest from the .d files.
make_with_progress() { # LOG TARGET make-variables...
  local log="$1" target="$2" list="$ROOT/mac-crawl-objects.txt" mk="$ROOT/mac-objects.mk"
  local rebuild rc=0
  shift 2
  printf '%s\n' 'sdc-print-objects:' \
    '	@echo $(sort $(OBJECTS) $(EXTRA_OBJECTS)) > "$(SDC_OBJLIST)"' \
    '	@echo $(NEED_REBUILD)' > "$mk"
  rm -f "$list"
  # (only the variables: the target would start the build itself)
  rebuild="$(SDC_OBJLIST="$list" make --no-print-directory -f Makefile -f "$mk" \
    "$@" sdc-print-objects 2>/dev/null | tail -1 || true)" || true
  [ -s "$list" ] || { : > "$list"; rebuild=y; }
  local passes=1
  [ "$target" != crawl-universal ] || passes=2  # it compiles everything per chip
  SDC_UI_PASSES=$passes python3 "$UI_PY" make "$log" "$(pwd)" "$list" "${rebuild:-n}" -- \
    make -j"$JOBS" "$@" "$target" || rc=$?
  return "$rc"
}

init() {
  need_mac
  mkdir -p "$ROOT"
  ui_run "Creating the Python environment" "$ROOT/mac-venv.log" \
    python3 -m venv "$VENV"
  # PyYAML: crawl's build; tornado: rendering the client page (stage_client.sh)
  ui_run "Installing PyYAML and tornado" "$ROOT/mac-venv.log" \
    sh -c '"$1" -m pip install -q --upgrade pip &&
           "$1" -m pip install -q "PyYAML==6.0.2" "tornado==6.5.2"' _ "$VENV/bin/python3"
  ui_info "in $VENV"
}

prepare_tree() {
  mkdir -p "$ROOT"
  # first build, or a pinned commit (SDC_CRAWL_REF): fetch; otherwise keep
  # the checkout as it is
  local log="$ROOT/mac-source.log" n_new n_old
  if [ ! -d "$SRC/.git" ] || [ -n "${SDC_CRAWL_REF:-}" ]; then
    ui_run "Getting Stone Soup ${SDC_CRAWL_REF:-master}" "$log" \
      bash "$HERE/scripts/fetch_crawl.sh" "$SRC"
    # "crawl c537135 (0.35.0) in DIR" -> "commit c537135 · DIR"
    [ "$UI_TTY" = 0 ] || ui_info "$(tail -1 "$log" | sed -E "s/^crawl ([0-9a-f]+) \(.*\) in /commit \1 $UI_DOT /")"
  else
    ui_ok "Stone Soup source already here ${UI_D}${UI_DOT} $SRC${UI_0}"
  fi
  ui_run "Applying the fork's patches" "$log.patches" \
    bash "$HERE/scripts/apply_patches.sh" "$SRC"
  if [ "$UI_TTY" = 1 ]; then
    n_new="$(grep -c '^Applied patch' "$log.patches" || true)"
    n_old="$(grep -c '^Patch already applied' "$log.patches" || true)"
    ui_info "$((n_new + n_old)) patches: $n_new applied now, $n_old already in"
    { grep '^WARNING' "$log.patches" || true; } | while IFS= read -r l; do
      ui_warn "${l#WARNING: }"
    done
  fi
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
  # target: the program it makes; goal: what make is asked for. The plain
  # build's goal must be "all" (program, docs and the game page's tile
  # pictures): "crawl" alone left out the pictures, and the game page then
  # waited on its loading screen forever (session 10). The named targets
  # run "all" themselves.
  local target goal host
  host="$(uname -m)"
  case "$ARCH" in
    arm64)     target=crawl-arm64-apple-macos11 ;;
    x86_64)    target=crawl-x86_64-apple-macos10.7 ;;
    universal) target=crawl-universal ;;
  esac
  goal=$target
  [ "$ARCH" != "$host" ] || { target=crawl goal=all; }
  ui_info "for $ARCH $UI_DOT $JOBS files at a time"
  local rc=0
  make_with_progress "$ROOT/mac-crawl.log" "$goal" "${flags[@]}" || rc=$?
  [ "$rc" != 130 ] || ui_stopped
  if [ "$rc" != 0 ]; then
    ui_fail "Compiling Stone Soup failed"
    if [ "$UI_TTY" = 1 ]; then ui_show_log "$ROOT/mac-crawl.log"
    else echo "The last lines of the log:"; tail -40 "$ROOT/mac-crawl.log"; fi
    exit 1
  fi
  # the game page can't start without the tile pictures and their indexes
  local f missing=""
  for f in main.png player.png floor.png gui.png tileinfo-main.js tileinfo-gui.js; do
    [ -s "webserver/game_data/static/$f" ] || missing="$missing $f"
  done
  if [ -n "$missing" ]; then
    ui_fail "The build made no tile pictures for the game page:$missing"
    ui_info "(the game would stay on its loading screen) log: $ROOT/mac-crawl.log"
    exit 1
  fi
  mkdir -p "$GAME/bin"
  cp "$target" "$GAME/bin/crawl"
  strip -x "$GAME/bin/crawl"
  # the same crawlhost as the Android app and the Windows exe
  ui_run "Compiling the game helper (crawlhost)" "$ROOT/mac-crawlhost.log" \
    clang -O2 -Wall "${ARCH_FLAGS[@]}" -mmacosx-version-min="$MIN_MACOS" \
    -o "$GAME/bin/crawlhost" "$HERE/android/native/crawlhost.c"
  if [ "$UI_TTY" = 1 ]; then
    ui_info "crawl: $(lipo -archs "$GAME/bin/crawl")  crawlhost: $(lipo -archs "$GAME/bin/crawlhost")"
  else
    lipo -info "$GAME/bin/crawl" "$GAME/bin/crawlhost"
  fi
}

stage() {
  # client + game data, laid out like the Windows package: crawl/, web/
  ui_run "Copying the game data and building the game page" "$ROOT/mac-stage.log" \
    bash "$HERE/scripts/stage_client.sh" "$SRC" "$GAME"
  # the staging tree must not ship a player's files
  rm -rf "$GAME/crawl/saves" "$GAME/crawl/morgue" "$GAME/crawl/sock" \
    "$GAME/crawl/rcs/player.rc" "$GAME/crawl/rcs/player.macro"
  git -C "$SRC" rev-parse --short HEAD > "$GAME/crawl/VERSION"
  if [ "$UI_TTY" = 1 ]; then
    ui_info "$(du -sh "$GAME/bin" "$GAME/crawl" "$GAME/web" | awk '{n=$2; sub(".*/","",n); printf "%s%s %s", (NR>1?",  ":""), n, $1}')"
  else
    du -sh "$GAME/bin" "$GAME/crawl" "$GAME/web"
  fi
}

version() {
  # the Mac port's own version (semantic: see the README's "Versions"):
  # SDC_VERSION, else macos/VERSION, else git describe
  local v="${SDC_VERSION:-}"
  [ -n "$v" ] || [ ! -s "$HERE/macos/VERSION" ] || v="$(tr -d ' \n' < "$HERE/macos/VERSION")"
  [ -n "$v" ] || v="$(git -C "$HERE" describe --tags --always 2>/dev/null || echo dev)"
  echo "${v#v}"
}

build_number() {
  # one more for every pushed change to the game: SDC_BUILD_NUMBER, else
  # macos/BUILD, else 0
  local b="${SDC_BUILD_NUMBER:-}"
  [ -n "$b" ] || [ ! -s "$HERE/macos/BUILD" ] || b="$(tr -d ' \n' < "$HERE/macos/BUILD")"
  echo "${b:-0}"
}

# "1.0.0 (build 20)"
version_label() { echo "$(version) (build $(build_number))"; }

build_app() {
  [ -x "$GAME/bin/crawl" ] || { ui_fail "run build first"; exit 1; }
  local v short build base
  v="$(version)"
  build="$(build_number)"
  # the Super Dungeon Crawl release the fork is based on (macos/UPSTREAM_VERSION)
  base="$(tr -d ' \n' < "$HERE/macos/UPSTREAM_VERSION" 2>/dev/null || true)"
  # CFBundleShortVersionString wants numbers: 1.7.1-3-gabc -> 1.7.1
  short="$(sed -E 's/^([0-9]+(\.[0-9]+){0,2}).*/\1/' <<<"$v")"
  [[ "$short" =~ ^[0-9] ]] || short=0.0
  # the Stone Soup version, for the lobby's corner ("0.35.0" for a release)
  local crawl_v
  crawl_v="$(git -C "$SRC" describe --tags 2>/dev/null || true)"

  rm -rf "$APP"
  mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/game"
  ui_run "Compiling the app's window and built-in server" "$ROOT/mac-app.log" \
    clang -fobjc-arc -O2 -Wall "${ARCH_FLAGS[@]}" -mmacosx-version-min="$MIN_MACOS" \
    -o "$APP/Contents/MacOS/super-dungeon-crawl" \
    "$HERE/macos/main.m" "$HERE/macos/localserver.c" \
    -framework Cocoa -framework WebKit
  sed -e "s/@VERSION@/$short/g" -e "s/@BUILD@/$build/g" -e "s/@MIN_MACOS@/$MIN_MACOS/g" \
      -e "s/@CRAWL@/$crawl_v/g" -e "s/@BASE@/$base/g" \
    "$HERE/macos/Info.plist" > "$APP/Contents/Info.plist"
  plutil -lint "$APP/Contents/Info.plist" >/dev/null
  cp "$HERE/macos/AppIcon.icns" "$APP/Contents/Resources/"
  cp "$HERE/LICENSE" "$HERE/NOTICE" "$APP/Contents/Resources/"
  # programs go next to the launcher (code belongs in Contents/MacOS), the
  # game data and the client in Resources
  cp "$GAME/bin/crawl" "$GAME/bin/crawlhost" "$APP/Contents/MacOS/"
  rsync -a "$GAME/crawl" "$GAME/web" "$APP/Contents/Resources/game/"

  # inside out: the helper programs, then the app
  local how="ad hoc"
  [ "$SIGN_ID" = - ] || how="$SIGN_ID"
  local opts=(--force --sign "$SIGN_ID")
  # a real identity gets the hardened runtime and a timestamp (notarization)
  [ "$SIGN_ID" = - ] || opts+=(--options runtime --timestamp)
  ui_run "Signing the app ($how)" "$ROOT/mac-sign.log" sh -c '
    app=$1; shift
    codesign "$@" "$app/Contents/MacOS/crawl" "$app/Contents/MacOS/crawlhost" &&
    codesign "$@" "$app" &&
    codesign --verify --strict --deep "$app"' _ "$APP" "${opts[@]}"
  if [ "$UI_TTY" = 1 ]; then ui_info "$APP ($v, build $build)"
  else echo "Built: $APP ($v, build $build, $ARCH, signed: $SIGN_ID)"; fi
}

package() {
  [ -d "$APP" ] || { ui_fail "run app first"; exit 1; }
  mkdir -p "$DIST"
  local dmg="$DIST/super-dungeon-crawl-macos-$ARCH.dmg" tmp="$OUT/dmg"
  rm -rf "$tmp" "$dmg"
  mkdir -p "$tmp"
  ditto "$APP" "$tmp/$APP_NAME.app"
  ln -s /Applications "$tmp/Applications"
  ui_run "Making the disk image" "$ROOT/mac-dmg.log" \
    hdiutil create -quiet -volname "$APP_NAME" -srcfolder "$tmp" -fs HFS+ \
    -format UDZO -ov "$dmg"
  rm -rf "$tmp"
  if [ "$SIGN_ID" != - ]; then
    ui_run "Signing the disk image" "$ROOT/mac-dmg.log" \
      codesign --force --sign "$SIGN_ID" --timestamp "$dmg"
    if [ -n "${SDC_NOTARY_APPLE_ID:-}" ]; then
      ui_run "Notarizing with Apple (can take a while)" "$ROOT/mac-notary.log" \
        xcrun notarytool submit "$dmg" --apple-id "$SDC_NOTARY_APPLE_ID" \
        --team-id "${SDC_NOTARY_TEAM_ID:?}" --password "${SDC_NOTARY_PASSWORD:?}" --wait
      ui_run "Stapling the notarization" "$ROOT/mac-notary.log" \
        xcrun stapler staple "$dmg"
    fi
  fi
  # (build-macos.sh all names it in its summary)
  if [ "$UI_TTY" = 0 ]; then ls -lh "$dmg"
  elif [ "$STEPS" = 0 ]; then ui_info "$(size_of "$dmg") $UI_DOT $dmg"; fi
}

size_of() { du -h "$1" | cut -f1 | tr -d ' ' | sed -E 's/([0-9.])([KMG])$/\1 \2B/'; }

# The closing lines of build-macos.sh all
summary() { # START_SECONDS
  local dmg="$DIST/super-dungeon-crawl-macos-$ARCH.dmg"
  if [ "$UI_TTY" = 1 ]; then
    printf '\n%s%s%s Built Super Dungeon Crawl %s%s  %s%s%s\n' "$UI_G" "$UI_B" \
      "$UI_OK" "$(version_label)" "$UI_0" "$UI_D" "$(ui_dur $((SECONDS - $1)))" "$UI_0"
    ui_kv "Disk image" "$dmg"
    ui_kv "Size" "$(size_of "$dmg")"
    ui_kv "For" "$ARCH, macOS $MIN_MACOS or later"
  else
    echo "Built $(version_label) in $(ui_dur $((SECONDS - $1))): $dmg"
  fi
}

run_app() {
  [ -d "$APP" ] || { ui_fail "run app first"; exit 1; }
  exec "$APP/Contents/MacOS/super-dungeon-crawl" --debug "$@"
}

case "${1:-}" in
  init)    init ;;
  build)   need_mac; use_venv; prepare_tree; build_crawl; stage ;;
  stage)   need_mac; use_venv; stage ;;
  app)     need_mac; build_app ;;
  package) need_mac; package ;;
  run)     shift; run_app "$@" ;;
  all)     need_mac; STEPS=6 t0=$SECONDS
           step "Python helpers"; use_venv
           step "Stone Soup source and the fork's patches"; prepare_tree
           step "Compiling Stone Soup" "the long part"; build_crawl
           step "Game data and the game page"; stage
           step "The app"; build_app
           step "The disk image"; package
           summary "$t0" ;;
  *) echo "usage: build-macos.sh init|build|stage|app|package|run|all  (work dir: $ROOT)" >&2; exit 2 ;;
esac
