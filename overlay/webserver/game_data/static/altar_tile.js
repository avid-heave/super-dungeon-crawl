// The game's picture of a god's altar.
//   load(god, draw, none)   draw(put) once it is there: put(ctx, k) paints it on
//                           a canvas, k px to a pixel; none() if there is none
//   pixels(god, use)        its 32 x 32 pixels (rgba)
define(["./sdc_api", "require"], function (api, req) {
    "use strict";

    // "The Shining One" is SHINING_ONE, "Fedhas Madash" FEDHAS
    function index(feat, god)
    {
        var w = String(god).toUpperCase().replace(/^THE /, "").replace(/[^A-Z ]/g, "").split(" ");
        for (var n = w.length; n > 0; n--)
        {
            var k = "DNGN_ALTAR_" + w.slice(0, n).join("_");
            if (feat[k] != null) return feat[k];
        }
        return null;
    }

    function load(god, draw, none)
    {
        req(["./tileinfo-feat"], function (feat) {
            var idx = index(feat, god);
            if (idx == null) { if (none) none(); return; }
            var i = feat.get_tile_info(idx), img = new Image();
            img.onload = function () {
                try
                {
                    draw(function (ctx, k) {
                        ctx.imageSmoothingEnabled = false;
                        ctx.drawImage(img, i.sx, i.sy, i.ex - i.sx, i.ey - i.sy, i.ox * k,
                                      i.oy * k, (i.ex - i.sx) * k, (i.ey - i.sy) * k);
                    });
                }
                catch (err) { api.warn("altar picture", err); }
            };
            var known = document.querySelector("img[src*='feat.png']");
            img.src = known ? known.src : req.toUrl("./feat.png");
        });
    }

    function pixels(god, use)
    {
        load(god, function (put) {
            var c = document.createElement("canvas"), x = c.getContext("2d");
            c.width = c.height = 32;
            put(x, 1);
            use(x.getImageData(0, 0, 32, 32).data);
        });
    }

    return { load: load, pixels: pixels };
});
