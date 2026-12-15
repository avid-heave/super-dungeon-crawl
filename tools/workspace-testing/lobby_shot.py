import sys
from playwright.sync_api import sync_playwright
url = open('/home/claude/server.log').readline().strip()
who = sys.argv[1]; out = sys.argv[2]; w = int(sys.argv[3]) if len(sys.argv) > 3 else 1280
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-proxy-server'])
    pg = b.new_page(viewport={'width': w, 'height': 1000})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(url)
    pg.wait_for_selector('.sdc-game-backup', timeout=20000)
    card = pg.locator('.sdc-game-backup', has_text=who)
    card.scroll_into_view_if_needed()
    pg.screenshot(path=out.replace('.png', '-card.png'), clip=card.bounding_box() | {} if False else None, full_page=True)
    card.locator('a').first.click()
    pg.wait_for_timeout(500)
    panel = pg.locator('.sdc-bk-panel')
    print(pg.evaluate('''() => { const p = document.querySelector('.sdc-bk-panel'); const r = p.getBoundingClientRect();
        return [r.width, r.height, p.scrollHeight] }'''))
    pg.locator('.sdc-game-backup', has_text=who).screenshot(path=out.replace('.png', '-cardonly.png'))
    panel.screenshot(path=out)
    print('errors', errs)
    b.close()
