# Super Dungeon Crawl

[Dungeon Crawl Stone Soup](https://github.com/crawl/crawl) (DCSS, current
`master`) played through its webtiles client, rebuilt around visual effects:
every spell element hits with its own animation, gods, wands, scrolls and
statuses get their own moments, the dungeon is lit and alive, and phones get a
real touch layout instead of a shrunken desktop page. Everything runs on your
own machine: a Windows exe, a macOS app, an Android app, or a local webtiles
server.

- [What it changes](#what-it-changes)
- [Install and play](#install-and-play)
- [Controls](#controls)
- [Building](#building)
- [Crawl patches](#crawl-patches)
- [Security notes](#security-notes)
- [Development](#development)
- [License](#license)

## What it changes

Mostly the webtiles **browser client**; the crawl binary gets three small
patches (see [Crawl patches](#crawl-patches)).

### Spell effects

Every spell hit shows its damage number, and every element has its own
number style and motion, so a fireball, a frost bolt and a chaos surge never
look like a sword hit:

| Element | What you see |
|---------|--------------|
| fire    | flame tongues and embers; the number flickers and rises |
| lava    | a molten slam with dark crust chunks and orange drips |
| cold    | the number snaps in, shivers, freezes and shatters; frost spokes or ice spikes |
| electricity | jittering digits, forked lightning from above, sparks |
| poison / acid | the number sags and drips or melts away; bubbles, sizzle, a puddle |
| earth   | slams in from above with rock chunks, a dust ring and cracks |
| force / air | afterimages and shock rings, or a spiralling gust |
| necromancy / shadow / blood | ghostly rise and drain motes, melting tendrils, heartbeat thumps |
| chaos   | every digit twists its own way while hues cycle, glitch slices, a vortex |
| holy    | rotating rays, a halo ring, sparkles |
| water / steam | a jelly splash with ripples, hot puffs |
| dispel  | digits dissolve into pixels |

Spells that do no damage get their own effects too: polymorph, charm, hexes,
blink and teleport (a dematerialise / rematerialise with phosphor tears), a
rune circle and scanline curtain for summons and green soul wisps for
necromancy, passwall ripples, digging debris and the Orb of Destruction's
glowing trail.

### More effects

- **Gods**: abilities of nearly every god have their own effect: Okawaru's
  arena duel, Qazlal's elemental upheaval, Wu Jian's golden dash trails,
  Yredelemnul's chains, torment's red-black pulse, Lugonu's tears in reality,
  Xom's random flourishes, Sif Muna's bolts into the MP bar and more.
- **Statuses**: haste speed lines, slow's laggy ghosts, an icy Ozo's Armour
  glow, Death's Door greyscale, poison bubbles and a throbbing HP bar, dizzy
  stars for confusion, and a full berserk sequence (onset shockwave, rage
  tremor, heartbeat vignette, the crash afterwards).
- **Combat**: damage numbers (or comic-style "KA-CHUNK" words) on every
  attack, blood when you are hurt, and a physical feel for ranged weapons: the
  bowstring draws and snaps, crossbows thunk, hand cannons kick with flash and
  smoke, slings whirl.
- **Items and events**: scrolls and potions, rune and Orb pickups, a shaft
  plunge into darkness, HP/MP bars that surge and drain, and terminal-style
  splash text for statuses, big hits, level-ups and new areas.

### Mobile layout

On phones (and in the Android app) the client becomes a touch game rather
than a shrunken desktop page: tap to travel or attack, swipe or use the
on-screen d-pad to step, long-press to describe. Long-press your character
for the **orb menu**, a ring of orbs you slide onto to fan out spells, wands
and abilities. Messages appear
in a fading bubble, the quick-use bar sits at the very bottom, your own macros
can be pinned on screen, y/n
questions get real buttons, and the menus (skills, spells, character
selection, the `%` overview, number prompts) get full-screen touch layouts.
See [Controls](#controls) for the details.

### A living dungeon

- **Lighting**: fire, lava, torches, lightning, cold, poison, magic, portals,
  altars, glowing monsters and spell bolts light their surroundings; your
  line of sight is lantern-lit and the remembered map outside it turns cold
  and foggy, with dark tendrils curling at the edge of the unexplored.
- **Living tiles**: every tile in sight gets a little motion from what it is
  and what is happening (creatures breathe by state, water ripples, lava
  heaves, trees sway, gold glints, hits send ripples), and clouds of fire,
  fog, steam and poison drift and swirl. See the header of `alive.js` for
  the full list.
- **2.5D view**: an optional slanted camera with raised walls and upright
  creatures. Hold the middle mouse button (mouse3) on the view and drag
  sideways to rotate it, up/down to zoom; a middle click resets both. With
  Shift held, dragging up/down changes the perspective instead, and
  Shift + middle click resets it.

### HUD and CRT look

- **HUD**: the dungeon takes the full width. Status badges, slim HP/MP bars
  and a compact stats strip form one panel in the top-right corner.
  The quick-use bar becomes an action bar at the bottom; a small minimap and
  monster list sit top-left. "Stats panel" in the settings (Alt+O) swaps the
  two corners.
- **CRT filter** (optional, Alt+C): curvature, scanlines, bloom, an
  aperture-grille mask and a phosphor glow on text; red bleeds in from the
  edges when HP is low. With it off, the 2.5D view and all effects stay.

Mouse clicks and hovers go through the same curvature, so they hit the tile
you see. Settings persist in the browser (localStorage).

## Install and play

Prebuilt packages are on the project's GitHub Releases page: the Windows exe,
the macOS app (Apple silicon), the Android APK and Linux server packages for
x86-64 and arm64. Or build them
yourself (see [Building](#building)). Saves move between builds made from the
same crawl commit and patches, which every file of one release shares.

### Saved characters

Every build opens on the same lobby. **Continue** lists each saved character
(name, level, species and background, and the mode for Sprint and Descent).
**New game** has a card per mode (normal, Seeded, Descent, Tutorial, Sprint):
pick one and name the character. Crawl keeps one save per name in each slot,
and normal, Seeded and Tutorial share a slot while Sprint and Descent have
their own, so a new character in a slot that's taken needs another name. You
can keep as many characters going at once as you like. Names are 1-20
letters, digits, `-` or `_`; saves from before this lobby are the character
`player`.

On a server with accounts a name belongs to the account that made it (and
an account's own name to that account), so nobody can load someone else's
character. The server records them in `rcs/<account>.sdc-chars`.

### Windows (standalone)

`super-dungeon-crawl.exe` is self-contained: download it and run it. No WSL,
Python, .NET or server needed. On first start the game files unpack to
`%LOCALAPPDATA%\SuperDungeonCrawl\game` (`--dir PATH` unpacks elsewhere).
Saves, morgue files and `rcs/player.rc` live in its `crawl\` folder and
survive updates. The game shows in its own window (WebView2, part of Windows
10/11; F11 = fullscreen). Save and quit, or dying, returns to the lobby;
closing the window saves the game and exits.

The exe isn't code-signed, so on first start Windows SmartScreen may warn
about an unrecognised app: choose More info > Run anyway.

### macOS (Apple silicon)

Open `super-dungeon-crawl-macos-arm64.dmg` and drag **Super Dungeon Crawl**
into Applications. It needs macOS 11 or later on an M-series Mac, and nothing
else: no Homebrew, Python or server. The game shows in its own window
(Control+Command+F = full screen). Save and quit, or dying, returns to the
lobby; closing the window or quitting (Command+Q) saves the game and exits.

Saves, morgue files and `rcs/player.rc` live in
`~/Library/Application Support/Super Dungeon Crawl/crawl/` (the app menu's
**Open Saves Folder** shows it) and survive updates. The Alt shortcuts below
are Option on a Mac.

Unless a release was signed with a Developer ID, macOS blocks the app on
first start ("Apple could not verify..."): click Done, then open System
Settings > Privacy & Security and choose **Open Anyway** next to Super
Dungeon Crawl. That's needed once.

From a terminal, `"/Applications/Super Dungeon Crawl.app/Contents/MacOS/super-dungeon-crawl"`
takes `--browser` (play in your default browser instead), `--dir PATH`
(another saves folder), `--port N` and `--debug`.

### Android

Install `super-dungeon-crawl.apk` (allow installing unknown apps for your file
manager, or `adb install -r super-dungeon-crawl.apk`). The app is fully
offline: it bundles crawl for arm64, the game data and the client, and runs
everything on the phone. It never connects to a server.

- Fullscreen, the screen stays on, back = Esc (or closes the mobile
  overlays).
- After a minute in the background the game is saved, and that character
  resumes when you come back. Save and quit, or dying, returns to the lobby;
  back in the lobby puts the app in the background.

### Linux server package

`super-dungeon-crawl-server-linux-<arch>.tar.gz` (x86_64 or aarch64) is a
ready-to-run webtiles server for Debian 12+ / Ubuntu 22.04+ or similar:

```bash
sudo apt install python3-tornado python3-yaml libncursesw6
tar -xzf super-dungeon-crawl-server-linux-x86_64.tar.gz
super-dungeon-crawl-server/start.sh
```

Then open <http://localhost:8080> on that machine. By default it listens on
loopback only; to play from other devices on your home network, set
`bind_address: ""` in `crawl-ref/source/webserver/config.yml` (created on the
first start; read [Security notes](#security-notes) first). Its `README.txt`
covers the configuration. To update, unpack a newer package over the old one:
`config.yml`, saves and options stay.

### Linux, macOS, or Windows with WSL (from source)

On Debian or Ubuntu (or in WSL), or on a Mac with the Xcode Command Line
Tools (`xcode-select --install`; no Homebrew needed):

```bash
bash scripts/setup.sh   # one time: build deps, clone crawl to ~/sdc-build, build it
bash scripts/run.sh     # apply the client, start the server
```

Then open <http://localhost:8080>. You are logged in automatically as
`player`. Re-run `setup.sh` to update to the newest crawl.

On Windows with WSL, `setup.cmd` and `run.cmd` do the same (they use your
default WSL distribution; set `SDC_WSL_DISTRO` to pick another). If
`localhost:8080` stops answering after several server restarts, WSL's port
relay has gone stale: `wsl --shutdown`, then `run.cmd` again.

## Controls

| Key    | Toggle                                      |
|--------|---------------------------------------------|
| Alt+M  | minimap                                     |
| Alt+L  | monster list (under the minimap)            |
| Alt+S  | stats card                                  |
| Alt+C  | CRT filter on/off                           |
| Alt+H  | CRT HUD ↔ classic webtiles layout           |
| Alt+P  | 2.5D view on/off                            |
| Alt+O  | settings panel (all options)                |

The same toggles are the icon buttons above the minimap. The settings panel
has four tabs: Game (auto-explore pace, picking up gear for empty slots),
Controls, Effects (CRT filter, 2.5D view, living tiles, splash text and the
other effects) and Interface.

**Touch** (phones and the Android app): tap a tile to travel or attack,
long-press to describe; any tap continues past `--more--`. Tools > Controls
picks how else you move: nothing more (Tap to move), swipes with a thumbstick,
or an always-on **d-pad** (press a direction to step, hold to run; the centre
waits, or rests when held, and confirms while aiming). The d-pad's size and
position (left, middle, right) are adjustable, and Fight and Explore resize
to fit beside it. The same tab shows or hides Fight, Explore and the
quick-use bar, and sets the UI opacity of the on-screen buttons (the top-right
row, Fight, Explore, pinned macros, the d-pad and the quick-use bar; not the
HP/MP panel). Tap the HP/MP pill (top-left) to enlarge it to the full
stats card. Tools (top-right) has the menus, the on-screen keyboard and zoom
(or pinch the dungeon). Tools > Macros defines your own key sequences, each
with an optional emoji in place of its label; pin a macro to keep it on
screen above Explore. Dump # on the `%` sheet's top card writes the character
dump (like `#`) and copies its text to the clipboard. Messages appear in a fading
bubble; tap it for the log, and y/n questions get Yes / No buttons.

Long-press your own character for the orb menu: a ring of orbs around you.
Slide (or tap) onto Spells, Evoke or Abilities to fan out your spells,
wands and evokers, or abilities, and lift on one to use it; the other orbs
are your own actions (Pick up, Map, Rest, Look by default). Long-press any
orb in the ring to replace it, or use the + orb to add, move and remove.

Menus get touch layouts too (setting "Mobile menus", on with the mobile UI by
default): full-screen popups with a close button and the key hints as buttons.
Skills are one tappable list (tap = off / on / focus, ◎ sets a training
target, i describes), spells are cards (tap = cast, i = details, power /
range view), character selection is a single grouped list (first tap
previews, Choose picks), the `%` overview is a card sheet (HP/MP bars, stats,
resistance pips, tappable equipment, status chips; "Text view" for the
original), and number prompts get a keypad.

## Building

Everything builds from this checkout; build output and toolchains go to
per-user work directories (never into the checkout), and every location can be
changed with an environment variable.

| Target | Build machine | Script |
|--------|---------------|--------|
| Local webtiles server | Debian/Ubuntu or WSL, or a Mac + Xcode Command Line Tools | `scripts/setup.sh` |
| Linux server package | Debian/Ubuntu or WSL (x86-64 or arm64) | `scripts/setup.sh`, `scripts/package-server.sh` |
| Android APK | x86-64 Debian/Ubuntu or WSL | `scripts/build-android.sh`, `scripts/crossbuild-android.sh` |
| Windows exe | Windows 10/11 + .NET 6+ SDK | `scripts/build-windows.ps1` |
| macOS app | Mac (Apple silicon) + Xcode Command Line Tools | `scripts/build-macos.sh` |
| arm64 Linux server binary | x86-64 Debian/Ubuntu or WSL | `scripts/crossbuild-arm64.sh` |

Environment variables:

| Variable | Default | Used by |
|----------|---------|---------|
| `SDC_BUILD` | `~/sdc-build` | crawl checkout and Linux-side build trees |
| `SDC_CRAWL_REF` | master's head | crawl commit, branch or tag to fetch (`setup.sh`, Windows build) |
| `SDC_MAKE_FLAGS` | (none) | extra `make` flags for `setup.sh`, e.g. `BUILD_LUA=y BUILD_SQLITE=y BUILD_ZLIB=y` |
| `SDC_SKIP_BUILD` | `0` | `1`: `setup.sh` only fetches and patches the sources |
| `SDC_ALLOW_PATCH_FAIL` | `0` | `1`: skip a patch that no longer applies instead of failing |
| `SDC_VERSION_CODE`, `SDC_VERSION_NAME` | `3`, `2.0` | Android version (CI sets them per run) |
| `SDC_JOBS` | all cores | parallel build jobs |
| `DCSS_ANDROID_TOOLS` | `~/android-build` | Android SDK, NDK, Gradle |
| `SDC_PLAYER_RC` | (none) | options file bundled as the APK's starting `player.rc` |
| `SDC_KEYSTORE_FILE`, `SDC_KEYSTORE_PASSWORD`, `SDC_KEY_ALIAS`, `SDC_KEY_PASSWORD` | (none: debug key) | APK release signing |
| `SDC_DIST`, `SDC_VERSION` | `dist/`, `git describe` | output dir and version label of `package-server.sh` |
| `SDC_WIN_ROOT` | `%LOCALAPPDATA%\sdc-build` | Cygwin, sources and staging for the Windows build (a few GB, no spaces in the path) |
| `SDC_DIST` | `dist\` in the checkout | where the Windows exe goes (Windows build) |
| `SDC_WSL_DISTRO` | default distribution | `setup.cmd`, `run.cmd` |
| `SDC_MAC_ARCH` | `arm64` | macOS app: `arm64`, `x86_64` or `universal` |
| `SDC_MAC_SIGN_ID` | `-` (ad-hoc) | codesign identity for the macOS app, e.g. `Developer ID Application: Name (TEAMID)` |
| `SDC_NOTARY_APPLE_ID`, `SDC_NOTARY_TEAM_ID`, `SDC_NOTARY_PASSWORD` | (none) | notarize the macOS disk image (needs a Developer ID) |
| `SDC_ARM64_SUITE`, `SDC_ARM64_STDCXX` | `trixie`, `libstdc++-14-dev` | Debian release of the arm64 target |
| `SDC_DEPLOY`, `SDC_DEPLOY_DIR` | (none), `sdc-build/crawl/crawl-ref/source` | `crossbuild-arm64.sh ship` target |
| `SDC_SSH`, `SDC_SCP` | `ssh`, `scp` | `crossbuild-arm64.sh ship` (e.g. `ssh.exe`/`scp.exe` from WSL) |

All Linux-side builds start from the crawl checkout that `scripts/setup.sh`
makes, so run it first.

### Local webtiles server

`scripts/setup.sh` installs the build dependencies (apt; on a Mac a Python
venv in `$SDC_BUILD/mac-venv` instead, with Lua, SQLite, zlib and PCRE built
from crawl's own contribs), shallow-clones crawl into `$SDC_BUILD/crawl`, applies `patches/` and builds with
`WEBTILES=y`. `scripts/run.sh` copies `overlay/` into the checkout
(`scripts/apply.sh`), creates the autologin user and starts the server.

### Linux server package

```bash
SDC_MAKE_FLAGS="BUILD_LUA=y BUILD_SQLITE=y BUILD_ZLIB=y" bash scripts/setup.sh
bash scripts/package-server.sh   # -> dist/super-dungeon-crawl-server-linux-<arch>.tar.gz
```

The make flags build Lua, SQLite and zlib into the binary, so the package
needs only glibc, libstdc++ and ncurses on the target. It runs on systems with
the build machine's glibc or newer: build on the oldest release you want to
support. Build on an arm64 machine for an arm64 package.

### Android APK

```bash
bash scripts/build-android.sh init        # one time: JDK 17, QEMU, Android SDK, Gradle
bash scripts/crossbuild-android.sh build  # NDK, ncurses, crawl, bundled game data (~10 min)
bash scripts/build-android.sh build       # -> dist/super-dungeon-crawl.apk + .aab
```

After client-only changes (JS/CSS), `crossbuild-android.sh stage` re-stages
the client and game data before `build-android.sh build`. Crawl's level and
database caches are precompiled under QEMU so the first start on the phone is
quick. Without the `SDC_KEYSTORE_*` variables the APK is signed with the
Android debug key; use your own keystore for anything you distribute (an
installed APK only accepts updates signed with the same key).

How it works: `LocalServer.java` stands in for the webtiles server, serving
the client on `127.0.0.1` and running crawl through
`android/native/crawlhost.c`, which gives crawl a pty and relays its webtiles
socket.

### Windows exe

In PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1 all       # everything
```

or step by step:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1 init      # one time: Cygwin + deps
powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1 build     # crawl, crawlhost, stage (~15 min)
powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1 launcher  # launcher exe
powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1 package   # -> dist\super-dungeon-crawl.exe
```

After client-only changes, run `stage` then `package`. Crawl has no native
Windows webtiles port, so `crawl.exe` and `crawlhost.exe` (the same
`crawlhost.c`) are Cygwin builds; the exe carries the Cygwin DLLs and the
terminfo entry crawl needs. `windows/` is the C# launcher, which serves the
client on `127.0.0.1:47268`, like the Android app. Without the WebView2 runtime
it falls back to an Edge/Chrome `--app` window.

### macOS app

Easiest: double-click `build-mac-app.command` in Finder. It checks for the
Xcode Command Line Tools (and offers to install them), updates the checkout,
builds Stone Soup 0.35.0, and opens the finished disk image. Build files go
to `sdc-build/` next to the checkout.

If a new build is broken, double-click `build-earlier-version.command`. It
lists the recent versions of the code, newest first; one built on this Mac
before opens at once (each build keeps a copy of its disk image in
`dist/kept/`, the newest six), any other is built in a folder of its own
inside `sdc-build/`. The checkout itself stays on the newest code, so
`build-mac-app.command` builds the newest version as usual.

On a terminal the build shows each step with a ✓ when done, a progress bar
with a time estimate while Stone Soup compiles, and, if a step fails, its
error lines and the log file to look at (`sdc-build/mac-*.log`). Ctrl+C stops
it cleanly. `SDC_VERBOSE=1` shows every command's output instead; `NO_COLOR=1`
turns colour off. Off a terminal (CI) the output is plain text.

By hand, on a Mac with the Xcode Command Line Tools (`xcode-select --install`):

```bash
SDC_CRAWL_REF=0.35.0 bash scripts/build-macos.sh all   # everything -> dist/super-dungeon-crawl-macos-arm64.dmg
```

(Without `SDC_CRAWL_REF` it builds crawl's development head. Building for
the Mac's own chip needs nothing else; `SDC_MAC_ARCH=universal` or the other
chip also needs Homebrew's `pkg-config` and `libpng`.)

or step by step:

```bash
bash scripts/build-macos.sh init      # one time: Python venv with PyYAML and tornado
bash scripts/build-macos.sh build     # crawl, crawlhost, stage (~10 min)
bash scripts/build-macos.sh app       # launcher + "Super Dungeon Crawl.app", signed
bash scripts/build-macos.sh package   # -> dist/super-dungeon-crawl-macos-arm64.dmg
bash scripts/build-macos.sh run       # start the built app with --debug
```

After client-only changes, run `stage`, `app` then `package`. crawl is a
native build with Lua, SQLite, zlib and PCRE built in, so it needs only
macOS's own libraries. `macos/` is the launcher: an AppKit window around
WKWebView (`main.m`) and the same local server as the Windows exe, in plain C
(`localserver.c`), serving the client on `127.0.0.1:47268`. crawl and
`crawlhost` sit next to it in `Contents/MacOS`; the game data and the client
are in `Contents/Resources/game`. `macos/headless.c` runs that server without
the window, which also works on Linux:

```bash
cc -O2 -o sdc-headless macos/headless.c macos/localserver.c -lpthread
./sdc-headless GAME_ROOT     # GAME_ROOT: bin/crawl, bin/crawlhost, crawl/, web/
```

#### Versions of the Mac app

The Mac app has its own version, following
[Semantic Versioning](https://semver.org/), plus a build number. The main
menu's last line shows both, then the releases it is built on, for example
`Super Dungeon Crawl for Mac 1.0.0 (build 20) · based on SDC 1.7.1 · Stone
Soup 0.35.0`. Finder shows the version and the build number in the app's
info.

- `macos/VERSION` is the version, `MAJOR.MINOR.PATCH`. What players rely on
  (the "public API" Semantic Versioning asks a project to declare) is that
  their saves, settings and backups carry over from one build to the next.
  - MAJOR goes up when they may not: saves from earlier builds may not load,
    settings or backups are lost, or the game underneath changes (a new
    Stone Soup or Super Dungeon Crawl release).
  - MINOR goes up for a new feature, screen, key or setting.
  - PATCH goes up for fixes and adjustments to existing features.
  - Raising one number resets the ones after it (1.4.3 -> 1.5.0 -> 2.0.0).
    Every pushed change to the game raises at least PATCH, so two builds
    never share a version.
- `macos/BUILD` is the build number: one more for every pushed change to the
  game, never reset (the "+20" of `1.0.0+20` in Semantic Versioning's
  terms). Changes to tools, notes or the CI alone don't raise either file.
- `macos/UPSTREAM_VERSION` is the Super Dungeon Crawl release the fork is
  based on.

Versions 1.0.0 (build 20) and later use this scheme. Earlier builds were
numbered `1.7.1-mac.1` to `1.7.1-mac.19`; `build-earlier-version.command`
still shows those numbers for them. `CHANGELOG.md` has one section per
version.

Without `SDC_MAC_SIGN_ID` the app is ad-hoc signed: it runs on the Mac that
built it, and other Macs ask to allow it once (see
[macOS](#macos-apple-silicon)). With a Developer ID and the
`SDC_NOTARY_*` variables, the disk image is signed, notarized and stapled,
and opens without a warning.

### arm64 Linux server

To host the webtiles server on an arm64 machine (for example a single-board
computer), either run `scripts/setup.sh` on it (slow: up to an hour on a small
board), or cross-build the binary on an x86-64 machine in a few minutes:

```bash
bash scripts/crossbuild-arm64.sh init     # one time: cross toolchain, QEMU, arm64 sysroot
bash scripts/crossbuild-arm64.sh build    # -> $SDC_BUILD/crawl-arm64/crawl-ref/source/crawl
SDC_DEPLOY=user@host bash scripts/crossbuild-arm64.sh ship   # copy as crawl.new
```

The server needs a checkout made by `setup.sh` (for the game data and
webserver). `ship` copies the binary next to its `crawl` as `crawl.new`; swap
it in when no game is running. Set `SDC_ARM64_SUITE` (and `SDC_ARM64_STDCXX`)
if the server runs a Debian release other than trixie. Client-only updates
need no new binary: `scripts/apply.sh` on the server.

### GitHub Actions

`.github/workflows/ci.yml` checks every push (JS/Python syntax, shellcheck,
the patches and client hooks against upstream crawl, the Android Java).

`.github/workflows/release.yml` builds everything from one pinned crawl commit:
the server packages (x86-64 on `ubuntu-22.04`, arm64 on `ubuntu-22.04-arm`),
the APK (plus the Google Play bundle, `.aab`), the Windows exe and the macOS
app (on `macos-15`, an Apple silicon runner).

- Push a tag `v*` (for example `git tag v2.0.0 && git push origin v2.0.0`) to
  build and publish a GitHub Release with all five files.
- Run it by hand from the Actions tab to get the files as workflow artifacts
  only; the `crawl_ref` input picks a crawl commit, branch or tag.
- For a stable Android signing key, add the repository secrets
  `ANDROID_KEYSTORE_BASE64` (base64 of a `.jks` file),
  `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`.
  Without them each release is signed with a throwaway debug key, and players
  must uninstall the app (and lose its saves) before installing a newer
  release.

- To sign and notarize the macOS app, add `MACOS_CERT_P12_BASE64` (base64
  of your "Developer ID Application" certificate exported as `.p12`),
  `MACOS_CERT_PASSWORD`, `MACOS_SIGN_ID` (the identity's full name), and for
  notarization `APPLE_ID`, `APPLE_TEAM_ID` and `APPLE_APP_PASSWORD` (an
  app-specific password). Without them the app is ad-hoc signed.

Make a keystore once with
`keytool -genkeypair -keystore release.jks -alias sdc -keyalg RSA -keysize 4096 -validity 10000`
and keep it safe: losing it means future releases can't update existing
installs.

## Crawl patches

Every build applies every `patches/*.patch` through `scripts/apply_patches.sh`
(idempotently). A patch that no longer applies to the chosen crawl commit
stops the build; `SDC_ALLOW_PATCH_FAIL=1` builds without it instead.

- `damage-numbers.patch` (`attack.cc`): melee and missile attack messages
  carry the damage dealt ("You hit the goblin for 7!"); the client shows it as
  damage numbers.
- `spell-damage-numbers.patch` (`beam.cc`): the same for spell and beam hits
  ("The bolt of fire hits the goblin for 12!"). `spellfx.js` gives every
  element its own number style and motion. Without the patch the spell still
  animates, with an element word instead of the number.
- `webtiles-abilities.patch` (`tileweb.cc/.h`): the webtiles `player` message
  gets an `abilities` field (the god invocations of the `a` menu), which the
  quick-use bar shows as a group in front of the item slots.
- `webtiles-spells.patch` (`tileweb.cc/.h`): the `player` message also gets
  `spells` (memorised spells with letter, MP, fail %), `talents` (every
  ability) and `evokables` (evocable inventory items), for the mobile orb
  menu. Without it the orb menu falls back to the stock `z` / `a` / `V` menus.
- `webtiles-tohit.patch` (`describe.cc/.h`, `tileweb.cc/.h`): the `player`
  message also gets `sdc_hit`, your hit chance and each monster's hit chance
  against you for every monster in view (the describe screen's numbers), for
  the monster hover card. Must sort after the other `webtiles-` patches.
- `autopickup-slots.patch` (`dat/defaults/autopickup_exceptions.txt`, data
  only, no rebuild): the default "pick up armour for empty slots" autopickup
  function reads the `sdc_slot_pickup` option (`off` / `aux` / `all`), which
  the settings panel sends (Game, "Pick up gear for empty slots"). `all`
  adds shields/orbs and body armour to crawl's default aux armour. Crawl reads
  the file at game start, so copying it into a running install is enough.
- `help-search.patch` (`command.cc`, `database.cc/.h`, `lookup-help.cc/.h`,
  `main.cc`, `dgn-overview.cc`, and the manual, options guide and FAQ): a
  search in the help. `?/` (or `/`, `=` or Ctrl+F on any help screen) asks
  for a word and lists every place it appears, grouped: names of species,
  backgrounds, monsters, spells and other described things first, then the
  manual, aptitudes, quickstart, key help, macros and options pages, the FAQ,
  and descriptions that mention it; whole-word matches come before matches
  inside a word. A page opens at the match with the matching lines marked; a
  monster, spell, item and the like opens Lookup's own page with its stats.
  Lookup ("describe a monster, spell...") moves from `?/` to `?\`, and the
  game menu, the dungeon overview's hints, the manual, the options guide and
  the FAQ say so.
- `tactical-numbers.patch` (`attack.cc/.h`, `melee-attack.cc`,
  `ranged-attack.cc`, `beam.cc`, `spl-damage.cc`): more damage numbers.
  Weapon brand lines get " for N" ("You burn the orc for 3!"); a beam or
  brand whose damage resistance cut to three quarters or less, or
  vulnerability raised by a quarter or more, adds "(resisted)" or
  "(vulnerable)" after the number; spells that print no number (Freeze,
  Airstrike, Shatter...) send the client a `sdc_dmg` message with the
  target, damage and element.
- `travel-updown-hint.patch` (`travel.cc`): the `G` prompt names its existing
  `<` / `>` keys (travel to the floor above or below). `D` and `U` can't be
  used for this: they are the Dungeon and Depths branches.
- `zz-clown-leprechaun.patch` (new `sdc-funhouse.cc/.h`, `dat/jobs/clown.yaml`,
  `dat/species/leprechaun.yaml`, the ability, monster, mutation, trap and
  unrand tables, tiles under `rltiles/`, descriptions): the Clown background
  and the Leprechaun species. New enum values are appended at the end of
  their lists so existing saves still load. Touches `beam.cc` and
  `melee-attack.cc` after the patches above, so it must sort last. The tiles
  are drawn by `tools/sdc_art.py` (which also drew the new-game portraits in
  `overlay/webserver/game_data/static/`; the Leprechaun's is now from
  `tools/portraits/`, which also keeps the alternative versions).
- `zzz-busy-turns.patch` (`attack.cc/.h`, `melee-attack.cc`,
  `ranged-attack.cc`, `item-name.cc`, `tileweb.h`, `spl-damage.cc`): sends
  an `sdc_atk` message for every melee or ranged attack you can see
  (positions, factions, names, result, damage, kill), for the page's
  numbers and log hover (`turnplay.js`), and an `sdc_ident`
  message when an item type becomes known (`identcard.js`). Adds
  `sdc_client_pos()` to `tileweb.h`: positions in messages to the page are
  counted from the level's origin, like the map's; `spl-damage.cc`'s
  `sdc_dmg` now uses it too. Applied after `zz-clown-leprechaun.patch`
  (both change `melee-attack.cc`).
- `zzzz-help-sdc-page.patch` (`command.cc`, new `docs/sdc_additions.txt`):
  a help page, "Super Dungeon Crawl additions" (`?` then `S`), listing the
  keys, features and settings this project adds; included in the `?/`
  search.
- `zzzz-ident-real-item.patch` (`item-name.cc`, `items.cc`, `item-prop.cc`):
  the identify banner names the real item when the game knows it, so a ring
  shows its plus.
- `zzzz-item-sheet.patch` (`describe.cc`): with a weapon or armour
  description, sends an `sdc_item` message with the game's numbers for the
  item and for what you have in that slot (damage rating, attack delay,
  accuracy, skill; AC/EV/SH before and after), for the page's stat sheet
  (`itemsheet.js`).
- `zzzz-scroll-outlines.patch` (`item-use.cc`): after a scroll with an
  effect on the map, sends an `sdc_scroll` message with the area covered and
  the monsters affected or not (`scrolloutline.js`).
- `zzzzz-feedback.patch` (`player.cc`, `mon-ench.cc`, `religion.cc`,
  `mutation.cc`, `items.cc`): small messages for the page's `feedback.js`:
  `sdc_xl` (a level gained, with its HP / MP / stat gains), `sdc_mstat` (a
  visible monster gained or lost a status), `sdc_god` (a new piety rank and
  its powers), `sdc_mut` (a mutation gained), `sdc_pick` (an item picked up)
  and `sdc_here` (standing on a pile). Applied after the `zzzz-` patches
  (it changes `items.cc` after `zzzz-ident-real-item.patch`).
- `zzzzzz-spell-plate.patch` (`spl-cast.cc`, `directn.cc`): while a spell
  is aimed, sends `sdc_cast` (the spell's name, icon, schools, MP cost,
  failure chance, range and power; again with `on: false` when aiming ends)
  and `sdc_aim` (the target square as it moves), for the page's spell
  banner (`spellplate.js`).
- `zzzzzzz-gear-sheet.patch` (`describe.cc`): for rings, amulets and
  talismans, `sdc_item` carries the player's stats now and in each case the
  sheet compares (with it; instead of each item that would come off;
  without it; in the talisman's form), worked out by briefly changing the
  equipment and form as the game's own previews do.
- `zzzzzz-ident-use.patch` (`item-name.cc`, `potion.cc`, `item-use.cc`,
  `player-equip.cc`): `sdc_ident` carries `use`, true when the item was
  identified by drinking, reading or putting it on; the "Identified" banner
  only treats the log lines around it as the item's effect then.
- `zzzzzzzzz-worn-page.patch` (`invent.cc`, `invent.h`, `describe.cc`): the
  inventory (`i`) opens on a "Worn" page: the worn items in body order (head
  to feet), then the gear carried but not worn. With it the game sends
  `sdc_worn`: the body-part rows, what each worn item does (what taking it
  off would change, worked out like the gear sheets, plus its other short
  properties), what the gear adds to Str/Int/Dex and what it grants, for
  the page's Caves of Qud style view (`wornpage.js`).
- `zzzzzzzzzz-drop-menu.patch` (`invent.cc`, `invent.h`, `tileweb.cc`): in
  the drop menu (`d`) the item symbols (`[ ) " = ! ?` and the rest) jump to
  their section, switching page if needed, instead of picking every item of
  that kind; Space then picks the section minus worn items; `-` clears the
  picks on every page. The game sends `sdc_drop` after every key (the page's
  rows, every pick on every page, the jumped-to section) and takes
  `sdc_drop_cmd` from the page (put back an item, switch page) for the pack
  and floor columns (`dropmenu.js`).
- `zzzzzzzzzzzz-events.patch` (new `sdc-events.cc/.h`, `Makefile.obj`, hooks in
  `spl-cast.cc`, `ability.cc`, `mon-cast.cc`, `actor.cc`, `message.cc`,
  `player-notices.cc`, `mon-death.cc`, `item-use.cc`, `mutation.cc`,
  `religion.cc`, `god-wrath.cc`): tells the page about events that were only
  in the message log (`events.js`; `portalcard.js` draws the card for a timed
  portal from the log line alone, `enemycard.js` the one for a dangerous enemy,
  both with `glyphcard.js`, `godcard.js` the gods' banners and
  `godmosaic.js` their two mosaic looks): `sdc_cast_end` (a spell or ability
  worked, failed and what that did to you, or was refused and why), `sdc_ev`
  (an enemy casts or resists, an ally dies, gear changed by a scroll, banes,
  penance, wrath) and `sdc_enc` (a dangerous enemy came into view). For the combat log
  grouped by turn (`combatlog.js`) an enemy's or ally's cast also carries the
  spell's icon, schools, aim and the caster's id, `sdc_hurt` (hook in
  `ouch.cc`) reports each loss of health with its cause, `sdc_history`
  gives the turn of every line in the full history, the combat records
  carry the turn they belong to (`attack.cc`, `spl-damage.cc`), and a missile
  that hits is no longer recorded as a miss (`ranged-attack.cc`). For fights
  shown step by step (`steps.js`) a turn is sent in the order things happened:
  `sdc_step` as an action begins (`melee-attack.cc`, `ranged-attack.cc`,
  `throw.cc`, `mon-cast.cc`), with the log so far (`message.cc`, the last line
  is taken back and sent again when more joins it) and the map for a
  monster's action and after a death (`tileweb.cc` `sdc_sync`). Must sort
  after every patch above that touches these files.
- `zzzzzzzzzzz-skill-screen.patch` (`skill-menu.cc`, `skill-menu.h`,
  `describe.cc`, `describe.h`, `tileweb.cc`): the skill screen (`m`) sends
  `sdc_skills` when it opens and after every key (its switches, and each
  skill's level, share of experience, cost, aptitude and target), with the
  details of the skill under the page's cursor (when its target is reached,
  what one more level changes, the wielded weapon's minimum delay, the
  game's text), and takes `sdc_skill_cmd` from the page (cursor moved, clear
  all targets) for `skillpage.js`. The screen's own keys are unchanged.

To revert them, `git checkout` those files in `$SDC_BUILD/crawl` and rebuild.

## Security notes

- The bundled `overlay/webserver/config.yml` logs everyone in as `player`
  with no password. It is for a single-user local install only (from source it
  listens on all interfaces inside WSL, which only this PC can reach; the
  server package listens on loopback unless you change it). Anyone who can
  reach the port plays as `player`, so never open it on a public or shared
  network. To host for other people, use `overlay/webserver/config.public.yml`
  (real accounts, loopback bind) behind an HTTPS reverse proxy.
- The Android app, the Windows exe and the macOS app serve the game on loopback
  (`127.0.0.1`), which other apps on the device and web pages in a browser
  can also reach. So every launch makes a random token: the page URL carries
  it, `index.html` is only served with it, and the game's WebSocket needs it
  plus a loopback `Host` and `Origin` header. Other pages, apps and DNS
  rebinding get a 403. Message sizes are capped.
- The Android app allows plain http only to loopback and navigates nowhere
  else. WebView remote debugging (`chrome://inspect`) is off unless the APK
  is built debuggable (`-PsdcDebug` on the Gradle command line).
- Build downloads are checked: the Android command-line tools, Gradle and
  ncurses against pinned SHA-256 checksums, the Cygwin installer against its
  checksum and Authenticode signature. GitHub Actions are pinned to commit
  hashes (Dependabot proposes updates).

## Development

```
overlay/                      copied over crawl-ref/source/
  webserver/config.yml        local server overrides (autologin, port)
  webserver/server.py         stock server.py + sdc_chars.install()
  webserver/sdc_chars.py      saved characters per account: lobby data, -name, name ownership
  webserver/templates/        lobby banner and game links (the lobby data)
  webserver/game_data/static/
    crt.js                    core: HUD, WebGL CRT shader, hotkeys, settings panel
    sdc_api.js                shared settings / option registry / event bus
    fxkit.js                  shared helpers for the effect modules
    crt.css                   phosphor theme, HUD panels (@imports the rest)
    light.js, alive.js, depth.js   lighting, living tiles, 2.5D data for the shader
    mobile.js/.css            mobile/touch layout
    chardump.js/.css          character dump to the clipboard (mobile % sheet)
    (+ bars, stats, toolbar, quickbar, crt_splash and the *fx effect modules)
  webserver/static/
    sdc_title.png, sdc_loader.css   loading screen (title art + progress bar)
    sdc_lobby.js/.css         lobby: saved characters and new-game cards (all builds)
patches/                      crawl source patches
scripts/
  setup.sh, run.sh, apply.sh  local server: build, start, apply the client
  fetch_crawl.sh              shallow crawl checkout at SDC_CRAWL_REF
  apply_patches.sh            patches/ into a crawl checkout (every build)
  stage_client.sh             client + game data for the Android / Windows builds
  package-server.sh           Linux server tarball
  patch_client.py             hooks crt.js into game.js / game.html, loader + lobby into client.html / client.js
  ensure_user.py              creates the autologin user
  deploy-static.sh            copy changed static files into the checkout
  build-android.sh            Android toolchain + APK
  crossbuild-android.sh       crawl for Android (NDK) + bundled game data
  build-windows.ps1           Windows standalone: Cygwin, launcher, one-exe package
  cygbuild-windows.sh         the Cygwin side of the Windows build
  build-macos.sh              macOS app: crawl, launcher, .app, .dmg
  crossbuild-arm64.sh         crawl for arm64 Linux servers
android/                      fullscreen WebView app (Java, no dependencies)
  native/crawlhost.c          runs crawl in a pty and relays its webtiles socket
  native/render_client.py     renders client.html for the bundled client
windows/                      launcher exe for the Windows standalone (C#)
macos/                        the macOS app
  main.m                      window (AppKit + WKWebView), menus, saves folder
  localserver.c/.h            the local server (C port of windows/LocalServer.cs)
  headless.c                  that server without the window (testing, Linux too)
  Info.plist, AppIcon.icns    app bundle metadata and icon
```

Feature modules talk to each other only through `sdc_api.js` (options, events,
commands). For live testing against a running local server, copy changed
static files into the checkout with `scripts/deploy-static.sh <file>...` and
reload the page; no server restart is needed. Most effect modules have a
browser console helper of the form `sdc_<module>_test("name")`, for example
`sdc_wandfx_test("polymorph")` or `sdc_rangedfx_test("cannon")`.

`patch_client.py` makes a few asserted string edits to `game.js` (so the
dungeon can use the full width) and `game.html` (the stylesheet link). If an
upstream update moves that code, it stops with a clear error instead of
producing a half-broken client.

## License

GPL-2.0-or-later, like DCSS itself. See [LICENSE](LICENSE) and
[NOTICE](NOTICE) for third-party components.
