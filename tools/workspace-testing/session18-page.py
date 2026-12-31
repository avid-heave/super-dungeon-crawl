"""sk.py STEPS.py: open the game page and run a steps file with helpers (session 18)."""
import os, sys, json, re
from playwright.sync_api import sync_playwright
W=int(os.environ.get('VIEW_W',1400)); H=int(os.environ.get('VIEW_H',860))
GAME=os.environ.get('GAME','normal~Walliam')
url=open('/home/claude/server.log').readline().strip().replace('#lobby','#play-'+GAME)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server'],ignore_default_args=['--hide-scrollbars'])
    pg=b.new_page(viewport={'width':W,'height':H},reduced_motion=os.environ.get("MOTION","no-preference"),device_scale_factor=float(os.environ.get('DPR','1')))
    errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("localStorage.setItem('sdc-settings', "+json.dumps(json.dumps({'depth':False,'alive':False,'crt':False}))+")")
    pg.goto(url)
    pg.wait_for_selector('#sdc_vitals .sdc-c.sdc-on',timeout=40000)
    pg.wait_for_timeout(2500)
    def k(s,w=200):
        for tok in re.findall(r'\{[^}]+\}|.',s):
            pg.keyboard.press(tok[1:-1] if tok.startswith('{') else tok); pg.wait_for_timeout(w)
    def t(s): pg.keyboard.type(s,delay=35); pg.wait_for_timeout(200)
    def w(ms): pg.wait_for_timeout(ms)
    def shot(n,**kw): pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/shots/%s.png'%n,**kw)
    def msgs(n=6): print(pg.evaluate("n=>Array.from(document.querySelectorAll('#messages .game_message')).slice(-n).map(e=>e.innerText).join('\\n')",n))
    def crt(): return pg.evaluate("document.querySelector('#crt').innerText")
    exec(open(sys.argv[1]).read())
    print('errors:',errs[:5]); b.close()
