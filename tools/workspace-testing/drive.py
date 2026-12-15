#!/usr/bin/env python3
"""Drive the game page: drive.py STEPS...
Env: GAME (game id, default normal~caster), VIEW_W / VIEW_H (window size),
SDC_SET (settings JSON), SDC_DEFAULTS=1.
Steps: k:<keys> (press each char; names in {} e.g. {Enter} {Escape}),
t:<text> (type text), w:<ms>, s:<name> (screenshot), m (dump messages)."""
import sys, re
from playwright.sync_api import sync_playwright

import os
url = open('/home/claude/server.log').readline().strip().replace('#lobby', '#play-' + os.environ.get('GAME', 'normal~caster'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome',
                          args=['--no-proxy-server'])
    pg = b.new_page(viewport={'width': int(__import__('os').environ.get('VIEW_W','1400')), 'height': int(__import__('os').environ.get('VIEW_H','860'))})
    import os, json as _j
    base = {} if os.environ.get('SDC_DEFAULTS') else {'depth': False, 'alive': False, 'crt': False}
    base.update(_j.loads(os.environ.get('SDC_SET') or '{}'))
    pg.add_init_script("localStorage.setItem('sdc-settings', " + _j.dumps(_j.dumps(base)) + ")")
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console: '+m.text) if ('SDC' in m.text or 'sdc' in m.text or (m.type=='warning' and 'GL Driver' not in m.text)) else None)
    pg.goto(url)
    pg.wait_for_selector('#sdc_vitals .sdc-c.sdc-on', timeout=30000)
    pg.wait_for_timeout(3000)
    for st in sys.argv[1:]:
        kind, _, arg = st.partition(':')
        if kind == 'k':
            for tok in re.findall(r'\{[^}]+\}|.', arg):
                pg.keyboard.press(tok[1:-1] if tok.startswith('{') else tok)
                pg.wait_for_timeout(250)
        elif kind == 't':
            pg.keyboard.type(arg, delay=40)
        elif kind == 'w':
            pg.wait_for_timeout(int(arg))
        elif kind == 's':
            pg.wait_for_timeout(400)
            pg.screenshot(path=f'/home/claude/shots/{arg}.png')
        elif kind == 'load':
            pg.add_script_tag(path=arg)
        elif kind == 'js':
            print(pg.evaluate(arg))
        elif kind == 'm':
            print(pg.evaluate("Array.from(document.querySelectorAll('#messages .game_message')).slice(-8).map(e=>e.innerText).join('\\n')"))
    print('page errors:', errs)
    b.close()
