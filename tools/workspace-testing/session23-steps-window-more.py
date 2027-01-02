pg.mouse.move(700,300); k('{Escape}{Escape}'); wiz('G',''); wiz('H'); mon('ogre')
D="getComputedStyle(document.getElementById('more')).display"
for i in range(3):
    f=foes(); adj=[m for m in f['m'] if (m['dx'],m['dy']) in DIR]
    k(DIR[(adj[0]['dx'],adj[0]['dy'])] if adj else 's',500)
    if js(D)!='none':
        print('more shown', js("(()=>{const p=document.getElementById('message_pane').getBoundingClientRect(),m=document.getElementById('more').getBoundingClientRect();return [document.getElementById('more').innerText,m.height,m.bottom<=p.bottom+1,m.top>=p.top]})()")); shot('m%d'%i)
        for _ in range(9):
            if js(D)=='none': break
            k('{Enter}',150)
    ok()
