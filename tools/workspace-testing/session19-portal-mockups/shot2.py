import sys,json
from playwright.sync_api import sync_playwright
# second round of G: shot2.py TEXTFRAME,TEXTFRAME portal,portal OUT.png [cellW cellH], e.g. 11,22,00
vs=sys.argv[1].split(','); ks=sys.argv[2].split(','); out=sys.argv[3]; w=int(sys.argv[4]) if len(sys.argv)>4 else 700; h=int(sys.argv[5]) if len(sys.argv)>5 else 330
js=''.join(open(f).read() for f in ('core.js','tiles.js','scenes.js','v1.js','v2.js','v3.js','v4.js','v5.js','v6.js') if __import__('os').path.exists(f))
html='<style>'+open('fonts.css').read()+('body{margin:0;background:#17150f}.c{display:grid;grid-template-columns:repeat('+str(len(ks))+','+str(w)+'px)}.c>div{height:'+str(h)+'px;display:grid;place-items:center;padding-top:30px;box-sizing:border-box;background:url(data:image/png;base64,MAPB) -338px -20px;outline:1px solid #333;position:relative;overflow:hidden}</style><div class=c></div>').replace('MAPB',__import__('base64').b64encode(open('map.png','rb').read()).decode())
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=b.new_page(viewport={'width':w*len(ks),'height':h*len(vs)},device_scale_factor=float(__import__('os').environ.get('DPR','1'))); pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print(m.text))
    pg.set_content(html); pg.evaluate("Promise.all(['16px PMCardo','italic 16px PMCardo','bold 16px PMCardo','16px PMAnton','16px PMAnon','16px PMMono','bold 16px PMMono','italic 16px PMMono'].map(f=>document.fonts.load(f)))"); pg.add_script_tag(content=js)
    pg.evaluate("([vs,ks])=>{const c=document.querySelector('.c');for(const v of vs)for(const k of ks){const d=document.createElement('div');c.appendChild(d);const t=performance.now();sdc_portal_mock('H',k,d,{still:true,text:parseInt(v[0],36),frame:+v[1],top:+(v[2]||0)});0}}",[vs,ks]); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/shots/'+out); b.close()
