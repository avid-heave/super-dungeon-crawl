// The three places: line icons, and tone pictures for the engraving.
(function () { "use strict"; var M = window.SDCPM;

// line icons, 100x100, stroke = currentColor
M.icon = {
 sewer: '<circle cx="50" cy="46" r="41"/><circle cx="50" cy="46" r="33"/><path d="M26 23v23M38 15.500v34M50 13v32M62 15.500v35M74 23v22M20 32h60"/>'
  + '<path d="M22 64c8-5 12 3 20-1s14-2 20 1 10-1 16 0"/><path d="M33 75c-1 8 1 13-2 22M43 78c0 7 2 11 0 19M54 79c-1 8 1 11 0 18M66 75c0 8-2 14 1 22"/><path d="M17 20l-4-4M83 20l4-4M9 46H4M91 46h5"/>',
 ossuary: '<path d="M50 3L97 50 50 97 3 50z"/><path d="M50 24c-15 0-24 10-24 22 0 8 4 12 8 15l1 9c0 3 2 4 5 4h20c3 0 5-1 5-4l1-9c4-3 8-7 8-15 0-12-9-22-24-22z"/>'
  + '<path d="M34 47c0-5 11-5 12 0s-3 9-6 9-6-4-6-9zM54 47c1-5 12-5 12 0s-3 9-6 9-7-4-6-9z" fill="currentColor"/><path d="M50 56l-3.500 7h7z" fill="currentColor"/><path d="M42 74v-6M47 74v-6M53 74v-6M58 74v-6"/>',
 volcano: '<path d="M4 92L33 44c2-4 5-5 8-3l4 4 6-3 5 4 5-5c3-2 6 0 8 3l27 48z"/><path d="M42 46c2 8-3 12-1 20 1 6 6 7 5 15-1 5-4 7-4 11M55 47c-1 7 4 10 3 17s4 8 6 14 1 9 3 14M49 45c0 12 2 18 0 27"/>'
  + '<path d="M46 34c-9-1-10-12-1-13-3-10 12-14 15-5 9-3 14 9 6 12 3 6-6 9-10 5"/><path d="M27 32l-5-6M74 33l6-5M20 45l-7-2M81 45l7-2"/>' };
M.iconSvg = function (k, size, sw, css) { return '<svg viewBox="-3 -3 106 106" width="' + size + '" height="' + size + '" style="overflow:visible;' + (css || "") + '" fill="none" stroke="currentColor" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round">' + M.icon[k] + "</svg>"; };

M.skull = function (g, x, y, r, tone, dark) { g.fillStyle = tone; g.beginPath(); g.ellipse(x, y, r, r * .95, 0, 0, 7); g.fill(); g.beginPath(); g.rect(x - r * .52, y + r * .5, r * 1.04, r * .75); g.fill();
  g.fillStyle = dark; g.beginPath(); g.ellipse(x - r * .4, y + r * .12, r * .27, r * .31, .2, 0, 7); g.ellipse(x + r * .4, y + r * .12, r * .27, r * .31, -.2, 0, 7); g.fill();
  g.beginPath(); g.moveTo(x, y + r * .36); g.lineTo(x - r * .13, y + r * .64); g.lineTo(x + r * .13, y + r * .64); g.fill();
  g.lineWidth = r * .07; g.strokeStyle = dark; g.beginPath(); for (var i = -1; i < 2; i++) { g.moveTo(x + i * r * .24, y + r * .84); g.lineTo(x + i * r * .24, y + r * 1.25); } g.stroke(); };
M.rat = function (g, x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, Math.abs(s)); g.fillStyle = g.strokeStyle = col; g.beginPath();
  g.moveTo(44, -6); g.quadraticCurveTo(38, -15, 30, -15); g.quadraticCurveTo(29, -21, 24, -19); g.quadraticCurveTo(22, -17, 23, -14); g.quadraticCurveTo(6, -26, -10, -16); g.quadraticCurveTo(-20, -9, -18, 0); g.lineTo(-10, 0); g.lineTo(-4, -3); g.lineTo(12, -3); g.lineTo(14, 0); g.lineTo(21, 0); g.lineTo(21, -4); g.quadraticCurveTo(34, -2, 44, -6); g.fill();
  g.lineWidth = 2; g.lineCap = "round"; g.beginPath(); g.moveTo(-17, -3); g.bezierCurveTo(-32, 2, -34, -14, -50, -8); g.stroke(); g.restore(); };
M.hero = function (g, x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(-6, 0); g.lineTo(-5, -17); g.lineTo(0, -17); g.lineTo(-1, 0); g.moveTo(3, 0); g.lineTo(2, -17); g.lineTo(7, -17); g.lineTo(8, 0); g.fill();
  g.beginPath(); g.moveTo(-3, -37); g.quadraticCurveTo(-9, -34, -10, -24); g.quadraticCurveTo(-12, -14, -16, -8); g.lineTo(-9, -10); g.lineTo(-5, -7); g.lineTo(0, -11); g.lineTo(6, -8); g.quadraticCurveTo(9, -22, 6, -34); g.lineTo(3, -37); g.fill();
  g.beginPath(); g.arc(0.500, -40.500, 4.600, 0, 7); g.fill(); g.beginPath(); g.moveTo(-10, -42); g.quadraticCurveTo(-3, -44, -3, -50); g.lineTo(4, -50.500); g.quadraticCurveTo(4, -44, 11, -43); g.quadraticCurveTo(0, -39, -10, -42); g.fill();
  g.lineWidth = 3.200; g.beginPath(); g.moveTo(5, -32); g.lineTo(12, -30); g.lineTo(17, -37); g.stroke(); g.lineWidth = 1.900; g.beginPath(); g.moveTo(15.500, -31); g.lineTo(19, -46); g.moveTo(-7, -13); g.lineTo(-19, -1); g.stroke();
  g.beginPath(); g.moveTo(17, -46); g.quadraticCurveTo(14, -52, 20, -58); g.quadraticCurveTo(24, -51, 21, -46); g.fill(); g.restore(); };

// tone picture (greys) + region picture (which way the engraver's lines run)
var T = { };
function both(t, r, id, tone, f) { t.save(); t.fillStyle = t.strokeStyle = tone; f(t); t.restore(); r.save(); r.fillStyle = r.strokeStyle = "rgb(" + id * 20 + ",0,0)"; f(r); r.restore(); }
function grey(v) { v = Math.round(v * 255); return "rgb(" + v + "," + v + "," + v + ")"; }
T.sewer = function (t, r, w, h, R) { var cx = w * .60, cy = h * .46, i, x, y;
  for (y = 0, i = 0; y < h; y += 15, i++) for (x = -20 + (i % 2) * 17; x < w; x += 34) { var v = .60 + R() * .28; both(t, r, i % 3 ? 0 : 5, grey(v), function (g) { g.fillRect(x + 1.2, y + 1.2, 31.600, 12.800); }); t.fillStyle = grey(.2); t.fillRect(x - .6, y, 1.6, 15); t.fillRect(x, y - .6, 34, 1.6); }
  var sh = t.createRadialGradient(cx, cy, 70, cx, cy, 190); sh.addColorStop(0, "rgba(0,0,0,.5)"); sh.addColorStop(1, "rgba(0,0,0,0)"); t.fillStyle = sh; t.fillRect(0, 0, w, h);
  both(t, r, 2, grey(.62), function (g) { g.beginPath(); g.arc(cx, cy, 82, 0, 7); g.fill(); });
  var rim = t.createLinearGradient(cx - 70, cy - 70, cx + 70, cy + 70); rim.addColorStop(0, grey(1)); rim.addColorStop(.45, grey(.6)); rim.addColorStop(1, grey(.12)); t.fillStyle = rim; t.beginPath(); t.arc(cx, cy, 82, 0, 7); t.fill();
  for (i = 0; i < 14; i++) { var a = i / 14 * 6.283; t.fillStyle = grey(.06); t.beginPath(); t.arc(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74, 3.4, 0, 7); t.fill(); t.fillStyle = grey(1); t.beginPath(); t.arc(cx + Math.cos(a) * 74 - 1, cy + Math.sin(a) * 74 - 1, 1.500, 0, 7); t.fill(); }
  both(t, r, 1, grey(0), function (g) { g.beginPath(); g.arc(cx, cy, 65, 0, 7); g.fill(); });
  for (i = 5; i > 0; i--) { t.strokeStyle = grey(.10 + (5 - i) * .13); t.lineWidth = 2.5; t.beginPath(); t.arc(cx - 3 + i, cy + 6 - i, 10 + i * 9.500, Math.PI * .95, Math.PI * 2.05); t.stroke(); }
  var gl = t.createRadialGradient(cx, cy + 4, 1, cx, cy + 4, 26); gl.addColorStop(0, grey(1)); gl.addColorStop(1, "rgba(255,255,255,0)"); t.fillStyle = gl; t.beginPath(); t.arc(cx, cy + 4, 26, 0, 7); t.fill();
  // bars
  for (i = -3; i < 4; i++) { var bx = cx + i * 17, top = cy - Math.sqrt(65 * 65 - i * i * 289); both(t, r, 0, grey(.06), function (g) { g.fillRect(bx - 3.500, top, 7, cy - 6 - top); g.beginPath(); g.moveTo(bx - 3.500, cy - 6); g.lineTo(bx, cy + 4); g.lineTo(bx + 3.500, cy - 6); g.fill(); }); t.fillStyle = grey(.95); t.fillRect(bx - 2.4, top, 1.7, cy - 7 - top); }
  // water
  both(t, r, 3, grey(.96), function (g) { g.beginPath(); g.moveTo(cx - 52, cy + 38); g.quadraticCurveTo(cx, cy + 26, cx + 52, cy + 38); g.bezierCurveTo(cx + 48, cy + 80, cx + 60, h - 34, cx + 78, h - 18); g.lineTo(cx - 78, h - 18); g.bezierCurveTo(cx - 60, h - 34, cx - 48, cy + 80, cx - 52, cy + 38); g.fill(); });
  for (i = 0; i < 26; i++) { x = cx - 48 + R() * 96; t.strokeStyle = grey(.15 + R() * .3); t.lineWidth = 1 + R() * 2.4; t.beginPath(); y = cy + 40 + R() * 40; t.moveTo(x, y); t.lineTo(x + (x - cx) * .22, y + 22 + R() * 44); t.stroke(); }
  both(t, r, 0, grey(.42), function (g) { g.beginPath(); g.ellipse(cx - 10, h - 10, 200, 17, 0, 0, 7); g.fill(); });
  for (i = 0; i < 22; i++) { t.strokeStyle = grey(R() < .5 ? 1 : .1); t.lineWidth = 1.6; t.beginPath(); x = cx - 170 + R() * 320; y = h - 22 + R() * 22; t.moveTo(x, y); t.lineTo(x + 14 + R() * 26, y); t.stroke(); }
  var tg = t.createRadialGradient(92, h - 78, 2, 92, h - 78, 70); tg.addColorStop(0, "rgba(255,255,255,1)"); tg.addColorStop(1, "rgba(255,255,255,0)"); t.fillStyle = tg; t.fillRect(0, 0, w, h);
  both(t, r, 3, grey(0), function (g) { M.hero(g, 74, h - 17, 1.15, g.fillStyle); M.rat(g, 236, h - 17, -.42, g.fillStyle); }); };
T.ossuary = function (t, r, w, h, R) { var cx = w * .60, i, x, y, a;
  both(t, r, 0, grey(.7), function (g) { g.fillRect(0, 0, w, h); });
  for (y = 0, i = 0; y < h; y += 24, i++) for (x = -30 + (i % 2) * 26; x < w; x += 52) { both(t, r, i % 2 ? 0 : 4, grey(.5 + R() * .35), function (g) { g.fillRect(x + 1.5, y + 1.5, 49, 21); }); t.fillStyle = grey(.15); t.fillRect(x, y, 1.700, 24); t.fillRect(x, y, 52, 1.700); }
  var sh = t.createRadialGradient(cx, h * .55, 60, cx, h * .55, 200); sh.addColorStop(0, "rgba(0,0,0,.65)"); sh.addColorStop(1, "rgba(0,0,0,0)"); t.fillStyle = sh; t.fillRect(0, 0, w, h);
  both(t, r, 0, grey(0), function (g) { g.beginPath(); g.arc(cx, h * .5, 56, Math.PI, 0); g.lineTo(cx + 56, h); g.lineTo(cx - 56, h); g.fill(); });
  // steps and light inside
  for (i = 0; i < 6; i++) { both(t, r, 0, grey(.16 + i * .1), function (g) { g.fillRect(cx - 46 + i * 5, h - 40 - i * 11, 92 - i * 10, 5); }); }
  var gl = t.createRadialGradient(cx, h * .42, 1, cx, h * .42, 34); gl.addColorStop(0, grey(1)); gl.addColorStop(1, "rgba(255,255,255,0)"); t.fillStyle = gl; t.beginPath(); t.arc(cx, h * .42, 34, 0, 7); t.fill();
  for (i = 0; i <= 10; i++) { a = Math.PI + i / 10 * Math.PI; x = cx + Math.cos(a) * 71; y = h * .5 + Math.sin(a) * 71; both(t, r, 2, grey(.95), function (g) { M.skull(g, x, y, 11.500, g.fillStyle, g === t ? grey(0) : g.fillStyle); }); }
  for (i = 0; i < 4; i++) [-1, 1].forEach(function (s) { x = cx + s * 71; y = h * .5 + 24 + i * 24; both(t, r, 2, grey(i < 3 ? .95 : .8), function (g) { M.skull(g, x, y, 11.500, g.fillStyle, g === t ? grey(0) : g.fillStyle); }); });
  t.fillStyle = grey(.1); // shade under skulls at the right
  both(t, r, 3, grey(.97), function (g) { g.beginPath(); g.moveTo(cx + 18, h * .2 + 14); g.lineTo(cx + 27, h * .2 + 14); g.quadraticCurveTo(cx + 26, h * .6, cx + 52, h - 26); g.lineTo(cx - 6, h - 26); g.quadraticCurveTo(cx + 18, h * .6, cx + 18, h * .2 + 14); g.fill(); });
  both(t, r, 5, grey(.88), function (g) { g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(60, h - 24, 130, h - 18); g.quadraticCurveTo(cx - 40, h - 12, cx + 22, h - 38); g.quadraticCurveTo(cx + 90, h - 6, w, h - 26); g.lineTo(w, h); g.fill(); });
  for (i = 0; i < 40; i++) { x = R() * w; y = h - 3 - R() * 16; t.strokeStyle = grey(.35); t.lineWidth = 1; t.beginPath(); t.moveTo(x, y); t.lineTo(x + 9, y - 1.500); t.stroke(); }
  var tg = t.createRadialGradient(92, h - 82, 2, 92, h - 82, 72); tg.addColorStop(0, "rgba(255,255,255,1)"); tg.addColorStop(1, "rgba(255,255,255,0)"); t.fillStyle = tg; t.fillRect(0, 0, w, h);
  both(t, r, 3, grey(0), function (g) { M.hero(g, 74, h - 18, 1.15, g.fillStyle); }); };
T.volcano = function (t, r, w, h, R) { var cx = w * .62, i, x, y;
  both(t, r, 0, grey(.86), function (g) { g.fillRect(0, 0, w, h); });
  // smoke
  for (i = 0; i < 90; i++) { var k = i / 90; x = cx - k * k * 190 + (R() - .5) * 40 * (k + .3); y = h * .30 - Math.sin(k * 1.700) * h * .17 + (R() - .5) * 16; var q = 7 + k * 13 + R() * 6; both(t, r, 2, grey(.12 + R() * .2), function (g) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }); t.fillStyle = grey(.55 + R() * .4); t.beginPath(); t.arc(x - q * .25, y - q * .3, q * .62, 0, 7); t.fill(); }
  both(t, r, 5, grey(.62), function (g) { g.beginPath(); g.moveTo(0, h * .8); g.lineTo(60, h * .55); g.lineTo(110, h * .72); g.lineTo(150, h * .6); g.lineTo(220, h); g.lineTo(0, h); g.fill(); });
  both(t, r, 4, grey(.5), function (g) { g.beginPath(); g.moveTo(cx - 170, h); g.lineTo(cx - 92, h * .62); g.lineTo(cx - 34, h * .28); g.lineTo(cx - 18, h * .33); g.lineTo(cx, h * .29); g.lineTo(cx + 18, h * .34); g.lineTo(cx + 34, h * .27); g.lineTo(cx + 84, h * .58); g.lineTo(cx + 160, h); g.fill(); });
  both(t, r, 5, grey(.16), function (g) { g.beginPath(); g.moveTo(cx + 34, h * .27); g.lineTo(cx + 84, h * .58); g.lineTo(cx + 160, h); g.lineTo(cx + 50, h); g.lineTo(cx + 34, h * .6); g.fill(); });
  for (i = 0; i < 34; i++) { x = cx - 120 + R() * 220; y = h * .45 + R() * h * .5; if (Math.abs(x - cx) > (y - h * .2) * .8) continue; t.strokeStyle = grey(R() < .5 ? .95 : .03); t.lineWidth = 1 + R() * 2; t.beginPath(); t.moveTo(x, y); t.lineTo(x + (x < cx ? -1 : 1) * (6 + R() * 12), y + 12 + R() * 16); t.stroke(); }
  // cave mouth with lava
  both(t, r, 1, grey(0), function (g) { g.beginPath(); g.moveTo(cx - 48, h); g.lineTo(cx - 44, h * .72); g.lineTo(cx - 26, h * .56); g.lineTo(cx - 4, h * .51); g.lineTo(cx + 20, h * .57); g.lineTo(cx + 38, h * .72); g.lineTo(cx + 42, h); g.fill(); });
  var gl = t.createRadialGradient(cx - 3, h * .8, 4, cx - 3, h * .8, 40); gl.addColorStop(0, grey(1)); gl.addColorStop(.5, "rgba(255,255,255,.7)"); gl.addColorStop(1, "rgba(255,255,255,0)"); t.fillStyle = gl; t.beginPath(); t.arc(cx - 3, h * .8, 40, 0, 7); t.fill();
  both(t, r, 3, grey(1), function (g) { g.beginPath(); g.moveTo(cx - 14, h * .8); g.bezierCurveTo(cx - 30, h * .9, cx - 60, h * .93, cx - 84, h); g.lineTo(cx + 34, h); g.bezierCurveTo(cx + 24, h * .9, cx + 18, h * .88, cx + 10, h * .8); g.fill();
    g.beginPath(); g.moveTo(cx - 6, h * .3); g.bezierCurveTo(cx - 14, h * .4, cx + 4, h * .42, cx - 5, h * .52); g.lineTo(cx + 6, h * .52); g.bezierCurveTo(cx + 14, h * .42, cx, h * .38, cx + 9, h * .31); g.fill(); });
  for (i = 0; i < 14; i++) { t.strokeStyle = grey(.2); t.lineWidth = 1.500; x = cx - 30 + R() * 50; y = h * .86 + R() * 16; t.beginPath(); t.moveTo(x, y); t.lineTo(x - 12, y + 10); t.stroke(); }
  for (i = 0; i < 24; i++) { var a = -Math.PI * (.15 + R() * .7), d = 26 + R() * 70; t.fillStyle = grey(.02); t.beginPath(); t.arc(cx + Math.cos(a) * d, h * .3 + Math.sin(a) * d, 1.2 + R() * 1.6, 0, 7); t.fill(); }
  var tg = t.createRadialGradient(92, h - 78, 2, 92, h - 78, 60); tg.addColorStop(0, "rgba(255,255,255,.9)"); tg.addColorStop(1, "rgba(255,255,255,0)"); t.fillStyle = tg; t.fillRect(0, 0, w, h);
  both(t, r, 3, grey(0), function (g) { M.hero(g, 74, h - 12, 1.15, g.fillStyle); }); };

