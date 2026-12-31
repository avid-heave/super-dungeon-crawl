# Checks: shot.py OUTDIR STYLES CASES TIMES(ms) [WIDTH HEIGHT]; REDUCED=1 for stills
import os, sys
from playwright.sync_api import sync_playwright
out, vs, ks, ts = sys.argv[1], sys.argv[2], sys.argv[3].split(','), [int(x) for x in sys.argv[4].split(',')]
W, H = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (1376, 1010); os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': W, 'height': H}, reduced_motion='reduce' if os.environ.get('REDUCED') else 'no-preference')
    pg.on('pageerror', lambda e: print('ERR', e)); pg.on('console', lambda m: print('LOG', m.text))
    pg.goto('http://127.0.0.1:8123/index.html'); pg.wait_for_function("document.getElementById('name').textContent")
    for v in vs:
        for k in ks:
            pg.click('#e-' + k); t0 = pg.evaluate("performance.now()"); pg.click('#o-' + v); print(v, k, 'draw ms', round(pg.evaluate("performance.now()") - t0)); last = 0
            for t in ts:
                pg.wait_for_timeout(max(0, t - last)); last = t; pg.screenshot(path='%s/%s_%s_%d.png' % (out, v, k, t), clip=None if len(sys.argv) > 6 else {'x': 0, 'y': 0, 'width': W, 'height': 480})
    b.close()
