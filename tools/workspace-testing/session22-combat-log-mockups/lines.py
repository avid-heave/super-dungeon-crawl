from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':1300,'height':950});pg.goto('file:///home/claude/super-dungeon-crawl/tools/workspace-testing/session22-combat-log-mockups/4-spells-and-events-CHOSEN.html');pg.wait_for_timeout(300)
    pg.click('#o-6');pg.click('#l-B')
    for c in('casters','yours','level','skill','all','crowd'):
        pg.click('#c-'+c)
        for t in range(4):
            print('##',c,t+1);print(pg.evaluate("""()=>[...document.querySelectorAll('#log .r,#log .in,#log .ev,#log .lvrow,#log .warn,#log .stat')].map(e=>{const ind=e.classList.contains('in')?'      ':'';return ind+[...e.children].map(c=>(c.querySelector('img')?'[pic] ':'')+c.textContent.trim()).filter(Boolean).join(' | ')+(e.children.length?'':e.textContent)}).join('\\n')"""))
            pg.locator('#log').screenshot(path=f'/tmp/sp_{c}_{t+1}.png')
            if pg.is_enabled('#next'):pg.click('#next')
            else:break
    print(json.dumps(pg.evaluate("""()=>{const g=(s)=>{const e=document.querySelector('#log '+s);if(!e)return null;const c=getComputedStyle(e);return[c.color,c.backgroundColor,c.fontWeight,c.fontSize]};const o={};for(const s of ['.teal','.num.took','.num.gave','.hot','.me','.hit','.dead','.low','.dimgood','.dimbad','.past .r','.stat','.warn','.lv','.ev .up'])o[s]=g(s);return o}""")))
