exec(open('/home/claude/super-dungeon-crawl/tools/workspace-testing/session19-lib.py').read())
def step(n,ms=350,c=None):
    w(ms); p=popt(); print(n,'->',{a:b for a,b in p.items() if b and a!='last'}); 
    if c: crop(c,300,0,800,600)
wiz('G',''); wiz('H')
k('&W',500); msgs(2); t('trog'); k('{Enter}',300); step('wrath',200,'e_wrath'); msgs(4); k('{Enter}{Enter}{Escape}'); w(2500); wiz('G','')
k('&&',300); k('{Escape}{Escape}')
# log-line rules, with the game's exact lines
for n,s in (('portal','There is an entrance to a sewer on this level. Hurry and find it before the portal rusts away!'),
 ('gaunt','Hark! There is a gateway to a gauntlet on this level. Find the entrance quickly before the gate is sealed!'),
 ('baz','An interdimensional caravan has stopped on this level and set up a bazaar. Hurry and find its entrance before they move on!'),
 ('final','You hear the drain falling apart.'),
 ('zot','Zot draws nearer. Dive deeper or flee this branch before you suffer!'),
 ('alarm','With a horrendous wail, an alarm goes off!'),
 ('saved','The Shining One protects you from harm!'),('gift','Okawaru grants you a gift!'),
 ('ash','Ashenzari invites you to chain yourself with knowledge of weapons.'),
 ('guilt','You feel guilty.'),('lib','You add the spells Fireball, Airstrike and Olgreb\'s Toxic Radiance to your library.'),
 ('lost','You can no longer call upon Trog to send allies.'),('exp','Partly explored, can\'t reach some items.'),('gold','You now have enough gold to buy a potion of haste on D:4.')):
    pg.evaluate("s=>sdc_events_line(s)",s); step(n,350,'e_r_'+n); w(2300)
for x in ('bane','penance','wrath'):
    pg.evaluate("x=>sdc_events_test(x)",x); step(x,350,'e_r_'+x); w(2300)
