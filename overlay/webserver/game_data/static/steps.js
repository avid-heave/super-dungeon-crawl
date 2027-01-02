// Fights step by step (1.10.0): a turn plays one action at a time.
//
// The game works out a whole turn at once. Since 1.10.0 it sends it in the
// order things happened: "sdc_step" as an action begins, then that action's
// log sentences, records and, when something moved or died, the map
// (sdc_step / sdc_sync in sdc-events.cc). The page's queue of messages from
// the game (client.js) asks gate() before each one; gate() makes the next
// action wait until the one before has had its time. So everything else on the
// page (numbers, log window, health, banners) just sees a slower game and needs
// to know nothing about this.
//
//   fight_steps  seconds for each action, or "instant": nothing waits and
//                nothing is drawn, as in the original game
//   step_look    "pointer": a small arrowhead over whoever acts, in the colour
//                of its side, and the creature nudges towards its target;
//                "nudge": the nudge only
//
// Health: an action's "sdc_hurt" lowers the number at once; the game's own
// status arrives at the end of the turn and is what counts.
// A key or a click on the map while actions are waiting shows the rest at once
// and does nothing else, so nobody acts on a turn they haven't seen.
// Crowded turns: more than MANY waiting actions share the time of MANY.
// Debug: window.sdc_steps_log (what ran when), sdc_steps.
define(["jquery", "./sdc_api", "./player", "./dungeon_renderer",
        "./map_knowledge", "./fxkit", "comm", "client", "./tileinfo-main",
        "./tileinfo-player", "./cell_renderer", "./enums"],
function ($, api, player, dr, map_knowledge, kit, comm, client, main,
          tileinfo_player, cell_renderer, enums) {
    "use strict";

    api.register_option({ key: "fight_steps", label: "Each action in a fight",
                          default: "600",
                          choices: [["800", "0.8 seconds"], ["600", "0.6 seconds"],
                                    ["400", "0.4 seconds"], ["200", "0.2 seconds"],
                                    ["instant", "Instant"]] });
    api.register_option({ key: "step_look", label: "Who is acting",
                          default: "pointer",
                          choices: [["pointer", "Pointer and nudge"],
                                    ["nudge", "Nudge only"]] });

    var MANY = 15, LEAST = 120;
    var COL = { p: "#ffd94a", a: "#3ee0b0", e: "#ff5a4a", n: "#c8c8c8" };

    var due = 0;              // the next action may begin at this time
    var open = null;          // the action going on: its sdc_step
    var timer = 0, held = false, stepping = false;
    var log = window.sdc_steps_log = [];

    function now() { return kit.now(); }
    // tests slow everything down by window.__slow
    function slow() { return window.__slow > 0 ? window.__slow : 1; }
    function pace()
    {
        var v = +api.get("fight_steps");
        return v > 0 && !document.hidden ? v * slow() : 0;
    }

    // The queue -----------------------------------------------------------------

    // does this message begin an action? (a missile reaching someone belongs to
    // its shot, a blow's or a spell's damage to the blow or the spell)
    function begins(m)
    {
        if (m.msg === "sdc_step")
            return !(m.how === "arrive" && open && open.how !== "melee"
                     && open.ai === m.ai && open.af === m.af);
        return m.msg === "sdc_hurt"
               && (m.how === "poison" || m.how === "cloud" || (!open && !m.how));
    }
    // sentences that came just before damage without an action belong to it
    function leads_to(q)
    {
        var i = 0;
        while (q[i] && q[i].msg === "msgs") i++;
        return q[i] && begins(q[i]) && (i === 0 || q[i].msg === "sdc_hurt") ? i : -1;
    }
    function waiting(q)
    {
        return q.filter(function (m) { return begins(m); }).length;
    }

    function set_stepping(on)
    {
        if (on === stepping) return;
        stepping = on;
        document.body.classList.toggle("sdc-stepping", on);
    }

    // client.js: true = leave the queue alone, go on when I call kick
    function gate(q)
    {
        var P = pace();
        if (!P) { if (held) release(); return false; }
        var i = leads_to(q);
        if (i < 0) return false;
        var t = now();
        if (t >= due - 4) return false;
        held = true;
        set_stepping(true);
        if (!timer)
        {
            // (the health bar keeps the lost cells lit until the turn is through)
            api.emit("replay", { until: due + waiting(q) * P });
            timer = window.setTimeout(function () {
                timer = 0;
                held = false;
                client.sdc_kick();
            }, due - t);
        }
        return true;
    }

    function release()
    {
        window.clearTimeout(timer);
        timer = 0;
        held = false;
        due = 0;
        clear_look();
    }

    // show the rest at once
    function skip()
    {
        if (!held) return false;
        release();
        quiet = true;
        api.emit("replay", { until: 0 });
        var old = window.sdc_gate;
        window.sdc_gate = null;
        try { client.sdc_kick(); }
        finally { window.sdc_gate = old; quiet = false; }
        due = 0;
        open = null;
        set_stepping(false);
        return true;
    }
    var quiet = false;        // catching up: draw nothing

    function room(q_left)
    {
        var P = pace();
        return q_left > MANY ? Math.max(LEAST, P * MANY / q_left) : P;
    }

    function tap(m)
    {
        if (!pace()) { open = null; return; }
        var t = now();
        if (log.length > 300) log.shift();
        switch (m.msg)
        {
        case "sdc_step":
            log.push([Math.round(t), "step", m.how, m.af, m.ai]);
            if (!begins(m)) return;
            open = m;
            if (quiet) return;
            // (from when it was due, if that is now: timers come a little late)
            due = (t - due < 90 ? due : t) + room(waiting(client.sdc_queue()));
            // a move of yours that the turn began with: the numbers go where
            // you are
            if (m.me && m.how !== "arrive" && player.pos
                && (player.pos.x !== m.dx || player.pos.y !== m.dy))
                comm.handle_message({ msg: "player", pos: { x: m.dx, y: m.dy } });
            try { look(m, due - t); }
            catch (e) { api.warn("steps", e); }
            break;
        case "sdc_atk":
            log.push([Math.round(t), "atk", m.af, m.ai, m.r, m.n]);
            if (open && open.how === "melee") open = null;
            break;
        case "sdc_hurt":
            log.push([Math.round(t), "hurt", m.how, m.n]);
            if (quiet) return;
            if (begins(m)) due = Math.max(due, t + room(waiting(client.sdc_queue())));
            if (player.hp > 0)
                comm.handle_message({ msg: "player", hp: Math.max(0, player.hp - m.n) });
            break;
        case "sdc_dmg":
        case "sdc_cast_end":
            // your own spell: the others wait until it has been seen
            if (!quiet && (m.msg === "sdc_dmg" || m.r !== "no"))
                due = Math.max(due, t + pace());
            break;
        case "input_mode":
            if (m.mode === enums.mouse_mode.COMMAND)
            {
                open = null;
                if (!held) window.setTimeout(function () { if (!held) set_stepping(false); }, 50);
            }
            break;
        }
    }

    // Keys and clicks -------------------------------------------------------------

    function over_log(ev)
    {
        return (ev.key === "[" || ev.key === "]") && !!document.querySelector("#message_pane:hover");
    }
    window.addEventListener("keydown", function (ev) {
        if (!held || ev.metaKey || over_log(ev)
            || /^(Shift|Control|Alt|Meta|CapsLock)$/.test(ev.key)
            || $(ev.target).is("input, textarea")) return;
        if (!skip()) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
    }, true);
    window.addEventListener("mousedown", function (ev) {
        if (!held || ev.button > 0 || !$(ev.target).closest("#dungeon, #action-panel").length) return;
        if (!skip()) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
    }, true);
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) skip(); });

    // Who is acting ------------------------------------------------------------------

    var mark = null, move = null, raf = 0;

    function clear_look()
    {
        if (mark) { $(mark).remove(); mark = null; }
        end_move();
    }

    function look(m, ms)
    {
        clear_look();
        if (!m.seen) return;
        var here = { x: m.ax, y: m.ay };
        if (api.get("step_look") !== "nudge") point(here, m.af, ms);
        var dx = m.dx - m.ax, dy = m.dy - m.ay, l = Math.sqrt(dx * dx + dy * dy);
        // (your own shots have their recoil, rangedfx.js)
        if (!l || kit.reduced() || (m.af === "p" && m.how !== "melee")) return;
        nudge(here, dx / l, dy / l, m.how === "melee" ? 0.34 : 0.14, Math.min(300 * slow(), ms * 0.8));
    }

    function point(pos, side, ms)
    {
        var a = kit.anchor_of(pos);
        if (!a) return;
        var c = map_knowledge.get(pos.x, pos.y), t = c && c.t;
        // over the head of big ones, whose picture sticks out of the tile
        var up = t && t.sy < 0 ? -t.sy / (dr.scaled_size().height || 32) : 0;
        var w = Math.max(12, a.cw * 0.5), h = w * 0.72;
        var host = kit.mk(kit.layer("steps"), "width:0;height:0;");
        var el = kit.mk(host, "left:" + (a.x - w / 2) + "px;top:"
            + (a.y - a.ch * (0.5 + up) - h - a.ch * 0.06) + "px;width:" + w + "px;height:" + h
            + "px;filter:drop-shadow(0 0 1px #000) drop-shadow(0 1px 1px #000);");
        el.innerHTML = '<svg viewBox="0 0 16 11.5" width="100%" height="100%" style="display:block">'
            + '<path d="M1 1H15L8 10.5Z" fill="' + (COL[side] || COL.n)
            + '" stroke="#000" stroke-width="1" stroke-linejoin="round"/></svg>';
        mark = host;
        kit.pin(host, pos, { x: a.x, y: a.y, cw: a.cw, ch: a.ch }, ms + 250);
        if (kit.reduced()) return;
        kit.anim(el, [{ transform: "translateY(-45%)", opacity: 0 },
                      { transform: "none", opacity: 1 }], { duration: Math.min(150, ms * 0.3) });
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, delay: ms + 80, fill: "forwards" });
    }

    // The creature leaves its square for a moment: the square is drawn without
    // it, and its picture on top a little further on. All on the map's own
    // canvas, so light, tilt and the curved screen treat it as always.
    (function () {
        var proto = cell_renderer.DungeonCellRenderer.prototype;
        var cell_ = proto.do_render_cell, doll_ = proto.draw_player, fore_ = proto.draw_foreground;
        proto.do_render_cell = function (cx, cy) {
            this.sdc_away = this === dr && !!move && cx === move.x && cy === move.y;
            try { return cell_.apply(this, arguments); }
            finally { this.sdc_away = false; }
        };
        proto.draw_player = function () { if (!this.sdc_away) return doll_.apply(this, arguments); };
        proto.draw_foreground = function () { if (!this.sdc_away) return fore_.apply(this, arguments); };
    })();

    function occupant(x, y)
    {
        if (player.pos && x === player.pos.x && y === player.pos.y) return "you";
        var c = map_knowledge.get(x, y);
        return c && c.mon ? c.mon.id || c.mon.name : null;
    }

    function nudge(pos, ux, uy, far, ms)
    {
        var who = occupant(pos.x, pos.y);
        if (!who || !dr.in_view(pos.x, pos.y) || dr.ui_state == enums.ui.VIEW_MAP) return;
        move = { x: pos.x, y: pos.y, ux: ux, uy: uy, far: far, t0: now(), ms: ms, who: who };
        frame();
    }

    // back a little, out, and home again
    function reach(p)
    {
        if (p < 0.15) return -0.27 * p / 0.15;
        if (p < 0.42) { var q = (p - 0.15) / 0.27; return -0.27 + 1.27 * (1 - (1 - q) * (1 - q)); }
        var r = (1 - p) / 0.58;
        return r * r * (3 - 2 * r);
    }

    function square(m, draw)
    {
        // what can show in the 3 x 3 squares around it, pictures from the
        // squares below and to the right included
        var at = dr.canvas_coords(m.x - 1, m.y - 1, 3, 3), x, y;
        dr.ctx.save();
        try
        {
            dr.ctx.beginPath();
            dr.ctx.rect(at.x, at.y, at.width, at.height);
            dr.ctx.clip();
            for (y = m.y - 1; y <= m.y + 2; y++)
                for (x = m.x - 1; x <= m.x + 2; x++)
                    dr.render_grid_cell(x, y);
            if (draw) draw();
        }
        finally { dr.ctx.restore(); }
    }

    function picture(m, d)
    {
        var mc = map_knowledge.get(m.x, m.y), t = mc && mc.t, c = dr.canvas_coords(m.x, m.y);
        if (!t || !t.fg) return;
        var fg = t.fg.value, x = c.x, y = c.y, off = {}, ctx = dr.ctx;
        ctx.translate(Math.round(m.ux * d * c.width), Math.round(m.uy * d * c.height));
        ctx.save();
        if (t.trans) ctx.globalAlpha = 0.55;
        if (fg >= main.MAIN_MAX && t.doll)
        {
            (t.mcache || []).forEach(function (p) { if (p) off[p[0]] = p; });
            t.doll.forEach(function (p) {
                var o = off[p[0]] || [0, 0, 0];
                dr.draw_player(p[0], x, y, o[1], o[2], p[1]);
            });
        }
        if (fg >= tileinfo_player.MCACHE_START && t.mcache)
            t.mcache.forEach(function (p) { if (p) dr.draw_player(p[0], x, y, p[1], p[2]); });
        ctx.restore();
        dr.draw_foreground(x, y, mc);
    }

    function frame()
    {
        raf = 0;
        var m = move;
        if (!m) return;
        var p = (now() - m.t0) / m.ms;
        if (p >= 1 || occupant(m.x, m.y) !== m.who || !dr.in_view(m.x, m.y)) { end_move(); return; }
        try { square(m, function () { picture(m, reach(p) * m.far); }); }
        catch (e) { api.warn("steps nudge", e); end_move(); return; }
        raf = window.requestAnimationFrame(frame);
    }

    function end_move()
    {
        if (raf) window.cancelAnimationFrame(raf);
        raf = 0;
        var m = move;
        move = null;
        if (!m || !dr.in_view(m.x, m.y) || dr.ui_state == enums.ui.VIEW_MAP) return;
        try { square(m); }
        catch (e) { /* the view is being rebuilt */ }
    }

    // Setup -----------------------------------------------------------------------

    window.sdc_gate = function (q) {
        try { return gate(q); }
        catch (e) { api.warn("steps queue", e); return false; }
    };
    // sdc_taps: every message from the game, before the page acts on it
    // (made by combatlog.js, which this module's setup must follow)
    api.on("game_init", function () {
        release();
        open = null;
        set_stepping(false);
        if (comm.sdc_taps && comm.sdc_taps.indexOf(tap) < 0) comm.sdc_taps.push(tap);
    });
    api.on("game_cleanup", function () { release(); set_stepping(false); });
    api.on("setting", function (k) { if (k === "fight_steps" && !pace()) skip(); });
    comm.register_handlers({ sdc_step: function () {} });

    window.sdc_steps = { held: function () { return held; }, skip: skip };
    return { held: function () { return held; }, skip: skip };
});
