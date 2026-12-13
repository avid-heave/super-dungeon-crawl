# New-game portraits

The Leprechaun and Clown portraits shown beside the new-character menus
(`overlay/webserver/game_data/static/sdc_portrait_*.png`, drawn by
`portraits.js`).

In use:
- Leprechaun: hand-placed pixel art, `pix.py` (session 07).
- Clown: the original flat pixel portrait from `tools/sdc_art.py` (session 05).

`alternates/` keeps every version made, so the game can switch back:

| File | Style | Made by |
|---|---|---|
| `leprechaun_pixel_hand_placed.png` | pixel art on the 64 x 64 grid (in use) | `pix.py` |
| `clown_pixel_hand_placed.png` | the same, for the Clown | `pix.py` |
| `leprechaun_storybook_ink.png` | ink outlines and watercolour washes | `lep.py` (ink) |
| `clown_storybook_ink.png` | the same, for the Clown | `clown_ink.py` |
| `leprechaun_painted_bg2_style.png` | painted bust, candle-lit (judged uncanny) | `lep.py` (painted) |
| `leprechaun_pixel_from_render.png` | a render shrunk to pixels (judged uncanny) | `lep.py` (pixel) |
| `leprechaun_v1_flat_pixel_session05.png` | the first portrait (session 05) | `tools/sdc_art.py` |

To switch, copy a file over `sdc_portrait_leprechaun.png` or
`sdc_portrait_clown.png`. The page shows them with `image-rendering:
pixelated` (`portraits.css`); the ink and painted ones are smooth art and
need `auto` there instead.

Regenerate (needs Python with Pillow, numpy and OpenCV):

    python3 pix.py OUT          # lep_pixel2.png, clown_pixel2.png (256 px) + 64 px copies
    python3 lep.py OUT          # lep_painted.png, lep_ink.png, lep_pixel.png
    python3 clown_ink.py OUT    # clown_ink.png
