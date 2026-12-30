# steps for session18-page.py: draw the mockups; env WHICH (ABCD), CUR (skill), SHOW=All, SFX, TODAY=1, DPR
NAME=GAME.split('~')[1]; CUR=os.environ.get('CUR','Axes'); SHOW=os.environ.get('SHOW','Useful')
data=json.load(open('/home/claude/work/%s.json'%NAME))
for s in data['skills']:
    if s['name']=='Axes' and NAME=='Walliam': s['marks']=[[16,'war axe: min delay at 16']]
pg.on('console',lambda m:print('C',m.text) if 'sdc' in m.text or m.type=='error' else None)
k('{Escape}{Escape}',250); k('m',900)
if SHOW=='All': k('*',400)
if os.environ.get('TODAY'): shot(NAME+'_today')
pg.evaluate("d=>{window.sdc_skill_data=d}",data)
pg.add_script_tag(path='/home/claude/super-dungeon-crawl/tools/workspace-testing/session18-skill-mockups.js')
print(pg.evaluate("Promise.race([sdc_skill_ready,new Promise(r=>setTimeout(()=>r('timeout'),5000))])"))
for x in os.environ.get('WHICH','ABC'):
    pg.evaluate("([x,o])=>sdc_skill_mock(x,o)",[x,dict(cur=CUR,show=SHOW)]); shot('%s_%s%s'%(NAME,x,os.environ.get('SFX','')))
    print(x,pg.evaluate("(()=>{const o=document.querySelector('.menu_skills.sk-on').closest('.ui-popup-outer').getBoundingClientRect();return [o.x,o.y,o.width,o.height,...[...document.querySelectorAll('.dm-list,.dm-floor,.dm-half')].map(e=>e.clientHeight+'/'+e.scrollHeight)].join(' ')})()"))
k('{Escape}{Escape}',250); k('{Control+s}',2500)
