# The two mosaic looks of the god popups (steps file for session18-page.py, GAME=normal~Walliam).
# Prints ok / FAIL, saves shots/gs_*.png. ONLY=looks,size,panel,real picks parts.
exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
PART=os.environ.get('ONLY','looks,size,panel,real').split(',')
def ok(n,c): print('ok  ' if c else 'FAIL',n)
API="require.s.contexts._.defined['game-local/sdc_api']"; FB="require.s.contexts._.defined['game-local/feedback']"
def setv(key,v): pg.evaluate("([k,v])=>%s.set(k,v)"%API,[key,v])
def clean(): pg.evaluate("document.querySelectorAll('#sdc_feedback > *').forEach(e=>{e.click();e.remove()})"); w(300); pg.evaluate("document.querySelectorAll('#sdc_feedback > *').forEach(e=>e.remove())"); w(150)
def full(n): pg.screenshot(path='/home/claude/shots/gs_%s.png'%n)
def card(): return pg.evaluate("""(()=>{const e=document.querySelector('.sdc-godmosaic');if(!e)return null;const v=document.querySelector('#dungeon').getBoundingClientRect(),r=e.getBoundingClientRect(),host=e.firstElementChild;
 const t=[...e.querySelectorAll('div')].filter(d=>d.textContent&&!d.children.length).map(d=>{const g=document.createRange();g.selectNodeContents(d);const q=g.getBoundingClientRect();return [Math.round(q.left-r.left),Math.round(r.right-q.right),Math.round(r.bottom-q.bottom)]});
 return {left:Math.round(r.left),right:Math.round(innerWidth-r.right),bottom:Math.round(r.bottom),you:Math.round(v.top+v.height/2-16),text:t}})()""")
LONG=["You can now request that Makhleb unleash a storm of destruction upon your many foes.","You will now gain health from killing.","You can now call a greater servant to your side."]
TEST={'wrath':"sdc_godcard_test('Trog','wrath')",'penance':"sdc_godcard_test('The Shining One','penance')",'rank':"sdc_godcard_test('Kikubaaqudgha','rank')",'long':FB+".god_banner({god:'Makhleb',rank:4,powers:%s})"%json.dumps(LONG)}
k('{Enter}{Escape}{Escape}',250); w(3000); clean()
if 'looks' in PART:
    for st in ('round','piece'):
        setv('god_style',st)
        for m in TEST:
            pg.evaluate(TEST[m]); w(3300); c=card(); full(st+'_'+m); print(st,m,c)
            ok('inside, clear of you',bool(c) and c['bottom']<=c['you'] and min(c['left'],c['right'])>=8 and all(min(t)>=6 for t in c['text'])); clean()
if 'size' in PART:
    for W_,H_,want in ((1728,1030,1),(1100,620,1),(1000,700,1),(850,600,0),(390,800,0)):
        pg.set_viewport_size({'width':W_,'height':H_}); w(1000)
        for st in ('round','piece'):
            setv('god_style',st); pg.evaluate(FB+".god_banner({god:'Trog',kind:'Divine wrath',sour:true,mood:'wrath',powers:['Trog tears away your strength!']})"); w(2500); c=card(); print(W_,H_,st,c); full('s_%d_%s'%(W_,st))
            if c: ok('clear of you',c['bottom']<=c['you'])
            ok('something shows',pg.evaluate("document.querySelectorAll('#sdc_feedback > *').length")==1); clean()
    pg.set_viewport_size({'width':1400,'height':860}); w(800)
if 'panel' in PART:
    pg.evaluate("s=>%s.set('god_style',s)"%API,'takeover'); k('{Alt+KeyO}',700); pg.click('.sdc-tab:text-is("Interface")'); w(300)
    row=pg.locator('.sdc-opt',has=pg.locator('.sdc-k:text-is("Look of god popups")')); ok('in the menu',row.count()==1); row.scroll_into_view_if_needed(); w(200); full('panel')
    for st,name in (('round','Round picture'),('piece','Broken piece'),('takeover','Fullscreen'),('round','Round picture')):
        row.get_by_text(name,exact=True).click(); w(200); ok('choosing '+name,pg.evaluate("%s.get('god_style')"%API)==st)
    k('{Escape}',400); pg.evaluate("sdc_godcard_test('Okawaru','gift')"); w(900); ok('the next god popup uses it',card() is not None); clean()
    print('kept:',pg.evaluate("JSON.parse(localStorage['sdc-settings']).god_style"))
if 'real' in PART:
    setv('god_style','piece'); wiz('G',''); wiz('H'); wiz('W','okawaru'); w(2000); c=card(); msgs(2); full('real'); print(pg.evaluate("(document.querySelector('.sdc-godmosaic')||{getAttribute(){}}).getAttribute('aria-label')")); ok('real wrath',c is not None); clean()
