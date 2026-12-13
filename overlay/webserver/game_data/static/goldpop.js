// Gold popup (session 06, the owner's request): picking up gold floats
// "+N gold" up from your tile, with the new total underneath. Driven by
// crawl's own line (items.cc get_gold): "You now have 315 gold pieces
// (gained 15)." - the very first pickup has no "(gained N)": then N is the
// total. Several pickups within JOIN_MS add up into one popup.
// Leprechaun's Pot of Gold (session 07): crawl prints "The touch of gold
// restores you! (+5 HP, +1 MP)" just before the gold line; the popup adds
// a third line with the HP (green) and MP (blue) healed, summed like gold.
// Option gold_popup. Layer: #sdc_goldpop. Debug: window.sdc_gold_test(n).
define(["jquery", "./sdc_api", "./fxkit"], function ($, api, kit) {
    "use strict";

    api.register_option({ key: "gold_popup",
                          label: "Popup when you pick up gold",
                          default: true });

    var JOIN_MS = 900;
    var last = { t: 0, sum: 0, hp: 0, mp: 0, el: null };
    var init_time = 0;

    var RE = /You now have (\d+) gold pieces?(?: \(gained (\d+)\))?\./;
    var HEAL_RE = /The touch of gold restores you! \((?:\+(\d+) HP)?(?:, )?(?:\+(\d+) MP)?\)/;
    var heal = null;   // { hp, mp, t } from the line just before the gold line

    kit.on_message(function (text) {
        text = String(text || "");
        var h = HEAL_RE.exec(text);
        if (h)
        {
            heal = { hp: +(h[1] || 0), mp: +(h[2] || 0), t: kit.now() };
            return;
        }
        var m = RE.exec(text);
        if (!m || !api.get("gold_popup")) return;
        if (kit.now() - init_time < 1500) return;
        var total = +m[1], gain = m[2] ? +m[2] : total;
        var hl = heal && kit.now() - heal.t < 600 ? heal : null;
        heal = null;
        if (gain > 0) pop(gain, total, hl);
    });

    function pop(gain, total, hl)
    {
        var hp = hl ? hl.hp : 0, mp = hl ? hl.mp : 0;
        var p = kit.player_pos();
        var a = p && kit.anchor_of(p);
        if (!a) return;
        var t = kit.now();
        if (last.el && last.el.parentNode && t - last.t < JOIN_MS)
        {
            gain += last.sum;
            hp += last.hp;
            mp += last.mp;
            last.el.parentNode.removeChild(last.el);
        }
        var fs = Math.max(12, Math.round(a.ch * 0.46));
        var host = kit.mk(kit.layer("goldpop"), "");
        var el = kit.mk(host,
            "left:" + (-a.cw).toFixed(1) + "px;top:"
            + (-a.ch * 0.9 - (hp || mp ? fs * 0.95 : 0)).toFixed(1)
            + "px;width:" + (a.cw * 2).toFixed(1) + "px;text-align:center;"
            + "font:bold " + fs + "px/1.05 'DejaVu Sans Mono',Menlo,monospace;"
            + "white-space:nowrap;");
        el.className = "sdc-goldpop-el";
        el.innerHTML = '<div style="color:#ffd84a;text-shadow:0 0 3px #000,'
            + '0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000,'
            + '0 0 10px rgba(255,200,40,0.7)">+' + gain + ' gold</div>'
            + '<div style="font-size:' + Math.max(11, Math.round(fs * 0.62))
            + 'px;color:#e8d9a0;text-shadow:0 0 2px #000,0 1px 0 #000">'
            + total + ' total</div>' + heal_html(hp, mp, fs);
        // an item picked up at the same time (feedback.js): stack above it,
        // or the item's name covers "+N gold"
        var other = document.querySelector(".sdc-pick-el");
        if (other && other.offsetHeight)
            el.style.top = Math.min(parseFloat(el.style.top),
                                    other.offsetTop - el.offsetHeight - 4) + "px";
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
        last = { t: t, sum: gain, hp: hp, mp: mp, el: host };
    }

    function heal_html(hp, mp, fs)
    {
        if (!hp && !mp) return "";
        var sh = "text-shadow:0 0 3px #000,0 1px 0 #000,1px 0 0 #000,"
                 + "-1px 0 0 #000,0 -1px 0 #000;";
        var parts = [];
        if (hp) parts.push('<span style="color:#7dff7a;' + sh + '">+' + hp + ' HP</span>');
        if (mp) parts.push('<span style="color:#7cc4ff;' + sh + '">+' + mp + ' MP</span>');
        return '<div style="margin-top:2px;font-size:'
            + Math.max(11, Math.round(fs * 0.78)) + 'px">'
            + parts.join(" ") + '</div>';
    }

    api.on("game_init", function () { init_time = kit.now(); last = { t: 0, sum: 0, hp: 0, mp: 0, el: null }; heal = null; });

    window.sdc_gold_test = function (n, hp, mp) {
        pop(n || 27, 315, hp || mp ? { hp: hp || 0, mp: mp || 0 } : null);
    };

    return {};
});
