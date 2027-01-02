from playwright.sync_api import sync_playwright
import re
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);lines=0;bad=set();seen=set()
    for w in(1300,400):
        pg=b.new_page(viewport={'width':w,'height':900});pg.on('pageerror',lambda e:print('ERR',e));pg.goto('file:///home/claude/super-dungeon-crawl/tools/workspace-testing/session22-combat-log-mockups/8-one-set-of-rules-PARKED.html')
        for c in pg.evaluate("[...document.querySelectorAll('[data-c]')].map(b=>b.id)"):
            pg.click('#'+c)
            for t in range(4):
                for o in '12':
                    pg.click('#o-'+o)
                    for d in pg.evaluate("""()=>[...document.querySelectorAll('#log .r:not(.top):not(.ally) .n')].filter(n=>!n.closest('.past')).map(n=>{const g=s=>[...n.querySelectorAll(s)];
                      return{t:n.textContent.replace(/\\s+/g,' ').trim(),sp:g('.sp').every(s=>{const r=s.getClientRects();return s.firstElementChild.tagName==='IMG'&&s.textContent.trim()&&r.length===1}),tg:g('.tg').every(s=>s.querySelector('img')&&s.getClientRects().length===1),
                      you:g('.you').map(y=>y.textContent),kl:g('.kl').map(k=>[k.textContent,getComputedStyle(k).fontWeight]),imgs:g('img').every(i=>i.closest('.sp,.tg')),green:g('span').filter(e=>getComputedStyle(e).color===getComputedStyle(document.querySelector('#log')).getPropertyValue('--good')).length}})"""):
                        lines+=1;T=d['t'];seen.add((o,T))
                        if not d['sp']:bad.add(('icon and name apart',w,T))
                        if not d['tg']:bad.add(('picture and monster apart',w,T))
                        if not d['imgs']:bad.add(('loose picture',T))
                        if T.startswith('You') and not re.match('You (hit|kill|miss) ',T):bad.add(('opening',T))
                        if T.startswith(('You hit','You kill'))!=bool(d['you']) or any(y not in('You hit','You kill') for y in d['you']):bad.add(('green',T))
                        if ('kill' in T)!=bool(d['kl']) or any(k[1]!='700' for k in d['kl']):bad.add(('kill not bold',T))
                        if o=='1' and re.search(r'\d+\D+$',re.sub(r'^\d+ |\d+ times','',T)) :bad.add(('words after number',T))
                        if o=='2' and re.search(r'\d+ (?!damage(, miss(es)? (once|twice))?$|times)',re.sub(r'^\d+ ','',T)):bad.add(('number without damage',T))
                if pg.is_enabled('#next'):pg.click('#next')
    print(lines,'lines',len(bad),'bad');[print(x) for x in bad]
    print('\n'.join(sorted(T for o,T in seen if o=='2')))
