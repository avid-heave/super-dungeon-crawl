// Monster hover card (as Caves of Qud's look card and Cogmind's scan
// window): hovering a monster shows, in the stock tooltip,
//   name                                    threat (Trivial .. Nasty)
//   health word  ·  awareness (Hunting you / Unaware / Asleep / Ally ...)
//   You hit 72%  ·  It hits you 41%
//   (the stock "Left click: select target / Right click: describe" lines)
// Hit chances come from the patched server's player field "sdc_hit"
// ("client_id:yours:theirs;", tileweb.cc _sdc_hit_chances), the same
// numbers as the describe screen; health and awareness from the tile's
// fg flags, threat from mon.threat. Option hover_card.
define(["jquery", "./sdc_api", "./player", "./map_knowledge", "./enums"],
function ($, api, player, map_knowledge, enums) {
    "use strict";

    api.register_option({ key: "hover_card", label: "Monster hover card",
                          default: true });

    var THREAT = ["Trivial", "Easy", "Tough", "Nasty"];
    var HEALTH = [[ "MDAM_ADEAD", "Almost dead", 5 ],
                  [ "MDAM_SEV", "Severely wounded", 4 ],
                  [ "MDAM_HEAVY", "Heavily wounded", 3 ],
                  [ "MDAM_MOD", "Moderately wounded", 2 ],
                  [ "MDAM_LIGHT", "Lightly wounded", 1 ]];

    function esc(s)
    {
        return String(s).replace(/[&<>"]/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c];
        });
    }

    function hit_chances(id)
    {
        var s = player.sdc_hit;
        if (!s || !id) return null;
        var m = new RegExp("(?:^|;)" + id + ":(-?\\d+):(-?\\d+);").exec(s);
        return m ? { you: +m[1], them: +m[2] } : null;
    }

    function flags(t)
    {
        try { return t && enums.prepare_fg_flags
                     ? enums.prepare_fg_flags(t.fg) : {}; }
        catch (e) { return {}; }
    }

    function card(mc, foot)
    {
        var mon = mc.mon, f = flags(mc.t);
        var health = [ "Unhurt", 0 ];
        for (var i = 0; i < HEALTH.length; i++)
            if (f[HEALTH[i][0]]) { health = [HEALTH[i][1], HEALTH[i][2]]; break; }
        var aw = f.PET ? "Ally" : f.GD_NEUTRAL || f.NEUTRAL ? "Neutral"
                 : f.PARALYSED ? "Paralysed" : f.STAB ? "Asleep or helpless"
                 : f.MAY_STAB ? "Unaware of you" : f.FLEEING ? "Fleeing"
                 : "Hunting you";
        var hostile = !(f.PET || f.GD_NEUTRAL || f.NEUTRAL);
        var threat = typeof mon.threat === "number" ? THREAT[mon.threat] : null;
        var h = "<div class='sdc-hc'>"
              + "<div class='sdc-hc-head'><span class='sdc-hc-name'>"
              + esc(mon.name) + "</span>"
              + (threat && hostile ? "<span class='sdc-hc-threat sdc-hc-t"
                 + mon.threat + "'>" + threat + "</span>" : "")
              + "</div><div class='sdc-hc-row'><span class='sdc-hc-h"
              + health[1] + "'>" + health[0] + "</span> · <span class='"
              + (aw === "Hunting you" ? "sdc-hc-hunt" : "sdc-hc-aw") + "'>"
              + aw + "</span></div>";
        var hc = hit_chances(mon.id);
        if (hc && (hc.you >= 0 || hc.them >= 0))
        {
            h += "<div class='sdc-hc-row sdc-hc-odds'>";
            if (hc.you >= 0)
                h += "You hit <b>" + hc.you + "%</b>";
            if (hc.you >= 0 && hc.them >= 0 && hostile) h += " · ";
            if (hc.them >= 0 && hostile)
                h += "It hits you <b>" + hc.them + "%</b>";
            h += "</div>";
        }
        if (foot) h += "<div class='sdc-hc-foot'>" + foot + "</div>";
        return h + "</div>";
    }

    function on_tooltip(ev)
    {
        if (!api.get("hover_card") || !ev.cell) return;
        var mc = map_knowledge.get(ev.cell.x, ev.cell.y);
        if (!mc || !mc.mon || !map_knowledge.visible(mc)) return;
        var $tip = $("#tooltip");
        if (!$tip.is(":visible")) return;      // the mouse moved on
        // keep the stock click hints (after its "<br><br>")
        var parts = String($tip.html() || "").split(/<br><br>/i);
        var foot = parts.length > 1 ? parts.slice(1).join("<br>") : "";
        $tip.html(card(mc, foot)).show();
    }

    $(document)
        .off("game_init.sdc_hovercard")
        .on("game_init.sdc_hovercard", function () {
            $("#dungeon").off("cell_tooltip.sdc_hovercard")
                .on("cell_tooltip.sdc_hovercard", function (ev) {
                    // after the stock handler (bound later) has filled and
                    // placed #tooltip
                    window.setTimeout(function () {
                        try { on_tooltip(ev); }
                        catch (e) { api.warn("hover card", e); }
                    }, 0);
                });
        });

    return {};
});
