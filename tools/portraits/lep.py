"""Leprechaun portrait, session 07: one set of shapes, three renderings.

    python3 lep.py OUTDIR

Shapes are masks drawn with PIL at size S (supersampled), each lit as a soft
dome: height from the shape's distance transform, normal from its gradient,
Lambert light from a warm key at upper left plus a cool rim from the right.
  painted  (B): lit shapes -> oil-paint filter -> brush streaks, canvas grain,
               vignette; dark candle-lit background, 3/4 bust
  ink      (C): flat washes with soft bleeding edges on paper + inked outlines
  pixel    (A): cel-shaded (3 tones) -> 64 x 64 -> small palette -> outline
"""
import sys, math, os
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFilter

S = 1024                      # working size (square)
rng = np.random.default_rng(7)


# ---------- shape helpers ---------------------------------------------------

def blank():
    return Image.new("L", (S, S), 0)

def P(x, y):                  # unit coords (0..1) -> pixels
    return (x * S, y * S)

def smooth_poly(pts, n=24):
    """Closed Catmull-Rom spline through unit-coord points."""
    pts = [np.array(p, float) for p in pts]
    out = []
    m = len(pts)
    for i in range(m):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % m], pts[(i + 2) % m]
        for t in np.linspace(0, 1, n, endpoint=False):
            t2, t3 = t * t, t * t * t
            q = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                       + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
            out.append(P(*q))
    return out

def poly(pts, smooth=True):
    im = blank()
    d = ImageDraw.Draw(im)
    d.polygon(smooth_poly(pts) if smooth else [P(*p) for p in pts], fill=255)
    return np.asarray(im, np.float32) / 255

def ellipse(cx, cy, rx, ry):
    im = blank()
    ImageDraw.Draw(im).ellipse([P(cx - rx, cy - ry), P(cx + rx, cy + ry)], fill=255)
    return np.asarray(im, np.float32) / 255

def line_mask(pts, w):
    im = blank()
    ImageDraw.Draw(im).line([P(*p) for p in pts], fill=255, width=int(w * S),
                            joint="curve")
    return np.asarray(im, np.float32) / 255

def soft(m, r):
    k = int(r * S) | 1
    return cv2.GaussianBlur(m, (k, k), 0)


# ---------- lighting --------------------------------------------------------

KEY = np.array([-0.55, -0.6, 0.58]); KEY /= np.linalg.norm(KEY)     # upper left
RIM = np.array([0.85, -0.2, 0.2]); RIM /= np.linalg.norm(RIM)       # right

