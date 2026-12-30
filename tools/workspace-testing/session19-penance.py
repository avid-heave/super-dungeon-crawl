exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
k('{Enter}{Escape}{Escape}',300); wiz('G',''); wiz('H'); w(500)
k('&_',500); t('shining'); k('{Enter}',600); k('{Enter}{Enter}{Escape}',500); msgs(2); w(2500)
D={(-1,-1):'y',(0,-1):'k',(1,-1):'u',(-1,0):'h',(1,0):'l',(-1,1):'b',(0,1):'j',(1,1):'n'}
for i in range(3): mon('quokka att:friendly')
for i in range(8):
    r=pg.evaluate("(()=>{const f=require.s.contexts._.defined['game-local/fxkit'],p=f.player_pos();return f.monsters().map(m=>[m.x-p.x,m.y-p.y])})()")
    a=[x for x in r if max(abs(x[0]),abs(x[1]))==1]
    if a:
        pg.keyboard.press('Control+Key'+D[tuple(a[0])].upper()); w(400); msgs(1); k('Y',100)
        for j in range(4):
            w(300); p=popt()
            if any('PENANCE' in x for x in p['fb']): crop('e_pen',300,0,800,600); print(p['fb']); break
        else: continue
        break
    k('s',200)
msgs(5)
