st="[document.body.className.includes('sdc-clog'), window.sdc_clog.shown()&&window.sdc_clog.shown().B.turn, getComputedStyle(document.querySelector('#messages .game_message')).opacity, document.getElementById('messages_container').scrollTop, document.getElementById('messages_container').scrollHeight, document.getElementById('action-panel').getBoundingClientRect().left]"
mon('gnoll'); mon('gnoll')
fight(3); print('game:',js(st)); logshot('g0')
k('{Alt+KeyO}',500)
b_=pg.locator('#sdc_panel button',has_text='Interface'); b_.click(); w(200); shot('panel')
pg.locator('#sdc_panel .sdc-opt',has_text='Combat log').first.locator('button').first.click(); w(300); k('{Escape}',300)
print('turns:',js(st)); logshot('g1'); fight(1); logshot('g2')
k('{Control+s}',2500); print(pg.url); 
pg.keyboard.press('Enter'); pg.wait_for_timeout(5000)
print('resumed:',js(st)); fight(2); print(js(st)); ok(True)
