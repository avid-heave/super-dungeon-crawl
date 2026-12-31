# Puts the playable page together in OUT (default /home/claude/godpage):
#   python3 build.py [OUT] [mosaic | glass]     (the later pages) needs crawl's source in /home/claude/crawl
import base64, os, shutil, sys
here = os.path.dirname(os.path.abspath(__file__)); old = here + '/../session19-portal-mockups/'
stat = here + '/../../../overlay/webserver/game_data/static/'
alt = '/home/claude/crawl/crawl-ref/source/rltiles/dngn/altars/'
out = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/godpage'; os.makedirs(out, exist_ok=True)
rd = lambda p: open(p, encoding='utf-8').read()
tiles = {'okawaru': 'okawaru', 'trog': 'trog', 'tso': 'shining_one', 'kiku': 'kikubaaqudgha', 'ely': 'elyvilon'}
t = 'SDCG.tiles={' + ','.join('%s:"data:image/png;base64,%s"' % (k, base64.b64encode(open(alt + v + '.png', 'rb').read()).decode()) for k, v in tiles.items()) + '};\n'
# the game's own card code, with stand-ins for what it asks of the page
shim = '''window.SDCKIT={still:false,reduced:function(){return this.still},now:function(){return performance.now()},anim:function(e,k,o){return e.animate(k,o)},view_rect:function(){return {width:1376,height:672}}};
window.define=function(d,f){window.SDCGC=f(window.SDCKIT)};\n'''
js = rd(old + 'core.js') + rd(here + '/gods.js') + t + shim + rd(stat + 'glyphcard.js') + 'delete window.define;\n' + ''.join(rd(here + '/s%d.js' % i) for i in range(1, 8))
later = sys.argv[2] if len(sys.argv) > 2 else ''
if later: js += rd(here + '/%s.js' % later)
open(out + '/mock.js', 'w', encoding='utf-8').write(js)
shutil.copy(here + '/%s.src.html' % (later or 'index'), out + '/index.html'); shutil.copy(old + 'fonts.css', out); shutil.copy(stat + 'glyphcard.css', out)
for f in ('map', 'hudl', 'hudr', 'hudb'): shutil.copy(old + f + '.png', out)
