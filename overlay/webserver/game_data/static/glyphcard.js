// Shared drawing for the cards made of small shifting characters: a timed
// portal (portalcard.js) and a dangerous enemy (enemycard.js), session 19.
//   parts(cs)   the pieces of a card whose blocks are cs px: panel (crumbling
//               edge), picture, bar (crumbles after the word), watcher (what
//               looks over the top); each returns f(seconds since it opened)
//   text        a line written out letter by letter, the same way
//   run, banner, scale, lines, width   see below
// A card's colours P: deep, mid, hue, glow (dark to bright), back (the
// ground), ink (on the bar), set (its characters), eye, pupil, eyes, horns.
// Lettering: glyphcard.css.
define(["./fxkit"], function (kit) {
    "use strict";

    var N = 32, TOP = 10;            // a picture's side, px from the map's top
    var MONO = "'SDC Mono','DejaVu Sans Mono',Menlo,monospace";
    var RAMP = " .:-=+*o%#&@".split("");

    // Small tools ------------------------------------------------------------

    function rgb(h)
    {
        return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); });
    }
    function mix(a, b, t)
    {
        a = rgb(a); b = rgb(b);
        return "#" + a.map(function (v, i) {
            return ("0" + Math.round(v + (b[i] - v) * t).toString(16)).slice(-2);
        }).join("");
    }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function ease(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

    // the same numbers every time, so a panel's edge doesn't change shape
    // from one frame, or one visit, to the next
    function rng(s)
    {
        return function () {
            s = s + 0x6D2B79F5 | 0;
            var t = Math.imul(s ^ s >>> 15, 1 | s);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function hash(x, y)
    {
        var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
        n = Math.imul(n ^ n >>> 13, 1274126177);
        return ((n ^ n >>> 16) >>> 0) / 4294967296;
    }
    function noise(x, y)
    {
        var a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b;
        u = u * u * (3 - 2 * u);
        v = v * v * (3 - 2 * v);
        var p = hash(a, b), q = hash(a + 1, b), r = hash(a, b + 1), s = hash(a + 1, b + 1);
        return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
    }

    function div(parent, css, text)
    {
        var d = document.createElement("div");
        d.style.cssText = "position:absolute;" + css;
        if (text != null) d.textContent = text;
        parent.appendChild(d);
        return d;
    }

    // a sharp canvas of w x h css px, drawn in css px
    function canvas(parent, x, y, w, h)
    {
        var c = document.createElement("canvas"), g = c.getContext("2d");
        c.width = w * 2;
        c.height = h * 2;
        c.style.cssText = "position:absolute;left:" + x + "px;top:" + y + "px;width:" + w
            + "px;height:" + h + "px;";
        g.scale(2, 2);
        parent.appendChild(c);
        return g;
    }
    function pixel(d, n, R)
    {
        var r = d[n * 4], g = d[n * 4 + 1], b = d[n * 4 + 2], a = d[n * 4 + 3] / 255;
        var l = (r * 0.3 + g * 0.59 + b * 0.11) / 255 * a, x = n % N, y = n / N | 0;
        function shade(f) { return "rgb(" + [r, g, b].map(f).join(",") + ")"; }
        return { x: x, y: y, l: l, lit: a > 0.5 && l > 0.035,
                 live: Math.max(r, g, b) - Math.min(r, g, b) > 45,    // coloured parts move
                 col: shade(function (v) { return Math.min(255, v * 1.7 + 58) | 0; }),
                 bg: shade(function (v) { return v * 0.55 | 0; }),
                 r: R(), t: Math.hypot(x - 15.5, y - 15.5) / 22 + R() * 0.35 };
    }

    // The pieces that are made of blocks --------------------------------------

    function parts(CS)
    {
        var EDGE = CS * 4, DOWN = CS * 4 / 7;   // blocks past the panel's edge, letters
        var CELL = "bold " + CS * 8.5 / 7 + "px 'SDC Glyph','DejaVu Sans Mono',Menlo,monospace";

        function begin(g, w, h)
        {
            g.globalAlpha = 1;
            g.clearRect(0, 0, w, h);
            g.font = CELL;
            g.textAlign = "center";
            g.textBaseline = "middle";
        }
        // one block: ground bg (or none) with character ch
        function cell(g, x, y, ch, col, bg)
        {
            if (bg) { g.fillStyle = bg; g.fillRect(x * CS, y * CS, CS + 0.3, CS + 0.3); }
            if (ch) { g.fillStyle = col; g.fillText(ch, x * CS + CS / 2, y * CS + DOWN); }
        }
        // character number r (0-1) of a set, moving on `rate` times a second
        function shifting(set, r, s, rate) { return set[(r * 97 + s * rate | 0) % set.length]; }

        // the panel: a dark ground whose edge crumbles into characters
        function panel(card, P, w, H)
        {
            var cw = Math.ceil((w + EDGE * 2) / CS), ch = Math.ceil((H + EDGE * 2) / CS);
            var ground = canvas(card, -EDGE, -EDGE, cw * CS, ch * CS);
            var g = canvas(card, -EDGE, -EDGE, cw * CS, ch * CS);
            var R = rng(12), bits = [], x, y;
            ground.fillStyle = P.back;
            for (y = 0; y < ch; y++) for (x = 0; x < cw; x++)
            {
                var X = x * CS - EDGE + CS / 2, Y = y * CS - EDGE + CS / 2;
                var n = noise(x * 0.17, y * 0.17 + 5) * 0.6 + noise(x * 0.35 + 11, y * 0.35 + 17) * 0.4;
                // px inside the edge, which wanders in and out
                var q = Math.min(X, Y, w - X, H - Y) + (n - 0.5) * 34;
                if (q > 2 || R() < (q + 20) / 26 * 0.8)
                {
                    ground.globalAlpha = q > 2 ? 0.95 : 0.8;
                    ground.fillRect(x * CS, y * CS, CS + 0.3, CS + 0.3);
                }
                if (q < 13 && q > -22 && R() < 0.85 - Math.abs(q - 2) / 26)
                    bits.push({ x: x, y: y, r: R(), a: clamp(1 - Math.abs(q - 1) / 24, 0.15, 1) });
            }
            return function (s) {
                begin(g, cw * CS, ch * CS);
                bits.forEach(function (b) {
                    g.globalAlpha = b.a * (0.775 + 0.225 * Math.sin(s * (0.6 + b.r) + b.r * 40));
                    cell(g, b.x, b.y, shifting(P.set, b.r, s, 0.3 + b.r),
                         b.r > 0.82 ? P.glow : b.r > 0.35 ? P.hue : P.mid);
                });
            };
        }

        // a 32 x 32 picture, one character per pixel, opening from the middle.
        // source(use) hands use() its pixels once they are there; the coloured
        // ones keep changing, `slow` to `slow + quick` times a second
        function picture(card, P, left, top, source, slow, quick)
        {
            var g = canvas(card, left, top, N * CS, N * CS);
            var R = rng(5), px = null;
            source(function (d) {
                px = [];
                for (var n = 0; n < N * N; n++) px.push(pixel(d, n, R));
            });
            return function (s) {
                if (!px) return;
                begin(g, N * CS, N * CS);
                px.forEach(function (q) {
                    var age = s * 1.3 - q.t;
                    if (age < 0)
                    {
                        if (age > -0.25 && Math.random() < 0.3)
                            cell(g, q.x, q.y, RAMP[1 + Math.random() * 10 | 0], P.mid);
                        return;
                    }
                    if (!q.lit) return;
                    var hot = age < 0.22;
                    cell(g, q.x, q.y, hot ? RAMP[4 + Math.random() * 8 | 0]
                                      : q.live ? shifting(P.set, q.r, s, slow + q.r * quick)
                                               : RAMP[Math.min(11, 3 + q.l * 14 | 0)],
                         hot ? "#d8fff4" : q.col, q.bg);
                });
            };
        }

        // the bar: solid behind the word, then breaking up
        function bar(card, P, left, top, wordw, height, room)
        {
            var rows = Math.round(height / CS), h = rows * CS, solid = Math.ceil(wordw / CS) * CS;
            var n = clamp(Math.floor((room - solid) / CS), 0, 18), R = rng(8), bits = [], x, y;
            var g = canvas(card, left, top, solid + n * CS, h);
            for (x = -2; x < n; x++) for (y = 0; y < rows; y++)
            {
                var p = 1 - (x + 1.5) / Math.max(n, 1);     // 1 at the word, 0 at the end
                if (x < 1 || R() < Math.pow(p, 1.25) + (noise(x * 0.5, y * 0.9) - 0.5) * 0.5)
                    bits.push({ x: x, y: y, r: R(), p: p, bg: x < 2 || R() < p * 1.05 });
            }
            return function (s) {
                var t = clamp((s - 0.25) / 0.3, 0, 1);
                begin(g, solid + n * CS, h);
                g.fillStyle = P.hue;
                g.fillRect(0, 0, (solid - 2 * CS) * t, h);
                if (t < 1) return;
                bits.forEach(function (b) {
                    if (s < 0.55 + (b.x + 2) * 0.025) return;
                    if (b.bg)
                    {
                        g.fillStyle = mix(P.hue, P.back, clamp((1 - b.p) * 0.6, 0, 1));
                        g.fillRect(solid + b.x * CS, b.y * CS, CS + 0.3, CS + 0.3);
                    }
                    g.globalAlpha = b.x < 0 ? 0.45 : 1;
                    g.fillStyle = b.bg ? P.ink : P.hue;
                    g.fillText(shifting(P.set, b.r, s, 0.5 + b.r), solid + b.x * CS + CS / 2, b.y * CS + DOWN);
                    g.globalAlpha = 1;
                });
            };
        }

        // what looks over the top edge: it swells up, looks left and right, blinks
        function watcher(card, P, w)
        {
            var W = 35, HH = 12, MID = 17, UP = 8;
            var g = canvas(card, -EDGE + CS * Math.round((w / 2 + EDGE - W * CS / 2) / CS), -UP * CS,
                           W * CS, HH * CS);
            var skin = mix(P.deep, P.mid, 0.38);
            return function (s) {
                begin(g, W * CS, HH * CS);
                var up = ease(0.6, 1.3, s), x, y;
                for (x = 0; x < W; x++)
                {
                    var top = 7.4 * up * Math.exp(-Math.pow((x - MID) / 10.5, 6))
                              + (noise(x * 0.6, 5) - 0.5) * 1.8;
                    for (y = 0; y < HH - 1; y++)
                    {
                        var d = top - (UP - 0.5 - y), r = hash(x, y);
                        // below the edge its foot crumbles into the panel
                        if (d < 0 || (y > 7 && r > 0.75 - (y - 8) * 0.3)) continue;
                        var rim = d < 1.6 || Math.abs(x - MID) > 10;
                        cell(g, x, y, shifting(P.set, r, s, 0.3 + r * 2),
                             rim ? (hash(y, x) > 0.7 ? P.glow : P.hue) : mix(skin, P.hue, 0.28),
                             y > 7 ? mix(skin, P.deep, 0.6) : rim ? mix(skin, P.mid, 0.35) : skin);
                    }
                }
                if (up < 0.98) return;
                if (P.horns) horns(g, ease(1.3, 1.6, s));
                var c = s % 4.3;
                eyes(g, P, c < 1.3 ? 0 : c < 2.4 ? 1 : c < 3.5 ? -1 : 0,
                     s < 1.5 || (c > 3.9 && c < 4.05));
            };
        }
        function horns(g, t)
        {
            [[6, 3], [5, 3], [5, 2], [4, 2], [4, 1], [3, 1], [3, 0]].forEach(function (q, i) {
                if (i / 7 >= t) return;
                [q[0], 34 - q[0]].forEach(function (x) {
                    cell(g, x, q[1], "#", "#fff4e0", i > 4 ? "#d8c8a8" : "#9a8464");
                });
            });
        }
        function eyes(g, P, look, shut)
        {
            P.eyes.forEach(function (e) {
                var rows = e[1], w = rows[0].length, mid = (w - 1) / 2, last = rows.length - 1;
                rows.forEach(function (l, y) {
                    for (var x = 0; x < w; x++)
                    {
                        if (l[x] === ".") continue;
                        var X = e[0] + x, Y = 2 + y;
                        if (shut)
                        {
                            if (y === (last + 1 >> 1)) cell(g, X, Y, "=", P.eye, "#0a0806");
                            continue;
                        }
                        // the pupil is one block wide, more in a big eye
                        var in_pupil = Math.abs(x - mid - look * (w > 9 ? 2 : 1)) <= (w > 9 ? 1 : 0.5);
                        if (l[x] === "d")
                        {
                            var on = in_pupil && (last < 2 || (y > 0 && y < last));
                            cell(g, X, Y, on ? "#" : "", "#fff6d8", on ? P.eye : "#050302");
                        }
                        else if (in_pupil && P.pupil === "slit")
                            cell(g, X, Y, "", "", "#050302");
                        else
                            cell(g, X, Y, "%#&@"[(x + y) % 4], "#ffffff",
                                 in_pupil && P.pupil === "hot" ? mix(P.eye, "#ffffff", 0.6)
                                                               : mix(P.eye, "#000000", y ? 0.25 : 0.12));
                    }
                });
            });
        }

        return { edge: EDGE, panel: panel, picture: picture, bar: bar, watcher: watcher };
    }

    // a line of text, written out letter by letter behind a small block cursor
    function text(card, x, y, font, col, str, from, dur, css)
    {
        var d = div(card, "left:" + x + "px;top:" + y + "px;white-space:pre;font:"
                          + font + " " + MONO + ";color:" + col + ";" + (css || ""), str);
        var h = d.offsetHeight, shown = str;
        return function (s) {
            var p = clamp((s - from) / dur, 0, 1), n = str.length * p | 0;
            var now = p >= 1 ? str : p <= 0 ? "" : str.slice(0, n) + "▓▒░";
            if (now === shown) return;
            shown = now;
            d.textContent = now;
            // the cursor's blocks may come from a taller font
            d.style.height = h + "px";
            d.style.clipPath = p >= 1 ? "" : "inset(0 -90px)";
        };
    }

    // The card ----------------------------------------------------------------

    // Runs the parts of a card until it leaves the page (about 30 times a
    // second, plenty for shifting characters); one still picture with reduced
    // motion
    function run(host, parts)
    {
        var still = kit.reduced(), t0 = kit.now(), last = -1;
        function frame()
        {
            if (!document.body.contains(host)) return;
            var s = (kit.now() - t0) / 1000;
            if (s - last > 0.03 || still)
            {
                last = s;
                parts.forEach(function (f) { f(still ? 9.6 : s); });
            }
            // the picture may still be loading when nothing is to move
            if (!still || s < 1) window.requestAnimationFrame(frame);
        }
        frame();
        if (!still)
            kit.anim(host, [{ clipPath: "inset(48% -50px 48% -50px)" },
                            { clipPath: "inset(-90px -50px -34px -50px)" }],
                     { duration: 260, easing: "steps(6)", fill: "none" });
    }

    var pen = document.createElement("canvas").getContext("2d");
    function width(font, s) { pen.font = font + " " + MONO; return pen.measureText(s).width; }

    // a sentence on one line if it fits, else in two halves of nearly the
    // same length
    function lines(s, font, room)
    {
        if (width(font, s) <= room) return [s];
        var best = 0;
        for (var i = 0; i < s.length; i++)
            if (s[i] === " " && Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2))
                best = i;
        return best ? [s.slice(0, best), s.slice(best + 1)] : [s];
    }

    // The element for feedback.js's banner queue. size: { w, h, head } of the
    // panel and the room over it; k: scale; draw(host): fills the panel once
    // the banner is on screen
    function banner(size, k, draw)
    {
        var el = document.createElement("div");
        el.className = "sdc-glyphcard";
        el.style.cssText = "width:" + size.w * k + "px;height:" + (size.h + size.head) * k + "px;";
        el.sdcTop = TOP;
        el.sdcShown = function () {
            draw(div(el, "left:0;top:" + size.head * k + "px;width:" + size.w + "px;height:"
                         + size.h + "px;transform-origin:0 0;transform:scale(" + k + ");"));
        };
        return el;
    }

    // How large a card may be here: between the panels in the corners and
    // above your character (the middle of the map), smaller in a small
    // window but not below `least`; 0 if it would slide under the panels
    function scale(size, edge, least)
    {
        var view = kit.view_rect();
        var k = Math.min(1, view.width * 0.58 / (size.w + edge * 2),
                         (view.height / 2 - TOP - 20) / (size.head + size.h + edge / 2));
        k = Math.max(k, least);
        var side = document.body.classList.contains("sdc-hud") ? 240 : 8;
        return (view.width - size.w * k) / 2 < side ? 0 : k;
    }

    // fetch the lettering now, so the first card isn't measured or drawn
    // before it has arrived
    if (document.fonts && document.fonts.load)
        ["8px 'SDC Glyph'", "15px 'SDC Mono'", "bold 15px 'SDC Mono'"].forEach(function (f) {
            document.fonts.load(f).catch(function () {});
        });

    return { parts: parts, text: text, run: run, banner: banner, scale: scale, lines: lines,
             width: width, mix: mix, N: N };
});
