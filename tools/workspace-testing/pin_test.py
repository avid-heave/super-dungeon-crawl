from playwright.sync_api import sync_playwright
url = open('/home/claude/server.log').readline().strip()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-proxy-server'])
    pg = b.new_page(viewport={'width': 1280, 'height': 1000})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(url)
    pg.wait_for_selector('.sdc-game-backup', timeout=20000)
    pg.locator('.sdc-game-backup', has_text='Grimble').locator('a').first.click()
    pg.wait_for_timeout(400)
    rows = pg.locator('.sdc-bk-point')
    print('rows', rows.count(), 'pinned', pg.locator('.sdc-bk-pinned').count())
    rows.nth(2).focus()
    pg.keyboard.press('p')
    pg.wait_for_timeout(300)
    pg.locator('.sdc-bk-panel').screenshot(path='/home/claude/shots/pin1.png')
    pg.keyboard.type('before the shop')
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(1500)
    print('after pin: panel open', pg.locator('.sdc-bk-panel').is_visible(),
          'pinned', pg.locator('.sdc-bk-pinned').count(),
          'focused', pg.evaluate('document.activeElement.innerText'))
    pg.locator('.sdc-bk-panel').screenshot(path='/home/claude/shots/pin2.png')
    pg.locator('.sdc-game-backup', has_text='Grimble').screenshot(path='/home/claude/shots/pin2card.png')
    pg.keyboard.press('p')   # unpin the focused one
    pg.wait_for_timeout(1500)
    print('after unpin: pinned', pg.locator('.sdc-bk-pinned').count())
    print('errors', errs)
    b.close()
