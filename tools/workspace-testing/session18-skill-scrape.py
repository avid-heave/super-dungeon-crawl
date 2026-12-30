# steps for session18-page.py: give the Minotaur Walliam (or, with GAME=normal~Dagny, use the
# second part) skills, then read every view of the real skill screen into /home/claude/work/NAME.json
# scrape every view of the real skill screen into work/<name>.json
NAME=os.environ['GAME'].split('~')[1]
def txt(): return pg.evaluate("(e=>e.innerText)([...document.querySelectorAll('#ui-stack .ui-popup')].pop().querySelector('.menu_skills'))")
ROW=re.compile(r"(?:^|(?<=\s))([a-z0-9]) ([-+*]) ([A-Z][A-Za-z& ]+?)\s{1,}(\d+\.\d|27)(.{0,17}?)\s([+-]\d+| 0)(?=\s|$)")
def cells():
    # columns are fixed: left half 0-39, right half 40+
    out={}
    for l in txt().replace('\u00a0',' ').split('\n'):
        for half in (l[:41],l[41:]):
            m=re.match(r"\s*([a-z0-9]?) ?([-+* ]) ([A-Z][A-Za-z& ]+?)\s+(\d+(?:\.\d)?)\s+(.*?)\s*([+-]?\d+)(\+4)?\s*$",half)
            if m and m.group(3).strip()!='Skill':
                out[m.group(3).strip()]=dict(letter=m.group(1),mark=m.group(2),level=m.group(4),mid=m.group(5).strip(),apt=m.group(6))
    return out
def view(which):
    for i in range(6):
        if re.search(r"Level\s+%s"%which,txt()): return cells()
        k('!',350)
    raise SystemExit('no view '+which)
def collect(all_=False):
    tr=view('Train'); co=view('Cost'); ta=view('Target')
    base={}
    if '[_]' in txt():
        k('_',350); base=cells(); k('_',350)
    d=[]
    for n,r in tr.items():
        d.append(dict(name=n,letter=r['letter'],mark=r['mark'],level=float(r['level']),
          base=float(base.get(n,r)['level']),apt=int(r['apt']),train=r['mid'].rstrip('%'),cost=co[n]['mid'],target=ta[n]['mid']))
    return d

if NAME == 'Walliam':
    k('{Escape}')
    k('&l',400); t('19'); k('{Enter}',600)
    for i in range(8): k('{Escape}',150)
    for sk,lv in [('fighting','18.4'),('axes','16.7'),('armour','15.2'),('shields','11.3'),('dodging','8.6'),('throwing','4.2'),('evocations','3.5'),('stealth','2.1'),('maces','0'),('polearms','0')]:
        k('&s',400); t(sk); k('{Enter}',400); t(lv); k('{Enter}',400)
    msgs(8)
    k('{Escape}{Escape}',300)
    if not NAME: pass
    k('m',800); view('Train')
    c=cells(); print({n:v['mark'] for n,v in c.items()})
    want={'Fighting':'*','Axes':'*','Armour':'+','Shields':'+','Dodging':'+'}
    for n in c:
        w_=want.get(n,'-')
        for i in range(4):
            if cells()[n]['mark']==w_: break
            k(c[n]['letter'],300)
    print({n:v['mark'] for n,v in cells().items()})
    view('Target')
    for l,tg in (('c','20'),('i','15')):
        k('=',400); k(l,500); 
        if l=='c': shot('w_target')
        pg.keyboard.press('Control+a'); t(tg); k('{Enter}',500)
    d=collect(); print(json.dumps(d,indent=0)[:3000])
    view('Train'); shot('w_before_train')
    k('?',400)
    desc={}
    for r in d:
        if not r['letter'] : continue
        n0=pg.evaluate("document.querySelectorAll('#ui-stack .ui-popup').length")
        k(r['letter'],450)
        desc[r['name']]=pg.evaluate("[...document.querySelectorAll('#ui-stack .ui-popup')].pop().innerText")
        if r['name']=='Armour': shot('w_desc')
        k('{Escape}',350)
    for r in d: r['desc']=desc.get(r['name'],'')
    for n in ('Armour','Shields','Dodging','Axes'): print(n,repr(desc[n]))
    k('{Escape}',300); k('{Escape}',300)
    k('i',900); worn=pg.evaluate("window.sdc_worn_last?JSON.stringify(typeof sdc_worn_last=='function'?sdc_worn_last():sdc_worn_last):null"); print((worn or '')[:900]); k('{Escape}')
    json.dump(dict(char=NAME,skills=d),open('/home/claude/work/%s.json'%NAME,'w'),indent=1)
    k('{Control+s}',2500)
else:
    k('{Escape}')
    k('&l',400); t('15'); k('{Enter}',600)
    for i in range(6): k('{Escape}',150)
    for sk,lv in [('fighting','7.2'),('spellcasting','13.4'),('conjurations','14.6'),('fire','12.3'),('ice','0'),('air','7.8'),('hexes','3.1'),('transloc','6.5'),('alchemy','4'),('necro','2.4'),('dodging','10.9'),('stealth','5.7'),('evocations','3.3'),('staves','4.1')]:
        k('&s',400); t(sk); k('{Enter}',350); t(lv); k('{Enter}',350)
    k('{Escape}{Escape}',300); k('m',800); view('Train')
    if re.search(r'mode',txt()): print(txt()[-400:])
    if 'evenly' not in txt(): k('/',400); 
    k('*',400)
    c=cells(); want={'Conjurations':'*','Spellcasting':'+','Fire Magic':'*','Dodging':'+','Fighting':'+','Translocations':'+'}
    for n in c:
        w_=want.get(n,'-')
        for i in range(4):
            if cells()[n]['mark']==w_ or not c[n]['letter']: break
            k(c[n]['letter'],250)
    view('Target')
    for n,tg in (('Fire Magic','15'),('Translocations','8'),('Fighting','10')):
        k('=',400); k(c[n]['letter'],500); pg.keyboard.press('Control+a'); t(tg); k('{Enter}',500)
    d=collect(); view('Train'); shot('d_before_all')
    k('?',400); desc={}
    for r in d:
        if not r['letter']: continue
        k(r['letter'],400); desc[r['name']]=pg.evaluate("[...document.querySelectorAll('#ui-stack .ui-popup')].pop().innerText"); k('{Escape}',300)
    for r in d: r['desc']=desc.get(r['name'],'')
    print(len(d),[ (r['name'],r['letter'],r['mark'],r['level'],r['train'],r['cost'],r['target'],r['apt']) for r in d]); print(desc.get('Conjurations'))
    json.dump(dict(char=NAME,skills=d),open('/home/claude/work/%s.json'%NAME,'w'),indent=1)
    k('{Escape}{Escape}{Escape}',300); k('{Control+s}',2500)
