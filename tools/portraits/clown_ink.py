"""Clown portrait in the storybook ink style (version C), session 07.
    python3 clown_ink.py OUTDIR
Reuses lep.py's ink renderer with the clown's shapes and palette."""
import sys, os
import numpy as np
import lep
from lep import poly, ellipse, line_mask, soft

def shapes():
    sh = {}
    sh["suitL"] = poly([(0.06, 1.02), (0.1, 0.85), (0.24, 0.76), (0.4, 0.73), (0.5, 0.73),
                        (0.5, 1.02)])
    sh["suitR"] = poly([(0.5, 0.73), (0.62, 0.73), (0.78, 0.77), (0.92, 0.86), (0.96, 1.02),
                        (0.5, 1.02)])
    dots = []
    for (x, y) in ((0.18, 0.88), (0.3, 0.95), (0.24, 1.0), (0.4, 0.86), (0.14, 0.97)):
        dots.append(ellipse(x, y, 0.022, 0.022))
    sh["dotsY"] = np.maximum.reduce(dots) * sh["suitL"]
    dots = []
    for (x, y) in ((0.62, 0.88), (0.74, 0.94), (0.84, 0.9), (0.68, 1.0), (0.88, 0.99)):
        dots.append(ellipse(x, y, 0.022, 0.022))
    sh["dotsW"] = np.maximum.reduce(dots) * sh["suitR"]
    # ruff: scallops along an arc
    ruff = [ellipse(0.5, 0.72, 0.27, 0.07)]
    for i in range(11):
        t = i / 10
        x = 0.25 + 0.5 * t
        y = 0.75 + 0.03 * (1 - (2 * t - 1) ** 2)
        ruff.append(ellipse(x, y, 0.045, 0.04))
    sh["ruff"] = np.maximum.reduce(ruff)
    # hair puffs
    puffs = []
    for (x, y, r) in ((0.27, 0.36, 0.07), (0.23, 0.46, 0.075), (0.27, 0.57, 0.065),
                      (0.73, 0.36, 0.07), (0.77, 0.46, 0.075), (0.73, 0.57, 0.065)):
        puffs.append(ellipse(x, y, r, r))
    sh["hair"] = np.maximum.reduce(puffs)
    sh["face"] = ellipse(0.5, 0.48, 0.17, 0.21)
    # cone hat, tilted, with stripes and a pompom
    sh["hat"] = poly([(0.37, 0.3), (0.63, 0.28), (0.565, 0.115), (0.545, 0.11)], smooth=False)
    stripes = [poly([(0.39, 0.25), (0.62, 0.235), (0.615, 0.205), (0.4, 0.22)], smooth=False),
               poly([(0.43, 0.2), (0.61, 0.19), (0.605, 0.17), (0.44, 0.18)], smooth=False),
               poly([(0.49, 0.15), (0.585, 0.145), (0.58, 0.13), (0.5, 0.135)], smooth=False)]
    sh["stripes"] = np.maximum.reduce(stripes) * (sh["hat"] > 0.5)
    sh["pom"] = ellipse(0.555, 0.11, 0.032, 0.032)
    # face paint
    sh["diaL"] = poly([(0.43, 0.35), (0.46, 0.43), (0.43, 0.52), (0.4, 0.43)], smooth=False)
    sh["diaR"] = poly([(0.57, 0.35), (0.6, 0.43), (0.57, 0.52), (0.54, 0.43)], smooth=False)
    sh["eyeL"] = ellipse(0.43, 0.43, 0.025, 0.02)
    sh["eyeR"] = ellipse(0.57, 0.43, 0.025, 0.02)
    sh["irisL"] = ellipse(0.435, 0.435, 0.012, 0.013)
    sh["irisR"] = ellipse(0.565, 0.435, 0.012, 0.013)
    sh["browL"] = line_mask([(0.39, 0.36), (0.43, 0.33), (0.47, 0.35)], 0.008)
    sh["browR"] = line_mask([(0.53, 0.35), (0.57, 0.33), (0.61, 0.36)], 0.008)
    sh["smile"] = poly([(0.38, 0.555), (0.44, 0.6), (0.5, 0.615), (0.56, 0.6), (0.62, 0.555),
                        (0.6, 0.59), (0.55, 0.64), (0.5, 0.65), (0.45, 0.64), (0.4, 0.59)])
    sh["mouth"] = poly([(0.43, 0.6), (0.5, 0.618), (0.57, 0.6), (0.55, 0.625), (0.5, 0.635),
                        (0.45, 0.625)])
    sh["nose"] = ellipse(0.5, 0.505, 0.045, 0.042)
    sh["cheekL"] = ellipse(0.39, 0.54, 0.03, 0.022)
    sh["cheekR"] = ellipse(0.61, 0.54, 0.03, 0.022)
    return sh

lep.ORDER = ["suitL", "suitR", "dotsY", "dotsW", "ruff", "hair", "face", "cheekL", "cheekR",
             "diaL", "diaR", "eyeL", "eyeR", "irisL", "irisR", "browL", "browR",
             "smile", "mouth", "nose", "hat", "stripes", "pom"]
lep.PAL.update({"pink": (226, 120, 170), "blue": (90, 130, 220), "yellow": (240, 210, 80),
                "white": (250, 248, 240), "paint": (248, 244, 236), "orange": (240, 130, 40),
                "red": (220, 40, 50), "dkred": (110, 20, 30), "hatg": (70, 170, 80),
                "dia": (70, 110, 210), "dark": (40, 30, 40), "blush": (240, 150, 160)})
lep.COL = {"suitL": "pink", "suitR": "blue", "dotsY": "yellow", "dotsW": "white",
           "ruff": "white", "hair": "orange", "face": "paint", "cheekL": "blush",
           "cheekR": "blush", "diaL": "dia", "diaR": "dia", "eyeL": "eye", "eyeR": "eye",
           "irisL": "dark", "irisR": "dark", "browL": "dark", "browR": "dark",
           "smile": "red", "mouth": "dkred", "nose": "red", "hat": "hatg",
           "stripes": "yellow", "pom": "yellow"}
lep.GLINTS = [(0.43, 0.428, 0.004), (0.56, 0.428, 0.004)]
lep.SHADE_WASH = ("face", "suitL", "suitR", "hair", "hat", "ruff", "nose")

if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    img = lep.ink(shapes())
    lep.save(img, os.path.join(out, "clown_ink.png"), 512)
