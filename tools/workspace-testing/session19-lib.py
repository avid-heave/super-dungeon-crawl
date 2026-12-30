# helpers for the session19-*.py steps files (run them with session18-page.py, GAME=normal~Dagny:
# a wizard-mode Deep Elf Conjurer). popt() = every popup, banner and word on screen now.
def popt(): return pg.evaluate("""(()=>{const q=s=>Array.from(document.querySelectorAll(s)).map(e=>e.innerText.replace(/\\n+/g,' | ')).filter(Boolean);const l=window.sdc_events_last_cast;return {pop:q('.sdc-castpop'),fb:q('#sdc_feedback > div'),words:q('#sdc_feedback_words > div'),last:l&&[l.r,l.name,l.mp,l.hp,l.harm,l.why]}})()""")
pg.on('console',lambda m:print('C',m.type,m.text[:300]) if m.type in('error','warning') and 'GL' not in m.text else None)
def crop(n,x=440,y=60,wd=520,h=520): pg.screenshot(path='/home/claude/shots/%s.png'%n,clip={'x':x,'y':y,'width':wd,'height':h})
def wiz(cmd,txt=None):
    k('&'+cmd,350)
    if txt is not None: t(txt); k('{Enter}',500)
def mon(n): wiz('m',n)
k('{Escape}{Escape}',250)
