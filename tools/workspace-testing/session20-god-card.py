# The two-colour takeover in the running game with real god events (steps file for
# session18-page.py; GAME=normal~Walliam, a wizard-mode character without a god).
# Prints ok / FAIL and saves shots/gc_*.png. ONLY=real,looks,play,size,queue picks parts.
exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
PART=os.environ.get('ONLY','real,looks,play,size,queue').split(',')
def ok(n,c): print('ok  ' if c else 'FAIL',n)
# what was asked for, as the words can't be read back from the pictures
pg.evaluate("""(()=>{window.__g=[];const fb=require.s.contexts._.defined['game-local/feedback'],gc=require.s.contexts._.defined['game-local/godcard'];
 fb.god_card(d=>{const r=gc.show(d);__g.push([r,JSON.stringify(d)]);return r})})()""")
def seen(): r=pg.evaluate("__g.splice(0)"); return [(x[0],json.loads(x[1])) for x in r]
def card(): return pg.evaluate("""(()=>{const e=document.querySelector('.sdc-godcard');if(!e)return null;const v=document.querySelector('#dungeon').getBoundingClientRect(),b=e.lastElementChild.children[1]||e,R=[...e.querySelectorAll('div')].map(d=>d.getBoundingClientRect()).filter(r=>r.height>40&&r.height<140)[0];
 return {k:e.children[1].style.transform,bottom:Math.round(R.bottom),you:Math.round(v.top+v.height/2-16),words:[...e.querySelectorAll('canvas')].slice(2).map(c=>{const r=c.getBoundingClientRect();return [Math.round(r.left),Math.round(innerWidth-r.right)]})}})()""")
def duo(): return pg.evaluate("require.s.contexts._.defined['game-local/sdc_api'].get_grade().duo_a")
def clean():
    pg.evaluate("document.querySelectorAll('#sdc_feedback > *').forEach(e=>{e.click();e.remove()})"); w(700); pg.evaluate("document.querySelectorAll('#sdc_feedback > *').forEach(e=>{e.click();e.remove()})"); w(200); seen()
def full(n): pg.screenshot(path='/home/claude/shots/gc_%s.png'%n)
def join(g):
    k('&_',500); t(g); k('{Enter}',600)
    for i in range(4): k('{Enter}',250)
    k('{Escape}',300)
k('{Enter}{Escape}{Escape}',250); wiz('G',''); wiz('H'); w(3000); clean()
if 'real' in PART:
    wiz('W','trog'); w(900); s=seen(); print('wrath',s); full('wrath'); msgs(3); ok('wrath',any(r and d.get('mood')=='wrath' and d['powers'] for r,d in s)); wiz('G',''); wiz('H'); clean()
    join('trog'); w(1200); print('joined',seen()); msgs(2); clean()
    k('&^',500); t('10'); k('{Enter}',700); msgs(3); w(5200); clean(); k('&^',500); t('170'); k('{Enter}',700); w(900); s=seen(); print('piety',s); full('piety'); ok('piety rank',any(r and d.get('rank') is not None for r,d in s))
    w(6000); s+=seen(); print('gift',s); ok('gift',any(r and 'grants you' in ' '.join(d['powers']) for r,d in s)); w(4000); clean()
    for g in ('makhleb','okawaru','lugonu','jiyva','cheibriados','zin','kikubaaqudgha','shining','wu','qazlal','sif','fedhas','nemelex','ignis','uskayaw','vehumet','yred','dith','beogh','xom'):
        wiz('G',''); wiz('H'); wiz('W',g); w(700); s=seen(); print(g,[(r,d['god'],d['powers']) for r,d in s]); k('{Escape}',100); clean()
if 'looks' in PART:
    for g in pg.evaluate("sdc_godcard_gods"):
        pg.evaluate("g=>sdc_godcard_test(g,'rank')",g); w(1500); c=card(); full('god_'+g.split()[-1]); ok(g,c and all(l>=8 and r>=8 for l,r in c['words'])); clean()
if 'play' in PART:
    pg.evaluate("sdc_godcard_test('Okawaru','gift')"); w(500); d1=duo(); w(1100); k('s',600); w(1100); d2=duo(); ok('two colours at first, gone after a turn (%s, %s)'%(d1,d2),d1==1 and d2==0); ok('the banner is still up',card() is not None)
    w(4500); ok('stays until a key (since 1.6.1)',card() is not None); k('s',100); w(1000); ok('and then goes',card() is None)
    pg.evaluate("sdc_godcard_test('Okawaru','gift')"); w(1300); x=pg.evaluate("document.elementFromPoint(700,120).id"); ok('the map above the band still takes clicks (%s)'%x,x in('sdc_screen','dungeon')); pg.mouse.click(700,250); w(300); ok('a click on the band puts it away',card() is None and duo()==0)
if 'queue' in PART:
    pg.evaluate("sdc_godcard_test('Trog','wrath');sdc_godcard_test('Okawaru','gift');sdc_portal_test('sewer')"); w(5600); n=pg.evaluate("[...document.querySelectorAll('#sdc_feedback > *')].map(e=>e.className)"); k('s',100); w(5900); m=pg.evaluate("[...document.querySelectorAll('#sdc_feedback > *')].map(e=>e.className)"); k('s',100); w(1500); q=pg.evaluate("[...document.querySelectorAll('#sdc_feedback > *')].map(e=>e.className)"); print(n,m,q); ok('one after another',n==['sdc-godcard']==m and q==['sdc-glyphcard']); ok('colours back',duo()==0); clean(); w(9000)
if 'size' in PART:
    for W_,H_,want in ((1728,1030,1),(1100,620,1),(1000,700,1),(850,600,1),(700,480,0),(390,800,0)):
        pg.set_viewport_size({'width':W_,'height':H_}); w(1000)
        for m in ('penance','rank'):
            r=pg.evaluate("m=>sdc_godcard_test('The Shining One',m)",m); w(1700); c=card(); print(W_,H_,m,r,c); ok('takeover' if want else 'plain banner',bool(c)==bool(want))
            if c: ok('clear of you and inside',c['bottom']<=c['you'] and all(l>=4 and q>=4 for l,q in c['words']))
            full('s_%d_%s'%(W_,m)); clean()
        if not want: pg.evaluate("require.s.contexts._.defined['game-local/feedback'].god_banner({god:'Trog',kind:'Divine wrath',sour:true,mood:'wrath',powers:['Trog tears away your strength!']})"); w(900); print(popt()['fb']); full('p_%d'%W_); clean()
