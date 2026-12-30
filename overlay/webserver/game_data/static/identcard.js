// "Identified" card and pulsing new status badges (session 06).
//
//   Card (option ident_card): the patched crawl sends "sdc_ident"
//     ({from, to, cls, desc}) when an item type becomes known
//     (item-name.cc identify_item_type): "bubbling potion" -> "potion of
//     haste", plus the first sentence of its description. The card waits
//     GATHER ms, then shows a banner near the top of the map (layout C, the
//     owner's choice of three): "POTION OF" small, "HASTE" large in gold,
//     then the effect line that came with it ("You feel yourself speed
//     up.", or "Now: Haste" when only a status switched on). The old look
//     ("was: bubbling potion"), further lines and the description show on
//     hover. Layouts A (centred card) and B (icon + name) stay in reserve,
//     picked with the unlisted setting ident_layout. Types worked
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
                          default: true,
                          choices: [[true, "On"], [false, "Off"]] });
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
        // "(a - 2 potions...", and "p -> a - 2 potions..." when the item
        // moves to another inventory letter (session 07: it showed up as
        // the banner's effect line)
        if (/^\(?[a-zA-Z] (-|->) /.test(s)) return true;
        // the surroundings, not the item (session 08: "There is an open door
        // here." under a staff picked up)
        if (/^(there (is|are) .* here|you see here|things that are here|items here|there are \d+ items here|you now have \d+ gold|you have \d+ gold)/i.test(s)
            || /\b(comes?|come) into view\b/i.test(s)) return true;
        // names in either number: "potions of curing" for "potion of curing"
        function sing(x) {
            return String(x || "").toLowerCase()
                .replace(/\b(potion|scroll|wand|ring|amulet)s\b/g, "$1");
        }
        var l = sing(s);
        return ids.some(function (d) {
            return l.indexOf(sing(d.to)) >= 0
                   || (d.from && l.indexOf(sing(d.from)) >= 0);
        });
    }

    function show_pending()
    {
        var p = pending;
        pending = null;
        if (!p || !api.get("ident_card")) return;
        var t0 = p.t - 700, t1 = now();
        // the game says whether the item was used (drunk, read, put on):
        // only then are the lines around it its effect. Picked up, seen or
        // worked out by elimination: no effect line (games without the
        // "use" field: as before)
        var told = p.ids.some(function (d) { return d.use !== undefined; });
        var used = p.ids.some(function (d) { return d.use === true; });
        var fx = told && !used ? [] : lines.filter(function (l) {
            return l.t >= t0 && l.t <= t1 && !noise(l.s, p.ids);
        }).map(function (l) { return l.s; });
        // the same sentence twice (stock repeats) once
        fx = fx.filter(function (s, i) { return fx.indexOf(s) === i; }).slice(0, 3);
        var st = told && !used ? [] : lights.filter(function (l) {
            return l.t >= t0 && l.t <= t1; }).map(function (l) { return l.light; });
        render(p.ids, fx, st, told && !used);
    }

    function view_box()
    {
        var r = kit.view_rect && kit.view_rect();
        if (r && r.width > 0) return r;
        return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    }

    // "potion of brilliance" -> {kind: "Potion of", key: "Brilliance"}: the
    // word that tells this item apart is what the eye should land on
    function split_name(name)
    {
        // a ring's plus stays with the small line: "+6 Ring of" / "Intelligence"
        var m = /^([+-]\d+ )?(potions?|scrolls?|wands?|rings?|amulets?|staff|staves) of (.+)$/i
                .exec(String(name || ""));
        if (!m) return { kind: "", key: cap(name) };
        return { kind: (m[1] || "") + cap(m[2].replace(/s$/i, "")) + " of",
                 key: cap(m[3]) };
    }

    // the description's first sentence without "A staff that" / "A magical
    // device which": the banner's headline already names the item
    // ("STAFF OF COLD" over "Increases the power of ice spells...")
    function tidy_desc(t)
    {
        var o = String(t || "").trim(), r = o;
        if (/^an? \w+ with no special properties/i.test(r))
            return "No special properties.";
        r = r.replace(/^an? \w+ containing\s+/i, "Contains ")
             .replace(/^an? [^,]{1,40}, which\s+/i, "")
             .replace(/^(?:an?|the)\s+(?:[\w'-]+\s+){0,2}[\w'-]+,?\s+(?:that|which)\s+/i, "");
        return r === o ? o : r.charAt(0).toUpperCase() + r.slice(1);
    }

    function render(ids, fx, st, not_used)
    {
        close_card();
        var d = ids[0];
        var r = view_box();
        var nm = split_name(d.to);
        var lay = api.get("ident_layout") || "C";
        var glyph = '<span class="sdc-ic-glyph sdc-ic-' + esc(d.cls) + '">'
            + esc(GLYPH[d.cls] || "*") + '</span>';
        var chips = st.map(function (s) {
            return '<span class="sdc-ic-chip">' + esc(kit.strip(s)) + '</span>';
        }).join("");
        var effect = fx.length || st.length
            ? '<div class="sdc-ic-fx">' + esc(fx[0] || "") + chips + '</div>' : "";
        // details: shown while hovered or kept
        var more = '<div class="sdc-ic-more">'
            + (fx.length > 1 ? '<div class="sdc-ic-fx2">' + fx.slice(1).map(esc)
                                   .join("<br>") + '</div>' : "")
            + (d.desc ? '<div class="sdc-ic-desc">' + esc(d.desc) + '</div>' : "")
            + '<div class="sdc-ic-foot">Click to keep</div></div>';
        var also = ids.length > 1
            ? '<div class="sdc-ic-also">Also worked out: ' + ids.slice(1)
                .map(function (o) { return esc(o.to); }).join(", ") + '</div>' : "";
        var was = '<div class="sdc-ic-was">was: ' + esc(d.from) + '</div>';
        var html;
        if (lay === "B")
            html = '<div class="sdc-ic-row">' + glyph
                + '<div><div class="sdc-ic-kind">' + esc(nm.kind) + '</div>'
                + '<div class="sdc-ic-key">' + esc(nm.key) + '</div></div></div>'
                + effect + was + also + more;
        else if (lay === "C")
        {
            // no status chip: the badge itself pulses in the status bar
            // (owner's call); a status only shows here when no line came
            var line = fx[0] || (st.length ? "Now: " + st.map(function (x) {
                return kit.strip(x); }).join(", ") : "");
            // not used: what the item is, dimmed, instead of an effect
            var what = !line && not_used && d.desc ? tidy_desc(d.desc) : "";
            html = '<div class="sdc-ic-kind">' + esc(nm.kind || "Identified")
                + '</div><div class="sdc-ic-key">' + esc(nm.key) + '</div>'
                + (line ? '<div class="sdc-ic-fx">' + esc(line) + '</div>' : "")
                + (what ? '<div class="sdc-ic-fx" style="opacity:0.6;font-style:italic">'
                          + esc(what) + '</div>' : "")
                + also + more.replace('<div class="sdc-ic-foot">',
                                               was + '<div class="sdc-ic-foot">');
        }
        else
            html = '<div class="sdc-ic-kind">' + glyph + esc(nm.kind) + '</div>'
                + '<div class="sdc-ic-key">' + esc(nm.key) + '</div>'
                + effect + was + also + more;
        card = document.createElement("div");
        card.className = "sdc-ic sdc-ic-lay" + lay;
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
                  desc: "A potion which temporarily increases the speed at which the drinker moves and acts." }],
               ["You feel yourself speed up."], ["Haste"]);
    };

    return {};
});
