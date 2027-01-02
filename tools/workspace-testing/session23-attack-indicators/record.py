import json
k('{Escape}{Escape}'); k('&~',350); t('D'); w(250); t('11\n'); w(900); k('{Escape}{Escape}',100); wiz('G',''); wiz('H')
for c in 'yyhh': k(c,250)
print('there',flush=True)
w(1500)
js("""()=>{const st=document.createElement('style');st.textContent='#normal > *:not(#dungeon):not(:has(#dungeon)){visibility:hidden!important}';st.id='hid';document.head.appendChild(st)}""")
shot('f0'); js("document.getElementById('hid').remove()"); shot('f1')
PIC="""()=>{const d=require.s.contexts._.defined,mk=d["game-local/map_knowledge"],dr=d["game-local/dungeon_renderer"],ec=d["game-local/enemycard"],pl=d["game-local/player"],cr=d["game-local/cell_renderer"],util=d["game-local/util"]||d["util"],fk=d["game-local/fxkit"],o={};
 const c0=document.createElement('canvas'),r=new cr.DungeonCellRenderer();r.set_cell_size(32,32);c0.width=c0.height=32;r.init(c0);const pc=mk.get(pl.pos.x,pl.pos.y).t;pc.doll.forEach(d=>r.draw_player(d[0],0,0,0,0,d[1]));o.you=c0.toDataURL();const a=fk.anchor_of(pl.pos);o.at=[a.x,a.y,a.cw];
 for(let y=dr.view.y;y<dr.view.y+dr.rows;y++)for(let x=dr.view.x;x<dr.view.x+dr.cols;x++){const c=mk.get(x,y);if(c&&c.mon&&c.mon.name&&!(x===pl.pos.x&&y===pl.pos.y)){const px=ec.picture(x,y);if(!px)continue;const v=document.createElement('canvas');v.width=v.height=32;const g=v.getContext('2d'),q=g.createImageData(32,32);q.data.set(px);g.putImageData(q,0,0);o[c.mon.name]=v.toDataURL()}}
 return o}"""
for m in ('two-headed ogre','gnoll','deep elf archer','deep elf pyromancer','orc wizard','deep troll att:friendly','ettin','ogre'): mon(m)
d=js(PIC); print(list(d),d['at']); json.dump(d,open('/home/claude/work/sprites.json','w')); shot('f2')
