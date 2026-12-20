#!/usr/bin/env python3
"""Fight test (session 14): session14-fight.py OUT.json [rounds] [monster]
Wizard mode: raises the character's level and unarmed skill, summons
monsters next to it and attacks them, recording every sdc_atk record and
every combat number drawn (.cb-word text). Env SDC_SET as drive.py."""
import sys, re, os, json, time
from playwright.sync_api import sync_playwright

out = sys.argv[1]
rounds = int(sys.argv[2]) if len(sys.argv) > 2 else 12
mon = sys.argv[3] if len(sys.argv) > 3 else "orc warrior"
url = open('/home/claude/server.log').readline().strip().replace(
    '#lobby', '#play-' + os.environ.get('GAME', 'normal~Tibbles'))

HOOK = r"""
(function(){
  window.__rec = {nums: [], atks: []};
  var seen = new WeakSet();
  new MutationObserver(function(ms){
    ms.forEach(function(m){ m.addedNodes.forEach(function(n){
      if (!n.querySelectorAll) return;
      if (n.classList && n.classList.contains('cb-rip')) {
        var iv2 = setInterval(function(){ if (n.style.visibility !== 'hidden') { clearInterval(iv2);
          window.__rec.nums.push({t: Math.round(performance.now()), text: 'RIP', cls: 'rip'}); } }, 20);
      }
      var els = [n].concat(Array.from(n.querySelectorAll('.cb-word')));
      els.forEach(function(e){
        if (!e.classList || !e.classList.contains('cb-word') || seen.has(e)) return;
        seen.add(e);
        var t0 = performance.now();
        // record when it becomes visible (delayed numbers wait hidden)
        var iv = setInterval(function(){
          if (e.style.visibility !== 'hidden' && e.isConnected) {
            clearInterval(iv);
            window.__rec.nums.push({t: Math.round(performance.now()), text: e.textContent,
                                    cls: e.className});
          } else if (performance.now() - t0 > 6000) clearInterval(iv);
        }, 20);
      });
    });});
  }).observe(document.body, {childList: true, subtree: true});
  var api = require.s.contexts._.defined["game-local/sdc_api"] ||
            require.s.contexts._.defined["./sdc_api"];
})();
"""

def mons(pg):
    return pg.evaluate("""() => {
      var mk = require.s.contexts._.defined["game-local/map_knowledge"];
      var pl = require.s.contexts._.defined["game-local/player"];
      var dr = require.s.contexts._.defined["game-local/dungeon_renderer"];
      var out = [];
      for (var y = dr.view.y; y < dr.view.y + dr.rows; y++)
        for (var x = dr.view.x; x < dr.view.x + dr.cols; x++) {
          var c = mk.get(x, y);
          if (c && c.mon && c.mon.name && !(x === pl.pos.x && y === pl.pos.y))
            out.push({x: x, y: y, name: c.mon.name, att: c.mon.att});
        }
      return {p: {x: pl.pos.x, y: pl.pos.y}, m: out, hp: pl.hp};
    }""")

KEYS = {(-1,0):'h',(1,0):'l',(0,-1):'k',(0,1):'j',(-1,-1):'y',(1,-1):'u',(-1,1):'b',(1,1):'n'}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-proxy-server'])
    pg = b.new_page(viewport={'width': 1400, 'height': 860})
    base = {'depth': False, 'alive': False, 'crt': False}
    base.update(json.loads(os.environ.get('SDC_SET') or '{}'))
    pg.add_init_script("localStorage.setItem('sdc-settings', " + json.dumps(json.dumps(base)) + ")")
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(url)
    pg.wait_for_selector('#sdc_vitals .sdc-c.sdc-on', timeout=30000)
    pg.wait_for_timeout(2500)
    pg.evaluate(HOOK)
    def key(k, w=250):
        pg.keyboard.press(k); pg.wait_for_timeout(w)
    def line(cmd, text):
        for c in cmd: key(c, 300)
        pg.wait_for_timeout(300)
        pg.keyboard.type(text, delay=30); key('Enter', 400)
    setup = os.environ.get('SETUP', '1') == '1'
    if setup:
        line('&l', '20')                    # XL 20
        key('Escape'); key('Escape')
        for sk in ['Unarmed Combat', 'Fighting']:
            line('&s', sk); pg.keyboard.type('27', delay=30); key('Enter', 400)
            key('Escape')
    key('Escape')
    for r in range(rounds):
        st = mons(pg)
        hostile = [m for m in st['m'] if max(abs(m['x']-st['p']['x']), abs(m['y']-st['p']['y'])) == 1]
        if not hostile and os.environ.get('CROWD'):
            for i in range(int(os.environ['CROWD'])):
                line('&m', mon); key('Escape'); pg.wait_for_timeout(300)
            for i in range(3): key('s', 500)
            st = mons(pg)
            hostile = [m for m in st['m'] if max(abs(m['x']-st['p']['x']), abs(m['y']-st['p']['y'])) == 1]
        if not hostile:
            line('&m', mon); key('Escape'); pg.wait_for_timeout(500)
            st = mons(pg)
            hostile = [m for m in st['m'] if max(abs(m['x']-st['p']['x']), abs(m['y']-st['p']['y'])) == 1]
            if not hostile:
                print('no monster next to you:', st); key('Escape'); continue
        m = hostile[0]
        d = (m['x']-st['p']['x'], m['y']-st['p']['y'])
        key('Control+' + KEYS[d].upper() if False else KEYS[d], 50)
        if os.environ.get('SHOT') and r == int(os.environ['SHOT']):
            pg.wait_for_timeout(int(os.environ.get('SHOT_MS', '700')))
            pg.screenshot(path='/home/claude/shots/rip_real.png')
            print('shot', mons(pg)['p'], d)
        pg.wait_for_timeout(int(os.environ.get('GAP', '1800')))
        key('&'); key('H')                  # full heal (wizard)
        key('Escape')
    pg.wait_for_timeout(3000)
    rec = pg.evaluate("""() => ({nums: window.__rec.nums,
        atks: (window.sdc_turnplay_recent ? window.sdc_turnplay_recent() : []).map(function(e){
          return {an: e.an, dn: e.dn, r: e.r, n: e.n, k: !!e.k, af: e.af, df: e.df, t: Math.round(e.t_arr)};}),
        log: window.sdc_combat_log.slice(),
        msgs: Array.from(document.querySelectorAll('#messages .game_message')).slice(-60).map(e=>e.innerText)})""")
    rec['errs'] = errs
    json.dump(rec, open(out, 'w'), indent=1)
    pg.keyboard.press('Control+s'); pg.wait_for_timeout(2000)
    b.close()
