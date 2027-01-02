from playwright.sync_api import sync_playwright
from PIL import Image
import sys
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,tag in((1300,'w'),(400,'n')):
        pg=b.new_page(viewport={'width':w,'height':950}); pg.on('pageerror',lambda e:print('ERR',e)); pg.goto('file:///home/claude/super-dungeon-crawl/tools/workspace-testing/session22-combat-log-mockups/4-spells-and-events-CHOSEN.html'); pg.wait_for_timeout(300)
        def sheet(name,shots,cols):
            ims=[]
            for i,(o,l,c,t) in enumerate(shots):
                pg.click('#l-'+l); pg.click('#o-'+o); pg.click('#c-'+c)
                for _ in range(t-1): pg.click('#next')
                f=f'/tmp/z{i}.png'; pg.locator('#log').screenshot(path=f); ims.append(Image.open(f).convert('RGB'))
            W,H=ims[0].size; s=Image.new('RGB',(cols*(W+8),-(-len(ims)//cols)*(H+8)),(90,90,90))
            for i,im in enumerate(ims): s.paste(im,((i%cols)*(W+8),(i//cols)*(H+8)))
            s.save(f'/tmp/p4_{name}_{tag}.png')
        k=2 if tag=='w' else 8
        sheet('looks',[(o,l,'casters',3) for l in 'ABCD' for o in('3B','6')],k)
        sheet('events',[(o,'C',c,t) for c,t in(('level',3),('skill',3),('yours',4),('all',3)) for o in('3B','6')],k)
        pg.click('#l-C'); pg.click('#c-casters'); pg.click('#next'); pg.click('#next'); pg.screenshot(path=f'/tmp/p4_full_{tag}.png')
