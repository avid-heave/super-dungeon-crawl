// Turn replay, attack lines and log-line hover (session 06; ideas from
// Brogue / Hoplite turn playback, Cogmind's attack paths and the
// r/roguelikedev "hover a message to find its monster" thread).
//
// The patched crawl sends one "sdc_atk" message per melee or ranged attack
// you can see (attack.cc sdc_report): attacker and defender positions at the
// time of the attack, client ids, names, factions (p you, a ally, e enemy,
// n neutral), result (hit / miss / block), damage and whether it killed.
// All attacks of one turn arrive in one burst.
//
//   Replay (option turn_replay): a burst of MIN_EVENTS or more attacks is
//     laid out on a timeline, one replay-speed gap apart (Replay speed setting), starting LEAD ms after the burst
//     (after combat.js has matched the log lines). combat.js asks slot() for
//     the time of each number it shows, so numbers, attack lines and
//     monster-vs-monster numbers play in the order things happened. Any key
//     press during a replay skips to the end: pending lines are dropped and
//     delayed combat numbers start at once. The game itself is never held.
//   Attack lines (attack_lines): a short streak from attacker to target,
//     gold for you, teal for allies, red for enemies, grey for neutrals;
//     dashed for a miss, ending in a bar for a block. The attacker's tile
//     flashes a ring.
//   Fight numbers (fight_numbers): "-N" / "miss" / "blocked" on fights
//     between two monsters (your own fights already have numbers).
//   Log hover (log_hover): hovering a log line outlines the monsters it
//     names: those of the attacks that came with the line (by client id,
//     where they are now, or dashed where last seen), else every monster in
//     view with a matching name.
// Emits "replay" ({until, n}) when a replay starts. Debug:
// window.sdc_turnplay_test() plays a fake five-attack turn around you.
define(["jquery", "./sdc_api", "./player", "./dungeon_renderer",
        "./map_knowledge", "./fxkit", "comm"],
function ($, api, player, dungeon_renderer, map_knowledge, kit, comm) {
    "use strict";

    api.register_option({ key: "turn_replay",
                          label: "Replay busy turns in order",
                          default: true,
                          choices: [[true, "On"], [false, "Off"]] });
    // session 07: lines were busy in simple fights. When, how they look,
    // and the replay speed are now settings. Old true/false values of
    // attack_lines read as "replay" / "off".
    api.register_option({ key: "attack_lines", label: "Attack lines",
                          default: "replay",
                          choices: [["replay", "Only during replays"],
                                    ["always", "Always"],
                                    ["off", "Off"]] });
    api.register_option({ key: "attack_line_style",
                          label: "Attack line look",
                          default: "thin",
                          choices: [["thin", "Thin"],
                                    ["dots", "Dotted"],
                                    ["chevron", "Chevron at target"],
                                    ["bold", "Bold (original)"]] });
    api.register_option({ key: "replay_speed", label: "Replay speed",
                          default: "normal",
                          choices: [["fast", "Fast"],
                                    ["normal", "Normal"],
                                    ["slow", "Slow"],
                                    ["vslow", "Very slow"]] });
    api.register_option({ key: "fight_numbers",
                          label: "Numbers on fights between monsters",
                          default: true });
    api.register_option({ key: "log_hover",
                          label: "Hover a log line to find its monster",
                          default: true });

    var GAPS = { fast: 260, normal: 380, slow: 520, vslow: 700 };
    function gap_ms() { return GAPS[api.get("replay_speed")] || GAPS.normal; }
    var MIN_EVENTS = 3;       // fewer attacks in a turn: no replay
    var LEAD = 150;           // after combat.js's 110 ms message batch
    var MAX_SPAN = 3200;      // a huge turn is squeezed into this (at Fast;
                              // scaled with the replay speed)
    var COL = { p: "255,217,74", a: "62,224,176", e: "255,74,74",
                n: "190,190,190" };

    var burst = null;         // {evs, timer}
    var timeline = [];        // [{e, t, claimed}] this replay
    var recent = [];          // last attacks (for log hover)
    var timers = [];
    var replay_until = 0;
    var init_time = 0;

    function now() { return kit.now(); }
    function on(k) { return !!api.get(k); }

    function norm(n)
    {
        return String(n || "").toLowerCase()
            .replace(/^(the|an?|your)\s+/, "").replace(/\s+\(.*\)$/, "").trim();
    }

    // Burst -> timeline ----------------------------------------------------

    function on_atk(e)
    {
        if (!e || now() - init_time < 1500) return;
        e.t_arr = now();
        api.emit("atk", e);     // combat.js: numbers for your own fights
        recent.push(e);
        if (recent.length > 80) recent.shift();
        if (!burst)
        {
            burst = { evs: [] };
            // every message of one turn is handled in the same task
            burst.timer = window.setTimeout(finalize, 15);
        }
        burst.evs.push(e);
    }

    // tests slow every animation down by window.__slow; the timeline follows
    function slowk() { return window.__slow > 0 ? window.__slow : 1; }

    function finalize()
    {
        var evs = burst ? burst.evs : [];
        burst = null;
        if (!evs.length) return;
        var replay = on("turn_replay") && evs.length >= MIN_EVENTS
                     && !kit.reduced();
        var g = gap_ms();
        var gap = (replay ? Math.min(g, MAX_SPAN * g / GAPS.fast / evs.length)
                          : 0) * slowk();
        var start = now() + (replay ? LEAD * slowk() : 0);
        if (replay) timeline = [];
        evs.forEach(function (e, i) {
            var t = start + i * gap;
            if (replay) timeline.push({ e: e, t: t, claimed: false });
            later(function () { play(e, replay); }, t - now());
        });
        if (replay)
        {
            replay_until = start + (evs.length - 1) * gap + 300 * slowk();
            api.emit("replay", { until: replay_until, n: evs.length });
        }
    }

    function later(fn, ms)
    {
        var id = window.setTimeout(function () {
            timers = timers.filter(function (x) { return x !== id; });
            try { fn(); } catch (err) { api.warn("turnplay", err); }
        }, Math.max(0, ms));
        timers.push(id);
    }

    // For combat.js: ms until the attack that matches this number plays, or
    // null when no replay covers it (combat.js then uses its own stagger).
    //   dir "out": your attack on the monster at pos (or named `name`)
    //   dir "in":  an attack on you by `name`
    function slot(dir, pos, name)
    {
        var t = now();
        if (t > replay_until || !timeline.length) return null;
        name = norm(name);
        var pick = null;
        function scan(pred)
        {
            for (var i = 0; i < timeline.length && !pick; i++)
            {
                var s = timeline[i];
                if (!s.claimed && pred(s.e)) pick = s;
            }
        }
        if (dir === "out")
        {
            if (pos)
                scan(function (e) {
                    return e.af === "p" && e.dx === pos.x && e.dy === pos.y; });
            if (name)
                scan(function (e) {
                    return e.af === "p" && norm(e.dn).indexOf(name) >= 0; });
            scan(function (e) { return e.af === "p"; });
        }
        else
        {
            if (name)
                scan(function (e) {
                    return e.df === "p" && norm(e.an).indexOf(name) >= 0; });
            scan(function (e) { return e.df === "p"; });
        }
        if (!pick) return null;
        pick.claimed = true;
        return Math.max(0, pick.t - t) / slowk();
    }

    // Skip: a key during a replay jumps to its end
    function skip()
    {
        if (now() > replay_until) return;
        timers.forEach(function (id) { window.clearTimeout(id); });
        timers = [];
        replay_until = 0;
        timeline = [];
        var layer = document.getElementById("sdc_combat");
        if (layer && layer.getAnimations)
            layer.getAnimations({ subtree: true }).forEach(function (a) {
                try
                {
                    var d = a.effect && a.effect.getTiming
                            ? a.effect.getTiming().delay || 0 : 0;
                    if (a.currentTime !== null && a.currentTime < d)
                        a.currentTime = d;
                }
                catch (err) { /* finished meanwhile */ }
            });
        api.emit("replay", { until: 0, n: 0 });
    }
    document.addEventListener("keydown", skip, true);

    // Drawing -----------------------------------------------------------------

    function layer() { return kit.layer("turnplay"); }

    // animate, then remove the element
    function run(el, frames, opts)
    {
        var a = kit.anim(el, frames, opts);
        a.onfinish = function () { if (el.parentNode) el.parentNode.removeChild(el); };
        return a;
    }

    function lines_mode()
    {
        var v = api.get("attack_lines");
        return v === true ? "replay" : v === false ? "off" : v || "replay";
    }

    function play(e, in_replay)
    {
        var a = kit.anchor_of({ x: e.ax, y: e.ay });
        var d = kit.anchor_of({ x: e.dx, y: e.dy });
        var lm = lines_mode();
        if ((lm === "always" || (lm === "replay" && in_replay)) && a && d)
            line(a, d, e);
        if (on("fight_numbers") && d && e.af !== "p" && e.df !== "p")
            number(d, e);
    }

    // how long a line stays: longer at slower replay speeds
    function line_ms() { return Math.max(760, gap_ms() * 2.4); }

    function line(a, d, e)
    {
        var st = api.get("attack_line_style") || "thin";
        if (st !== "bold") return line_light(a, d, e, st);
        var col = COL[e.af] || COL.n;
        var dx = d.x - a.x, dy = d.y - a.y;
        var len = Math.sqrt(dx * dx + dy * dy);
        if (len < 2) return;
        var trim = Math.min(a.cw, a.ch) * 0.16;
        var ux = dx / len, uy = dy / len;
        var x0 = a.x + ux * trim, y0 = a.y + uy * trim;
        var l = Math.max(4, len - 2 * trim);
        var ang = Math.atan2(dy, dx) * 180 / Math.PI;
        var miss = e.r === "miss", block = e.r === "block";
        var thick = Math.max(3, Math.round(a.cw / 9));
        var wrap = kit.mk(layer(),
            "position:absolute;left:" + x0.toFixed(1) + "px;top:"
            + (y0 - thick / 2).toFixed(1) + "px;width:" + l.toFixed(1)
            + "px;height:" + thick + "px;transform-origin:0 50%;transform:rotate("
            + ang.toFixed(1) + "deg);");
        var bar = kit.mk(wrap,
            "position:absolute;left:0;top:0;bottom:0;right:" + (thick * 2) + "px;"
            + (miss ? "background:repeating-linear-gradient(90deg,"
                      + kit.rgba(col, 0.9) + " 0 " + thick * 2 + "px,transparent "
                      + thick * 2 + "px " + thick * 3.5 + "px);"
                    : "background:" + kit.rgba(col, 0.95) + ";")
            + "border-radius:" + thick + "px;box-shadow:0 0 " + thick * 2
            + "px " + kit.rgba(col, miss ? 0.2 : 0.55) + ";");
        if (block)
            kit.mk(wrap, "position:absolute;left:auto;right:0;top:-" + thick * 2 + "px;"
                   + "width:" + thick + "px;height:" + thick * 5 + "px;"
                   + "background:#d8dde6;border-radius:1px;");
        else
            kit.mk(wrap, "position:absolute;left:auto;right:0;top:50%;width:0;height:0;"
                   + "margin-top:-" + thick * 2 + "px;border-top:" + thick * 2
                   + "px solid transparent;border-bottom:" + thick * 2
                   + "px solid transparent;border-left:" + thick * 3
                   + "px solid " + kit.rgba(col, miss ? 0.6 : 1) + ";");
        bar.style.opacity = miss ? "0.75" : "1";
        var ring = kit.mk(layer(),
            "position:absolute;left:" + (a.x - a.cw * 0.45).toFixed(1) + "px;top:"
            + (a.y - a.ch * 0.45).toFixed(1) + "px;width:" + (a.cw * 0.9).toFixed(1)
            + "px;height:" + (a.ch * 0.9).toFixed(1) + "px;border-radius:50%;"
            + "border:" + thick + "px solid " + kit.rgba(col, 0.9) + ";"
            + "box-sizing:border-box;");
        run(ring, [{ opacity: 0.95, transform: "scale(0.7)" },
                        { opacity: 0, transform: "scale(1.15)" }],
                 { duration: 520, easing: "ease-out" });
        run(wrap, [{ transform: "rotate(" + ang + "deg) scaleX(0.15)",
                          opacity: 1 },
                        { transform: "rotate(" + ang + "deg) scaleX(1)",
                          opacity: 1, offset: 0.2 },
                        { transform: "rotate(" + ang + "deg) scaleX(1)",
                          opacity: 1, offset: 0.6 },
                        { transform: "rotate(" + ang + "deg) scaleX(1)",
                          opacity: 0 }],
                 { duration: line_ms(), easing: "ease-out" });
    }

    // the quieter looks (session 07): no glow, no ring on the attacker.
    //   thin     a 2 px line with a small arrowhead
    //   dots     a row of small dots ending in the arrowhead
    //   chevron  only a small arrowhead at the target's edge, pointing away
    //            from the attacker
    // a miss is drawn at half strength; a block ends in a short bar.
    function line_light(a, d, e, st)
    {
        var col = COL[e.af] || COL.n;
        var dx = d.x - a.x, dy = d.y - a.y;
        var len = Math.sqrt(dx * dx + dy * dy);
        if (len < 2) return;
        var ux = dx / len, uy = dy / len;
        var ang = Math.atan2(dy, dx) * 180 / Math.PI;
        var miss = e.r === "miss", block = e.r === "block";
        var al = miss ? 0.45 : 0.85;
        var t = 2, head = Math.max(4, Math.round(a.cw / 7));
        var trim0 = Math.min(a.cw, a.ch) * (st === "chevron" ? 0.62 : 0.18);
        var trim1 = Math.min(a.cw, a.ch) * 0.3;
        var x0 = a.x + ux * trim0, y0 = a.y + uy * trim0;
        var l = st === "chevron" ? head * 1.6
                                 : Math.max(head + 2, len - trim0 - trim1);
        if (st === "chevron")
        {
            // just outside the target, on the attacker's side
            x0 = d.x - ux * (trim1 + l);
            y0 = d.y - uy * (trim1 + l);
        }
        var wrap = kit.mk(layer(),
            "position:absolute;left:" + x0.toFixed(1) + "px;top:"
            + (y0 - head).toFixed(1) + "px;width:" + l.toFixed(1)
            + "px;height:" + head * 2 + "px;transform-origin:0 50%;"
            + "transform:rotate(" + ang.toFixed(1) + "deg);");
        var body = l - head;
        if (st === "thin")
            kit.mk(wrap, "position:absolute;left:0;top:" + (head - t / 2)
                   + "px;height:" + t + "px;width:" + body + "px;background:"
                   + (miss ? "repeating-linear-gradient(90deg," + kit.rgba(col, al)
                      + " 0 5px,transparent 5px 9px)" : kit.rgba(col, al))
                   + ";border-radius:1px;");
        else if (st === "dots")
            kit.mk(wrap, "position:absolute;left:0;top:" + (head - 1.5)
                   + "px;height:3px;width:" + body + "px;background:"
                   + "radial-gradient(circle," + kit.rgba(col, al) + " 1.4px,"
                   + "transparent 1.8px) 0 0/" + (miss ? 11 : 7) + "px 3px repeat-x;");
        if (block)
            kit.mk(wrap, "position:absolute;right:0;top:" + (head * 0.4)
                   + "px;width:2px;height:" + head * 1.2 + "px;background:"
                   + "rgba(216,221,230," + al + ");");
        else
            kit.mk(wrap, "position:absolute;right:0;top:0;width:0;height:0;"
                   + "border-top:" + head + "px solid transparent;"
                   + "border-bottom:" + head + "px solid transparent;"
                   + "border-left:" + Math.round(head * 1.3) + "px solid "
                   + kit.rgba(col, al) + ";"
                   + (st === "chevron" ? "filter:drop-shadow(0 0 1px #000);" : ""));
        run(wrap, [{ opacity: 0 }, { opacity: 1, offset: 0.12 },
                   { opacity: 1, offset: 0.65 }, { opacity: 0 }],
            { duration: line_ms(), easing: "ease-out" });
    }

    function number(d, e)
    {
        var txt = e.r === "miss" ? "miss" : e.r === "block" ? "blocked"
                  : e.n > 0 ? "-" + e.n : "0";
        var col = e.r !== "hit" ? "#b9c2cc"
                  : e.df === "a" ? "#ff8a5c" : "#fff2c0";
        var fs = Math.max(11, Math.round(d.ch * (e.r === "hit" ? 0.42 : 0.32)));
        var el = kit.mk(layer(),
            "position:absolute;left:" + d.x.toFixed(1) + "px;top:"
            + (d.y - d.ch * 0.55).toFixed(1) + "px;transform:translate(-50%,-50%);"
            + "font:bold " + fs + "px 'DejaVu Sans Mono',Menlo,monospace;"
            + "color:" + col + ";white-space:nowrap;"
            + "text-shadow:0 0 2px #000,0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,"
            + "0 -1px 0 #000;" + (e.r !== "hit" ? "font-style:italic;" : ""));
        el.textContent = txt + (e.k ? " †" : "");
        run(el, [{ opacity: 0, transform: "translate(-50%,-30%)" },
                      { opacity: 1, transform: "translate(-50%,-60%)", offset: 0.15 },
                      { opacity: 1, transform: "translate(-50%,-90%)", offset: 0.7 },
                      { opacity: 0, transform: "translate(-50%,-120%)" }],
                 { duration: 1100, easing: "ease-out" });
    }

    try { comm.register_handlers({ sdc_atk: on_atk }); }
    catch (err) { api.warn("sdc_atk handler", err); }

    // Log hover ---------------------------------------------------------------

    var line_time = window.WeakMap ? new WeakMap() : null;
    var marks = [];

    function visible()
    {
        var out = [], dr = dungeon_renderer;
        if (!dr || !dr.view || !dr.cols) return out;
        for (var y = dr.view.y; y < dr.view.y + dr.rows; y++)
            for (var x = dr.view.x; x < dr.view.x + dr.cols; x++)
            {
                var mc = map_knowledge.get(x, y);
                if (mc && mc.mon && mc.mon.name)
                    out.push({ id: mc.mon.id || 0, name: norm(mc.mon.name),
                               x: x, y: y });
            }
        return out;
    }

    function names_in(text, name)
    {
        if (!name || name === "you" || name === "it" || name === "something")
            return false;
        var re = new RegExp("(^|[^a-z])" + name.replace(/[.*+?^${}()|[\]\\]/g,
                                                        "\\$&") + "([^a-z]|$)");
        return re.test(text);
    }

    function targets(el)
    {
        var text = (el.textContent || "").toLowerCase();
        var t = line_time && line_time.get(el);
        var mons = visible();
        var out = [], have = {};
        function add(o) { var k = o.x + "," + o.y; if (!have[k]) { have[k] = 1; out.push(o); } }
        // a row of the grouped log knows its monsters (combatlog.js)
        if (el.sdcMons)
        {
            el.sdcMons.forEach(function (w) {
                var m = w.id && mons.filter(function (q) { return q.id === w.id; })[0];
                if (m) add({ x: m.x, y: m.y, seen: true });
                else if (w.x !== undefined) add({ x: w.x, y: w.y, seen: false });
            });
            return out.slice(0, 8);
        }
        if (t)
            recent.forEach(function (e) {
                if (Math.abs(e.t_arr - t) > 2500) return;
                [["a", e.ai, e.an, e.ax, e.ay], ["d", e.di, e.dn, e.dx, e.dy]]
                .forEach(function (s) {
                    if (!s[1] || !names_in(text, norm(s[2]))) return;
                    var m = mons.filter(function (q) { return q.id === s[1]; })[0];
                    if (m) add({ x: m.x, y: m.y, seen: true });
                    else add({ x: s[3], y: s[4], seen: false });
                });
            });
        if (!out.length)
            mons.forEach(function (m) {
                if (names_in(text, m.name)) add({ x: m.x, y: m.y, seen: true });
            });
        return out.slice(0, 8);
    }

    function clear_marks()
    {
        marks.forEach(function (m) { if (m.parentNode) m.parentNode.removeChild(m); });
        marks = [];
    }

    function mark(o)
    {
        var a = kit.anchor_of(o);
        if (!a) return;
        var host = kit.mk(layer(), "position:absolute;left:0;top:0;width:0;height:0;");
        var w = a.cw * 1.04, h = a.ch * 1.04, b = Math.max(3, Math.round(a.cw / 11));
        var col = o.seen ? "#ffe066" : "rgba(255,224,102,0.7)";
        // laid out around 0,0: pin() moves the host onto the tile
        var box = kit.mk(host, "position:absolute;left:" + (-w / 2).toFixed(1)
            + "px;top:" + (-h / 2).toFixed(1) + "px;width:" + w.toFixed(1)
            + "px;height:" + h.toFixed(1) + "px;box-sizing:border-box;border:"
            + b + "px " + (o.seen ? "solid" : "dashed") + " " + col + ";"
            + "border-radius:" + b * 2 + "px;box-shadow:0 0 " + b * 3
            + "px rgba(255,224,102,0.6),inset 0 0 " + b * 3
            + "px rgba(255,224,102,0.35);");
        box.className = "sdc-tp-mark";
        kit.pin(host, o, { x: 0, y: 0, cw: a.cw, ch: a.ch }, 60000);
        host.style.transform = "translate(" + a.x + "px," + a.y + "px)";
        marks.push(host);
    }

    api.on("message_el", hoverable);
    api.on("log_row", hoverable);           // combatlog.js
    api.on("log_clear", clear_marks);
    function hoverable(el)
    {
        if (!el || el._sdc_tp) return;
        el._sdc_tp = true;
        if (line_time) line_time.set(el, now());
        el.addEventListener("mouseenter", function () {
            if (!on("log_hover")) return;
            clear_marks();
            var ts = targets(el);
            if (ts.length) el.classList.add("sdc-tp-hov");
            ts.forEach(mark);
        });
        el.addEventListener("mouseleave", function () {
            el.classList.remove("sdc-tp-hov");
            clear_marks();
        });
    }

    // Lifecycle ---------------------------------------------------------------

    api.on("game_init", function () {
        init_time = now();
        burst = null; timeline = []; recent = []; replay_until = 0;
        timers.forEach(function (id) { window.clearTimeout(id); });
        timers = [];
        clear_marks();
    });
    api.on("game_cleanup", function () { clear_marks(); });

    // Debug: a fake busy turn around you (works in any game)
    window.sdc_turnplay_test = function (n)
    {
        var p = player.pos;
        if (!p) return;
        init_time = -1e9;
        var x = p.x, y = p.y;
        var evs = [
            { ax: x, ay: y, dx: x + 1, dy: y, af: "p", df: "e", r: "hit", n: 7,
              an: "you", dn: "the orc", ai: 0, di: 0 },
            { ax: x + 1, ay: y - 1, dx: x, dy: y, af: "e", df: "p", r: "hit", n: 4,
              an: "the goblin", dn: "you", ai: 0, di: 0 },
            { ax: x - 1, ay: y - 1, dx: x + 1, dy: y - 1, af: "a", df: "e",
              r: "hit", n: 6, k: true, an: "the clown", dn: "the goblin",
              ai: 0, di: 0 },
            { ax: x + 1, ay: y, dx: x, dy: y, af: "e", df: "p", r: "block",
              n: 0, an: "the orc", dn: "you", ai: 0, di: 0 },
            { ax: x - 2, ay: y - 1, dx: x - 1, dy: y - 1, af: "e", df: "a",
              r: "miss", n: 0, an: "the jackal", dn: "the clown", ai: 0, di: 0 }
        ].slice(0, n || 5);
        evs.forEach(on_atk);
    };

    window.sdc_turnplay_recent = function () { return recent.slice(); };

    return { slot: slot, skip: skip };
});
