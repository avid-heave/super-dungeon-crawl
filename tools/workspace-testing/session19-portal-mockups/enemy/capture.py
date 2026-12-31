exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
import json
k('{Enter}{Escape}{Escape}',250); wiz('G',''); wiz('H'); w(3000)
SPR="""([X,Y])=>{const D=require.s.contexts._.defined,g=n=>D['game-local/'+n]||D[n];const cr=g('cell_renderer'),mk=g('map_knowledge'),u=g('util');const c=document.createElement('canvas'),r=new cr.DungeonCellRenderer();r.set_cell_size(32,32);u.init_canvas(c,32,32);r.init(c);
 const m=mk.get(X,Y),t=m.t;(t.doll||[]).forEach(p=>r.draw_player(p[0],0,0,0,0,p[1]));const mc=t.mcache||[];mc.forEach(p=>r.draw_player(p[0],0,0,p[1],p[2]));if(!(t.doll||[]).length&&!mc.length){if(t.base)r.draw_main(t.base,0,0);r.draw_main(t.fg.value,0,0)}return [c.width,c.toDataURL(),JSON.stringify([t.doll,t.mcache,t.fg.value,t.base])]}"""
out=[]
for n,spec in (('sigmund','Sigmund'),('hydra','five-headed hydra'),('ogre','two-headed ogre'),('dragon','fire dragon')):
    mon(spec); w(900)
    ms=pg.evaluate("(()=>{const D=require.s.contexts._.defined;return D['game-local/fxkit'].monsters()})()"); p=popt(); print(n,ms,p['fb'])
    pl=pg.evaluate("require.s.contexts._.defined['game-local/fxkit'].player_pos()")
    lines=pg.evaluate("Array.from(document.querySelectorAll('#messages .game_message')).slice(-3).map(e=>e.innerText)"); print(lines)
    ms=[m for m in ms if m['name'].split()[-1] in spec.lower()]
    if ms:
        s=pg.evaluate(SPR,[ms[0]['x'],ms[0]['y']]); print(s[0],s[2][:150])
        pg.evaluate("document.querySelectorAll('#sdc_feedback > *').forEach(e=>e.click())"); w(700)
        pg.evaluate("window.__hid=Array.from(document.body.querySelectorAll('*')).filter(e=>e.id!=='sdc_screen'&&!e.contains(document.querySelector('#sdc_screen'))&&!['STYLE','SCRIPT','LINK'].includes(e.tagName)&&e.style).map(e=>[e,e.style.visibility]);__hid.forEach(h=>h[0].style.visibility='hidden')"); w(500)
        pg.screenshot(path='/home/claude/shots/enc_%s.png'%n,clip={'x':0,'y':0,'width':1376,'height':672}); pg.evaluate("__hid.forEach(h=>h[0].style.visibility=h[1])")
        out.append(dict(id=n,fb=p['fb'],lines=lines,img=s[1],dx=ms[0]['x']-pl['x'],dy=ms[0]['y']-pl['y']))
    wiz('G',''); w(300); wiz('G',''); wiz('H'); w(4500)
json.dump(out,open('/home/claude/work/enc.json','w'))
