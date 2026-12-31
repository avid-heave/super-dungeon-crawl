// Mockups of the banner for a god's gifts, wrath and penance (session 20).
// Every style is drawn by code from the altar picture the game already has,
// so it works for all gods without new art. M is the shared toolbox of the
// portal mockups (../session19-portal-mockups/core.js).
//   SDCG.draw(style, case, host, {still, under, map})
(function () { "use strict";
var M = window.SDCPM, G = window.SDCG = { styles: {}, pix: {}, img: {}, smooth: {} };

// what happens, whose doing it is, and the game's own words for it
G.cases = {
  gift: { label: "Gift", god: "Okawaru", tile: "okawaru", mood: "good", line: "Grants you a weapon!",
    deep: "#090d15", mid: "#43607e", hue: "#8db6da", glow: "#e6f4ff", ink: "#24425f", gem: ["#24507c", "#3f7fb4", "#86bfe6", "#d9b45a", "#1a3350"] },
  wrath: { label: "Wrath", god: "Trog", tile: "trog", mood: "wrath", line: "Tears away your strength and self-control!",
    deep: "#140403", mid: "#7e1a10", hue: "#e2452a", glow: "#ffc09a", ink: "#8c160c", gem: ["#7d0f0c", "#b8261a", "#e4582a", "#3a0808", "#f09a3c"] },
  penance: { label: "Penance", god: "The Shining One", tile: "tso", mood: "penance", line: "“You will pay for your transgression, mortal!”", then: "You are under penance.",
    deep: "#120d04", mid: "#735516", hue: "#d8a92c", glow: "#ffeaa4", ink: "#6e4a08", gem: ["#a8761a", "#d9a83a", "#f3d67a", "#7c4a1a", "#59360f"] },
  power: { label: "New power", god: "Kikubaaqudgha", tile: "kiku", mood: "good", rank: 5, line: "You can now invoke the sign of ruin.", own: true,
    deep: "#0c0812", mid: "#553c78", hue: "#a585cf", glow: "#eadcff", ink: "#442866", gem: ["#3d2560", "#65469a", "#9d7ccb", "#4b7a58", "#241638"] },
  saved: { label: "Saved from death", god: "Elyvilon", tile: "ely", mood: "good", line: "Protects you from harm!",
    deep: "#08100d", mid: "#4c7a66", hue: "#a9d8c0", glow: "#ffffff", ink: "#2b5a45", gem: ["#3c7a62", "#79b79a", "#dff2e6", "#b9cfe0", "#24503f"] } };

// the game's pictures, once: raw pixels, and a copy enlarged eight times with
// the steps rounded off (each doubling looks at a pixel's four neighbours)
G.load = function () { return Promise.all(Object.keys(G.cases).map(function (k) { var t = G.cases[k].tile; return new Promise(function (ok) { var i = new Image(); i.onload = function () {
  var c = document.createElement("canvas"); c.width = c.height = 32; var g = c.getContext("2d"); g.drawImage(i, 0, 0); G.pix[t] = g.getImageData(0, 0, 32, 32).data; G.img[t] = c; G.smooth[t] = grow(G.pix[t]); ok(); }; i.src = G.tiles[t]; }); })); };
function grow(d) { var n = 32, a = new Uint32Array(d.buffer.slice(0)), i; for (i = 0; i < a.length; i++) if (a[i] >>> 24 < 90) a[i] = 0;
  for (var k = 0; k < 3; k++) { var m = n * 2, b = new Uint32Array(m * m), at = function (x, y) { return x < 0 || y < 0 || x >= n || y >= n ? 0 : a[y * n + x]; };
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var p = a[y * n + x], u = at(x, y - 1), r = at(x + 1, y), l = at(x - 1, y), w = at(x, y + 1), o = (y * 2) * m + x * 2;
      b[o] = l === u && l !== w && u !== r ? u : p; b[o + 1] = u === r && u !== l && r !== w ? r : p; b[o + m] = w === l && w !== r && l !== u ? l : p; b[o + m + 1] = r === w && r !== u && w !== l ? r : p; } a = b; n = m; }
  var c = document.createElement("canvas"); c.width = c.height = n; c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(a.buffer), n, n), 0, 0); return c; }
// where a picture's drawn part starts and ends
G.box = function (t) { var d = G.pix[t], b = [32, 32, 0, 0]; for (var n = 0; n < 1024; n++) if (d[n * 4 + 3] > 90) { var x = n % 32, y = n / 32 | 0; b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x + 1), Math.max(b[3], y + 1)]; } return b; };

G.loop = function (host, o, f) { if (o.still) { f(9.6, 0); return; } var t0 = performance.now(), last = -1; (function go() { if (!host.isConnected) return; var s = (performance.now() - t0) / 1000; if (s - last > .03) { f(s, last < 0 ? 0 : s - last); last = s; } requestAnimationFrame(go); })(); };
G.ease = function (a, b, x) { return M.ss(a, b, x); };
G.shake = function (el, o, px, delay) { if (o.still) return; var k = []; for (var i = 0; i < 9; i++) k.push({ transform: "translate(" + (i % 2 ? 1 : -1) * px * (1 - i / 9) + "px," + (i % 3 - 1) * px * .6 * (1 - i / 9) + "px)" }); k.push({ transform: "none" }); return el.animate(k, { duration: 420, delay: delay || 0, composite: "add" }); };
G.name = function (C) { return C.god.toUpperCase(); };

