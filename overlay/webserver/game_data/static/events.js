// Things that used to show only in the message log (session 19): the owner
// asked for the outcome of a spell as a popup like the gold one, and for the
// other major events that were still only log lines. feedback.js holds the
// first five (levels, status words, buffs, pickups, piety and mutations).
//
//   Your spells and abilities (cast_popup), over you, from the game's
//   "sdc_cast_end" (sdc-events.cc):
//     worked   the spell's icon and name in its school's colour, "cast" and
//              the MP it took
//     failed   MISCAST in red, the spell, and what it did to you
//     refused  why the game wouldn't cast it (out of range, not enough magic)
//     resisted a word over the enemy, or over you for a spell on you
//   Enemy spells (enemy_casts): the spell's name over whoever casts it.
//   Dangerous enemies (danger_banner): a card with the enemy's picture
//   (enemycard.js) when a unique, an enemy the game rates "nasty", or one with
//   gear the game points out first comes into view ("sdc_enc").
//   Rare events (event_banner): a card for a portal opening (portalcard.js);
//   banners for one about to close, Zot, traps, banes, a god's anger, gifts
//   and help; short lines for allies dying, gear changed by scrolls, new
//   spells in the library, piety lost, and why auto-explore stopped. From
//   "sdc_ev" or, where the game's line never varies, read from the log
//   (RULES).
// The log keeps every line. Layers: those of feedback.js, #sdc_castpop.
// Debug: window.sdc_events_test(kind), window.sdc_events_line(text).
define(["jquery", "comm", "./sdc_api", "./fxkit", "./feedback", "./spellplate",
        "./map_knowledge", "./cell_renderer", "./util", "./portalcard",
        "./enemycard"],
function ($, comm, api, kit, fb, plate, map_knowledge, cr, util, portalcard, enemycard) {
    "use strict";

    var ON_OFF = [[true, "On"], [false, "Off"]];
    api.register_option({ key: "cast_popup",
                          label: "Popup for your spells and abilities",
                          default: "all",
                          choices: [["all", "On"], ["fail", "Only when they fail"],
                                    ["off", "Off"]] });
    api.register_option({ key: "enemy_casts",
                          label: "Name the spells enemies cast",
                          default: true, choices: ON_OFF });
    api.register_option({ key: "danger_banner",
                          label: "Banner for dangerous enemies",
                          default: true, choices: ON_OFF });
    api.register_option({ key: "event_banner",
                          label: "Banners and popups for rare events",
                          default: true, choices: ON_OFF });

    var esc = fb.esc, cap = fb.cap;
    var MONO = "'DejaVu Sans Mono',Menlo,monospace";
    function on(k) { return !!api.get(k) && fb.ready(); }

    // Your spells and abilities ---------------------------------------------

    var pop_host = null;

    // over your tile, or under it when enemies stand above you and not below
    function room_above(p)
    {
        var up = 0, down = 0;
        kit.monsters().forEach(function (m) {
            var dy = m.y - p.y;
            if (Math.abs(m.x - p.x) > 2) return;
            if (dy === -1 || dy === -2) up++;
            if (dy === 1 || dy === 2) down++;
        });
        return up <= down;
    }

    function popup(make, ms, shake)
    {
        var p = kit.player_pos();
        var a = p && kit.anchor_of(p);
        if (!a) return;
        if (pop_host && pop_host.parentNode)
            pop_host.parentNode.removeChild(pop_host);
        var host = pop_host = kit.mk(kit.layer("castpop"), "");
        var fs = Math.max(12, Math.round(a.ch * 0.42));
        var wide = Math.round(a.cw * 9);
        var box = kit.mk(host, "left:" + (-wide / 2) + "px;width:" + wide
            + "px;text-align:center;font:bold " + fs + "px/1.15 " + MONO + ";");
        box.className = "sdc-castpop";
        make(box, fs);
        box.style.top = (room_above(p) ? -a.ch * 0.62 - box.offsetHeight
                                       : a.ch * 0.62) + "px";
        kit.pin(host, p, { x: 0, y: 0, cw: a.cw, ch: a.ch }, ms + 200);
        host.style.transform = "translate(" + a.x + "px," + a.y + "px)";
        var calm = kit.reduced();
        var an = kit.anim(box, calm || !shake
            ? [{ opacity: 0, transform: calm ? "none" : "translateY(5px)" },
               { opacity: 1, transform: "none", offset: 0.1 },
               { opacity: 1, transform: "none", offset: 0.75 },
               { opacity: 0, transform: calm ? "none" : "translateY(-7px)" }]
            : [{ opacity: 0, transform: "scale(1.25)" },
               { opacity: 1, transform: "translateX(-5px)", offset: 0.05 },
               { transform: "translateX(5px)", offset: 0.09 },
               { transform: "translateX(-3px)", offset: 0.13 },
               { transform: "none", offset: 0.17 },
               { opacity: 1, transform: "none", offset: 0.82 },
               { opacity: 0, transform: "none" }], { duration: ms });
        an.onfinish = function () { if (host.parentNode) host.parentNode.removeChild(host); };
    }

    function line(html, css)
    {
        var d = document.createElement("div");
        d.style.cssText = fb.OUTLINE + (css || "");
        d.innerHTML = html;
        return d;
    }

    function mp(d)
    {
        return d.mp ? ' <span style="color:var(--sdc-mp,#7cc4ff)">\u2212' + d.mp
                      + ' MP</span>' : "";
    }

    function hp(d)
    {
        return d.hp ? ' <span style="color:#ff7a6a">\u2212' + d.hp + ' HP</span>' : "";
    }

    function on_cast_end(d)
    {
        window.sdc_events_last_cast = d;
        var mode = api.get("cast_popup");
        if (mode === "off" || !fb.ready() || (d.r === "ok" && mode === "fail")) return;
        var spell = !!d.schools;
        var col = spell ? plate.colour(d) : "#ffe28a";
        popup(function (box, fs) {
            var small = "font-size:" + Math.max(11, Math.round(fs * 0.72)) + "px;";
            function name_row(dim)
            {
                var row = line("", "display:flex;align-items:center;justify-content:center;"
                                   + "gap:6px;color:" + (dim ? "#c9c0c0" : col) + ";"
                                   + (dim ? small : ""));
                if (d.tile)
                {
                    var ic = plate.icon(d, 32), s = Math.round(fs * (dim ? 1.1 : 1.45));
                    ic.style.cssText = "image-rendering:pixelated;width:" + s + "px;height:"
                        + s + "px;" + (dim ? "filter:grayscale(1) brightness(0.8);" : "");
                    row.appendChild(ic);
                }
                row.appendChild(document.createElement("span")).innerHTML
                    = esc(d.name) + (dim ? mp(d) : "");
                return row;
            }
            if (d.r === "ok")
            {
                box.appendChild(name_row());
                box.appendChild(line((spell ? "cast" : "used") + mp(d) + hp(d),
                                     small + "color:#b9e8b0;"));
            }
            else if (d.r === "fail")
            {
                box.appendChild(line(spell ? "MISCAST" : "FAILED",
                    "font-size:" + Math.round(fs * 1.35) + "px;letter-spacing:0.08em;"
                    + "color:#ff5a4a;"));
                box.appendChild(name_row(true));
                var harm = (d.harm || []).map(esc);
                if (d.hp) harm.unshift('<span style="color:#ff6a5a">\u2212' + d.hp
                                       + ' HP</span>');
                // nothing measurable: the game's own line, if it has one
                if (spell && !harm.length)
                    harm.push(/^Nothing appears/.test(d.why) ? "nothing else happens"
                                                             : esc(d.why));
                if (harm.length)
                    box.appendChild(line(harm.join(" \u00b7 "),
                                         small + "color:#ffc08a;"));
            }
            else
                box.appendChild(line(esc(d.why), small
                    + "display:inline-block;text-shadow:none;padding:3px 9px;"
                    + "background:rgba(0,0,0,0.8);border-radius:3px;color:#ffc850;"));
        }, d.r === "ok" ? 1700 : 2800, d.r === "fail");
    }

    // Things that happen to one monster, and banners -------------------------

    var TAG = "background:rgba(26,8,32,0.85);padding:2px 5px;border-radius:3px;"
              + "border:1px solid rgba(255,150,240,0.45);";

    function on_ev(d)
    {
        var at = { x: d.x, y: d.y };
        switch (d.k)
        {
        case "cast":
            if (on("enemy_casts") && !d.ally)
                fb.word(at, d.what, "#ffb4f0", { css: TAG, ms: 1900 });
            break;
        case "resist":
            if (api.get("cast_popup") === "off" || !fb.ready()) break;
            if (d.x === undefined) fb.over_player(esc(d.what), "#a8e8ff", 1700);
            else if (!d.ally) fb.word(at, d.what, "#a8d0e8", { ms: 1700 });
            break;
        case "died":
            if (on("event_banner"))
                fb.word(at, "your " + d.name + " died", "#ff9080", { ms: 2600 });
            break;
        case "item":
            if (on("event_banner")) gear(d);
            break;
        case "bane":
            if (on("event_banner")) banner("Bane", cap(d.what.replace(/^Bane of (the )?/, "")),
                                                d.more, true);
            break;
        case "penance":
            if (on("event_banner")) penance(d.what);
            break;
        case "wrath":
            if (on("event_banner")) god(d.what, "Divine wrath", d.more ? [d.more] : [],
                                                "wrath");
            break;
        }
    }

    function gear(d)
    {
        popup(function (box, fs) {
            box.appendChild(line(esc(cap(d.what)), "color:#ffe28a;"));
            box.appendChild(line(esc(d.more), "font-size:" + Math.max(11, Math.round(fs * 0.72))
                                              + "px;color:#b9e8b0;"));
        }, 2600);
    }

    // stay: until a key is pressed (feedback.js)
    function banner(kind, key, text, bad, stay)
    {
        fb.banner(bad ? '<span style="color:#ff8a7a">' + esc(kind) + '</span>' : esc(kind),
                  bad ? '<span style="color:#ff9a80">' + esc(key) + '</span>' : esc(key),
                  text ? (bad ? '<span style="color:#f0d0c0">' + esc(text) + '</span>'
                                        : esc(text)) : "", "", stay);
    }

    // mood: "wrath" or "penance", or nothing for good news
    function god(name, kind, lines, mood)
    {
        fb.god_banner({ god: name, kind: kind, powers: lines, sour: !!mood, mood: mood });
    }

    // what the god says goes to the log just before, but may get here just after
    function penance(name)
    {
        window.setTimeout(function () {
            god(name, "You are under penance", heard.filter(function (l) {
                return /^\s*("You will pay for your transgression, mortal!"|Furious gurgling surrounds you!)/
                       .test(l);
            }).slice(0, 1), "penance");
        }, 200);
    }

    // Dangerous enemies ------------------------------------------------------

    var met = [], met_timer = 0;
    var heard = [];         // the last few log lines, newest first
    kit.on_message(function (text) {
        heard.unshift(String(text || "").replace(/\u00a0/g, " "));
        heard.length = Math.min(heard.length, 6);
    });
    var THREAT = [["Trivial", "#8a8a8a"], ["Easy", "#9ad08a"], ["Tough", "#ffe070"],
                  ["Nasty", "#ff6a5a"]];    // the monster card's words

    // several at once share one banner: the first unique, else the first
    function on_enc(d)
    {
        if (!on("danger_banner")) return;
        met.push(d);
        if (met_timer) return;
        // the map with the enemy on it arrives after the message
        met_timer = window.setTimeout(function () {
            met_timer = 0;
            var all = met;
            met = [];
            var d = all.filter(function (e) { return e.unique; })[0] || all[0];
            var th = THREAT[d.threat] || THREAT[3];
            var said = d.gear && heard.filter(function (l) { return l.indexOf(d.gear) >= 0; })[0];
            if (!enemycard.show(d, all.length - 1, th, said)) enemy_banner(d, all.length - 1);
        }, 200);
    }

    function sprite(d, size)
    {
        var c = document.createElement("canvas");
        try
        {
            var r = new cr.DungeonCellRenderer();
            var mc = map_knowledge.get(d.x, d.y);
            if (!mc || !mc.mon) return null;
            r.set_cell_size(size, size);
            util.init_canvas(c, size, size);
            r.init(c);
            r.render_cell(d.x, d.y, 0, 0);
        }
        catch (err) { api.warn("enemy picture", err); return null; }
        c.style.cssText += "image-rendering:pixelated;border:1px solid rgba(255,255,255,0.2);";
        return c;
    }

    // where the window is too small for the card (enemycard.js)
    function enemy_banner(d, others)
    {
        var th = THREAT[d.threat] || THREAT[3];
        var c = document.createElement("div");
        c.style.cssText = "display:flex;align-items:center;gap:16px;padding:10px 90px 10px 70px;"
            + "white-space:nowrap;font:13px/1.35 " + MONO + ";color:#f0ddd4;"
            + "background:radial-gradient(ellipse at 30% 50%,rgba(74,14,12,0.95) 0%,"
            + "rgba(60,12,10,0.8) 38%,rgba(8,6,6,0.85) 66%,rgba(8,6,6,0) 100%);";
        var pic = sprite(d, 64);
        if (pic) c.appendChild(pic);
        var t = document.createElement("div");
        t.innerHTML = '<div style="font-size:11px;letter-spacing:0.25em;color:#e0b8a8;'
            + 'text-transform:uppercase">You encounter</div>'
            + '<div style="font:bold 28px/1.15 Georgia,\'Times New Roman\',serif;color:#fff;'
            + 'text-shadow:0 0 3px #000,0 0 16px ' + th[1] + '">' + esc(cap(d.name)) + '</div>'
            + '<div><b style="color:' + th[1] + '">' + th[0] + '</b>'
            + (d.gear ? ' <span style="color:#8a7a74">\u00b7</span> ' + esc(d.gear) : "") + '</div>'
            + (others > 0 ? '<div style="color:#c8a89c">and ' + others + ' more dangerous '
                            + (others === 1 ? "enemy" : "enemies") + '</div>' : "");
        t.style.cssText = "white-space:normal;max-width:min(520px,60vw);";
        c.appendChild(t);
        c.sdcStay = fb.STAY_MS;
        fb.show_banner(c);
    }

    // A timed portal: its own card (portalcard.js), or a plain banner if it
    // has none or the window is too small for one
    function portal(name, line, hurry)
    {
        if (!portalcard.show(name, line, hurry))
            banner("On this level", cap(name), hurry, false, fb.STAY_MS);
    }

    // Lines the game always words the same way -------------------------------

    function god_name(s)
    {
        return fb.god_names.filter(function (g) { return g === s; })[0];
    }
    function small(text, col, ms) { fb.over_player(esc(text), col, ms || 2400); }

    var RULES = [
        // portals: the first call, and the last warning before they close
        [/((?:Hark! )?There is an? (?:entrance|portal|gateway) to (.+?) on this level[.!])\s*(.*)$/,
         function (m) { portal(m[2], m[1], m[3]); }],
        [/(An interdimensional caravan has stopped on this level and set up a bazaar\.) (.*)$/,
         function (m) { portal("a bazaar", m[1], m[2]); }],
        [/lowered almost to the ground|last, dying notes of the bell|the drumbeats cease\.|^You hear the drain falling apart|crackling of melting ice is subsiding|funeral rites reach a fever pitch|flowing sand is almost imperceptible|falling rocks suddenly begins to subside|wind is rapidly growing quiet|magical portal is almost imperceptible/,
         function (m, s) { banner("The portal on this level", "Closing very soon", s, true); }],
        // Zot and traps
        [/^(You have lingered too long\. Zot senses you\.|Zot draws nearer\.|Zot has nearly found you\. Suffering is imminent\.)\s*(.*)$/,
         function (m) { banner("Zot", m[1].replace(/\.$/, ""), m[2], true); }],
        [/^(Zot's power touches on you|The power of Zot is invoked against you)/,
         function (m) { banner("Zot", m[1], "", true); }],
        [/^With a frightful flash, the power of Zot shatters/,
         function (m, s) { banner("Zot", "A gem is lost", s, true); }],
        [/^With a horrendous wail, an alarm goes off!|^You set off the alarm!/,
         function (m, s) { banner("Trap", "Alarm", s, true); }],
        // gods
        [/^(.+?) protects you from harm!/, function (m) {
            if (god_name(m[1])) god(m[1], "Saved from death", ["protects you from harm!"]);
        }],
        [/^(.+?) grants you (a gift|a weapon|throwing weapons)!/, function (m) {
            if (god_name(m[1])) god(m[1], "A gift", ["grants you " + m[2] + "!"]);
        }],
        [/^(.+?) seems mollified/, function (m, s) {
            if (god_name(m[1])) god(m[1], "Penance over", [s]);
        }],
        [/^(Ru|Ashenzari) (?:believes you are ready to make a new sacrifice|invites you to chain)/,
         function (m, s) { god(m[1], "An offer", [s]); }],
        [/^You have lost your religion!/, function (m, s) { banner("Gods", s, "", true); }],
        [/^You can no longer (.+)\.$/, function (m, s) { fb.toast(esc(s), false, "#ff6a5a"); }],
        [/^You feel (?:a little |very |extremely )?guilty\.$/,
         function (m, s) { small(s, "#ff9a80"); }],
        [/^The (.+) upon you is lifted\.$/,
         function (m, s) { small(s, "#a8f0a0"); }],
        [/^Extra life!/, function () { banner("Felid", "Extra life!", ""); }],
        // spells, shopping, auto-explore
        [/^You add the spells? (.+) to your library\.$/, function (m) { library(m[1]); }],
        [/^You now have enough gold to (.+)$/,
         function (m, s) { fb.toast(esc(s), true); }],
        [/^(?:Done exploring\.|Partly explored, .+\.)$/,
         function (m, s) { small(s.replace(/\.$/, ""), "#d8e0d0", 2000); }]
    ];

    function library(names)
    {
        var l = names.split(/, and |, | and /);
        // "Xom and Y" spells don't exist, but names with "and" in them might
        // one day: the log line stays the reference
        popup(function (box, fs) {
            l.slice(0, 6).forEach(function (n) {
                box.appendChild(line("+ " + esc(n), "color:#9fd0ff;"));
            });
            if (l.length > 6)
                box.appendChild(line("and " + (l.length - 6) + " more", "color:#9fd0ff;"));
            box.appendChild(line("added to your spell library", "font-size:"
                + Math.max(11, Math.round(fs * 0.72)) + "px;color:#d8d0e0;"));
        }, 3000);
    }

    var said = {};
    function on_line(text)
    {
        if (!on("event_banner")) return;
        var s = String(text || "").trim();
        for (var i = 0; i < RULES.length; i++)
        {
            var m = RULES[i][0].exec(s);
            if (!m) continue;
            // a line can be handed over again when the log is redrawn
            if (said[s] && kit.now() - said[s] < 1500) return;
            said[s] = kit.now();
            RULES[i][1](m, s);
            return;
        }
    }
    kit.on_message(on_line);

    function safe(f)
    {
        return function (d) {
            try { f(d); }
            catch (err) { api.warn("event popup", err); }
        };
    }
    try {
        comm.register_handlers({ sdc_cast_end: safe(on_cast_end), sdc_ev: safe(on_ev),
                                 sdc_enc: safe(on_enc) });
    }
    catch (err) { api.warn("event handlers", err); }

    api.on("game_init", function () { said = {}; met = []; pop_host = null; });

    window.sdc_events_line = on_line;
    window.sdc_events_test = function (kind) {
        var t = { name: "Fireball", tile: 0, schools: "Conjuration/Fire", mp: 5 };
        if (kind === "ok") on_cast_end($.extend(t, { r: "ok" }));
        if (kind === "fail") on_cast_end($.extend(t, { r: "fail", hp: 7, harm: ["contaminated"] }));
        if (kind === "no") on_cast_end($.extend(t, { r: "no",
            why: "You don't have enough magic to cast this spell." }));
        if (kind === "bane") on_ev({ k: "bane", what: "Lethargy", more: "You cover ground slowly." });
        if (kind === "penance") on_ev({ k: "penance", what: "Trog" });
        if (kind === "wrath") on_ev({ k: "wrath", what: "Trog", more: "Trog hurls fiery rage upon you!" });
        if (kind === "item") on_ev({ k: "item", what: "+3 war axe", more: "enchanted" });
        if (kind === "casts") kit.monsters().forEach(function (m) {
            on_ev({ k: "cast", x: m.x, y: m.y, what: "Throw Flame" });
        });
    };

    return {};
});
