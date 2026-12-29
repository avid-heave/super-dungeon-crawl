# hammer the paging keys on both screens, then see whether the game answers
k('Escape', 2)
for scr in ('i', 'd'):
    k(scr, 1, 900)
    for rnd in range(12):
        for key in ('PageDown', 'PageDown', 'PageDown', 'PageUp', 'PageUp', 'PageUp', '>', '<'):
            pg.keyboard.press(key); pg.wait_for_timeout(33)
    pg.wait_for_timeout(1500); cur('after 96 page keys')
    pg.keyboard.press('Escape')
    try:
        pg.wait_for_function("() => !document.querySelector('#ui-stack .ui-popup:not(.hidden)')", timeout=4000)
        print(scr, 'answers')
    except Exception:
        print(scr, 'NO ANSWER: jammed'); break
