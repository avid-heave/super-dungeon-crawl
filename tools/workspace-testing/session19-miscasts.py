# needs plate armour worn and Fulminant Prism / Mystic Blast memorised (b, c); skill 16 gives ~70% failure
exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
wiz('G','')

for sk,l in (('armour','16'),('conjurations','16'),('translocations','16'),('spellcasting','16'),('alchemy','16')):
    k('&s',400); t(sk); k('{Enter}',400); t(l); k('{Enter}',500)
wiz('l','16'); k('{Enter}{Enter}{Escape}',400); wiz('H'); 
n=0; seen=set()
for i in range(60):
    if i%3==0: wiz('H'); 
    k('Z'+'bc'[i%2],250); w(100)
    m=pg.evaluate("Array.from(document.querySelectorAll('#messages .game_message')).slice(-2).map(e=>e.innerText).join(' ')")
    if i<2: print(m)
    k('Y',250)
    k('.',30); w(260)
    p=popt()
    if p['last'] and p['last'][0]=='fail' and p['pop']:
        n+=1; print(p); 
        key=str(p['last'][4]); 
        if key not in seen: seen.add(key); crop('e_harm%d'%len(seen))
        if n>=14: break
    elif i<3: print(p)
    w(120)
msgs(8)
