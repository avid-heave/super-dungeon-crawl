"""Hand-placed pixel art portraits (64 x 64), session 07.

    python3 pix.py OUTDIR

Every shape is drawn at its final pixel size, no anti-aliasing. Each
material has a 4-step ramp (hue-shifted: shadows cooler, highlights warmer);
shapes are shaded in bands by their position relative to a light at the
upper left; outlines are the darkest step of the material (selective
outlining) and a near-black only against the background. Faces are then
finished pixel by pixel.
"""
import sys, os, math
from PIL import Image

N = 64

def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

RAMPS = {
    # dark -> light
    "hat":    ["#173a2a", "#25603a", "#3f8f46", "#7cc25a"],
    "coat":   ["#122e24", "#1f4d33", "#2f6e3e", "#5a9a4e"],
    "skin":   ["#7c3d3f", "#c0705c", "#e9a57e", "#f8d0a4"],
    "beard":  ["#5a2016", "#9a3c1c", "#d0682a", "#f3a04a"],
    "gold":   ["#6a3a12", "#b07420", "#e8b640", "#fff0a0"],
    "band":   ["#0e0c10", "#24202a", "#3a3442", "#56505e"],
    "shirt":  ["#6a6a7a", "#a8a8b4", "#dcdad2", "#fbf8ee"],
    "white":  ["#8a8aa0", "#c4c4d0", "#ecebe6", "#ffffff"],
    "red":    ["#5a1020", "#a01c2c", "#e0343c", "#ff8a7a"],
    "orange": ["#6a2a10", "#b4501c", "#ec8424", "#ffc060"],
    "blue":   ["#1a2050", "#2c48a0", "#4a80e0", "#a0d0ff"],
    "pink":   ["#5a1a40", "#a0386e", "#e06aa0", "#ffb0d0"],
    "yellow": ["#6a5010", "#b89420", "#f0d040", "#fff8a0"],
    "green":  ["#173a2a", "#2c7a3a", "#56b04a", "#a8e070"],
    "purple": ["#2a1840", "#4a2c78", "#7a50b0", "#b090e0"],
}
RAMPS = {k: [hexc(c) for c in v] for k, v in RAMPS.items()}
INK = hexc("#0c0f14")


class Pic:
    def __init__(self, bg):
        self.px = [[bg(x, y) for x in range(N)] for y in range(N)]
        self.mat = [[None] * N for _ in range(N)]       # material per pixel
        self.id = [[0] * N for _ in range(N)]           # shape id per pixel
        self.n = 0

    def put(self, x, y, c, mat=None, sid=None):
        if 0 <= x < N and 0 <= y < N:
            self.px[y][x] = c
            if mat is not None:
                self.mat[y][x] = mat
            if sid is not None:
                self.id[y][x] = sid

    def get(self, x, y):
        return self.px[y][x]

    def fill(self, inside, mat, cx, cy, rx, ry, bands=(-0.45, 0.05, 0.55), bias=0.0):
        """Fill the pixels where inside(x, y) with mat's ramp, banded by the
        light: lit at the upper left of the shape's box."""
        self.n += 1
        ramp = RAMPS[mat]
        for y in range(N):
            for x in range(N):
                if not inside(x, y):
                    continue
                u = (x + 0.5 - cx) / max(rx, 1)
                v = (y + 0.5 - cy) / max(ry, 1)
                light = -(u * 0.75 + v * 0.65) + bias
                i = 0 if light < bands[0] else 1 if light < bands[1] else 2 if light < bands[2] else 3
                i = max(1, i) if mat != "band" else i
                self.put(x, y, ramp[i], mat, self.n)
        return self.n

    def ellipse(self, mat, cx, cy, rx, ry, **kw):
        return self.fill(lambda x, y: ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1,
                         mat, cx, cy, rx, ry, **kw)

    def polygon(self, mat, pts, **kw):
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        rx, ry = (max(xs) - min(xs)) / 2, (max(ys) - min(ys)) / 2
        def inside(x, y):
            px_, py_ = x + 0.5, y + 0.5
            c = False
            j = len(pts) - 1
            for i in range(len(pts)):
                xi, yi = pts[i]; xj, yj = pts[j]
                if (yi > py_) != (yj > py_) and px_ < (xj - xi) * (py_ - yi) / (yj - yi + 1e-9) + xi:
                    c = not c
                j = i
            return c
        return self.fill(inside, mat, cx, cy, rx, ry, **kw)

    def outline(self, against_bg_only=False):
        """Selective outline: each shape's edge pixel takes its material's
        darkest step; edges against the background take INK."""
        out = [row[:] for row in self.px]
        for y in range(N):
            for x in range(N):
                m = self.mat[y][x]
                if m is None:
                    continue
                sid = self.id[y][x]
                bg_edge = shape_edge = False
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = x + dx, y + dy
                    if not (0 <= X < N and 0 <= Y < N):
                        continue
                    if self.mat[Y][X] is None:
                        bg_edge = True
                    elif self.id[Y][X] != sid and self.id[Y][X] < sid:
                        shape_edge = True
                if bg_edge:
                    out[y][x] = INK
                elif shape_edge and not against_bg_only and m not in NO_EDGE:
                    out[y][x] = RAMPS[m][0]
        self.px = out

    def save(self, path, scale=4):
        im = Image.new("RGB", (N, N))
        im.putdata([c for row in self.px for c in row])
        im.save(path.replace(".png", "64.png"))
        im.resize((N * scale, N * scale), Image.NEAREST).save(path)


