// Gold popup (session 06, the owner's request): picking up gold floats
// "+N gold" up from your tile, with the new total underneath. Driven by
// crawl's own line (items.cc get_gold): "You now have 315 gold pieces
// (gained 15)." - the very first pickup has no "(gained N)": then N is the
// total. Several pickups within JOIN_MS add up into one popup.
// Option gold_popup. Layer: #sdc_goldpop. Debug: window.sdc_gold_test(n).
define(["jquery", "./sdc_api", "./fxkit"], function ($, api, kit) {
    "use strict";

    api.register_option({ key: "gold_popup",
                          label: "Popup when you pick up gold",
                          default: true });

    var JOIN_MS = 900;
    var last = { t: 0, sum: 0, el: null };
    var init_time = 0;

    var RE = /You now have (\d+) gold pieces?(?: \(gained (\d+)\))?\./;

    kit.on_message(function (text) {
        var m = RE.exec(String(text || ""));
        if (!m || !api.get("gold_popup")) return;
        if (kit.now() - init_time < 1500) return;
        var total = +m[1], gain = m[2] ? +m[2] : total;
        if (gain > 0) pop(gain, total);
    });

    function pop(gain, total)
    {
        var p = kit.player_pos();
        var a = p && kit.anchor_of(p);
        if (!a) return;
        var t = kit.now();
        if (last.el && last.el.parentNode && t - last.t < JOIN_MS)
            gain += last.sum, last.el.parentNode.removeChild(last.el);
        var fs = Math.max(12, Math.round(a.ch * 0.46));
        var host = kit.mk(kit.layer("goldpop"), "");
        var el = kit.mk(host,
            "left:" + (-a.cw).toFixed(1) + "px;top:" + (-a.ch * 0.9).toFixed(1)
            + "px;width:" + (a.cw * 2).toFixed(1) + "px;text-align:center;"
            + "font:bold " + fs + "px/1.05 'DejaVu Sans Mono',Menlo,monospace;"
            + "white-space:nowrap;");
        el.innerHTML = '<div style="color:#ffd84a;text-shadow:0 0 3px #000,'
            + '0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000,'
            + '0 0 10px rgba(255,200,40,0.7)">+' + gain + ' gold</div>'
            + '<div style="font-size:' + Math.max(11, Math.round(fs * 0.62))
            + 'px;color:#e8d9a0;text-shadow:0 0 2px #000,0 1px 0 #000">'
            + total + ' total</div>';
        kit.pin(host, p, { x: 0, y: 0, cw: a.cw, ch: a.ch }, 2200);
        host.style.transform = "translate(" + a.x + "px," + a.y + "px)";
        var an = kit.anim(el, [
            { opacity: 0, transform: "translateY(6px) scale(0.7)" },
            { opacity: 1, transform: "translateY(-6px) scale(1.12)", offset: 0.12 },
            { opacity: 1, transform: "translateY(-12px) scale(1)", offset: 0.3 },
            { opacity: 1, transform: "translateY(-22px)", offset: 0.75 },
            { opacity: 0, transform: "translateY(-32px)" }],
            { duration: kit.reduced() ? 1200 : 1900, easing: "ease-out" });
        an.onfinish = function () {
            if (host.parentNode) host.parentNode.removeChild(host);
        };
        last = { t: t, sum: gain, el: host };
    }

    api.on("game_init", function () { init_time = kit.now(); last = { t: 0, sum: 0, el: null }; });

    window.sdc_gold_test = function (n) { pop(n || 27, 315); };

    return {};
});
