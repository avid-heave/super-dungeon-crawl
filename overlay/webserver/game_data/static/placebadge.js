// Where you are, as a small badge in the minimap's top-left corner
// ("D:1", "Lair:3", "Orc:2"), with crawl's own short branch names.
define(["jquery", "./sdc_api"], function ($, api) {
    "use strict";

    var last = null;

    // the game sends the branch's short name; these differ from crawl's
    // abbreviations (branch-data.h), the rest are the same
    var ABBREV = {
        "Dungeon": "D", "Orcish Mines": "Orc", "Elven Halls": "Elf",
        "Slime Pits": "Slime", "Snake Pit": "Snake", "Spider Nest": "Spider",
        "Pandemonium": "Pan", "Ziggurat": "Zig", "Cocytus": "Coc",
        "Gehenna": "Geh", "Tartarus": "Tar", "Labyrinth": "Lab",
        "Ice Cave": "IceCv", "Wizlab": "WizLab", "Dwarven Hall": "Dwarf",
        "Hall of Blades": "Blade",
    };

    function text(player)
    {
        if (!player || !player.place) return "";
        var name = ABBREV[player.place] || player.place;
        return name + (player.depth ? ":" + player.depth : "");
    }

    function update(player)
    {
        var t = text(player);
        var $b = $("#sdc_place_badge");
        if (!$b.length)
        {
            var $map = $("#minimap_block");
            if (!$map.length) return;
            $b = $("<div id='sdc_place_badge' aria-hidden='true'>")
                .appendTo($map);
            last = null;
        }
        if (t === last) return;
        last = t;
        $b.text(t).toggle(t !== "");
    }

    api.on("hud_update", function (player) {
        try { update(player); }
        catch (e) { api.warn("place badge", e); }
    });
    api.on("game_cleanup", function () {
        $("#sdc_place_badge").remove();
        last = null;
    });

    return {};
});
