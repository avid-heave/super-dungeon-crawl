// The god banners as a mosaic (session 20): two calmer looks beside the
// takeover of godcard.js, chosen with the setting "Look of god popups".
//   round   a round picture of the altar in small glass stones; the name in
//           stones and the words on a plain dark band that comes out behind it
//   piece   a piece of an old wall: no border, the edge breaks off, and the
//           light stays near the altar
// From the mockups in tools/workspace-testing/session20-god-mockups
// (mosaic.js, 2 and 3). Light passes over the stones once. In wrath stones
// fall out, in penance the picture goes dark and the words stay.
//
//   godcard.js calls show(d, said): d as there, said = the lines to show.
//   Needs the room a portal card needs; false without it.
define(["./sdc_api", "./fxkit", "./feedback", "./altar_tile", "./glyphcard", "./godcard"],
function (api, kit, fb, altar_tile, gc, godcard) {
    "use strict";

    var T = 4.5;                    // px from one stone to the next
    var SERIF = "px 'SDC Serif',Georgia,serif";
    var ROOM = 440;                 // px for a line of words
    var mix = gc.mix, letters = godcard.letters;

    // The stones behind the altar: a colour its picture stands out from
    var GROUND = {
        "Zin": "#4a7096", "The Shining One": "#2f5590", "Kikubaaqudgha": "#594581",
        "Yredelemnul": "#94789f", "Xom": "#a0487c", "Vehumet": "#3b7f74",
        "Okawaru": "#b98f38", "Makhleb": "#63271c", "Sif Muna": "#3c5f9c",
        "Trog": "#80200f", "Nemelex Xobeh": "#83498c", "Elyvilon": "#8fb29f",
        "Lugonu": "#6a5aa4", "Beogh": "#6f3a22", "Jiyva": "#93a552",
        "Fedhas": "#b5a660", "Cheibriados": "#4c7876", "Ashenzari": "#66403c",
        "Dithmenos": "#6c6288", "Gozag": "#35664a", "Qazlal": "#7f95a6",
        "Ru": "#a48f78", "Uskayaw": "#3d7c84", "Hepliaklqana": "#87607a",
        "Wu Jian": "#c2a05a", "Ignis": "#a0481f"
    };

    // small tools -------------------------------------------------------------

    function ease(a, b, x)
    {
        x = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return x * x * (3 - 2 * x);
    }
    // the same numbers every time, so a god's wall always looks the same
    function rng(s)
    {
        return function () {
            s = (s + 0x6D2B79F5) | 0;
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
        return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v)
               + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v;
    }
    function patches(x, y)
    {
        return (noise(x, y) * 4 + noise(x * 2 + 11, y * 2 + 7) * 2 + noise(x * 4 + 3, y * 4 + 9)) / 7;
    }
    function div(parent, css, text)
    {
        var d = document.createElement("div");
        d.style.cssText = "position:absolute;" + css;
        if (text) d.textContent = text;
        parent.appendChild(d);
        return d;
    }
    function canvas(parent, w, h, css)
    {
        var c = document.createElement("canvas");
        c.width = w * 2;
        c.height = h * 2;
        c.style.cssText = "position:absolute;width:" + w + "px;height:" + h + "px;" + css;
        parent.appendChild(c);
        c.getContext("2d").scale(2, 2);
        return c;
    }
    var pen = document.createElement("canvas").getContext("2d");
    function width(s, size)
    {
        pen.font = "bold " + size + SERIF;
        return pen.measureText(s).width;
    }
    function halves(s)
    {
        if (width(s, 21) <= ROOM) return [s];
        var best = 0;
        for (var i = 1; i < s.length; i++)
            if (s[i] === " " && Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2)) best = i;
        return best ? [s.slice(0, best), s.slice(best + 1)] : [s];
    }

    // The two looks, in stones. MX, MY: the picture's middle; X: where the
    // words' column starts; ground: a stone for a place, or none
    function ragged(x, y, L)
    {
        return Math.min(x, y, L.W - 1 - x, L.H - 1 - y)
               + (noise(x * 0.16, y * 0.16 + 5) * 0.65 + noise(x * 0.4 + 9, y * 0.4) * 0.35 - 0.5) * 9;
    }
    var LOOK = {
        round: {
            lay: function (col) { return { W: col + 58, H: 49, MX: 24.5, MY: 24.5, R: 23, X: 53 }; },
            back: function (host, L, P, tall) {
                var h = Math.max(146, tall + 40);
                div(host, "left:" + L.MX * T + "px;right:0;top:" + (L.H * T - h) / 2 + "px;height:" + h
                          + "px;box-sizing:border-box;background:" + P.band + ";border:solid " + P.line
                          + ";border-width:2px;box-shadow:0 8px 18px rgba(0,0,0,0.7);");
                var r = 23.8 * T;
                div(host, "left:" + (L.MX * T - r) + "px;top:" + (L.MY * T - r) + "px;width:" + r * 2
                          + "px;height:" + r * 2 + "px;border-radius:50%;background:#110e0c;"
                          + "box-shadow:0 6px 16px rgba(0,0,0,0.8);");
            },
            loose: function (s) { return patches(s.x * 0.03 + 1, s.y * 0.03 + 4) > 0.56; }
        },
        piece: {
            lay: function (col) { return { W: col + 58, H: 52, MX: 26, MY: 26, R: 0, X: 50 }; },
            back: function (host, L) {
                var c = canvas(host, L.W * T, L.H * T, "left:0;top:0;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.8));");
                var g = c.getContext("2d");
                g.fillStyle = "#171310";
                for (var y = 0; y < L.H; y++)
                    for (var x = 0; x < L.W; x++)
                        if (ragged(x, y, L) > 0.4) g.fillRect(x * T - 0.3, y * T - 0.3, T + 0.6, T + 0.6);
            },
            ground: function (x, y, L, P, R) {
                var k = ragged(x, y, L);
                if (k < 3 && !(k > 0.4 && R() < 0.42)) return null;
                var lit = 1 - ease(9, 24, Math.hypot(x + 0.5 - L.MX, y + 0.5 - L.MY));
                return { col: mix(P.dark, P.gold[R() * 3 | 0], lit * 0.95), calm: lit <= 0.25 };
            },
            loose: function (s, words) {
                return !words(s) && patches(s.x * 0.021 + 3, s.y * 0.03 + 1) > 0.58;
            }
        }
    };

    function colours(god)
    {
        var c = godcard.colours(god), ground = GROUND[god];
        var deep = mix(c[0], "#000000", 0.3), mid = mix(c[0], c[1], 0.45);
        return { dark: mix(deep, mid, 0.3), line: mix(c[1], mid, 0.35), band: mix(deep, "#0a0908", 0.4),
                 gold: [ground, mix(ground, "#ffffff", 0.12), mix(ground, "#000000", 0.13)],
                 name: mix(mix(c[1], "#ffffff", 0.6), "#fff6dc", 0.5), lit: c[1],
                 words: mix(mix(c[1], "#ffffff", 0.6), "#fffaf0", 0.6), unlit: mix(deep, mid, 0.75) };
    }

    // one stone: its colour, a light upper and a dark lower edge
    function put(g, s, col, flat)
    {
        g.save();
        g.translate(s.x, s.y);
        g.rotate(s.a);
        g.fillStyle = col || s.col;
        g.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
        if (!flat)
        {
            g.fillStyle = s.calm ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.16)";
            g.fillRect(-s.w / 2, -s.h / 2, s.w, 0.8);
            g.fillStyle = "rgba(0,0,0,0.24)";
            g.fillRect(-s.w / 2, s.h / 2 - 0.8, s.w, 0.8);
        }
        g.restore();
    }

    // every stone of the wall. px: the altar's pixels
    function stones(look, L, P, god, px, nameAt)
    {
        var R = rng(17), out = [], used = {}, i, x, y, r;
        function add(x, y, a, col, kind, calm)
        {
            out.push({ x: x * T, y: y * T, a: a + (R() - 0.5) * 0.14, kind: kind, calm: calm,
                       col: mix(col, R() < 0.5 ? "#000000" : "#ffffff", R() * (calm ? 0.06 : 0.11)),
                       w: T * (0.82 + R() * 0.07), h: T * (0.82 + R() * 0.07), r: R(),
                       t: Math.hypot(x - L.MX, y - L.MY) * T / 700 });
        }
        var box = [32, 32, 0, 0];
        for (i = 0; i < 1024; i++)
        {
            if (px[i * 4 + 3] <= 90) continue;
            box = [Math.min(box[0], i % 32), Math.min(box[1], i >> 5),
                   Math.max(box[2], i % 32 + 1), Math.max(box[3], (i >> 5) + 1)];
        }
        var ox = Math.round(L.MX - (box[0] + box[2]) / 2), oy = Math.round(L.MY - (box[1] + box[3]) / 2);
        for (i = 0; i < 1024; i++)
        {
            if (px[i * 4 + 3] <= 90) continue;
            x = i % 32 + ox;
            y = (i >> 5) + oy;
            used[x + "," + y] = 1;
            add(x + 0.5, y + 0.5, 0, "#" + [0, 1, 2].map(function (q) {
                return ("0" + Math.min(255, px[i * 4 + q] + 6).toString(16)).slice(-2);
            }).join(""), "altar");
        }
        // rings of stones round it
        for (r = 1; r <= L.R; r++)
        {
            var n = Math.round(6.283 * r), from = R() * 6;
            for (i = 0; i < n; i++)
            {
                var a = from + i / n * 6.283;
                x = L.MX + Math.cos(a) * r;
                y = L.MY + Math.sin(a) * r;
                if (used[Math.floor(x) + "," + Math.floor(y)]) continue;
                add(x, y, a + 1.571, r === L.R ? P.line : r === L.R - 1 ? P.dark : P.gold[R() * 3 | 0],
                    "ground");
            }
        }
        var name = {};
        letters(god, function (x, y) { name[(nameAt.x + x) + "," + (nameAt.y + y)] = 1; });
        for (y = 0; y < L.H; y++)
            for (x = 0; x < L.W; x++)
            {
                var key = x + "," + y;
                if (name[key]) { add(x + 0.5, y + 0.5, 0, P.name, "name"); continue; }
                if (used[key]) continue;
                var s = look.ground && look.ground(x, y, L, P, R);
                if (s) add(x + 0.5, y + 0.5, 0, s.col, "ground", s.calm);
            }
        return out.sort(function (a, b) { return a.t - b.t; });
    }

    function draw(host, look, L, P, d, said, size, lead, nameAt, tall, px)
    {
        var still = kit.reduced(), bad = !!d.mood, W = L.W * T, H = L.H * T;
        var body = div(host, "left:0;top:0;width:" + W + "px;height:" + H + "px;");
        look.back(body, L, P, tall);
        var wall = canvas(body, W, H, "left:0;top:0;"), over = canvas(body, W, H, "left:0;top:0;");
        var air = canvas(body, W + 80, H + 200, "left:-40px;top:0;pointer-events:none;");
        var g = wall.getContext("2d"), ng = over.getContext("2d"), f = air.getContext("2d");

        // the words, centred under the name
        var mid = (L.X + L.col / 2) * T, y = nameAt.y * T + 7 * T + 13;
        said.forEach(function (s, i) {
            var t = div(body, "left:" + (mid - 300) + "px;top:" + (y + i * lead) + "px;width:600px;"
                        + "text-align:center;white-space:pre;font:bold " + size + "px/" + lead
                        + SERIF + ";color:" + (s === "You are under penance." ? "#ff9a7a" : P.words)
                        + ";text-shadow:0 1px 3px #000,0 0 6px #000;", s);
            if (!still)
                kit.anim(t, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 750 + i * 150 });
        });
        if (d.rank != null)
            for (var n = 0; n < 6; n++)
                for (var v = -2; v <= 2; v++)
                    for (var u = Math.abs(v) - 2; u <= 2 - Math.abs(v); u++)
                        put(ng, { x: mid + (n - 2.5) * 32 + u * 4, y: y + said.length * lead + 13 + v * 4,
                                  a: 0, w: 3.4, h: 3.4 },
                            n >= d.rank ? P.unlit : Math.abs(u) + Math.abs(v) < 1 ? "#ffffff" : P.lit);

        var all = stones(look, L, P, d.god, px, nameAt), next = 0;
        function words(s)
        {
            return s.x > (L.X - 1) * T && s.x < (L.X + L.col + 1) * T
                   && s.y > (nameAt.y - 1) * T && s.y < nameAt.y * T + tall;
        }
        var R = rng(5), loose = d.mood !== "wrath" ? [] : all.filter(function (s) {
            return s.kind === "ground" && look.loose(s, words);
        });
        loose.forEach(function (s) {
            s.off = 0.95 + s.r * 0.9 + (1 - s.y / H) * 0.3;
            s.vx = (R() - 0.5) * 60;
        });
        var shiny = all.filter(function (s) { return !s.calm; });

        gc.run(host, [function (s) {
            for (; next < all.length && all[next].t * 1.3 < s; next++)
                put(all[next].kind === "name" ? ng : g, all[next]);
            if (d.mood === "penance")
                wall.style.filter = "brightness(" + (1 - 0.62 * ease(1.4, 2.6, s)) + ") saturate("
                                    + (1 - 0.5 * ease(1.4, 2.6, s)) + ")";
            f.clearRect(0, 0, W + 80, H + 200);
            f.save();
            f.translate(40, 0);
            // the light passes once, then a single stone catches it now and then
            var at = (s - 0.8) * 420 - 120;
            if (!still && s > 0.4)
                shiny.forEach(function (q) {
                    if (q.off && s > q.off) return;
                    var z = 1 - Math.abs(q.x + q.y * 0.7 - at) / 100;
                    var now = !bad && s > 2 && Math.sin(s * (0.7 + q.r) + q.r * 90) > 0.9994;
                    var lit = Math.max(z > 0 ? z * (0.12 + q.r * 0.5) : 0, now ? 0.55 : 0) * (bad ? 0.55 : 1);
                    if (lit < 0.03) return;
                    f.globalAlpha = lit;
                    put(f, q, "#fffbe6", true);
                });
            loose.forEach(function (q) {
                if (s < q.off) return;
                if (!q.gone)
                {
                    q.gone = true;
                    g.fillStyle = "#171310";
                    g.save();
                    g.translate(q.x, q.y);
                    g.rotate(q.a);
                    g.fillRect(-T / 2, -T / 2, T, T);
                    g.restore();
                }
                var t = s - q.off;
                if (t > 1.1 || still) return;
                f.globalAlpha = 1 - t / 1.1;
                put(f, { x: q.x + q.vx * t, y: q.y + 330 * t * t, a: q.a + q.vx * t * 0.14,
                         w: q.w, h: q.h }, q.col);
            });
            f.restore();
        }]);
        if (d.mood === "wrath" && !still)
            kit.anim(body, [0, 5, -5, 4, -4, 3, -2, 1, 0].map(function (v, i) {
                return { transform: "translate(" + v + "px," + (i % 3 - 1) * v * 0.5 + "px)" };
            }), { duration: 420, delay: 900, fill: "none" });
    }

    function show(which, d, raw)
    {
        var look = LOOK[which], rank = d.rank != null;
        if (!GROUND[d.god]) return false;
        var said = raw.reduce(function (a, s) { return a.concat(halves(s)); }, []).slice(0, 6);
        var size = 21, widest;
        function longest() { return Math.max.apply(null, said.map(function (s) { return width(s, size); })); }
        while ((widest = longest()) > ROOM && size > 15) size--;
        var lead = said.length > 4 ? 23 : said.length > 3 ? 26 : 29;
        // whole stones, and the name exactly in the middle
        var nw = letters(d.god), col = Math.max(nw, Math.ceil(widest / T));
        if ((col - nw) % 2) col++;
        var L = look.lay(col), tall = 7 * T + 13 + said.length * lead + (rank ? 28 : 0);
        L.col = col;
        var nameAt = { x: L.X + (col - nw) / 2, y: Math.round((L.H - tall / T) / 2 + 0.6) };
        var box = { w: L.W * T, h: L.H * T, head: 0 }, k = gc.scale(box, 4, 0.68), P = colours(d.god);
        if (!k) return false;
        var el = gc.banner(box, k, function (host) {
            altar_tile.pixels(d.god, function (px) {
                try { draw(host, look, L, P, d, said, size, lead, nameAt, tall, px); }
                catch (err) { api.warn("god mosaic", err); fb.hide_banner(el); }
            });
        });
        el.className += " sdc-godmosaic";
        el.setAttribute("aria-label", d.god + ". " + said.join(" "));
        el.sdcStay = fb.STAY_MS;
        fb.show_banner(el);
        return true;
    }

    if (document.fonts && document.fonts.load)
        document.fonts.load("bold 21px 'SDC Serif'").catch(function () {});

    godcard.look("round", function (d, said) { return show("round", d, said); });
    godcard.look("piece", function (d, said) { return show("piece", d, said); });
});
