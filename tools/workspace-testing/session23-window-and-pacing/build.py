"""build.py FULL_HUD.png OUT.html: the page with the floating log window and fights
shown step by step. recording.json is a real fight (record.py); the picture is the game
without monsters, taken in a window 185 px taller than it shows."""
import sys, json, re, io, base64
from PIL import Image
d=json.load(open('recording.json')); im=Image.open(sys.argv[1]).convert('RGB')
def url(i,**k):
    b=io.BytesIO(); i.save(b,'PNG',optimize=True); return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
hud=im.crop((1085,9,1368,165)); bar=im.crop((636,802,740,853)); mini=im.crop((9,9,251,196))
hud.paste((8,6,2),(32,26,280,53))
m=im.copy()
for r in ((0,0,262,210),(1060,0,1400,200),(630,795,745,860),(0,840,1400,1045)): m.paste((0,0,0),r)
m=m.crop((540,130,1100,720))           # everything that isn't black
IM=[]; 
def key(u):
    if u not in IM: IM.append(u)
    return IM.index(u)
def small(h): return re.sub(r'src="(data:[^"]+)"',lambda q:'data-i="%d"'%key(q.group(1)),h)
turns={r['turn']:r for r in d['rows']}; ts=[r['turn'] for r in d['rows']]; old=[]; play=[]; n=0
for b in d['blocks']:
    if not b['fight']: old.append({'line':small(b['kids'][0])}); continue
    top=[i for i,k in enumerate(b['kids']) if 'cl-top' in k][0]
    t=int(re.search(r'Turn (\d+)',b['kids'][top]).group(1))
    if t not in turns or t<206: continue
    r=turns[t]
    rows=b['kids'][top+1:]; assert len(rows)==len(r['rows']),(t,len(rows),len(r['rows']))
    B={'turn':t,'taken':r['taken'],'dealt':r['dealt'],'lead':[small(k) for k in b['kids'][:top]],'rows':[small(k) for k in rows]}
    if t<210: old.append(B); continue
    a=[]
    for q in r['rows']:
        h=(q['hits'] or [{}])[0]
        a.append({'w':q['who'],'id':q['id'],'t':q['t'],'a':q['a'],'n':h.get('n',0),'how':h.get('how',''),'k':q.get('killed') or 0})
    B['act']=a; play.append(B)
old=[o for o in old if 'line' not in o]
S=[{'hp':s['hp'],'mons':[{'id':q['id'],'name':q['name'],'x':q['x']-688,'y':q['y']-432,'i':key(q['pic'])} for q in s['mons']]} for s in d['snaps'] if s['turn']>=210]
data={'old':old,'play':play,'snaps':S,'max':216,'img':IM,'map':url(m),'hud':url(hud),'bar':url(bar),'mini':url(mini)}
css=open('../../../overlay/webserver/game_data/static/combatlog.css').read()
css='\n'.join(re.findall(r'(?:^|\n)(\.sdc-clg [^{]+\{[^}]*\})',css))
h=open('page.html').read().replace('/*LOGCSS*/',css).replace('/*DATA*/',json.dumps(data,separators=(',',':')).replace('</','<\\/'))
open(sys.argv[2],'w').write(h); print(len(h),len(IM),[len(b['rows']) for b in play])