// pixel capitals, 7 rows high (from the portal mockups, with the missing ones)
var F = { A: "..##..|.####.|##..##|##..##|######|##..##|##..##", B: "#####.|##..##|##..##|#####.|##..##|##..##|#####.", C: ".####.|##..##|##....|##....|##....|##..##|.####.", D: "####..|##.##.|##..##|##..##|##..##|##.##.|####..", E: "######|##....|##....|####..|##....|##....|######", F: "######|##....|##....|####..|##....|##....|##....", G: ".####.|##..##|##....|##.###|##..##|##..##|.#####", H: "##..##|##..##|##..##|######|##..##|##..##|##..##", I: "####|.##.|.##.|.##.|.##.|.##.|####", K: "##..##|##.##.|####..|###...|####..|##.##.|##..##", L: "##....|##....|##....|##....|##....|##....|######", M: "##...##|###.###|#######|##.#.##|##...##|##...##|##...##", N: "##..##|###.##|######|##.###|##..##|##..##|##..##", O: ".####.|##..##|##..##|##..##|##..##|##..##|.####.", P: "#####.|##..##|##..##|#####.|##....|##....|##....", Q: ".####.|##..##|##..##|##..##|##.###|##..##|.###.#", R: "#####.|##..##|##..##|#####.|####..|##.##.|##..##", S: ".#####|##....|##....|.####.|....##|....##|#####.", T: "######|..##..|..##..|..##..|..##..|..##..|..##..", U: "##..##|##..##|##..##|##..##|##..##|##..##|.####.", V: "##..##|##..##|##..##|##..##|##..##|.####.|..##..", W: "##...##|##...##|##...##|##.#.##|#######|###.###|##...##", Y: "##..##|##..##|##..##|.####.|..##..|..##..|..##..", " ": "...|...|...|...|...|...|...", "!": "##|##|##|##|##|..|##", ",": "..|..|..|..|..|.#|#.", ".": "..|..|..|..|..|##|##", "-": "....|....|....|####|....|....|....", "“": "#.#|#.#|...|...|...|...|...", "”": "#.#|#.#|...|...|...|...|..." };
G.font = function (s, dot) { var X = 0; s.toUpperCase().split("").forEach(function (ch) { var r = (F[ch] || F[" "]).split("|"); if (dot) r.forEach(function (l, j) { for (var i = 0; i < l.length; i++) if (l[i] === "#") dot(X + i, j); }); X += r[0].length + 1; }); return X - 1; };

// The banner in the game today ------------------------------------------------
G.styles[0] = { w: 700, top: 30, draw: function (e, C, o) { var col = { okawaru: "#ffd24a", trog: "#ff6a3c", tso: "#ffe680", kiku: "#a080c8", ely: "#ffffff" }[C.tile], sour = C.mood !== "good"; e.style.cssText = "position:relative;width:max-content";
  function dk(h) { return M.rgb(h).map(function (v) { return Math.round(v * .42); }).join(","); } var gr = dk(sour ? "#c02818" : col), kind = { gift: "A gift", wrath: "Divine wrath", penance: "You are under penance", power: "is pleased with you", saved: "Saved from death" }[o.id], low = C.line[0].toLowerCase() + C.line.slice(1), ln = { gift: low, saved: low, wrath: "Trog " + low, penance: "", power: C.line }[o.id], pip = "";
  for (var i = 0; C.rank && i < 6; i++) pip += '<span style="color:' + (i < C.rank ? col : "rgba(255,255,255,.18)") + ';margin-right:3px">▲</span>';
  e.innerHTML = '<div style="display:flex;align-items:center;gap:16px;padding:10px 90px 10px 70px;white-space:nowrap;background:radial-gradient(ellipse at 30% 50%,rgba(' + gr + ",.95) 0%,rgba(" + gr + ',.75) 35%,rgba(8,6,6,.85) 65%,rgba(8,6,6,0) 100%)"><img alt="" src="' + G.tiles[C.tile] + '" style="width:72px;height:72px;image-rendering:pixelated;filter:drop-shadow(0 0 10px ' + col + ')"><div><div style="font:11px/1.2 \'DejaVu Sans Mono\',monospace;letter-spacing:.25em;color:#e8d8c8;text-transform:uppercase">' + kind + '</div><div style="font:bold 34px/1.05 Georgia,\'Times New Roman\',serif;letter-spacing:.12em;color:' + col + ";text-shadow:0 0 3px #000,0 0 18px " + col + '">' + G.name(C) + "</div>" + (pip ? '<div style="font-size:15px;margin:2px 0 3px">' + pip + "</div>" : '<div style="height:5px"></div>') + (ln ? '<div style="font:13px/1.3 \'DejaVu Sans Mono\',monospace;color:#f4e4d8">' + ln + "</div>" : "") + "</div></div>"; } };

G.draw = function (n, id, host, o) { var S = G.styles[n], C = G.cases[id]; o.id = id; var e = M.el("div", "position:relative;width:" + (S.w || 0) + "px;height:" + (S.h || 0) + "px", null, host); S.draw(e, C, o); return e; };
})();
