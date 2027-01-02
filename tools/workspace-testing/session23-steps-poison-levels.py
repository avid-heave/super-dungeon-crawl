k('S',400); k('{Escape}'); 
mon('ogre hp:1'); fight(1); logshot('u0')
st="[window.sdc_clog.drawn(), document.body.className.includes('sdc-clog'), document.body.style.getPropertyValue('--sdc-qb-log-shift'), window.sdc_clog.lines().length]"
for i in range(7): k('q' if i<1 else '%',300); print(js(st))
k('{Escape}'); 
def ans():
    for _ in range(4):
        if any('ncrease (S)' in x for x in js("window.sdc_clog.lines().slice(-3).map(l=>l.html)")): k('S',500)
ans()
def go(n,a):
    for i in range(n):
        fight(1); ans(); ok(); logshot('%s%d'%(a,i))
mon('adder'); mon('two-headed ogre hp:1'); go(3,'u1')
mon('orc wizard hp:60 spells:slow.200.wizard'); go(5,'u2')
k('{Escape}'); r=js("(()=>{const e=document.querySelector('#sdc_clog .cl-row');if(!e)return null;const b=e.getBoundingClientRect();return [b.left+80,b.top+8]})()")
if r: pg.mouse.move(*r); w(300); shot('hover'); print('marks',js("document.querySelectorAll('.sdc-tp-mark').length"))
for c in turns.values(): print(c['text'].replace('\n',' | '))
