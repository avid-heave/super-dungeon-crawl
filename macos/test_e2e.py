#!/usr/bin/env python3
"""End-to-end test of the macOS app's local server (macos/localserver.c),
talking to it the way the game page does. Standard library only.

    test_e2e.py URL WORK_DIR [--name NAME]

URL is the page URL the app prints with --debug (or sdc-headless prints):
http://127.0.0.1:PORT/?k=TOKEN#lobby. WORK_DIR is crawl's -dir (saves/ is
checked there).

Checks, in order:
  1. access control: the page needs the token, a loopback Host, and the
     WebSocket a matching Origin
  2. the lobby arrives over the WebSocket
  3. a new character is created and played for a few turns
  4. going back to the lobby saves it: the save file exists and the lobby
     lists it with a description (needs crawl's UTF-8 locale fix)
  5. the save loads again without character creation
  6. --leave-running: the game is left running, for a quit-saves test by the
     caller (quit the app, then check that the save file was rewritten)
Exits non-zero with a message on the first failure.
"""
import argparse
import base64
import glob
import html
import http.client
import json
import os
import re
import socket
import struct
import sys
import time
import urllib.parse


def fail(msg):
    print("FAIL: " + msg, flush=True)
    sys.exit(1)


def ok(msg):
    print("ok: " + msg, flush=True)


def http_get(port, path, host=None):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=10)
    c.putrequest("GET", path, skip_host=True)
    c.putheader("Host", host or "127.0.0.1:%d" % port)
    c.putheader("Connection", "close")
    c.endheaders()
    r = c.getresponse()
    body = r.read()
    c.close()
    return r.status, body


