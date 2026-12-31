# The enemy picture on a sharp screen: run with DPR=2 and DPR=1.5 and compare shots/d2_*.png with DPR=1.
exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
import base64
k('{Enter}{Escape}{Escape}',250); wiz('G',''); wiz('H'); w(3500)
for n in ('Royal Jelly','two-headed ogre'):
    mon(n); w(3600); d=pg.evaluate("(()=>{const e=document.querySelector('.sdc-glyphcard');return e?[...e.querySelectorAll('canvas')][2].toDataURL():null})()"); print(n,bool(d))
    if d: open('/home/claude/shots/d2_%s.png'%n[:3],'wb').write(base64.b64decode(d.split(',')[1]))
    wiz('G',''); w(5000)
