// The banner for a dangerous enemy coming into view (session 19, the owner's
// pick of the mockups: tools/workspace-testing/session19-portal-mockups/enemy):
// the timed portal card's look, smaller, so that an enemy a few tiles away
// stays in sight under it. Everything comes from the enemy itself: its picture
// rebuilt from shifting characters, the card's colours from that picture, the
// game's own sentences, and eyes over the top in the colour of its threat.
//
//   enemycard.show(d, others, threat, said)   from events.js: the game's
//       "sdc_enc", how many more came into view, the threat word and its
//       colour, and the log line; false if there is no room or no picture
//       (then events.js shows its plain banner)
// Stays until you press a key or click, after its first five seconds
// (feedback.js, sdcStay). Setting: danger_banner.
define(["./sdc_api", "./fxkit", "./feedback", "./glyphcard", "./map_knowledge",
        "./cell_renderer", "./tileinfo-main", "./tileinfo-player", "./util"],
function (api, kit, fb, gc, map_knowledge, cr, main, tileinfo_player, util) {
    "use strict";

    var CS = 5, H = 186, HEAD = 42, PIC_X = 18, TEXT_X = 196;      // px
    // the text's width: more where that keeps a sentence on one line
    var COL = 286, COL_MAX = 345, FONT = "14px", LEAD = 20;
    var B = gc.parts(CS), N = gc.N, mix = gc.mix;

    var CALM = [[10, [".###.", "#####", ".###."]], [20, [".###.", "#####", ".###."]]];
    var ANGRY = [[10, ["##...", "####.", ".####"]], [20, ["...##", ".####", "####."]]];

    // The enemy's own picture, gear and all, without the floor under it (as
    // cell_renderer.js draws it, which has no call for just this part)
    function picture(x, y)
    {
        var mc = map_knowledge.get(x, y), t = mc && mc.t;
        if (!t || !mc.mon) return null;
        // big enemies stick out over their tile, so draw with room around it
        var c = document.createElement("canvas"), r = new cr.DungeonCellRenderer();
        r.set_cell_size(N, N);
        util.init_canvas(c, N * 3, N * 3);
        r.init(c);
        // positions are in the screen's own pixels, two to one on a Retina screen
        var at = Math.floor(N * (window.devicePixelRatio || 1));
        var fg = t.fg && t.fg.value, moved = {};
        if (fg && fg <= main.MAIN_MAX)
        {
            if (t.base) r.draw_main(t.base, at, at);
            r.draw_main(fg, at, at);
        }
        if (fg >= main.MAIN_MAX && t.doll)
        {
            (t.mcache || []).forEach(function (p) { if (p) moved[p[0]] = p; });
            t.doll.forEach(function (p) {
                var m = moved[p[0]] || [0, 0, 0];
                r.draw_player(p[0], at, at, m[1], m[2], p[1]);
            });
        }
        if (fg >= tileinfo_player.MCACHE_START && t.mcache)
            t.mcache.forEach(function (p) {
                if (p) r.draw_player(p[0], at, at, p[1], p[2]);
            });

        // its own pixels, whatever the screen's density; then the tile, or as
        // much more as the enemy takes up
        var all = pixels(c, 0, 0, c.width, c.height, N * 3), x0 = N, y0 = N, x1 = N * 2, y1 = N * 2;
        for (var n = 0, seen = 0; n < N * N * 9; n++)
        {
            if (all.d[n * 4 + 3] < 128) continue;
            seen++;
            x0 = Math.min(x0, n % (N * 3));
            x1 = Math.max(x1, n % (N * 3) + 1);
            y0 = Math.min(y0, Math.floor(n / (N * 3)));
            y1 = Math.max(y1, Math.floor(n / (N * 3)) + 1);
        }
        if (seen < 40) return null;
        var side = Math.max(x1 - x0, y1 - y0);
        return pixels(all.c, Math.round((x0 + x1 - side) / 2), y1 - side, side, side, N).d;
    }
    // part of a canvas as size x size pixels
    function pixels(from, x, y, w, h, size)
    {
        var c = document.createElement("canvas"), g = c.getContext("2d");
        c.width = c.height = size;
        g.imageSmoothingEnabled = false;
        g.drawImage(from, x, y, w, h, 0, 0, size, size);
        return { c: c, d: g.getImageData(0, 0, size, size).data };
    }

    // The card's colours: the strongest colour in the picture, dark to bright;
    // a warm grey for enemies without one
    function colours(d)
    {
        var bins = [], i;
        for (i = 0; i < 24; i++) bins.push([0, 0, 0, 0]);
        for (i = 0; i < d.length; i += 4)
        {
            var r = d[i], g = d[i + 1], b = d[i + 2];
            var hi = Math.max(r, g, b), span = hi - Math.min(r, g, b);
            if (d[i + 3] < 128 || span < 40) continue;
            var hue = hi === r ? ((g - b) / span + 6) % 6
                    : hi === g ? (b - r) / span + 2 : (r - g) / span + 4;
            var bin = bins[Math.floor(hue * 4) % 24], w = span / 255;
            bin[0] += w;
            bin[1] += r * w;
            bin[2] += g * w;
            bin[3] += b * w;
        }
        var best = bins.reduce(function (a, b) { return b[0] > a[0] ? b : a; });
        var c = best[0] < 4 ? [170, 160, 150] : [best[1], best[2], best[3]];
        var top = Math.max(c[0], c[1], c[2]);
        var col = "#" + c.map(function (v) {
            return ("0" + Math.round(v / top * 205).toString(16)).slice(-2);
        }).join("");
        // dark blues and reds a little lighter: the name is dark on this colour
        var bar = mix(col, "#c0b0a0", 0.12);
        for (i = 0; i < 12 && light(bar) < 0.17; i++) bar = mix(bar, "#fff4f0", 0.08);
        var deep = mix(col, "#050505", 0.93), glow = mix(col, "#fff4e0", 0.62);
        return { deep: deep, mid: mix(col, "#000000", 0.5), hue: bar, glow: glow,
                 back: mix(deep, "#0a0c0c", 0.45),
                 body: mix(glow, "#ece8e4", 0.78), ink: mix(deep, "#000000", 0.3),
                 set: "*%&#=+~x".split("") };
    }

    // how light a colour looks, 0 to 1 (the web's contrast measure)
    function light(hex)
    {
        return [0.2126, 0.7152, 0.0722].reduce(function (sum, part, i) {
            var v = parseInt(hex.substr(1 + i * 2, 2), 16) / 255;
            return sum + part * (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
        }, 0);
    }

    // "SIGMUND", "TWO-HEADED OGRE"
    function title(d)
    {
        var name = d.name;
        if (d.unique)       // without its title, "the Dreaded"
            kit.monsters().forEach(function (m) {
                if (m.x === d.x && m.y === d.y && m.name) name = m.name;
            });
        return name.replace(/^(an?|the) /i, "").toUpperCase();
    }

    // The game's sentences: "You encounter Sigmund the Dreaded." and "He is
    // wielding a +0 scythe." The game sends the second without its first
    // words, which are in the log line.
    function sentences(d, others, said)
    {
        var out = ["You encounter " + d.name.replace(/^(An?|The) /, function (a) {
            return a.toLowerCase();
        }) + "."];
        if (d.gear)
        {
            var at = said.indexOf(d.gear);
            var who = at > 0 && /(?:^|[.!] )(\w+ (?:is|are) )$/.exec(said.slice(0, at));
            out.push(who ? who[1] + d.gear + "." : fb.cap(d.gear) + ".");
        }
        if (others > 0)
            out.push("And " + others + " more dangerous " + (others === 1 ? "enemy." : "enemies."));
        return out;
    }

    function draw(host, px, P, name, said, threat, w, h, col)
    {
        // the name as large as the column allows
        var size = 28, n = name.length, wordw;
        do
        {
            size--;
            wordw = gc.width("bold " + size + "px", name) + size / 8 * (n - 1) + size * 0.72;
        }
        while (wordw > col - 6 * CS && size > 12);
        var bh = Math.round(size * 1.34 / CS) * CS, body = FONT + "/" + LEAD + "px";
        var tall = bh + 15 + 12 + LEAD + (said.length - 1) * 7;
        said.forEach(function (l) { tall += l.length * LEAD; });
        var y = Math.round((h - tall) / 2), at = 0.65;

        var all = [B.panel(host, P, w, h),
                   B.picture(host, P, PIC_X, Math.round((h - N * CS) / 2),
                             function (use) { use(px); }, 0.6, 2),
                   B.bar(host, P, TEXT_X, y, wordw, bh, col + 10),
                   gc.text(host, TEXT_X + Math.round(size * 0.36), y,
                           "bold " + size + "px/" + bh + "px", P.ink, name, 0.35, 0.25,
                           "letter-spacing:" + size / 8 + "px;")];
        y += bh + 15;
        said.forEach(function (l, i) {
            if (i) y += 7;
            l.forEach(function (s) {
                all.push(gc.text(host, TEXT_X, y, body, P.body, s, at, 0.3));
                y += LEAD;
                at += 0.2;
            });
        });
        all.push(gc.text(host, TEXT_X, y + 12, "bold " + body, threat[1], "Threat: " + threat[0],
                         at, 0.25));
        all.push(B.watcher(host, P, w));
        gc.run(host, all);
    }

    function show(d, others, threat, line)
    {
        var all = sentences(d, others, line || "");
        var col = all.reduce(function (c, s) {
            var need = Math.ceil(gc.width(FONT, s));
            return need > COL_MAX ? c : Math.max(c, need);
        }, COL);
        var said = all.map(function (s) { return gc.lines(s, FONT, col); });
        var w = TEXT_X + col + 24;
        var rows = said.reduce(function (a, l) { return a + l.length; }, 0);
        var h = Math.max(H, 94 + rows * LEAD + (said.length - 1) * 7);
        var size = { w: w, h: h, head: HEAD }, k = gc.scale(size, B.edge, 0.85);
        var px = k && picture(d.x, d.y);
        if (!px) return false;

        var P = colours(px), nasty = d.threat === 3;
        P.eye = nasty ? "#ff5038" : threat[1];
        P.pupil = nasty ? "hot" : "slit";
        P.eyes = nasty ? ANGRY : CALM;
        var name = title(d);
        var el = gc.banner(size, k, function (host) {
            try { draw(host, px, P, name, said, threat, w, h, col); }
            catch (err) { api.warn("enemy card", err); fb.hide_banner(el); }
        });
        el.sdcStay = fb.STAY_MS;
        fb.show_banner(el);
        return true;
    }

    return { show: show, picture: picture };    // picture: also combatlog.js
});