class WS:
    """A minimal WebSocket client (text frames, no extensions)."""

    def __init__(self, port, token, origin=None):
        self.sock = socket.create_connection(("127.0.0.1", port), timeout=10)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            "GET /socket?k=%s HTTP/1.1\r\n"
            "Host: 127.0.0.1:%d\r\n"
            "Upgrade: websocket\r\nConnection: Upgrade\r\n"
            "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n"
            "Origin: %s\r\n\r\n"
            % (token, port, key, origin or "http://127.0.0.1:%d" % port)
        )
        self.sock.sendall(req.encode())
        head = b""
        while b"\r\n\r\n" not in head:
            chunk = self.sock.recv(1)
            if not chunk:
                break
            head += chunk
        self.status = int(head.split(b" ", 2)[1]) if head else 0
        self.buf = b""

    def _recv(self, n):
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise EOFError("socket closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def send(self, obj):
        data = json.dumps(obj).encode()
        hdr = bytearray([0x81])
        n = len(data)
        if n < 126:
            hdr.append(0x80 | n)
        elif n < 65536:
            hdr.append(0x80 | 126)
            hdr += struct.pack(">H", n)
        else:
            hdr.append(0x80 | 127)
            hdr += struct.pack(">Q", n)
        mask = os.urandom(4)
        hdr += mask
        self.sock.sendall(bytes(hdr) + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def recv_text(self, timeout):
        """The next text message, or None on timeout."""
        self.sock.settimeout(timeout)
        try:
            msg = b""
            while True:
                b0, b1 = self._recv(2)
                op, fin = b0 & 0x0F, b0 & 0x80
                n = b1 & 0x7F
                if n == 126:
                    n = struct.unpack(">H", self._recv(2))[0]
                elif n == 127:
                    n = struct.unpack(">Q", self._recv(8))[0]
                if b1 & 0x80:
                    mask = self._recv(4)
                    payload = bytes(b ^ mask[i % 4] for i, b in enumerate(self._recv(n)))
                else:
                    payload = self._recv(n)
                if op == 0x8:
                    raise EOFError("server closed the WebSocket")
                if op == 0x9:  # ping: answer
                    self.sock.sendall(bytes([0x8A, 0x80]) + os.urandom(4))
                    continue
                if op in (0x1, 0x0):
                    msg += payload
                    if fin:
                        return msg.decode("utf-8")
        except socket.timeout:
            return None

    def close(self):
        try:
            self.sock.sendall(bytes([0x88, 0x80]) + os.urandom(4))
        except OSError:
            pass
        self.sock.close()


def messages(text):
    """Webtiles sends single messages and {"msgs": [...]} batches."""
    try:
        obj = json.loads(text)
    except ValueError:
        return []
    if isinstance(obj, dict) and isinstance(obj.get("msgs"), list):
        return [m for m in obj["msgs"] if isinstance(m, dict)]
    return [obj] if isinstance(obj, dict) else []


class Session:
    def __init__(self, ws):
        self.ws = ws
        self.seen = []  # every message type, in order

    def wait(self, pred, timeout, what):
        end = time.time() + timeout
        while time.time() < end:
            text = self.ws.recv_text(max(0.1, end - time.time()))
            if text is None:
                continue
            for m in messages(text):
                self.seen.append(m.get("msg"))
                if pred(m):
                    return m
        fail("timed out after %ds waiting for %s (last messages: %s)"
             % (timeout, what, self.seen[-15:]))

    def drain(self, secs):
        """Read for secs; returns the messages."""
        out = []
        end = time.time() + secs
        while time.time() < end:
            text = self.ws.recv_text(max(0.05, end - time.time()))
            if text:
                for m in messages(text):
                    self.seen.append(m.get("msg"))
                    out.append(m)
        return out

    def key(self, ch):
        self.ws.send({"msg": "input", "text": ch})

    def lobby(self, timeout=90):
        m = self.wait(lambda m: m.get("msg") == "set_game_links", timeout, "the lobby")
        found = re.search(r'data-lobby="([^"]*)"', m.get("content", ""))
        if not found:
            fail("lobby message without data: %r" % m.get("content", "")[:200])
        return json.loads(html.unescape(found.group(1)))


def save_files(work, name):
    return sorted(glob.glob(os.path.join(work, "saves", "**", name + ".cs"), recursive=True))


def in_game(m):
    # crawl sends "player" with the character's stats once the game runs
    # (a blank one with HP 0 can come during character creation)
    return (m.get("msg") == "player" and m.get("name")
            and isinstance(m.get("hp"), int) and m["hp"] > 0)


def start_new_character(sess, name):
    sess.ws.send({"msg": "play", "game_id": "normal~" + name})
    sess.wait(lambda m: m.get("msg") == "game_started", 60, "game_started")
    sess.wait(lambda m: m.get("msg") == "game_client", 30, "game_client (the page)")
    ok("crawl started; game_client page received")
    # character creation: the first species, the first background, the first
    # weapon (if asked), until crawl reports the player
    for _ in range(12):
        for m in sess.drain(2.0):
            if in_game(m):
                return m
        sess.key("a")
    fail("no player after character creation (messages: %s)" % sess.seen[-30:])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url")
    ap.add_argument("work_dir")
    ap.add_argument("--name", default="sdctest")
    ap.add_argument("--leave-running", action="store_true",
                    help="end with the loaded game still running")
    ap.add_argument("--idle-seconds", type=int, default=120,
                    help="crawl makes no backup when quitting this soon after "
                         "loading (SDC_BACKUP_IDLE_SECONDS in the server's "
                         "environment; 120 by default)")
    a = ap.parse_args()

    u = urllib.parse.urlparse(a.url)
    port = u.port
    token = urllib.parse.parse_qs(u.query).get("k", [""])[0]
    if not port or not token:
        fail("URL needs a port and ?k=TOKEN: " + a.url)

    # 1. access control
    st, body = http_get(port, "/")
    if st != 403:
        fail("page without token: HTTP %d, want 403" % st)
    st, body = http_get(port, "/?k=wrong")
    if st != 403:
        fail("page with a wrong token: HTTP %d, want 403" % st)
    st, body = http_get(port, "/?k=" + token, host="evil.example:%d" % port)
    if st != 403:
        fail("page with a foreign Host: HTTP %d, want 403" % st)
    st, body = http_get(port, "/?k=" + token)
    if st != 200 or b"<html" not in body.lower():
        fail("page with token: HTTP %d, %d bytes" % (st, len(body)))
    ok("page served only with the token and a loopback Host (%d bytes)" % len(body))
    for path in re.findall(rb'(?:src|href)="(/static/[^"?#]+)', body)[:5]:
        st, _ = http_get(port, path.decode())
        if st != 200:
            fail("asset %s: HTTP %d" % (path.decode(), st))
    # the game's tile pictures and their index files: without them the game
    # page waits on its loading screen forever (a local build in session 10
    # made only the crawl program, not crawl's "all" target)
    for f in ("main.png", "player.png", "floor.png", "gui.png", "tileinfo-main.js",
              "tileinfo-player.js", "tileinfo-dngn.js", "tileinfo-gui.js"):
        st, _ = http_get(port, "/gamedata/local/" + f)
        if st != 200:
            fail("game data %s: HTTP %d (the game page would never finish loading)" % (f, st))
    ok("page assets load, tile pictures included")

    bad = WS(port, token, origin="https://evil.example")
    if bad.status != 403:
        fail("WebSocket from a foreign Origin: HTTP %d, want 403" % bad.status)
    bad.sock.close()
    bad = WS(port, "wrong")
    if bad.status != 403:
        fail("WebSocket with a wrong token: HTTP %d, want 403" % bad.status)
    bad.sock.close()
    ws = WS(port, token)
    if ws.status != 101:
        fail("WebSocket upgrade: HTTP %d, want 101" % ws.status)
    ok("WebSocket only with the token and our own Origin")

    # 2. lobby
    sess = Session(ws)
    ws.send({"msg": "go_lobby"})
    lobby = sess.lobby()
    modes = [m["mode"] for m in lobby.get("modes", [])]
    if "normal" not in modes:
        fail("lobby without the normal mode: %s" % modes)
    for f in save_files(a.work_dir, a.name):
        fail("a save for %s already exists: %s (use a fresh WORK_DIR or --name)" % (a.name, f))
    ok("lobby: modes %s, %d saved characters" % (modes, len(lobby.get("chars", []))))

    # 3. new character, a few turns
    t0 = time.time()
    p = start_new_character(sess, a.name)
    ok("in game after %.0fs: %s the %s %s, HP %s" % (
        time.time() - t0, p.get("name"), p.get("species"), p.get("title", ""), p.get("hp")))
    for k in "hjklyubn":  # a step in each direction (walls just print a message)
        sess.key(k)
        sess.drain(0.4)
    sess.drain(1.0)
    ok("moved around (map/player updates received: %s)"
       % ", ".join(sorted({str(x) for x in sess.seen[-40:] if x})))

    # 4. back to the lobby: crawl saves and exits
    ws.send({"msg": "go_lobby"})
    sess.wait(lambda m: m.get("msg") == "game_ended", 30, "game_ended after go_lobby")
    lobby = sess.lobby(60)
    saves = save_files(a.work_dir, a.name)
    if not saves:
        fail("no save file for %s under %s/saves" % (a.name, a.work_dir))
    ok("saved: %s (%d bytes)" % (saves[0], os.path.getsize(saves[0])))
    mine = [c for c in lobby.get("chars", []) if c.get("name") == a.name]
    if not mine:
        fail("lobby does not list %s: %s" % (a.name, lobby.get("chars")))
    if not mine[0].get("desc"):
        fail("lobby lists %s without a description (crawl -save-json failed?)" % a.name)
    ok("lobby lists the save: %r" % mine[0]["desc"])

    # 4b. save backups (the Mac app's server sends "backups"): quitting
    # within --idle-seconds of starting makes no copy, only the ".backed-up"
    # mark; a longer first session makes one
    bdir = os.path.join(a.work_dir, "Backups", a.name)
    if "backups" in lobby:
        copies = sorted(glob.glob(os.path.join(bdir, "*.cs")))
        marked = os.path.exists(os.path.join(bdir, ".backed-up"))
        if time.time() - t0 < a.idle_seconds - 5:
            if copies or not marked:
                fail("quitting straight after starting: copies %s, .backed-up %s"
                     % (copies, marked))
            ok("quitting straight after starting made no backup, as designed")
        elif copies or marked:
            ok("first session: %s" % ("a backup made" if copies else "no backup (quick)"))
        else:
            fail("first session: neither a backup nor the .backed-up mark")

    # 5. load it again
    mtime = os.path.getmtime(saves[0])
    ws.send({"msg": "play", "game_id": "normal~" + a.name})
    sess.wait(lambda m: m.get("msg") == "game_client", 60, "game_client on load")
    p = sess.wait(in_game, 60, "the loaded player (no character creation)")
    t_load = time.time()
    ok("save loaded: %s, HP %s" % (p.get("name"), p.get("hp")))

    backups = "backups" in lobby
    if backups and not a.leave_running:
        # leaving again without taking a turn: no new copy, the mark is set
        before = sorted(glob.glob(os.path.join(bdir, "*.cs")))
        ws.send({"msg": "go_lobby"})
        sess.wait(lambda m: m.get("msg") == "game_ended", 30, "game_ended")
        sess.lobby(60)
        after = sorted(glob.glob(os.path.join(bdir, "*.cs")))
        if after != before or not os.path.exists(os.path.join(bdir, ".backed-up")):
            fail("leaving without a turn: copies %s -> %s, .backed-up %s"
                 % (before, after, os.path.exists(os.path.join(bdir, ".backed-up"))))
        ok("leaving straight after loading made no backup")
        # a longer session (a turn, and past the idle time): its exit makes
        # a copy with a label, and the lobby lists it
        ws.send({"msg": "play", "game_id": "normal~" + a.name})
        sess.wait(lambda m: m.get("msg") == "game_client", 60, "game_client on load")
        sess.wait(in_game, 60, "the loaded player")
        t_load = time.time()
        sess.key("s")
        sess.drain(1.0)
        time.sleep(max(0, a.idle_seconds + 2 - (time.time() - t_load)))
        sess.key("s")
        sess.drain(1.0)
        ws.send({"msg": "go_lobby"})
        sess.wait(lambda m: m.get("msg") == "game_ended", 30, "game_ended")
        lobby = sess.lobby(60)
        copies = sorted(glob.glob(os.path.join(bdir, "*.cs")))
        labels = sorted(glob.glob(os.path.join(bdir, "*.json")))
        if len(copies) <= len(before) or not labels:
            fail("no backup of %s under %s (copies %s, labels %s)"
                 % (a.name, bdir, copies, labels))
        lab = json.load(open(labels[-1]))
        if not lab.get("place") or not lab.get("xl"):
            fail("backup label without place / XL: %s" % lab)
        if not os.path.exists(os.path.join(bdir, ".backed-up")):
            fail("no .backed-up mark after quitting made a backup")
        listed = [b for b in lobby["backups"] if b.get("name") == a.name]
        if not listed or not listed[0].get("points"):
            fail("lobby does not list the backups of %s: %s" % (a.name, lobby["backups"]))
        ok("backup made: %s (%s), listed with %d restore point(s)"
           % (os.path.basename(copies[-1]), lab.get("why"), len(listed[0]["points"])))
        ws.send({"msg": "play", "game_id": "normal~" + a.name})
        sess.wait(lambda m: m.get("msg") == "game_client", 60, "game_client on load")
        sess.wait(in_game, 60, "the loaded player")

    if a.leave_running:
        sess.key("s")  # rest a turn, so the next save differs
        sess.drain(1.0)
        print("LEFT_RUNNING save=%s mtime=%f" % (saves[0], mtime), flush=True)
        # keep the socket open: the caller quits the app now
        sess.drain(5.0)
        return
    # restoring is refused while a game runs
    if backups:
        point = listed[0]["points"][0]["file"]
        ws.send({"msg": "sdc_restore", "name": a.name, "file": point})
        refused = sess.lobby(30)
        if "error" not in refused:
            fail("restore during a game was not refused: %s" % refused.get("notice"))
        ok("restore refused while playing: %r" % refused["error"])
    ws.send({"msg": "go_lobby"})
    sess.wait(lambda m: m.get("msg") == "game_ended", 30, "game_ended")
    sess.lobby(60)
    if backups:
        # restore the first copy. A save that's already backed up isn't kept
        # again; one that isn't (no .backed-up mark, e.g. after a crash) is
        # kept as "before restore"
        mark = os.path.join(bdir, ".backed-up")
        if not os.path.exists(mark):
            fail("no .backed-up mark after leaving without a turn")
        os.unlink(mark)
        ws.send({"msg": "sdc_restore", "name": a.name, "file": point})
        done = sess.lobby(60)
        if "Restored" not in done.get("notice", ""):
            fail("restore failed: %s" % (done.get("error") or done))
        kept = glob.glob(os.path.join(bdir, "* before restore.cs"))
        if not kept:
            fail("restore did not keep the replaced save")
        if not save_files(a.work_dir, a.name):
            fail("no save after the restore")
        ok("restored: %r; replaced save kept as %s" % (done["notice"], os.path.basename(kept[0])))
        # restoring again before playing: the save is a backup's copy, so
        # nothing new is kept
        ws.send({"msg": "sdc_restore", "name": a.name, "file": point})
        again = sess.lobby(60)
        if "Restored" not in again.get("notice", ""):
            fail("second restore failed: %s" % (again.get("error") or again))
        kept2 = glob.glob(os.path.join(bdir, "* before restore.cs"))
        if len(kept2) != len(kept):
            fail("restoring an unplayed restore kept another copy: %s" % kept2)
        ok("restoring again before playing kept no extra copy")
        ws.send({"msg": "play", "game_id": "normal~" + a.name})
        sess.wait(lambda m: m.get("msg") == "game_client", 60, "game_client after restore")
        p = sess.wait(in_game, 60, "the restored character")
        ok("restored save plays: %s, HP %s" % (p.get("name"), p.get("hp")))
        ws.send({"msg": "go_lobby"})
        sess.wait(lambda m: m.get("msg") == "game_ended", 30, "game_ended")
        sess.lobby(60)
    ws.close()
    print("PASS", flush=True)


if __name__ == "__main__":
    main()
