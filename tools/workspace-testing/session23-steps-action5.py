S="m=>require.s.contexts._.defined['game-local/sdc_api'].set('fight_steps',m)"
T="require.s.contexts._.defined['game-local/player'].turn"
def settle(n=150):
    w(350)
    for j in range(n):
        if not js("document.body.classList.contains('sdc-stepping')"): break
        w(60)
    w(250)
def foe(): 
    f=foes(); return [DIR[(m['dx'],m['dy'])] for m in f['m'] if (m['dx'],m['dy']) in DIR]
js(S,'instant'); k('{Escape}{Escape}'); wiz('G',''); wiz('H')
for m in ('ogre','gnoll','two-headed ogre'): mon(m)
fight(1); js(S,'800'); settle()
d=foe(); print('next to you',d)
pg.keyboard.press(d[0] if d else 's'); 
for j in range(40):
    w(50)
    if js("sdc_steps.held()"): break
h=js("sdc_steps.held()"); a=js(T); pg.keyboard.press('s'); w(700); b_=js(T); print('held',h,'after a key held',js("sdc_steps.held()"),'turns',a,b_,'stepping',js("document.body.className.includes('sdc-stepping')")); ok()
pg.keyboard.press('s'); settle(); print('next key acts: turn',js(T)); ok()
# walk away with them behind you
f=foes(); occ={(m['dx'],m['dy']) for m in f['m']}
p0=js("JSON.stringify(require.s.contexts._.defined['game-local/player'].pos)")
for dd,key in DIR.items():
    if dd not in occ and dd[0]>=0:
        js("sdc_steps_log.length=0"); pg.keyboard.press(key); settle()
        if js("JSON.stringify(require.s.contexts._.defined['game-local/player'].pos)")!=p0: break
print('walked',p0,js("JSON.stringify(require.s.contexts._.defined['game-local/player'].pos)"),js("sdc_steps_log.map(e=>e.slice(1).join(' ')).join(' | ')")); ok()
k('{Alt+KeyO}',400); pg.locator('#sdc_panel button',has_text='Effects').click(); w(150); pg.locator('#sdc_panel .sdc-opt',has_text='Each action in a fight').first.scroll_into_view_if_needed(); shot('q0')
pg.locator('#sdc_panel .sdc-opt',has_text='Who is acting').first.locator('button').nth(1).click(); k('{Escape}',200)
pg.keyboard.press((foe() or ['s'])[0]); w(250); print('pointers with nudge only',js("document.querySelectorAll('#sdc_steps svg').length")); settle()
js("require.s.contexts._.defined['game-local/sdc_api'].set('combat_log','game')"); w(300); js(S,'400'); pg.keyboard.press((foe() or ['s'])[0]); settle(); shot('q1')
js("require.s.contexts._.defined['game-local/sdc_api'].set('combat_log','area')"); pg.keyboard.press((foe() or ['s'])[0]); settle(); ok()
