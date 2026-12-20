// The character's picture for the main menu (session 16, the owner's pick C
// of the mockups): every few seconds while playing, the player's map sprite
// (its "doll": body and worn gear, as drawn on the map) is drawn alone into
// a small canvas; when it differs from the last one sent, it goes to the
// server as "sdc_portrait" {png: data URL}. The Mac app's server files it
// beside the running character's save and shows it on the main menu's
// last-played card (sdc_lobby.js last_card). Other servers ignore it.
define(["jquery", "comm", "./sdc_api", "./player", "./map_knowledge",
        "./cell_renderer", "./util"],
function ($, comm, api, player, map_knowledge, cr, util) {
    "use strict";

    var last = null;

    function sprite()
    {
        if (!player.name || !player.pos)
            return null;
        var mc = map_knowledge.get(player.pos.x, player.pos.y);
        var cell = mc && mc.t;
        if (!cell || !cell.doll || !cell.doll.length)
            return null;   // e.g. transformed into a monster's shape
        var r = new cr.DungeonCellRenderer();
        var c = document.createElement("canvas");
        util.init_canvas(c, r.cell_width, r.cell_height);
        r.init(c);
        cell.doll.forEach(function (d) { r.draw_player(d[0], 0, 0, 0, 0, d[1]); });
        // nothing drawn yet (the tile pictures still loading): skip
        var px = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
        var seen = 0;
        for (var i = 3; i < px.length; i += 4)
            if (px[i] > 0 && ++seen > 40)
                return c.toDataURL("image/png");
        return null;
    }

    function capture()
    {
        var game = document.getElementById("game");
        if (!game || !game.offsetParent)
            return;   // in the main menu
        try
        {
            var png = sprite();
            if (!png || png === last || png.length > 60000)
                return;
            last = png;
            comm.send_message("sdc_portrait", { png: png });
        }
        catch (err)
        {
            // the tile pictures not loaded yet: try again next time
        }
    }

    api.on("game_init", function () { last = null; });
    window.setInterval(capture, 5000);

    window.sdc_portrait_now = function () { last = null; capture(); return !!last; };

    return {};
});
