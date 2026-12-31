(function () { "use strict"; var M = window.SDCPM, V = M.variants;

// A. Engraved plate --------------------------------------------------------
V.A = { w: 650, h: 236, name: "Engraved plate", from: "Pillars of Eternity's scripted scenes", draw: function (e, P, k, o) {
  var sh = M.el("div", "position:absolute;inset:0;filter:drop-shadow(0 10px 14px rgba(0,0,0,.75))", null, e);
  var paper = M.paper(650, 236, { base: "#d9bd8b", edge: "#5d3a1c", seed: 3 + k.length, rag: 10, burn: 30 }); sh.appendChild(paper);
  var pic = M.engrave(k, 372, 206, "#1e120a"); pic.style.left = "262px"; pic.style.top = "15px"; sh.appendChild(pic);
  // the drop capital: a woodblock with leaves cut out of it
  var cap = M.canvas(58, 58, "left:36px;top:36px"), g = cap.g, R = M.rng(5); g.fillStyle = P.ink; g.fillRect(1, 1, 56, 56); g.strokeStyle = "#d9bd8b"; g.lineWidth = 1.2; g.strokeRect(4, 4, 50, 50);
  g.lineWidth = 1.3; g.lineCap = "round"; [[8, 50, 1, -1], [50, 8, -1, 1], [8, 8, 1, 1], [50, 50, -1, -1]].forEach(function (q) { g.save(); g.translate(q[0], q[1]); g.scale(q[2], q[3]); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(12, 1, 20, 6, 17, 13); g.bezierCurveTo(14, 18, 8, 14, 11, 10); g.moveTo(0, 0); g.bezierCurveTo(1, 9, 3, 15, 8, 20); g.stroke(); g.fillStyle = "#d9bd8b"; [[9, 3, .5], [3, 9, 1.1], [15, 7, .9]].forEach(function (l) { g.beginPath(); g.ellipse(l[0], l[1], 3.4, 1.500, l[2], 0, 7); g.fill(); }); g.restore(); });
  g.font = "bold 50px PMCardo,Cardo,Georgia,serif"; g.textAlign = "center"; g.lineWidth = 7; g.strokeStyle = P.ink; g.strokeText("Y", 29, 46); g.fillStyle = "#ead2a2"; g.fillText("Y", 29, 46);
  M.pixels(cap, function (x, y, p) { if (p[3]) p[3] = 255 * M.ss(.16, .34, M.fbm(x * .5, y * .5, 2) + .12); }); sh.appendChild(cap);
  M.el("div", "position:absolute;left:36px;top:31px;width:256px;font:17.500px/22px PMCardo,Cardo,'Hoefler Text',Georgia,serif;color:#24160c;hyphens:none",
    '<span style="float:left;width:66px;height:64px"></span>' + P.sense.replace(/^You/, "ou") + " " + P.line + '<div style="clear:both;margin-top:9px;font-style:italic;color:' + P.ink + '">' + P.hurry + "</div>", sh);
  var or = M.el("div", "position:absolute;left:36px;top:192px;width:216px;height:14px;color:" + P.ink, '<svg width="216" height="14" fill="none" stroke="currentColor" stroke-width="1.300"><path d="M0 7h82M134 7h82M86 7c6-9 12-5 10 0s-10 3-6-2M130 7c-6-9-12-5-10 0s10 3 6-2"/><path d="M108 1l6 6-6 6-6-6z" fill="currentColor"/></svg>', sh);
  M.play(sh, [{ opacity: 0, transform: "translateY(-16px) rotate(-1.200deg)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }, o);
  M.play(pic, [{ clipPath: "circle(0% at 60% 46%)", opacity: .3 }, { clipPath: "circle(85% at 60% 46%)", opacity: 1 }], { duration: 1500, delay: 250, easing: "ease-out" }, o); } };

// B. Paint -------------------------------------------------------------------
function stroke(g, x0, y0, x1, y1, wd, col, R, dry) { var L = Math.hypot(x1 - x0, y1 - y0), ax = (x1 - x0) / L, ay = (y1 - y0) / L, n = Math.round(wd * 1.700), c = M.rgb(col), bend = (R() - .5) * L * .12;
  for (var i = 0; i < n; i++) { var u = (i + R()) / n - .5, s = R() * R() * .10 * L, f = L - R() * R() * .22 * L * (dry || 1), v = (R() - .5) * 46, a = .5 + R() * .5; if (R() < .05 * (dry || 1)) continue; if (Math.abs(u) > .43) { s += R() * .15 * L; f -= R() * .2 * L; }
    g.strokeStyle = "rgba(" + c.map(function (q) { return M.clamp(q + v, 0, 255) | 0; }).join(",") + "," + a + ")"; g.lineWidth = .7 + R() * 1.900; g.beginPath(); var o = u * wd;
    g.moveTo(x0 + ax * s - ay * o, y0 + ay * s + ax * o); g.quadraticCurveTo(x0 + ax * L / 2 - ay * (o + bend), y0 + ay * L / 2 + ax * (o + bend), x0 + ax * f - ay * o, y0 + ay * f + ax * o); g.stroke(); } }
V.B = { w: 560, h: 290, name: "Oil paint", from: "Disco Elysium's check results", draw: function (e, P, k, o) { var R = M.rng(21 + k.length * 3);
  var c = M.canvas(560, 290), g = c.g, cx = 280, cy = 98, i; g.lineCap = "butt"; e.style.transform = "rotate(-1.500deg)";
  var pal = { sewer: ["#1c3b34", "#39573a", "#6d8f3c", "#a6b84a", "#27424d", "#c6602b", "#d9d08a"], ossuary: ["#4a2b16", "#7b4e21", "#c08a35", "#e0b862", "#53434a", "#8c3a24", "#f0e3bd"], volcano: ["#3a0d12", "#7a1814", "#c8361a", "#f07a22", "#40203c", "#23303e", "#ffd45c"] }[k];
  // a doorway of strokes around darkness, dark at the rim and bright at the lip
  for (i = 0; i < 26; i++) { var a = i * 2.4, d = 100 - i * .7; stroke(g, cx + Math.cos(a) * d * 1.35 - 36 * Math.sin(a), cy + Math.sin(a) * d * .82 + 36 * Math.cos(a), cx + Math.cos(a) * d * 1.35 + 40 * Math.sin(a), cy + Math.sin(a) * d * .82 - 40 * Math.cos(a), 20 + R() * 22, pal[i % 2 ? 0 : 4], R, 1.700); }
  for (i = 0; i < 30; i++) { a = i / 30 * 6.283 + R() * .3; d = 62 + R() * 26; stroke(g, cx + Math.cos(a) * d * 1.1 - 22 * Math.sin(a), cy + Math.sin(a) * d * .9 + 22 * Math.cos(a), cx + Math.cos(a) * d * 1.1 + 26 * Math.sin(a), cy + Math.sin(a) * d * .9 - 26 * Math.cos(a), 9 + R() * 13, pal[1 + (i % 3)], R, 1.300); }
  for (i = 0; i < 9; i++) stroke(g, cx - 52 + R() * 14, cy - 40 + i * 10, cx + 52 - R() * 14, cy - 44 + i * 10 + R() * 8, 14, M.mix(P.deep, pal[4], .15 + R() * .2), R, .5);
  for (i = 0; i < 11; i++) { a = -2.700 + i * .24 + R() * .1; stroke(g, cx + Math.cos(a) * 63, cy + Math.sin(a) * 56, cx + Math.cos(a + .3) * 65, cy + Math.sin(a + .3) * 57, 5 + R() * 5, i % 4 === 1 ? pal[5] : pal[6], R, 1); }
  for (i = 0; i < 7; i++) { var x = cx - 34 + i * 11; stroke(g, x, cy + 40, x + (i - 3) * 6, cy + 86 + R() * 26, 9, pal[2 + (i % 2)], R, 1.800); if (i % 2) stroke(g, x + 2, cy + 44, x + (i - 3) * 5, cy + 72, 3, pal[6], R, 2); }
  for (i = 0; i < 70; i++) { a = R() * 6.283; d = 90 + R() * 90; g.fillStyle = M.rgba(pal[R() * 7 | 0], .85); g.beginPath(); g.ellipse(cx + Math.cos(a) * d * 1.4, cy + Math.sin(a) * d * .8, .6 + R() * R() * 4, .6 + R() * 1.600, a, 0, 7); g.fill(); }
  e.appendChild(c);
  var ic = M.el("div", "position:absolute;left:225px;top:42px;color:#fff;filter:drop-shadow(0 0 2px rgba(0,0,0,.7))", M.iconSvg(k, 110, 2.600), e);
  var s1 = M.canvas(560, 64, "top:184px"), q = s1.g; var sw = { sewer: "#5f7d22", ossuary: "#a86a14", volcano: "#c22d12" }[k];
  stroke(q, 66, 34, 500, 28, 46, sw, R, .55); stroke(q, 90, 28, 480, 33, 40, sw, R, .4); e.appendChild(s1);
  var t1 = M.el("div", "position:absolute;left:0;width:560px;top:189px;text-align:center;font:44px/50px PMAnton,Anton,'Avenir Next Condensed',Impact,sans-serif;letter-spacing:.05em;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35)", P.title, e);
  var s2 = M.canvas(560, 40, "top:240px"); stroke(s2.g, 128, 21, 446, 18, 25, "#14171a", R, .5); stroke(s2.g, 140, 18, 430, 20, 22, "#14171a", R, .4); e.appendChild(s2);
  var t2 = M.el("div", "position:absolute;left:0;width:560px;top:248px;text-align:center;font:italic 17px/24px PMCardo,Cardo,Georgia,serif;color:#f4efe2", P.hurry.replace(/^Hurry and find it/, "Find it"), e);
  M.play(c, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], { duration: 420, easing: "steps(9)" }, o); M.play(ic, [{ opacity: 0, transform: "scale(1.250)" }, { opacity: 1, transform: "none" }], { duration: 160, delay: 380 }, o);
  M.play(s1, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], { duration: 230, delay: 480, easing: "ease-out" }, o); M.play(t1, [{ opacity: 0 }, { opacity: 1 }], { duration: 90, delay: 640 }, o);
  M.play(s2, [{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0%)" }], { duration: 220, delay: 760 }, o); M.play(t2, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 920 }, o); } };
})();
