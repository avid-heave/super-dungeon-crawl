import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server'])
    for w,h in ((1300,900),(720,900),(400,800)):
        pg=b.new_page(viewport={'width':w,'height':h}); er=[]; pg.on('pageerror',lambda e:er.append(str(e)))
        S=lambda n:pg.screenshot(path='/home/claude/shots/in%d-%s.png'%(w,n))
        pg.goto('file://'+sys.argv[1]); pg.wait_for_timeout(1500); S('a')
        if w==1300:
            pg.keyboard.press('z')
            for o in '0123456':
                pg.keyboard.press(o); pg.click('#again'); pg.keyboard.press(' ')
                for i in range(3): pg.keyboard.press('.'); pg.wait_for_timeout(700 if i<2 else 190)
                pg.locator('#big').screenshot(path='/home/claude/shots/o%s-a.png'%o)
                for i in range(6): pg.keyboard.press('.'); pg.wait_for_timeout(40 if i<5 else 190)
                pg.locator('#big').screenshot(path='/home/claude/shots/o%s-b.png'%o)
            pg.keyboard.press('z'); pg.keyboard.press(' ')
        pg.keyboard.press('a'); pg.wait_for_timeout(1700); S('all')
        for k in '--++++': pg.keyboard.press(k); pg.wait_for_timeout(120)
        pg.wait_for_timeout(4000)
        print(w,'wider than the screen:',pg.evaluate("document.documentElement.scrollWidth>innerWidth"),pg.text_content('#long'),er)
    b.close()
