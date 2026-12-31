# Draws the seven timed-portal mockups in the running game: session18-page.py <this file>, from this folder's parent.
HERE='/home/claude/super-dungeon-crawl/tools/workspace-testing/'
import os
os.makedirs('/home/claude/shots',exist_ok=True)
exec(open(HERE+'session19-lib.py').read())
k('{Enter}{Escape}{Escape}',250); wiz('G',''); wiz('H')
for m in ('orc','orc wizard','hobgoblin'): mon(m)
pg.keyboard.press('Shift+Digit7'); w(400); pg.keyboard.press('Shift+BracketLeft'); w(1200); w(6000)
css=open(HERE+'session19-portal-mockups/fonts.css').read(); pg.add_style_tag(content=css)
pg.evaluate("Promise.all(['16px PMCardo','italic 16px PMCardo','bold 16px PMCardo','16px PMAnton','16px PMAnon'].map(f=>document.fonts.load(f)))")
pg.evaluate("s=>{(0,eval)(s)}",''.join(open(HERE+'session19-portal-mockups/'+f).read() for f in ('core.js','tiles.js','scenes.js','v1.js','v2.js','v3.js')))
print(pg.evaluate("(()=>{const r=e=>{const b=document.querySelector(e).getBoundingClientRect();return [e,b.x,b.y,b.width,b.height]};return ['#dungeon','#crt','#sdc_feedback','#sdc_vitals'].map(s=>{try{return r(s)}catch(e){return s}})})()"))
pg.screenshot(path='/home/claude/shots/pm_bg.png')
pg.evaluate("window.__hid=Array.from(document.body.querySelectorAll('*')).filter(e=>e.id!=='sdc_screen'&&!e.contains(document.querySelector('#sdc_screen'))&&!['STYLE','SCRIPT','LINK'].includes(e.tagName)&&e.style).map(e=>[e,e.style.visibility]);__hid.forEach(h=>h[0].style.visibility='hidden')"); w(300)
pg.screenshot(path='/home/claude/shots/pm_map.png'); pg.evaluate("__hid.forEach(h=>h[0].style.visibility=h[1])"); w(200)
for v,kk in zip('ABCDEFG',os.environ.get('KS','sewer,volcano,ossuary,sewer,volcano,ossuary,sewer').split(',')):
    pg.evaluate("""([v,k])=>{if(window.__pm&&__pm.cleanup)__pm.cleanup();document.querySelectorAll('.pm-host').forEach(e=>e.remove());const D=document.querySelector('#sdc_screen')||document.querySelector('#dungeon');
      const h=document.createElement('div');h.className='pm-host';h.style.cssText='position:absolute;z-index:3;pointer-events:none;left:50%;top:22px;transform:translateX(-50%)';
      document.querySelector('#dungeon').parentNode.appendChild(h);window.__pm=sdc_portal_mock(v,k,h,{still:true,map:D});}""",[v,kk]); w(350)
    pg.screenshot(path='/home/claude/shots/pm_%s.png'%v)
