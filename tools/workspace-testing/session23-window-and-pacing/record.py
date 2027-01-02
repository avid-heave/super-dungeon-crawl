import base64
k('{Escape}{Escape}'); wiz('G',''); wiz('H')
for m in ('two-headed ogre','ettin','deep elf pyromancer','deep elf archer','orc wizard spells:slow.200.wizard;magic_dart.200.wizard','gnoll','gnoll','deep troll att:friendly'): mon(m)
SNAP="""()=>{const d=require.s.contexts._.defined,mk=d["game-local/map_knowledge"],dr=d["game-local/dungeon_renderer"],pl=d["game-local/player"],ec=d["game-local/enemycard"],fk=d["game-local/fxkit"],o=[];
 for(let y=dr.view.y;y<dr.view.y+dr.rows;y++)for(let x=dr.view.x;x<dr.view.x+dr.cols;x++){const c=mk.get(x,y);if(c&&c.mon&&c.mon.name&&!(x===pl.pos.x&&y===pl.pos.y)){const a=fk.anchor_of({x,y});let u='';try{const px=ec.picture(x,y);if(px){const v=document.createElement('canvas');v.width=v.height=32;const g=v.getContext('2d'),q=g.createImageData(32,32);q.data.set(px);g.putImageData(q,0,0);u=v.toDataURL()}}catch(e){}
 o.push({id:c.mon.id,name:c.mon.name,att:c.mon.att,mx:x,my:y,x:a&&a.x,y:a&&a.y,pic:u})}}
 const a=fk.anchor_of(pl.pos);return {mons:o,hp:pl.hp,max:pl.hp_max,turn:pl.turn,p:{mx:pl.pos.x,my:pl.pos.y,x:a.x,y:a.y,cw:a.cw}}}"""
snaps=[js(SNAP)]
fight(1,heal=False); snaps.append(js(SNAP))
for i in range(7):
    if snaps[-1]['hp']<70: break
    fight(1,heal=False); w(150); snaps.append(js(SNAP))
rows=js("""()=>window.sdc_clog.turns().filter(B=>B.fight).map(B=>({turn:B.turn,taken:B.taken,dealt:B.dealt,rows:B.rows.filter(r=>!(r.who==='say'&&r.src.length&&B.S[r.src[0]].ch===2)).map(r=>({who:r.who,a:r.a,t:r.t,id:r.id,killed:r.killed,hits:r.hits,label:r.label||!!r.text}))}))""")
k('{Control+p}',900)
blocks=js("""()=>[...document.querySelectorAll('.sdc-clog-hist .cl-turn')].map(t=>{t=t.cloneNode(true);const src=[...document.querySelectorAll('.sdc-clog-hist .cl-turn')];return 0})&&[...document.querySelectorAll('.sdc-clog-hist .sdc-clg > *')].map(t=>{const cs=[...t.querySelectorAll('canvas')].map(c=>c.toDataURL());const q=t.cloneNode(true);[...q.querySelectorAll('canvas')].forEach((c,i)=>{const m=document.createElement('img');m.src=cs[i];c.replaceWith(m)});return {fight:q.classList.contains('cl-turn'),kids:q.classList.contains('cl-turn')?[...q.children].map(e=>e.outerHTML):[q.outerHTML]}})""")
k('{Escape}',300)
json.dump({'snaps':snaps,'rows':rows,'blocks':blocks},open('/home/claude/work/rec.json','w'))
for s in snaps: print(s['turn'],s['hp'],s['p']['mx'],s['p']['my'],len(s['mons']))
for r in rows: print(r['turn'],r['taken'],r['dealt'],len(r['rows']))
# empty map, hud apart
wiz('G',''); w(1500)
HID="#sdc_corner,#sdc_vitals,#right_column,#action-panel,#chat,#sdc_toolbar,.sdc-toolbar,#sdc_feedback,.sdc-castpop,#minimap_block"
shot('full_hud')
js("""()=>{const st=document.createElement('style');st.id='hid';st.textContent='body *{} #normal > *:not(#dungeon):not(:has(#dungeon)){visibility:hidden!important}';document.head.appendChild(st)}""")
shot('full_map')
