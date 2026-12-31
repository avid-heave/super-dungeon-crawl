# The timed portal card in the running game: every portal's card, from the
# game's exact log lines (session18-page.py <this file>; GAME=normal~Walliam).
exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
k('{Enter}{Escape}{Escape}',250); w(1500)
ALL=['sewer','ossuary','volcano','gulch','icecave','necropolis','bailey','gauntlet','bazaar','desolation','wizlab']
import time
def up(): return pg.evaluate("(()=>{const e=document.querySelector('.sdc-portalcard');if(!e)return null;const h=e.firstChild.getBoundingClientRect(),t=[...e.firstChild.querySelectorAll('div')].map(d=>{const r=document.createRange();r.selectNodeContents(d);return Math.round(h.right-r.getBoundingClientRect().right)});return {w:Math.round(h.width),x:Math.round(h.x),y:Math.round(h.y),h:Math.round(h.height),room:Math.min(...t),op:getComputedStyle(e).opacity}})()")
def clear(): pg.evaluate("document.querySelectorAll('.sdc-portalcard').forEach(e=>e.click())"); w(150)
for p_ in os.environ.get('PORTALS',','.join(ALL)).split(','):
    print(p_, pg.evaluate("p=>sdc_portal_test(p)",p_), end=' '); w(2700); print(up()); pg.screenshot(path='/home/claude/shots/pc_%s.png'%p_); clear()