NO_EDGE = {"shirt"}


def bg_band(c1, c2, c3):
    a, b, c = hexc(c1), hexc(c2), hexc(c3)
    def f(x, y):
        d = math.hypot(x - 30, y - 26)
        return a if d < 20 else b if d < 34 else c
    return f


# ---------------------------------------------------------------- leprechaun

def leprechaun():
    p = Pic(bg_band("#2f5a48", "#24483a", "#1a362c"))
    # coat and shoulders
    p.polygon("coat", [(4, 64), (6, 55), (14, 50), (24, 48), (40, 48), (50, 50), (58, 55), (60, 64)])
    # shirt collar and lapels
    p.polygon("shirt", [(26, 49), (38, 49), (35, 56), (32, 58), (29, 56)])
    p.polygon("coat", [(20, 49), (27, 49), (31, 64), (24, 64)], bias=0.4)
    p.polygon("coat", [(37, 49), (44, 49), (40, 64), (33, 64)], bias=-0.2)
    # ears (pointed, out to the sides)
    p.polygon("skin", [(20, 29), (11, 22), (15, 30), (20, 35)])
    p.polygon("skin", [(43, 29), (52, 22), (48, 30), (43, 35)], bias=-0.3)
    # face
    face = p.ellipse("skin", 31.5, 33, 11, 12, bands=(-0.75, -0.35, 0.45), bias=0.1)
    # beard: a big rounded U from the cheeks down over the chest
    def beard_in(x, y):
        inside_out = ((x + 0.5 - 31.5) / 14.5) ** 2 + ((y + 0.5 - 41) / 17) ** 2 <= 1
        hole = ((x + 0.5 - 31.5) / 8.5) ** 2 + ((y + 0.5 - 33.5) / 7) ** 2 <= 1
        return inside_out and y >= 33 and not (hole and y < 39)
    p.fill(beard_in, "beard", 31.5, 44, 14, 14)
    # hat: brim, crown, band, buckle, shamrock
    p.ellipse("hat", 31.5, 22.5, 19, 3.6)
    p.polygon("hat", [(19, 22), (20, 5), (43, 5), (44, 22)])
    p.polygon("band", [(19.5, 16), (43.5, 16), (43.8, 20), (19.2, 20)])
    p.polygon("gold", [(28, 15), (36, 15), (36, 21), (28, 21)])
    p.outline()

    # ---- hand finishing ----
    P = p.put
    R = RAMPS
    # brim underside shadow on the forehead
    for x in range(22, 42):
        if p.mat[24][x] == "skin":
            P(x, 24, R["skin"][1])
    # buckle hole
    for y in (17, 18, 19):
        for x in (31, 32):
            P(x, y, R["band"][1])
    P(29, 16, R["gold"][3]); P(30, 16, R["gold"][3])
    # crown highlight stripe and top rim
    for y in range(7, 15):
        P(22, y, R["hat"][3])
    for x in range(21, 43):
        P(x, 6, R["hat"][1])
    # shamrock on the band, right side
    for (x, y) in ((39, 14), (40, 13), (41, 14), (40, 15), (38, 13), (41, 12), (40, 12), (39, 12)):
        P(x, y, R["green"][2])
    P(40, 13, R["green"][3]); P(39, 16, R["green"][1])
    # eyebrows (ginger, arched)
    for (x, y) in ((24, 28), (25, 27), (26, 27), (27, 27), (28, 28),
                   (35, 28), (36, 27), (37, 27), (38, 27), (39, 28)):
        P(x, y, R["beard"][2])
    # eyes: 4 wide, the iris centred (looking at you), one glint
    for ex in (24, 36):
        for dx in range(4):
            P(ex + dx, 29, R["skin"][1])          # soft lid shade
        P(ex, 30, R["white"][2]); P(ex + 3, 30, R["white"][2])
        P(ex, 31, R["white"][1]); P(ex + 3, 31, R["white"][1])
        P(ex + 1, 30, hexc("#3f8f46")); P(ex + 2, 30, hexc("#2a5a34"))
        P(ex + 1, 31, hexc("#123018")); P(ex + 2, 31, hexc("#0c1410"))
        P(ex + 1, 30, hexc("#ffffff"))
    # nose: round, rosy, lit at the upper left
    for (x, y, i) in ((30, 33, 3), (31, 33, 2), (32, 33, 2), (29, 34, 2), (30, 34, 2), (31, 34, 2),
                      (32, 34, 1), (33, 34, 1), (30, 35, 1), (31, 35, 1), (32, 35, 1)):
        P(x, y, R["skin"][i])
    P(29, 34, hexc("#e88a7a")); P(30, 33, hexc("#ffd8c0"))
    for x in (30, 31, 32):
        P(x, 36, R["skin"][0])
    # rosy cheeks
    for (x, y) in ((23, 34), (24, 34), (23, 35), (39, 34), (40, 34), (40, 35)):
        P(x, y, hexc("#e07a6a"))
    # moustache: a full ginger bar with curled ends, lit on top
    for x in range(25, 39):
        P(x, 37, R["beard"][3] if x < 31 else R["beard"][2])
        P(x, 38, R["beard"][2] if x < 31 else R["beard"][1])
    for (x, y, i) in ((24, 38, 2), (23, 37, 2), (39, 38, 1), (40, 37, 1),
                      (25, 39, 0), (38, 39, 0)):
        P(x, y, R["beard"][i])
    for x in range(26, 38):
        P(x, 39, R["beard"][0])                   # shadow under it
    # mouth: a small upward smile
    for (x, y) in ((29, 40), (30, 41), (31, 41), (32, 41), (33, 41), (34, 40)):
        P(x, y, hexc("#5a1a1a"))
    for x in (31, 32):
        P(x, 42, hexc("#c0605a"))
    # beard texture: continuous strands, darker on the shadow side
    for x in range(19, 45, 3):
        for y in range(43, 58):
            if p.mat[y][x] == "beard" and p.px[y][x] != INK:
                P(x, y, R["beard"][1] if x >= 31 else R["beard"][2])
    for x in range(21, 31, 3):
        for y in range(44, 52):
            if p.mat[y][x] == "beard" and p.px[y][x] != INK:
                P(x, y, R["beard"][3])
    # gold buttons on the coat
    for (x, y) in ((44, 57), (43, 61)):
        P(x, y, R["gold"][2]); P(x + 1, y, R["gold"][1]); P(x, y + 1, R["gold"][1])
        P(x - 0, y - 0, R["gold"][3]) if False else None
    return p


