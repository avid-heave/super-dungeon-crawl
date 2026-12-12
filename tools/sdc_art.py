"""Super Dungeon Crawl: pixel art for the Clown and the Leprechaun.

Writes 32x32 tiles into a crawl checkout's rltiles/ and two large
portraits into an output folder.

    python3 sdc_art.py RLTILES_DIR PORTRAIT_DIR

Character layers start from Stone Soup's own CC0 tiles (so they line up with
armour and helmets) and are recoloured / drawn over; everything else is drawn
from scratch here.
"""
import math
import os
import sys

from PIL import Image, ImageDraw

RL = sys.argv[1]
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)

T = (0, 0, 0, 0)
K = (12, 10, 16, 255)          # outline


def C(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def load(rel):
    return Image.open(os.path.join(RL, rel)).convert('RGBA')


def save(img, rel):
    p = os.path.join(RL, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    img.save(p)


def new(w=32, h=32):
    return Image.new('RGBA', (w, h), T)


def outline(img, col=K, diag=False):
    """1px outline round every opaque pixel."""
    w, h = img.size
    src = img.load()
    out = img.copy()
    o = out.load()
    nb = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    if diag:
        nb += [(1, 1), (1, -1), (-1, 1), (-1, -1)]
    for y in range(h):
        for x in range(w):
            if src[x, y][3]:
                continue
            for dx, dy in nb:
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and 0 <= yy < h and src[xx, yy][3] > 0 \
                        and src[xx, yy] != col:
                    o[x, y] = col
                    break
    return out


def lum(c):
    return (c[0] * 30 + c[1] * 59 + c[2] * 11) / 100


def shade(base, f):
    """f in 0..2: 0 dark, 1 base, 2 light."""
    r, g, b = base[:3]
    if f < 1:
        return (int(r * (0.35 + 0.65 * f)), int(g * (0.35 + 0.65 * f)),
                int(b * (0.35 + 0.65 * f)), 255)
    t = f - 1
    return (int(r + (255 - r) * t * 0.6), int(g + (255 - g) * t * 0.6),
            int(b + (255 - b) * t * 0.6), 255)


def put(img, pts, col):
    px = img.load()
    for x, y in pts:
        if 0 <= x < img.width and 0 <= y < img.height:
            px[x, y] = col


def grid(img, rows, pal, ox=0, oy=0):
    """Paint a character grid; '.' or ' ' is transparent."""
    px = img.load()
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in '. ':
                continue
            xx, yy = ox + x, oy + y
            if 0 <= xx < img.width and 0 <= yy < img.height:
                px[xx, yy] = pal[ch]


def disc(d, cx, cy, r, col):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)


def recolour(img, fn):
    out = img.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            c = px[x, y]
            if c[3]:
                px[x, y] = fn(x, y, c)
    return out


def comp(*layers):
    out = new(layers[0].width, layers[0].height)
    for l in layers:
        out.alpha_composite(l)
    return out


# ---------------------------------------------------------------------------
# palette

RED = C('e8262c'); RED_L = C('ff6a5a'); RED_D = C('8e1018')
ORANGE = C('ff8a1c'); GINGER = C('e0641c'); GINGER_D = C('8c3510')
GINGER_L = C('ffa24a')
YELLOW = C('ffd83a'); YELLOW_D = C('c98f12'); YELLOW_L = C('fff3a0')
GOLD = C('f5c518'); GOLD_D = C('a8760c'); GOLD_L = C('fff1a8')
GREEN = C('2cb24a'); GREEN_D = C('136a2a'); GREEN_L = C('7de38c')
LGREEN = C('9cf05a')
BLUE = C('2f8df0'); BLUE_D = C('17428f'); CYAN = C('3fd6f0')
PINK = C('ff5fb8'); PINK_D = C('b02a7e'); PINK_L = C('ffb3e0')
PURPLE = C('8a3cf0'); PURPLE_D = C('4a1a8f')
WHITE = C('ffffff'); CREAM = C('fff6e0'); GREY = C('9aa0aa'); GREY_D = C('4e5260')
SKIN = C('ffd2b0'); SKIN_D = C('d89a7a'); ROSY = C('ff8a8a')
BROWN = C('8a5a2a'); BROWN_D = C('4a2e14'); TAN = C('e0a860')
BG = C('15121c')

# ---------------------------------------------------------------------------
# 1. Leprechaun base (from the human base): rosier skin, pointed ears,
#    green shorts.

def lep_base(src):
    b = load('player/base/%s.png' % src)

    def fn(x, y, c):
        r, g, bl, a = c
        if abs(r - g) < 18 and abs(g - bl) < 18 and lum(c) > 70:   # grey pants
            return shade(GREEN, 0.5 + lum(c) / 160)
        if lum(c) < 60:
            return c
        # skin: a touch pinker
        return (min(255, r + 8), max(0, g - 6), max(0, bl - 4), a)

    b = recolour(b, fn)
    px = b.load()
    # pointed ears either side of the head
    for (x, y, col) in [(12, 4, SKIN_D), (12, 5, SKIN), (11, 3, K), (12, 3, K),
                        (11, 4, K), (11, 5, K), (12, 6, K),
                        (19, 4, SKIN_D), (19, 5, SKIN), (20, 3, K), (19, 3, K),
                        (20, 4, K), (20, 5, K), (19, 6, K)]:
        px[x, y] = col
    # rosy cheeks
    px[14, 6] = ROSY
    px[17, 6] = ROSY
    return b


save(lep_base('human_m'), 'player/base/leprechaun_m.png')
save(lep_base('human_f'), 'player/base/leprechaun_f.png')

# ---------------------------------------------------------------------------
# 2. Leprechaun hat (hair layer) and beard

hat = new()
grid(hat, [
    "....KKKKKK....",
    "....KGGGLK....",
    "....KGGGLK....",
    "....KBBYBK....",
    "..KKKGGGGKKK..",
    "..KDDDDDDDDK..",
    "...KHK..KHK...",
    "...KHK..KHK...",
    "....K....K....",
], {'K': K, 'G': GREEN, 'L': GREEN_L, 'D': GREEN_D, 'B': K, 'Y': GOLD,
    'H': GINGER}, ox=9, oy=-1)
save(hat, 'player/hair/leprechaun_hat.png')

beard = new()
grid(beard, [
    "K....K",
    "HK..KH",
    "HHHHHH",
    "KHLLHK",
    ".KHHK.",
    "..KK..",
], {'K': K, 'H': GINGER, 'L': GINGER_L}, ox=13, oy=5)
# keep the mouth showing
beard.putpixel((15, 7), T)
beard.putpixel((16, 7), T)
save(beard, 'player/beard/leprechaun.png')

# ---------------------------------------------------------------------------
# 3. Leprechaun coat (body, used for the species icon and the monster)

robe = load('player/body/robe_red.png')


def coat_fn(x, y, c):
    r, g, b, a = c
    if g > 150 and b < 100:                    # the yellow belt -> gold buckle
        return GOLD
    v = max(r, g, b)
    if v < 40:
        return c
    f = v / 170
    col = GREEN if y < 21 else GREEN_D
    return shade(col, min(1.8, f))


coat = recolour(robe, coat_fn)
# cut the robe to a coat: legs show below row 24
px = coat.load()
for y in range(25, 32):
    for x in range(32):
        if px[x, y][3] and px[x, y] != K:
            px[x, y] = T
coat = outline(coat)
put(coat, [(15, 12), (15, 15)], GOLD)
save(coat, 'player/body/leprechaun_coat.png')

# ---------------------------------------------------------------------------
# 4. Clown suit (body) and item tile: two-tone motley with polka dots,
#    a white ruff and pompom buttons.

def motley(x, y, c, split=16, dots=True, ruff_rows=()):
    r, g, b, a = c
    v = max(r, g, b)
    if v < 40:
        return c
    f = v / 170
    if y in ruff_rows:
        return WHITE if (x + y) % 2 else CREAM
    left = x < split
    base = PINK if left else BLUE
    col = shade(base, min(1.7, 0.55 + f))
    if dots and (x % 4 == (1 if left else 3)) and (y % 4 == (2 if left else 0)):
        col = YELLOW if left else WHITE
    return col


suit = recolour(robe, lambda x, y, c: motley(x, y, c, ruff_rows=(9, 10)))
# pompom buttons down the middle
put(suit, [(15, 13), (16, 13)], RED)
put(suit, [(15, 17), (16, 17)], YELLOW)
put(suit, [(15, 21), (16, 21)], LGREEN)
save(suit, 'player/body/clown_suit.png')

robe_item = load('item/armour/robe1.png')


def item_motley(x, y, c):
    if lum(c) < 40:
        return c
    left = x < 16
    base = PINK if left else BLUE
    f = lum(c) / 110
    col = shade(base, min(1.7, 0.5 + f))
    if x % 4 == 1 and y % 4 == 2:
        col = YELLOW if left else WHITE
    if y <= 3:
        col = WHITE if (x + y) % 2 else CREAM
    return col


suit_item = recolour(robe_item, item_motley)
for yy, colr in [(9, RED), (14, YELLOW), (19, LGREEN)]:
    put(suit_item, [(15, yy), (16, yy), (15, yy + 1), (16, yy + 1)], colr)
save(suit_item, 'item/armour/artefact/urand_clown_suit.png')

# ---------------------------------------------------------------------------
# 5. Clown shoes (boots) and wig (hair layer, with the red nose)

shoes = new()
d = ImageDraw.Draw(shoes)
d.ellipse([3, 27, 13, 31], fill=RED)
d.ellipse([18, 27, 28, 31], fill=RED)
put(shoes, [(5, 28), (6, 28), (20, 28), (21, 28)], RED_L)
put(shoes, [(11, 26), (12, 26), (19, 26), (20, 26)], YELLOW)   # laces
shoes = outline(shoes)
save(shoes, 'player/boots/clown_shoes.png')

wig = new()
d = ImageDraw.Draw(wig)
for cx, cy in [(11, 4), (10, 7), (20, 4), (21, 7)]:
    disc(d, cx, cy, 2, ORANGE)
put(wig, [(10, 3), (9, 6), (19, 3), (20, 6)], C('ffc070'))
put(wig, [(14, 2), (17, 2)], ORANGE)
wig = outline(wig)
put(wig, [(15, 6), (16, 6)], RED)                 # the nose
put(wig, [(15, 5)], RED_L)
save(wig, 'player/hair/clown_wig.png')

# ---------------------------------------------------------------------------
# 6. Rubber chicken: held (hand1) and item tile

def chicken(img, ox, oy, s=1, angle=0):
    """A rubber chicken hanging head-down by its feet, scale s."""
    d = ImageDraw.Draw(img)
    pal = {'Y': YELLOW, 'L': YELLOW_L, 'D': YELLOW_D, 'R': RED, 'O': ORANGE,
           'K': K, 'W': WHITE}
    rows = [
        "...OO.....",
        "...OO.....",
        "..OOOO....",
        "...YY.....",
        "..YYYY....",
        ".YLYYYD...",
        ".YLYYYYD..",
        "YLYYYYYD..",
        "YLYYYYYD..",
        ".YYYYYD...",
        "..YYYD....",
        "...YY.....",
        "...YY.....",
        "...YY.....",
        "..YYYY....",
        ".YWKYYR...",
        ".YYYYYRR..",
        "..OOO.R...",
        "...O......",
    ]
    if s == 1:
        grid(img, rows, pal, ox, oy)
    else:
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch in '. ':
                    continue
                d.rectangle([ox + x * s, oy + y * s, ox + x * s + s - 1,
                             oy + y * s + s - 1], fill=pal[ch])


held = new()
chicken(held, 2, 2)
held = outline(held)
save(held, 'player/hand1/artefact/rubber_chicken.png')

item = new(16, 32)
chicken(item, 3, 6)
item = item.rotate(0)
big = new()
# item tile: the chicken at an angle, drawn a bit larger
tmp = new(20, 20)
chicken(tmp, 5, 0)
tmp = tmp.resize((30, 30), Image.NEAREST).rotate(-35, resample=Image.NEAREST,
                                                    expand=False)
big.alpha_composite(tmp, (1, 1))
big = outline(big)
save(big, 'item/weapon/artefact/urand_rubber_chicken.png')

# ---------------------------------------------------------------------------
# 7. Monsters: clown and leprechaun as composites, the clown car drawn.

human = load('player/base/human_m.png')


def face_paint(x, y, c):
    if 3 <= y <= 7 and 14 <= x <= 17 and lum(c) > 80:
        return WHITE
    return c


clown_face = recolour(human, face_paint)
put(clown_face, [(15, 7), (16, 7)], RED)          # big smile
put(clown_face, [(14, 6), (17, 6)], RED_L)
put(clown_face, [(14, 4), (17, 4)], BLUE)         # diamond eyes
clown_mon = comp(clown_face, shoes, suit, wig, held)
save(clown_mon, 'mon/sdc/clown.png')

lep_m = load('player/base/leprechaun_m.png')
pot = new()
d = ImageDraw.Draw(pot)
d.rectangle([23, 15, 28, 20], fill=K)
d.rectangle([24, 16, 27, 19], fill=GREY_D)
put(pot, [(24, 15), (25, 14), (26, 15), (27, 14), (25, 15)], GOLD)
pot = outline(pot)
lep_mon = comp(lep_m, coat, beard, hat, pot)
save(lep_mon, 'mon/sdc/leprechaun.png')

car = new()
d = ImageDraw.Draw(car)
d.rounded_rectangle([2, 15, 29, 25], radius=4, fill=RED)
d.rounded_rectangle([8, 8, 22, 17], radius=3, fill=RED)
d.rectangle([10, 10, 20, 15], fill=CYAN)
# clown in the window
disc(d, 15, 12, 2, WHITE)
put(car, [(12, 11), (12, 12), (18, 11), (18, 12)], ORANGE)
put(car, [(15, 12)], RED)
# wheels
for wx in (8, 23):
    disc(d, wx, 26, 4, K)
    disc(d, wx, 26, 2, GREY)
    put(car, [(wx, 26)], YELLOW)
put(car, [(28, 18), (28, 19)], YELLOW)            # headlight
put(car, [(3, 17), (4, 17), (5, 17)], RED_L)      # shine
put(car, [(9, 9), (10, 9)], RED_L)
# polka dots
put(car, [(6, 20), (13, 21), (19, 20), (25, 21)], YELLOW)
car = outline(car)
# horn
grid(car, ["KK.", "KYYK", "KK."], {'K': K, 'Y': YELLOW}, ox=26, oy=10)
save(car, 'mon/sdc/clown_car.png')

# ---------------------------------------------------------------------------
# 8. Banana peel trap

peel = new()
d = ImageDraw.Draw(peel)
d.polygon([(16, 17), (5, 12), (7, 15), (14, 19)], fill=YELLOW)
d.polygon([(16, 17), (27, 12), (25, 15), (18, 19)], fill=YELLOW)
d.polygon([(16, 17), (12, 26), (15, 25), (17, 19)], fill=YELLOW)
d.polygon([(16, 17), (22, 25), (19, 25), (16, 19)], fill=YELLOW_D)
put(peel, [(5, 12), (27, 12), (12, 26), (22, 25)], BROWN)
disc(d, 16, 16, 2, YELLOW_L)
put(peel, [(16, 13), (16, 14)], BROWN_D)          # stem
put(peel, [(8, 14), (24, 14), (14, 22)], CREAM)
peel = outline(peel)
save(peel, 'dngn/traps/banana_peel.png')

# ---------------------------------------------------------------------------
# 9. Clown background icon (white glyph; the menu tints it)

gl = new()
d = ImageDraw.Draw(gl)
W = (255, 255, 255, 255)
d.ellipse([8, 7, 24, 25], outline=W, width=2)
disc(d, 6, 11, 3, W)
disc(d, 26, 11, 3, W)
disc(d, 16, 17, 3, W)                              # nose
d.arc([10, 14, 22, 24], 20, 160, fill=W, width=2)  # smile
put(gl, [(12, 12), (13, 13), (13, 12), (12, 13), (19, 12), (20, 13),
         (20, 12), (19, 13)], W)                   # eyes
d.polygon([(11, 7), (16, 0), (21, 7)], fill=W)     # little hat
save(gl, 'gui/backgrounds/Cl.png')

# ---------------------------------------------------------------------------
# 10. Ability icons, in the frame the other ability icons use

frame_src = load('gui/abilities/hop.png')
ring = frame_src.getpixel((10, 1))
inner = frame_src.getpixel((15, 3))


def frame():
    f = frame_src.copy()
    px = f.load()
    for y in range(32):
        for x in range(32):
            c = px[x, y]
            if c[3] and c != ring:
                px[x, y] = inner
    return f


def icon(name, draw):
    art = new()
    draw(art, ImageDraw.Draw(art))
    art = outline(art)
    f = frame()
    # clip art to the inside of the frame
    m = f.load()
    a = art.load()
    for y in range(32):
        for x in range(32):
            if m[x, y] != inner:
                a[x, y] = T
    f.alpha_composite(art)
    save(f, 'gui/abilities/%s.png' % name)
    return f


def honk(img, d):
    disc(d, 15, 17, 7, RED)
    disc(d, 13, 15, 2, RED_L)
    put(img, [(12, 14)], WHITE)
    for i, (x, y) in enumerate([(5, 7), (8, 5), (22, 5), (25, 7)]):
        put(img, [(x, y), (x + (1 if x < 16 else -1), y + 1)], YELLOW)
    put(img, [(4, 12), (5, 12), (26, 12), (27, 12)], YELLOW)


def pie(img, d):
    d.polygon([(5, 18), (26, 18), (23, 25), (8, 25)], fill=TAN)
    d.line([(6, 20), (25, 20)], fill=BROWN, width=1)
    d.ellipse([5, 11, 26, 20], fill=CREAM)
    d.ellipse([8, 9, 23, 16], fill=WHITE)
    disc(d, 16, 9, 2, RED)
    put(img, [(15, 8)], RED_L)
    put(img, [(17, 6), (18, 5)], GREEN_D)
    for x in (9, 14, 19, 23):
        put(img, [(x, 19), (x, 20)], CREAM)


def flower(img, d):
    for a in range(0, 360, 60):
        cx = 12 + round(4 * math.cos(math.radians(a)))
        cy = 15 + round(4 * math.sin(math.radians(a)))
        disc(d, cx, cy, 2, WHITE)
    disc(d, 12, 15, 2, YELLOW)
    d.line([(12, 20), (12, 27)], fill=GREEN, width=2)
    put(img, [(13, 23), (14, 22), (15, 22)], GREEN_L)
    for x, y in [(19, 10), (22, 8), (25, 6), (21, 13), (25, 12)]:
        put(img, [(x, y), (x, y + 1), (x + 1, y)], CYAN)


def banana(img, d):
    d.polygon([(16, 15), (6, 10), (8, 14), (14, 18)], fill=YELLOW)
    d.polygon([(16, 15), (26, 10), (24, 14), (18, 18)], fill=YELLOW)
    d.polygon([(16, 15), (11, 25), (14, 24), (17, 18)], fill=YELLOW)
    d.polygon([(16, 15), (22, 24), (19, 24), (16, 18)], fill=YELLOW_D)
    disc(d, 16, 14, 2, YELLOW_L)
    put(img, [(16, 10), (16, 11), (16, 12)], BROWN_D)
    put(img, [(6, 10), (26, 10), (11, 25), (22, 24)], BROWN)


def juggle(img, d):
    d.arc([5, 6, 27, 30], 200, 340, fill=GREY, width=1)
    disc(d, 7, 18, 3, RED)
    disc(d, 16, 8, 3, LGREEN)
    disc(d, 25, 18, 3, BLUE)
    for x, y in [(6, 17), (15, 7), (24, 17)]:
        put(img, [(x, y)], WHITE)


def cotton(img, d):
    d.line([(16, 18), (16, 28)], fill=CREAM, width=2)
    for cx, cy, r in [(13, 12, 5), (19, 11, 5), (16, 8, 5), (16, 14, 4)]:
        disc(d, cx, cy, r, PINK)
    for cx, cy in [(12, 9), (18, 7), (20, 12), (14, 14)]:
        disc(d, cx, cy, 1, PINK_L)
    put(img, [(10, 13), (21, 9)], PINK_D)


def whoopee(img, d):
    d.ellipse([5, 15, 23, 26], fill=PINK)
    d.ellipse([8, 16, 20, 22], fill=PINK_L)
    d.polygon([(21, 20), (26, 18), (26, 23)], fill=PINK_D)
    for x, y in [(25, 11), (27, 14), (22, 9)]:
        put(img, [(x, y), (x + 1, y - 1)], LGREEN)
    put(img, [(19, 12), (20, 11)], LGREEN)


def car_icon(img, d):
    d.rounded_rectangle([4, 15, 27, 23], radius=3, fill=RED)
    d.rounded_rectangle([9, 9, 21, 16], radius=3, fill=RED)
    d.rectangle([11, 11, 19, 15], fill=CYAN)
    disc(d, 15, 13, 1, WHITE)
    put(img, [(15, 13)], RED)
    put(img, [(12, 12), (18, 12)], ORANGE)
    for wx in (9, 22):
        disc(d, wx, 24, 3, K)
        put(img, [(wx, 24)], GREY)
    put(img, [(26, 18)], YELLOW)


def coin(d, cx, cy, r=3):
    disc(d, cx, cy, r, GOLD)
    disc(d, cx - 1, cy - 1, max(1, r - 2), GOLD_L)


def fools_gold(img, d):
    for cx, cy, r in [(9, 9, 3), (21, 7, 3), (15, 15, 4), (8, 21, 3),
                      (23, 20, 3), (16, 25, 2)]:
        coin(d, cx, cy, r)
    put(img, [(12, 5), (26, 12), (5, 15), (27, 26)], YELLOW_L)


def bribe(img, d):
    d.ellipse([7, 12, 25, 28], fill=BROWN)
    d.polygon([(11, 13), (21, 13), (18, 8), (14, 8)], fill=BROWN)
    d.rectangle([12, 10, 20, 11], fill=GOLD)
    disc(d, 16, 20, 4, GOLD)
    put(img, [(16, 18), (16, 19), (16, 20), (16, 21), (16, 22), (15, 19),
              (17, 21)], GOLD_D)
    put(img, [(10, 17), (11, 15)], C('b07a40'))


def rainbow(img, d):
    cols = [RED, ORANGE, YELLOW, LGREEN, BLUE, PURPLE]
    for i, c in enumerate(cols):
        r = 12 - i
        d.arc([16 - r, 22 - r, 16 + r, 22 + r], 180, 360, fill=c, width=1)
    for cx in (5, 27):
        disc(d, cx, 23, 2, WHITE)
    coin(d, 26, 22, 2)


icons = {}
for nm, fn in [('clown_honk', honk), ('clown_pie', pie),
               ('clown_flower', flower), ('clown_banana', banana),
               ('clown_juggle', juggle), ('clown_cotton_candy', cotton),
               ('clown_whoopee', whoopee), ('clown_car', car_icon),
               ('leprechaun_fools_gold', fools_gold),
               ('leprechaun_bribe', bribe), ('leprechaun_rainbow', rainbow)]:
    icons[nm] = icon(nm, fn)

# ---------------------------------------------------------------------------
# 11. Portraits: 64x64 pixel art, saved at 4x (256x256)

def portrait_clown():
    BGL = new(64, 64)
    d = ImageDraw.Draw(BGL)
    d.rectangle([0, 0, 63, 63], fill=C('f4ecdc'))
    # circus tent: stripes fanning out from the top centre
    for i in range(-16, 80, 10):
        d.polygon([(32, -6), (i, 64), (i + 5, 64)], fill=C('d0203c'))
    # a soft spotlight
    for r, a in [(26, 50), (20, 60)]:
        lay = new(64, 64)
        ImageDraw.Draw(lay).ellipse([32 - r, 28 - r, 32 + r, 28 + r],
                                    fill=(255, 245, 190, a))
        BGL.alpha_composite(lay)
    # bunting
    for x in range(0, 64, 8):
        ImageDraw.Draw(BGL).polygon([(x, 0), (x + 8, 0), (x + 4, 5)],
                                    fill=[YELLOW, BLUE, LGREEN, PINK][(x // 8) % 4])

    P = new(64, 64)
    d = ImageDraw.Draw(P)
    # suit + ruff
    d.rounded_rectangle([10, 46, 31, 72], radius=6, fill=PINK)
    d.rounded_rectangle([32, 46, 54, 72], radius=6, fill=BLUE)
    for x in range(13, 54, 5):
        for y in range(51, 64, 5):
            disc(d, x + (y // 5) % 2 * 2, y, 1, YELLOW if x < 32 else WHITE)
    for y, col in [(53, RED), (59, YELLOW)]:
        disc(d, 32, y, 2, col)
    for i in range(10):
        cx = 13 + i * 4
        disc(d, cx, 45, 3, WHITE)
        put(P, [(cx, 47)], C('d8d0e0'))
    # head
    d.ellipse([19, 14, 45, 43], fill=WHITE)
    # hair puffs
    for cx, cy, r in [(15, 22, 7), (13, 31, 6), (49, 22, 7), (51, 31, 6),
                      (21, 15, 4), (43, 15, 4)]:
        disc(d, cx, cy, r, ORANGE)
    for cx, cy in [(13, 19), (11, 29), (47, 19), (49, 29)]:
        disc(d, cx, cy, 2, C('ffc070'))
    # tiny hat
    d.polygon([(26, 15), (32, 3), (38, 15)], fill=LGREEN)
    disc(d, 32, 4, 2, YELLOW)
    d.line([(26, 15), (38, 15)], fill=GREEN_D, width=2)
    # eyes: blue diamonds
    for ex in (26, 38):
        d.polygon([(ex, 21), (ex + 3, 25), (ex, 29), (ex - 3, 25)], fill=BLUE)
        disc(d, ex, 25, 1, K)
        put(P, [(ex - 1, 24)], WHITE)
    # nose
    disc(d, 32, 30, 4, RED)
    disc(d, 31, 29, 1, RED_L)
    # smile
    d.chord([22, 26, 42, 40], 20, 160, fill=RED)
    d.chord([25, 31, 39, 38], 30, 150, fill=C('7a0e14'))
    P = outline(P)
    # rubber chicken held up on the right
    tmp = new(20, 20)
    chicken(tmp, 5, 0)
    tmp = outline(tmp.resize((30, 30), Image.NEAREST).rotate(
        30, resample=Image.NEAREST))
    P.alpha_composite(tmp, (38, 26))
    BGL.alpha_composite(P)
    return BGL


def portrait_lep():
    P = new(64, 64)
    d = ImageDraw.Draw(P)
    # sky
    for y in range(64):
        t = y / 63
        col = (int(90 + 80 * t), int(170 + 50 * t), int(255 - 40 * t), 255)
        d.line([(0, y), (63, y)], fill=col)
    # rainbow
    cols = [RED, ORANGE, YELLOW, LGREEN, BLUE, PURPLE]
    for i, c in enumerate(cols):
        r = 40 - i * 3
        d.arc([60 - r, 70 - r, 60 + r, 70 + r], 180, 270, fill=c, width=3)
    # hills
    d.ellipse([-20, 50, 40, 90], fill=GREEN_D)
    d.ellipse([20, 52, 90, 92], fill=GREEN)
    # pot of gold
    d.ellipse([42, 48, 60, 64], fill=K)
    d.ellipse([43, 49, 59, 63], fill=GREY_D)
    for cx, cy in [(45, 48), (49, 46), (53, 47), (57, 48), (51, 44), (47, 45)]:
        coin(d, cx, cy, 2)
    # coat
    d.rounded_rectangle([10, 44, 42, 70], radius=7, fill=GREEN)
    d.polygon([(26, 44), (20, 56), (26, 52), (32, 56)], fill=GREEN_D)
    for y in (52, 59):
        disc(d, 26, y, 1, GOLD)
    # head
    d.ellipse([15, 18, 37, 42], fill=SKIN)
    # ears
    d.polygon([(15, 27), (9, 22), (16, 31)], fill=SKIN)
    d.polygon([(37, 27), (43, 22), (36, 31)], fill=SKIN)
    # beard
    d.chord([13, 24, 39, 50], 0, 180, fill=GINGER)
    d.chord([18, 30, 34, 42], 20, 160, fill=SKIN)
    d.chord([20, 33, 32, 40], 20, 160, fill=C('b0402a'))     # smile
    for x in (16, 20, 31, 35):
        put(P, [(x, 42), (x + 1, 44)], GINGER_D)
    # cheeks, eyes, nose
    disc(d, 19, 30, 2, ROSY)
    disc(d, 33, 30, 2, ROSY)
    for ex in (21, 31):
        disc(d, ex, 26, 1, K)
        put(P, [(ex, 25)], WHITE)
    d.line([(19, 23), (23, 22)], fill=GINGER_D)
    d.line([(29, 22), (33, 23)], fill=GINGER_D)
    disc(d, 26, 30, 2, SKIN_D)
    # hat
    d.rectangle([10, 15, 42, 19], fill=GREEN_D)
    d.rectangle([15, 1, 37, 16], fill=GREEN)
    d.rectangle([17, 2, 19, 15], fill=GREEN_L)
    d.rectangle([15, 11, 37, 14], fill=K)
    d.rectangle([23, 10, 29, 15], fill=GOLD)
    d.rectangle([25, 12, 27, 13], fill=K)
    # clover
    for cx, cy in [(39, 7), (41, 9), (37, 9)]:
        disc(d, cx, cy, 2, LGREEN)
    # coin in hand
    coin(d, 8, 50, 3)
    return outline(P, diag=False)


for nm, fn in [('clown', portrait_clown), ('leprechaun', portrait_lep)]:
    p = fn()
    p.resize((256, 256), Image.NEAREST).save(os.path.join(OUT,
                                                          'sdc_portrait_%s.png' % nm))

# ---------------------------------------------------------------------------
# contact sheet

tiles = [
    ('player/base/leprechaun_m.png'), ('mon/sdc/leprechaun.png'),
    ('mon/sdc/clown.png'), ('mon/sdc/clown_car.png'),
    ('dngn/traps/banana_peel.png'),
    ('item/weapon/artefact/urand_rubber_chicken.png'),
    ('item/armour/artefact/urand_clown_suit.png'),
    ('gui/backgrounds/Cl.png'),
] + ['gui/abilities/%s.png' % n for n in icons]
S = 4
sheet = Image.new('RGBA', ((32 * S + 6) * 10, (32 * S + 6) * 2), (40, 40, 48, 255))
for i, t in enumerate(tiles):
    im = load(t).resize((32 * S, 32 * S), Image.NEAREST)
    bg = Image.new('RGBA', im.size, (70, 70, 80, 255))
    bg.alpha_composite(im)
    sheet.paste(bg, ((i % 10) * (32 * S + 6), (i // 10) * (32 * S + 6)))
sheet.save(os.path.join(OUT, 'contact_sheet.png'))
print('ok')
