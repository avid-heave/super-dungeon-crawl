import random; random.seed(3)
k('{Escape}'); wiz('G',''); wiz('H')
for m in ('gnoll','deep elf archer','orc priest','ogre','deep troll att:friendly','two-headed ogre'): mon(m)
n=0
for i in range(5):
    f=foes(); adj=[m for m in f['m'] if (m['dx'],m['dy']) in DIR and m['att']!=1]
    k(DIR[(adj[0]['dx'],adj[0]['dy'])] if adj else 's',400)
    if n==0 and js("getComputedStyle(document.getElementById('more')).display!=='none'"): logshot('more%d'%W); n=1
    for _ in range(25):
        if js("getComputedStyle(document.getElementById('more')).display==='none'"): break
        k('{Enter}',150)
    ok()
    if i==3: shot('full%d'%W)
    if foes()['hp']<f['max']*.5: wiz('H')
over=js("(()=>{const r=document.getElementById('sdc_clog'),o=[];const R=r.getBoundingClientRect();r.querySelectorAll('*').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&(b.right>R.right+1||b.top<R.top-1||b.bottom>R.bottom+2||e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow==='hidden'))o.push(e.className+' '+e.textContent.slice(0,40))});return o})()")
print('cut off:',over, 'more shown:',n)
