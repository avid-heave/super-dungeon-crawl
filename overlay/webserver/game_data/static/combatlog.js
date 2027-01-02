// The message log, grouped by turn (session 23; the owner's pick of the
// session 22 mockups, "Attack, then result" with "Icon and name" for spells:
// tools/workspace-testing/session22-combat-log-mockups/4-*-CHOSEN.html; spec:
// combat-log-spec.md in the documents repository).
//
//   1201 slowed                                  11             9
//   1202 orc killed                              13             7
//   Turn 1203                                    40  taken     12  dealt
//   [orc wizard] You hit orc wizard ............ 12
//                   heavily wounded
//   [pyro] deep elf pyromancer [icon] bolt of fire .... 26
//
// THE RULE: no line of the game's may ever disappear. A sentence is replaced
// by a row only when it was matched to one of the game's records or to a known
// pattern; anything else shows as the game wrote it, in its place. Every part
// of the log carries the numbers of the sentences it stands for (data-s), and
// window.sdc_clog.check() lists any that are missing.
//
// How it works
//   - The game's own log stays in the page and keeps working (fxkit, hover,
//     colours, phones, prompts, taking lines back). Its lines are only hidden
//     while this one shows; a line with a prompt stays visible under it.
//   - tap() sees every message from the game before the page handles it: the
//     log lines with their turn and channel ("msgs") and the records
//     (sdc_atk, sdc_ev "cast", sdc_dmg, sdc_hurt, sdc_cast, sdc_cast_end,
//     sdc_xl), all with the turn they belong to.
//   - analyse() turns one turn into rows. Recognising and pairing the lines
//     is combat.js's (classify, build_strikes, pair): don't parse twice.
//   - draw() lays the rows out and, when they don't fit, tries tighter and
//     tighter versions (fit).
//   - In a window (the default since 1.9.0) the whole message pane
//     is the window: the map gets the full height (crt.js messages_overlay),
//     and questions, typing boxes and "--more--" stay the game's own, under
//     the log. draw_window() shows every remembered turn in full and redraws
//     only the turns that changed.
// Shown by the game's own log instead: phones, narrow windows, the level map,
// and turns without a fight once no fight is left on screen.
define(["jquery", "comm", "./sdc_api", "./player", "./util", "./enums",
        "./map_knowledge", "./dungeon_renderer", "./cell_renderer", "./combat",
        "./enemycard", "./spellplate", "./spellfx", "./skillpage"],
function ($, comm, api, player, util, enums, map_knowledge, dungeon_renderer, cr,
          combat, enemycard, plate, spellfx, skillpage) {
    "use strict";

    api.register_option({ key: "combat_log", label: "Combat log",
                          default: "window",
                          // ("turns", the value of 1.7 and 1.8.0, is gone on
                          // purpose: the window became the default for all)
                          choices: [["window", "Floating window"],
                                    ["area", "At the bottom"],
                                    ["game", "The game's own"]] });

    var WIDE = 1100;           // from here on a crowded turn can use two columns
    var NARROW = 700;          // narrower windows keep the game's log
    var KEEP = 1500;           // lines remembered (the game itself keeps 1000)
    // message channels (crawl's mpr.h)
    var CH = { PLAIN: 0, PROMPT: 2, DURATION: 4, DANGER: 5, WARN: 6,
               MONSTER_SPELL: 13, MONSTER_ENCHANT: 14, FRIEND_SPELL: 15,
               MONSTER_DAMAGE: 17 };

    var lines = [];            // [{html, turn, ch, act}] oldest first
    var recs = {};             // turn -> {atk, cast, dmg, hurt, mine, xl}
    var act = 0, waiting = false, begun = false;      // counts your commands
    var cache = {};            // turn -> analysed turn
    var pics = {};             // monster id or name -> picture (data URL)
    var items = {};
    var spells = {};           // lower-case name -> {name, tile, schools}
    var root = null, timer = 0, watcher = null, in_game = false;

    function esc(s)
    {
        return String(s === undefined || s === null ? "" : s)
            .replace(/[&<>"]/g, function (c) {
                return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
    }
    function low(s) { return String(s || "").toLowerCase(); }
    function bare(s) { return String(s || "").replace(/^(?:the|an?|your)\s+/i, "")
                                             .replace(/\s+\(.*\)$/, "").trim(); }
    function sum(l) { return l.reduce(function (a, x) { return a + (x.n || 0); }, 0); }
    function uniq(l) { return l.filter(function (x, i) { return l.indexOf(x) === i; }); }
    function last(l) { return l[l.length - 1]; }
    function has_name(text, name)
    {
        name = low(name);
        if (!name) return false;
        text = low(text);
        for (var i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1))
            if (!/[a-z]/.test(text.charAt(i - 1))
                && !/[a-z]/.test(text.charAt(i + name.length).replace(/s/, "")))
                return true;
        return false;
    }

    // "gnolls", "wolves", "manifestations of war"
    function plural(n)
    {
        var m = /^(.+?)( of .+)$/.exec(n);
        if (m) return plural(m[1]) + m[2];
        if (/(?:[^f]f|fe)$/.test(n) && /(?:wolf|elf|dwarf|thief)$/.test(n))
            return n.replace(/f$/, "ves");
        if (/man$/.test(n) && !/shaman$/.test(n)) return n.replace(/man$/, "men");
        if (/mouse$/.test(n)) return n.replace(/mouse$/, "mice");
        if (/[^aeiou]y$/.test(n)) return n.replace(/y$/, "ies");
        if (/(?:s|x|z|ch|sh)$/.test(n)) return n + "es";
        return n + "s";
    }
    function times(c) { return c === 2 ? "twice" : c + " times"; }
    function spell_name(s) { return /'s /.test(s) ? s : low(s); }

    // Pictures ---------------------------------------------------------------

    function to_url(data)
    {
        var c = document.createElement("canvas");
        c.width = c.height = 32;
        var g = c.getContext("2d"), d = g.createImageData(32, 32);
        d.data.set(data);
        g.putImageData(d, 0, 0);
        return c.toDataURL();
    }

    // must run while the monster is still on the map: as its record arrives
    function remember(x, y)
    {
        var mc = map_knowledge.get(x, y), m = mc && mc.mon;
        if (!m || !m.name || (m.id && pics[m.id])) return;
        try
        {
            var px = enemycard.picture(x, y);
            if (!px) return;            // its tiles are still loading
            pics[low(m.name)] = to_url(px);
            if (m.id) pics[m.id] = pics[low(m.name)];
        }
        catch (e) { api.warn("combat log picture", e); }
    }
    function remember_all()
    {
        var dr = dungeon_renderer;
        if (!dr || !dr.view || !dr.cols) return;
        for (var y = dr.view.y; y < dr.view.y + dr.rows; y++)
            for (var x = dr.view.x; x < dr.view.x + dr.cols; x++)
                remember(x, y);
    }
    function pic(id, name) { return (id && pics[id]) || pics[low(name)] || ""; }

    function item_pic(letter)
    {
        var inv = player.inv || {}, it = null;
        Object.keys(inv).forEach(function (k) {
            if (inv[k] && inv[k].tile && inv[k].quantity
                && util.index_to_letter && letter_of(inv[k], k) === letter) it = inv[k]; });
        if (!it) return "";
        var key = it.tile.join();
        if (items[key]) return items[key];
        try
        {
            var r = new cr.DungeonCellRenderer(), c = document.createElement("canvas");
            util.init_canvas(c, r.cell_width, r.cell_height);
            r.init(c);
            it.tile.forEach(function (t) { r.draw_main(t, 0, 0); });
            return (items[key] = c.toDataURL());
        }
        catch (e) { return ""; }
    }
    function letter_of(it, k)
    {
        if (it.slot) return it.slot;
        return +k < 52 ? String.fromCharCode(+k < 26 ? 97 + +k : 39 + +k) : "";
    }

    // What the game sends ------------------------------------------------------

    function rec(turn)
    {
        if (turn === undefined) turn = player.turn || 0;
        cache[turn] = null;
        return recs[turn] || (recs[turn] = { atk: [], cast: [], dmg: [], hurt: [],
                                             mine: [], xl: [] });
    }
    function mon_at(x, y)
    {
        var mc = map_knowledge.get(x, y);
        return mc && mc.mon && mc.mon.name ? mc.mon : null;
    }
    function learn(d)
    {
        if (d.name && d.tile && d.schools)
            spells[low(d.name)] = { name: d.name, tile: d.tile, schools: d.schools };
    }

    function on_msgs(m)
    {
        var back = (m.rollback || 0) + (m.old_msgs || 0);
        if (back) lines.splice(Math.max(0, lines.length - back)).forEach(
            function (l) { cache[l.turn] = null; });
        (m.messages || []).forEach(function (x) {
            lines.push({ html: x.text, turn: x.turn, ch: x.channel, act: act,
                         before: !begun });
            cache[x.turn] = null;
        });
        if (lines.length > KEEP)
        {
            lines.splice(0, lines.length - KEEP);
            Object.keys(recs).forEach(function (t) {
                if (+t < lines[0].turn) { delete recs[t]; delete cache[t]; } });
        }
    }

    function tap(m)
    {
        // anything new from the game brings a scrolled log back to the end
        if (back && m.msg === "msgs" && m.messages && m.messages.length) back = false;
        switch (m.msg)
        {
        case "msgs":
            on_msgs(m);
            break;
        case "input_mode":
            // leaving "waiting for a command": the last lines of an action can
            // still come after the game started waiting again
            if (m.mode !== enums.mouse_mode.COMMAND && waiting) act++;
            waiting = m.mode === enums.mouse_mode.COMMAND;
            begun = begun || waiting;
            return;
        case "sdc_atk":
            remember(m.ax, m.ay);
            remember(m.dx, m.dy);
            rec(m.turn).atk.push($.extend({ act: act }, m));
            break;
        case "sdc_ev":
            if (m.k !== "cast") return;
            remember(m.x, m.y);
            learn({ name: m.what, tile: m.tile, schools: m.schools });
            rec(m.turn).cast.push($.extend({ act: act }, m));
            break;
        case "sdc_dmg":
            remember(m.x, m.y);
            var q = mon_at(m.x, m.y) || {};
            rec(m.turn).dmg.push({ x: m.x, y: m.y, n: m.n, act: act, id: q.id,
                                   name: q.name });
            break;
        case "sdc_hurt":
            rec(m.turn).hurt.push($.extend({ act: act }, m));
            break;
        case "sdc_cast":
            if (!m.on) return;
            learn(m);
            rec().mine.push($.extend({}, m, { act: act, aim: true }));
            return;
        case "sdc_cast_end":
            learn(m);
            if (!m.schools) return;
            rec(m.turn).mine.push($.extend({ act: act }, m));
            break;
        case "sdc_history":
            turns_of_history = m.turns;
            return;
        case "ui-push":
            if (turns_of_history && m.type === "formatted-scroller") show_history(m.text);
            turns_of_history = null;
            return;
        case "sdc_xl":
            rec().xl.push(m);
            break;
        default:
            return;
        }
        later();
    }

    // one wrapper, however often the page's modules are set up
    if (!comm.sdc_taps)
    {
        comm.sdc_taps = [];
        var handle = comm.handle_message;
        comm.handle_message = function (m) {
            comm.sdc_taps.forEach(function (f) {
                try { f(m); } catch (e) { api.warn("combat log", e); } });
            return handle.apply(this, arguments);
        };
    }
    comm.sdc_taps.push(tap);
    comm.register_handlers({ sdc_hurt: function () {}, sdc_history: function () {} });

    // One turn's sentences -----------------------------------------------------

    function line_dom(l)
    {
        if (!l.dom)
        {
            l.dom = document.createElement("div");
            l.dom.innerHTML = util.formatted_string_to_html(l.html);
        }
        return l.dom;
    }

    // part of a line with the game's own colours
    function piece(l, a, b)
    {
        var w = document.createTreeWalker(line_dom(l), NodeFilter.SHOW_TEXT, null);
        var r = document.createRange(), at = 0, n, begun = false;
        while ((n = w.nextNode()))
        {
            var len = n.nodeValue.length;
            if (!begun && a < at + len) { r.setStart(n, a - at); begun = true; }
            if (begun && b <= at + len) { r.setEnd(n, b - at); break; }
            at += len;
        }
        var d = document.createElement("div");
        if (begun) d.appendChild(r.cloneContents());
        return d.innerHTML;
    }

    // crawl joins short sentences on a line, and repeats become " x2"
    function sentences(turn)
    {
        var out = [];
        lines.forEach(function (l) {
            if (l.turn !== turn) return;
            var text = line_dom(l).textContent, m;
            var re = /[^]*?[.!?]+(?=\s|$)|[^]+$/g;
            while ((m = re.exec(text)))
            {
                var a = m.index, b = a + m[0].length, prev = last(out);
                var x = /^\s*x(\d+)(?:\s*;\s*|\s+|$)/.exec(m[0]);
                if (x && prev && prev.l === l)
                {
                    a += x[0].length;
                    prev.rep = +x[1];
                    prev.b = a;
                }
                while (a < b && /\s/.test(text.charAt(a))) a++;
                if (a >= b) continue;
                out.push({ i: out.length, l: l, a: a, b: b, t: text.slice(a, b).trim(),
                           ch: l.ch, act: l.act, rep: 1 });
            }
        });
        return out;
    }

    var SEE_RE = /^(An?|The) (.+?) comes into view\.$/;
    var MEET_RE = /^You encounter (?:an? |the )?(.+?)\.$/;
    var LEVEL_RE = /^You have reached level (\d+)\b.*!$/;
    var SKILL_RE = /^Your (?:base )?(.+?) skill (?:(increases) to|gained (\d+) levels and is now at) level (\d+)!$/;
    var MASTER_RE = /^You have mastered (.+)!$/;
    var ITEM_RE = /^([a-zA-Z]) - .+/;
    var DIES_RE = /^(?:The |An? )?(.+?) (dies|is destroyed|is killed)[.!]+$/;
    var SHOOT_RE = /^(You|(?:The |An? )?.+?) (?:clumsily )?(?:shoots?|throws?|fires?|hurls?|launch(?:es)?|toss(?:es)?) .+?[.!]$/;
    var AUX_MISS_RE = /^Your [a-z -]+ miss(?:es)? (?:the |an? )?(.+?)\.$/;
    var SPELL_MISS_RE = /^The (.+?)(?: (?:completely|closely|barely))? miss(?:es)? (?:the |an? )?(.+?)\.$/;

    function event_of(s, R)
    {
        var m;
        if ((m = LEVEL_RE.exec(s.t)))
        {
            var x = R.xl.filter(function (q) { return q.xl === +m[1]; })[0] || {};
            var g = [["HP", x.hp], ["MP", x.mp], ["Str", x.str], ["Int", x.int], ["Dex", x.dex]]
                .filter(function (q) { return q[1]; })
                .map(function (q) { return (q[1] > 0 ? "+" : "\u2212") + Math.abs(q[1]) + " " + q[0]; });
            return { type: "level", n: +m[1], gain: g };
        }
        if ((m = SKILL_RE.exec(s.t)))
            return { type: "skill", name: m[1], to: +m[4], from: +m[4] - (+m[3] || 1) };
        if ((m = MASTER_RE.exec(s.t)))
            return { type: "skill", name: m[1], to: 27, from: 26 };
        if ((m = SEE_RE.exec(s.t))) return { type: "see", name: m[2], words: m[2] + " comes into view" };
        if ((m = MEET_RE.exec(s.t))) return { type: "see", name: m[1], words: s.t };
        if (s.ch === CH.PLAIN && (m = ITEM_RE.exec(s.t)) && item_pic(m[1]))
            return { type: "item", letter: m[1], text: s.t };
        return null;
    }

    // Sentences + records -> rows ----------------------------------------------
    //
    // A row: {at, who, a, t, sp, hits, subs, wounds, killed, src}
    //   who   "me" your attack, "on" one on you, "ot" between others,
    //         "cast" a spell that hit nobody, "say" the game's words, or the
    //         type of an event
    //   hits  [{n, id, x, y, how}]: n damage, 0 with how = miss / block / none;
    //         id, x, y the other side's (your target, or who attacks you)
    //   src   the sentences it stands for

    // The records say so, or a line with a blow in it: the only record of some
    // spells of yours, and with "--more--" the line comes before the record. Lines from before this page was opened
    // (resuming a game) have no records: they stay the game's.
    function is_fight(R, S)
    {
        if ((S || []).some(function (s) {
            var c = !s.l.before && combat.classify(s.t);
            return c && (c.damage > 0 && (c.k === "hit" || c.k === "mon_hit")
                         || c.k === "miss" || c.k === "mon_miss" || c.k === "mon_deflect");
        })) return true;
        return !!R && (R.atk.length > 0 || R.cast.length > 0 || R.dmg.length > 0
                       || R.hurt.some(function (h) { return h.how === "hit" || h.how === "beam"; }));
    }

    function analyse(turn)
    {
        if (cache[turn]) return cache[turn];
        var S = sentences(turn), R = recs[turn];
        if (!is_fight(R, S)) return (cache[turn] = { turn: turn, S: S, fight: false });
        R = R || { atk: [], cast: [], dmg: [], hurt: [], mine: [], xl: [] };
        var rows = [], taken_s = {};           // sentence number -> its row
        function row(o)
        {
            o = $.extend({ hits: [], subs: [], wounds: {}, src: [], a: "", t: "" }, o);
            rows.push(o);
            return o;
        }
        function claim(s, r)
        {
            taken_s[s.i] = r;
            r.src.push(s.i);
        }
        function free(s) { return !s.cast && !s.ev && !s.mvm; }

        // 1. spells cast by others: their sentence is in a channel of its own
        var from = 0;
        R.cast.forEach(function (c) {
            function look(ok)
            {
                return S.filter(function (s) {
                    return s.i >= from && !s.cast && has_name(s.t, c.name) && ok(s); })[0];
            }
            var s = look(function (s) { return s.ch === CH.MONSTER_SPELL || s.ch === CH.FRIEND_SPELL; })
                 || look(function (s) { return !combat.classify(s.t) && !DIES_RE.test(s.t)
                                               && !SEE_RE.test(s.t); });
            if (s) { s.cast = c; from = s.i + 1; }
            c.s = s || null;
        });

        // 2. fights between others
        S.forEach(function (s) { if (!s.cast) s.ev = event_of(s, R); });
        var others = [];
        R.atk.forEach(function (e) {
            if (e.af === "p" || e.df === "p") return;
            var an = bare(e.an), dn = bare(e.dn), miss = e.r === "miss";
            var s = S.filter(function (s) {
                return free(s) && low(s.t).replace(/^(?:the|an?|your) /, "").indexOf(low(an)) === 0
                       && has_name(low(s.t).slice(an.length), dn)
                       && /\bmiss/.test(s.t) === miss; })[0];
            var dm = s && / for (\d+)/.exec(s.t);
            var o = { e: e, src: s ? [s] : [], n: dm ? +dm[1] : 0 };
            if (s)
            {
                s.rep--;
                if (s.rep < 1) s.mvm = o;
                else { o.share = true; s.shared = true; }
            }
            others.push(o);
        });

        // 3. the rest: combat.js recognises the lines and pairs the records
        var evs = [];
        S.forEach(function (s) {
            if (!free(s) || s.shared) return;
            var c = combat.classify(s.t.replace(/^[^A-Za-z]+/, "")), m;
            if (!c && (m = SPELL_MISS_RE.exec(s.t)) && spellfx.family_of(m[1]))
                c = { k: "miss", target: m[2], fam: spellfx.family_of(m[1]), spell: m[1] };
            // "Your headbutt misses the orc."
            if (!c && (m = AUX_MISS_RE.exec(s.t))) c = { k: "miss", target: m[1], aux: true };
            if (!c) return;
            s.c = c;
            for (var k = 0; k < s.rep; k++)
                evs.push($.extend({ s: s }, c));
        });
        var st = combat.build_strikes(evs);
        combat.pair(st, R.atk.filter(function (e) {
            return (e.af === "p") !== (e.df === "p"); }));
        function unread(test)
        {
            return S.filter(function (s) {
                return free(s) && !s.c && !s.read && !s.shared && test(s); })[0];
        }
        function read(x, s) { if (s) { s.read = true; x.src.push({ s: s }); } }
        // a blow in words combat.js doesn't know
        st.out.forEach(function (x) {
            if (x.atk && !x.src.length)
                read(x, unread(function (s) { return /^You /.test(s.t) && has_name(s.t, x.name); }));
        });
        st.inc.forEach(function (x) {
            if (x.atk && !x.src.length)
                read(x, unread(function (s) {
                    return has_name(s.t, bare(x.atk.an)) && /\byou\b/i.test(s.t); }));
        });
        // missiles between others: "The arrow hits the orc for 5!"
        others.forEach(function (o) {
            if (o.src.length) return;
            var k = o.e.r === "miss" ? "miss" : "hit";
            var fit = st.out.filter(function (x) {
                return !x.atk && !x.taken && x.k === k && x.kind === "proj"
                       && combat.name_match(x.name, combat.norm_name(o.e.dn)); });
            var x = fit.filter(function (x) { return x.damage === o.e.n; })[0] || fit[0];
            if (x) { x.taken = true; o.src = x.src.map(function (c) { return c.s; });
                     o.n = x.damage; }
        });

        // 4. damage of your spells that print no number (Freeze, Airstrike)
        R.dmg.forEach(function (d) {
            var nm = combat.norm_name(d.name);
            var x = st.out.filter(function (x) {
                return !x.atk && !x.taken && !x.dmg && combat.line_damage(x) === null
                       && (x.k === "hit") && combat.name_match(x.name, nm); })[0];
            var s = (!x || x.kind === "kill") && nm && unread(function (s) {
                return has_name(s.t, nm) && !DIES_RE.test(s.t)
                       && s.ch !== CH.MONSTER_SPELL && s.ch !== CH.FRIEND_SPELL
                       && s.ch !== CH.MONSTER_ENCHANT; });
            if (!x)
            {
                x = { k: "hit", name: nm, kind: "spell", brands: [], src: [] };
                st.out.push(x);
                // its wound line, which had no hit to go to
                S.some(function (w) {
                    if (!w.c || w.c.k !== "wound" || w.hit || !free(w)
                        || combat.norm_name(w.c.target) !== nm
                        || st.out.some(function (y) {
                            return y.src.some(function (c) { return c.s === w; }); })) return false;
                    x.wound = { word: w.c.word };
                    x.src.push({ s: w });
                    return true;
                });
            }
            if (s) read(x, s);
            x.dmg = d;
        });

        // 5. rows, in the order of their sentences
        var starts = {};                       // sentence number -> strikes
        function start(x, kind)
        {
            var ss = x.src.map(function (c) { return c.s; });
            x.ss = uniq(ss).sort(function (p, q) { return p.i - q.i; });
            x.kind2 = kind;
            x.seq = x.atk ? R.atk.indexOf(x.atk) : x.e ? R.atk.indexOf(x.e) : 1e6;
            if (x.ss.length)
            {
                var i = x.ss[0].i;
                (starts[i] || (starts[i] = [])).push(x);
            }
            else loose.push(x);
        }
        var loose = [];
        st.out.forEach(function (x) { if (!x.taken) start(x, "out"); });
        st.inc.forEach(function (x) { start(x, "in"); });
        others.forEach(function (o) { start({ e: o.e, n: o.n, src: o.src.map(function (s) {
            return { s: s }; }) }, "other"); });

        function own_spell(s, name)
        {
            var l = R.mine.filter(function (m) { return !s || m.act === s.act; });
            if (!l.length) l = R.mine;
            var m = last(l) || spells[low(name)];
            return m ? { name: m.name, tile: m.tile, schools: m.schools }
                     : name ? { name: name } : null;
        }
        function wound_of(x, r, id)
        {
            if (x.kill) r.killed = (r.killed || 0) + 1;
            else if (x.wound) r.wounds[id || 0] = x.wound.word;
        }
        // brand lines and other words that came with a blow: under it
        function extras(x, r)
        {
            x.ss.forEach(function (s, n) {
                claim(s, r);
                var k = s.c && s.c.k;
                if (k === "kill") r.dead = /^You destroy/.test(s.t) ? "destroyed" : "killed";
                if ((k === "brand" || k === "mon_brand") && n) r.subs.push({ s: s, cls: "low" });
            });
        }
        var ctx = null, prev = null, was = null;

        function strike(x)
        {
            var s = x.ss[0], r, c, n;
            if (x.kind2 === "other")
            {
                n = x.e.r === "hit" ? Math.max(x.n || 0, x.e.n || 0) : 0;
                r = row({ who: "ot", a: bare(x.e.an), t: bare(x.e.dn), foe: x.e.af === "e",
                          id: x.e.ai, hits: [{ n: n, id: x.e.ai, x: x.e.ax, y: x.e.ay,
                                               how: x.e.r === "hit" ? n ? "" : "none" : x.e.r,
                                               tid: x.e.di, tx: x.e.dx, ty: x.e.dy }] });
                if (x.e.k) r.killed = 1;
                x.ss.forEach(function (q) { claim(q, r); });
                return r;
            }
            if (x.kind2 === "out")
            {
                n = combat.line_damage(x);
                var e = x.atk, d = x.dmg, sp = null;
                if (e) n = Math.max(n || 0, e.n || 0);
                else if (d) { n = d.n; sp = own_spell(s); }
                else if (x.fam && x.kind === "spell")
                {
                    if (ctx)
                    {
                        // somebody else's spell hitting a monster
                        r = row({ who: "ot", a: ctx.name, t: x.name, sp: ctx.sp, foe: !ctx.ally,
                                  id: ctx.id, hits: [{ n: n || 0, id: ctx.id, x: ctx.x, y: ctx.y,
                                                       how: x.k === "hit" ? n ? "" : "none" : "miss" }] });
                        if (x.kill) r.killed = 1;
                        else if (x.wound) r.wounds[0] = x.wound.word;
                        extras(x, r);
                        ctx.used = true;
                        if (ctx.s && !taken_s[ctx.s.i]) claim(ctx.s, r);
                        return r;
                    }
                    sp = own_spell(s, x.spell);
                }
                else if (!(n > 0 && /^You /.test(s.t)) && !(x.k !== "hit" && /^Your? /.test(s.t)))
                    return null;
                var at = e ? { x: e.dx, y: e.dy, id: e.di } : d || {};
                r = row({ who: "me", t: e ? bare(e.dn) : bare(d && d.name || x.name), sp: sp,
                          id: at.id,
                          hits: [{ n: x.k === "hit" ? n || 0 : 0, id: at.id, x: at.x, y: at.y,
                                   how: x.k === "miss" ? "miss" : x.k === "deflect"
                                        ? x.label === "BLOCK" ? "block" : "none" : n ? "" : "none" }] });
                wound_of(x, r, at.id);
                extras(x, r);
                ctx = null;
                return r;
            }
            c = x.c;
            n = combat.line_damage({ damage: c.damage === undefined ? null : c.damage,
                                     brands: x.brands });
            var how = c.k === "mon_hit" ? "" : c.k === "mon_miss" ? "miss"
                      : c.label === "BLOCK" || c.label === "REFLECT" || c.label === "DEFLECT"
                        ? "block" : c.label === "RESIST" ? "resist" : "none";
            if (x.atk)
            {
                n = how ? 0 : Math.max(n || 0, x.atk.n || 0);
                r = row({ who: "on", a: bare(x.atk.an), id: x.atk.ai,
                          hits: [{ n: n, id: x.atk.ai, x: x.atk.ax, y: x.atk.ay,
                                   how: how || (n ? "" : "none") }] });
                extras(x, r);
                ctx = null;
                return r;
            }
            if (ctx && (!c.attacker || spellfx.family_of(c.attacker)
                        || low(c.attacker) === low(ctx.sp.name)))
            {
                r = row({ who: "on", a: ctx.name, sp: ctx.sp, id: ctx.id, ally: ctx.ally,
                          hits: [{ n: how ? 0 : n || 0, id: ctx.id, x: ctx.x, y: ctx.y,
                                   how: how || (n ? "" : "none") }] });
                extras(x, r);
                ctx.used = true;
                if (ctx.s && !taken_s[ctx.s.i]) claim(ctx.s, r);
                return r;
            }
            // a trap, or somebody unseen: the game's words and the number
            if (!(n > 0) || how) return null;
            r = row({ who: "on", text: s, hits: [{ n: n, how: "" }] });
            extras(x, r);
            return r;
        }

        // a cast that reached nobody gets a row of its own
        function close_cast()
        {
            if (!ctx || ctx.used) return;
            ctx.used = true;
            ctx.row = row({ who: "cast", at: ctx.s ? ctx.s.i : undefined, a: ctx.name,
                            sp: ctx.sp, id: ctx.id, ally: ctx.ally, aimed: low(ctx.to) === "you",
                            hits: [{ n: 0, id: ctx.id, x: ctx.x, y: ctx.y, how: "cast" }] });
            if (ctx.s) claim(ctx.s, ctx.row);
            prev = ctx.row;
        }
        function open_cast(c, s)
        {
            close_cast();
            ctx = { name: bare(c.name), id: c.id, x: c.x, y: c.y, ally: c.ally, to: c.at, s: s,
                    sp: { name: c.what, tile: c.tile, schools: c.schools } };
        }

        S.forEach(function (s) {
            if (was !== null && s.act !== was) { close_cast(); ctx = null; prev = null; }
            was = s.act;
            if (s.cast) { open_cast(s.cast, s); return; }
            if (taken_s[s.i]) return;
            var r = null;
            (starts[s.i] || []).sort(function (p, q) { return p.seq - q.seq; })
                .forEach(function (x) {
                    if (ctx && !ctx.used && (x.atk || x.e)) close_cast();
                    r = strike(x) || r;
                    if (r) r.at = r.at === undefined ? s.i : r.at;
                });
            if (r) { prev = r; return; }
            if (s.ev)
            {
                close_cast();
                r = row($.extend({ who: s.ev.type, at: s.i }, s.ev));
                claim(s, r);
                return;
            }
            close_cast();
            var m = DIES_RE.exec(s.t), dead;
            if (m && (dead = rows.filter(function (q) {
                return (q.who === "me" || q.who === "ot") && combat.norm_name(q.t)
                       === combat.norm_name(m[1]) && sum(q.hits) > 0; })).length)
            {
                dead = dead.filter(function (q) { return q.killed && !q.said; })[0] || last(dead);
                if (!dead.said)
                {
                    dead.said = true;
                    dead.killed = dead.killed || 1;
                    dead.dead = /destroyed/.test(m[2]) ? "destroyed" : "killed";
                    claim(s, dead);
                    return;
                }
            }
            // a wound report goes with the last blow at the same monster
            if (s.c && s.c.k === "wound" && prev && prev.who !== "on"
                && combat.norm_name(prev.t) === combat.norm_name(s.c.target))
            {
                prev.wounds[prev.id || 0] = s.c.word;
                claim(s, prev);
                return;
            }
            // what it did to you goes under the attack that did it
            var warn = s.ch === CH.DANGER || /LOW HITPOINT WARNING/.test(s.t);
            var me = /^You(?:r|'re)?\b/.test(s.t) && !s.c
                     && (s.ch === CH.WARN || s.ch === CH.DURATION
                         || (s.ch === CH.PLAIN && prev && prev.sp));
            // "The adder poisons you!"
            if (prev && prev.who === "on" && prev.a && !s.c && / you[.!]$/.test(s.t)
                && low(bare(s.t)).indexOf(low(prev.a) + " ") === 0) me = true;
            if (prev && (warn || me)
                && (prev.who === "on" || (prev.who === "cast" && !prev.ally)))
            {
                claim(s, prev);
                if (me && !warn) prev.aimed = true;
                var with_ = last(prev.subs);
                if (with_ && with_.s.l === s.l && with_.s.i === s.i - 1)
                    with_.s = $.extend({}, s, { t: with_.s.t + " " + s.t });
                else prev.subs.push({ s: s, cls: warn ? "warn" : "stat" });
                return;
            }
            // the rest in the game's words; sentences of one line together
            var q = last(rows);
            if (q && q.who === "see" && S[last(q.src)].l === s.l)
            {
                q.words += (/[.!]$/.test(q.words) ? " " : ". ") + s.t;
                claim(s, q);
                return;
            }
            if (q && q.who === "say" && q.l === s.l && q.b_i === s.i - 1)
            {
                q.b = s.b;
                q.b_i = s.i;
                claim(s, q);
                return;
            }
            r = row({ who: "say", at: s.i, l: s.l, a_: s.a, b: s.b, b_i: s.i, warn: warn });
            claim(s, r);
        });
        close_cast();

        // records without any sentence: after the record before them
        loose.sort(function (p, q) { return p.seq - q.seq; }).forEach(function (x) {
            ctx = null;
            var r = strike(x);
            if (!r) return;
            var before = rows.filter(function (q) { return q !== r && q.seq < x.seq; });
            r.at = before.length ? Math.max.apply(null, before.map(function (q) { return q.at; })) + 0.1
                                 : x.seq === 1e6 ? S.length : -0.5;
        });
        R.cast.forEach(function (c) {
            if (!c.s) { ctx = null; open_cast(c, null); close_cast(); ctx = null; }
        });
        rows.forEach(function (r, i) { if (r.at === undefined) r.at = S.length + i / 1000; });

        // "You shoot an arrow." belongs to the shot it announces
        rows.slice().forEach(function (r) {
            if (r.who !== "say" || r.src.length !== 1) return;
            var s = S[r.src[0]], m = SHOOT_RE.exec(s.t);
            if (!m) return;
            var mine = m[1] === "You";
            var to = rows.filter(function (q) {
                return q.at > r.at && !q.shot && !q.sp
                       && (mine ? q.who === "me" : (q.who === "on" || q.who === "ot")
                                                   && low(q.a) === low(bare(m[1]))); })
                .sort(function (p, q) { return p.at - q.at; })[0];
            if (!to) return;
            to.shot = true;
            claim(s, to);
            rows.splice(rows.indexOf(r), 1);
        });

        balance(R, rows, row, S.length, S);
        rows.sort(function (p, q) { return p.at - q.at; });

        // what the game said in this turn before the action that fought
        // ("Unknown command.") is older news, like the turns before
        var lead = [], first = rows.filter(function (r) {
            return /^(?:me|on|ot|cast)$/.test(r.who) && r.src.length; })[0];
        if (first)
            rows = rows.filter(function (r) {
                if (r.at >= first.at || r === first || !r.src.length) return true;
                var gone = r.src.sort(function (p, q) { return p - q; });
                // a question you have answered ("Aim: an orc") was on screen
                // as long as it was open, and the blow is the answer
                var asked = S[gone[0]].ch === CH.PROMPT;
                if (!asked && S[gone[0]].act >= S[first.src[0]].act) return true;
                gone.forEach(function (i) { S[i].lead = true; });
                if (!asked) lead.push({ l: S[gone[0]].l, a: S[gone[0]].a, b: S[last(gone)].b });
                return false;
            });

        var out = { lead: lead, turn: turn, S: S, fight: true, rows: rows, max: player.hp_max || 0 };
        out.taken = sum_who(rows, "on");
        out.dealt = sum_who(rows, "me");
        out.what = summary(rows, S);
        return (cache[turn] = out);
    }

    function sum_who(rows, who)
    {
        return rows.reduce(function (a, r) { return a + (r.who === who ? sum(r.hits) : 0); }, 0);
    }

    // Make the numbers on you the health you really lost: the game reports
    // each loss with its cause ("sdc_hurt"). Most match a row already; a spell
    // whose line has no number gets it here, and what no row explains (poison,
    // a cloud) gets a row of its own.
    function balance(R, rows, row, end, S)
    {
        var mine = [];
        rows.forEach(function (r) {
            if (r.who === "on") r.hits.forEach(function (h) { if (h.n > 0) mine.push({ r: r, h: h }); }); });
        var left = R.hurt.slice();
        function pass(test)
        {
            left = left.filter(function (h) {
                var m = mine.filter(function (q) { return !q.done && test(q, h); })[0];
                if (!m) return true;
                m.done = true;
                m.h.n = h.n;
                return false;
            });
        }
        pass(function (q, h) { return h.id && q.h.id === h.id && q.h.n === h.n; });
        // a blow and its brand come as two losses
        mine.forEach(function (q) {
            if (q.done || !q.h.id) return;
            var some = [];
            left.forEach(function (h) {
                if (h.id === q.h.id && sum(some) < q.h.n) some.push(h); });
            if (some.length < 2 || sum(some) !== q.h.n) return;
            q.done = true;
            left = left.filter(function (h) { return some.indexOf(h) < 0; });
        });
        pass(function (q, h) { return h.how !== "poison" && h.how !== "cloud" && q.h.n === h.n; });
        pass(function (q, h) { return h.id && q.h.id === h.id; });
        left = left.filter(function (h) {
            if (!h.id) return true;
            var more = last(mine.filter(function (q) { return q.h.id === h.id; }));
            if (more) { more.h.n += h.n; return false; }
            var r = rows.filter(function (r) {
                return (r.who === "cast" || (r.who === "on" && r.sp && !sum(r.hits)))
                       && r.id === h.id; })[0];
            if (!r) return true;
            r.who = "on";
            r.hits = [$.extend({}, r.hits[0], { n: h.n, how: "" })];
            return false;
        });
        var rest = {};
        left.forEach(function (h) {
            var name = h.how === "poison" || h.how === "cloud" ? h.how
                       : h.name || "other damage";
            // "You feel sick." is the poison's own line
            var own = !rest[name] && rows.filter(function (q) {
                return q.who === "say" && q.src.length
                       && (h.how === "poison" ? /^You feel .*sick\.$/ : OWN_RE).test(S[q.src[0]].t); })[0];
            if (own && own.src.length > 1)
            {
                // the rest of its line stays a line of its own
                row({ who: "say", at: own.at + 0.01, l: own.l, a_: S[own.src[1]].a, b: own.b,
                      b_i: own.b_i, src: own.src.slice(1) });
                own.src = own.src.slice(0, 1);
            }
            if (own)
            {
                own.who = "on";
                own.text = S[own.src[0]];
                own.hits = [];
                rest[name] = own;
            }
            var r = rest[name] || (rest[name] = row({ who: "on", label: name, id: h.id,
                                                       a: h.name || "", at: end + 1 }));
            r.hits.push({ n: h.n, id: h.id, how: "" });
        });
    }

    // "The liquid fire burns you!"
    var OWN_RE = / (?:burns?|scorch(?:es)?|sears?|freezes?|shocks?|hurts?|cuts?|stings?|crush(?:es)?) you\b.*[.!]$|^You are engulfed in .+[.!]$/;

    // what an older turn's line says after its number
    var STATES = [[/\bslow/i, "slowed"], [/confus/i, "confused"], [/poison|feel (?:very |incredibly )?sick/i, "poisoned"],
                  [/paraly/i, "paralysed"], [/corro/i, "corroded"], [/terror|afraid|fear/i, "afraid"],
                  [/petrif|turn(?:ing)? to stone/i, "petrifying"], [/blind/i, "blinded"],
                  [/weak/i, "weakened"], [/drain/i, "drained"], [/silenc/i, "silenced"],
                  [/mark/i, "marked"], [/web|net|held|constrict/i, "held"]];

    function summary(rows, S)
    {
        var dead = {}, out = [];
        rows.forEach(function (r) {
            if (r.killed && r.t) dead[r.t] = (dead[r.t] || 0) + r.killed; });
        Object.keys(dead).forEach(function (n) {
            out.push(esc((dead[n] > 1 ? dead[n] + " " + plural(n) : n) + " killed")); });
        // no room for three names before the numbers
        if (out.join(", ").length > 30)
            out = [Object.keys(dead).reduce(function (a, n) { return a + dead[n]; }, 0)
                   + " monsters killed"];
        rows.forEach(function (r) {
            if (r.who === "level") out.push('<span class="cl-lvold">level ' + r.n + "</span>"); });
        var st = [];
        rows.forEach(function (r) {
            r.subs.forEach(function (q) {
                if (q.cls !== "stat") return;
                STATES.some(function (x) { return x[0].test(q.s.t) && st.push(x[1]); });
            });
        });
        return out.concat(uniq(st)).join(", ");
    }

    // Rows -> what is drawn ----------------------------------------------------

    function heavy(n, max) { return max > 0 && n * 4 >= max; }

    function hit_ids(rows)
    {
        var o = {};
        rows.forEach(function (r) {
            if (r.who === "on" || r.who === "ot") r.hits.forEach(function (h) {
                if (h.n > 0) o[h.id + "|" + (r.sp ? r.sp.name : "") + "|" + r.t] = true; }); });
        return o;
    }

    // same-named enemies doing the same thing share a line
    function group(rows)
    {
        var out = [], by = {}, hitters = hit_ids(rows);
        rows.forEach(function (r) {
            var sp = r.sp ? r.sp.name : "", h = r.hits[0] || {}, k = null;
            if (r.text || r.label) k = null;
            else if (r.who === "me") k = ["me", r.t, sp, h.how, !!r.killed];
            else if (r.who === "on") k = ["on", r.a, sp, hitters[h.id + "|" + sp + "|"] ? "hit" : h.how];
            else if (r.who === "ot") k = ["ot", r.a, r.t, sp, hitters[h.id + "|" + sp + "|" + r.t] ? "hit" : h.how];
            else if (r.who === "cast") k = ["cast", r.a, sp, !!r.aimed];
            k = k && k.join("|");
            if (!k || !by[k])
            {
                var c = $.extend({}, r, { hits: r.hits.slice(), subs: r.subs.slice(),
                                          src: r.src.slice(), wounds: $.extend({}, r.wounds) });
                if (k) by[k] = c;
                out.push(c);
                return;
            }
            var g = by[k];
            g.hits = g.hits.concat(r.hits);
            g.src = g.src.concat(r.src);
            g.killed = (g.killed || 0) + (r.killed || 0);
            g.dead = g.dead || r.dead;
            $.extend(g.wounds, r.wounds);
            r.subs.forEach(function (q) {
                if (!g.subs.some(function (p) { return p.s.t === q.s.t; })) g.subs.push(q); });
        });
        return out;
    }

    function spell(sp)
    {
        if (!sp || !sp.name) return "";
        var col = sp.schools ? plate.colour(sp) : "";
        return ' <span class="cl-sp"' + (col ? ' style="color:' + col + '"' : "") + ">"
               + (sp.tile ? '<span class="cl-ic" data-tile="' + sp.tile + '"></span>' : "")
               + esc(spell_name(sp.name)) + "</span>";
    }

    function how_many(hits, key)
    {
        // (a headbutt's line doesn't come with its target's number)
        return uniq(hits.map(function (h) { return h[key]; }).filter(Boolean)).length || 1;
    }

    function counts(hits)
    {
        function c(how) { return hits.filter(function (h) { return h.how === how; }).length; }
        var n = hits.filter(function (h) { return h.n > 0; }).length, m = c("miss"), out = [];
        if (n > 1) out.push(n + " hits");
        if (m) out.push(m > 1 ? m + " misses" : "1 miss");
        if (c("block")) out.push(c("block") + " blocked");
        if (c("none")) out.push(c("none") + " absorbed");
        return n ? out.join(", ") : "";
    }

    // -> {cls, pic, html, n, num, note, subs, size}
    function view(r, B, tight)
    {
        var v = { r: r, cls: "", pic: "", html: "", n: sum(r.hits), note: "", subs: [] };
        var h = r.hits[0] || {}, how = h.how;
        var n_hits = r.hits.length;
        switch (r.who)
        {
        case "me":
            var tc = how_many(r.hits, "id"), what = tc > 1 ? tc + " " + plural(r.t) : r.t;
            v.pic = pic(r.id, r.t);
            v.cls = v.n ? "cl-me" : "cl-dimme";
            v.html = how === "block" ? esc(what) + (tc > 1 ? " block you" : " blocks you")
                : "You " + (how === "miss" ? "miss " : "hit ") + esc(what);
            if (!v.n && n_hits > tc) v.html += " " + times(n_hits);
            v.html += spell(r.sp);
            if (how === "none") v.html += ", no damage";
            var w = uniq(Object.keys(r.wounds).map(function (k) { return r.wounds[k]; }));
            if (r.killed)
            {
                if (tight) v.html += ', <b class="cl-dead">' + (r.dead || "killed") + "</b>";
                else v.subs.push('<b class="cl-dead">' + (r.dead || "killed") + "</b>");
            }
            else if (w.length)
            {
                if (tight) v.note = esc(w.join(", "));
                else v.subs.push('<span class="cl-low">' + esc(w.join(", ")) + "</span>");
            }
            break;
        case "on":
            if (r.text || r.label)
            {
                v.cls = "cl-hit";
                v.pic = r.label && r.a ? pic(r.id, r.a) : "";
                v.html = r.text ? esc(r.text.t.replace(/(?: for \d+.*)?[.!]+$/, ""))
                                : esc(r.label);
                break;
            }
            var ac = how_many(r.hits, "id"), who = ac > 1 ? ac + " " + plural(r.a) : r.a;
            v.pic = pic(r.id, r.a);
            v.cls = v.n ? "cl-hit" : "cl-dimhit";
            if (r.sp)
                v.html = esc(who) + spell(r.sp) + (v.n ? "" : how === "miss" ? (ac > 1 ? " miss" : " misses")
                    : how === "block" ? " blocked" : how === "resist" ? " resisted" : ", no damage");
            else
                v.html = esc(who) + (how === "miss" && !v.n ? (ac > 1 ? " miss" : " misses")
                                                            : ac > 1 ? " hit" : " hits")
                    + (v.n || how === "miss" ? "" : how === "block" ? ", blocked" : ", no damage");
            if (!v.n && n_hits > ac) v.html += " " + times(n_hits);
            v.note = counts(r.hits);
            v.heavy = r.hits.some(function (x) { return heavy(x.n, B.max); });
            break;
        case "ot":
            v.pic = pic(r.id, r.a);
            v.cls = v.n ? "cl-ot" : "cl-low";
            v.note = counts(r.hits);
            if (v.n) how = "";
            var oc = how_many(r.hits, "id");
            v.html = esc(oc > 1 ? oc + " " + plural(r.a) : r.a) + spell(r.sp)
                + (how === "miss" ? oc > 1 ? " miss " : " misses " : oc > 1 ? " hit " : " hits ")
                + esc(r.t) + (how === "block" ? ", blocked" : how === "none" ? ", no damage" : "");
            if (r.killed)
            {
                if (tight) v.html += ", " + (r.dead || "killed");
                else v.subs.push('<span class="cl-low">' + (r.dead || "killed") + "</span>");
            }
            break;
        case "cast":
            v.pic = pic(r.id, r.a);
            v.cls = r.aimed && !r.ally ? "cl-hit" : "cl-ot";
            var cc = how_many(r.hits, "id");
            v.html = esc(cc > 1 ? cc + " " + plural(r.a) : r.a) + spell(r.sp);
            break;
        case "level":
            v.full = '<span class="cl-lv">Level ' + r.n + "</span>" + r.gain.join("&nbsp;&nbsp; ");
            v.fcls = "cl-lvrow";
            break;
        case "skill":
            v.skill = true;
            v.full = icon_of_skill(r.name) + "<span>" + esc(r.name) + ' <b class="cl-up">' + r.from
                     + " \u2192 " + r.to + "</b></span>";
            v.fcls = "cl-ev";
            break;
        case "see":
            v.full = img(pic(0, r.name)) + "<span>" + esc(r.words) + "</span>";
            v.fcls = "cl-ev";
            break;
        case "item":
            v.full = img(item_pic(r.letter)) + "<span>" + esc(r.text) + "</span>";
            v.fcls = "cl-ev";
            break;
        case "say":
            v.full = piece(r.l, r.a_, r.b);
            v.fcls = r.warn ? "cl-in cl-warn" : "cl-say";
            break;
        }
        r.subs.forEach(function (q) {
            if (q.cls === "low" && tight) return;      // (a brand's words)
            v.subs.push(q.cls === "low" ? '<span class="cl-low">' + esc(q.s.t) + "</span>"
                        : '<b class="cl-' + q.cls + '">' + esc(q.s.t) + "</b>");
            if (q.cls !== "low") v.keep = (v.keep || 0) + 1;
        });
        return v;
    }

    function img(src) { return src ? '<img alt="" src="' + src + '">' : '<span class="cl-nopic"></span>'; }

    // the game's own skill pictures (tileinfo-gui), by the skill's name
    function icon_of_skill(name)
    {
        var key = low(name) === "alchemy" ? "TRANSMUTATIONS"
                  : name.toUpperCase().replace(/[^A-Z]+/g, "_");
        return '<span class="cl-ic cl-skill" data-skill="' + key + '"></span>';
    }

    function number(n, cls, hot)
    {
        return '<span class="cl-num ' + cls + '">'
               + (hot ? '<span class="cl-hot">' + n + "</span>" : n) + "</span>";
    }

    function row_html(v, k)
    {
        var src = ' data-s="' + v.r.src.join(",") + '"';
        if (v.full !== undefined)
            return '<div class="' + v.fcls + '"' + src + ">" + v.full + "</div>";
        var n = !v.n ? "" : v.r.who === "on" ? number(v.n, "cl-took", v.heavy)
                : number(v.n, v.r.who === "me" ? "cl-gave" : "");
        return '<div class="cl-r cl-row" data-k="' + k + '"' + src + '><span class="cl-n ' + v.cls
            + (v.n ? "" : " cl-plain") + '">' + img(v.pic) + "<span>" + v.html + "</span></span>" + n
            + (v.n && v.note ? '<span class="cl-note cl-low">' + v.note + "</span>" : "") + "</div>"
            + v.subs.map(function (s) { return '<div class="cl-in">' + s + "</div>"; }).join("");
    }

    // several rows as one: "3 others miss", straight after the last attack on you
    function merge(views, pick, words, cls)
    {
        if (pick.length < 2) return views;
        var hits = [], src = [], subs = [];
        pick.forEach(function (v) {
            hits = hits.concat(v.r.hits);
            src = src.concat(v.r.src);
            subs = subs.concat(v.r.subs.filter(function (q) { return q.cls !== "low"; }));
        });
        var ids = Math.max(how_many(hits, "id"), uniq(pick.map(function (v) {
            return v.r.who + v.r.a + (v.r.who === "me" ? v.r.t : ""); })).length);
        var end = 0;
        views.forEach(function (v, i) { if (v.r.who === pick[0].r.who) end = i; });
        var other = views.some(function (v) {
            return v.r.who === pick[0].r.who && pick.indexOf(v) < 0 && !v.r.text && !v.r.label; });
        var a = pick[0].r.a, one = a && pick.every(function (v) { return v.r.a === a; });
        var v = { r: { who: pick[0].r.who, hits: hits, src: src, merged: true, subs: subs },
                  n: sum(hits), cls: cls, pic: "", note: counts(hits).replace(/^\d+ hits(?:, )?/, ""),
                  subs: subs.map(function (q) { return '<b class="cl-' + q.cls + '">' + esc(q.s.t) + "</b>"; }),
                  html: ids + (words.noun ? " " + words.noun : other ? " others" : " enemies") + " " + words.verb };
        v.keep = v.subs.length;
        if (one && !words.noun)
        {
            v.pic = pick[0].pic;
            v.html = ids > 1 ? ids + " " + esc(plural(a)) + " " + words.verb
                             : esc(a) + " " + (words.verb === "miss" ? "misses" : "hits");
        }
        if (words.mine) { v.html = "You miss " + ids + (other ? " others" : " enemies"); v.note = ""; }
        var out = [];
        views.forEach(function (x, i) {
            if (pick.indexOf(x) < 0) out.push(x);
            if (i === end) out.push(v);
        });
        return out;
    }

    function size(views)
    {
        return views.reduce(function (a, v) { return a + 1 + v.subs.length; }, 0);
    }

    // `room` lines at most, in the spec's order: results beside the line, the
    // misses together, the smallest hits together; a heavy hit or a spell that
    // hit you only when nothing else is left
    function squeeze(B, level, room)
    {
        var g = group(B.rows);
        var views = g.map(function (r) { return view(r, B, false); });
        if (level === 0) return views;
        views = g.map(function (r) { return view(r, B, true); });
        if (level === 1 || size(views) <= room) return views;
        function on(v) { return v.r.who === "on" && !v.r.merged && !v.keep; }
        views = merge(views, views.filter(function (v) { return on(v) && !v.n; }),
                      { verb: "miss" }, "cl-dimhit");
        function small(ok)
        {
            for (var k = 2; size(views) > room; k++)
            {
                var all = views.filter(function (v) { return v.r.who === "on" && v.n && !v.r.merged && ok(v); })
                    .sort(function (a, b) { return a.n - b.n; });
                if (all.length < 2) return;
                if (k < all.length && size(views) - k + 1 > room) continue;
                views = merge(views, all.slice(0, k), { verb: "hit" }, "cl-hit");
                return;
            }
        }
        small(function (v) { return !v.heavy && !v.r.sp && !v.keep; });
        if (level < 3) return views;
        if (size(views) > room)
        {
            var mine = views.filter(function (v) { return v.r.who === "me" && !v.n && !v.r.killed; });
            views = merge(views, mine, { mine: true }, "cl-dimme");
        }
        if (size(views) > room)
            views = views.reduce(function (out, v) {
                var q = last(out);
                if (!q || v.r.who !== "say" || q.r.who !== "say") { out.push(v); return out; }
                out[out.length - 1] = { r: $.extend({}, q.r, { src: q.r.src.concat(v.r.src) }),
                                        n: 0, subs: [], fcls: q.fcls, full: q.full + " " + v.full };
                return out;
            }, []);
        if (size(views) > room)
            views = merge(views, views.filter(function (v) { return v.r.who === "ot" && !v.n; }),
                          { noun: "fights between others", verb: "miss" }, "cl-low");
        if (size(views) > room)
            views = merge(views, views.filter(function (v) { return v.r.who === "ot" && !v.r.merged; }),
                          { noun: "others", verb: "fight each other" }, "cl-ot");
        if (size(views) > room) small(function (v) { return !v.heavy; });
        if (size(views) > room) small(function () { return true; });
        return views;
    }

    function rows_html(views)
    {
        var out = "", i = 0;
        while (i < views.length)
        {
            if (!views[i].skill) { out += row_html(views[i], i); i++; continue; }
            // two skills at once share a line
            out += '<div class="cl-sks">';
            for (; i < views.length && views[i].skill; i++) out += row_html(views[i], i);
            out += "</div>";
        }
        return out;
    }

    // labels: where no open turn stands under it with its own
    function old_html(B, labels)
    {
        return '<div class="cl-r cl-old" data-old="' + B.turn + '"><span class="cl-when">' + B.turn
            + (B.what ? " " + B.what : "") + "</span>"
            + number(B.taken, heavy(B.taken, B.max) ? "cl-heavy" : "")
            + (labels ? "<span>taken</span>" : "<span></span>")
            + number(B.dealt, "") + (labels ? "<span>dealt</span>" : "") + "</div>";
    }
    function line_html(l, cls)
    {
        return '<div class="cl-line ' + (cls || "") + '">' + line_dom(l).innerHTML + "</div>";
    }

    // The log as a whole ---------------------------------------------------------

    function in_window()
    {
        var b = document.body.classList;
        return in_game && api.get("combat_log") === "window" && !b.contains("sdc-mobile")
               && window.innerWidth > NARROW;
    }

    function enabled()
    {
        var b = document.body.classList;
        return in_game && api.get("combat_log") !== "game" && !b.contains("sdc-mobile")
               && !b.contains("sdc-mapview") && window.innerWidth > NARROW;
    }

    // the line of an open prompt stays where the game and its typing box need it
    function prompt_el()
    {
        var box = document.getElementById("messages");
        var q = box && box.querySelector("input, #text_cursor");
        return q && q.closest(".game_message");
    }

    // turns on screen, newest last
    function recent_turns()
    {
        var out = [];
        for (var i = lines.length - 1; i >= 0 && out.length < 12; i--)
            if (out.indexOf(lines[i].turn) < 0) out.push(lines[i].turn);
        Object.keys(recs).forEach(function (t) {
            if (is_fight(recs[t]) && out.indexOf(+t) < 0 && (!out.length || +t >= last(out)))
                out.push(+t); });
        return out.sort(function (a, b) { return a - b; });
    }

    var shown = null;          // what is drawn, for check()
    var drawn = 0;

    function draw()
    {
        timer = 0;
        drawn++;
        var pane = document.getElementById("message_pane");
        var box = document.getElementById("messages_container");
        if (!pane || !box) return;
        var win = in_window();
        document.body.classList.toggle("sdc-logwin", win);
        if (win) { back = false; draw_window(pane, box); return; }
        if (wbar) close_window(pane, box);
        if (back && enabled()) return;
        back = false;
        if (!root || !pane.contains(root))
        {
            root = document.createElement("div");
            root.id = "sdc_clog";
            pane.appendChild(root);
        }
        var off = !enabled(), prompt = off ? null : prompt_el();
        var turns = off ? [] : recent_turns().map(analyse);
        // the lines at the end that the prompt already shows
        var hidden = prompt && lines.length ? last(lines) : null;

        // the last fight stays open until something happens in a later turn
        var open = null, i, f = -1;
        for (i = turns.length - 1; i >= 0 && f < 0; i--) if (turns[i].fight) f = i;
        if (f >= 0 && (player.turn || 0) < turns[f].turn + 4
            && turns.slice(f + 1).every(function (B) { return B.turn <= turns[f].turn + 1; }))
            open = turns[f];

        root.style.height = "";
        // The log's room is the game's own message area and nothing else: as
        // many lines as the game gives it, and the line under them that is
        // kept free for "--more--" whenever that doesn't show.
        if (off)
        {
            box.classList.remove("sdc-clog-room");
            box.style.height = "";
        }
        else
        {
            var line = parseFloat(window.getComputedStyle(document.getElementById("messages")).lineHeight) || 22;
            var more = document.getElementById("more");
            var base = parseFloat(box.style.maxHeight) || box.offsetHeight;
            if (!more || more.style.display === "none")
                base += Math.max(0, Math.min(line, window.innerHeight
                                 - box.getBoundingClientRect().top - base - 1));
            var tall = Math.floor(base) + "px";
            if (box.style.height !== tall) box.style.height = tall;
            box.classList.add("sdc-clog-room");
            base = Math.floor(base);
            if (prompt) base -= prompt_height(prompt);
        }
        var done = false;
        shown = null;
        if (open)
        {
            done = draw_fight(turns, f, hidden, base);
            if (!shown) open = null;
        }
        else if (f >= 0)
            done = draw_calm(turns, hidden, base);

        document.body.classList.toggle("sdc-clog", done);
        $(".game_message.sdc-clog-keep").removeClass("sdc-clog-keep");
        box.classList.toggle("sdc-clog-ask", done && !!prompt);
        if (!done)
        {
            root.innerHTML = "";
            root.className = "";
            // its lines were folded away: back to the newest
            if (folded || !off) box.scrollTop = box.scrollHeight;
            folded = false;
            return;
        }
        if (prompt) prompt.classList.add("sdc-clog-keep");
        root.className = "sdc-clg " + (open ? "cl-fight" : "cl-calm");
        // (clear of that box: the lines move up, not behind it)
        var up = root.querySelector(".cl-two") ? shown && shown.covered || 0 : 0;
        root.style.bottom = (up + pane.clientHeight - box.offsetTop - box.offsetHeight
                             + (prompt ? prompt.offsetHeight : 0)) + "px";
        finish();
        if (root.style.height) root.scrollTop = root.scrollHeight;
    }

    function prompt_height(el)
    {
        var was = el.classList.contains("sdc-clog-keep");
        el.classList.add("sdc-clog-keep");
        var h = el.offsetHeight;
        if (!was) el.classList.remove("sdc-clog-keep");
        return h;
    }

    // the game's lines folded away and ours laid out, which measuring needs
    var folded = false;
    function fold()
    {
        folded = true;
        document.body.classList.add("sdc-clog");
    }

    function height() { return root.firstChild ? root.firstChild.offsetHeight : 0; }

    function unhidden(ls, hidden) { return ls.filter(function (l) { return l !== hidden; }); }
    function lines_of(B)
    {
        return lines.filter(function (l) { return l.turn === B.turn; });
    }

    // what came right after the fight (a skill that went up): a level, a skill
    // or a new enemy looks as it does within a fight, the rest stays as it is
    function news(T, hidden)
    {
        var out = [], R = recs[T.turn] || { xl: [] };
        unhidden(lines_of(T), hidden).forEach(function (l) {
            var ss = T.S.filter(function (s) { return s.l === l; });
            var evs = ss.map(function (s) { return event_of(s, R); });
            if (ss.length && evs.every(Boolean))
                evs.forEach(function (e) {
                    var v = view($.extend({ who: e.type, hits: [], subs: [], src: [] }, e), T, false);
                    out.push('<div class="' + v.fcls + '">' + v.full + "</div>"); });
            else out.push(line_html(l));
        });
        return out;
    }

    function head_html(B)
    {
        return '<div class="cl-r cl-top"><span class="cl-teal">Turn ' + B.turn + "</span>"
            + number(B.taken, B.taken ? "cl-took" : "cl-low", heavy(B.taken, B.max)) + "<span>taken</span>"
            + number(B.dealt, B.dealt ? "cl-gave" : "cl-low") + "<span>dealt</span></div>";
    }

    function draw_fight(turns, f, hidden, limit)
    {
        var B = turns[f];
        root.className = "sdc-clg cl-fight";
        fold();
        // one line to measure by
        root.innerHTML = "<div><div class='cl-line'>x</div></div>";
        var line = height();
        var after = [];
        turns.slice(f + 1).forEach(function (T) { after = after.concat(news(T, hidden)); });
        // up to two older lines: earlier fights, or what the game said
        var old = B.lead.slice(-2).map(function (r) {
            return '<div class="cl-line cl-old">' + piece(r.l, r.a, r.b) + "</div>"; });
        var fights = [];
        for (var i = f - 1; i >= 0 && fights.length < 2; i--)
        {
            if (turns[i].fight)
            {
                fights.unshift(old_html(turns[i]));
                if (old.length < 2) old.unshift(fights[0]);
                continue;
            }
            var ls = lines_of(turns[i]);
            for (var j = ls.length - 1; j >= 0 && old.length < 2; j--)
                old.unshift(line_html(ls[j], "cl-old"));
        }
        var head = head_html(B);
        // in this order: everything; earlier fights without what was said
        // before; results beside their line; fewer earlier fights; two columns;
        // the spec's ways to shorten a turn; and only then merging what should
        // stay apart
        var tries = [[old, 0], [fights, 0], [fights, 1], [fights.slice(-1), 1], [[], 1]], q;
        var wide = root.offsetWidth >= WIDE;
        if (wide) tries.push([fights, 1, 0, true], [fights.slice(-1), 1, 0, true], [[], 1, 0, true]);
        for (q = 12; q >= 1; q--) tries.push([[], 2, q]);
        if (wide) tries.push([[], 2, 1, true]);
        for (q = 12; q >= 1; q--) tries.push([[], 3, q]);
        if (wide) tries.push([[], 3, 1, true]);
        // the "0 spectators" box can lie over the end of the right column
        var chat = document.getElementById("chat"), low_ = chat && chat.getBoundingClientRect();
        var floor = document.getElementById("messages_container").getBoundingClientRect().bottom;
        var covered = low_ && low_.width && low_.top < floor ? floor - low_.top : 0;
        var views, html, ok = false, seen = {};
        for (i = 0; i < tries.length && !ok; i++)
        {
            views = squeeze(B, tries[i][1], tries[i][2]);
            html = rows_html(views) + after.join("");
            if (tries[i][3]) html = '<div class="cl-two">' + html + "</div>";
            html = tries[i][0].join("") + head + html;
            if (seen[html]) continue;
            seen[html] = true;
            root.innerHTML = '<div class="cl-body">' + html + "</div>";
            ok = height() + (tries[i][3] ? covered : 0) <= limit + 1;
        }
        // No room even so, mostly because of what the game said since: the top
        // scrolls out of sight, as in any log, and the wheel brings it back.
        if (!ok)
        {
            views = squeeze(B, 3, 1);
            root.innerHTML = '<div class="cl-body">' + head + rows_html(views) + after.join("") + "</div>";
            root.style.height = limit + "px";
        }
        shown = { B: B, views: views, fits: ok, covered: covered, lines: height() / line };
        return true;
    }

    // no fight this turn: the game's sentences as they are, with the last
    // fights (two at most) as one grey line each. Once no fight is left in
    // view the game's own log takes over again.
    function draw_calm(turns, hidden, base)
    {
        var parts = [], fights = 0, k = 0;
        root.className = "sdc-clg cl-calm";
        fold();
        root.innerHTML = "<div><div class='cl-line'>x</div></div>";
        var room = Math.max(3, Math.floor(base / height() + 0.1));
        for (var i = turns.length - 1; i >= 0 && parts.length < room; i--)
        {
            if (turns[i].fight)
            {
                if (fights++ >= 2) break;
                parts.unshift(old_html(turns[i], true));
                turns[i].lead.slice().reverse().forEach(function (r) {
                    if (parts.length < room)
                        parts.unshift('<div class="cl-line">' + piece(r.l, r.a, r.b) + "</div>"); });
                continue;
            }
            var ls = unhidden(lines_of(turns[i]), hidden);
            for (k = ls.length - 1; k >= 0 && parts.length < room; k--)
                parts.unshift(line_html(ls[k]));
        }
        if (!fights) return false;
        for (;;)
        {
            root.innerHTML = '<div class="cl-body">' + parts.join("") + "</div>";
            if (height() <= base + 1 || parts.length < 2) break;
            parts.shift();          // (long lines take two)
        }
        return root.querySelector("[data-old]") !== null;
    }

    // spell icons and hovering, once the layout is settled
    function icons(el)
    {
        $(el).find(".cl-ic").each(function () {
            var t = this.getAttribute("data-tile"), s = this.getAttribute("data-skill"), el = this;
            if (t) el.appendChild(plate.icon({ tile: +t }, 32));
            else skillpage.icon(s, function (c) { if (c) el.appendChild(c); });
        });
    }

    function finish()
    {
        icons(root);
        api.emit("log_clear");
        if (!shown) return;
        $(root).find(".cl-row").each(function () {
            var v = shown.views[+this.getAttribute("data-k")];
            if (!v) return;
            this.sdcMons = [];
            v.r.hits.forEach(function (h) {
                if (h.id) this.sdcMons.push({ id: h.id, x: h.x, y: h.y });
                if (h.tid) this.sdcMons.push({ id: h.tid, x: h.tx, y: h.ty });
            }, this);
            if (this.sdcMons.length) api.emit("log_row", this);
        });
    }
    // Scrolling back ---------------------------------------------------------------
    //
    // The wheel over the message area goes back through everything remembered,
    // in place, each fight in full as in Ctrl+P. Scrolling down to the end, or
    // anything new from the game, returns to the log as it was.
    var back = false;

    function on_wheel(ev)
    {
        // (the window scrolls by itself; the map must not zoom under it)
        if (in_window()) { ev.stopPropagation(); return; }
        if (!enabled() || !ev.deltaY) return;
        var step = ev.deltaMode === 1 ? ev.deltaY * 24 : ev.deltaY;
        if (!back)
        {
            if (step > 0 || !lines.length || prompt_el()) return;
            if (timer) { window.clearTimeout(timer); draw(); }
            if (!root) return;
            var box = document.getElementById("messages_container");
            var html = "", last_turn = null;
            lines.forEach(function (l) {
                if (l.turn === last_turn) return;
                last_turn = l.turn;
                var B = analyse(l.turn);
                html += B.fight ? '<div class="cl-turn">' + full_html(B) + "</div>"
                                : lines_of(B).map(function (q) { return line_html(q); }).join("");
            });
            back = true;
            shown = null;
            fold();
            root.className = "sdc-clg cl-back";
            root.style.bottom = "0";
            root.style.height = box.offsetHeight + "px";
            root.innerHTML = '<div class="cl-body">' + html + "</div>";
            icons(root);
            root.scrollTop = root.scrollHeight;
        }
        root.scrollTop += step;
        ev.preventDefault();
        ev.stopPropagation();
        if (step > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 2)
        {
            back = false;
            draw();
        }
    }

    // The floating window --------------------------------------------------------
    //
    // The game's message pane, lifted out of the page's bottom: a bar to move
    // it by, edges and corners to size it by, the log, and under it whatever
    // the game itself keeps in the pane (the line of an open question with its
    // typing box, "--more--"). Place and size are remembered; double-click on
    // the bar puts it back.
    var WIN_KEY = "sdc-log-window", MIN_W = 320, MIN_H = 130;
    var wbar = null, grips = [], place = null;    // {x, y, w, h}, null = the usual place
    var blocks = {};                              // turn -> {el, B}
    var at_end = true, left_at = 0;               // scrolled away during this command
    try { place = JSON.parse(window.localStorage.getItem(WIN_KEY)); }
    catch (e) { place = null; }
    if (!place || !(place.w > 0 && place.h > 0)) place = null;

    function save_place()
    {
        try
        {
            if (place) window.localStorage.setItem(WIN_KEY, JSON.stringify(place));
            else window.localStorage.removeItem(WIN_KEY);
        }
        catch (e) { /* not remembered, no harm */ }
    }

    // bottom left, clear of the quick-use bar in the middle
    function usual_place()
    {
        var W = window.innerWidth, H = window.innerHeight;
        var c = document.getElementById("action-panel"), q = c && c.getBoundingClientRect();
        var w = Math.min(700, W * 0.5);
        if (q && q.width && q.left > MIN_W + 60) w = Math.min(w, q.left - 30);
        var h = Math.min(300, Math.round(H * 0.36));
        return { x: 12, y: H - h - 12, w: Math.round(w), h: h };
    }

    function put_window(pane)
    {
        var W = window.innerWidth, H = window.innerHeight, p = place || usual_place();
        // wholly on the screen, whatever its size is now
        var w = Math.max(MIN_W, Math.min(W - 4, p.w)), h = Math.max(MIN_H, Math.min(H - 4, p.h));
        var x = Math.max(0, Math.min(W - w, p.x)), y = Math.max(0, Math.min(H - h, p.y));
        pane.style.left = x + "px";
        pane.style.top = y + "px";
        pane.style.width = w + "px";
        pane.style.height = h + "px";
        pane.classList.toggle("cl-slim", w < 640);
        return { x: x, y: y, w: w, h: h };
    }

    function dragged(el, pane, fn)
    {
        el.addEventListener("pointerdown", function (ev) {
            if (ev.button || $(ev.target).closest("button").length) return;
            ev.preventDefault();
            ev.stopPropagation();
            el.setPointerCapture(ev.pointerId);
            var o = put_window(pane), x0 = ev.clientX, y0 = ev.clientY, moved = false;
            function move(e)
            {
                moved = true;
                place = fn(o, e.clientX - x0, e.clientY - y0);
                put_window(pane);
                if (at_end) root.scrollTop = root.scrollHeight;
            }
            function up()
            {
                el.removeEventListener("pointermove", move);
                el.removeEventListener("pointerup", up);
                el.removeEventListener("pointercancel", up);
                if (moved) { place = put_window(pane); save_place(); }
            }
            el.addEventListener("pointermove", move);
            el.addEventListener("pointerup", up);
            el.addEventListener("pointercancel", up);
        });
    }

    function open_window(pane)
    {
        wbar = document.createElement("div");
        wbar.className = "cl-bar";
        wbar.title = "Drag to move, double-click to put it back";
        wbar.innerHTML = '<span>Messages</span>'
            + '<button type="button" data-j="-1" title="Start of this fight, then the one before">[</button>'
            + '<button type="button" data-j="1" title="End of this fight, then the one after">]</button>';
        pane.insertBefore(wbar, pane.firstChild);
        $(wbar).on("mousedown", "button", function (ev) { ev.preventDefault(); })
               .on("click", "button", function () {
                   jump_in(root, root, ".cl-turn", +this.getAttribute("data-j")); })
               .on("dblclick", function (ev) {
                   if ($(ev.target).closest("button").length) return;
                   place = null;
                   save_place();
                   put_window(pane); });
        dragged(wbar, pane, function (o, x, y) { return { x: o.x + x, y: o.y + y, w: o.w, h: o.h }; });
        ["n", "s", "w", "e", "nw", "ne", "sw", "se"].forEach(function (k) {
            var g = document.createElement("div");
            g.className = "cl-grip cl-grip-" + k;
            pane.appendChild(g);
            grips.push(g);
            dragged(g, pane, function (o, x, y) {
                var p = { x: o.x, y: o.y, w: o.w, h: o.h };
                if (k.indexOf("e") >= 0) p.w = Math.max(MIN_W, Math.min(window.innerWidth - o.x, o.w + x));
                if (k.indexOf("s") >= 0) p.h = Math.max(MIN_H, Math.min(window.innerHeight - o.y, o.h + y));
                if (k.indexOf("w") >= 0)
                {
                    p.w = Math.max(MIN_W, Math.min(o.x + o.w, o.w - x));
                    p.x = o.x + o.w - p.w;
                }
                if (k.indexOf("n") >= 0)
                {
                    p.h = Math.max(MIN_H, Math.min(o.y + o.h, o.h - y));
                    p.y = o.y + o.h - p.h;
                }
                return p;
            });
        });
        // new messages don't pull you back while you read; your next move does
        root.addEventListener("scroll", function () {
            if (!wbar) return;
            var was = at_end;
            at_end = root.scrollTop + root.clientHeight >= root.scrollHeight - 6;
            if (was && !at_end) left_at = act;
            pill(pane);
        });
        pane.addEventListener("mouseenter", over);
        pane.addEventListener("mouseleave", over);
        blocks = {};
        root.innerHTML = "";
        root.style.cssText = "";
        at_end = true;
    }

    var pointed = false;
    function over(ev) { pointed = ev.type === "mouseenter"; }

    function close_window(pane, box)
    {
        $(wbar).remove();
        $(grips).remove();
        $(pane).find(".cl-newest").remove();
        pane.removeEventListener("mouseenter", over);
        pane.removeEventListener("mouseleave", over);
        pane.style.cssText = pane.style.fontSize ? "font-size:" + pane.style.fontSize : "";
        pane.classList.remove("cl-slim");
        wbar = null;
        grips = [];
        blocks = {};
        pointed = false;
        // a fresh box: the old one has the window's scroll listener
        if (root) $(root).remove();
        root = null;
        document.body.classList.remove("sdc-clog");
    }

    function pill(pane)
    {
        var b = $(pane).find(".cl-newest");
        if (at_end) { b.remove(); return; }
        if (b.length) return;
        $('<button type="button" class="cl-newest">Newest \u2193</button>')
            .on("mousedown", function (ev) { ev.preventDefault(); })
            .on("click", function () { root.scrollTop = root.scrollHeight; })
            .appendTo(pane);
    }

    // a question without a typing box or cursor: the last line, while the game
    // waits for something other than a command
    function open_question()
    {
        var el = prompt_el(), l = last(lines);
        if (el || !l || l.ch !== CH.PROMPT || waiting) return el;
        return $("#messages .game_message").last()[0];
    }

    function draw_window(pane, box)
    {
        if (!root || !pane.contains(root))
        {
            root = document.createElement("div");
            root.id = "sdc_clog";
            pane.insertBefore(root, box);
            wbar = null;
        }
        if (!wbar || !pane.contains(wbar))
        {
            grips.forEach(function (g) { $(g).remove(); });
            grips = [];
            if (root.previousSibling !== null || root.nextSibling !== box) pane.insertBefore(root, box);
            open_window(pane);
        }
        root.className = "sdc-clg cl-win";
        box.classList.remove("sdc-clog-room", "sdc-clog-ask");
        box.style.height = "";
        document.body.classList.add("sdc-clog");
        put_window(pane);

        var ask = open_question(), q = ask && last(lines);
        $(".game_message.sdc-clog-keep").removeClass("sdc-clog-keep");
        if (ask) ask.classList.add("sdc-clog-keep");

        if (!at_end && act !== left_at) at_end = true;
        var turns = [], seen = {}, t, i;
        for (i = 0; i < lines.length; i++)
        {
            t = lines[i].turn;
            if (!seen[t]) { seen[t] = true; turns.push(t); }
        }
        Object.keys(recs).forEach(function (r) {
            if (!seen[r] && is_fight(recs[r]) && (!turns.length || +r > last(turns)))
            { seen[r] = true; turns.push(+r); } });
        Object.keys(blocks).forEach(function (b) {
            if (!seen[b]) { $(blocks[b].el).remove(); delete blocks[b]; } });
        var before = null, changed = false;
        shown = null;
        turns.forEach(function (n) {
            var B = analyse(n), b = blocks[n], asked = q && q.turn === n ? q : null;
            if (!b || b.B !== B || b.asked !== asked)
            {
                var el = document.createElement("div");
                el.className = "cl-t" + (B.fight ? " cl-turn" : "");
                el.innerHTML = B.fight ? full_html(B, true)
                    : unhidden(lines_of(B), asked).map(function (l) { return line_html(l); }).join("");
                if (b) $(b.el).replaceWith(el);
                else if (before) $(before).after(el);
                else root.insertBefore(el, root.firstChild);
                blocks[n] = b = { el: el, B: B, asked: asked };
                icons(el);
                if (B.fight) point_out(el, B);
                changed = true;
            }
            before = b.el;
            if (B.fight) shown = { B: B, views: [], fits: true, lines: 0, el: b.el };
        });
        if (changed) api.emit("log_clear");
        // the action going on, while a turn plays step by step (steps.js)
        $(root).find(".cl-now").removeClass("cl-now");
        if (before) $(before).find(".cl-row, .cl-line").last().addClass("cl-now");
        if (at_end) root.scrollTop = root.scrollHeight;
        pill(pane);
    }

    // pointing at a line outlines its monsters, as in the bottom log
    function point_out(el, B)
    {
        var rows = $(el).find(".cl-row");
        var fights = B.rows.filter(function (r) { return /^(?:me|on|ot|cast)$/.test(r.who); });
        if (rows.length !== fights.length) return;
        rows.each(function (i) {
            var w = this.sdcMons = [];
            fights[i].hits.forEach(function (h) {
                if (h.id) w.push({ id: h.id, x: h.x, y: h.y });
                if (h.tid) w.push({ id: h.tid, x: h.tx, y: h.ty });
            });
            if (w.length) api.emit("log_row", this);
        });
    }

    // The whole history (Ctrl+P) ------------------------------------------------
    //
    // The game's screen, with every fight drawn as on the map's log but with
    // nothing put together: one line for each attack, however many there are
    // (pointing at it shows the game's own words). Turns without a fight, and
    // those from before this page was opened, keep the game's text. The game
    // sends the turn of each of its lines ("sdc_history") just before the text.
    var turns_of_history = null;

    function full_html(B, live)
    {
        var said = function (r) {
            return r.src.length && B.S[r.src[0]].ch === CH.PROMPT; };
        // (the history screen has no questions; in the window an open one stays)
        var rows = B.rows.filter(function (r) { return live || !(r.who === "say" && said(r)); });
        return B.lead.map(function (r) {
                return '<div class="cl-line">' + piece(r.l, r.a, r.b) + "</div>"; }).join("")
            + head_html(B)
            + rows.map(function (r, i) {
                var words = r.src.slice().sort(function (p, q) { return p - q; }).map(function (k) { return B.S[k].t; }).join(" ");
                return '<div title="' + esc(words) + '">' + row_html(view(r, B, false), i) + "</div>";
            }).join("");
    }

    // the popup's text, one piece of html per line, colours carried over
    function text_lines(text)
    {
        var l = { html: text }, all = line_dom(l).textContent.split("\n"), at = 0;
        return all.map(function (t) {
            var h = t ? piece(l, at, at + t.length) : "";
            at += t.length + 1;
            return h;
        });
    }

    // -> {grouped, plain}: both forms, every turn in a block of its own
    function history_html(text, turns)
    {
        var ls = text_lines(text), g = "", p = "", any = false, i = 0;
        if (ls.length !== turns.length) return null;      // (not what we think it is)
        while (i < ls.length)
        {
            var t = turns[i], raw = "";
            for (; i < ls.length && turns[i] === t; i++)
                raw += '<div class="cl-line">' + (ls[i] || "&nbsp;") + "</div>";
            var B = recs[t] || cache[t] ? analyse(t) : null;
            // (the oldest remembered turn may have lost its first lines)
            var fight = B && B.fight && !B.S.some(function (s) { return s.l.before; });
            any = any || fight;
            var open = '<div class="cl-t' + (fight ? " cl-turn" : "") + '">';
            g += open + (fight ? full_html(B) : raw) + "</div>";
            p += '<div class="cl-t' + (fight ? " cl-was" : "") + '">' + raw + "</div>";
        }
        return any ? { grouped: g, plain: p } : null;
    }

    // Its keys: [ and ] go from fight to fight, t switches between this form
    // and the game's text at the same place. Listed at the lower edge.
    var hist = null, hist_plain = false;

    function hist_open() { return hist && document.body.contains(hist.pop); }

    function hist_fill()
    {
        hist.el.innerHTML = '<div class="sdc-clg">' + (hist_plain ? hist.html.plain : hist.html.grouped)
                            + "</div>";
        icons(hist.el);
        $(hist.pop).find(".sdc-hist-t").text(hist_plain ? "grouped by turn" : "game's text");
        if (hist.bar.recalculateImmediate) hist.bar.recalculateImmediate();
    }
    function hist_end() { hist.sc.scrollTop = hist.sc.scrollHeight; }

    function hist_switch()
    {
        var sc = hist.sc, top = sc.getBoundingClientRect().top;
        var end = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4;
        var n = -1, part = 0;
        $(hist.el).find(".cl-t").each(function (i) {
            var r = this.getBoundingClientRect();
            if (n < 0 && r.bottom > top + 2) { n = i; part = (top - r.top) / (r.height || 1); } });
        hist_plain = !hist_plain;
        hist_fill();
        if (end || n < 0) { hist_end(); return; }
        var q = $(hist.el).find(".cl-t")[n].getBoundingClientRect();
        sc.scrollTop += q.top - sc.getBoundingClientRect().top + part * q.height;
    }

    // dir -1: start of this fight, then the one before; 1: its end, then the
    // one after
    function jump_in(sc, el_, sel, dir)
    {
        var top = sc.getBoundingClientRect().top, to = null, el = null;
        var all = $(el_).find(sel).get().map(function (e) {
            var h = $(e).find(".cl-top")[0] || e;
            return { e: e, from: h.getBoundingClientRect().top - top + sc.scrollTop,
                     end: e.getBoundingClientRect().bottom - top + sc.scrollTop }; });
        if (!all.length) return;
        if (dir < 0)
        {
            var up = all.filter(function (q) { return q.from < sc.scrollTop - 3; });
            el = last(up) || all[0];
            to = el.from;
        }
        else
        {
            el = all.filter(function (q) { return q.end > sc.scrollTop + sc.clientHeight + 3; })[0];
            to = el ? el.end - sc.clientHeight : sc.scrollHeight;
            el = el || last(all);
        }
        sc.scrollTop = to;
        $(el_).find(".cl-here").removeClass("cl-here");
        $(el.e).addClass("cl-here");
    }

    function hist_jump(dir)
    {
        jump_in(hist.sc, hist.el, hist_plain ? ".cl-was" : ".cl-turn", dir);
    }

    window.addEventListener("keydown", function (ev) {
        if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
        // in play [ and ] are the game's: the window's only under the pointer
        if (!hist_open())
        {
            if (!pointed || !wbar || (ev.key !== "[" && ev.key !== "]") || prompt_el()
                || $("#ui-stack .ui-popup").length) return;
            jump_in(root, root, ".cl-turn", ev.key === "[" ? -1 : 1);
            ev.preventDefault();
            ev.stopImmediatePropagation();
            return;
        }
        if (ev.key === "[") hist_jump(-1);
        else if (ev.key === "]") hist_jump(1);
        else if (ev.key === "t") hist_switch();
        else return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
    }, true);

    function show_history(text)
    {
        var turns = turns_of_history;
        hist = null;
        if (api.get("combat_log") === "game" || document.body.classList.contains("sdc-mobile")) return;
        // the popup is made right after this, and told to start at its end
        window.setTimeout(function () {
            try
            {
                var pop = $("#ui-stack .ui-popup").last().find(".formatted-scroller")[0];
                var bar = pop && $(pop).find(".body").data("scroller");
                var html = bar && history_html(text, turns);
                if (!html) return;
                hist = { pop: pop, bar: bar, html: html, el: bar.getContentElement(),
                         sc: bar.getScrollElement() };
                $(pop).addClass("sdc-clog-hist").append('<div class="sdc-hist-foot"><b>[</b> <b>]</b> fight'
                    + ' &nbsp; <b>t</b> <span class="sdc-hist-t"></span> &nbsp; <b>Esc</b> close</div>');
                hist_fill();
                hist_end();
                window.setTimeout(function () { if (hist_open()) hist_end(); }, 60);
            }
            catch (e) { api.warn("combat log history", e); }
        }, 0);
    }

    // drawn once per burst of messages
    function later()
    {
        if (!timer) timer = window.setTimeout(function () {
            try { draw(); }
            catch (e)
            {
                // whatever goes wrong, the game's own log is still there
                api.warn("combat log", e);
                window.sdc_clog.error = String(e && e.stack || e);
                document.body.classList.remove("sdc-clog");
                if (root) root.innerHTML = "";
            }
        }, 0);
    }

    function watch()
    {
        if (watcher) watcher.disconnect();
        var pane = document.getElementById("message_pane");
        if (!pane || !window.MutationObserver) return;
        pane.addEventListener("wheel", on_wheel, { passive: false });
        // prompts come and go inside the game's own lines, "--more--" below
        watcher = new MutationObserver(function (l) {
            if (l.some(function (m) { return !(root && root.contains(m.target))
                                              && !(wbar && m.target === wbar.parentNode); }))
                later();
        });
        watcher.observe(pane, { childList: true, subtree: true });
        var more = document.getElementById("more");
        if (more) watcher.observe(more, { attributes: true, attributeFilter: ["style"] });
    }

    api.on("game_init", function () {
        lines = [];
        recs = {};
        cache = {};
        pics = {};
        root = wbar = null;
        grips = [];
        blocks = {};
        pointed = false;
        back = false;
        begun = waiting = false;
        in_game = true;
        watch();
        later();
    });
    api.on("game_cleanup", function () {
        in_game = false;
        if (watcher) watcher.disconnect();
        document.body.classList.remove("sdc-clog");
        document.body.classList.remove("sdc-logwin");
    });
    api.on("setting", function (k) {
        if (k !== "combat_log" && k !== "mobile") return;
        // the map gets or gives back the message area
        if (k === "combat_log") api.command("relayout");
        later();
    });
    var turn_drawn = -1, map_was = false;
    api.on("hud_update", function () {
        // a quiet step closes the last fight after a while
        if (player.turn !== turn_drawn) { turn_drawn = player.turn; later(); }
    });
    var tick = 0;
    api.on("frame", function () {
        var m = document.body.classList.contains("sdc-mapview");
        if (m !== map_was) { map_was = m; later(); }
        if (++tick % 10 === 0) remember_all();   // three times a second
    });
    $(window).on("resize.sdcclog", function () { later(); });

    // For tests: what the game said and where it went ----------------------------
    window.sdc_clog = {
        lines: function () { return lines; },
        turns: function () { return recent_turns().map(analyse); },
        recs: function () { return recs; },
        shown: function () { return shown; },
        drawn: function () { return drawn; },
        // for the fight on screen: sentences that no part of the log stands
        // for, and whether the numbers add up
        check: function () {
            if (timer) { window.clearTimeout(timer); draw(); }
            if (!shown || !root) return null;
            var have = {}, B = shown.B, box = shown.el || root;
            $(box).find("[data-s]").each(function () {
                this.getAttribute("data-s").split(",").forEach(function (i) { have[i] = true; }); });
            function add(sel)
            {
                return $(box).find(".cl-row " + sel).get().reduce(function (a, e) {
                    return a + +e.textContent; }, 0);
            }
            var hurt = (recs[B.turn] || { hurt: [] }).hurt;
            return { lead: B.S.filter(function (s) { return s.lead; }).length, turn: B.turn, said: B.S.length, fits: shown.fits, lines: shown.lines,
                     missing: B.S.filter(function (s) { return !have[s.i] && !s.lead; })
                                 .map(function (s) { return s.t; }),
                     taken: B.taken, orange: add(".cl-took"), hurt: sum(hurt),
                     dealt: B.dealt, green: add(".cl-gave"), text: box.innerText };
        }
    };

    return {};
});
