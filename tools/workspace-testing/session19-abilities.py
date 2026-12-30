exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
def step(n,ms=350,c=None):
    w(ms); p=popt(); print(n,'->',{a:b for a,b in p.items() if b and a!='last'}); 
    if c: crop(c,300,0,800,600)
    return p
k('{Enter}{Escape}',300); wiz('G',''); wiz('H')
k('&s',400); t('invocations'); k('{Enter}',400); t('0'); k('{Enter}',500)
mon('orc warrior'); w(300)
k('a',400); k('a',300); k('.',50); step('destruction',300,'e_abD')
for i in range(12):
    wiz('H'); k('a',400); k('b',350); p=step('servant%d'%i,250,'e_ab'); w(500); 
    if p['pop'] and 'FAILED' in p['pop'][0]: break
wiz('G',''); wiz('H'); w(2000)
for i in range(4): mon('friendly rat')
mon('stone giant'); mon('stone giant')
for i in range(25):
    k('s',220); p=popt()
    if any('died' in x for x in p['words']): crop('e_ally',300,0,800,600); print('ally',p['words']); break
    if i%5==0: wiz('H')
msgs(6)
