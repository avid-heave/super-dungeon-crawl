// 1. Living glyphs: the look of the portal and enemy cards, with the game's own
// code for it (glyphcard.js); the god is what looks over the edge.
(function () { "use strict"; var M = window.SDCPM, G = window.SDCG, gc = window.SDCGC, CS = 7, B = gc.parts(CS);
var LOOK = {
  okawaru: { set: "/\\|+x#=^", eye: "#9fdcff", pupil: "spark", eyes: [[9, ["dddddddd", "dddddddd"]], [18, ["dddddddd", "dddddddd"]]] },
  trog: { set: "!*^#%&x<>", eye: "#ff5038", pupil: "hot", eyes: [[10, ["##...", "####.", ".####"]], [20, ["...##", ".####", "####."]]] },
  tso: { set: "*+'.:oO=", eye: "#ffb42a", pupil: "slit", eyes: [[12, ["...#####...", ".#########.", "###########", ".#########.", "...#####..."]]] },
  kiku: { set: "%&8oO:?.", eye: "#c49aff", pupil: "spark", eyes: [[10, [".ddd.", "ddddd", "ddddd", ".ddd."]], [20, [".ddd.", "ddddd", "ddddd", ".ddd."]]] },
  ely: { set: "+*'o:.~=", eye: "#c9ffe2", pupil: "slit", eyes: [[9, [".####.", "######"]], [20, [".####.", "######"]]] } };
G.styles[1] = { w: 720, h: 262, top: 58, draw: function (e, C, o) { var L = LOOK[C.tile], P = { deep: C.deep, mid: C.mid, hue: C.hue, glow: C.glow, back: M.mix(C.deep, "#071211", .4), body: M.mix(C.glow, "#ece8e4", .7), ink: M.mix(C.deep, "#000000", .3), set: L.set.split(""), eye: L.eye, pupil: L.pupil, eyes: L.eyes };
  var nm = G.name(C), sz = 47, wd, TX = 270, col = 404; do { sz--; wd = gc.width("bold " + sz + "px", nm) + sz / 8 * (nm.length - 1) + sz * .7; } while (wd > col - (nm.length > 9 ? 40 : 90));
  var bh = Math.round(sz * 1.34 / CS) * CS, fs = 19; while (gc.width("bold " + fs + "px", C.line) > col + 26) fs--; var extra = C.then || C.rank, tall = bh + 22 + 26 + (extra ? 34 : 0), y = Math.round((262 - tall) / 2);
  var all = [B.panel(e, P, 720, 262), B.picture(e, P, 22, 19, function (use) { use(G.pix[C.tile]); }, 1, 2.5), B.bar(e, P, TX, y, wd, bh, 720 - TX - 14), gc.text(e, TX + Math.round(sz * .35), y, "bold " + sz + "px/" + bh + "px", P.ink, nm, .35, .25, "letter-spacing:" + sz / 8 + "px;")];
  y += bh + 22; all.push(gc.text(e, TX, y, fs + "px/26px", P.body, C.line.replace(/[“”]/g, '"'), .7, .45)); y += 34;
  if (C.then) all.push(gc.text(e, TX, y, "bold " + fs + "px/26px", P.glow, C.then, 1.25, .3));
  if (C.rank) { var pc = M.canvas(200, 26, "left:" + TX + "px;top:" + y + "px"); e.appendChild(pc); all.push(function (s) { var g = pc.g; g.clearRect(0, 0, 200, 26); for (var i = 0; i < 6; i++) for (var r = 0; r < 3; r++) for (var c = -r; c <= r; c++) { if (s < 1.1 + i * .12) continue; var lit = i < C.rank; g.fillStyle = lit ? (c || r < 2 ? P.hue : P.glow) : "rgba(255,255,255,.13)"; g.fillRect(i * 34 + 14 + c * 5, 4 + r * 6, 5, 6); if (lit) { g.fillStyle = P.ink; g.font = "bold 7px 'SDC Glyph',monospace"; g.fillText(P.set[(i * 7 + r * 5 + c + 9 + s * 2 | 0) % P.set.length], i * 34 + 14.5 + c * 5, 9.5 + r * 6); } } }); }
  all.push(B.watcher(e, P, 720)); window.SDCKIT.still = !!o.still; gc.run(e, all); if (C.mood === "wrath") G.shake(e, o, 6, 520); } };
})();
