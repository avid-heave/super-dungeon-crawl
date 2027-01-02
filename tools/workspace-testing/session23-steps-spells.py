i=0
for key in 'baecfebcaecb':
    f=foes()
    if f['hp']<f['max']*.75 or js("require.s.contexts._.defined['game-local/player'].mp")<9: wiz('H')
    if len([m for m in foes()['m'] if m['att']!=1])<2: mon('orc warrior'); mon('ogre'); mon('orc')
    k('Z'+key,250); k('.',450); w(300)
    if js("!!document.querySelector('#text_cursor')"): k('Y',300)
    for _ in range(3):
        if js("getComputedStyle(document.getElementById('more')).display!=='none'"): k('{Enter}',150)
    c=ok(True)
    if c: print('   RAW',raw(c['turn'])); logshot('d%d'%i); i+=1
