// Spell plate (session 08): while you aim a spell, show which spell it is,
// with the game's own spell icon. Three looks were mocked up; the owner chose
// the banner (A) as the default and asked for the tag at the target (B) as a
// choice. Option spell_plate: "plate" / "cursor" / "off". The cast bar (C) is
// kept: the unlisted setting spell_plate_layout = "bar".
//   plate  - (A, default) a banner at the top of the map: big icon, name,
//            schools, MP / fail / range / power
//   cursor - (B) a small tag beside the target square (follows it) and the
//            icon over your head
//   bar    - (C) a cast bar above the quick-use bar, with the MP it will cost
//            blinking on the MP bar
// Data: the patched crawl's "sdc_cast" (spl-cast.cc, while the direction
// chooser runs; on:false when aiming ends) and "sdc_aim" (directn.cc, the
// target square as it moves). Debug: window.sdc_spell_test().
define(["jquery", "./sdc_api", "./fxkit", "./player", "comm", "require"],
function ($, api, kit, player, comm, req) {
    "use strict";

    api.register_option({ key: "spell_plate",
                          label: "Show the spell you are aiming",
                          choices: [["plate", "Banner at the top"],
                                    ["cursor", "Tag at the target"],
                                    ["off", "Off"]],
                          default: "plate" });

    // one colour per school (the name takes the first one other than Conjuration)
    var SCHOOL = {
        "Conjuration": "#ff6fae", "Hexes": "#c08cff", "Summoning": "#5fe0c0",
        "Necromancy": "#b9a6d8", "Translocation": "#f28cff", "Fire": "#ff8a3a",
        "Ice": "#8fdcff", "Air": "#e8f07a", "Earth": "#d0a060",
        "Alchemy": "#8be05a", "Forgecraft": "#ffb060"
    };

    var css = document.createElement("style");
    css.textContent =
        ".sdc-sp { position:fixed; z-index:60; pointer-events:none;"
        + " font-family:'DejaVu Sans Mono',Menlo,monospace; color:#eee; }"
        + ".sdc-sp canvas { image-rendering:pixelated; display:block; }"
        + ".sdc-sp-chip { display:inline-block; font-size:10px; letter-spacing:0.08em;"
        + " padding:1px 6px; margin-right:4px; border-radius:8px; border:1px solid currentColor; }"
        + "@keyframes sdc-sp-cost { 0%,100% { opacity:1; } 50% { opacity:0.25; } }"
        + "@keyframes sdc-sp-pulse { 0%,100% { box-shadow:0 0 6px 1px var(--c); }"
        + " 50% { box-shadow:0 0 14px 3px var(--c); } }";
    document.head.appendChild(css);

    var cur = null, els = [], raf = 0, gui = null, gui_img = null;
    var cost_css = document.createElement("style");
    document.head.appendChild(cost_css);

    function esc(s)
    {
        return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
        });
    }

    function fail_col(f)
    {
        return f <= 5 ? "#7fe07f" : f <= 20 ? "#e8e070" : f <= 50 ? "#ffa040" : "#ff6050";
    }

    function schools(d) { return String(d.schools || "").split("/").filter(Boolean); }
    // Conjuration is shared by most attack spells: colour by the other school
    function main_col(d)
    {
        var l = schools(d), o = l.filter(function (s) { return s !== "Conjuration"; });
        return SCHOOL[o[0] || l[0]] || "#ffe28a";
    }

    // the game's own 32x32 spell icon, scaled by whole pixels
    function icon(d, size)
    {
        var cv = document.createElement("canvas");
        cv.width = cv.height = size;
        function draw()
        {
            var info = gui.get_tile_info(d.tile);
            var x = cv.getContext("2d");
            x.imageSmoothingEnabled = false;
            var k = size / 32;
            x.drawImage(gui_img, info.sx, info.sy, info.ex - info.sx, info.ey - info.sy,
                        info.ox * k, info.oy * k, (info.ex - info.sx) * k,
                        (info.ey - info.sy) * k);
        }
        if (gui && gui_img && gui_img.complete) draw();
        else req(["./tileinfo-gui"], function (g) {
            gui = g;
            if (!gui_img)
            {
                gui_img = new Image();
                var known = document.querySelector("img[src*='gui.png']");
                gui_img.src = known ? known.src : req.toUrl("./gui.png");
            }
            if (gui_img.complete) draw();
            else gui_img.addEventListener("load", draw);
        });
        return cv;
    }

    function stats_line(d, sep)
    {
        return '<span style="color:var(--sdc-mp,#6aa8ff);font-weight:bold">' + d.mp + '</span> MP'
            + sep + '<span style="color:' + fail_col(d.fail) + ';font-weight:bold">'
            + d.fail + '%</span> fail'
            + (d.range > 0 ? sep + 'range ' + d.range : '')
            + (d.powmax > 0 ? sep + 'power ' + Math.min(100, Math.round(d.pow * 100 / d.powmax)) + '%' : '');
    }

    function map_rect()
    {
        var c = document.getElementById("dungeon");
        return c ? c.getBoundingClientRect() : null;
    }

    function add(el) { document.body.appendChild(el); els.push(el); return el; }

    function clear()
    {
        els.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
        els = [];
        cost_css.textContent = "";
        aim = null;
        if (raf) window.cancelAnimationFrame(raf);
        raf = 0;
    }

    // A: banner at the top of the map --------------------------------------
    function show_plate(d)
    {
        var r = map_rect(); if (!r) return;
        var col = main_col(d);
        var el = add(document.createElement("div"));
        el.className = "sdc-sp";
        el.style.cssText += "left:" + (r.left + r.width / 2) + "px;top:" + (r.top + 14)
            + "px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;"
            + "padding:8px 22px 8px 10px;background:rgba(10,8,14,0.88);border:1px solid "
            + col + ";border-radius:4px;box-shadow:0 0 18px rgba(0,0,0,0.7);white-space:nowrap;";
        var ic = icon(d, 64);
        ic.style.cssText += "border:1px solid rgba(255,255,255,0.15);filter:drop-shadow(0 0 8px " + col + ");";
        el.appendChild(ic);
        var t = document.createElement("div");
        t.innerHTML = '<div style="font-size:10px;letter-spacing:0.3em;color:#9a9aa8">AIMING</div>'
            + '<div style="font-size:24px;font-weight:bold;color:' + col
            + ';text-shadow:0 0 10px ' + col + '80;margin:1px 0 4px">' + esc(d.name) + '</div>'
            + '<div style="margin-bottom:4px">' + schools(d).map(function (s) {
                return '<span class="sdc-sp-chip" style="color:' + (SCHOOL[s] || "#ccc") + '">'
                    + esc(s) + '</span>'; }).join("") + '</div>'
            + '<div style="font-size:13px;color:#cfcfd8">' + stats_line(d, ' <span style="color:#555">·</span> ')
            + '</div>'
            + '<div style="font-size:11px;color:#777;margin-top:3px">Enter or . to cast · Esc to cancel</div>';
        el.appendChild(t);
        kit.anim(el, [{ opacity: 0, transform: "translateX(-50%) translateY(-6px)" },
                      { opacity: 1, transform: "translateX(-50%)" }], { duration: 160 });
    }

    // B: tag at the targeting cursor + icon over you ------------------------
    function show_cursor(d)
    {
        var col = main_col(d);
        var tag = add(document.createElement("div"));
        tag.className = "sdc-sp";
        tag.style.cssText += "display:flex;align-items:center;gap:6px;padding:3px 8px 3px 3px;"
            + "background:rgba(8,8,12,0.85);border-left:3px solid " + col
            + ";border-radius:2px;white-space:nowrap;font-size:12px;";
        tag.appendChild(icon(d, 32));
        var t = document.createElement("div");
        t.innerHTML = '<div style="font-weight:bold;color:' + col + '">' + esc(d.name) + '</div>'
            + '<div style="font-size:11px;color:#bbb">' + stats_line(d, ' · ') + '</div>';
        tag.appendChild(t);

        var over = add(document.createElement("div"));
        over.className = "sdc-sp";
        var oi = icon(d, 32);
        oi.style.cssText += "border-radius:50%;--c:" + col + ";animation:sdc-sp-pulse 1.2s ease-in-out infinite;"
            + "border:1px solid " + col + ";background:rgba(0,0,0,0.6);";
        over.appendChild(oi);

        function tick()
        {
            var p = player.pos && anchor(player.pos);
            if (p) { over.style.left = (p.x - 16) + "px"; over.style.top = (p.y - p.ch * 0.5 - 40) + "px"; }
            var a = aim && anchor(aim);
            if (a)
            {
                tag.style.visibility = "";
                tag.style.left = (a.x + a.cw * 0.6) + "px";
                tag.style.top = (a.y - a.ch * 0.5 - 4) + "px";
            }
            else if (p)
            {
                tag.style.left = (p.x + p.cw * 0.6) + "px";
                tag.style.top = (p.y - p.ch * 0.5 - 4) + "px";
            }
            raf = window.requestAnimationFrame(tick);
        }
        tick();
    }

    // the targeting cursor, from the patched crawl's "sdc_aim" (directn.cc)
    var aim = null;

    function anchor(pos) { return kit.anchor_of({ x: pos.x, y: pos.y }); }

    // C: cast bar above the quick-use bar + MP cost on the MP bar -----------
    function show_bar(d)
    {
        var r = map_rect(); if (!r) return;
        var col = main_col(d);
        var qb = document.querySelector("#sdc_quickbar, .sdc-quickbar");
        var qr = qb && qb.getBoundingClientRect();
        var bottom = qr && qr.height ? qr.top - 10 : r.bottom - 90;
        var el = add(document.createElement("div"));
        el.className = "sdc-sp";
        el.style.cssText += "left:" + (r.left + r.width / 2) + "px;top:" + bottom
            + "px;transform:translate(-50%,-100%);display:flex;align-items:center;gap:10px;"
            + "padding:5px 14px 5px 5px;background:linear-gradient(rgba(30,24,16,0.95),rgba(14,12,8,0.95));"
            + "border:1px solid #8a6a30;border-radius:3px;white-space:nowrap;";
        var slot = document.createElement("div");
        slot.style.cssText = "--c:" + col + ";padding:3px;border:1px solid " + col
            + ";border-radius:2px;background:#000;animation:sdc-sp-pulse 1.2s ease-in-out infinite;";
        slot.appendChild(icon(d, 48));
        el.appendChild(slot);
        var ok = Math.max(0, 100 - d.fail);
        var t = document.createElement("div");
        t.innerHTML = '<div style="font-size:15px;font-weight:bold;color:' + col + '">' + esc(d.name)
            + ' <span style="font-size:11px;font-weight:normal;color:#9a9a9a">' + esc(schools(d).join(" · "))
            + '</span></div>'
            + '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;font-size:11px;color:#bbb">'
            + '<div style="width:150px;height:7px;background:#3a1210;border:1px solid #555;position:relative">'
            + '<div style="position:absolute;left:0;top:0;bottom:0;width:' + ok + '%;background:'
            + fail_col(d.fail) + '"></div></div>'
            + '<span><b style="color:' + fail_col(d.fail) + '">' + ok + '%</b> to cast</span>'
            + '<span style="color:var(--sdc-mp,#6aa8ff)"><b>−' + d.mp + '</b> MP</span>'
            + (d.range > 0 ? '<span>range ' + d.range + '</span>' : '') + '</div>';
        el.appendChild(t);
        kit.anim(el, [{ opacity: 0, transform: "translate(-50%,-90%)" },
                      { opacity: 1, transform: "translate(-50%,-100%)" }], { duration: 160 });
        mark_cost(d.mp);
    }

    // blink the MP cells that this cast will empty
    function mark_cost(mp)
    {
        var $c = $("#sdc_vitals .sdc-mp .sdc-c");
        var n = $c.length, max = player.mp_max || 0, now = player.mp || 0;
        if (!n || !max) return;
        function cells(x)
        {
            if (x <= 0) return 0;
            if (x >= max) return n;
            return Math.max(1, Math.min(n - 1, Math.round(x / max * n)));
        }
        var a = cells(Math.max(0, now - mp)), b = cells(now);
        if (a === b && b > 0) a = b - 1;
        // a rule, not a class: bars.js repaints the cells' classes
        cost_css.textContent = "#sdc_vitals .sdc-mp .sdc-track > .sdc-c:nth-child(n+" + (a + 1)
            + "):nth-child(-n+" + b + ") { animation:sdc-sp-cost 0.8s ease-in-out infinite;"
            + " color:#fff !important; text-shadow:0 0 6px var(--sdc-mp); }";
    }

    function on_cast(d)
    {
        clear();
        window.sdc_spell_last = d;
        var mode = api.get("spell_plate");
        if (!d.on || mode === "off") { cur = null; return; }
        if (api.get("spell_plate_layout") === "bar") mode = "bar";
        cur = d;
        if (mode === "cursor") show_cursor(d);
        else if (mode === "bar") show_bar(d);
        else show_plate(d);
    }

    try {
        comm.register_handlers({ sdc_cast: on_cast,
                                 sdc_aim: function (d) { aim = { x: d.x, y: d.y }; } });
    } catch (e) {}
    $(document).bind("game_init", function () { clear(); cur = null; });

    window.sdc_spell_test = function (d)
    {
        on_cast($.extend({ on: true, name: "Magic Dart", tile: 0, schools: "Conjuration",
                           mp: 1, fail: 3, risk: "safe", range: 4, pow: 20, powmax: 25 }, d || {}));
    };

    return { icon: icon, colour: main_col };     // also used by events.js
});
