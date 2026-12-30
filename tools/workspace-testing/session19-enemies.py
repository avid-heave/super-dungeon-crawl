exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
wiz('G',''); wiz('H'); w(600)
got=0
for i in range(14):
    k('Zb',250); w(100); k('Y',250); k('.',30); w(420)
    p=popt()
    if p['last'] and p['last'][0]=='fail' and p['last'][3]>9:
        crop('e_split'); print(p); break
    w(200)
wiz('H'); w(3500)
# dangerous enemies
mon('Sigmund'); w(250); print('sigmund',popt()); shot('e_sigmund'); w(3000)
for i in range(6):
    k('s',200); w(250); p=popt()
    if p['words']: print('casts',p['words']); crop('e_mcast%d'%i)
msgs(12)
wiz('G',''); w(4000); wiz('H')
mon('orc wizard'); mon('orc priest'); mon('ogre mage'); w(200); crop('e_om',300,0,800,600); print(popt())
for i in range(12):
    k('s',150); w(250); p=popt()
    if p['words']: print('casts',p['words']); crop('e_mcast%d'%i)
    if i%3==2: wiz('H')
msgs(14)
