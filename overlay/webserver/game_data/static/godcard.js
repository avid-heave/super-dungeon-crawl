// A god's gift, wrath, penance, new power or help (session 20): for a moment
// the whole map drops to the god's two colours, rays turn behind its altar, and
// a black band says who and what. The owner's pick, "provisional", of the
// mockups in tools/workspace-testing/session20-god-mockups (s6.js), and the
// default of the setting "Look of god popups" (god_style); godmosaic.js has the
// two others.
//
//   feedback.js calls show(d) for every god banner and shows its plain one when
//   this returns false (no room, or a god without colours here). d: god;
//   powers (the game's lines); rank (piety, 0-6, or none); kind; sour (bad
//   news); mood ("wrath" shakes and flashes, "penance" lets the light go out)
// The map gets its colours back after about 2.5 seconds, or as soon as you take
// a turn after the first second; the altar and the words stay until you press a
// key or click (feedback.js, sdcStay). The map's part is done by the "duo" of api.grade (crt.js).
// Everything is drawn from the altar picture the game has.
// Debug: window.sdc_godcard_test(god, mood).
define(["./sdc_api", "./fxkit", "./feedback", "./player", "./altar_tile"],
function (api, kit, fb, player, altar_tile) {
    "use strict";

    // godmosaic.js adds the other looks
    api.register_option({ key: "god_style",
                          label: "Look of god popups",
                          default: "takeover",
                          choices: [["takeover", "Fullscreen"],
                                    ["round", "Round picture"],
                                    ["piece", "Broken piece"]] });
    var looks = {};

    var CELL = 6, SAY = 2;          // px of a big pixel; of the small lettering
    var TOP = 204, BAND = 98, LEAD = 20;
    var TINT = 2.6, FADE = 0.5;     // seconds
    // Bayer's pattern: which pixels light up first
    var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

    // dark, light
    var COL = {
        "Zin": ["#0c1826", "#d4e8f8"], "The Shining One": ["#241302", "#ffb62e"],
        "Kikubaaqudgha": ["#170a2c", "#b98cff"], "Yredelemnul": ["#1c0626", "#d45cf4"],
        "Xom": ["#2a0622", "#ff7ae0"], "Vehumet": ["#021f1c", "#4fffd0"],
        "Okawaru": ["#0a1c30", "#8fd0ff"], "Makhleb": ["#2a0a00", "#ff8a1e"],
        "Sif Muna": ["#03133a", "#4fb4ff"], "Trog": ["#2c0404", "#ff4a2a"],
        "Nemelex Xobeh": ["#200a2a", "#f29aff"], "Elyvilon": ["#04221a", "#b8ffd8"],
        "Lugonu": ["#120828", "#8f7bff"], "Beogh": ["#221004", "#f0a050"],
        "Jiyva": ["#03200a", "#62f06a"], "Fedhas": ["#0f2004", "#b4ec4a"],
        "Cheibriados": ["#1f1206", "#e8c08a"], "Ashenzari": ["#220a06", "#ffab94"],
        "Dithmenos": ["#0a0618", "#9a6cff"], "Gozag": ["#221a00", "#ffe23a"],
        "Qazlal": ["#1c0e06", "#ff9a6a"], "Ru": ["#14100e", "#e0c8b8"],
        "Uskayaw": ["#2a0614", "#ff7aa0"], "Hepliaklqana": ["#04181e", "#8fe8f0"],
        "Wu Jian": ["#260604", "#ff6a4a"], "Ignis": ["#2a0800", "#ff7a2a"]
    };

    // Pixel capitals, seven rows high
    var F = {
        A: "..##..|.####.|##..##|##..##|######|##..##|##..##",
        B: "#####.|##..##|##..##|#####.|##..##|##..##|#####.",
        C: ".####.|##..##|##....|##....|##....|##..##|.####.",
        D: "####..|##.##.|##..##|##..##|##..##|##.##.|####..",
        E: "######|##....|##....|####..|##....|##....|######",
        F: "######|##....|##....|####..|##....|##....|##....",
        G: ".####.|##..##|##....|##.###|##..##|##..##|.#####",
        H: "##..##|##..##|##..##|######|##..##|##..##|##..##",
        I: "####|.##.|.##.|.##.|.##.|.##.|####",
        J: "..####|...##.|...##.|...##.|##.##.|##.##.|.###..",
        K: "##..##|##.##.|####..|###...|####..|##.##.|##..##",
        L: "##....|##....|##....|##....|##....|##....|######",
        M: "##...##|###.###|#######|##.#.##|##...##|##...##|##...##",
        N: "##...##|###..##|####.##|##.####|##..###|##...##|##...##",
        O: ".####.|##..##|##..##|##..##|##..##|##..##|.####.",
        P: "#####.|##..##|##..##|#####.|##....|##....|##....",
        Q: ".####.|##..##|##..##|##..##|##.###|##..##|.###.#",
        R: "#####.|##..##|##..##|#####.|####..|##.##.|##..##",
        S: ".#####|##....|##....|.####.|....##|....##|#####.",
        T: "######|..##..|..##..|..##..|..##..|..##..|..##..",
        U: "##..##|##..##|##..##|##..##|##..##|##..##|.####.",
        V: "##..##|##..##|##..##|##..##|##..##|.####.|..##..",
        W: "##...##|##...##|##...##|##.#.##|#######|###.###|##...##",
        X: "##..##|##..##|.####.|..##..|.####.|##..##|##..##",
        Y: "##..##|##..##|##..##|.####.|..##..|..##..|..##..",
        Z: "######|....##|...##.|..##..|.##...|##....|######",
        0: ".####.|##..##|##.###|######|###.##|##..##|.####.",
        1: "..##..|.###..|..##..|..##..|..##..|..##..|.####.",
        2: ".####.|##..##|....##|...##.|..##..|.##...|######",
        3: ".####.|##..##|....##|..###.|....##|##..##|.####.",
        4: "...##.|..###.|.####.|##.##.|######|...##.|...##.",
        5: "######|##....|#####.|....##|....##|##..##|.####.",
        6: ".####.|##....|#####.|##..##|##..##|##..##|.####.",
        7: "######|....##|...##.|..##..|..##..|..##..|..##..",
        8: ".####.|##..##|##..##|.####.|##..##|##..##|.####.",
        9: ".####.|##..##|##..##|.#####|....##|...##.|.###..",
        " ": "...|...|...|...|...|...|...",
        "!": "##|##|##|##|##|..|##", "?": ".####.|##..##|....##|...##.|..##..|......|..##..",
        ",": "..|..|..|..|..|.#|#.", ".": "..|..|..|..|..|##|##",
        ":": "..|##|##|..|##|##|..", ";": "..|##|##|..|##|.#|#.",
        "'": "#|#|.|.|.|.|.", "\"": "#.#|#.#|...|...|...|...|...",
        "-": "....|....|....|####|....|....|....",
        "+": "......|..##..|..##..|######|..##..|..##..|......",
        "(": ".##|##.|##.|##.|##.|##.|.##", ")": "##.|.##|.##|.##|.##|.##|##.",
        "/": "....#|...##|...#.|..#..|.#...|##...|#...."
    };

    // calls dot(x, y) for each lit pixel; returns the width
    function letters(s, dot)
    {
        var at = 0;
        String(s).toUpperCase().split("").forEach(function (ch) {
            var rows = (F[ch] || F["?"]).split("|");
            if (dot) rows.forEach(function (r, y) {
                for (var x = 0; x < r.length; x++) if (r[x] === "#") dot(at + x, y);
            });
            at += rows[0].length + 1;
        });
        return at - 1;
    }

    function rgb(hex)
    {
        return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); });
    }
    function mix(a, b, k)
    {
        var p = rgb(a), q = rgb(b);
        return "rgb(" + p.map(function (v, i) { return Math.round(v + (q[i] - v) * k); }) + ")";
    }
    function ease(a, b, x)
    {
        x = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return x * x * (3 - 2 * x);
    }
    function sheet(parent, w, h, px, left, top)
    {
        var c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        c.style.cssText = "position:absolute;image-rendering:pixelated;left:" + left + "px;top:"
            + top + "px;width:" + w * px + "px;height:" + h * px + "px;";
        parent.appendChild(c);
        return c;
    }

    // What the band says -----------------------------------------------------

    // The name stands over the line, so "Trog tears away..." becomes "Tears
    // away...", and 'Trog rages: "Kill!"' just what is said
    function trim_line(god, s)
    {
        s = String(s || "").trim().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, "\"");
        var names = [god, god.split(" ")[0]].filter(function (n) { return n.length > 1 && n !== "The"; });
        names.some(function (n) {
            if (s.slice(0, n.length + 1).toLowerCase() !== n.toLowerCase() + " ") return false;
            s = s.slice(n.length + 1);
            var said = /^[a-z]+(?: [a-z]+){0,2}: (.+)$/.exec(s);
            if (said) s = said[1];
            return true;
        });
        return fb.cap(s);
    }

    function lines(d)
    {
        var out = (d.powers || []).map(function (s) { return trim_line(d.god, s); })
                                  .filter(function (s) { return s; });
        if (d.mood === "penance") out.push("You are under penance.");
        if (!out.length)
            out.push(d.rank != null ? "Is pleased with you." : d.kind ? fb.cap(d.kind) + "." : "");
        return out.slice(0, 4);
    }

    // one line, or two of about the same length
    function halves(s, room)
    {
        if (letters(s) <= room) return [s];
        var best = -1, mid = letters(s) / 2;
        for (var i = 1; i < s.length; i++)
            if (s[i] === " " && (best < 0 || Math.abs(letters(s.slice(0, i)) - mid)
                                             < Math.abs(letters(s.slice(0, best)) - mid)))
                best = i;
        return best < 0 ? [s] : [s.slice(0, best), s.slice(best + 1)];
    }

    // The altar in black, two steps of the god's colour, and white -----------

    function altar(cv, px, col)
    {
        var g = cv.getContext("2d"), on = [], i, lo = 255, hi = 0;
        var box = { x0: 32, x1: 0, y1: 0 };
        for (i = 0; i < 1024; i++)
        {
            if (px[i * 4 + 3] <= 90) continue;
            var r = px[i * 4], gr = px[i * 4 + 1], b = px[i * 4 + 2];
            var l = Math.max(r * 0.5 + gr * 0.4 + b * 0.1, r * 0.3 + gr * 0.59 + b * 0.11,
                             b * 0.45 + gr * 0.4 + r * 0.15);
            on.push({ x: i % 32, y: i >> 5, l: l });
            lo = Math.min(lo, l);
            hi = Math.max(hi, l);
            box.x0 = Math.min(box.x0, i % 32);
            box.x1 = Math.max(box.x1, i % 32 + 1);
            box.y1 = Math.max(box.y1, (i >> 5) + 1);
        }
        // half by brightness, half by rank, so that dark altars show too
        on.sort(function (p, q) { return p.l - q.l; });
        g.fillStyle = "#000";
        on.forEach(function (p) { g.fillRect(p.x, p.y, 3, 3); });
        on.forEach(function (p, n) {
            var l = 0.55 * (p.l - lo) / Math.max(1, hi - lo) + 0.45 * n / on.length
                    + (BAY[(p.y % 4) * 4 + p.x % 4] / 16 - 0.47) * 0.3;
            g.fillStyle = l < 0.22 ? "#000" : l < 0.5 ? mix(col[0], col[1], 0.42)
                          : l < 0.8 ? col[1] : "#fff";
            g.fillRect(p.x + 1, p.y + 1, 1, 1);
        });
        return box;
    }

    // Rays round the altar, in big pixels that thin out with distance --------

    function rays(cv, col, t, mood, gone)
    {
        var g = cv.getContext("2d"), w = cv.width, h = cv.height, cx = w / 2, cy = h / 2;
        var beat = Math.floor(t * 8), far = w * 0.49, reach = Math.min(1, t / 0.7) * far * 0.96;
        var near = col[1], dim = mix(col[0], col[1], 0.62), wild = mood === "wrath";
        g.clearRect(0, 0, w, h);
        for (var y = 0; y < h; y++)
            for (var x = 0; x < w; x++)
            {
                var dx = x - cx, dy = y - cy, r = Math.sqrt(dx * dx + dy * dy);
                if (r > reach) continue;
                if ((BAY[(y % 4) * 4 + x % 4] + 0.5) / 16 >= (1 - r / far) * 0.95 * (1 - gone))
                    continue;
                var a = Math.atan2(dy, dx) + (wild ? beat % 2 * 0.05 : beat * 0.012);
                var k = Math.sin(a * 18) + (wild ? Math.sin(a * 41 + r * 0.3) * 0.8 : 0);
                if (k < 0.15) continue;
                g.fillStyle = r < 34 ? near : dim;
                g.fillRect(x, y, 1, 1);
            }
    }

    // On screen ----------------------------------------------------------------

    var count = 0, up = null;       // the one showing: { turn, end }

    function draw(el, d, col, said, W, k)
    {
        var still = kit.reduced(), mood = d.mood, mid = W / 2;
        var body = document.createElement("div");
        body.style.cssText = "position:absolute;left:0;top:0;width:" + W + "px;height:100%;"
            + "transform-origin:0 0;transform:scale(" + k + ");";
        el.appendChild(body);
        // the map is whole tiles, so a few px may be left over beside it
        var view = kit.view_rect(), over = Math.max(0, window.innerWidth - view.left - view.width);
        if (over > 48) over = 0;
        var strip = document.createElement("div");
        strip.style.cssText = "position:absolute;top:0;left:" + view.width + "px;width:" + over
            + "px;height:" + view.height + "px;background:" + col[0] + ";";
        el.insertBefore(strip, body);
        var cells = Math.ceil(W / CELL / 2) * 2;
        var sun = sheet(body, cells, TOP / CELL, CELL, mid - cells / 2 * CELL, 0);
        var band = document.createElement("div");
        band.style.cssText = "position:absolute;left:0;right:" + -over / k + "px;top:" + TOP + "px;height:"
            + (BAND + (said.length - 1) * LEAD) + "px;box-sizing:border-box;cursor:pointer;"
            + "pointer-events:auto;background:rgba(0,0,0,0.92);border:solid " + col[1]
            + ";border-width:3px 0;";
        body.appendChild(band);

        var pic = sheet(body, 34, 34, CELL, 0, 0);
        altar_tile.pixels(d.god, function (px) {
            var b = altar(pic, px, col);
            pic.style.left = mid - ((b.x0 + b.x1) / 2 + 1) * CELL + "px";
            pic.style.top = TOP - (b.y1 + 1) * CELL + "px";
        });

        // the name, with a shadow in the god's colour; smaller if it has to be
        var nw = letters(d.god) + 1, np = CELL;
        while (nw * np > W - 40 && np > 2) np--;
        var name = sheet(body, nw, 8, np, Math.round(mid - nw * np / 2),
                         TOP + 13 + Math.round(4 * (CELL - np)));
        var g = name.getContext("2d");
        g.fillStyle = col[1];
        letters(d.god, function (x, y) { g.fillRect(x + 1, y + 1, 1, 1); });
        g.fillStyle = "#fff";
        letters(d.god, function (x, y) { g.fillRect(x, y, 1, 1); });

        var words = said.map(function (s, i) {
            var pips = d.rank != null && i === said.length - 1, w = letters(s);
            var c = sheet(body, w + (pips ? 63 : 0), 7, SAY, 0, TOP + 72 + i * LEAD);
            c.style.left = Math.round(mid - c.width * SAY / 2) + "px";
            var x = c.getContext("2d");
            x.fillStyle = mix(col[1], "#ffffff", 0.25);
            letters(s, function (a, b) { x.fillRect(a, b, 1, 1); });
            for (var n = 0; pips && n < 6; n++)
            {
                x.fillStyle = n < d.rank ? "#fff" : "#4a4450";
                for (var r = 0; r < 5; r++)
                    x.fillRect(w + 10 + n * 9 + Math.abs(2 - r), r + 1, 5 - Math.abs(2 - r) * 2, 1);
            }
            return c;
        });

        if (!still)
        {
            var hide = { clipPath: "inset(0 100% 0 0)" }, all = { clipPath: "inset(0 0 0 0)" };
            kit.anim(band, [{ transform: "scaleY(0)" }, { transform: "none" }],
                     { duration: 200, delay: 100, easing: "steps(5)" });
            kit.anim(pic, [{ clipPath: "inset(100% 0 0 0)" }, all],
                     { duration: 460, delay: 240, easing: "steps(8)" });
            kit.anim(name, [hide, all], { duration: 420, delay: 560, easing: "steps(12)" });
            words.forEach(function (c, i) {
                kit.anim(c, [hide, all], { duration: 420, delay: 950 + i * 250, easing: "steps(24)" });
            });
        }
        if (mood === "wrath" && !still)
        {
            var flash = document.createElement("div");
            flash.style.cssText = "position:fixed;inset:0;pointer-events:none;background:" + col[1];
            el.appendChild(flash);
            kit.anim(flash, [{ opacity: 0.7 }, { opacity: 0 }],
                     { duration: 240, easing: "steps(3)" });
        }

        // the map's colours, the shaking and the rays, until the banner goes
        var id = "godcard" + (++count), t0 = kit.now(), beat = -1;
        var dark = rgb(col[0]).map(function (v) { return v / 255; });
        var light = rgb(col[1]).map(function (v) { return v / 255; });
        var me = up = { turn: player.turn, end: mood === "penance" ? 3.4 : TINT };
        (function frame() {
            if (!document.body.contains(el))
            {
                api.grade(id, null);
                if (up === me) up = null;
                return;
            }
            window.requestAnimationFrame(frame);
            var t = (kit.now() - t0) / 1000, left = 1 - ease(me.end, me.end + FADE, t);
            var out = mood === "penance" ? ease(1.4, 2.6, t) : 0;
            var hit = mood === "wrath" && !still ? Math.max(0, 1 - Math.abs(t - 0.24) / 0.42) : 0;
            if (t < 0.24) hit = 0;
            var jolt = 14 * hit * k, sx = Math.sin(t * 95) * jolt, sy = Math.sin(t * 73) * jolt * 0.5;
            body.style.translate = hit ? sx + "px " + sy + "px" : "";
            if (mood === "penance") pic.style.filter = "brightness(" + (1 - 0.45 * out) + ")";
            me.now = t;
            strip.style.opacity = left * (1 - 0.55 * out);
            if (left <= 0)
            {
                api.grade(id, null);
                if (beat !== -2) sun.getContext("2d").clearRect(0, 0, sun.width, sun.height);
                beat = -2;
                return;
            }
            api.grade(id, { duo: [dark, light], duo_a: left, duo_dim: 1 - 0.55 * out,
                            sx: sx * (window.devicePixelRatio || 1),
                            sy: sy * (window.devicePixelRatio || 1) });
            var b = still ? (left < 1 || out ? Math.floor(t * 8) : 0) : Math.floor(t * 8);
            if (b !== beat)
            {
                beat = b;
                rays(sun, col, still ? 9 : t, mood, Math.max(out, 1 - left));
            }
        })();
    }

    function show(d)
    {
        var col = COL[d.god], other = looks[api.get("god_style")];
        if (!col || document.body.classList.contains("sdc-mobile")) return false;
        if (other) return other(d, lines(d));
        var view = kit.view_rect(), said = [], raw = lines(d);
        // above your own character, the middle of the map
        var room = view.height / 2 - 20;
        function wrap(k)
        {
            var wide = Math.min(1100, view.width / k - 60) / SAY - (d.rank != null ? 63 : 0);
            said = raw.reduce(function (a, s) { return a.concat(halves(s, wide)); }, []);
            return said.every(function (s) { return letters(s) <= wide; });
        }
        wrap(1);
        var k = Math.min(1, room / (TOP + BAND + (said.length - 1) * LEAD));
        var fits = wrap(k);
        k = Math.min(k, room / (TOP + BAND + (said.length - 1) * LEAD));
        if (k < 0.62 || !fits || view.width < 640) return false;

        var W = view.width / k, el = document.createElement("div");
        el.className = "sdc-godcard";
        el.setAttribute("role", "img");      // the words are pictures
        el.setAttribute("aria-label", d.god + ". " + said.join(" "));
        el.style.cssText = "width:" + view.width + "px;height:"
            + (TOP + BAND + (said.length - 1) * LEAD) * k + "px;";
        el.sdcFixed = true;         // over the whole width, so nothing to dodge
        el.sdcShown = function () {
            el.style.pointerEvents = "none";        // only the band takes clicks
            try { draw(el, d, col, said, W, k); }
            catch (err) { api.warn("god card", err); fb.hide_banner(el); }
        };
        el.sdcStay = fb.STAY_MS;
        fb.show_banner(el);
        return true;
    }

    // you played on: give the map its colours back
    api.on("hud_update", function (pl) {
        if (up && up.now > 1 && up.now < up.end && pl && pl.turn > up.turn) up.end = up.now;
    });

    fb.god_card(show);

    window.sdc_godcard_gods = Object.keys(COL);
    window.sdc_godcard_test = function (god, mood) {
        return show(mood === "wrath" ? { god: god, mood: mood, sour: true, powers: [god + " tears away your strength and self-control!"] }
             : mood === "penance" ? { god: god, mood: mood, sour: true, powers: ["\"You will pay for your transgression, mortal!\""] }
             : mood === "rank" ? { god: god, rank: 5, powers: ["You can now invoke the sign of ruin."] }
             : { god: god, powers: [god + " grants you a weapon!"] });
    };

    return { show: show, letters: letters, colours: function (god) { return COL[god]; },
             look: function (name, f) { looks[name] = f; } };
});
