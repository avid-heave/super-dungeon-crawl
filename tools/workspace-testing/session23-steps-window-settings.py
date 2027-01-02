G="(()=>{const r=document.getElementById('message_pane').getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round)})()"
D="document.getElementById('dungeon').getBoundingClientRect().height"
pg.mouse.move(700,300); k('{Escape}{Escape}'); k('[',500); shot('z0'); k('{Escape}',300); k(']',300); k('{Escape}',200); print('game keys',errs)
wiz('G',''); mon('gnoll'); mon('ogre'); n=0
for i in range(3):
    f=foes(); adj=[m for m in f['m'] if (m['dx'],m['dy']) in DIR]
    k(DIR[(adj[0]['dx'],adj[0]['dy'])] if adj else 's',400)
    for _ in range(20):
        if js("getComputedStyle(document.getElementById('more')).display==='none'"): break
        if n==0: shot('z1'); n=1
        k('{Enter}',150)
    ok()
def setting(n):
    k('{Alt+KeyO}',400); pg.locator('#sdc_panel button',has_text='Interface').click(); w(100)
    pg.locator('#sdc_panel .sdc-opt',has_text='Combat log').first.locator('button').nth(n).click(); w(400); k('{Escape}',200)
setting(1); print('area',js(G),js(D),js("document.querySelector('#sdc_clog').className")); fight(1); shot('z2')
setting(2); print('game',js(G),js(D),js("document.body.className.includes('sdc-clog')")); shot('z3')
setting(0); print('window',js(G),js(D)); fight(1); ok()
pg.set_viewport_size({'width':640,'height':800}); w(600); print('640 wide',js(G),js("document.body.className.includes('sdc-logwin')"))
pg.set_viewport_size({'width':1100,'height':620}); w(600); fight(1); print('1100',js(G)); shot('z4')
