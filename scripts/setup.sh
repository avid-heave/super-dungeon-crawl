#!/usr/bin/env bash
# One-time setup on Debian/Ubuntu (or WSL) or macOS: install deps, clone
# current crawl sources, apply patches/, build the webtiles binary. Re-run to
# update + rebuild.
#
# On macOS nothing is installed system-wide and no Homebrew is needed: it
# wants the Xcode Command Line Tools (xcode-select --install), keeps PyYAML
# and tornado in a Python venv ($SDC_BUILD/mac-venv, shared with
# build-macos.sh), and builds Lua, SQLite, zlib and PCRE from crawl's own
# contribs.
#
# Env:
#   SDC_BUILD        work root (default ~/sdc-build); the checkout is $SDC_BUILD/crawl
#   SDC_CRAWL_REF    crawl commit, branch or tag (default master's head)
#   SDC_MAKE_FLAGS   extra make flags, e.g. "BUILD_LUA=y BUILD_SQLITE=y
#                    BUILD_ZLIB=y" to bundle those libraries (package-server.sh)
#   SDC_SKIP_BUILD   1 = stop after the checkout and patches (cross-builds
#                    only need the sources)
#   SDC_JOBS         parallel jobs (default: all cores)
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD_ROOT="${SDC_BUILD:-$HOME/sdc-build}"
CRAWL="$BUILD_ROOT/crawl"
PLATFORM_FLAGS=""

if [ "$(uname -s)" = Darwin ]; then
  xcode-select -p >/dev/null 2>&1 \
    || { echo "Install the Xcode Command Line Tools first: xcode-select --install" >&2; exit 1; }
  JOBS="${SDC_JOBS:-$(sysctl -n hw.ncpu 2>/dev/null || echo 4)}"
  # PyYAML: crawl's build; tornado: the webtiles server (run.sh)
  VENV="$BUILD_ROOT/mac-venv"
  if [ ! -x "$VENV/bin/python3" ]; then
    mkdir -p "$BUILD_ROOT"
    python3 -m venv "$VENV"
    "$VENV/bin/python3" -m pip install -q --upgrade pip
    "$VENV/bin/python3" -m pip install -q 'PyYAML==6.0.2' 'tornado==6.5.2'
  fi
  export PATH="$VENV/bin:$PATH"
  PLATFORM_FLAGS="BUILD_LUA=y BUILD_SQLITE=y BUILD_ZLIB=y BUILD_PCRE=y"
else
  JOBS="${SDC_JOBS:-$(nproc)}"
  SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"
  export DEBIAN_FRONTEND=noninteractive
  $SUDO apt-get update -qq
  # webtiles build deps (no SDL/FreeType/fonts: those are for local tiles);
  # libpng: the tile-sheet generator, advancecomp/pngcrush: its PNG optimiser
  $SUDO apt-get install -y -qq build-essential libncursesw5-dev bison flex \
    liblua5.1-0-dev libsqlite3-dev zlib1g-dev pkg-config python3-yaml \
    python3-tornado binutils-gold libpng-dev advancecomp pngcrush git rsync
fi

mkdir -p "$BUILD_ROOT"
bash "$HERE/scripts/fetch_crawl.sh" "$CRAWL"

# Local patches (see README "Crawl patches")
bash "$HERE/scripts/apply_patches.sh" "$CRAWL"

if [ "${SDC_SKIP_BUILD:-0}" = 1 ]; then
  echo "Sources ready in $CRAWL (build skipped)"
  exit 0
fi

cd "$CRAWL/crawl-ref/source"
echo "Building crawl ($(git describe)) - this takes a few minutes..."
# The Makefile's rule for this generated file is racy at high -j; make it first.
python3 util/status-icon-sizes-gen.py rltiles/icon-sizes.txt
# shellcheck disable=SC2086  # SDC_MAKE_FLAGS is a list of make arguments
make -j"$JOBS" WEBTILES=y $PLATFORM_FLAGS ${SDC_MAKE_FLAGS:-} > "$BUILD_ROOT/build.log" 2>&1 \
  || { tail -30 "$BUILD_ROOT/build.log"; exit 1; }
echo "Built: $CRAWL/crawl-ref/source/crawl"
