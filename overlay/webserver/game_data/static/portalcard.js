// The popup for a timed portal opening on the level (session 19, the owner's
// pick of many mockups: tools/workspace-testing/session19-portal-mockups).
// The game's own picture of the portal is rebuilt from small characters that
// keep shifting; the panel has no border, it breaks up into the same
// characters; the name stands on a bar that crumbles away after the word;
// something swells up behind the top edge, looks around and blinks.
//
//   portalcard.show(name, line, hurry)   from events.js: "a sewer", "There is
//       an entrance ... level." and "Hurry and ...", as the game said them.
//       false if there is no card for this portal or no room for one (then
//       events.js shows its plain banner)
//   Goes away after CARD_MS, at a click, or once it has been up MOVE_MS and
//   you have taken a few turns. Follows event_banner ("Banners and popups for
//   rare events") and reduced motion (one still picture).
// Nothing here tells more than the game does: no countdown, no direction.
// Debug: window.sdc_portal_test("sewer") (the keys of PORTALS).
define(["./sdc_api", "./fxkit", "./feedback", "./player", "require"],
function (api, kit, fb, player, req) {
    "use strict";

    var CARD_MS = 9000, MOVE_MS = 5000, MOVE_TURNS = 3;
    var N = 32, CS = 7;              // the picture's tiles, and a cell in px
    var PIC_X = 22, TEXT_X = 270, H = 262, EDGE = 28, HEAD = 58, TOP = 10;
    var MONO = "'SDC Mono','DejaVu Sans Mono',Menlo,monospace";
    var CELL = "bold 8.5px 'SDC Glyph','DejaVu Sans Mono',Menlo,monospace";
    var RAMP = " .:-=+*o%#&@".split("");

    // Each portal: its picture, the word on the bar, what you hear (the game's
    // line just before), its colours from dark to bright, the characters it is
    // made of, and what looks over the edge.
    //   eyes: [column, rows]; # lit, d dark socket. pupil: slit, spark (a
    //   light in a dark socket), hot (a bright middle) or none.
    var ROUND = [".###.", "#####", ".###."];
    var SOCKET = [".ddd.", "ddddd", "ddddd", ".ddd."];
    var PORTALS = {
        sewer: { is: /^a sewer/, tile: "SEWER", title: "SEWER",
            hear: "You hear the sound of rushing water.",
            col: ["#07100c", "#4d6b33", "#8fae45", "#d3f07a"], set: "~≈%&O0=≡",
            eye: "#e6ff6a", pupil: "slit", eyes: [[10, ROUND], [20, ROUND]] },
        ossuary: { is: /^an ossuary/, tile: "OSSUARY", title: "OSSUARY",
            hear: "You hear the hiss of flowing sand.",
            col: ["#120b05", "#80592a", "#d59b3c", "#ffe2a0"], set: "¤oO8.:'%",
            eye: "#e09a34", pupil: "spark", eyes: [[10, SOCKET], [20, SOCKET]] },
        volcano: { is: /^a volcano/, tile: "VOLCANO", title: "VOLCANO",
            hear: "You feel an oppressive heat about you.",
            col: ["#120404", "#8a1d10", "#ee5a1c", "#ffc648"], set: "^*▲&%#≈'",
            eye: "#ffb02e", pupil: "hot",
            eyes: [[10, ["##...", "####.", ".####"]], [20, ["...##", ".####", "####."]]] },
        gulch: { is: /^a gutter gulch/, tile: "GULCH", title: "GUTTER GULCH",
            hear: "You hear the sound of rushing sludge.",
            col: ["#061206", "#2f6b2a", "#5cc24a", "#c0ffa4"], set: "~&O%≈*0=",
            eye: "#ff8af0", pupil: "slit",
            eyes: [[8, [".###.", "#####", "#####", ".###."]], [16, [".#.", "###", ".#."]],
                   [22, ROUND]] },
        icecave: { is: /^an ice cave/, tile: "ICE_CAVE", title: "ICE CAVE",
            hear: "You feel a wave of frost pass over you.",
            col: ["#04101a", "#24648a", "#58bfe8", "#dcf8ff"], set: "*+^'%x:.",
            eye: "#c8f4ff", pupil: "slit",
            eyes: [[9, ["###...", ".#####", "..###."]], [20, ["...###", "#####.", ".###.."]]] },
        necropolis: { is: /^the necropolis/i, tile: "NECROPOLIS", title: "NECROPOLIS",
            hear: "You hear the solemn chanting of funerary rites.",
            col: ["#03110f", "#1f665e", "#3aac9c", "#b0fff2"], set: "+%&?'*¤:",
            eye: "#6affe4", pupil: "hot",
            eyes: [[10, ["..#..", ".##..", ".###.", "..#.."]], [20, ["..#..", "..##.", ".###.", "..#.."]]] },
        bailey: { is: /^a bailey/, tile: "BAILEY", title: "BAILEY",
            hear: "You hear the roar of battle.",
            col: ["#140606", "#74261e", "#cc4434", "#ffb4a0"], set: "|/\\+#=x^",
            eye: "#ffd070", pupil: "spark",      // the slit of a great helm
            eyes: [[9, ["dddddddd", "dddddddd"]], [18, ["dddddddd", "dddddddd"]]] },
        gauntlet: { is: /^a gauntlet/, tile: "GAUNTLET", title: "GAUNTLET",
            hear: "You hear a distant snort.",
            col: ["#130a05", "#74401e", "#cc7036", "#ffc698"], set: "#=[]&%+H",
            eye: "#ff5a3c", pupil: "slit", eyes: [[10, ROUND], [20, ROUND]],
            horns: true },
        bazaar: { is: /^a bazaar/, tile: "BAZAAR", title: "BAZAAR",
            hear: "You hear coins being counted.",
            col: ["#060c16", "#2d4f8a", "#5f92e4", "#c4e0ff"], set: "$o*%&+c0",
            eye: "#ffd24a", pupil: "slit",       // two gold coins
            eyes: [[10, [".###.", "#####", "#####", ".###."]],
                   [20, [".###.", "#####", "#####", ".###."]]] },
        desolation: { is: /^the desolation/i, tile: "DESOLATION", title: "DESOLATION",
            hear: "You hear a distant wind.",
            col: ["#100e12", "#665c68", "#b2a4b2", "#f6f0e2"], set: ".:'*%¤,-",
            eye: "#ffffff", pupil: "none",       // screwed up against the wind
            eyes: [[9, ["######", ".####."]], [20, ["######", ".####."]]] },
        wizlab: { is: /^a wizard's laboratory/, tile: "WIZARD_LAB", title: "WIZARD'S LAB",
            hear: "You hear the crackle of arcane power.",
            col: ["#12041a", "#6e2478", "#d850ce", "#ffc0f6"], set: "*+?%&@'~",
            eye: "#f0e0ff", pupil: "slit", eyes: [[12, ["...#####...", ".#########.",
                "###########", ".#########.", "...#####..."]]] }
    };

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
        if (ch) { g.fillStyle = col; g.fillText(ch, x * CS + 3.5, y * CS + 4); }
    }
    // character number r (0-1) of a set, moving on `rate` times a second
    function shifting(set, r, s, rate) { return set[(r * 97 + s * rate | 0) % set.length]; }

    // The parts: each returns a function of the seconds since the card opened --

    // the panel: a dark ground whose edge crumbles into characters
    function panel(card, P, w)
    {
        var cw = Math.ceil((w + EDGE * 2) / CS), ch = Math.ceil((H + EDGE * 2) / CS);
        var ground = canvas(card, -EDGE, -EDGE, cw * CS, ch * CS);
        var g = canvas(card, -EDGE, -EDGE, cw * CS, ch * CS);
        var R = rng(12), bits = [], x, y;
        ground.fillStyle = P.back;
        for (y = 0; y < ch; y++) for (x = 0; x < cw; x++)
        {
            var X = x * CS - EDGE + 3.5, Y = y * CS - EDGE + 3.5;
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

    // the portal's own picture, one character per pixel, opening from the middle
    function picture(card, P)
    {
        var g = canvas(card, PIC_X, (H - N * CS) / 2, N * CS, N * CS);
        var R = rng(5), px = null;
        req(["./tileinfo-feat"], function (feat) {
            var idx = feat["DNGN_PORTAL_" + P.tile];
            if (idx == null) return;
            var i = feat.get_tile_info(idx), img = new Image();
            img.onload = function () {
                var c = document.createElement("canvas"), x = c.getContext("2d");
                c.width = c.height = N;
                x.drawImage(img, i.sx, i.sy, i.ex - i.sx, i.ey - i.sy,
                            i.ox, i.oy, i.ex - i.sx, i.ey - i.sy);
                var d;
                try { d = x.getImageData(0, 0, N, N).data; }
                catch (err) { api.warn("portal picture", err); return; }
                px = [];
                for (var n = 0; n < N * N; n++) px.push(pixel(d, n, R));
            };
            var known = document.querySelector("img[src*='feat.png']");
            img.src = known ? known.src : req.toUrl("./feat.png");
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
                                  : q.live ? shifting(P.set, q.r, s, 1.5 + q.r * 3)
                                           : RAMP[Math.min(11, 3 + q.l * 14 | 0)],
                     hot ? "#d8fff4" : q.col, q.bg);
            });
        };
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

    // the bar: solid behind the word, then breaking up
    function bar(card, P, wordw, room)
    {
        var rows = 9, h = rows * CS, solid = Math.ceil(wordw / CS) * CS;
        var n = clamp(Math.floor((room - solid) / CS), 0, 18), R = rng(8), bits = [], x, y;
        var g = canvas(card, TEXT_X, 36, solid + n * CS, h);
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
                g.fillText(shifting(P.set, b.r, s, 0.5 + b.r), solid + b.x * CS + 3.5, b.y * CS + 4);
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

    // a line of text, written out letter by letter behind a small block cursor
    function text(card, y, font, col, str, from, dur, x, css)
    {
        var d = div(card, "left:" + (x || TEXT_X) + "px;top:" + y + "px;white-space:pre;font:"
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

    // The card -----------------------------------------------------------------

    var pen = document.createElement("canvas").getContext("2d");
    function width(font, s) { pen.font = font + " " + MONO; return pen.measureText(s).width; }

    // one sentence, one line; only the caravan's is too long and breaks in half
    function lines(s)
    {
        if (s.length <= 62) return [s];
        var best = 0;
        for (var i = 0; i < s.length; i++)
            if (s[i] === " " && Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2))
                best = i;
        return [s.slice(0, best), s.slice(best + 1)];
    }

    function draw(host, P, said, w)
    {
        var FONT = "15px/22px", still = kit.reduced();
        var parts = [panel(host, P, w), picture(host, P)];
        var wordw = width("bold 46px", P.title) + 6 * (P.title.length - 1) + 28;
        parts.push(bar(host, P, wordw, w - TEXT_X - 20));
        parts.push(text(host, 36, "bold 46px/63px", P.ink, P.title, 0.35, 0.25, TEXT_X + 16,
                        "letter-spacing:6px;"));
        var y = said.what.length > 1 ? 116 : 124;
        parts.push(text(host, y, FONT, P.body, P.hear, 0.65, 0.35));
        said.what.forEach(function (l, i) {
            parts.push(text(host, y + 30 + i * 22, FONT, P.body, l, 1.05 + i * 0.3, 0.4));
        });
        parts.push(text(host, y + 74 + (said.what.length - 1) * 16, "bold " + FONT, P.glow,
                        said.hurry, 1.55, 0.45));
        parts.push(watcher(host, P, w));

        var t0 = kit.now(), last = -1;
        function frame()
        {
            if (!document.body.contains(host)) return;
            var s = (kit.now() - t0) / 1000;
            // about 30 a second is plenty for shifting characters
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

    var up = null;          // the card on screen: { el, at, turn }

    function show(name, line, hurry)
    {
        var id = Object.keys(PORTALS).filter(function (k) { return PORTALS[k].is.test(name); })[0];
        if (!id || !hurry) return false;
        var D = PORTALS[id], c = D.col;
        var P = { tile: D.tile, title: D.title, hear: D.hear, set: D.set.split(""), eye: D.eye,
                  pupil: D.pupil, eyes: D.eyes, horns: D.horns,
                  deep: c[0], mid: c[1], hue: c[2], glow: c[3], back: mix(c[0], "#071211", 0.55),
                  body: mix(c[3], "#e4ece8", 0.78), ink: mix(c[0], "#000000", 0.3) };
        var said = { what: lines(line), hurry: hurry };
        var longest = Math.max(width("bold 15px", hurry), width("15px", P.hear),
                               Math.max.apply(null, said.what.map(function (l) {
                                   return width("15px", l);
                               })));
        var w = Math.max(704, Math.ceil(TEXT_X + longest + 40));
        // between the panels in the corners and above your character (the
        // middle of the map); smaller in a small window, but never too small
        // to read: where that would put it under the panels, the plain banner
        var view = kit.view_rect(), wide = w + EDGE * 2;
        var k = Math.min(1, view.width * 0.58 / wide,
                         (view.height / 2 - TOP - 20) / (HEAD + H + EDGE / 2));
        k = Math.max(k, 0.68);
        var side = document.body.classList.contains("sdc-hud") ? 240 : 8;
        if ((view.width - w * k) / 2 < side) return false;

        var el = document.createElement("div"), host = null;
        el.className = "sdc-portalcard";
        el.style.cssText = "width:" + w * k + "px;height:" + (H + HEAD) * k + "px;";
        el.sdcMs = CARD_MS;
        el.sdcMin = MOVE_MS;
        el.sdcTop = TOP;
        el.sdcShown = function () {
            host = div(el, "left:0;top:" + HEAD * k + "px;width:" + w + "px;height:" + H
                           + "px;transform-origin:0 0;transform:scale(" + k + ");");
            up = { el: el, at: kit.now(), turn: player.turn };
            try { draw(host, P, said, w); }
            catch (err) { api.warn("portal card", err); fb.hide_banner(el); }
        };
        fb.show_banner(el);
        return true;
    }

    api.on("hud_update", function (pl) {
        if (!up) return;
        if (!document.body.contains(up.el)) { up = null; return; }
        if (kit.now() - up.at > MOVE_MS && pl && pl.turn >= up.turn + MOVE_TURNS)
        {
            fb.hide_banner(up.el);
            up = null;
        }
    });
    api.on("game_init", function () { up = null; });

    // fetch the lettering now, so the first card isn't measured or drawn
    // before it has arrived
    if (document.fonts && document.fonts.load)
        ["8px 'SDC Glyph'", "15px 'SDC Mono'", "bold 15px 'SDC Mono'"].forEach(function (f) {
            document.fonts.load(f).catch(function () {});
        });

    window.sdc_portal_test = function (id) {
        var t = { sewer: ["a sewer", "before the portal rusts away!"],
                  ossuary: ["an ossuary", "before the portal is buried!"],
                  volcano: ["a volcano", "before the entrance collapses!"],
                  gulch: ["a gutter gulch", "before the portal rusts away!"],
                  icecave: ["an ice cave", "before the portal melts!"],
                  necropolis: ["the Necropolis", "before the portal closes!"],
                  bailey: ["a bailey", "before the portal closes forever!"] }[id];
        if (t) return show(t[0], "There is an entrance to " + t[0] + " on this level.",
                           "Hurry and find it " + t[1]);
        if (id === "wizlab")
            return show("a wizard's laboratory",
                        "There is an entrance to a wizard's laboratory on this level!",
                        "Hurry and find it before the portal closes forever!");
        if (id === "desolation")
            return show("the Desolation of Salt",
                        "There is a portal to the Desolation of Salt on this level.",
                        "Hurry and find it before the gateway collapses!");
        if (id === "gauntlet")
            return show("a gauntlet", "Hark! There is a gateway to a gauntlet on this level.",
                        "Find the entrance quickly before the gate is sealed!");
        return show("a bazaar",
                    "An interdimensional caravan has stopped on this level and set up a bazaar.",
                    "Hurry and find its entrance before they move on!");
    };

    return { show: show };
});
