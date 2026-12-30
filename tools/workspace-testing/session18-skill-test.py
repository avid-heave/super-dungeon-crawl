# steps for session18-page.py (GAME=normal~Walliam): every key and click of the skill screen;
# prints ok / FAIL lines
pg.on('console',lambda m:print('C',m.type,m.text[:300]) if m.type in('error','warning') and 'GL' not in m.text else None)
def st(): return pg.evaluate("(()=>{const o=sdc_skills_last(),d=o.data;if(!d)return null;return {cur:o.cur,sel:o.sel&&o.sel.cur,ask:d.asking||'',err:d.error||'',auto:d.auto,s:Object.fromEntries(d.skills.map(s=>[s.name,[s.on,s.share,s.target||0]]))}})()")
def dom(): return pg.evaluate("""(()=>{const v=document.querySelector('.sdc-sk');if(!v)return 'no page';const f=v.closest('.ui-popup-outer').getBoundingClientRect(),r=v.querySelector('.dm-list .dm-row.on'),l=v.querySelector('.dm-list').getBoundingClientRect(),b=r&&r.getBoundingClientRect();
return {frame:[f.x,f.y,f.width,f.height].map(Math.round).join(),view:v.className.split('sk-').pop(),row:r&&r.innerText.split('\\n').slice(0,3).join(' '),visible:!!b&&b.top>=l.top-1&&b.bottom<=l.bottom+1,right:v.querySelector('.dm-floor').innerText.replace(/\\n+/g,' | ').slice(0,260),foot:v.querySelector('.dm-foot').innerText.replace(/\\n+/g,' '),title:v.querySelector('.dm-col-title').innerText.split('\\n')[0]}})()""")
def chk(n,c,x=''): print('ok  ' if c else 'FAIL',n,'' if c else x)
k('{Escape}{Escape}',250); k('m',900)
s=st(); d=dom(); print(d)
h0=d['frame']
k('{Tab}',300); chk('tab shows skill',dom()['view']=='skill',dom()); chk('same frame',dom()['frame']==h0,dom()['frame'])
k('{ArrowDown}',300); print(dom()['row'],'|',dom()['right'][:200])
k('{ArrowUp}{ArrowUp}',250); chk('up goes round to Evocations','Evocations' in dom()['row'],dom()['row'])
k('{Home}',300); s0=st()['s']['Fighting'][0]
k(' ',300); s1=st()['s']['Fighting'][0]; k('{Enter}',300); s2=st()['s']['Fighting'][0]; k(' ',300); s3=st()['s']['Fighting'][0]
chk('space/enter cycle',[s0,s1,s2,s3]==[2,0,1,2],[s0,s1,s2,s3])
k('f',400); chk('letter moves cursor',"Throwing" in dom()['row'] and st()['s']['Throwing'][0]==1,dom()['row']); chk('panel follows','Throwing' in dom()['right'],dom()['right'])
k('ff',300); chk('throwing off again',st()['s']['Throwing'][0]==0)
k('?',400); d=dom(); print(d['title'],'|',d['foot']); shot('t_help'); k('g',600); shot('t_desc'); k('{Escape}',400); k('{Escape}',400); chk('help left',st()['ask']=='',st()['ask'])
k('=',400); d=dom(); print(d['title'],'|',d['foot']); k('h',500); shot('t_target'); pg.keyboard.press('Control+a'); t('99'); k('{Enter}',500); print('err:',st()['err']); shot('t_err')
k('h',500)
if pg.evaluate("document.querySelectorAll('#ui-stack .ui-popup').length")<2: k('=',300); k('h',500)
pg.keyboard.press('Control+a'); t('12.5'); k('{Enter}',500); chk('dodging target',st()['s']['Dodging'][2]==125,st()); print(dom()['right'])
k('-',500); chk('targets cleared',all(v[2]==0 for v in st()['s'].values()),st()); print(dom()['foot'])
k('*',500); print(len(st()['s']),'skills with all'); k('*',400)
k('_',400); print(pg.evaluate("sdc_skills_last().data.enhanced")); k('_',300)
k('/',500); s=st(); print('auto',s['auto'],{n:v for n,v in s['s'].items() if v[0]}); shot('t_autoC'); k('{Tab}',400); shot('t_autoA'); print(dom()['right'][-120:]); k('/',400); chk('manual back',st()['s']['Axes'][0]==2,st())
# turn all off: refused
k('G',400); chk('solo armour',[n for n,v in st()['s'].items() if v[0]]==['Armour'],st()); k('gg',300); 
k('{Escape}',500); print('err:',(st() or {}).get('err')); shot('t_none')
for ch in 'aaccghi': k(ch,200)
print({n:v for n,v in st()['s'].items() if v[0]})
# clicks
pg.click('.sk-side .dm-tab:not(.on)'); w(300); print(dom()['view']); pg.click('.sk-side .dm-tab:not(.on)'); w(300); print(dom()['view'])
pg.hover('.dm-list .dm-row[data-sk="13"]'); w(400); chk('hover','Stealth' in dom()['row'],dom()['row'])
pg.click('.dm-list .dm-row[data-sk="13"]'); w(400); chk('click trains',st()['s']['Stealth'][0]==1); pg.click('.dm-list .dm-row[data-sk="13"]'); w(300); pg.click('.dm-list .dm-row[data-sk="13"]'); w(300); chk('click cycles off',st()['s']['Stealth'][0]==0)
pg.click('.sk-sw[data-key="*"] .dm-tab:not(.on)'); w(400); print(len(st()['s'])); k('*',300)
# hammer
for i in range(120): pg.keyboard.press('ArrowDown')
for i in range(40): pg.keyboard.press('PageDown'); pg.keyboard.press('ArrowUp')
w(600); s=st(); chk('settled',s['cur']==s['sel'],s); k('a',400); k('aa',300); print(st()['s']['Fighting'])
k('{Escape}',500); chk('closed',pg.evaluate("document.querySelectorAll('#ui-stack .ui-popup').length")==0)
k('d',800); chk('drop menu still fine',pg.evaluate("!!document.querySelector('.sdc-dm:not(.sdc-sk)')")); k('[',300); k('{ArrowDown}',300); k('{Escape}{Escape}',250)
k('m',700); print(dom()['row']); k('{Escape}',300)
