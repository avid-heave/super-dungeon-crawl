// The popup for a timed portal opening on the level (session 19, the owner's
// pick of many mockups: tools/workspace-testing/session19-portal-mockups).
// The game's own picture of the portal is rebuilt from small characters that
// keep shifting; the panel has no border, it breaks up into the same
// characters; the name stands on a bar that crumbles away after the word;
// something swells up behind the top edge, looks around and blinks.
//
//   portalcard.show(name, line, hurry)   from events.js: "a sewer", "There is
//       an entrance ... level." and "Hurry and ...", as the game said them.
//       false if there is no card for this portal or no room for one (then
//       events.js shows its plain banner)
//   Goes away after CARD_MS, at a click, or once it has been up MOVE_MS and
//   you have taken a few turns. Follows event_banner ("Banners and popups for
//   rare events") and reduced motion (one still picture).
// Nothing here tells more than the game does: no countdown, no direction.
// Debug: window.sdc_portal_test("sewer") (the keys of PORTALS).
define(["./sdc_api", "./fxkit", "./feedback", "./player", "./glyphcard", "require"],
function (api, kit, fb, player, gc, req) {
    "use strict";

    var CARD_MS = 9000, MOVE_MS = 5000, MOVE_TURNS = 3;
    var CS = 7, H = 262, HEAD = 58, PIC_X = 22, TEXT_X = 270;     // px
    var B = gc.parts(CS), N = gc.N, mix = gc.mix;

    // Each portal: its picture, the word on the bar, what you hear (the game's
    // line just before), its colours from dark to bright, the characters it is
    // made of, and what looks over the edge.
    //   eyes: [column, rows]; # lit, d dark socket. pupil: slit, spark (a
    //   light in a dark socket), hot (a bright middle) or none.
    var ROUND = [".###.", "#####", ".###."];
    var SOCKET = [".ddd.", "ddddd", "ddddd", ".ddd."];
    var PORTALS = {
        sewer: { is: /^a sewer/, tile: "SEWER", title: "SEWER",
            hear: "You hear the sound of rushing water.",
            col: ["#07100c", "#4d6b33", "#8fae45", "#d3f07a"], set: "~≈%&O0=≡",
            eye: "#e6ff6a", pupil: "slit", eyes: [[10, ROUND], [20, ROUND]] },
        ossuary: { is: /^an ossuary/, tile: "OSSUARY", title: "OSSUARY",
            hear: "You hear the hiss of flowing sand.",
            col: ["#120b05", "#80592a", "#d59b3c", "#ffe2a0"], set: "¤oO8.:'%",
            eye: "#e09a34", pupil: "spark", eyes: [[10, SOCKET], [20, SOCKET]] },
        volcano: { is: /^a volcano/, tile: "VOLCANO", title: "VOLCANO",
            hear: "You feel an oppressive heat about you.",
            col: ["#120404", "#8a1d10", "#ee5a1c", "#ffc648"], set: "^*▲&%#≈'",
            eye: "#ffb02e", pupil: "hot",
            eyes: [[10, ["##...", "####.", ".####"]], [20, ["...##", ".####", "####."]]] },
        gulch: { is: /^a gutter gulch/, tile: "GULCH", title: "GUTTER GULCH",
            hear: "You hear the sound of rushing sludge.",
            col: ["#061206", "#2f6b2a", "#5cc24a", "#c0ffa4"], set: "~&O%≈*0=",
            eye: "#ff8af0", pupil: "slit",
            eyes: [[8, [".###.", "#####", "#####", ".###."]], [16, [".#.", "###", ".#."]],
                   [22, ROUND]] },
        icecave: { is: /^an ice cave/, tile: "ICE_CAVE", title: "ICE CAVE",
            hear: "You feel a wave of frost pass over you.",
            col: ["#04101a", "#24648a", "#58bfe8", "#dcf8ff"], set: "*+^'%x:.",
            eye: "#c8f4ff", pupil: "slit",
            eyes: [[9, ["###...", ".#####", "..###."]], [20, ["...###", "#####.", ".###.."]]] },
        necropolis: { is: /^the necropolis/i, tile: "NECROPOLIS", title: "NECROPOLIS",
            hear: "You hear the solemn chanting of funerary rites.",
            col: ["#03110f", "#1f665e", "#3aac9c", "#b0fff2"], set: "+%&?'*¤:",
            eye: "#6affe4", pupil: "hot",
            eyes: [[10, ["..#..", ".##..", ".###.", "..#.."]], [20, ["..#..", "..##.", ".###.", "..#.."]]] },
        bailey: { is: /^a bailey/, tile: "BAILEY", title: "BAILEY",
            hear: "You hear the roar of battle.",
            col: ["#140606", "#74261e", "#cc4434", "#ffb4a0"], set: "|/\\+#=x^",
            eye: "#ffd070", pupil: "spark",      // the slit of a great helm
            eyes: [[9, ["dddddddd", "dddddddd"]], [18, ["dddddddd", "dddddddd"]]] },
        gauntlet: { is: /^a gauntlet/, tile: "GAUNTLET", title: "GAUNTLET",
            hear: "You hear a distant snort.",
            col: ["#130a05", "#74401e", "#cc7036", "#ffc698"], set: "#=[]&%+H",
            eye: "#ff5a3c", pupil: "slit", eyes: [[10, ROUND], [20, ROUND]],
            horns: true },
        bazaar: { is: /^a bazaar/, tile: "BAZAAR", title: "BAZAAR",
            hear: "You hear coins being counted.",
            col: ["#060c16", "#2d4f8a", "#5f92e4", "#c4e0ff"], set: "$o*%&+c0",
            eye: "#ffd24a", pupil: "slit",       // two gold coins
            eyes: [[10, [".###.", "#####", "#####", ".###."]],
                   [20, [".###.", "#####", "#####", ".###."]]] },
        desolation: { is: /^the desolation/i, tile: "DESOLATION", title: "DESOLATION",
            hear: "You hear a distant wind.",
            col: ["#100e12", "#665c68", "#b2a4b2", "#f6f0e2"], set: ".:'*%¤,-",
            eye: "#ffffff", pupil: "none",       // screwed up against the wind
            eyes: [[9, ["######", ".####."]], [20, ["######", ".####."]]] },
        wizlab: { is: /^a wizard's laboratory/, tile: "WIZARD_LAB", title: "WIZARD'S LAB",
            hear: "You hear the crackle of arcane power.",
            col: ["#12041a", "#6e2478", "#d850ce", "#ffc0f6"], set: "*+?%&@'~",
            eye: "#f0e0ff", pupil: "slit", eyes: [[12, ["...#####...", ".#########.",
                "###########", ".#########.", "...#####..."]]] }
    };

    // The card -----------------------------------------------------------------

    // the portal's own picture from the game's tiles
    function tile(name)
    {
        return function (use) {
            req(["./tileinfo-feat"], function (feat) {
                var idx = feat["DNGN_PORTAL_" + name];
                if (idx == null) return;
                var i = feat.get_tile_info(idx), img = new Image();
                img.onload = function () {
                    var c = document.createElement("canvas"), x = c.getContext("2d");
                    c.width = c.height = N;
                    x.drawImage(img, i.sx, i.sy, i.ex - i.sx, i.ey - i.sy,
                                i.ox, i.oy, i.ex - i.sx, i.ey - i.sy);
                    try { use(x.getImageData(0, 0, N, N).data); }
                    catch (err) { api.warn("portal picture", err); }
                };
                var known = document.querySelector("img[src*='feat.png']");
                img.src = known ? known.src : req.toUrl("./feat.png");
            });
        };
    }

    function draw(host, P, said, w)
    {
        var FONT = "15px/22px", TITLE = "bold 46px";
        var wordw = gc.width(TITLE, P.title) + 6 * (P.title.length - 1) + 28;
        var y = said.what.length > 1 ? 116 : 124;
        var all = [B.panel(host, P, w, H),
                   B.picture(host, P, PIC_X, (H - N * CS) / 2, tile(P.tile), 1.5, 3),
                   B.bar(host, P, TEXT_X, 36, wordw, 63, w - TEXT_X - 20),
                   gc.text(host, TEXT_X + 16, 36, TITLE + "/63px", P.ink, P.title, 0.35, 0.25,
                           "letter-spacing:6px;"),
                   gc.text(host, TEXT_X, y, FONT, P.body, P.hear, 0.65, 0.35)];
        said.what.forEach(function (l, i) {
            all.push(gc.text(host, TEXT_X, y + 30 + i * 22, FONT, P.body, l, 1.05 + i * 0.3, 0.4));
        });
        all.push(gc.text(host, TEXT_X, y + 74 + (said.what.length - 1) * 16, "bold " + FONT,
                         P.glow, said.hurry, 1.55, 0.45));
        all.push(B.watcher(host, P, w));
        gc.run(host, all);
    }

    var up = null;          // the card on screen: { el, at, turn }

    function show(name, line, hurry)
    {
        var id = Object.keys(PORTALS).filter(function (k) { return PORTALS[k].is.test(name); })[0];
        if (!id || !hurry) return false;
        var D = PORTALS[id], c = D.col;
        var P = { tile: D.tile, title: D.title, hear: D.hear, set: D.set.split(""), eye: D.eye,
                  pupil: D.pupil, eyes: D.eyes, horns: D.horns,
                  deep: c[0], mid: c[1], hue: c[2], glow: c[3], back: mix(c[0], "#071211", 0.55),
                  body: mix(c[3], "#e4ece8", 0.78), ink: mix(c[0], "#000000", 0.3) };
        // one sentence, one line; only the caravan's is too long and breaks in half
        var said = { what: gc.lines(line, "15px", 510), hurry: hurry };
        var longest = Math.max(gc.width("bold 15px", hurry), gc.width("15px", P.hear),
                               Math.max.apply(null, said.what.map(function (l) {
                                   return gc.width("15px", l);
                               })));
        var w = Math.max(704, Math.ceil(TEXT_X + longest + 40));
        var size = { w: w, h: H, head: HEAD }, k = gc.scale(size, B.edge, 0.68);
        if (!k) return false;

        var el = gc.banner(size, k, function (host) {
            up = { el: el, at: kit.now(), turn: player.turn };
            try { draw(host, P, said, w); }
            catch (err) { api.warn("portal card", err); fb.hide_banner(el); }
        });
        el.sdcMs = CARD_MS;
        el.sdcMin = MOVE_MS;
        fb.show_banner(el);
        return true;
    }

    api.on("hud_update", function (pl) {
        if (!up) return;
        if (!document.body.contains(up.el)) { up = null; return; }
        if (kit.now() - up.at > MOVE_MS && pl && pl.turn >= up.turn + MOVE_TURNS)
        {
            fb.hide_banner(up.el);
            up = null;
        }
    });
    api.on("game_init", function () { up = null; });

    window.sdc_portal_test = function (id) {
        var t = { sewer: ["a sewer", "before the portal rusts away!"],
                  ossuary: ["an ossuary", "before the portal is buried!"],
                  volcano: ["a volcano", "before the entrance collapses!"],
                  gulch: ["a gutter gulch", "before the portal rusts away!"],
                  icecave: ["an ice cave", "before the portal melts!"],
                  necropolis: ["the Necropolis", "before the portal closes!"],
                  bailey: ["a bailey", "before the portal closes forever!"] }[id];
        if (t) return show(t[0], "There is an entrance to " + t[0] + " on this level.",
                           "Hurry and find it " + t[1]);
        if (id === "wizlab")
            return show("a wizard's laboratory",
                        "There is an entrance to a wizard's laboratory on this level!",
                        "Hurry and find it before the portal closes forever!");
        if (id === "desolation")
            return show("the Desolation of Salt",
                        "There is a portal to the Desolation of Salt on this level.",
                        "Hurry and find it before the gateway collapses!");
        if (id === "gauntlet")
            return show("a gauntlet", "Hark! There is a gateway to a gauntlet on this level.",
                        "Find the entrance quickly before the gate is sealed!");
        return show("a bazaar",
                    "An interdimensional caravan has stopped on this level and set up a bazaar.",
                    "Hurry and find its entrance before they move on!");
    };

    return { show: show };
});
