// Feedback that was only in the message log (session 07; the owner chose
// these five from a ranked list and approved mockups of each):
//   1 Level-ups (option levelup_banner): a banner like the "Identified" one,
//     "EXPERIENCE LEVEL / LEVEL 7 / +7 HP · +2 MP" (layout E: grey labels,
//     bold numbers in the HP / MP bar colours; layouts B "HP 75 → 82" and D
//     "HP +7" are kept: unlisted setting levelup_layout "B" / "D"). From the
//     patched crawl's "sdc_xl" (player.cc level_change). Skill gains are
//     toasts under the stats panel ("▲ Long Blades 8"), read from crawl's
//     own lines.
//   3 Monster status words (status_words): when a visible monster gains or
//     loses a status ("sdc_mstat", mon-ench.cc), a small outlined word above
//     it ("slowed", "confused", grey "no longer confused") for ~1.5 s. While
//     the status lasts, the game's own tile icon shows it. In a crowd a word
//     tries above, then below, else is left out.
//   4 Buffs ending (buff_ending): when a status turns "(expiring)", its badge
//     blinks amber with "ending" under it and "Haste is ending" shows over
//     you; when it goes, its name shows struck through over you.
//   7 Item pickups (pickup_popup): "+ 2 potions of curing" in the item's
//     menu colour with its letter, floating up like the gold popup
//     ("sdc_pick", items.cc); "3 items here" under you on a pile ("sdc_here").
//   9 God and mutation banners (god_banner): a new piety rank shows the
//     god's own colour, its altar tile, six piety pips and the power it
//     brings ("sdc_god", religion.cc); a new mutation shows its name and the
//     game's line ("sdc_mut", mutation.cc).
// Debug: window.sdc_feedback_test(kind).
define(["jquery", "./sdc_api", "./fxkit", "./player", "comm", "./altar_tile"],
function ($, api, kit, player, comm, altar_tile) {
    "use strict";

    api.register_option({ key: "levelup_banner",
                          label: "Banner for level-ups and skill gains",
                          default: true });
    api.register_option({ key: "status_words",
                          label: "Words when a monster's status changes",
                          default: true });
    api.register_option({ key: "buff_ending",
                          label: "Warn when your buffs run out",
                          default: true });
    api.register_option({ key: "pickup_popup",
                          label: "Popup when you pick up an item",
                          default: true });
    api.register_option({ key: "god_banner",
                          label: "Banner for god powers and mutations",
                          default: true });

    // badge styles for "ending" (kept here: one small rule set)
    var css = document.createElement("style");
    css.textContent =
        "@keyframes sdc-fb-blink { 0%,100% { box-shadow:0 0 0 0 rgba(255,170,40,0); filter:none; }"
        + " 50% { box-shadow:0 0 0 2px rgba(255,170,40,0.95), 0 0 10px rgba(255,150,40,0.8);"
        + " filter:brightness(1.35) saturate(0.6); } }"
        + "#sdc_statuses .sdc-status.sdc-fb-ending { animation:sdc-fb-blink 0.9s ease-in-out infinite;"
        + " border-radius:3px; position:relative; }"
        + "#sdc_statuses .sdc-fb-endlabel { position:absolute; left:50%; top:100%;"
        + " transform:translateX(-50%); margin-top:2px; font:bold 9px/1 'DejaVu Sans Mono',monospace;"
        + " color:#ffb040; letter-spacing:0.05em; white-space:nowrap; pointer-events:none; }";
    document.head.appendChild(css);

    var init_time = 0;
    function now() { return kit.now(); }
    function on(k) { return !!api.get(k); }
    function ready() { return now() - init_time > 2500; }
    function esc(s)
    {
        return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
        });
    }
    function cap(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
    var OUTLINE = "text-shadow:0 0 2px #000,0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000;";

    // Banners (level, god, mutation, and those of events.js): one at a time,
    // top of the map. When several things happen at once the next one waits
    // until the one showing has had time to be read. A banner may bring its
    // own: sdcMs (how long it stays), sdcMin (before the next one may replace
    // it), sdcTop (px from the top), sdcShown (called once it is on screen);
    // sdcFixed keeps it at the very top whatever else is up. With sdcStay (ms)
    // it stays until you press a key or click, once that long has passed, so
    // that a key already on its way doesn't wipe it; a click on the banner or
    // Escape puts it away at once, and the ones behind it wait for that.

    var banner_el = null, banner_timer = 0, banner_at = 0;
    var BANNER_MS = 4500, BANNER_MIN_MS = 2000;
    var STAY_MS = 5000;     // the sdcStay of a timed portal, a dangerous enemy, a god
    var waiting = [], wait_timer = 0;

    function place(el)
    {
        var r = kit.view_rect();
        el.style.left = (r.left + r.width / 2) + "px";
        // below an "Identified" banner if one is up
        var ic = document.querySelector("#sdc_identcard .sdc-ic");
        var top = r.top + (el.sdcFixed ? 0 : el.sdcTop || Math.max(12, r.height * 0.06));
        if (ic && !el.sdcFixed) top = Math.max(top, ic.getBoundingClientRect().bottom + 8);
        el.style.top = top + "px";
    }

    function next_banner()
    {
        window.clearTimeout(wait_timer);
        wait_timer = 0;
        if (!waiting.length) return;
        if (staying()) return;      // played_on() calls again
        var left = banner_el && banner_el.parentNode
                   ? banner_at + (banner_el.sdcMin || BANNER_MIN_MS) - now() : 0;
        if (left > 0) wait_timer = window.setTimeout(next_banner, left);
        else
        {
            put_banner(waiting.shift());
            next_banner();
        }
    }

    function staying()
    {
        return banner_el && banner_el.parentNode && banner_el.sdcStay && !banner_el.sdcDone;
    }

    function played_on(at_once)
    {
        if (!staying() || (!at_once && now() - banner_at < banner_el.sdcStay)) return;
        banner_el.sdcDone = true;
        hide_banner(banner_el);
        window.setTimeout(next_banner, 450);
    }
    // the key or click still does what it always does
    window.addEventListener("keydown", function (e) {
        if (e.repeat || /^(Shift|Control|Alt|AltGraph|Meta|CapsLock|Fn|Dead)$/.test(e.key)) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName)) return;
        played_on(e.key === "Escape");
    }, true);
    window.addEventListener("pointerdown", function (e) {
        if (!banner_el || !banner_el.contains(e.target)) played_on(false);
    }, true);

    function show_banner(el)
    {
        waiting.push(el);
        waiting = waiting.slice(-5);
        next_banner();
    }

    function put_banner(el)
    {
        banner_at = now();
        if (banner_el && banner_el.parentNode) banner_el.parentNode.removeChild(banner_el);
        window.clearTimeout(banner_timer);
        el.style.position = "absolute";
        el.style.transform = "translateX(-50%)";
        el.style.pointerEvents = "auto";
        kit.layer("feedback").appendChild(el);
        place(el);
        banner_el = el;
        if (el.sdcShown) el.sdcShown();
        kit.anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
        if (!el.sdcStay)
            banner_timer = window.setTimeout(function () { hide_banner(el); },
                                             el.sdcMs || BANNER_MS);
        el.addEventListener("click", function () {
            window.clearTimeout(banner_timer);
            if (el.parentNode) el.parentNode.removeChild(el);
            next_banner();
        });
    }

    function hide_banner(el)
    {
        if (el === banner_el) window.clearTimeout(banner_timer);
        var a = kit.anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 450 });
        a.onfinish = function () { if (el.parentNode) el.parentNode.removeChild(el); };
    }

    function plain_banner(kind, key, line, extra, stay)
    {
        var c = document.createElement("div");
        c.sdcStay = stay;
        c.className = "sdc-ic sdc-ic-layC";
        c.innerHTML = '<div class="sdc-ic-kind">' + kind + '</div><div class="sdc-ic-key">'
            + key + '</div>' + (line ? '<div class="sdc-ic-fx">' + line + '</div>' : "")
            + (extra || "");
        show_banner(c);
    }

    // 1 Level-ups ----------------------------------------------------------

    function grey(t) { return '<span style="color:#9a9a9a">' + t + '</span>'; }
    function num(t, c) { return '<span style="color:' + c + ';font-weight:bold">' + t + '</span>'; }
    var SEP = '<span style="color:#6a6a6a"> &nbsp;·&nbsp; </span>';
    function signed(n) { return (n >= 0 ? "+" : "") + n; }

    function on_xl(d)
    {
        window.sdc_feedback_last_xl = d;
        if (!on("levelup_banner") || !ready()) return;
        var lay = api.get("levelup_layout") || "E";
        var hpc = "var(--sdc-hp)", mpc = "var(--sdc-mp)";
        var parts = [];
        if (lay === "B")
        {
            var hp1 = player.hp_max, mp1 = player.mp_max;
            if (d.hp) parts.push(grey("HP") + " " + num((hp1 - d.hp) + " → " + hp1, hpc));
            if (d.mp) parts.push(grey("MP") + " " + num((mp1 - d.mp) + " → " + mp1, mpc));
        }
        else if (lay === "D")
        {
            if (d.hp) parts.push(grey("HP") + " " + num(signed(d.hp), hpc));
            if (d.mp) parts.push(grey("MP") + " " + num(signed(d.mp), mpc));
        }
        else
        {
            if (d.hp) parts.push(num(signed(d.hp), hpc) + " " + grey("HP"));
            if (d.mp) parts.push(num(signed(d.mp), mpc) + " " + grey("MP"));
        }
        [["str", "Str"], ["int", "Int"], ["dex", "Dex"]].forEach(function (s) {
            if (d[s[0]])
                parts.push(lay === "E" ? num(signed(d[s[0]]), "#f0f0f0") + " " + grey(s[1])
                                       : grey(s[1]) + " " + num(signed(d[s[0]]), "#f0f0f0"));
        });
        plain_banner(d.back ? "Experience level regained" : "Experience level",
                     "Level " + d.xl, parts.join(SEP));
    }

    // skill gains: toasts under the stats panel
    var toasts = [];
    var SKILL_RE = [
        [/^Your (?:base )?(.+?) skill increases to level (\d+)!/, false],
        [/^Your (?:base )?(.+?) skill gained \d+ levels and is now at level (\d+)!/, false],
        [/^You have mastered (.+?)!/, true]
    ];

    function toast(html, gold, col)
    {
        var pan = document.getElementById("sdc_vitals");
        if (!pan) return;
        var st = document.getElementById("sdc_statuses");
        var pr = pan.getBoundingClientRect();
        var sr = st ? st.getBoundingClientRect() : pr;
        var base = Math.max(pr.bottom, sr.bottom) + 10;
        toasts = toasts.filter(function (t) { return t.parentNode; });
        var el = document.createElement("div");
        el.style.cssText = "position:absolute;left:" + pr.left + "px;top:"
            + (base + toasts.length * 26) + "px;font:bold 13px/1.3 'DejaVu Sans Mono',"
            + "Menlo,monospace;padding:3px 10px 3px 8px;background:rgba(10,12,8,0.86);"
            + "border-left:3px solid " + (col || (gold ? "#ffd84a" : "#8fd16a"))
            + ";color:#e8f6d8;white-space:nowrap;pointer-events:none;";
        el.innerHTML = html;
        kit.layer("feedback").appendChild(el);
        toasts.push(el);
        var a = kit.anim(el, [{ opacity: 0, transform: "translateX(8px)" },
                              { opacity: 1, transform: "none", offset: 0.06 },
                              { opacity: 1, offset: 0.85 }, { opacity: 0 }],
                         { duration: 4500 });
        a.onfinish = function () { if (el.parentNode) el.parentNode.removeChild(el); };
    }

    kit.on_message(function (text) {
        if (!on("levelup_banner") || !ready()) return;
        text = String(text || "");
        SKILL_RE.forEach(function (r) {
            var m = r[0].exec(text);
            if (!m) return;
            if (r[1])
                toast('★ ' + esc(m[1]) + ' <b style="color:#ffd84a">mastered</b>', true);
            else
                toast('▲ ' + esc(m[1]) + ' <b style="color:#bff09a">' + m[2] + '</b>', false);
        });
    });

    // 3 Monster status words ----------------------------------------------

    // enchantment -> [word when it starts, colour]; a status that ends shows
    // "no longer <word>" in grey (only for those with a third entry)
    var ENCH = {
        slow: ["slowed", "#8fb8ff", 1], haste: ["hasted", "#ffb84a", 1],
        might: ["mighty", "#ff8a5a", 0], berserk: ["berserk", "#ff5a4a", 1],
        frenzied: ["frenzied", "#ff5a4a", 1], fear: ["fleeing", "#ffd84a", 1],
        confusion: ["confused", "#d39bff", 1], mad: ["maddened", "#ff7ad0", 1],
        paralysis: ["paralysed", "#7fe0e0", 1], petrifying: ["petrifying", "#c8c8c8", 0],
        petrified: ["petrified", "#c8c8c8", 1], held: ["caught", "#d8b890", 1],
        charm: ["charmed", "#ff9ad8", 1], bribed: ["bribed", "#ffd84a", 1],
        sticky_flame: ["on fire", "#ff8a3a", 0], inner_flame: ["inner flame", "#ff8a3a", 0],
        corona: ["glowing", "#fff0a0", 0], silver_corona: ["glowing", "#e0e8ff", 0],
        silenced: ["silenced", "#a8c8ff", 1], mute: ["muted", "#a8c8ff", 1],
        blind: ["blinded", "#b0b0b0", 1], dazed: ["dazed", "#c0a8e0", 1],
        weak: ["weakened", "#c0c0a0", 1], lowered_wl: ["will lowered", "#ff9ad8", 0],
        antimagic: ["magic drained", "#8fb8ff", 0], frozen: ["frozen", "#a8e8ff", 1],
        sign_of_ruin: ["marked for ruin", "#ff6a6a", 0], vexed: ["vexed", "#d39bff", 1]
    };

    var placed = [];   // [{r, end}] word rects in the last moment

    function on_mstat(d)
    {
        if (!on("status_words") || !ready()) return;
        var e = ENCH[d.e];
        if (!e || (!d.on && !e[2])) return;
        word({ x: d.x, y: d.y }, d.on ? e[0] : "no longer " + e[0],
             d.on ? e[1] : "#9a9a9a", { plain: !d.on });
    }

    // a word above (else below) a tile, left out if there is no room;
    // opt.plain: not bold, opt.css: extra style, opt.ms: how long
    function word(pos, text, col, opt)
    {
        opt = opt || {};
        var ms = opt.ms || 1600;
        var a = kit.anchor_of(pos);
        if (!a) return;
        var t = now();
        placed = placed.filter(function (p) { return p.end > t; });
        var fs = Math.max(10, Math.round(a.cw * 0.24));
        var host = kit.mk(kit.layer("feedback_words"), "");
        var ok = [true, false].some(function (above) {
            var el = kit.mk(host, "left:" + a.x + "px;top:"
                + (above ? a.y - a.ch * 0.82 : a.y + a.ch * 0.5) + "px;"
                + "transform:translateX(-50%);white-space:nowrap;"
                + "font:" + (opt.plain ? "" : "bold ") + fs + "px/1 var(--stat-font,sans-serif);"
                + "letter-spacing:0.04em;color:" + col + ";" + OUTLINE
                + (opt.css || ""));
            el.textContent = text;
            var r = el.getBoundingClientRect();
            var hit = placed.some(function (p) {
                return !(r.right < p.r.left || r.left > p.r.right
                         || r.bottom < p.r.top || r.top > p.r.bottom);
            });
            if (hit) { host.removeChild(el); return false; }
            placed.push({ r: r, end: t + ms });
            return true;
        });
        if (!ok) { host.parentNode.removeChild(host); return; }
        kit.pin(host, pos, { x: 0, y: 0, cw: a.cw, ch: a.ch }, ms + 300);
        host.style.transform = "none";
        // pin() moves the host by the tile's offset; the words were laid
        // out at the tile's current screen position
        host.firstChild.style.left = "0px";
        host.firstChild.style.top = (parseFloat(host.firstChild.style.top) - a.y) + "px";
        host.style.transform = "translate(" + a.x + "px," + a.y + "px)";
        var an = kit.anim(host.firstChild, kit.reduced()
            ? [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
            : [{ opacity: 0, transform: "translateX(-50%) translateY(-3px)" },
               { opacity: 1, transform: "translateX(-50%) translateY(0)", offset: 0.12 },
               { opacity: 1, transform: "translateX(-50%) translateY(0)", offset: 0.8 },
               { opacity: 0, transform: "translateX(-50%) translateY(2px)" }],
            { duration: ms });
        an.onfinish = function () { if (host.parentNode) host.parentNode.removeChild(host); };
    }

    // 4 Buffs ending -------------------------------------------------------

    var expiring = {};     // light -> true
    var warned = {};       // lower-case base light -> warned "is ending"

    function over_player(html, color, ms)
    {
        var p = kit.player_pos();
        var a = p && kit.anchor_of(p);
        if (!a) return;
        var host = kit.mk(kit.layer("feedback"), "");
        var el = kit.mk(host, "left:0;top:" + (-a.ch * 1.05) + "px;transform:translateX(-50%);"
            + "white-space:nowrap;font:bold 12px/1.2 'DejaVu Sans Mono',Menlo,monospace;"
            + "padding:2px 7px;background:rgba(0,0,0,0.75);border-radius:3px;color:" + color);
        el.innerHTML = html;
        kit.pin(host, p, { x: 0, y: 0, cw: a.cw, ch: a.ch }, ms + 300);
        host.style.transform = "translate(" + a.x + "px," + a.y + "px)";
        var an = kit.anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.1 },
                               { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: ms });
        an.onfinish = function () { if (host.parentNode) host.parentNode.removeChild(host); };
    }

    function mark_badges()
    {
        $("#sdc_statuses .sdc-status").each(function () {
            var l = this.getAttribute("data-light");
            var x = !!expiring[l] && on("buff_ending");
            this.classList.toggle("sdc-fb-ending", x);
            if (x && !this.querySelector(".sdc-fb-endlabel"))
                $("<span class='sdc-fb-endlabel'>").text("ending").appendTo(this);
        });
    }

    api.on("hud_update", function (pl) {
        var cur = {};
        (pl && pl.status || []).forEach(function (st) {
            if (st && st.light && /\(expiring\)/.test(st.text || ""))
                cur[st.light] = true;
        });
        if (on("buff_ending") && ready())
            Object.keys(cur).forEach(function (l) {
                if (!expiring[l])
                {
                    over_player(esc(kit.strip(l)) + " is ending", "#ffb040", 2200);
                    warned[kit.base_light(l).toLowerCase()] = true;
                }
            });
        expiring = cur;
        window.setTimeout(mark_badges, 0);
    });

    // only for statuses that warned first: a debuff ending is announced by
    // the splash text ("UNSLOWED"), not twice
    api.on("status_off", function (name) {
        if (!warned[name]) return;
        delete warned[name];
        if (!on("buff_ending") || !ready()) return;
        over_player('<s style="text-decoration-thickness:2px">' + esc(cap(name)) + '</s>',
                    "#a8a8a8", 1800);
    });

    // 7 Item pickups and piles ----------------------------------------------

    var pick = { t: 0, el: null, lines: [] };

    function on_pick(d)
    {
        if (!on("pickup_popup") || !ready()) return;
        var p = kit.player_pos();
        var a = p && kit.anchor_of(p);
        if (!a) return;
        var t = now();
        if (pick.el && pick.el.parentNode && t - pick.t < 700)
            pick.el.parentNode.removeChild(pick.el);
        else
            pick.lines = [];
        pick.lines.push(d);
        pick.lines = pick.lines.slice(-4);
        var host = kit.mk(kit.layer("feedback"), "");
        var fs = Math.max(12, Math.round(a.ch * 0.42));
        var el = kit.mk(host, "left:" + (-a.cw * 4) + "px;width:" + (a.cw * 8) + "px;top:"
            + (-a.ch * (1.0 + 0.55 * pick.lines.length)) + "px;text-align:center;"
            + "font:bold " + fs + "px/1.15 'DejaVu Sans Mono',Menlo,monospace;white-space:nowrap;");
        el.className = "sdc-pick-el";
        el.innerHTML = pick.lines.map(function (l) {
            return '<div class="fg' + (l.col | 0) + '" style="' + OUTLINE + '">+ '
                + esc(l.name) + ' <span style="font-size:' + Math.max(10, Math.round(fs * 0.7))
                + 'px;color:#d8d0e0;font-weight:normal">(' + esc(l.slot) + ')</span></div>';
        }).join("");
        // gold picked up at the same time (goldpop.js): sit above it, or the
        // two overlap and "+N gold" is hidden under the item's name
        var gold = document.querySelector(".sdc-goldpop-el");
        if (gold && gold.offsetHeight)
            el.style.top = (Math.min(parseFloat(el.style.top),
                                     gold.offsetTop - el.offsetHeight - 4)) + "px";
        kit.pin(host, p, { x: 0, y: 0, cw: a.cw, ch: a.ch }, 2400);
        host.style.transform = "translate(" + a.x + "px," + a.y + "px)";
        var an = kit.anim(el, [
            { opacity: 0, transform: "translateY(6px)" },
            { opacity: 1, transform: "translateY(-4px)", offset: 0.12 },
            { opacity: 1, transform: "translateY(-14px)", offset: 0.75 },
            { opacity: 0, transform: "translateY(-22px)" }],
            { duration: kit.reduced() ? 1400 : 2100, easing: "ease-out" });
        an.onfinish = function () { if (host.parentNode) host.parentNode.removeChild(host); };
        pick.t = t;
        pick.el = host;
    }

    // crawl announces the pile before the page has your new position
    function on_here(d)
    {
        window.setTimeout(function () { show_here(d); }, 160);
    }

    function show_here(d)
    {
        if (!on("pickup_popup") || !ready()) return;
        var p = kit.player_pos();
        var a = p && kit.anchor_of(p);
        if (!a) return;
        var host = kit.mk(kit.layer("feedback"), "");
        var el = kit.mk(host, "left:0;top:" + (a.ch * 0.5) + "px;transform:translateX(-50%);"
            + "white-space:nowrap;font:bold 11px/1.2 'DejaVu Sans Mono',Menlo,monospace;"
            + "padding:1px 6px;background:rgba(0,0,0,0.75);border-radius:3px;color:#e6dcc0");
        el.textContent = d.n + " items here";
        kit.pin(host, p, { x: 0, y: 0, cw: a.cw, ch: a.ch }, 2600);
        host.style.transform = "translate(" + a.x + "px," + a.y + "px)";
        var an = kit.anim(el, [{ opacity: 0 }, { opacity: 1, offset: 0.1 },
                               { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 2500 });
        an.onfinish = function () { if (host.parentNode) host.parentNode.removeChild(host); };
    }

    // 9 Gods and mutations ---------------------------------------------------

    var GOD_COL = {
        "Zin": "#e8e8ff", "The Shining One": "#ffe680", "Kikubaaqudgha": "#a080c8",
        "Yredelemnul": "#a8a8a8", "Xom": "#ff70ff", "Vehumet": "#6aa8ff",
        "Okawaru": "#ffd24a", "Makhleb": "#ff4a3a", "Sif Muna": "#6ad8ff",
        "Trog": "#ff6a3c", "Nemelex Xobeh": "#e070e0", "Elyvilon": "#ffffff",
        "Lugonu": "#b050ff", "Beogh": "#ff8a3a", "Jiyva": "#6ae06a",
        "Fedhas": "#8ad04a", "Cheibriados": "#c8a878", "Ashenzari": "#8ab8d0",
        "Dithmenos": "#9a9ab8", "Gozag": "#ffd700", "Qazlal": "#d0a060",
        "Ru": "#d09070", "Uskayaw": "#ff70a0", "Hepliaklqana": "#70c0ff",
        "Wu Jian": "#ff9a4a", "Ignis": "#ff7a1a"
    };

    function deep(hex)
    {
        var n = parseInt(hex.slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) {
            return Math.round(v * 0.42);
        }).join(",");
    }

    function on_god(d)
    {
        window.sdc_feedback_last_god = d;
        if (on("god_banner") && ready()) god_banner(d);
    }

    // d: god, powers (lines under the name); rank (piety, or none to leave
    // it out), kind (the line over the name), sour (a red ground: bad news),
    // mood ("wrath" or "penance"). godcard.js shows it; this one is for
    // windows too small for that.
    var god_card = null;
    function god_banner(d)
    {
        d.god = cap(d.god);     // "the Shining One"
        if (god_card && god_card(d)) return;
        var col = GOD_COL[d.god] || "#ffe28a", ground = d.sour ? "#c02818" : col;
        var c = document.createElement("div");
        c.style.cssText = "display:flex;align-items:center;gap:16px;padding:10px 90px 10px 70px;"
            + "white-space:nowrap;background:radial-gradient(ellipse at 30% 50%, rgba("
            + deep(ground) + ",0.95) 0%, rgba(" + deep(ground) + ",0.75) 35%, rgba(8,6,6,0.85) 65%,"
            + " rgba(8,6,6,0) 100%);";
        var cv = document.createElement("canvas");
        cv.width = cv.height = 72;
        cv.style.cssText = "image-rendering:pixelated;filter:drop-shadow(0 0 10px " + col + ");";
        c.appendChild(cv);
        altar_tile.load(d.god, function (put) { put(cv.getContext("2d"), 72 / 32); },
                        function () { cv.style.display = "none"; });
        var pips = "";
        for (var i = 0; d.rank != null && i < 6; i++)
            pips += '<span style="color:' + (i < d.rank ? col : "rgba(255,255,255,0.18)")
                + ';margin-right:3px">▲</span>';
        var t = document.createElement("div");
        t.innerHTML = '<div style="font:11px/1.2 \'DejaVu Sans Mono\',monospace;letter-spacing:0.25em;'
            + 'color:#e8d8c8;text-transform:uppercase">' + esc(d.kind || "is pleased with you") + '</div>'
            + '<div style="font:bold 34px/1.05 Georgia,\'Times New Roman\',serif;letter-spacing:0.12em;'
            + 'color:' + col + ';text-shadow:0 0 3px #000,0 0 18px ' + col + '">'
            + esc(d.god).toUpperCase() + '</div>'
            + (pips ? '<div style="font-size:15px;margin:2px 0 3px">' + pips + '</div>'
                    : '<div style="height:5px"></div>')
            + (d.powers && d.powers.length
               ? '<div style="font:13px/1.3 \'DejaVu Sans Mono\',monospace;color:#f4e4d8">'
                 + d.powers.map(esc).join("<br>") + '</div>' : "");
        c.appendChild(t);
        c.sdcStay = STAY_MS;
        show_banner(c);
    }

    function on_mut(d)
    {
        if (!on("god_banner") || !ready()) return;
        var name = cap(d.name) + (d.lvl > 1 ? " " + d.lvl : "");
        plain_banner(d.bad ? '<span style="color:#ff8a7a">Mutation</span>' : "Mutation",
                     esc(name), esc(d.text));
    }

    try {
        comm.register_handlers({ sdc_xl: on_xl, sdc_mstat: on_mstat, sdc_pick: on_pick,
                                 sdc_here: on_here, sdc_god: on_god, sdc_mut: on_mut });
    }
    catch (err) { api.warn("feedback handlers", err); }

    api.on("game_init", function () {
        init_time = now();
        expiring = {};
        warned = {};
        placed = [];
        toasts = [];
        waiting = [];
        window.clearTimeout(wait_timer);
        wait_timer = 0;
    });

    window.sdc_feedback_test = function (kind) {
        var was = init_time;
        init_time = -1e9;
        var p = kit.player_pos();
        if (kind === "xl") on_xl({ xl: 7, hp: 7, mp: 2, str: 0, int: 0, dex: 1 });
        if (kind === "skill") { toast('▲ Long Blades <b style="color:#bff09a">8</b>'); }
        if (kind === "mstat") kit.monsters().forEach(function (m, i) {
            on_mstat({ x: m.x, y: m.y, e: ["slow", "confusion", "fear", "paralysis"][i % 4], on: true });
        });
        if (kind === "pick") on_pick({ name: "2 potions of curing", slot: "q", col: 13 });
        if (kind === "here") on_here({ n: 3 });
        if (kind === "god") on_god({ god: "Trog", rank: 4, powers: ["You can now call upon Trog to send allies."] });
        if (kind === "mut") on_mut({ name: "horns", lvl: 1, text: "A pair of horns grows on your head.", bad: false });
        init_time = was;
    };

    // for events.js, so that both share one banner place and keep their
    // words apart
    return { ready: ready, banner: plain_banner, show_banner: show_banner,
             hide_banner: hide_banner,
             STAY_MS: STAY_MS, god_banner: god_banner, god_card: function (f) { god_card = f; },
             god_names: Object.keys(GOD_COL), word: word,
             over_player: over_player, toast: toast, esc: esc, cap: cap,
             OUTLINE: OUTLINE };
});
