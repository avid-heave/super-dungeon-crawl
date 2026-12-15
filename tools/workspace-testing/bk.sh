#!/bin/bash
# list a character's backups with their labels
d=/home/claude/game/crawl/Backups/${1:-Grimble}
for j in "$d"/*.json; do [ -e "$j" ] || continue; printf '%s  ' "$(basename "$j" .json)"; python3 -c "import json,sys;l=json.load(open(sys.argv[1]));print(l.get('why'),'|',l.get('warn',''),'|',l.get('note',''))" "$j"; done
ls -a "$d" | grep -v '\.cs$\|\.json$\|^\.\.\?$'
