import os, sys, json
from playwright.sync_api import sync_playwright

OLD = os.environ.get('OLD')
W = int(os.environ.get('VIEW_W', 1400))
H = int(os.environ.get('VIEW_H', 860))
TAG = os.environ.get('TAG', 'new')
GAME = os.environ.get('GAME', 'normal~Hoard')
url = open('/home/claude/server.log').readline().strip().replace('#lobby', '#play-' + GAME)
GEO = """(sel) => {
  const v = document.querySelector(sel);
  if (!v) return 'none';
  const o = v.closest('.ui-popup-outer').getBoundingClientRect();
  const r = v.getBoundingClientRect();
  const R = Math.round;
  const p = [...v.querySelectorAll('.wp-eq,.wp-inv-body,.dm-list,.dm-floor')]
    .map(e => e.className.split(' ')[0] + ' shows ' + e.clientHeight + ' of ' + e.scrollHeight);
  const lay = v.querySelector('.wp-layout');
  const x = lay ? ' layout hint right ' + R(lay.getBoundingClientRect().right) : '';
  return 'frame y ' + R(o.top) + '-' + R(o.bottom) + ' x ' + R(o.left) + '-' + R(o.right)
    + ' | panel y ' + R(r.top) + '-' + R(r.bottom) + ' x ' + R(r.left) + '-' + R(r.right)
    + x + ' | ' + p.join(', ');
}"""
CUR = """() => {
  const v = document.querySelector('.sdc-worn,.sdc-dm');
  if (!v) return 'no page';
  const r = v.querySelector('.wp-on,.dm-row.on,.dm-cat.cur');
  if (!r) return 'no cursor';
  const pane = r.closest('.wp-eq,.wp-inv-body,.dm-list') || v;
  const p = pane.getBoundingClientRect(), b = r.getBoundingClientRect();
  const f = v.closest('.ui-popup-outer').getBoundingClientRect();
  const lo = Math.max(p.top, f.top), hi = Math.min(p.bottom, f.bottom, innerHeight);
  return r.innerText.split('\\n').join(' ').slice(0, 44)
    + (b.top >= lo - 1 && b.bottom <= hi + 1 ? '  visible' : '  HIDDEN')
    + ', scrolled ' + Math.round(pane.scrollTop || 0);
}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-proxy-server'], ignore_default_args=['--hide-scrollbars'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if 'sdc' in m.text.lower() else None)
    base = json.loads(os.environ.get('SDC_SET') or '{}')
    for key in ('depth', 'alive', 'crt'):
        base.setdefault(key, False)
    pg.add_init_script("localStorage.setItem('sdc-settings', " + json.dumps(json.dumps(base)) + ")")
    pg.add_init_script("localStorage.setItem('sdc-worn-fold', " + json.dumps(json.dumps({'box': bool(os.environ.get('BOX'))})) + ")")
    if OLD:
        for f in ('wornpage.js', 'wornpage.css', 'dropmenu.js', 'dropmenu.css'):
            pg.route('**/' + f + '*', (lambda name: (lambda r: r.fulfill(path='/home/claude/old/' + name)))(f))
    pg.goto(url)
    pg.wait_for_selector('#sdc_vitals .sdc-c.sdc-on', timeout=40000)
    pg.wait_for_timeout(3000)

    def k(s, n=1, w=130):
        for _ in range(n):
            pg.keyboard.press(s)
            pg.wait_for_timeout(w)
        pg.wait_for_timeout(250)

    def shot(n):
        pg.screenshot(path='/home/claude/shots/%s_%s.png' % (TAG, n))

    def geo(s, l):
        print(l, pg.evaluate(GEO, s))

    def cur(l):
        print('   ', l, '->', pg.evaluate(CUR))

    exec(open(sys.argv[1]).read())
    print('errors:', errs[:5])
    b.close()
