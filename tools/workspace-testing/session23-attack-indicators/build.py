"""build.py OUT.html: the page comparing attack indicators. room.png and sprites.json are
pictures from the real game (record.py); the fight is arranged in page.html."""
import sys, json, base64
d=json.load(open('sprites.json')); d.pop('at',None); d.pop('ettin',None)
d['room']='data:image/png;base64,'+base64.b64encode(open('room.png','rb').read()).decode()
h=open('page.html').read().replace('/*DATA*/',json.dumps(d,separators=(',',':')))
open(sys.argv[1],'w').write(h); print(len(h))