def dome(mask, depth=1.0):
    """Normal map of a soft dome over the mask."""
    m8 = (mask > 0.5).astype(np.uint8)
    dist = cv2.distanceTransform(m8, cv2.DIST_L2, 5)
    if dist.max() > 0:
        dist /= dist.max()
    h = np.sqrt(np.clip(dist, 0, 1)) * depth
    h = cv2.GaussianBlur(h, (0, 0), S / 180)
    gy, gx = np.gradient(h * S / 6)
    n = np.dstack([-gx, -gy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n

def lit(mask, base, depth=1.0, amb=0.32, key=(1.0, 0.86, 0.62), rim=(0.45, 0.6, 0.9),
        rim_k=0.55, spec=0.0):
    n = dome(mask, depth)
    lk = np.clip((n * KEY).sum(2), 0, 1)
    lr = np.clip((n * RIM).sum(2), 0, 1) ** 3
    base = np.array(base, np.float32) / 255
    c = base * (amb + 1.0 * lk[..., None] * np.array(key)) \
        + rim_k * lr[..., None] * np.array(rim) * base * 1.4
    if spec:
        c += spec * (lk ** 18)[..., None]
    return np.clip(c, 0, 1)

def flat(mask, base, tones=None, depth=1.0):
    """Cel shading: 3 tones from the same light."""
    n = dome(mask, depth)
    lk = np.clip((n * KEY).sum(2), 0, 1)
    base = np.array(base, np.float32) / 255
    t = np.where(lk > 0.7, 1.1, np.where(lk > 0.3, 0.92, 0.76))
    return np.clip(base * t[..., None], 0, 1)


# ---------- the leprechaun --------------------------------------------------
# 3/4 view facing the viewer's left; light from the upper left.

def shapes():
    sh = {}
    # coat / shoulders
    sh["coat"] = poly([(0.06, 1.02), (0.1, 0.84), (0.24, 0.74), (0.42, 0.72),
                       (0.62, 0.73), (0.8, 0.78), (0.95, 0.9), (0.98, 1.02)])
    sh["lapelL"] = poly([(0.33, 0.76), (0.43, 0.74), (0.47, 0.98), (0.4, 0.99)])
    sh["lapelR"] = poly([(0.55, 0.74), (0.66, 0.77), (0.6, 0.99), (0.53, 0.98)])
    sh["shirt"] = poly([(0.43, 0.74), (0.55, 0.74), (0.53, 0.99), (0.47, 0.99)])
    sh["neck"] = poly([(0.4, 0.6), (0.56, 0.6), (0.57, 0.76), (0.41, 0.77)])
    # head: slightly long face, turned left (left side narrower)
    sh["face"] = poly([(0.35, 0.36), (0.45, 0.3), (0.58, 0.31), (0.65, 0.38),
                       (0.66, 0.5), (0.62, 0.6), (0.53, 0.67), (0.44, 0.66),
                       (0.37, 0.58), (0.34, 0.47)])
    # pointed ear on the far right (the near side)
    sh["ear"] = poly([(0.63, 0.43), (0.72, 0.36), (0.8, 0.27), (0.76, 0.38),
                      (0.71, 0.5), (0.65, 0.53)])
    # beard: big ginger, from the jaw down over the chest
    sh["beard"] = poly([(0.35, 0.52), (0.4, 0.6), (0.47, 0.63), (0.55, 0.62),
                        (0.63, 0.55), (0.66, 0.5), (0.67, 0.6), (0.64, 0.72),
                        (0.58, 0.82), (0.5, 0.87), (0.42, 0.84), (0.36, 0.76),
                        (0.33, 0.64)])
    sh["mous"] = poly([(0.38, 0.55), (0.44, 0.52), (0.49, 0.535), (0.55, 0.52),
                       (0.6, 0.545), (0.57, 0.575), (0.5, 0.565), (0.44, 0.58)])
    sh["mouth"] = poly([(0.43, 0.585), (0.5, 0.575), (0.56, 0.585), (0.5, 0.61)])
    sh["nose"] = ellipse(0.455, 0.49, 0.042, 0.038)
    sh["nosebridge"] = poly([(0.45, 0.42), (0.475, 0.42), (0.49, 0.48), (0.44, 0.49)])
    sh["cheekL"] = ellipse(0.4, 0.5, 0.035, 0.025)
    sh["cheekR"] = ellipse(0.575, 0.5, 0.05, 0.032)
    sh["eyeL"] = ellipse(0.41, 0.435, 0.024, 0.012)
    sh["eyeR"] = ellipse(0.535, 0.435, 0.03, 0.014)
    sh["irisL"] = ellipse(0.402, 0.436, 0.011, 0.011)
    sh["irisR"] = ellipse(0.525, 0.437, 0.013, 0.013)
    sh["browL"] = line_mask([(0.375, 0.41), (0.405, 0.395), (0.44, 0.405)], 0.016)
    sh["browR"] = line_mask([(0.5, 0.405), (0.54, 0.39), (0.585, 0.4)], 0.02)
    # hat: tall, tilted, wide brim
    sh["brim"] = poly([(0.24, 0.33), (0.4, 0.285), (0.6, 0.27), (0.78, 0.29),
                       (0.8, 0.315), (0.6, 0.33), (0.42, 0.35), (0.26, 0.37)])
    sh["crown"] = poly([(0.35, 0.3), (0.33, 0.06), (0.47, 0.03), (0.66, 0.05),
                        (0.67, 0.28), (0.5, 0.3)], smooth=False)
    sh["crown"] = soft(sh["crown"], 0.004)
    sh["band"] = poly([(0.343, 0.23), (0.668, 0.215), (0.668, 0.268), (0.346, 0.282)],
                      smooth=False)
    sh["buckle"] = poly([(0.45, 0.215), (0.53, 0.21), (0.53, 0.285), (0.45, 0.29)],
                        smooth=False)
    sh["buckleH"] = poly([(0.468, 0.23), (0.512, 0.228), (0.512, 0.268), (0.468, 0.272)],
                         smooth=False)
    sh["clover"] = np.maximum.reduce([ellipse(0.62, 0.2, 0.022, 0.022),
                                      ellipse(0.645, 0.18, 0.022, 0.022),
                                      ellipse(0.648, 0.215, 0.022, 0.022)])
    # pipe: clay pipe from the left of the mouth
    sh["pipe"] = line_mask([(0.44, 0.59), (0.36, 0.63), (0.3, 0.66)], 0.016)
    sh["bowl"] = poly([(0.275, 0.615), (0.315, 0.615), (0.312, 0.665), (0.28, 0.67)])
    sh["buttons"] = np.maximum.reduce([ellipse(0.62, 0.88, 0.016, 0.016),
                                       ellipse(0.61, 0.96, 0.016, 0.016)])
    sh["coin"] = ellipse(0.2, 0.91, 0.06, 0.05)
    return sh

PAL = {
    "skin": (232, 176, 140), "skinsh": (178, 104, 86), "beard": (196, 84, 34),
    "coat": (40, 96, 52), "lapel": (30, 74, 40), "shirt": (226, 214, 186),
    "hat": (36, 110, 56), "band": (30, 24, 20), "gold": (232, 180, 60),
    "eye": (246, 240, 226), "iris": (70, 140, 60), "brow": (170, 70, 30),
    "nose": (222, 128, 110), "cheek": (230, 120, 110), "mouth": (110, 40, 40),
    "clover": (90, 190, 70), "pipe": (92, 58, 36), "bowl": (110, 66, 38),
}

ORDER = ["coat", "lapelL", "lapelR", "shirt", "buttons", "neck", "ear", "face",
         "cheekL", "cheekR", "nosebridge", "nose", "eyeL", "eyeR", "irisL", "irisR",
         "browL", "browR", "beard", "mouth", "mous", "pipe", "bowl", "crown",
         "brim", "band", "buckle", "buckleH", "clover", "coin"]
GLINTS = [(0.398, 0.43, 0.004), (0.52, 0.43, 0.005)]
SHADE_WASH = ("face", "coat", "crown", "beard", "ear")
SKIP_PAINTED = {"eyeL", "eyeR", "irisL", "irisR", "mouth", "coin"}

COL = {"coat": "coat", "lapelL": "lapel", "lapelR": "lapel", "shirt": "shirt",
       "buttons": "gold", "neck": "skinsh", "ear": "skin", "face": "skin",
       "cheekL": "cheek", "cheekR": "cheek", "nosebridge": "skin", "nose": "nose",
       "eyeL": "eye", "eyeR": "eye", "irisL": "iris", "irisR": "iris",
       "browL": "brow", "browR": "brow", "beard": "beard", "mouth": "mouth",
       "mous": "beard", "pipe": "pipe", "bowl": "bowl", "brim": "hat",
       "crown": "hat", "band": "band", "buckle": "gold", "buckleH": "band",
       "clover": "clover", "coin": "gold"}

# soft overlays (alpha) for cheeks, not hard shapes
SOFT = {"cheekL": 0.016, "cheekR": 0.02, "nosebridge": 0.01}


def hair_strands(mask, color, n=900, length=0.05, seed=1, curl=0.6):
    """Wavy strands inside a mask (beard texture)."""
    r = np.random.default_rng(seed)
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ys, xs = np.nonzero(mask > 0.5)
    for _ in range(n):
        i = r.integers(len(xs))
        x, y = xs[i] / S, ys[i] / S
        ang = math.pi / 2 + r.normal(0, 0.35) + (x - 0.5) * 1.2
        pts = []
        for k in range(6):
            pts.append(P(x, y))
            ang += r.normal(0, curl * 0.3)
            x += math.cos(ang) * length / 6
            y += math.sin(ang) * length / 6
        shade = r.uniform(0.55, 1.35)
        c = tuple(int(min(255, v * shade)) for v in color)
        d.line(pts, fill=c + (int(r.uniform(90, 190)),), width=max(1, S // 340))
    a = np.asarray(im, np.float32) / 255
    a[..., 3] *= mask
    return a


def compose(sh, shade_fn, background, skip=()):
    img = background.copy()
    for k in ORDER:
        if k in skip:
            continue
        m = sh[k]
        if k in SOFT:
            m = soft(m, SOFT[k])
        base = PAL[COL[k]]
        depth = 0.35 if k in ("brim", "band", "buckle", "buckleH", "browL", "browR") else 1.0
        c = shade_fn(m, base, depth, k)
        a = m[..., None]
        if k in ("cheekL", "cheekR"):
            a = a * 0.45
        if k == "nosebridge":
            a = a * 0.0
        img = img * (1 - a) + c * a
        if k == "beard":
            st = hair_strands(sh["beard"], (230, 120, 50), n=1600, seed=3)
            st2 = hair_strands(sh["beard"], (120, 40, 15), n=900, seed=4)
            for s_ in (st2, st):
                img = img * (1 - s_[..., 3:]) + s_[..., :3] * s_[..., 3:]
        if k == "mous":
            st = hair_strands(sh["mous"], (235, 130, 60), n=380, length=0.03, seed=5)
            img = img * (1 - st[..., 3:]) + st[..., :3] * st[..., 3:]
    return img


# ---------- B: painted ------------------------------------------------------

def bg_painted():
    y, x = np.mgrid[0:S, 0:S] / S
    # dark tavern: warm glow behind the left shoulder fading to green-black
    glow = np.exp(-(((x - 0.2) ** 2) / 0.08 + ((y - 0.55) ** 2) / 0.12))
    base = np.dstack([0.07 + 0.35 * glow, 0.08 + 0.22 * glow, 0.06 + 0.08 * glow])
    n = cv2.GaussianBlur(rng.random((S, S)).astype(np.float32), (0, 0), S / 60)
    base *= (0.8 + 0.4 * n)[..., None]
    return np.clip(base, 0, 1)

def shade_painted(m, base, depth, k):
    key = (1.0, 0.82, 0.55)
    if k in ("eyeL", "eyeR"):
        return lit(m, base, 0.3, amb=0.55)
    if k in ("buttons", "buckle", "coin"):
        return lit(m, base, 1.0, spec=0.9, key=key)
    return lit(m, base, depth, key=key, spec=0.25 if k in ("nose", "face", "ear") else 0)

def glaze(img, m, color, a, mode="mul"):
    m = m[..., None] * a
    c = np.array(color, np.float32) / 255
    if mode == "mul":
        return img * (1 - m) + img * c * m
    if mode == "screen":
        return 1 - (1 - img) * (1 - c * m)
    return img * (1 - m) + c * m

def model_face(img, sh):
    face = np.clip(sh["face"] + sh["ear"], 0, 1)
    F = lambda m: m * face
    # cast shadow of the brim across the forehead
    img = glaze(img, F(soft(poly([(0.3, 0.3), (0.7, 0.28), (0.7, 0.4), (0.3, 0.39)]), 0.02)),
                (120, 70, 70), 0.75)
    # eye sockets
    for (x, y, rx, ry) in ((0.41, 0.435, 0.04, 0.026), (0.535, 0.435, 0.048, 0.03)):
        img = glaze(img, F(soft(ellipse(x, y, rx * 1.1, ry * 1.2), 0.03)), (165, 105, 95), 0.5)
    # shadow side of the face (right of the nose, under the cheekbone)
    img = glaze(img, F(soft(poly([(0.5, 0.47), (0.62, 0.47), (0.63, 0.6), (0.52, 0.6)]), 0.05)),
                (150, 95, 90), 0.4)
    # nose: shadow on its far side and under it, warm tip
    img = glaze(img, soft(ellipse(0.48, 0.5, 0.025, 0.03), 0.01), (140, 70, 60), 0.5)
    img = glaze(img, soft(ellipse(0.455, 0.525, 0.04, 0.012), 0.008), (110, 50, 45), 0.6)
    img = glaze(img, soft(ellipse(0.445, 0.495, 0.02, 0.018), 0.01), (235, 110, 100), 0.45, "over")
    img = glaze(img, soft(ellipse(0.44, 0.48, 0.007, 0.006), 0.004), (255, 235, 210), 0.9, "over")
    # smile lines and crow's feet
    for pts, w in (([(0.4, 0.52), (0.39, 0.56), (0.405, 0.6)], 0.006),
                   ([(0.52, 0.52), (0.55, 0.56), (0.54, 0.6)], 0.007),
                   ([(0.565, 0.43), (0.59, 0.425)], 0.004),
                   ([(0.565, 0.445), (0.59, 0.455)], 0.004)):
        img = glaze(img, F(soft(line_mask(pts, w), 0.004)), (120, 60, 55), 0.55)
    # highlights: forehead below the brim edge, cheekbone, brow ridge
    for (x, y, rx, ry, a) in ((0.42, 0.395, 0.06, 0.015, 0.25), (0.4, 0.475, 0.03, 0.015, 0.3),
                              (0.395, 0.505, 0.03, 0.02, 0.2)):
        img = glaze(img, F(soft(ellipse(x, y, rx, ry), 0.012)), (255, 215, 170), a, "screen")
    # inner ear
    img = glaze(img, soft(poly([(0.66, 0.45), (0.72, 0.39), (0.765, 0.31), (0.73, 0.41),
                                 (0.69, 0.48)]), 0.006), (130, 60, 60), 0.55)
    return img

def model_eyes(img, sh):
    # squinting almond eyes: whites, dark iris, heavy upper lid line, glint
    for (cx, cy, rx, ry, ix) in ((0.41, 0.437, 0.022, 0.008, 0.404),
                                 (0.535, 0.437, 0.027, 0.009, 0.527)):
        eye = poly([(cx - rx, cy), (cx - rx * 0.3, cy - ry), (cx + rx * 0.5, cy - ry * 0.9),
                    (cx + rx, cy), (cx + rx * 0.3, cy + ry * 0.7), (cx - rx * 0.4, cy + ry * 0.6)])
        eye = soft(eye, 0.002)
        img = glaze(img, eye, (235, 225, 205), 0.95, "over")
        iris = soft(ellipse(ix, cy, ry * 1.05, ry * 1.05), 0.002) * eye
        img = glaze(img, iris, (55, 95, 45), 1.0, "over")
        pup = soft(ellipse(ix, cy, ry * 0.45, ry * 0.45), 0.002) * eye
        img = glaze(img, pup, (15, 15, 12), 1.0, "over")
        lid = soft(line_mask([(cx - rx * 1.1, cy + 0.002), (cx - rx * 0.3, cy - ry * 1.15),
                              (cx + rx * 0.5, cy - ry * 1.05), (cx + rx * 1.1, cy - 0.001)],
                             0.006), 0.002)
        img = glaze(img, lid, (45, 22, 18), 0.95, "over")
        low = soft(line_mask([(cx - rx * 0.6, cy + ry * 0.8), (cx + rx * 0.7, cy + ry * 0.8)],
                             0.003), 0.003)
        img = glaze(img, low, (150, 80, 70), 0.6)
        g = soft(ellipse(ix - ry * 0.35, cy - ry * 0.35, ry * 0.28, ry * 0.28), 0.0015)
        img = glaze(img, g, (255, 255, 250), 1.0, "over")
    return img

def model_mouth(img, sh):
    # a sly grin: dark opening, a line of teeth, under the moustache
    gap = soft(poly([(0.44, 0.585), (0.5, 0.58), (0.555, 0.578), (0.53, 0.6), (0.49, 0.607)]), 0.003)
    img = glaze(img, gap, (60, 20, 20), 0.95, "over")
    teeth = soft(poly([(0.455, 0.585), (0.53, 0.58), (0.525, 0.588), (0.46, 0.592)]), 0.002)
    img = glaze(img, teeth, (230, 220, 195), 0.9, "over")
    return img

def model_hat(img, sh):
    # cylinder shading across the crown, a dark top rim, a lit brim edge
    y, x = np.mgrid[0:S, 0:S] / S
    cyl = np.clip(np.abs((x - 0.43) / 0.2), 0, 1) ** 1.5
    img = glaze(img, sh["crown"] * cyl * 0.9, (10, 30, 15), 0.7)
    img = glaze(img, sh["crown"] * np.exp(-((x - 0.41) ** 2) / 0.0012) * 0.8,
                (170, 230, 160), 0.35, "screen")
    top = soft(ellipse(0.5, 0.045, 0.165, 0.025), 0.004) * sh["crown"]
    img = glaze(img, top, (20, 50, 25), 0.8, "over")
    edge = soft(line_mask([(0.25, 0.36), (0.42, 0.34), (0.6, 0.325), (0.79, 0.31)], 0.006), 0.003)
    img = glaze(img, edge * sh["brim"], (150, 210, 140), 0.5, "screen")
    under = soft(line_mask([(0.26, 0.37), (0.42, 0.352), (0.6, 0.335), (0.78, 0.318)], 0.01), 0.006)
    img = glaze(img, under, (10, 20, 10), 0.6)
    return img

def model_coat(img, sh):
    for pts in ([(0.25, 0.8), (0.28, 0.95)], [(0.75, 0.82), (0.72, 0.96)],
                [(0.85, 0.86), (0.87, 0.98)]):
        img = glaze(img, sh["coat"] * soft(line_mask(pts, 0.03), 0.03), (10, 30, 15), 0.4)
    img = glaze(img, soft(line_mask([(0.43, 0.75), (0.47, 0.98)], 0.006), 0.003),
                (140, 200, 140), 0.35, "screen")
    return img

def painted(sh):
    img = compose(sh, shade_painted, bg_painted(), SKIP_PAINTED)
    img = model_face(img, sh)
    img = model_eyes(img, sh)
    img = model_mouth(img, sh)
    img = model_hat(img, sh)
    img = model_coat(img, sh)
    # ember in the bowl, and its glow on the beard and hand side
    emb = soft(ellipse(0.295, 0.617, 0.016, 0.006), 0.003)
    img = glaze(img, emb, (255, 150, 40), 1.0, "over")
    glow = soft(ellipse(0.3, 0.61, 0.05, 0.045), 0.09)
    img = glaze(img, glow / max(glow.max(), 1e-6), (255, 140, 60), 0.3, "screen")
    # pipe smoke
    sm = np.zeros((S, S), np.float32)
    for t in np.linspace(0, 1, 60):
        cx = 0.295 + 0.05 * math.sin(t * 7) - 0.06 * t
        cy = 0.6 - 0.5 * t
        sm += ellipse(cx, cy, 0.012 + 0.03 * t, 0.012 + 0.03 * t) * (1 - t) * 0.1
    sm = soft(np.clip(sm, 0, 1), 0.02)
    img = img * (1 - sm[..., None] * 0.6) + np.array([0.75, 0.72, 0.68]) * sm[..., None] * 0.6
    u8 = (img * 255).astype(np.uint8)
    bgr = cv2.cvtColor(u8, cv2.COLOR_RGB2BGR)
    small = cv2.resize(bgr, (S // 2, S // 2), interpolation=cv2.INTER_AREA)
    oil = cv2.xphoto.oilPainting(small, 3, 1)
    oil = cv2.resize(oil, (S, S), interpolation=cv2.INTER_CUBIC)
    oil = cv2.cvtColor(oil, cv2.COLOR_BGR2RGB).astype(np.float32) / 255
    src = cv2.GaussianBlur(img.astype(np.float32), (0, 0), 1.2)
    out = oil * 0.55 + src * 0.45
    # brush streaks: noise smeared along a diagonal
    noise = rng.random((S, S)).astype(np.float32)
    kern = np.zeros((31, 31), np.float32)
    cv2.line(kern, (0, 30), (30, 0), 1.0, 1)
    kern /= kern.sum()
    streak = cv2.filter2D(noise, -1, kern)
    streak = (streak - streak.mean()) / (streak.std() + 1e-6)
    out *= (1 + 0.035 * streak)[..., None]
    # canvas weave
    y, x = np.mgrid[0:S, 0:S]
    weave = (np.sin(x * 0.9) * np.sin(y * 0.9)) * 0.008
    out += weave[..., None]
    # vignette and a warm grade
    yy, xx = np.mgrid[0:S, 0:S] / S
    v = 1 - 0.75 * (((xx - 0.48) ** 2 + (yy - 0.45) ** 2) ** 0.9)
    out *= np.clip(v, 0.15, 1)[..., None]
    out = np.clip(out, 0, 1) ** 1.08 * np.array([1.04, 0.98, 0.88])
    # contrast: an S-curve, deeper shadows
    out = np.clip(out, 0, 1)
    out = out * out * (3 - 2 * out) * 0.6 + out * 0.4
    # tighter bust crop (the face was small under the big hat)
    a, b = int(0.1 * S), int(0.9 * S)
    t0, t1 = int(0.07 * S), int(0.87 * S)
    out = cv2.resize(out[t0:t1, a:b], (S, S), interpolation=cv2.INTER_CUBIC)
    return np.clip(out, 0, 1)


# ---------- C: ink and watercolour ------------------------------------------

def paper():
    g = cv2.GaussianBlur(rng.random((S, S)).astype(np.float32), (0, 0), 2)
    f = cv2.GaussianBlur(rng.random((S, S)).astype(np.float32), (0, 0), 30)
    p = 0.93 + 0.05 * (g - 0.5) + 0.05 * (f - 0.5)
    return np.dstack([p * 0.99, p * 0.96, p * 0.88])

def ink(sh):
    img = paper()
    pap = img.copy()
    edges = np.zeros((S, S), np.float32)
    for k in ORDER:
        m = sh[k]
        if k in ("nosebridge", "coin"):
            continue
        base = np.array(PAL[COL[k]], np.float32) / 255
        # wash: lighter, uneven, pooled at the edges; opaque over what is
        # under it (the paper shows through, not the layer below)
        wet = soft(m, 0.006)
        if k not in ("cheekL", "cheekR"):
            img = img * (1 - wet[..., None]) + pap * wet[..., None]
        pool = np.clip(wet - soft(wet, 0.02), 0, 1) * 1.4
        gran = cv2.GaussianBlur(rng.random((S, S)).astype(np.float32), (0, 0), 3)
        dens = (0.55 + 0.25 * gran + pool) * wet
        if k in ("cheekL", "cheekR"):
            dens = soft(m, 0.02) * 0.35
        washc = 1 - (1 - base) * 0.9
        img = img * (1 - dens[..., None] * (1 - washc))
        pass
    # ink only the visible boundaries: label each pixel with its topmost
    # shape, then draw where the label changes
    lab = np.zeros((S, S), np.int32)
    for i, k in enumerate(ORDER, 1):
        if k in ("nosebridge", "coin", "cheekL", "cheekR", "irisL", "irisR"):
            continue
        lab[sh[k] > 0.5] = i
    edges = ((lab != np.roll(lab, 1, 0)) | (lab != np.roll(lab, 1, 1))).astype(np.float32)
    # shading wash: a cool shadow on the side away from the light
    for k in SHADE_WASH:
        n = dome(sh[k])
        dark = np.clip(1 - (n * KEY).sum(2), 0, 1) * sh[k]
        dark = np.where(dark > 0.45, 0.22, 0.0) * sh[k]
        dark = soft(dark, 0.004)
        img = img * (1 - dark[..., None] * np.array([0.35, 0.3, 0.15]))
    # ink lines: thickened, wobbly, slightly broken
    w = cv2.dilate(edges, np.ones((4, 4), np.uint8))
    brk = (cv2.GaussianBlur(rng.random((S, S)).astype(np.float32), (0, 0), 12) > 0.42)
    w = soft(w * brk, 0.0015)
    img = img * (1 - w[..., None] * 0.85) + np.array([0.12, 0.08, 0.06]) * w[..., None] * 0.85
    # beard hatching
    if "beard" in sh:
        st = hair_strands(sh["beard"], (90, 35, 10), n=500, seed=9)
        img = img * (1 - st[..., 3:] * 0.6) + st[..., :3] * st[..., 3:] * 0.6
    # glints
    for (x, y, r) in GLINTS:
        g = soft(ellipse(x, y, r, r), 0.002)
        img = img * (1 - g[..., None]) + g[..., None]
    # soft frame edge, as on a page
    yy, xx = np.mgrid[0:S, 0:S] / S
    fade = np.clip(np.minimum.reduce([xx, yy, 1 - xx, 1 - yy]) / 0.06, 0, 1)
    img = pap * (1 - fade[..., None]) + img * fade[..., None]
    return crop(np.clip(img, 0, 1))

def crop(img):
    a, b = int(0.1 * S), int(0.9 * S)
    t0, t1 = int(0.07 * S), int(0.87 * S)
    return cv2.resize(img[t0:t1, a:b], (S, S), interpolation=cv2.INTER_CUBIC)


# ---------- A: pixel ---------------------------------------------------------

def bg_pixel():
    y, x = np.mgrid[0:S, 0:S] / S
    top = np.array([0.32, 0.56, 0.36]); bot = np.array([0.12, 0.26, 0.16])
    return (top * (1 - y[..., None]) + bot * y[..., None]).astype(np.float32)

def shade_flat(m, base, depth, k):
    if k in ("eyeL", "eyeR", "irisL", "irisR"):
        return np.ones((S, S, 1), np.float32) * (np.array(base, np.float32) / 255)
    return flat(m, base, depth=depth)

def pixel(sh, size=64, colors=30):
    img = crop(compose(sh, shade_flat, bg_pixel(),
                       {"eyeL", "eyeR", "irisL", "irisR", "mouth", "coin", "browL", "browR"}))
    # outline from the silhouette
    sil = np.zeros((S, S), np.float32)
    for k in ORDER:
        if k not in ("cheekL", "cheekR", "nosebridge"):
            sil = np.maximum(sil, sh[k])
    u8 = (img * 255).astype(np.uint8)
    small = cv2.resize(u8, (size, size), interpolation=cv2.INTER_AREA)
    pim = Image.fromarray(small).quantize(colors=colors, method=Image.MEDIANCUT,
                                          dither=Image.Dither.NONE).convert("RGB")
    arr = np.asarray(pim).copy()
    sil = crop(sil)
    sm = cv2.resize(sil, (size, size), interpolation=cv2.INTER_AREA) > 0.5
    edge = sm & ~cv2.erode(sm.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    arr[edge] = (arr[edge] * 0.35).astype(np.uint8)
    # inner lines between big parts (hat/face, beard/face, coat/beard)
    for a, b in (("brim", "face"), ("beard", "face"), ("beard", "coat"), ("crown", "brim")):
        ma = cv2.resize(crop(sh[a]), (size, size), interpolation=cv2.INTER_AREA) > 0.5
        mb = cv2.resize(crop(sh[b]), (size, size), interpolation=cv2.INTER_AREA) > 0.5
        border = ma & cv2.dilate(mb.astype(np.uint8), np.ones((2, 2), np.uint8)).astype(bool) & ~mb
        arr[border] = (arr[border] * 0.6).astype(np.uint8)
    # features placed by hand, as a pixel artist would (positions mapped
    # from the shapes' unit coordinates through the crop)
    def at(u, v):
        return int(round((u - 0.1) / 0.8 * size)), int(round((v - 0.07) / 0.8 * size))
    def put(u, v, c, dx=0, dy=0):
        x, y = at(u, v)
        x += dx; y += dy
        if 0 <= x < size and 0 <= y < size:
            arr[y, x] = c
    DK, IR, WH = (40, 22, 16), (60, 130, 50), (250, 246, 232)
    BR, TE, MO = (150, 60, 24), (236, 228, 205), (90, 28, 26)
    for (u, v) in ((0.404, 0.437), (0.527, 0.437)):
        put(u, v, DK, -1); put(u, v, IR); put(u, v, DK, 1)
        put(u, v, WH, 0, -1) if False else None
        put(u, v, WH, -1, 1) if False else None
    put(0.404, 0.437, WH, 0, -1); put(0.527, 0.437, WH, 0, -1)
    for dx in (-2, -1, 0, 1):
        put(0.404, 0.41, BR, dx); put(0.535, 0.405, BR, dx)
    put(0.535, 0.405, BR, 2, 1)
    put(0.448, 0.48, (255, 220, 200))                      # nose shine
    for dx in range(-3, 4):
        put(0.5, 0.588, MO, dx)
    for dx in range(-2, 3):
        put(0.5, 0.588, TE, dx, -1) if dx % 2 == 0 else None
    put(0.5, 0.588, MO, 4, -1); put(0.5, 0.588, MO, -4, -1)   # grin corners
    put(0.295, 0.617, (255, 160, 50)); put(0.295, 0.617, (255, 220, 120), 1)  # ember
    return arr


def save(arr, path, size=None, nearest=False):
    a = arr if arr.dtype == np.uint8 else (np.clip(arr, 0, 1) * 255).astype(np.uint8)
    im = Image.fromarray(a)
    if size:
        im = im.resize((size, size), Image.NEAREST if nearest else Image.LANCZOS)
    im.save(path)


if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    sh = shapes()
    which = sys.argv[2:] or ["painted", "ink", "pixel"]
    if "painted" in which:
        save(painted(sh), os.path.join(out, "lep_painted.png"), 512)
    if "ink" in which:
        save(ink(sh), os.path.join(out, "lep_ink.png"), 512)
    if "pixel" in which:
        px = pixel(sh)
        save(px, os.path.join(out, "lep_pixel64.png"))
        save(px, os.path.join(out, "lep_pixel.png"), 256, nearest=True)