# ---------------------------------------------------------------- clown

def clown():
    p = Pic(bg_band("#e8d8b8", "#d8c49c", "#c4ac84"))
    # polka-dot suit: left half pink, right half blue
    p.polygon("pink", [(4, 64), (6, 55), (14, 50), (24, 48), (32, 48), (32, 64)])
    p.polygon("blue", [(32, 48), (40, 48), (50, 50), (58, 55), (60, 64), (32, 64)], bias=-0.3)
    # ruff collar: scalloped white
    def ruff(x, y):
        if not (44 <= y <= 52):
            return False
        cx = 31.5
        w = 16 - abs(y - 48) * 0.8
        if abs(x + 0.5 - cx) > w:
            return False
        # scallops along the bottom edge
        k = (x // 4) % 2
        return not (y >= 51 and k == 1)
    p.fill(ruff, "white", 31.5, 47, 16, 4)
    # hair: orange curly puffs on both sides
    for (cx, cy, r) in ((14, 26, 6), (12, 33, 6), (15, 39, 5), (49, 26, 6), (51, 33, 6), (48, 39, 5)):
        p.ellipse("orange", cx, cy, r, r)
    # face (white paint)
    p.ellipse("white", 31.5, 32, 12, 13)
    # hat: small cone, tilted right, green with yellow stripes, pompom
    p.polygon("green", [(22, 21), (42, 21), (36, 3), (34, 2)])
    p.ellipse("yellow", 35, 3, 3.2, 3.2)
    p.outline()

    P = p.put
    R = RAMPS
    # hat stripes
    for (y, x0, x1) in ((17, 26, 39), (11, 29, 37), (6, 32, 36)):
        for x in range(x0, x1):
            if p.mat[y][x] == "green" and p.px[y][x] != INK:
                P(x, y, R["yellow"][2])
    # polka dots on the suit
    for (x, y, m) in ((10, 58, "yellow"), (18, 55, "yellow"), (14, 62, "yellow"), (24, 60, "yellow"),
                      (40, 57, "white"), (48, 59, "white"), (54, 61, "white"), (44, 62, "white")):
        for (dx, dy) in ((0, 0), (1, 0), (0, 1), (1, 1)):
            if p.mat[y + dy][x + dx] in ("pink", "blue") and p.px[y + dy][x + dx] != INK:
                P(x + dx, y + dy, R[m][2] if (dx, dy) != (0, 0) else R[m][3])
    # blue diamond eye paint
    for (cx, cy) in ((26, 30), (37, 30)):
        for dy in range(-4, 5):
            w = 2 - abs(dy) // 2
            for dx in range(-w, w + 1):
                P(cx + dx, cy + dy, R["blue"][2] if dx <= 0 else R["blue"][1])
    # eyes: white with dark pupil and glint
    for ex in (25, 36):
        P(ex, 30, R["white"][3]); P(ex + 1, 30, hexc("#0c0f14")); P(ex + 2, 30, R["white"][2])
        P(ex, 31, R["white"][2]); P(ex + 1, 31, hexc("#0c0f14")); P(ex + 2, 31, R["white"][2])
        P(ex + 1, 30, hexc("#3a2a5a"))
        P(ex, 30, hexc("#ffffff"))
    # eyebrows: high painted arches
    for (x, y) in ((23, 25), (24, 24), (25, 24), (26, 24), (27, 25),
                   (36, 25), (37, 24), (38, 24), (39, 24), (40, 25)):
        P(x, y, hexc("#2a1a2a"))
    # big round red nose
    p_n = [(x, y) for y in range(31, 39) for x in range(28, 36)
           if ((x + 0.5 - 31.5) / 3.6) ** 2 + ((y + 0.5 - 35) / 3.4) ** 2 <= 1]
    for (x, y) in p_n:
        u, v = (x - 31.5) / 3.6, (y - 35) / 3.4
        l = -(u * 0.75 + v * 0.65)
        P(x, y, R["red"][3] if l > 0.6 else R["red"][2] if l > -0.2 else R["red"][1])
    for (x, y) in p_n:
        if any((x + dx, y + dy) not in p_n for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            P(x, y, R["red"][0])
    P(30, 33, hexc("#ffffff"))
    # painted smile: a wide red U, a dark mouth line inside it
    for x in range(22, 42):
        t = (x - 31.5) / 9.5
        y = 37 + int(round(3.2 * (1 - t * t)))
        P(x, y, R["red"][2]); P(x, y + 1, R["red"][2]); P(x, y + 2, R["red"][1])
        if 25 <= x <= 38:
            P(x, y + 1, hexc("#5a1020"))
    P(21, 36, R["red"][2]); P(42, 36, R["red"][2])
    # cheek blush circles
    for (x, y) in ((21, 36), (22, 36), (21, 37), (42, 36), (41, 36), (42, 37)):
        P(x, y, hexc("#f0a0a8"))
    # ruff shadow line between scallops
    for x in range(18, 46, 4):
        for y in (45, 46, 47, 48):
            if p.mat[y][x] == "white" and p.px[y][x] != INK:
                P(x, y, R["white"][1])
    return p


if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    leprechaun().save(os.path.join(out, "lep_pixel2.png"))
    clown().save(os.path.join(out, "clown_pixel2.png"))
