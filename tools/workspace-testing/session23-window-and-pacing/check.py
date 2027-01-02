import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server'])
    for w,h in ((1300,900),(720,900),(400,800)):
        pg=b.new_page(viewport={'width':w,'height':h}); er=[]; pg.on('pageerror',lambda e:er.append(str(e)))
        S=lambda n:pg.screenshot(path='/home/claude/shots/pg%d-%s.png'%(w,n))
        pg.goto('file://'+sys.argv[1]); pg.wait_for_timeout(2600); S('a')
        pg.keyboard.press(' '); pg.wait_for_timeout(600)
        hp=lambda:pg.evaluate("document.getElementById('hp').textContent")
        print(w,'after 210',hp()); 
        for i in range(2): pg.keyboard.press(' '); pg.wait_for_timeout(300); pg.keyboard.press(' '); pg.wait_for_timeout(500); print(hp())
        bar=pg.locator('#win .bar b').bounding_box(); pg.mouse.move(bar['x']+20,bar['y']+8); pg.mouse.down(); pg.mouse.move(bar['x']+(200 if w>1000 else 30),bar['y']-120,steps=4); pg.mouse.up()
        g=pg.locator('#win .grip').last.bounding_box(); pg.mouse.move(g['x']+8,g['y']+8); pg.mouse.down(); pg.mouse.move(g['x']+60,g['y']+50,steps=4); pg.mouse.up(); S('b')
        top=lambda:pg.evaluate("[Math.round(document.querySelector('#win .scr').scrollTop),(document.querySelector('#win .hit .cl-teal')||{}).textContent]")
        o=[]
        for key in '[[[]]]': pg.keyboard.press(key); pg.wait_for_timeout(60); o.append(top())
        print(o); pg.click('#ask'); pg.keyboard.press('['); pg.wait_for_timeout(100); S('c'); pg.keyboard.press('1'); pg.wait_for_timeout(200); S('d')
        pg.keyboard.press('Control+p'); pg.wait_for_timeout(200); pg.keyboard.press('['); S('e'); pg.keyboard.press('t'); pg.wait_for_timeout(100); S('f'); pg.keyboard.press('Escape')
        print('wider than the screen:',pg.evaluate("document.documentElement.scrollWidth>innerWidth"),er)
    b.close()
