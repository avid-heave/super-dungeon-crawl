D=/home/claude/super-dungeon-crawl/tools/workspace-testing/drive.py
export GAME=normal~Hoard
steps=('k:{Escape}')
for it in "great sword ego:freezing plus:2" "whip ego:distortion plus:9" "whip ego:chaos plus:7" "trident plus:4" "triple crossbow plus:9" "partisan plus:1" "battleaxe plus:3" "mace ego:flaming plus:5" "quarterstaff plus:6" "arbalest plus:3" "scimitar ego:chaos plus:6" "lajatang plus:4" "dagger ego:pain plus:2" "10 datura-tipped dart" "8 curare-tipped dart" "throwing net" "25 poisoned dart" "cloak ego:corrosion_resistance plus:2" "pair of gloves plus:2" "pair of boots plus:2" "tower shield ego:positive_energy plus:3" "hat ego:intelligence plus:2" "orb ego:mayhem" "kite shield ego:reflection plus:2" "randart pearl dragon scales" "randart amulet" "randart ring" "randart ring" "randart ring" "ring of fire" "ring of ice" "ring of poison resistance"; do
  steps+=('k:&%' 'w:350' "t:$it" 'k:{Enter}' 'w:400' 'k:g' 'w:400' 'k:{Escape}')
done
steps+=('js:Object.values(require.s.contexts._.defined["game-local/player"].inv).filter(i=>i.name).map(i=>String.fromCharCode(i.letter)+"="+i.name).join(" | ")' 'k:{Control+s}' 'w:2500')
python3 $D "${steps[@]}" 2>&1 | tail -3
# second half: jewellery and armour, put on
steps=('k:{Escape}' )
for it in "ring of protection from fire" "ring of protection from cold" "ring of magical power" "ring of willpower" "ring of slaying plus:4" "ring of see invisible" "amulet of regeneration" "amulet of reflection" "poisoned dart q:25" "curare dart q:8" "boomerang q:9" "helmet plus:2" "leather armour ego:rampaging" "fire dragon scales" "plate armour plus:3" "buckler plus:4"; do
  steps+=('k:&%' 'w:350' "t:$it" 'k:{Enter}' 'w:500' 'k:g' 'w:500' 'k:{Escape}')
done
steps+=('k:Wr' 'w:1200' 'k:Ws' 'w:1200' 'k:Wt' 'w:1200' 'k:Wv' 'w:1200' 'k:Wy' 'w:2500' 'k:Pz' 'w:900'
 'js:Object.values(require.s.contexts._.defined["game-local/player"].inv).filter(i=>i.name).map(i=>String.fromCharCode(i.letter)+"="+i.name).join(" | ")' 'm' 'k:{Control+s}' 'w:2500')
python3 $D "${steps[@]}" 2>&1 | tail -10
