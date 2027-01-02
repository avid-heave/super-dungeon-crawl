// HP/MP vitals: text-cell bars in the #sdc_vitals panel (drawn like the
// Afterglow HUD: CELLS glyphs, a full block per lit cell and a shaded block
// per empty one, glowing in the bar colour), and where that panel sits.
// Styles live in bars.css.
//
// Contract with crt.js:
//   build()        -> HTML string inserted into #sdc_vitals under the name
//   update(player) -> called on every HUD update; returns hp/hp_max (0..1)
//
// Each cell of .sdc-track is one span; its class says what it shows:
//   sdc-on      current safe value
//   sdc-poison  HP that the current poison will still eat (HP only)
//   sdc-ghost   just lost; drains back to off after a beat
//   sdc-off     empty
//   sdc-cap     max reduced below its real value (drain etc.)
//
// The status badges, the HP/MP panel and the stats card are always one
// merged unit (#sdc_corner); HP/MP sit at the top of the card.
//
// Position: a top corner, chosen by the "hud_side" option: "right" puts the
// unit top-right and the minimap column (#right_column: action bar, minimap,
// monster list) top-left; "left" is the other way round. The mobile UI is
// always top-left. It is put on <body data-sdc-hud-pos>; bars.css anchors
// #sdc_corner and #right_column from it (HP bars, card, then badges). The
// unit's height is published as --sdc-corner-h on <body>, the minimap
// column's as --sdc-rcol-h.
define(["jquery", "./sdc_api"], function ($, api) {
    "use strict";

    api.register_option({ key: "hud_side", label: "Stats panel",
                          default: "right",
                          choices: [["right", "Top right"],
                                    ["left", "Top left"]] });
    function position()
    {
        var mobile = document.body
            && document.body.classList.contains("sdc-mobile");
        return (mobile || api.settings.hud_side === "left")
            ? "top-left" : "top-right";
    }
    function apply_position()
    {
        if (document.body
            && document.body.getAttribute("data-sdc-hud-pos") !== position())
            document.body.setAttribute("data-sdc-hud-pos", position());
    }
    // a stale stored choice from the old option
    if ("hud_pos" in api.settings)
    {
        delete api.settings.hud_pos;
        api.save();
    }

    // Placement ----------------------------------------------------------------

    var resize_observer = null;

    // As wide as the stats card (skins differ in width).
    function sync_width()
    {
        var vitals = document.getElementById("sdc_vitals");
        if (!vitals) return;
        var stats = document.getElementById("sdc_stats");
        var w = stats ? stats.offsetWidth : 0;
        if (w > 0)
        {
            var px = Math.max(w, 200) + "px";
            if (vitals.style.width !== px)
                vitals.style.width = px;
            vitals.classList.add("sdc-merged");
        }
        else
        {
            vitals.style.width = "";
            vitals.classList.remove("sdc-merged");
        }
    }

    function sync_height()
    {
        var corner = document.getElementById("sdc_corner");
        var h = corner ? corner.offsetHeight : 0;
        var rcol = document.getElementById("right_column");
        var rh = rcol ? rcol.offsetHeight : 0;
        if (document.body)
        {
            document.body.style.setProperty("--sdc-corner-h", h + "px");
            document.body.style.setProperty("--sdc-rcol-h", rh + "px");
        }
    }

    function sync()
    {
        apply_position();   // the mobile UI can switch on or off at any time
        sync_width();
        sync_height();
    }

    // The observer's own resizes (vitals width, --sdc-corner-h) would re-trigger
    // it in the same frame, which browsers report as "ResizeObserver loop
    // completed with undelivered notifications" (a toast in the Android app).
    // Syncing on the next frame breaks that loop.
    var sync_pending = false;
    function sync_later()
    {
        if (sync_pending) return;
        sync_pending = true;
        window.requestAnimationFrame(function () {
            sync_pending = false;
            sync();
        });
    }

    function place()
    {
        apply_position();

        var vitals = document.getElementById("sdc_vitals");
        var corner = document.getElementById("sdc_corner");
        var stats = document.getElementById("sdc_stats");
        if (vitals && corner && stats && stats.parentNode === corner
            && vitals.nextSibling !== stats)
            corner.insertBefore(vitals, stats);

        if (window.ResizeObserver)
        {
            if (!resize_observer)
                resize_observer = new window.ResizeObserver(sync_later);
            resize_observer.disconnect();
            [stats, corner,
             document.getElementById("right_column")].forEach(function (n) {
                if (n) resize_observer.observe(n);
            });
        }
        sync();
    }

    api.on("game_init", place);
    api.on("game_cleanup", function () {
        if (resize_observer)
            resize_observer.disconnect();
    });
    api.on("hud_update", sync);
    api.on("setting", function (key) {
        if (key === "stats_skin" || key === "hud_side" || key === "mobile")
            window.requestAnimationFrame(sync);
    });
    apply_position();

    // Markup -------------------------------------------------------------------

    // Last drawn state per bar ("hp"/"mp"), reset whenever the HUD is rebuilt.
    var state = {};

    var CELLS = 10;
    var FULL = "█", SHADE = "░";
    var GHOST_MS = 650;          // how long a lost cell stays lit
    var ghost_timer = {};

    // Damage this turn (option hp_turn_loss): HP lost within LOSS_JOIN ms
    // adds up into one "-N" badge above the right end of the HP cells, shown for
    // LOSS_MS; while a turn plays step by step (steps.js) all its losses
    // add up and the lost cells stay lit until it ends.
    api.register_option({ key: "hp_turn_loss",
                          label: "Damage this turn on the HP bar",
                          default: true });
    var LOSS_JOIN = 1500, LOSS_MS = 2600;
    var loss = { sum: 0, t: 0, timer: 0 };
    var replay_until = 0, replay_from = 0;
    api.on("replay", function (r) {
        if (now_ms() > replay_until + 200) replay_from = now_ms();
        replay_until = r && r.until || 0;
    });
    function now_ms()
    {
        return window.performance ? window.performance.now() : Date.now();
    }
    function ghost_ms()
    {
        if (!api.get("hp_turn_loss")) return GHOST_MS;
        return Math.max(GHOST_MS + 500, replay_until - now_ms() + 400);
    }
    function show_loss($bar, n)
    {
        var t = now_ms();
        loss.sum = t - loss.t < LOSS_JOIN
                   || t < replay_until + 200 && loss.t > replay_from - LOSS_JOIN
                   ? loss.sum + n : n;
        loss.t = t;
        var el = $bar.find(".sdc-loss")[0];
        if (!el) return;
        el.textContent = "-" + loss.sum;
        el.classList.remove("sdc-loss-on");
        void el.offsetWidth;            // restart the pop
        el.classList.add("sdc-loss-on");
        clearTimeout(loss.timer);
        loss.timer = setTimeout(function () {
            el.classList.remove("sdc-loss-on");
        }, Math.max(LOSS_MS, replay_until - t + 1200));
    }

    function bar(key, label)
    {
        var cells = "";
        for (var i = 0; i < CELLS; i++)
            cells += '<span class="sdc-c sdc-off">' + SHADE + '</span>';
        return '<div class="sdc-bar sdc-' + key + '">'
            + '<span class="sdc-lbl">' + label + '</span>'
            + '<span class="sdc-track">' + cells
            + (key === "hp" ? '<span class="sdc-loss"></span>' : '') + '</span>'
            + '<span class="sdc-val"><span class="sdc-cur"></span>'
            + '<span class="sdc-sep">/</span><span class="sdc-max"></span>'
            + '<span class="sdc-real"></span></span>'
            + '</div>';
    }

    // Width of the widest cell glyph in em in the bar font, as this device
    // renders it, for the cell font size in bars.css. Android has no
    // DejaVu Sans Mono and its fallback draws the blocks wider than the
    // 0.6em a monospace face gives, which pushed the HP cells over the
    // numbers (issue #116).
    var measured = false;
    function measure_cells()
    {
        if (measured) return;
        measured = true;
        try
        {
            var ctx = document.createElement("canvas").getContext("2d");
            ctx.font = 'bold 100px "DejaVu Sans Mono", Menlo, Consolas, monospace';
            var w = Math.max(ctx.measureText(FULL).width,
                             ctx.measureText(SHADE).width) / 100;
            if (isFinite(w) && w > 0.3 && w < 2)
                document.documentElement.style.setProperty(
                    "--sdc-cell-em", Math.max(0.6, w).toFixed(3));
        }
        catch (e) { /* keep the 0.6em default */ }
    }

    function build()
    {
        measure_cells();
        state = {};
        Object.keys(ghost_timer).forEach(function (k) {
            clearTimeout(ghost_timer[k]);
        });
        ghost_timer = {};
        return '<div class="sdc-bars">'
            + bar("hp", "HP") + bar("mp", "MP")
            + '</div>';
    }

    // Drawing ------------------------------------------------------------------

    function num(x)
    {
        x = Number(x);
        return isFinite(x) ? Math.round(x) : 0;
    }

    // How many of the CELLS a value fills. Anything above zero lights at
    // least one cell and anything short of full leaves one dark, so "alive"
    // and "not full" always read at a glance.
    function cells(x, total)
    {
        if (x <= 0) return 0;
        if (x >= total) return CELLS;
        return Math.max(1, Math.min(CELLS - 1, Math.round(x / total * CELLS)));
    }

    function paint($cells, kinds)
    {
        $cells.each(function (i) {
            var k = kinds[i];
            var cls = "sdc-c sdc-" + k;
            if (this.className !== cls)
                this.className = cls;
            var ch = k === "off" || k === "cap" ? SHADE : FULL;
            if (this.textContent !== ch)
                this.textContent = ch;
        });
    }

    // value/max: current and (possibly reduced) maximum; real_max: unreduced
    // maximum; poison_left: what value will be once the poison runs out.
    function set_bar(key, value, max, real_max, poison_left, classes)
    {
        max = Math.max(1, max);
        value = Math.max(0, Math.min(value, max));
        var total = Math.max(max, real_max || 0);
        var safe = value;
        if (poison_left !== undefined && poison_left < value)
            safe = Math.max(0, poison_left);

        var sig = [value, max, total, safe, classes].join(",");
        var prev = state[key];
        if (prev && prev.sig === sig)
            return value / max;

        var $bar = $("#sdc_vitals .sdc-" + key);
        var $cells = $bar.find(".sdc-c");
        var n_safe = cells(safe, total);
        var n_val = cells(value, total);
        var n_max = cells(max, total);
        // a loss on the same scale leaves the lost cells (plus any trail
        // still showing) lit for a beat; a gain clears the trail
        var lit_before = !prev ? 0
            : ghost_timer[key] ? prev.n_ghost : prev.n_lit;
        var n_ghost = prev && prev.total === total && value < prev.value
            ? Math.max(n_val, lit_before) : n_val;

        function kinds(lit_to)
        {
            var out = [];
            for (var i = 0; i < CELLS; i++)
                out.push(i < n_safe ? "on" : i < n_val ? "poison"
                         : i < lit_to ? "ghost" : i < n_max ? "off" : "cap");
            return out;
        }
        paint($cells, kinds(n_ghost));
        if (key === "hp" && prev && value < prev.value
            && api.get("hp_turn_loss"))
            show_loss($bar, prev.value - value);
        clearTimeout(ghost_timer[key]);
        ghost_timer[key] = null;
        if (n_ghost > n_val)
            ghost_timer[key] = setTimeout(function () {
                ghost_timer[key] = null;
                if (state[key]) state[key].n_ghost = n_val;
                paint($cells, kinds(n_val));
            }, ghost_ms());

        $bar.find(".sdc-cur").text(value);
        $bar.find(".sdc-max").text(max);
        $bar.find(".sdc-real").text(total > max ? "(" + total + ")" : "");
        $bar.attr("class", "sdc-bar sdc-" + key
                  + (classes ? " " + classes : ""));

        state[key] = { sig: sig, value: value, total: total,
                       n_lit: n_val, n_ghost: n_ghost };
        return value / max;
    }

    function update(player)
    {
        try
        {
            // crt.js may have rebuilt the panel since it was last placed
            var vitals = document.getElementById("sdc_vitals");
            var stats = document.getElementById("sdc_stats");
            if (vitals && stats && stats.parentNode
                && vitals.nextSibling !== stats)
                place();
        }
        catch (e)
        {
            console.error("sdc: vitals placement failed", e);
        }

        player = player || {};
        var hp = num(player.hp);
        var poison = player.poison_survival === undefined
            || player.poison_survival === null
            ? undefined : num(player.poison_survival);
        var poisoned = poison !== undefined && poison < hp;

        var hp_ratio = set_bar("hp", hp, num(player.hp_max),
                               num(player.real_hp_max), poison,
                               poisoned ? "poisoned" : "");
        var no_mp = player.species === "Djinni";
        if (!no_mp)
            set_bar("mp", num(player.mp), num(player.mp_max),
                    num(player.real_mp_max), undefined, "");
        // a class rather than .toggle(): jQuery's show() would force
        // display:block over the hiding in the stylesheet
        $("#sdc_vitals .sdc-bars").toggleClass("sdc-nomp", no_mp);
        var r = Number(hp_ratio);
        return isFinite(r) ? Math.max(0, Math.min(1, r)) : 1;
    }

    return {
        build: build,
        update: update,
    };
});
