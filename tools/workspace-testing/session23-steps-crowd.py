import random
random.seed(11)
k('{Escape}'); wiz('G',''); wiz('l','20'); k('{Enter}{Enter}{Enter}{Enter}{Escape}',250); wiz('H')
pool=['gnoll','goblin','deep elf archer','orc wizard','deep elf knight','ogre','orc priest','naga','adder','jackal','wolf','centaur','yaktaur','deep elf annihilator','deep elf sorcerer','necromancer','wyvern','hydra','crimson imp','death yak','orc warrior','acid blob','kobold','killer bee','wight','ettin','deep troll att:friendly','ice beast','fire elemental','guardian serpent','merfolk javelineer','quasit','shadow imp','gnoll bouda']
for i in range(26):
    f=[m for m in foes()['m'] if m['att']!=1]
    while len(f)<4:
        mon(random.choice(pool)); f=f+[1]
    try: fight(1)
    except Exception as e: print('EXC',e); k('{Escape}')
T=list(turns.values())
for c in T[-5:]: print(c['text'].replace('\n',' | '))
for c in turns:
    for l in raw(c):
        pass
print(js("""()=>{const o=[];window.sdc_clog.turns().forEach(B=>B.fight&&B.rows.forEach(r=>{if(r.who==='say')o.push(r.src.map(i=>B.S[i].ch+' '+B.S[i].t).join(' '))}));return o.join('\\n')}"""))
