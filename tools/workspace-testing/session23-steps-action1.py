k('{Escape}{Escape}'); wiz('G',''); wiz('H')
for m in ('two-headed ogre','gnoll','deep elf archer','deep elf pyromancer','orc wizard','deep troll att:friendly','ogre'): mon(m)
SH=int(os.environ.get("SH","2")); js("sdc_steps_log.length=0")
for i in range(4):
    f=foes(); adj=[m for m in f['m'] if (m['dx'],m['dy']) in DIR and m['att']!=4 and 'troll' not in m['name']]
    if f['hp']<100: wiz('H')
    t0=js("performance.now()"); pg.keyboard.press(DIR[(adj[0]['dx'],adj[0]['dy'])] if adj else 's')
    hp=[]
    for j in range(60):
        w(100); hp.append(js("[+document.querySelector('.sdc-hp .sdc-cur').textContent, sdc_steps.held(), document.querySelectorAll('#sdc_steps svg').length, document.querySelectorAll('.cl-now').length]"))
        if i==SH and j in (1,7,13,19,25,31): pg.screenshot(path='/home/claude/shots/st%d-%d.png'%(i,j))
        if j>6 and not hp[-1][1]: break
    L=js("sdc_steps_log.splice(0)"); print('turn',i,[(round(e[0]-t0),*e[1:]) for e in L]); print([h[0] for h in hp],'held',sum(h[1] for h in hp))
    w(400); ok()
