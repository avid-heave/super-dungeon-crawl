import collections
MODE=os.environ.get('MODE','200')
js("m=>require.s.contexts._.defined['game-local/sdc_api'].set('fight_steps',m)",MODE)
js("()=>{window.FX=[];window.sdc_combat_trace=(ev)=>FX.push([ev.dir,ev.result,ev.damage]);window.AT=[];const c=require.s.contexts._.defined.comm;c.sdc_taps.push(m=>{if(m.msg==='sdc_atk')AT.push([m.af,m.df,m.r,m.n])})}")
def settle(n=150):
    w(350)
    for j in range(n):
        if not js("document.body.classList.contains('sdc-stepping')"): break
        w(60)
    w(150)
k('{Escape}{Escape}'); wiz('G',''); settle(); wiz('H')
for m in os.environ.get('MONS','deep elf archer;deep elf pyromancer;orc wizard;gnoll;two-headed ogre;deep troll att:friendly;orc priest').split(';'): mon(m)
settle(); js("FX.length=AT.length=0"); steps=0
import time; t1=time.time(); N=0
while time.time()-t1<float(os.environ.get('SECS','55')):
    f=foes(); adj=[m for m in f['m'] if (m['dx'],m['dy']) in DIR and 'troll' not in m['name']]
    if f['hp']<90: wiz('H')
    if not f['m']: break
    pg.keyboard.press(DIR[(adj[0]['dx'],adj[0]['dy'])] if adj else 's'); settle(); N+=1
    for _ in range(4):
        if js("getComputedStyle(document.getElementById('more')).display!=='none'"): k('{Enter}',150)
    ok(); w(300)
    steps+=js("sdc_steps_log.splice(0).filter(e=>e[1]=='step').length")
print('mode',MODE,'turns',N,'steps',steps,'hp',js("document.querySelector('.sdc-hp .sdc-cur').textContent"))

w(800)
fx=js("FX"); L=js("window.sdc_clog.lines().filter(l=>!l.before).map(l=>[l.turn,l.html.replace(/<[^>]*>/g,'')])")
t0=min([0]+[0]); exp_o=collections.Counter(); exp_i=collections.Counter(); ti=js("sdc_clog.turns().filter(b=>b.fight).map(b=>b.turn)")
for t_,x in L:
    for s_ in re.findall(r'[^.!]+[.!]+(?: x\d+)?',x):
        m=re.search(r' for (\d+)(?! gold)',s_)
        if not m: continue
        r=re.search(r' x(\d+)$',s_); c=int(r[1]) if r else 1
        if re.search(r'\byou\b',s_): exp_i[int(m[1])]+=c
        elif re.match(r'\W*You ',s_): exp_o[int(m[1])]+=c
go=collections.Counter(n for d,r,n in fx if d=='out' and n); gi=collections.Counter(n for d,r,n in fx if d=='in' and n)
print('yours: in the log',sum(exp_o.values()),'on the map',sum(go.values()),'only log',dict(exp_o-go),'only map',dict(go-exp_o))
print('on you: in the log',sum(exp_i.values()),'on the map',sum(gi.values()),'only log',dict(exp_i-gi),'only map',dict(gi-exp_i))
for n in (go-exp_o):
    print('EXTRA',n,[x for x in L if ' for %d'%n in x[1]],js("n=>AT.filter(x=>x[3]===n)",n),js("n=>{const l=sdc_combat_log;return l.map((e,i)=>[i,e]).filter(q=>(q[1].text||'').includes(' for '+n)||q[1].dmg===n||q[1].n===n).map(q=>JSON.stringify(q[1]))}",n),fx[-30:])
