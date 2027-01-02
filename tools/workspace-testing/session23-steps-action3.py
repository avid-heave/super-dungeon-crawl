k('{Escape}{Escape}'); wiz('G',''); wiz('H')
for m in ('two-headed ogre','gnoll','deep elf archer','deep elf pyromancer','orc wizard','deep troll att:friendly'): mon(m)
js("sdc_steps_log.length=0")
js("require.s.contexts._.defined['game-local/sdc_api'].set('fight_steps','600')")
def settle(n=300):
    for j in range(n):
        if not js("document.body.classList.contains('sdc-stepping')"): w(300); return
        w(100)
js("window.__slow=1"); fight(1); settle(); wiz('H')
n=0
import time
t1=time.time()
for turn in range(9):
    settle(); js('sdc_steps_log.length=0'); f=foes(); adj=[m for m in f['m'] if (m['dx'],m['dy']) in DIR and 'troll' not in m['name']]
    js("window.__slow=3.2")
    pg.keyboard.press(DIR[(adj[0]['dx'],adj[0]['dy'])] if adj else 's'); last=0
    for j in range(80):
        w(60); c=js("sdc_steps_log.filter(e=>e[1]=='step').length")
        if c!=last:
            last=c; w(120)
            if n<20: pg.screenshot(path='/home/claude/shots/w%02d.png'%n,clip={'x':530,'y':280,'width':320,'height':260}); n+=1
        elif j>14 and not js("sdc_steps.held()"): break
    js("window.__slow=1"); w(200)
    print(js("player_hp=1,sdc_steps_log.map(e=>e.slice(1).join(' ')).join(' | ')")); ok()
    if n>=20 or time.time()-t1>60: break
