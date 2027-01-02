from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); bad=n=0
    for w in(1300,720,400):
        pg=b.new_page(viewport={'width':w,'height':900},reduced_motion='no-preference'); pg.on('pageerror',lambda e:print('ERR',e)); pg.goto('file:///home/claude/super-dungeon-crawl/tools/workspace-testing/session22-combat-log-mockups/4-spells-and-events-CHOSEN.html')
        for c in pg.evaluate("[...document.querySelectorAll('[data-c]')].map(b=>b.id)"):
            pg.click('#'+c); 
            for turn in range(4):
                for o in('3B','6')*4:
                    pg.click('#l-'+'ABCD'[n//2%4]) ; pg.click('#o-'+o); n+=1
                    v=pg.evaluate("""()=>{const L=document.getElementById('log'),R=L.getBoundingClientRect();const cut=[...L.querySelectorAll('span,.ev,.lvrow')].some(e=>{const r=e.getBoundingClientRect();return r.width&&!e.closest('.past')&&(r.right>R.right+1||r.bottom>R.bottom+1||r.top<R.top-1)});
                      const nums=[...L.querySelectorAll('.num.took')].map(e=>+e.textContent);return [cut,nums,document.documentElement.scrollWidth>innerWidth]}""")
                    if v[0] or v[2] or (o in('3A','3B','6') and len(v[1])>1 and v[1][0]!=sum(v[1][1:])): bad+=1; print(w,c,turn,o,v)
                if pg.is_enabled('#next'): pg.click('#next')
    print('states',n,'bad',bad)
