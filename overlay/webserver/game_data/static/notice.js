// "Noticed you" marker (as Cogmind's): a red "!" at the top-right corner of
// every hostile monster in view that is awake and aware of you. It pops in
// with a flash the moment a monster notices you (or comes into view already
// hunting). Unaware monsters keep crawl's own icons (the eye for
// "unaware", the dagger for asleep / stabbable) and get no marker.
//   aware = hostile (no PET / GD_NEUTRAL / NEUTRAL fg flag), not STAB,
//           MAY_STAB or PARALYSED, and not firewood (typedata.no_exp:
//           plants, fungi, statues)
// Option notice_marker. Layer: #sdc_notice (fxkit layer, below the HUD).
define(["jquery", "./sdc_api", "./enums", "./map_knowledge",
        "./dungeon_renderer", "./fxkit"],
function ($, api, enums, map_knowledge, dungeon_renderer, kit) {
    "use strict";

    api.register_option({ key: "notice_marker",
                          label: "Mark monsters that noticed you",
                          default: true,
                          choices: [[true, "On"], [false, "Off"]] });

    var marks = {};        // key -> {el, seen}
    var known = {};        // key -> true while the monster stays aware
    var grace_until = 0;   // no pop for monsters already aware at game start

    function flags(t)
    {
        try { return t && enums.prepare_fg_flags
                     ? enums.prepare_fg_flags(t.fg) : null; }
        catch (e) { return null; }
    }

    function aware_monsters()
    {
        var out = [], dr = dungeon_renderer;
        if (!dr || !dr.view || !dr.cols) return out;
        for (var y = dr.view.y; y < dr.view.y + dr.rows; y++)
            for (var x = dr.view.x; x < dr.view.x + dr.cols; x++)
            {
                var mc = map_knowledge.get(x, y);
                if (!mc || !mc.mon || !mc.mon.name) continue;
                var f = flags(mc.t);
                if (!f || f.PET || f.GD_NEUTRAL || f.NEUTRAL || f.STAB
                    || f.MAY_STAB || f.PARALYSED)
                    continue;
                if (mc.mon.typedata && mc.mon.typedata.no_exp) continue;
                out.push({ key: mc.mon.id ? "i" + mc.mon.id : "p" + x + "," + y,
                           x: x, y: y });
            }
        return out;
    }

    function clear()
    {
        Object.keys(marks).forEach(function (k) {
            var el = marks[k].el;
            if (el.parentNode) el.parentNode.removeChild(el);
        });
        marks = {};
    }

    function update()
    {
        if (!api.get("notice_marker"))
        {
            if (Object.keys(marks).length) clear();
            known = {};
            return;
        }
        var list = aware_monsters(), seen = {}, t = kit.now();
        var layer = kit.layer("notice");
        layer.style.zIndex = "3";     // under the combat numbers (4)
        list.forEach(function (m) {
            seen[m.key] = true;
            var a = kit.anchor_of(m);
            var mk = marks[m.key];
            if (!mk)
            {
                var el = document.createElement("div");
                el.className = "sdc-notice";
                el.textContent = "!";
                layer.appendChild(el);
                mk = marks[m.key] = { el: el };
                if (!known[m.key] && t > grace_until && !kit.reduced()
                    && el.animate)
                {
                    el.classList.add("sdc-notice-new");
                    el.animate([{ transform: "scale(2.6)", opacity: 0 },
                                { transform: "scale(0.85)", opacity: 1,
                                  offset: 0.35 },
                                { transform: "scale(1.15)", offset: 0.6 },
                                { transform: "scale(1)", opacity: 1 }],
                               { duration: 420, easing: "ease-out" });
                }
            }
            known[m.key] = true;
            if (!a) { mk.el.style.display = "none"; return; }
            var fs = Math.max(11, Math.round(a.cw * 0.42));
            mk.el.style.display = "";
            mk.el.style.fontSize = fs + "px";
            mk.el.style.left = (a.x + a.cw * 0.3) + "px";
            mk.el.style.top = (a.y - a.ch * 0.5) + "px";
        });
        Object.keys(marks).forEach(function (k) {
            if (seen[k]) return;
            var el = marks[k].el;
            if (el.parentNode) el.parentNode.removeChild(el);
            delete marks[k];
        });
        // a monster that drops out of sight and comes back aware pops again
        Object.keys(known).forEach(function (k) {
            if (!seen[k]) delete known[k];
        });
    }

    api.on("frame", function () {
        try { update(); }
        catch (e) { api.warn("notice marker", e); }
    });
    api.on("game_init", function () {
        clear();
        known = {};
        grace_until = kit.now() + 1500;
    });
    api.on("game_cleanup", function () {
        clear();
        known = {};
    });

    return {};
});
