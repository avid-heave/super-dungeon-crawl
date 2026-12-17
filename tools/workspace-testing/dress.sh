# dress.sh NAME: give a fresh wizard-mode Fighter a full set (helmet d, cloak e,
# gloves f, boots g, amulet h, rings i j; war axe k and a spare ring l)
D=/home/claude/super-dungeon-crawl/tools/workspace-testing/drive.py
export GAME=normal~$1
steps=('k:{Escape}')
for it in "helmet" "cloak" "pair of gloves" "pair of boots" "amulet of regeneration" "ring of protection from fire" "ring of strength plus:3" "war axe" "ring of poison resistance"; do
  steps+=('k:&%' 'w:500' "t:$it" 'k:{Enter}' 'w:500' 'k:g' 'w:500' 'k:{Escape}')
done
steps+=('js:Object.values(require.s.contexts._.defined["game-local/player"].inv).filter(i=>i.name).map(i=>String.fromCharCode(i.letter)+"="+i.name).join(" | ")')
out=$(python3 $D "${steps[@]}" 2>&1 | tail -2 | head -1); echo "$out"
# the game sometimes makes a barding for "pair of boots": swap it
for try in 1 2 3; do
  echo "$out" | grep -q "g=+[0-9]* barding" || break
  out=$(python3 $D 'k:d' 'w:400' 'k:g' 'k:{Enter}' 'w:800' 'k:&%' 'w:500' 't:pair of boots' 'k:{Enter}' 'w:600' 'k:g' 'w:700' \
    'js:Array.from(document.querySelectorAll(".menu li")).map(e=>e.innerText).join(" | ")' 2>&1 | tail -2 | head -1)
  echo "pickup menu: $out"
  if echo "$out" | grep -q "pair of boots"; then
     k=$(echo "$out" | grep -o "[a-z] - a +[0-9]* pair of boots" | head -1 | cut -c1)
     python3 $D "k:$k" 'k:{Enter}' 'w:800' >/dev/null 2>&1
  else
     python3 $D 'k:{Escape}' >/dev/null 2>&1
  fi
  out=$(python3 $D 'js:Object.values(require.s.contexts._.defined["game-local/player"].inv).filter(i=>i.name).map(i=>String.fromCharCode(i.letter)+"="+i.name).join(" | ")' 2>&1 | tail -2 | head -1)
  echo "$out"
done
python3 $D 'k:Wd' 'w:1500' 'k:We' 'w:1500' 'k:Wf' 'w:1500' 'k:Wg' 'w:1500' 'k:Ph' 'w:900' 'k:Pi' 'w:900' 'k:Pj' 'w:900' 'm' 2>&1 | tail -4
