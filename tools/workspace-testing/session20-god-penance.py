# A real penance: join the Shining One and attack a friend (GAME=normal~NAME, wizard mode).
exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
pg.evaluate("window.__s=[];new MutationObserver(()=>{const e=document.querySelector('.sdc-godcard');if(e&&!e.__n){e.__n=1;__s.push(e.getAttribute('aria-label'))}}).observe(document.body,{childList:true,subtree:true})")
k('{Enter}{Escape}{Escape}',300); wiz('G',''); wiz('H'); w(500)
k('&_',500); t('shining'); k('{Enter}',600); k('{Enter}{Enter}{Escape}',500); msgs(2); w(2500)
D={(-1,-1):'y',(0,-1):'k',(1,-1):'u',(-1,0):'h',(1,0):'l',(-1,1):'b',(0,1):'j',(1,1):'n'}
for i in range(3): mon('quokka att:friendly')
for i in range(14):
    r=pg.evaluate("(()=>{const f=require.s.contexts._.defined['game-local/fxkit'],p=f.player_pos();return f.monsters().map(m=>[m.x-p.x,m.y-p.y])})()")
    a=[x for x in r if max(abs(x[0]),abs(x[1]))==1]
    if a:
        pg.keyboard.press('Control+Key'+D[tuple(a[0])].upper()); w(400); k('Y',100); w(1200); pg.screenshot(path='/home/claude/shots/gp_1.png'); w(1000); pg.screenshot(path='/home/claude/shots/gp_2.png')
        if pg.evaluate("__s.some(x=>/penance/.test(x))"): break
    k('s',200)
w(1500); print(pg.evaluate("__s")); msgs(6)
