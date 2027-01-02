S="m=>require.s.contexts._.defined['game-local/sdc_api'].set('fight_steps',m)"
js(S,'instant'); k('{Escape}{Escape}'); wiz('G',''); 
if os.environ.get('GAME'): wiz('H')
for m in os.environ['MONS'].split(';'): mon(m)
k('s',500); k('s',500); js(S,'600')
for i in range(int(os.environ.get('N','7'))):
    js("sdc_steps_log.length=0"); t0=js("performance.now()")
    key=os.environ.get('KEYS','s')
    for c in re.findall(r'\{[^}]+\}|.',key): pg.keyboard.press(c[1:-1] if c[0]=='{' else c); w(60)
    w(300)
    for j in range(150):
        if not js("document.body.classList.contains('sdc-stepping')"): break
        w(60)
    w(500); print(js("t0=>sdc_steps_log.map(e=>Math.round(e[0]-t0)+' '+e.slice(1).join(' ')).join(' | ')",t0)); ok()
    if foes()['hp']<foes()['max']*.5: wiz('H')
