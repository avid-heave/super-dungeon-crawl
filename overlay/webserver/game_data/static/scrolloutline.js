// Scroll outlines (session 07, the owner chose mockup C, with fainter
// monster marks): after reading a scroll with an effect on the map, the
// patched crawl sends "sdc_scroll" (item-use.cc _sdc_scroll_after):
//   kind  fear / immolation / vulnerability / torment / silence / noise /
//         fog / poison / summoning / butterflies / frog
//   px,py your position; area, hit, un: flat x,y lists (page numbering) of
//         the cells covered; hit / un: x,y,client id triples of the
//         monsters affected and of the hostile monsters in reach that were
//         not. Marks follow their monster (fear makes them run at once),
//         staying where it was last seen when it leaves view.
// Drawn: the area faintly tinted with a dashed edge, thin corner brackets on
// each monster affected (dotted grey on the unaffected), and one label with
// the scroll's name and a count ("Scroll of fear · 5 scared, 1 unaffected").
// Everything is pinned to its tiles and fades after SHOW_MS.
// Option scroll_outline. Layer: #sdc_scrolloutline.
// Debug: window.sdc_scroll_test(kind) fakes one around you.
define(["jquery", "./sdc_api", "./fxkit", "./map_knowledge",
        "./dungeon_renderer", "comm"],
function ($, api, kit, mk, dr, comm) {
    "use strict";

    api.register_option({ key: "scroll_outline",
                          label: "Show what a scroll affected",
                          default: true,
                          choices: [[true, "On"], [false, "Off"]] });

    var SHOW_MS = 3500, FADE_MS = 700;

    // colour, label, word for affected, word for unaffected
    var KIND = {
        fear:          ["192,124,255", "Scroll of fear", "scared", "unaffected"],
        immolation:    ["255,120,50", "Scroll of immolation", "set alight", "unaffected"],
        vulnerability: ["255,120,190", "Scroll of vulnerability", "weakened", "unaffected"],
        torment:       ["220,60,70", "Scroll of torment", "hurt", "unhurt"],
        silence:       ["150,200,255", "Scroll of silence", "silenced", ""],
        noise:         ["255,190,80", "Scroll of noise", "woke up", ""],
        fog:           ["190,190,200", "Scroll of fog", "", ""],
        poison:        ["120,220,90", "Scroll of poison", "in poison", ""],
        summoning:     ["90,220,200", "Scroll of summoning", "summoned", ""],
        butterflies:   ["90,220,200", "Scroll of butterflies", "appeared", ""],
        frog:          ["90,220,200", "Scroll of frog", "appeared", ""]
    };

    var current = null, marks = [], raf = 0;

    function cells(flat)
    {
        var out = [];
        for (var i = 0; flat && i + 1 < flat.length; i += 2)
            out.push({ x: flat[i], y: flat[i + 1] });
        return out;
    }

    function cells3(flat)
    {
        var out = [];
        for (var i = 0; flat && i + 2 < flat.length; i += 3)
            out.push({ x: flat[i], y: flat[i + 1], id: flat[i + 2] });
        return out;
    }

    function find_ids(want)
    {
        var at = {};
        if (!dr || !dr.view) return at;
        for (var y = dr.view.y; y < dr.view.y + dr.rows; y++)
            for (var x = dr.view.x; x < dr.view.x + dr.cols; x++)
            {
                var c = mk.get(x, y);
                if (c && c.mon && c.mon.id && want[c.mon.id])
                    at[c.mon.id] = { x: x, y: y };
            }
        return at;
    }

    function tick()
    {
        marks = marks.filter(function (m) { return m.el.parentNode; });
        if (!marks.length) { raf = 0; return; }
        var want = {};
        marks.forEach(function (m) { if (m.id) want[m.id] = 1; });
        var at = find_ids(want);
        marks.forEach(function (m) {
            if (at[m.id]) m.pos = at[m.id];
            var a = kit.anchor_of(m.pos);
            if (!a) { m.el.style.visibility = "hidden"; return; }
            m.el.style.visibility = "";
            m.el.style.left = (a.x - a.cw / 2).toFixed(1) + "px";
            m.el.style.top = (a.y - a.ch / 2).toFixed(1) + "px";
            m.el.style.width = a.cw.toFixed(1) + "px";
            m.el.style.height = a.ch.toFixed(1) + "px";
        });
        raf = window.requestAnimationFrame(tick);
    }

    function corner(X, Y)
    {
        var p = kit.view_uv({ x: X - 0.5, y: Y - 0.5 });
        return p ? kit.client_of(p.u, p.v, p.r, p.cw, p.ch) : null;
    }

    function pt(a) { return a.x.toFixed(1) + " " + a.y.toFixed(1); }

    function area_svg(host, list, col)
    {
        if (!list.length) return null;
        var set = {}, fill = "", edge = "";
        list.forEach(function (c) { set[c.x + "," + c.y] = 1; });
        var top = 1e9, bot = -1e9, minx = 1e9, maxx = -1e9;
        list.forEach(function (c) {
            var a = corner(c.x, c.y), b = corner(c.x + 1, c.y),
                d = corner(c.x + 1, c.y + 1), e = corner(c.x, c.y + 1);
            if (!a || !b || !d || !e) return;
            top = Math.min(top, a.y);
            bot = Math.max(bot, d.y);
            minx = Math.min(minx, a.x);
            maxx = Math.max(maxx, b.x);
            fill += "M" + pt(a) + "L" + pt(b) + "L" + pt(d) + "L" + pt(e) + "Z";
            if (!set[c.x + "," + (c.y - 1)]) edge += "M" + pt(a) + "L" + pt(b);
            if (!set[(c.x + 1) + "," + c.y]) edge += "M" + pt(b) + "L" + pt(d);
            if (!set[c.x + "," + (c.y + 1)]) edge += "M" + pt(d) + "L" + pt(e);
            if (!set[(c.x - 1) + "," + c.y]) edge += "M" + pt(e) + "L" + pt(a);
        });
        var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        s.setAttribute("style", "position:absolute;left:0;top:0;width:1px;"
                       + "height:1px;overflow:visible");
        s.innerHTML = '<path d="' + fill + '" fill="rgba(' + col + ',0.08)"/>'
            + '<path d="' + edge + '" stroke="rgba(' + col + ',0.55)" '
            + 'stroke-width="1.5" stroke-dasharray="4 4" fill="none"/>';
        host.appendChild(s);
        return top < 1e9 ? { top: top, bot: bot, mid: (minx + maxx) / 2 } : null;
    }

    function mark(layer, c, col, dim)
    {
        var rgb = dim ? "170,170,170" : col, al = dim ? 0.45 : 0.7;
        var box = kit.mk(layer, "");
        var br = "position:absolute;width:22%;height:22%;min-width:4px;"
            + "min-height:4px;border-color:rgba(" + rgb + "," + al
            + ");border-style:" + (dim ? "dotted" : "solid") + ";";
        box.innerHTML =
            '<div style="' + br + 'left:0;top:0;border-width:1.5px 0 0 1.5px"></div>'
          + '<div style="' + br + 'right:0;top:0;border-width:1.5px 1.5px 0 0"></div>'
          + '<div style="' + br + 'left:0;bottom:0;border-width:0 0 1.5px 1.5px"></div>'
          + '<div style="' + br + 'right:0;bottom:0;border-width:0 1.5px 1.5px 0"></div>';
        marks.push({ el: box, id: c.id, pos: { x: c.x, y: c.y } });
    }

    function label(host, at, col, html, below)
    {
        var el = kit.mk(host, "left:" + at.x + "px;top:"
            + (below ? at.y + 4 : at.y - 4) + "px;transform:translate(-50%,"
            + (below ? "0" : "-100%") + ");padding:3px 9px;"
            + "border-radius:3px;background:rgba(10,8,16,0.85);"
            + "border:1px solid rgba(" + col + ",0.8);"
            + "font:bold 12px/1.2 'DejaVu Sans Mono',Menlo,monospace;"
            + "color:rgb(" + col + ");white-space:nowrap;"
            + "box-shadow:0 0 8px rgba(" + col + ",0.35)");
        el.innerHTML = html;
    }

    function show(m)
    {
        var k = KIND[m.kind];
        if (!k || !api.get("scroll_outline")) return;
        var me = { x: m.px, y: m.py };
        var a0 = kit.anchor_of(me);
        if (!a0) return;
        drop(current);
        var host = kit.mk(kit.layer("scrolloutline"), "");
        current = host;
        var col = k[0];
        var area = cells(m.area), hit = cells3(m.hit), un = cells3(m.un);
        var top = area_svg(host, area, col);
        var ml = kit.mk(kit.layer("scrolloutline"), "");
        host.sdc_marks = ml;
        hit.forEach(function (c) { mark(ml, c, col, false); });
        un.forEach(function (c) { mark(ml, c, col, true); });
        if (!raf) raf = window.requestAnimationFrame(tick);

        var parts = [];
        if (k[2] && hit.length)
            parts.push(hit.length + " " + k[2]);
        if (k[3] && un.length)
            parts.push(un.length + " " + k[3]);
        var text = k[1] + (parts.length
            ? ' <span style="color:#ddd;font-weight:normal">· '
              + parts.join(", ") + '</span>' : "");
        // above the area; under it when the area reaches the top of the
        // map (the "Identified" banner shows there); two tiles above you
        // when there is no area
        var vr = kit.view_rect(), below = false;
        var at = { x: a0.x, y: a0.y - a0.ch * 1.5 };
        if (top && top.top - 30 > vr.top + 110)
            at = { x: top.mid, y: top.top };
        else if (top && top.bot + 30 < vr.top + vr.height)
            at = { x: top.mid, y: top.bot }, below = true;
        label(host, at, col, text, below);

        kit.pin(host, me, { x: a0.x, y: a0.y, cw: a0.cw, ch: a0.ch },
                SHOW_MS + FADE_MS + 200);
        var fade = [
            { opacity: 0 }, { opacity: 1, offset: 0.06 },
            { opacity: 1, offset: SHOW_MS / (SHOW_MS + FADE_MS) },
            { opacity: 0 }];
        var opt = { duration: SHOW_MS + FADE_MS, easing: "linear" };
        kit.anim(ml, fade, opt);
        var an = kit.anim(host, fade, opt);
        an.onfinish = function () { drop(host); };
    }

    try { comm.register_handlers({ sdc_scroll: show }); }
    catch (err) { api.warn("sdc_scroll handler", err); }

    function drop(h)
    {
        if (!h) return;
        if (h.parentNode) h.parentNode.removeChild(h);
        if (h.sdc_marks && h.sdc_marks.parentNode)
            h.sdc_marks.parentNode.removeChild(h.sdc_marks);
    }

    api.on("game_init", function () { drop(current); current = null; });

    window.sdc_scroll_test = function (kind) {
        var p = kit.player_pos(), area = [], hit = [], un = [];
        for (var dy = -4; dy <= 4; dy++)
            for (var dx = -4; dx <= 4; dx++)
                if (dx * dx + dy * dy <= 17)
                    area.push(p.x + dx, p.y + dy);
        kit.monsters().forEach(function (mo, i) {
            if (mo.x == p.x && mo.y == p.y) return;
            (i % 4 == 3 ? un : hit).push(mo.x, mo.y, 0);
        });
        show({ kind: kind || "fear", px: p.x, py: p.y,
               area: area, hit: hit, un: un });
    };

    return {};
});
