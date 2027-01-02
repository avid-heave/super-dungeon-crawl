// Attack records, numbers on fights between monsters and log-line hover
// (session 06; the turn replay and attack lines that were here too gave way
// to steps.js in 1.10.0; r/roguelikedev "hover a message to find its monster" thread).
//
// The patched crawl sends one "sdc_atk" message per melee or ranged attack
// you can see (attack.cc sdc_report): attacker and defender positions at the
// time of the attack, client ids, names, factions (p you, a ally, e enemy,
// n neutral), result (hit / miss / block), damage and whether it killed.
//
//   Fight numbers (fight_numbers): "-N" / "miss" / "blocked" on fights
//     between two monsters (your own fights already have numbers).
//   Log hover (log_hover): hovering a log line outlines the monsters it
//     names: those of the attacks that came with the line (by client id,
//     where they are now, or dashed where last seen), else every monster in
//     view with a matching name.
// Debug: window.sdc_turnplay_test() plays a fake five-attack turn around you.
define(["jquery", "./sdc_api", "./player", "./dungeon_renderer",
        "./map_knowledge", "./fxkit", "comm"],
function ($, api, player, dungeon_renderer, map_knowledge, kit, comm) {
    "use strict";

    api.register_option({ key: "fight_numbers",
                          label: "Numbers on fights between monsters",
                          default: true });
    api.register_option({ key: "log_hover",
                          label: "Hover a log line to find its monster",
                          default: true });

    var recent = [];          // last attacks (for log hover)
    var init_time = 0;

    function now() { return kit.now(); }
    function on(k) { return !!api.get(k); }

    function norm(n)
    {
        return String(n || "").toLowerCase()
            .replace(/^(the|an?|your)\s+/, "").replace(/\s+\(.*\)$/, "").trim();
    }

    function on_atk(e)
    {
        if (!e || now() - init_time < 1500) return;
        e.t_arr = now();
        api.emit("atk", e);     // combat.js: numbers for your own fights
        recent.push(e);
        if (recent.length > 80) recent.shift();
        if (!on("fight_numbers") || e.af === "p" || e.df === "p") return;
        var d = kit.anchor_of({ x: e.dx, y: e.dy });
        if (d) number(d, e);
    }

    // Drawing -----------------------------------------------------------------

    function layer() { return kit.layer("turnplay"); }

    // animate, then remove the element
    function run(el, frames, opts)
    {
        var a = kit.anim(el, frames, opts);
        a.onfinish = function () { if (el.parentNode) el.parentNode.removeChild(el); };
        return a;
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
        recent = [];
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

    return {};
});
