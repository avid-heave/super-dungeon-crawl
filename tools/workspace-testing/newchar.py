import sys
sys.path.insert(0, '/home/claude/super-dungeon-crawl/macos')
import test_e2e as t, urllib.parse
url = open('/home/claude/server.log').readline().strip()
u = urllib.parse.urlparse(url)
ws = t.WS(u.port, urllib.parse.parse_qs(u.query)['k'][0])
s = t.Session(ws)
ws.send({"msg": "go_lobby"}); s.lobby()
t.start_new_character(s, sys.argv[1])
ws.send({"msg": "go_lobby"})
s.wait(lambda m: m.get("msg") == "game_ended", 30, "game_ended")
s.lobby(60)
print("done")
