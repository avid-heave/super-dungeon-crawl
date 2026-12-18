#!/bin/bash
# mac.18 Worn page checks (session 12)
cd /home/claude
D=/home/claude/super-dungeon-crawl/tools/workspace-testing/drive.py
pkill sdc-headless
sleep 1
cp crawl/crawl-ref/source/crawl game/bin/crawl
nohup ./sdc-headless game > server.log 2>&1 &
sleep 2
STATE='js:(function(){var v=document.querySelector(".sdc-worn");return v?(v.className+" | sel: "+((v.querySelector(".wp-sel-body")||{}).innerText||"").replace(/\n/g," / ").replace(/\.{3,}/g," ")):"no view"})()'
GAME=normal~Aldric python3 "$D" 'k:{Escape}' 'k:i' 'w:1000' 'k:{ArrowDown}' 'w:400' "$STATE" 's:m18_sword' \
  'k:{ArrowDown}' 'w:400' "$STATE" 's:m18_buckler' \
  'k:{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}' 'w:400' "$STATE" 's:m18_axe' \
  'k:1' 'w:300' "$STATE" 's:m18_fold1' 'k:2' 'w:300' "$STATE" 's:m18_fold12' \
  'k:{Escape}' 'w:300' 'k:i' 'w:1000' "$STATE" 'k:1' 'k:2' 'w:300' "$STATE" \
  'k:3' 'w:500' "$STATE" 's:m18_box' 'k:{ArrowDown}' 'w:300' 's:m18_box_sword' 'k:3' 'w:500' "$STATE" \
  'k:{Escape}' 'm' 'k:{Control+s}' 'w:1500' 2>&1 | tail -14
