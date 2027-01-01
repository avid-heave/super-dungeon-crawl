# Timed portal and dangerous enemy popups stay until a key is pressed or the mouse clicked,
# after their first five seconds (steps file for session18-page.py, GAME=normal~Walliam).
exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
def ok(n,c): print('ok  ' if c else 'FAIL',n)
FB="require.s.contexts._.defined['game-local/feedback']"
def up(): return pg.evaluate("[...document.querySelectorAll('#sdc_feedback > *')].map(e=>e.getAttribute('aria-label')||e.innerText.split('\\n')[0]).join(' + ')")
def turn(): return pg.evaluate("require.s.contexts._.defined['game-local/player'].turn")
def clean():
    for i in range(6): pg.evaluate("document.querySelectorAll('#sdc_feedback > *').forEach(e=>e.click())"); w(550)
SEWER="sdc_portal_test('sewer')"
k('{Enter}{Escape}{Escape}',250); wiz('G',''); wiz('H'); w(3000); clean()
pg.evaluate(SEWER); w(14000); ok('still there after 14 s without a key',bool(up()))
t0=turn(); k('s',0); w(1500); ok('a key puts it away',not up()); ok('and the key still does its work',turn()>t0)
pg.evaluate(SEWER); w(1500); k('s',300); k('s',300); k('{Shift}',200); ok('keys in the first seconds leave it up',bool(up())); w(4500); k('{Shift}',800); ok('Shift alone does not count',bool(up())); k('s',0); w(1500); ok('the next real key does',not up())
pg.evaluate(SEWER); w(1000); k('{Escape}',0); w(1200); ok('Escape puts it away at once',not up())
pg.evaluate(SEWER); w(1000); pg.mouse.click(700,120); w(900); ok('so does a click on it',not up())
pg.evaluate(SEWER); w(5600); pg.mouse.click(690,345); w(1500); ok('a click on the map after five seconds',not up())
pg.evaluate(SEWER); pg.evaluate("sdc_portal_test('ossuary')"); w(7000); a=up(); k("s",0); w(2500); nxt=up(); print([a,nxt]); ok('two: the second waits for the key',a.startswith('SEWER') and nxt and not nxt.startswith('SEWER')); clean()
for st in ('takeover','round','piece'):
    pg.evaluate("s=>require.s.contexts._.defined['game-local/sdc_api'].set('god_style',s)",st)
    for m in ('gift','wrath','penance'):
        pg.evaluate("m=>sdc_godcard_test('Okawaru',m)",m); w(1500); k('s',300); w(6200); a=bool(up()); pg.screenshot(path='/home/claude/shots/stay_%s_%s.png'%(st,m)); k('s',0); w(1200); ok('god popup, %s, %s: stays, then a key'%(st,m),a and not up())
    pg.evaluate("sdc_godcard_test('Okawaru','gift')"); w(1000); k('{Escape}',0); w(1000); ok('Escape at once, '+st,not up())
pg.evaluate("require.s.contexts._.defined['game-local/sdc_api'].set('god_style','takeover')")
pg.evaluate("sdc_feedback_test('xl')"); w(900); a=up(); w(5500); print('level-up:',a); ok('a level-up still goes by itself',bool(a) and not up())
wiz('m','ancient lich') if False else None
k('&m',500); t('ancient lich'); k('{Enter}',700); w(1200); a=up(); print('enemy:',a); ok('a dangerous enemy',bool(a)); w(11000); ok('stays after 12 s',bool(up())); pg.screenshot(path='/home/claude/shots/stay_enemy.png'); k('s',0); w(1600); print(up()); ok('a key puts it away',a not in (up() or '-'))
pg.set_viewport_size({'width':700,'height':480}); w(1000); clean(); pg.evaluate("sdc_events_line('There is an entrance to a sewer on this level. Hurry and find it before the portal rusts away!')"); w(7000); print(up()); ok('plain banner in a small window stays too',bool(up())); k('s',0); w(1500); ok('until a key',not up())

pg.evaluate("sdc_godcard_test('Trog','wrath')"); w(7000); print(up()); ok('the plain god banner too',bool(up())); k('s',0); w(1500); ok('until a key',not up())
