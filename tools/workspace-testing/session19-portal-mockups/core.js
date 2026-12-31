// Mockups of the "timed portal" popup (session 19). Original drawings made in
// code; each variant borrows one idea from a game the owner likes, none of its
// art. sdc_portal_mock(variant, portal, host, {still:true}).
(function () {
"use strict";
var M = window.SDCPM = { variants: {}, S: 2 };

M.portals = {
  sewer: { title: "SEWER", a: "a sewer", sense: "You hear the sound of rushing water.",
    line: "There is an entrance to a sewer on this level.",
    hurry: "Hurry and find it before the portal rusts away!", until: "before the portal rusts away",
    deep: "#07100c", dark: "#14251a", mid: "#4d6b33", hue: "#8fae45", glow: "#d3f07a", accent: "#b5562a", ink: "#7a3418" },
  ossuary: { title: "OSSUARY", a: "an ossuary", sense: "You hear the hiss of flowing sand.",
    line: "There is an entrance to an ossuary on this level.",
    hurry: "Hurry and find it before the portal is buried!", until: "before the portal is buried",
    deep: "#120b05", dark: "#2b1b0d", mid: "#80592a", hue: "#d59b3c", glow: "#ffe2a0", accent: "#efe3c8", ink: "#6b4712" },
  volcano: { title: "VOLCANO", a: "a volcano", sense: "You feel an oppressive heat about you.",
    line: "There is an entrance to a volcano on this level.",
    hurry: "Hurry and find it before the entrance collapses!", until: "before the entrance collapses",
    deep: "#120404", dark: "#30090a", mid: "#8a1d10", hue: "#ee5a1c", glow: "#ffc648", accent: "#ff7a2a", ink: "#8a1a0c" }
};

M.rng = function (s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
function h2(x, y) { var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
M.noise = function (x, y) { var a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  var p = h2(a, b), q = h2(a + 1, b), r = h2(a, b + 1), s = h2(a + 1, b + 1); return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v; };
M.fbm = function (x, y, o) { var t = 0, a = .5, k = 0; for (o = o || 4; o--;) { t += a * M.noise(x, y); k += a; a *= .5; x = x * 2.03 + 11; y = y * 2.03 + 7; } return t / k; };
M.rgb = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); };
M.mix = function (a, b, t) { a = M.rgb(a); b = M.rgb(b); return "#" + a.map(function (v, i) { return ("0" + Math.round(v + (b[i] - v) * t).toString(16)).slice(-2); }).join(""); };
M.rgba = function (h, a) { return "rgba(" + M.rgb(h).join(",") + "," + a + ")"; };
M.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
M.ss = function (a, b, x) { x = M.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

M.canvas = function (w, h, css) { var c = document.createElement("canvas"); c.width = Math.round(w * M.S); c.height = Math.round(h * M.S);
  c.style.cssText = "position:absolute;left:0;top:0;width:" + w + "px;height:" + h + "px;" + (css || ""); c.g = c.getContext("2d"); c.g.scale(M.S, M.S); return c; };
M.el = function (tag, css, html, parent) { var e = document.createElement(tag); e.style.cssText = css; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
// per-pixel pass over a canvas: f(x, y, px) with px = [r,g,b,a] changed in place
M.pixels = function (c, f) { var g = c.g, w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), a = d.data, p = [0, 0, 0, 0], s = M.S;
  for (var y = 0, i = 0; y < h; y++) for (var x = 0; x < w; x++, i += 4) { p[0] = a[i]; p[1] = a[i + 1]; p[2] = a[i + 2]; p[3] = a[i + 3]; f(x / s, y / s, p); a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2]; a[i + 3] = p[3]; }
  g.putImageData(d, 0, 0); };

// a torn sheet: base colour, stains and fibres, darker towards a ragged edge
M.paper = function (w, h, o) { var c = M.canvas(w, h), b = M.rgb(o.base), e = M.rgb(o.edge), sd = o.seed || 1, rag = o.rag == null ? 9 : o.rag;
  M.pixels(c, function (x, y, p) {
    var d = Math.min(x, y, w - x, h - y) - 2;
    var n = M.fbm(x * .035 + sd, y * .035, 4), f = M.fbm(x * .16 + sd * 3, y * .16 + 40, 3), t = d - rag * (n * 1.1 + f * .9 - .55);
    if (t < -.6) { p[3] = 0; return; }
    var k = M.fbm(x * .013 + sd, y * .017 + 9, 4), fib = M.noise(x * .06, y * 1.7 + sd) * .5 + M.noise(x * 1.9, y * .08) * .5, gr = h2(x * 7 | 0, y * 7 | 0);
    var dk = 1 - M.ss(0, o.burn || 26, t + f * 10), l = .84 + k * .28 + (fib - .5) * .07 + (gr - .5) * .05;
    for (var i = 0; i < 3; i++) p[i] = M.clamp((b[i] + (e[i] - b[i]) * dk * .85) * l, 0, 255);
    if (t < 1.4 && !o.noLip) for (i = 0; i < 3; i++) p[i] = p[i] * .55 + (o.lip ? M.rgb(o.lip)[i] : 235) * .45;
    p[3] = 255 * M.ss(-.6, .5, t); });
  return c; };

M.tile = function (name, scale, css) { var i = new Image(); i.src = M.tiles[name]; i.style.cssText = "width:" + 32 * scale + "px;height:" + 32 * scale + "px;image-rendering:pixelated;" + (css || ""); return i; };

// little helper for motion: skipped when a still is wanted
M.play = function (e, frames, o, opt) { if (opt && opt.still) return null; o.fill = o.fill || "both"; return e.animate(frames, o); };
M.loop = function (host, opt, f) { if (opt && opt.still) { f(1.7, 0); return; } var t0 = performance.now(), last = t0;
  (function go(t) { if (!host.isConnected) return; f((t - t0) / 1000, (t - last) / 1000); last = t; requestAnimationFrame(go); })(t0); };

window.sdc_portal_mock = function (v, portal, host, opt) {
  opt = opt || {}; var P = M.portals[portal], d = M.variants[v];
  var e = M.el("div", "position:relative;width:" + d.w + "px;height:" + d.h + "px;", null);
  host.appendChild(e); d.draw(e, P, portal, opt); return e; };
})();
