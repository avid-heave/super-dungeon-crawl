# The dangerous-enemy card in the running game, with real enemies made in
# wizard mode (session18-page.py <this file>; GAME=normal~Walliam; DPR=2 for a
# sharp screen). Prints the words on each card and saves shots/ec_*.png.
exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
def ok(n,c): print('ok  ' if c else 'FAIL',n)
def card(): return pg.evaluate("""(()=>{const e=document.querySelector('.sdc-glyphcard');if(!e)return null;const h=e.firstChild,R=h.getBoundingClientRect(),d=[...h.querySelectorAll('div')],v=document.querySelector('#dungeon').getBoundingClientRect();
 return {words:d.map(x=>x.textContent),right:Math.min(...d.map(x=>{const r=document.createRange();r.selectNodeContents(x);return Math.round(R.right-r.getBoundingClientRect().right)})),low:Math.round(R.bottom-d[d.length-1].getBoundingClientRect().bottom),above:Math.round(v.top+v.height/2-16-R.bottom),k:+(R.height/h.offsetHeight).toFixed(2),w:Math.round(R.width)}})()""")
def clean():
    pg.evaluate("document.querySelectorAll('#sdc_feedback > *').forEach(e=>e.click())"); w(150); wiz('G',''); w(200); wiz('G',''); wiz('H'); w(3300); pg.evaluate("document.querySelectorAll('#sdc_feedback > *').forEach(e=>e.click())"); w(300)
k('{Enter}{Escape}{Escape}',250); clean()
LIST=(('sigmund','Sigmund'),('hydra','five-headed hydra'),('ogre','two-headed ogre'),('dragon','fire dragon'),('wand','orc ; wand of digging'),
  ('archer','deep elf master archer'),('lernaean','Lernaean hydra'),('royal','Royal Jelly'),('tent','tentacled monstrosity'),('eye','great orb of eyes'),('lich','ancient lich'),('titan','titan'),('lorocyproca','lorocyproca'),('juggernaut','juggernaut'),('orb','orb of fire'),('fiend','brimstone fiend'))
for n,spec in [q for q in LIST if not os.environ.get('ONLY') or q[0] in os.environ['ONLY'].split(',')]:
    mon(spec); w(2300); c=card(); print(n,c); pg.screenshot(path='/home/claude/shots/ec_%s.png'%n)
    if c: ok('fits and stays above you',c['right']>=14 and c['low']>=8 and c['above']>=0)
    clean()
if 'more' in os.environ.get('ONLY','more'):
    # several at once: a band
    mon('deep troll earth mage band'); w(2300); print('band',card()); pg.screenshot(path='/home/claude/shots/ec_band.png'); clean()
    pg.evaluate("window.__l=[];new MutationObserver(m=>m.forEach(r=>{[...r.addedNodes].forEach(n=>__l.push(['in',performance.now()|0,n.innerText&&n.innerText.slice(0,40)]));[...r.removedNodes].forEach(n=>__l.push(['out',performance.now()|0]))})).observe(document.querySelector('#sdc_feedback'),{childList:true})")
    mon('fire dragon'); w(6500); print(pg.evaluate("__l")); ok('stays until a key (since 1.6.0)',card() is not None); k('s',100); w(1200); ok('and then goes',card() is None); clean()
    for W_,H_,want in ((1728,1030,1),(1000,700,1),(850,600,0),(390,800,0)):
        pg.set_viewport_size({'width':W_,'height':H_}); w(900); mon('ogre'); mon('titan'); w(1800); print(W_,H_,card(),popt()['fb']); ok('card' if want else 'plain banner',bool(card())==bool(want)); pg.screenshot(path='/home/claude/shots/ew_%d.png'%W_); clean()
