# Draws the second round of living glyphs in the running game: session18-page.py <this file>.
HERE='/home/claude/super-dungeon-crawl/tools/workspace-testing/'
import os
os.makedirs('/home/claude/shots',exist_ok=True)
exec(open(HERE+'session19-lib.py').read())
k('{Enter}{Escape}{Escape}',250); wiz('G',''); wiz('H')
for m in ('orc','orc wizard','hobgoblin'): mon(m)
pg.keyboard.press('Shift+Digit7'); w(400); pg.keyboard.press('Shift+BracketLeft'); w(1200); w(6000)
css=open(HERE+'session19-portal-mockups/fonts.css').read(); pg.add_style_tag(content=css)
pg.evaluate("Promise.all(['16px PMCardo','italic 16px PMCardo','bold 16px PMCardo','16px PMAnton','16px PMAnon','16px PMMono','bold 16px PMMono','italic 16px PMMono'].map(f=>document.fonts.load(f)))")
pg.evaluate("s=>{(0,eval)(s)}",''.join(open(HERE+'session19-portal-mockups/'+f).read() for f in ('core.js','tiles.js','scenes.js','v1.js','v2.js','v3.js','v4.js')))
print(pg.evaluate("(()=>{const r=e=>{const b=document.querySelector(e).getBoundingClientRect();return [e,b.x,b.y,b.width,b.height]};return ['#dungeon','#crt','#sdc_feedback','#sdc_vitals'].map(s=>{try{return r(s)}catch(e){return s}})})()"))
pg.screenshot(path='/home/claude/shots/pm_bg.png')
pg.evaluate("window.__hid=Array.from(document.body.querySelectorAll('*')).filter(e=>e.id!=='sdc_screen'&&!e.contains(document.querySelector('#sdc_screen'))&&!['STYLE','SCRIPT','LINK'].includes(e.tagName)&&e.style).map(e=>[e,e.style.visibility]);__hid.forEach(h=>h[0].style.visibility='hidden')"); w(300)
pg.screenshot(path='/home/claude/shots/pm_map.png'); pg.evaluate("__hid.forEach(h=>h[0].style.visibility=h[1])"); w(200)
# second round of G: PAIRS = words+frame, KS = portals
for v,kk in zip(os.environ.get('PAIRS','14,22,33,41,55,66').split(','),os.environ.get('KS','sewer,volcano,ossuary,ossuary,volcano,sewer').split(',')):
    pg.evaluate("""([v,k])=>{document.querySelectorAll('.pm-host').forEach(e=>e.remove());
      const h=document.createElement('div');h.className='pm-host';h.style.cssText='position:absolute;z-index:3;pointer-events:none;left:50%;top:40px;transform:translateX(-50%)';
      document.querySelector('#dungeon').parentNode.appendChild(h);sdc_portal_mock('H',k,h,{still:true,text:+v[0],frame:+v[1]});}""",[v,kk]); w(350)
    pg.screenshot(path='/home/claude/shots/pm_G%s.png'%v)
