# Parked patches

Patches here are NOT applied by any build (`scripts/apply_patches.sh` only
reads `patches/*.patch`). They were built and tested, then held back by the
owner's choice.

- `wear-takeoff.patch` (session 08): one wear / take off pair for all gear.
  W and P open one menu of armour, jewellery and talismans; T and R one menu
  of everything worn, always shown even for a single item; the item screen
  says "(w)ear" / "(t)ake off" for rings and amulets too (p and r still
  work there); help, item-type list and jewellery hint reworded. The owner
  wanted to think it over. To use it, move it into `patches/` (it applies
  after every patch there as of session 08), and update the manual,
  quickstart and the SDC additions help page in the same change.
