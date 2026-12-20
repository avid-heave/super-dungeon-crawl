// Session 14 mockups: a small marker when you kill a monster, drawn on the
// tile above you (where sdc_combat_test("kill") puts its number).
//   sdc_kill_mock("skull" | "ghost" | "stone", t)  t = ms into the
//   animation to freeze at (for screenshots); omit to play it.
(function () {
    var R = require.s.contexts._.defined;
    var kit = R["game-local/fxkit"], player = R["game-local/player"];

    var SKULL = '<svg viewBox="0 0 24 24" width="100%" height="100%">'
        + '<path d="M12 2.5C6.9 2.5 3.5 6 3.5 10.4c0 2.7 1.2 4.6 3 5.7v2.4'
        + 'c0 .9.7 1.5 1.5 1.5h.8v-1.6h1.4V20h3.6v-1.6h1.4V20h.8c.8 0 1.5-.6'
        + ' 1.5-1.5v-2.4c1.8-1.1 3-3 3-5.7C20.5 6 17.1 2.5 12 2.5Z"'
        + ' fill="#f4efe2" stroke="#2a1a10" stroke-width="1.6"/>'
        + '<ellipse cx="8.7" cy="11.2" rx="2.3" ry="2.5" fill="#2a1a10"/>'
        + '<ellipse cx="15.3" cy="11.2" rx="2.3" ry="2.5" fill="#2a1a10"/>'
        + '<path d="M12 13.6 10.9 15.6h2.2Z" fill="#2a1a10"/></svg>';
    var GHOST = '<svg viewBox="0 0 24 28" width="100%" height="100%">'
        + '<path d="M12 2C7 2 4 5.6 4 10.5V25l2.7-2 2.6 2 2.7-2 2.7 2 2.6-2'
        + ' 2.7 2V10.5C20 5.6 17 2 12 2Z" fill="rgba(236,244,255,.92)"'
        + ' stroke="#33405a" stroke-width="1.5" stroke-linejoin="round"/>'
        + '<ellipse cx="9.3" cy="11" rx="1.4" ry="1.9" fill="#33405a"/>'
        + '<ellipse cx="14.7" cy="11" rx="1.4" ry="1.9" fill="#33405a"/>'
        + '<ellipse cx="12" cy="15.6" rx="1.3" ry="1" fill="#33405a"/></svg>';
    var STONE = '<svg viewBox="0 0 24 26" width="100%" height="100%">'
        + '<path d="M4.5 24V10.5C4.5 6 7.8 2.5 12 2.5s7.5 3.5 7.5 8V24Z"'
        + ' fill="#9aa1ad" stroke="#22262e" stroke-width="1.6"/>'
        + '<path d="M2.5 24h19" stroke="#22262e" stroke-width="1.8"'
        + ' stroke-linecap="round"/>'
        + '<text x="12" y="15.2" text-anchor="middle" font-family="Georgia,'
        + 'serif" font-weight="bold" font-size="6.2" fill="#2b2f37">RIP</text>'
        + '</svg>';

    function host(pos, a)
    {
        var lay = kit.layer("sdc_kill_mock");
        var h = kit.mk(lay, "position:absolute;left:0;top:0;width:0;height:0;");
        kit.pin(h, pos, { x: a.x, y: a.y, cw: a.cw, ch: a.ch }, 4000);
        return h;
    }

    window.sdc_kill_mock = function (kind, t)
    {
        var p = player.pos;
        var pos = { x: p.x, y: p.y - 1 };
        var a = kit.anchor_of(pos);
        var h = host(pos, a);
        var s = Math.round(a.cw * 0.7), el, frames, dur;
        if (kind === "skull")
        {
            // pops in beside the number's top-left, a little hop, then fades
            el = kit.mk(h, "position:absolute;width:" + s + "px;height:" + s
                + "px;left:" + (a.x - a.cw * 0.95 - s / 2) + "px;top:"
                + (a.y - a.ch * 0.35 - s / 2) + "px;filter:drop-shadow(0 1px 0"
                + " #000) drop-shadow(0 0 3px rgba(0,0,0,.6));");
            el.innerHTML = SKULL;
            frames = [{ transform: "scale(0.2) rotate(-25deg)", opacity: 0 },
                      { transform: "scale(1.25) rotate(8deg)", opacity: 1, offset: 0.14 },
                      { transform: "scale(1) rotate(-4deg)", opacity: 1, offset: 0.26 },
                      { transform: "translateY(-2px) scale(1) rotate(0deg)", opacity: 1, offset: 0.75 },
                      { transform: "translateY(-8px) scale(0.9)", opacity: 0 }];
            dur = 1100;
        }
        else if (kind === "ghost")
        {
            // a little soul drifts up out of the tile, swaying, and fades
            var gw = Math.round(a.cw * 0.6), gh = Math.round(gw * 28 / 24);
            el = kit.mk(h, "position:absolute;width:" + gw + "px;height:" + gh
                + "px;left:" + (a.x + a.cw * 0.85 - gw / 2) + "px;top:" + (a.y - gh * 0.4)
                + "px;filter:drop-shadow(0 0 4px rgba(190,215,255,.8));");
            el.innerHTML = GHOST;
            frames = [{ transform: "translate(0,4px) scale(0.6)", opacity: 0 },
                      { transform: "translate(-3px,-6px) scale(1)", opacity: 0.95, offset: 0.2 },
                      { transform: "translate(3px,-20px) rotate(6deg)", opacity: 0.9, offset: 0.5 },
                      { transform: "translate(-3px,-34px) rotate(-6deg)", opacity: 0.7, offset: 0.78 },
                      { transform: "translate(0,-44px)", opacity: 0 }];
            dur = 1400;
        }
        else
        {
            // a small headstone rises out of the floor where it fell
            var sw = Math.round(a.cw * 0.62), sh = Math.round(sw * 26 / 24);
            var clip = kit.mk(h, "position:absolute;overflow:hidden;width:"
                + (sw + 8) + "px;height:" + (sh + 4) + "px;left:"
                + (a.x + a.cw * 0.9 - sw / 2 - 4) + "px;top:" + (a.y + a.ch * 0.5 - sh) + "px;");
            el = kit.mk(clip, "position:absolute;left:4px;top:4px;width:" + sw
                + "px;height:" + sh + "px;filter:drop-shadow(0 1px 0 #000);");
            el.innerHTML = STONE;
            frames = [{ transform: "translateY(100%)", opacity: 1 },
                      { transform: "translateY(-6%)", opacity: 1, offset: 0.2 },
                      { transform: "translateY(0)", opacity: 1, offset: 0.28 },
                      { transform: "translateY(0)", opacity: 1, offset: 0.8 },
                      { transform: "translateY(0)", opacity: 0 }];
            dur = 1300;
        }
        var an = el.animate(frames, { duration: dur, fill: "both",
                                      easing: "ease-out" });
        if (t !== undefined) { an.pause(); an.currentTime = t; }
        // the kill number too (combat.js debug)
        if (window.sdc_combat_test) window.sdc_combat_test("kill");
        if (t !== undefined)
            window.setTimeout(function () {
                document.getAnimations().forEach(function (x) {
                    if (x !== an) { x.pause(); x.currentTime = Math.min(t, 300); }
                });
            }, 30);
    };
})();
