exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
k('{Enter}{Escape}{Escape}',300)
k('m',900); 
def st(): return pg.evaluate("sdc_skills_last().data.auto")
if st(): k('/',500)
have=pg.evaluate("sdc_skills_last().data.skills.filter(s=>s.on).length"); print('training',have)
for s in ('Conjurations','Spellcasting','Dodging','Stealth'):
    k(pg.evaluate("n=>{const s=sdc_skills_last().data.skills.find(s=>s.name===n);return s&&!s.on?s.letter:''}",s) or '{Shift}',300)
if pg.evaluate("sdc_skill_view_now=document.querySelector('.sdc-sk').classList.contains('sk-skill')"): k('{Tab}',400)
k('=',400); k('l',500); pg.keyboard.press('Control+a'); t('22'); k('{Enter}',500); shot('sk_train'); k('{Tab}',500); shot('sk_skill'); k('{Tab}',300)
print(pg.evaluate("document.querySelector('.sdc-sk .dm-floor').innerText").replace('\n',' '))
pg.set_viewport_size({'width':1100,'height':620}); w(600); shot('sk_small'); k('{Tab}',500); shot('sk_small2'); k('{Tab}',300)
pg.set_viewport_size({'width':800,'height':600}); w(600); shot('sk_tiny')
k('{Escape}')
