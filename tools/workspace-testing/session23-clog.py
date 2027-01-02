"""session23-clog.py STEPS.py: play a wizard-mode character and check the grouped
combat log (combatlog.js) after every key. Gives the steps file: k(keys), t(text),
w(ms), shot(name), wiz(cmd, text), mon(name), foes(), fight(n), ok(), js(expr).
After every key of fight() the log on screen must stand for every sentence the
game printed, and its numbers must add up; what doesn't is printed.
Env: GAME, VIEW_W, VIEW_H, DPR, SDC_SET (settings JSON), OUT (all turns, JSON)."""
import os, sys, json, re
from playwright.sync_api import sync_playwright
W=int(os.environ.get('VIEW_W',1400)); H=int(os.environ.get('VIEW_H',860))
url=open('/home/claude/server.log').readline().strip().replace('#lobby','#play-'+os.environ.get('GAME','normal~Walliam'))
SET={'depth':False,'alive':False,'crt':False,'danger_banner':False,'fight_steps':'instant'}
SET.update(json.loads(os.environ.get('SDC_SET') or '{}'))
MONS="""() => { const d=require.s.contexts._.defined, mk=d["game-local/map_knowledge"], pl=d["game-local/player"],
 dr=d["game-local/dungeon_renderer"], out=[];
 for (let y=dr.view.y;y<dr.view.y+dr.rows;y++) for (let x=dr.view.x;x<dr.view.x+dr.cols;x++) {
  const c=mk.get(x,y); if (c&&c.mon&&c.mon.name&&!(x===pl.pos.x&&y===pl.pos.y)) out.push({dx:x-pl.pos.x,dy:y-pl.pos.y,name:c.mon.name,att:c.mon.att}); }
 return {m:out,hp:pl.hp,max:pl.hp_max,turn:pl.turn}; }"""
DIR={(-1,-1):'y',(0,-1):'k',(1,-1):'u',(-1,0):'h',(1,0):'l',(-1,1):'b',(0,1):'j',(1,1):'n'}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server'])
    pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=float(os.environ.get('DPR','1')))
    errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)+' '+str(getattr(e,'stack',''))[:400]))
    pg.on('console',lambda m:errs.append(m.text[:300]) if 'sdc' in m.text or 'Unknown message' in m.text else None)
    pg.add_init_script("localStorage.setItem('sdc-settings', "+json.dumps(json.dumps(SET))+")")
    pg.goto(url)
    pg.wait_for_selector('#sdc_vitals .sdc-c.sdc-on',timeout=40000)
    pg.wait_for_timeout(2500)
    n_ok=0; bad=[]; turns={}
    def js(e,*a): return pg.evaluate(e,*a)
    def k(s,w=200):
        for tok in re.findall(r'\{[^}]+\}|.',s):
            pg.keyboard.press(tok[1:-1] if tok.startswith('{') else tok); pg.wait_for_timeout(w)
    def t(s): pg.keyboard.type(s,delay=35); pg.wait_for_timeout(200)
    def w(ms): pg.wait_for_timeout(ms)
    def shot(n,**kw): pg.wait_for_timeout(250); pg.screenshot(path='/home/claude/shots/%s.png'%n,**kw)
    def logshot(n):
        pg.wait_for_timeout(250); r=js("(()=>{const r=document.getElementById('message_pane').getBoundingClientRect();return r.bottom})()")
        pg.screenshot(path='/home/claude/shots/%s.png'%n,clip={'x':0,'y':max(0,r-330),'width':min(W,800),'height':330})
    def wiz(c,txt=None):
        k('&'+c,300)
        if txt is not None:      # (a slow moment here would lose the first letters)
            try: pg.wait_for_selector('#messages .game_message input',state='attached',timeout=4000)
            except Exception: print('no typing box for',c,txt)
            t(txt); k('{Enter}',400)
    def mon(n): wiz('m',n)
    def foes(): return js(MONS)
    def ok(show=False):
        global n_ok
        c=js("window.sdc_clog.check()")
        if js("window.sdc_clog.error||''"): print('ERROR',js("window.sdc_clog.error")); js("window.sdc_clog.error=''")
        if not c: return None
        turns[c['turn']]=c
        why=[]
        if c['missing']: why.append('missing '+repr(c['missing']))
        if c['orange']!=c['taken']: why.append('orange %s taken %s'%(c['orange'],c['taken']))
        if c['hurt']!=c['taken']: why.append('lost %s taken %s'%(c['hurt'],c['taken']))
        if c['green']!=c['dealt']: why.append('green %s dealt %s'%(c['green'],c['dealt']))
        if not c['fits']: why.append('too tall: %.1f lines'%c['lines'])
        if why: bad.append((c['turn'],why)); print('BAD',c['turn'],why); print(c['text'])
        else: n_ok+=1
        if show: print(c['text']); print('--')
        return c
    def raw(turn): return js("t=>window.sdc_clog.lines().filter(l=>l.turn===t).map(l=>l.ch+' '+l.html.replace(/<[^>]*>/g,''))",turn)
    def fight(n,show=False,heal=True,name=None):
        for i in range(n):
            f=foes(); adj=[m for m in f['m'] if (m['dx'],m['dy']) in DIR and (not name or name in m['name'])]
            if f['hp']<f['max']*.45 and heal: wiz('H')
            k(DIR[(adj[0]['dx'],adj[0]['dy'])] if adj else 's',350)
            for _ in range(4):
                if js("getComputedStyle(document.getElementById('more')).display!=='none'"): k('{Enter}',150)
            ok(show)
    k('{Escape}{Escape}',200)
    exec(open(sys.argv[1]).read())
    if os.environ.get('OUT'): json.dump(turns,open(os.environ['OUT'],'w'),indent=1)
    print('turns fine:',n_ok,'| bad:',len(bad),'| page errors:',errs[:6]); b.close()