// turn a tone picture into engraved lines; o.reveal 0..1 lets the ink spread
M.engrave = function (kind, w, h, ink) { var t = M.canvas(w, h), r = M.canvas(w, h), out = M.canvas(w, h), R = M.rng(7); t.g.fillStyle = "#fff"; t.g.fillRect(0, 0, w, h); T[kind](t.g, r.g, w, h, R);
  var td = t.g.getImageData(0, 0, t.width, t.height).data, rd = r.g.getImageData(0, 0, t.width, t.height).data, cx = w * .6, cy = h * .46, I = M.rgb(ink), W = t.width, per = 2.900;
  M.pixels(out, function (x, y, p) { var i = (Math.round(y * M.S) * W + Math.round(x * M.S)) * 4, L = td[i] / 255, id = Math.round(rd[i] / 20);
    var ex = Math.min(x / (w * .30), (w - x) / 34, y / 26, (h - y) / 12), n = M.fbm(x * .03, y * .03 + 5, 3); L = L + (1 - L) * (1 - M.ss(n * .55, n * .55 + .5, ex)); if (L > .97) return;
    var wob = (M.noise(x * .05, y * .05) - .5) * 5, dx = x - cx, dy = y - cy, a;
    if (id === 0) a = y + wob; else if (id === 1) a = Math.hypot(dx, dy); else if (id === 2) a = Math.atan2(dy, dx) * 60; else if (id === 3) a = x + wob * 1.500 - dx * dy * .0018; else if (id === 4) a = (x + y) * .72 + wob; else a = (x - y) * .72 + wob;
    var c = 1 - L, tri = Math.abs((((a / per) % 1) + 1) % 1 * 2 - 1), v = M.ss(-.18, .18, c * 1.05 - tri);
    if (c > .5) { var b = id === 4 || id === 0 ? (x - y) * .72 : (x + y) * .72, t2 = Math.abs((((b / per) % 1) + 1) % 1 * 2 - 1); v = Math.max(v, M.ss(-.18, .18, (c - .5) * 1.700 - t2)); }
    if (c > .92) v = 1; v *= .88 + M.noise(x * .9, y * .9) * .16;
    p[0] = I[0]; p[1] = I[1]; p[2] = I[2]; p[3] = 255 * M.clamp(v, 0, 1); });
  return out; };
})();
