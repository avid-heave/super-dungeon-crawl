// "Identified" card and pulsing new status badges (session 06).
//
//   Card (option ident_card): the patched crawl sends "sdc_ident"
//     ({from, to, cls, desc}) when an item type becomes known
//     (item-name.cc identify_item_type): "bubbling potion" -> "potion of
//     haste", plus the first sentence of its description. The card waits
//     GATHER ms, then shows near the top of the map: the item, the log lines
//     that came with it (the effect: "You feel yourself speed up."), any
//     status that switched on (Haste), the description line. Types worked
//     out by elimination in the same moment are listed under "Also worked
//     out". It fades after SHOW_MS; hovering holds it, a click keeps it
//     until the next click.
//   Pulse (status_pulse): a status badge that just switched on pulses for
//     PULSE_MS. crt.js rebuilds the badges when the set changes, so the
//     pulse is re-applied after each HUD update.
// Debug: window.sdc_ident_test() shows a sample card.
define(["jquery", "./sdc_api", "./fxkit", "comm"],
function ($, api, kit, comm) {
    "use strict";

    api.register_option({ key: "ident_card",
                          label: "Card when an item is identified",
                          default: true });
    api.register_option({ key: "status_pulse",
                          label: "Pulse new status badges",
                          default: true });

    var GATHER = 350, SHOW_MS = 5000, PULSE_MS = 2600;
    var GLYPH = { potion: "!", scroll: "?", wand: "/", jewellery: "=",
                  item: "*" };
    var pending = null;           // {ids: [], t, timer}
    var lines = [];               // [{t, s}] recent log text
    var lights = [];              // [{t, name, light}] recent status_on
    var card = null, hide_timer = 0, pinned = false;
    var init_time = 0;

    function now() { return kit.now(); }
    function esc(s)
    {
        return String(s || "").replace(/[&<>"]/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
        });
    }
    function cap(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }

    kit.on_message(function (text) {
        var t = now();
        String(text || "").split(/(?<=[.!?])\s+/).forEach(function (p) {
            p = p.trim();
            if (p) lines.push({ t: t, s: p });
        });
        while (lines.length > 30) lines.shift();
    });

    // Card --------------------------------------------------------------------

    function on_ident(d)
    {
        if (!d || !d.to || now() - init_time < 2500) return;
        if (!pending)
        {
            pending = { ids: [], t: now() };
            pending.timer = window.setTimeout(show_pending, GATHER);
        }
        pending.ids.push(d);
    }

    // log lines about the item itself, not its effect
    function noise(s, ids)
    {
        if (/^(you (drink|read|quaff|zap|evoke|put on)|as you read|it was an?\b)/i
            .test(s)) return true;
        if (/^\(?[a-zA-Z] - /.test(s)) return true;           // "(a - 2 potions..."
        return ids.some(function (d) {
            var l = s.toLowerCase();
            return l.indexOf(d.to.toLowerCase()) >= 0
                   || (d.from && l.indexOf(d.from.toLowerCase()) >= 0);
        });
    }

    function show_pending()
    {
        var p = pending;
        pending = null;
        if (!p || !api.get("ident_card")) return;
        var t0 = p.t - 700, t1 = now();
        var fx = lines.filter(function (l) {
            return l.t >= t0 && l.t <= t1 && !noise(l.s, p.ids);
        }).map(function (l) { return l.s; });
        // the same sentence twice (stock repeats) once
        fx = fx.filter(function (s, i) { return fx.indexOf(s) === i; }).slice(0, 3);
        var st = lights.filter(function (l) { return l.t >= t0 && l.t <= t1; })
                       .map(function (l) { return l.light; });
        render(p.ids, fx, st);
    }

    function view_box()
    {
        var r = kit.view_rect && kit.view_rect();
        if (r && r.width > 0) return r;
        return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    }

    function render(ids, fx, st)
    {
        close_card();
        var d = ids[0];
        var r = view_box();
        var html = '<div class="sdc-ic-head"><span class="sdc-ic-glyph sdc-ic-'
            + esc(d.cls) + '">' + esc(GLYPH[d.cls] || "*") + '</span>'
            + '<span class="sdc-ic-kicker">Identified</span></div>'
            + '<div class="sdc-ic-name"><span class="sdc-ic-from">'
            + esc(cap(d.from)) + '</span> <span class="sdc-ic-arrow">→</span> '
            + '<b>' + esc(cap(d.to)) + '</b></div>';
        if (fx.length)
            html += '<div class="sdc-ic-fx">' + fx.map(function (s) {
                return '<div>' + esc(s) + '</div>'; }).join("") + '</div>';
        if (st.length)
            html += '<div class="sdc-ic-st">' + st.map(function (s) {
                return '<span>' + esc(kit.strip(s)) + '</span>'; }).join("")
                + '</div>';
        if (d.desc)
            html += '<div class="sdc-ic-desc">' + esc(d.desc) + '</div>';
        if (ids.length > 1)
            html += '<div class="sdc-ic-also">Also worked out: '
                + ids.slice(1).map(function (o) { return esc(o.to); }).join(", ")
                + '</div>';
        html += '<div class="sdc-ic-foot">Click to keep</div>';
        card = document.createElement("div");
        card.className = "sdc-ic";
        card.innerHTML = html;
        card.style.left = (r.left + r.width / 2) + "px";
        card.style.top = (r.top + Math.max(12, r.height * 0.06)) + "px";
        kit.layer("identcard").appendChild(card);
        pinned = false;
        card.addEventListener("mouseenter", function () { clearTimeout(hide_timer); });
        card.addEventListener("mouseleave", function () { if (!pinned) arm(1500); });
        card.addEventListener("click", function () {
            if (pinned) { close_card(); return; }
            pinned = true;
            clearTimeout(hide_timer);
            var f = card.querySelector(".sdc-ic-foot");
            if (f) f.textContent = "Kept · click to close";
            card.classList.add("sdc-ic-pinned");
        });
        arm(SHOW_MS);
    }

    function arm(ms)
    {
        clearTimeout(hide_timer);
        hide_timer = window.setTimeout(function () {
            if (!card || pinned) return;
            var c = card;
            c.classList.add("sdc-ic-out");
            window.setTimeout(function () {
                if (c.parentNode) c.parentNode.removeChild(c);
                if (card === c) card = null;
            }, 450);
        }, ms);
    }

    function close_card()
    {
        clearTimeout(hide_timer);
        if (card && card.parentNode) card.parentNode.removeChild(card);
        card = null;
        pinned = false;
    }

    try { comm.register_handlers({ sdc_ident: on_ident }); }
    catch (e) { api.warn("sdc_ident handler", e); }

    // Status pulse ------------------------------------------------------------

    var pulse = {};               // base name -> until

    api.on("status_on", function (name, light) {
        var t = now();
        lights.push({ t: t, name: name, light: light });
        while (lights.length > 12) lights.shift();
        if (t - init_time < 2500 || !api.get("status_pulse")) return;
        pulse[name] = t + PULSE_MS;
        window.requestAnimationFrame(apply_pulse);
        window.setTimeout(apply_pulse, PULSE_MS + 50);
    });

    function apply_pulse()
    {
        var t = now();
        $("#sdc_statuses .sdc-status").each(function () {
            var n = kit.base_light(this.getAttribute("data-light") || "")
                       .toLowerCase();
            var on = pulse[n] && pulse[n] > t;
            if (on && !this.classList.contains("sdc-status-pulse"))
                this.classList.add("sdc-status-pulse");
            else if (!on && this.classList.contains("sdc-status-pulse"))
                this.classList.remove("sdc-status-pulse");
        });
    }
    api.on("hud_update", function () { window.requestAnimationFrame(apply_pulse); });

    // Lifecycle ---------------------------------------------------------------

    api.on("game_init", function () {
        init_time = now();
        pending = null; lines = []; lights = []; pulse = {};
        close_card();
    });
    api.on("game_cleanup", close_card);

    window.sdc_ident_test = function ()
    {
        render([{ from: "bubbling potion", to: "potion of haste", cls: "potion",
                  desc: "A potion which temporarily increases the speed at which the drinker moves and acts." },
                { to: "potion of might", cls: "potion" }],
               ["You feel yourself speed up."], ["Haste"]);
    };

    return {};
});
