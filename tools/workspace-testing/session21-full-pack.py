"""session21-full-pack.py NAME ITEMS.txt [-v]: play NAME (wizard mode) over a plain
connection, pick up every item in the list and stop at the first message that is
not valid UTF-8, which is what makes a browser drop the connection (1.6.2).
The game up to 1.6.1 fails at the 38th potion/scroll/evocable stack."""
import sys,time,json,socket,struct,urllib.parse
sys.path.insert(0,'/home/claude/super-dungeon-crawl/macos')
import test_e2e as t
name=sys.argv[1]; items=[i.strip() for i in open(sys.argv[2]) if i.strip()]
u=urllib.parse.urlparse(open('/home/claude/server.log').readline().strip())
ws=t.WS(u.port,urllib.parse.parse_qs(u.query)['k'][0])
inv={}; evo=None; bad=[]; log=[]
def drain(sec):
    global evo
    end=time.time()+sec
    while True:
        try:
            left=end-time.time()
            if left<=0: return
            ws.sock.settimeout(left)
            b0,b1=ws._recv(2); n=b1&0x7f
            if n==126:n=struct.unpack('>H',ws._recv(2))[0]
            elif n==127:n=struct.unpack('>Q',ws._recv(8))[0]
            p=ws._recv(n)
        except socket.timeout: return
        try: s=p.decode('utf-8')
        except UnicodeDecodeError as e:
            bad.append((str(e),p[max(0,e.start-60):e.start+60])); s=p.decode('utf-8','replace')
        for m in t.messages(s):
            if m.get('msg')=='player':
                for k,v in (m.get('inv') or {}).items(): inv.setdefault(int(k),{}).update(v)
                if 'evokables' in m: evo=m['evokables']
            if m.get('msg')=='msgs':
                for x in m.get('messages') or []: log.append(x.get('text',''))
ws.send({"msg":"play","game_id":"normal~"+name}); drain(4)
def say(x): ws.send({"msg":"input","text":x})
def key(c): ws.send({"msg":"key","keycode":c})
for it in items:
    say("&"); drain(.08); say("%"); drain(.12); say(it+"\r"); drain(.15); say("g"); drain(.2)
    st=[i for i in inv if i>=52 and inv[i].get('quantity')]
    if bad: print("BAD after",it,"| stacks",len(st),"|",bad[0]); break
    nl=[i for i in st]; 
    if '-v' in sys.argv: print(it,len(st),max(st or [0]),log[-1:])
print("stacks",len([i for i in inv if i>=52 and inv[i].get('quantity')]),"top slot",max([i for i in inv if inv[i].get('quantity')]),"bad messages",len(bad))
print("evocables",[(e['key'],[hex(ord(c)) for c in e['key']],e['name']) for e in (evo or [])])
print(log[-3:])
ws.close()
