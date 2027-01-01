# How the timed portal card behaves (session18-page.py <this file>;
# GAME=normal~Walliam, a wizard-mode character): a real portal placed on the
# level, click, walking, queueing, the setting, small windows, reduced motion.
exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
k('{Enter}{Escape}{Escape}',250); w(1500)
def ok(n,c): print('ok  ' if c else 'FAIL',n,'' if c else pg.evaluate("[...document.querySelectorAll('#sdc_feedback > *')].map(e=>(e.getAttribute('aria-label')||e.innerText).slice(0,60))"))
def cards(): return pg.evaluate("document.querySelectorAll('.sdc-glyphcard').length")
def words(): return pg.evaluate("(document.querySelector('.sdc-glyphcard')||{}).innerText||''")
def test(p): return pg.evaluate("p=>sdc_portal_test(p)",p)
def put(n): pg.evaluate("document.querySelectorAll('.sdc-glyphcard').forEach(e=>e.click())"); w(200)
wiz('G',''); wiz('H')
pg.evaluate("(()=>{sdc_portal_test('sewer');return 1})()"); w(2600)
r=pg.evaluate("(()=>{const h=document.querySelector('.sdc-glyphcard').firstChild.getBoundingClientRect(),d=document.querySelector('#dungeon').getBoundingClientRect();return [h.bottom,d.top+d.height/2-16]})()"); print(r); ok('panel ends above your tile',r[0]<=r[1])
ok('all four texts written out',all(x in words() for x in ('SEWER','You hear the sound of rushing water.','There is an entrance to a sewer on this level.','Hurry and find it before the portal rusts away!')))
FPS=("new Promise(r=>{let n=0,t=performance.now();(function g(){n++;performance.now()-t<2000?requestAnimationFrame(g):r(n/2)})()})")
print('frames a second with the card',pg.evaluate(FPS))
h=pg.query_selector('.sdc-glyphcard').bounding_box(); pg.mouse.click(h['x']+200,h['y']+200); w(200); ok('a click closes it',cards()==0); w(300); print('without it',pg.evaluate(FPS))
test('bailey'); w(9900); ok('stays until a key (since 1.6.0)',cards()==1); k('s',100); w(1200); ok('a key closes it',cards()==0)
test('volcano'); w(1000); k('s'*4,120); w(500); ok('turns in the first 5 s leave it up',cards()==1)
w(6000); k('s',150); w(1200); ok('a turn after 5 s closes it',cards()==0)
test('sewer'); w(300); pg.evaluate("sdc_events_line('With a horrendous wail, an alarm goes off!')"); w(3000); ok('the next banner waits',cards()==1); w(3600); k('s',100); w(1500); ok('and then takes its place',cards()==0 and pg.evaluate("document.querySelector('#sdc_feedback').textContent.includes('Alarm')")); w(5000)
test('ossuary'); w(200); test('icecave'); w(2500); ok('two portals: the first one first','OSSUARY' in words()); w(4000); k('s',100); w(3500); ok('then the second, written out from the start','ICE CAVE' in words()); put(0)
# from the log, in the game's words
for n,l in (("WIZARD'S LAB","There is an entrance to a wizard's laboratory on this level! Hurry and find it before the portal closes forever!"),
  ('GAUNTLET','Hark! There is a gateway to a gauntlet on this level. Find the entrance quickly before the gate is sealed!'),
  ('BAZAAR','An interdimensional caravan has stopped on this level and set up a bazaar. Hurry and find its entrance before they move on!')):
    pg.evaluate("s=>sdc_events_line(s)",l); w(2600); said=words().replace('\n',' '); ok(n+' from its log line', n in said and l.split('. ')[-1].split('! ')[-1] in said); put(0)
pg.evaluate("sdc_events_line('There is an entrance to a moon base on this level. Hurry and find it!')"); w(500); ok('an unknown portal gets the plain banner',cards()==0 and 'moon base' in pg.evaluate("document.querySelector('#sdc_feedback').textContent")); w(5200); k('s',100); w(900)
for W_,H_,want in ((1728,1030,1),(1100,700,1),(800,600,0),(390,800,0)):
    pg.set_viewport_size({'width':W_,'height':H_}); w(900); g=test('necropolis'); w(2600)
    print(W_,H_,g,pg.evaluate("(()=>{const e=document.querySelector('.sdc-glyphcard');if(!e)return 0;const r=e.getBoundingClientRect(),h=e.firstChild.getBoundingClientRect();return [r.x|0,r.width|0,(r.width/7.42|0)/100,h.bottom|0]})()")); ok('%dx%d: %s'%(W_,H_,'card' if want else 'left to the plain banner'),bool(g)==bool(want)); pg.screenshot(path='/home/claude/shots/pw_%d.png'%W_); put(0)
pg.set_viewport_size({'width':1400,'height':860}); w(900)
pg.emulate_media(reduced_motion='reduce'); test('gauntlet'); w(1300); pic=lambda: pg.evaluate("[...document.querySelectorAll('.sdc-glyphcard canvas')].map(c=>c.toDataURL()).join()"); a=pic(); w(700); ok('reduced motion: complete and still',a==pic() and 'sealed!' in words()); pg.screenshot(path='/home/claude/shots/pw_still.png'); put(0); pg.emulate_media(reduced_motion='no-preference')
# a real one, placed on the level by the game itself
pg.keyboard.press('Shift+Digit7'); w(400); k('L',500); t(os.environ.get('VAULT','portal_sewer_entry_a')); k('{Enter}',900); msgs(5); w(2500); print('card:',words().replace('\n',' | ')); pg.screenshot(path='/home/claude/shots/pw_real.png')
