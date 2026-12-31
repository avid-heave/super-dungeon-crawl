// Name plate, set again (session 19): one left margin, even line breaks, and a bar
// that has a reason to end where it ends. Texts 7-10 of the living glyphs popup.
(function () { "use strict"; var M = window.SDCPM, T = M.texts, MONO = "PMMono,PMAnon,'Anonymous Pro','DejaVu Sans Mono',Menlo,monospace", X = 270;
var even = { sewer: ["Hurry and find it before", "the portal rusts away!"], ossuary: ["Hurry and find it before", "the portal is buried!"], volcano: ["Hurry and find it before", "the entrance collapses!"] };
var mg = document.createElement("canvas").getContext("2d");
function wide(font, s, track) { mg.font = font; return mg.measureText(s).width + (track || 0) * s.length; }
function ink(P) { return M.mix(P.deep, "#000000", .3); }
function bar(c, y, w, h) { var b = M.el("div", "position:absolute;left:" + X + "px;top:" + y + "px;width:" + w + "px;height:" + h + "px;background:" + c.P.hue, null, c.e); M.play(b, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 260, delay: 250, easing: "steps(10)" }, c.o); return b; }
function title(c, y, size, h, pad, track) { c.x = X + pad; c.add(y, "bold " + size + "px/" + h + "px " + MONO, ink(c.P), c.P.title, 350, 250, "letter-spacing:" + track + "px"); c.x = X; }
// what you hear on one line, then two pairs of near-equal lines, the warning a little apart
function body(c, y) { var f = "15px/22px " + MONO, a = c.P.line.split(" to " + c.P.a); c.x = X; c.add(y, f, c.C.body, c.P.sense, 650, 350); c.add(y + 34, f, c.C.body, a[0], 1050, 200); c.add(y + 56, f, c.C.body, "to " + c.P.a + a[1], 1250, 250); c.add(y + 98, "bold " + f, c.C.name, even[c.k][0], 1600, 250); c.add(y + 120, "bold " + f, c.C.name, even[c.k][1], 1850, 250); }

// solid behind the word, then breaking up into the panel's own characters
function crumb(c, y0, size, rows, pad, tr, right) { var H = rows * 7, w = Math.ceil((wide("bold " + size + "px " + MONO, c.P.title, tr) - tr + pad * 2 - 4) / 7) * 7, cs = 7, n = Math.min(18, Math.floor((right - X - w) / cs)), R = M.rng(8), set = M.sets[c.k], cv = M.canvas(w + n * cs, H, "left:" + X + "px;top:" + y0 + "px"), g = cv.g, cells = [], x, y; c.e.appendChild(cv);
  for (x = -2; x < n; x++) for (y = 0; y < rows; y++) { var p = 1 - (x + 1.5) / n; if (x < 1 || R() < Math.pow(p, 1.25) + (M.noise(x * .5, y * .9) - .5) * .5) cells.push({ x: x, y: y, r: R(), p: p, bg: x < 2 || R() < p * 1.05 }); }
  M.loop(c.e, c.o, function (s) { if (c.o.still) s = 9; var t = M.clamp((s - .25) / .3, 0, 1); g.clearRect(0, 0, w + n * cs, H); g.fillStyle = c.P.hue; g.fillRect(0, 0, (w - 2 * cs) * t, H); if (t < 1) return; g.font = "bold 8.500px PMAnon,'Anonymous Pro','DejaVu Sans Mono',Menlo,monospace"; g.textAlign = "center"; g.textBaseline = "middle"; cells.forEach(function (q) { if (s < .55 + (q.x + 2) * .025) return; var a = w + q.x * cs, b = q.y * cs, ch = set[(q.r * 97 + s * (.5 + q.r) | 0) % set.length]; if (q.bg) { g.fillStyle = M.mix(c.P.hue, c.C.back, (1 - q.p) * .6); g.fillRect(a, b, cs + .3, cs + .3); } g.fillStyle = q.bg ? ink(c.P) : c.P.hue; g.globalAlpha = q.x < 0 ? .45 : 1; g.fillText(ch, a + 3.5, b + 4); g.globalAlpha = 1; }); });
  title(c, y0, size, H, pad, tr); }

function single(c) { var f = "15px/22px " + MONO; c.x = X; c.add(124, f, c.C.body, c.P.sense, 650, 350); c.add(154, f, c.C.body, c.P.line, 1050, 400); c.add(198, "bold " + f, c.C.name, c.P.hurry, 1550, 450); }
T.push({ name: "Snug label", w: 604, h: 274, draw: function (c) { var tr = 5, w = wide("bold 36px " + MONO, c.P.title, tr) - tr + 28; bar(c, 32, w, 48); title(c, 32, 36, 48, 14, tr); body(c, 100); } });
T.push({ name: "Crumbling label", w: 604, h: 274, draw: function (c) { crumb(c, 32, 36, 7, 14, 5, 580); body(c, 101); } });
T.push({ name: "Matched width", w: 610, h: 274, draw: function (c) { var f = "15px " + MONO, w = Math.max(wide(f, c.P.sense), 300), n = c.P.title.length, lw = wide("bold 38px " + MONO, "M"), pad = 16, tr = (w - pad * 2 - lw * n) / (n - 1); bar(c, 32, w, 48); title(c, 32, 38, 48, pad, tr); body(c, 100); } });
T.push({ name: "One line each", w: 704, h: 262, draw: function (c) { var tr = 6, w = wide("bold 46px " + MONO, c.P.title, tr) - tr + 32; bar(c, 38, w, 60); title(c, 38, 46, 60, 16, tr); single(c); } });
T.push({ name: "One line each, crumbling label", w: 704, h: 262, draw: function (c) { crumb(c, 36, 46, 9, 16, 6, 684); single(c); } });
})();
