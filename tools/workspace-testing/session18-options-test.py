# Session 18: turns the five settings added in 1.1.1 off and on in the settings panel and
# checks each effect (wizard-mode Walliam, test server running); prints ok / FAIL.
import re, json
from playwright.sync_api import sync_playwright
u=open('/home/claude/server.log').readline().strip().replace('#lobby','#play-normal~Walliam')
OPTS=[("Effects","Headstone when you kill"),("Effects","Show what a scroll affected"),("Effects","Replay busy turns in order"),("Interface","Mark monsters that noticed you"),("Interface","Card when an item is identified")]
def chk(n,c,x=''): print('ok  ' if c else 'FAIL',n,'' if c else x)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server']); pg=br.new_page(viewport={'width':1400,'height':860}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    def load():
        pg.goto(u); pg.reload(); pg.wait_for_selector('#sdc_vitals .sdc-c.sdc-on',timeout=40000); pg.wait_for_timeout(3000)
    def k(s,w=250):
        for tok in re.findall(r'\{[^}]+\}|.',s): pg.keyboard.press(tok[1:-1] if tok[0]=='{' else tok); pg.wait_for_timeout(w)
    def t(s): pg.keyboard.type(s,delay=35); pg.wait_for_timeout(200)
    def panel():
        pg.keyboard.press('Alt+KeyO'); pg.wait_for_timeout(700)
    def rows(): return pg.evaluate("[...document.querySelectorAll('.sdc-tab-body')].map((b,i)=>[document.querySelectorAll('.sdc-tab')[i].textContent,[...b.querySelectorAll('.sdc-opt .sdc-k')].map(e=>e.textContent)])")
    def set_all(val):
        panel()
        for tab,lab in OPTS:
            pg.click('.sdc-tab:text-is("%s")'%tab); pg.wait_for_timeout(150)
            pg.locator('.sdc-opt',has=pg.locator('.sdc-k:text-is("%s")'%lab)).get_by_text(val,exact=True).click(); pg.wait_for_timeout(100)
        pg.wait_for_timeout(200)
    def get(): return pg.evaluate("['kill_marker','scroll_outline','turn_replay','notice_marker','ident_card'].map(k=>require.s.contexts._.defined['game-local/sdc_api'].get(k))")
    def potion(name):
        k('&%',400); t('potion of '+name); k('{Enter}',600); k('g',900); k('q',900)
        L=pg.evaluate("[...document.querySelectorAll('#ui-stack li')].map(e=>e.innerText.trim()).filter(t=>/^\\w - /.test(t)&&!/might/.test(t))"); k(L[-1][0],250)
        seen=False
        for i in range(12): seen=seen or pg.evaluate("!!document.querySelector('.sdc-ic')"); pg.wait_for_timeout(200)
        msg=pg.evaluate("[...document.querySelectorAll('#messages .game_message')].slice(-4).map(e=>e.innerText).join(' / ')"); k('{Escape}{Escape}',300); return seen,msg
    def effects():
        r={}
        r['headstone']=pg.evaluate("(()=>{sdc_combat_test('kill');return new Promise(r=>setTimeout(()=>r(document.querySelectorAll('.cb-rip').length>0),250))})()"); pg.wait_for_timeout(2500)
        r['scroll']=pg.evaluate("(()=>{const n=()=>document.querySelectorAll('svg').length;const a=n();sdc_scroll_test('fear');return n()>a})()"); pg.wait_for_timeout(3500)
        r['replay']=pg.evaluate("(()=>{let hit=false;require.s.contexts._.defined['game-local/sdc_api'].on('replay',()=>{hit=true});sdc_turnplay_test(5);return new Promise(r=>setTimeout(()=>r(hit),600))})()"); pg.wait_for_timeout(3500)
        r['noticed']=pg.evaluate("document.querySelectorAll('.sdc-notice').length>0")
        return r
    load(); k('{Escape}{Escape}{Escape}')
    panel(); R=rows(); allr=[x for _,b in R for x in b]
    for tab,lab in OPTS: chk('%s on %s tab'%(lab,tab),any(n==tab and lab in b for n,b in R),R)
    other=["Card","Pulse new status badges","Body view on the inventory's Worn page","Drop menu with pack and floor columns","Damage this turn on the HP bar","Monster hover card","Numbers on fights between monsters","Hover a log line to find its monster","Health words on hit","Combat log colours","Popup when you pick up gold","Stat sheet for weapons, armour, rings and talismans","Banner for level-ups and skill gains","Words when a monster's status changes","Warn when your buffs run out","Popup when you pick up an item","Banner for god powers and mutations"]
    chk('the other 16 stay out',not [o for o in other if o in allr],[o for o in other if o in allr])
    for tab in('Effects','Interface'):
        pg.click('.sdc-tab:text-is("%s")'%tab); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/shots/o_%s.png'%tab)
    k('{Escape}'); chk('all on to begin with',get()==[True]*5,get())
    k('&m',500); t('ogre'); k('{Enter}',900); 
    for i in range(3): k('s',500)
    e=effects(); print('on ',e); chk('all show',all(e.values()),e); s,m=potion('haste'); chk('identified card shows',s,m)
    set_all('Off'); k('{Escape}'); chk('off',get()==[False]*5,get()); e=effects(); print('off',e); chk('none show',not any(e.values()),e); k('&H',400)
    s,m=potion('brilliance'); chk('no identified card',not s,m); print(m)
    load(); chk('still off after reopening the page',get()==[False]*5,get()); set_all('On'); k('{Escape}'); chk('on again',get()==[True]*5,get())
    k('&G',400); k('{Enter}',400); k('{Control+s}',2000); print('errors',errs); br.close()
