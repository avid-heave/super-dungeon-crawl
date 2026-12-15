import json, os, shutil, time
root = '/home/claude/game/crawl/Backups/Morwen'
shutil.rmtree(root, ignore_errors=True); os.makedirs(root)
src = '/home/claude/game/crawl/saves/Grimble.cs'
base = time.mktime(time.strptime('2026-12-15 21:52:10', '%Y-%m-%d %H:%M:%S'))
pts = [  # minutes before 21:52, place, xl, turn, warn, note
 (0,  'Vaults:3', 14, 24920, 'near a deep troll shaman and 2 deep trolls, health 34%, poisoned', ''),
 (5,  'Vaults:3', 14, 24680, '', ''),
 (9,  'Vaults:2', 14, 24410, '', 'got the silver rune'),
 (20, 'D:9',      14, 23300, '', 'after buying potion of experience, wand of iceblast and 2 more'),
 (21, 'D:9',      14, 23290, '', 'before buying'),
 (27, 'D:9',      14, 23050, '', 'trip from Vaults:1'),
 (34, 'Vaults:1', 14, 22760, 'near Sigmund', ''),
 (45, 'Lair:4',   13, 21900, '', 'before drinking a potion of mutation'),
 (58, 'Lair:3',   13, 21310, '', ''),
 (71, 'Temple',   12, 20400, '', 'before joining Okawaru'),
]
for m, place, xl, turn, warn, note in pts:
    t = base - m * 60
    name = time.strftime('%Y-%m-%d %H-%M-%S', time.localtime(t)) + ' %s XL%d MiFi' % (place.replace(':', '-'), xl)
    shutil.copy(src, os.path.join(root, name + '.cs'))
    lab = {'place': place, 'xl': xl, 'turn': turn, 'species': 'Minotaur', 'job': 'Fighter', 'why': 'level', 'time': int(t)}
    if warn: lab['warn'] = warn
    if note: lab['note'] = note
    json.dump(lab, open(os.path.join(root, name + '.json'), 'w'))
json.dump({'how': 'dead', 'time': int(base + 360)}, open(os.path.join(root, '.ended'), 'w'))
json.dump({'text': 'slain by a deep troll shaman on Vaults:3', 'place': 'Vaults:3', 'xl': 14, 'species': 'Minotaur',
           'job': 'Fighter', 'god': 'Okawaru', 'runes': 2, 'played': 20400, 'time': int(base + 360)},
          open(os.path.join(root, '.end.json'), 'w'))
