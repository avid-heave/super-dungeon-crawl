k('{Escape}{Escape}'); wiz('G',''); wiz('H'); mon('orc warrior'); mon('ogre'); mon('orc wizard')
js("require.s.contexts._.defined['game-local/sdc_api'].set('fight_steps','600')")
for key in 'bace':
    wiz('H'); js("sdc_steps_log.length=0;window.MM=[]")
    if key=='b': js("()=>{const c=require.s.contexts._.defined.comm;c.sdc_taps.push(m=>{if(/dmg|cast_end|step|atk|hurt|delay/.test(m.msg))MM.push(Math.round(performance.now())+' '+m.msg+' '+(m.how||m.r||m.t||m.n||''))})}")
    k('Z'+key,350); k('.',300)
    for j in range(150):
        if not js("document.body.classList.contains('sdc-stepping')"): break
        w(60)
    w(600)
    if js("!!document.querySelector('#text_cursor')"): k('Y',600)
    print(key,js("MM.join(' | ')")); ok()
shot('q3')
