exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
k('{Enter}{Escape}',300); wiz('H'); wiz('G',''); wiz('H'); w(1000)
for i in range(7): mon('quokka att:friendly')
mon('two-headed ogre'); mon('two-headed ogre'); wiz('H')
hit=False
for i in range(30):
    k('s',150); w(150); p=popt()
    if any('died' in x for x in p['words']): crop('e_ally',300,0,800,600); print('ally',p['words']); hit=True; break
    if i%3==0: wiz('H')
shot('e_x4'); msgs(12)
