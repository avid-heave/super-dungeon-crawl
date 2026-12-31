import sys,json
from playwright.sync_api import sync_playwright
vs=sys.argv[1]; ks=sys.argv[2].split(','); out=sys.argv[3]; w=int(sys.argv[4]) if len(sys.argv)>4 else 700; h=int(sys.argv[5]) if len(sys.argv)>5 else 330
js=''.join(open(f).read() for f in ('core.js','tiles.js','scenes.js','v1.js','v2.js','v3.js','v4.js') if __import__('os').path.exists(f))
html='<style>'+open('fonts.css').read()+'body{margin:0;background:#17150f}.c{display:grid;grid-template-columns:repeat(%d,%dpx)}.c>div{height:%dpx;display:grid;place-items:center;background:#191611;outline:1px solid #333;position:relative;overflow:hidden}</style><div class=c></div>'%(len(ks),w,h)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=b.new_page(viewport={'width':w*len(ks),'height':h*len(vs)}); pg.on('pageerror',lambda e:print('ERR',e)); pg.on('console',lambda m:print(m.text))
    pg.set_content(html); pg.evaluate("Promise.all(['16px PMCardo','italic 16px PMCardo','bold 16px PMCardo','16px PMAnton','16px PMAnon','16px PMMono','bold 16px PMMono','italic 16px PMMono'].map(f=>document.fonts.load(f)))"); pg.add_script_tag(content=js)
    pg.evaluate("([vs,ks])=>{const c=document.querySelector('.c');for(const v of vs)for(const k of ks){const d=document.createElement('div');c.appendChild(d);const t=performance.now();sdc_portal_mock(v,k,d,{still:true});console.log(v,k,Math.round(performance.now()-t)+'ms')}}",[list(vs),ks]); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/shots/'+out); b.close()
