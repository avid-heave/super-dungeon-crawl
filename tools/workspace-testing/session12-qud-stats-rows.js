// Stats row variants for the Caves of Qud style "Worn" page (session 12).
// sdc_qud_top(variant) returns the element; paperdoll-v3.js's qud() uses it
// when opt.top is set. Icons are copied from the fork's own stats panel.
(function () {
  var D = require.s.contexts._.defined;
  var P = D["game-local/player"];
  var TXT = "#9fb3ad", DIMQ = "#5d7570", HEAD = "#e0e0d0", RULE = "#22332f";
  // one colour per kind of number
  var C = { hp: "#d0584e", mp: "#5b8ad6", def: "#8fc8dc", att: "#e2cf9a", gear: "#7ac47a" };
  // what the worn gear adds (written in for the mockup)
  var GEAR_ADDS = { str: 3 };
  var GRANTS = ["rF+", "Regen+"];

  function el(css, kids, html) {
    var d = document.createElement("div"); d.style.cssText = css || "";
    (kids || []).forEach(function (k) { if (k) d.appendChild(k); });
    if (html !== undefined) d.innerHTML = html;
    return d;
  }
  function span(css, text) { var s = document.createElement("span"); s.style.cssText = css; s.textContent = text; return s; }
  function ico(name, colour, size) {
    var src = document.querySelector("svg.sdc-ico[data-ico=" + name + "]");
    var s = src.cloneNode(true);
    s.style.cssText = "width:" + size + "px;height:" + size + "px;color:" + colour + ";flex:0 0 auto;overflow:visible;"
      + "fill:none;stroke:currentColor;stroke-width:1.35;stroke-linecap:round;stroke-linejoin:round";
    s.querySelectorAll(".sdc-ico-faint").forEach(function (f) { f.style.strokeWidth = "1.1"; f.style.opacity = "0.6"; });
    return s;
  }
  function bar(v, max, w, colour) {
    return el("width:" + w + "px;height:8px;background:#1b2624;position:relative;border-radius:1px", [
      el("position:absolute;left:0;top:0;bottom:0;width:" + Math.round(w * v / max) + "px;background:" + colour + ";border-radius:1px")]);
  }
  function head(t) { return el("font-size:11px;letter-spacing:0.14em;color:" + DIMQ + ";margin-bottom:6px", [], t); }
  function plus(k) { return GEAR_ADDS[k] ? span("color:" + C.gear + ";font-size:13px;margin-left:4px", "+" + GEAR_ADDS[k]) : null; }
  function chip(t) {
    return span("display:inline-block;padding:1px 8px;border:1px solid #2f4a3a;border-radius:10px;color:" + C.gear
      + ";font-size:13px;margin-right:6px", t);
  }
  function health_rows(w) {
    return [["HP", P.hp, P.hp_max, C.hp], ["MP", P.mp, P.mp_max, C.mp]].map(function (r) {
      return el("display:flex;align-items:center;gap:8px;height:20px", [
        span("width:24px;color:" + DIMQ + ";font-size:13px", r[0]), bar(r[1], r[2], w, r[3]),
        span("color:" + r[3] + ";font-size:14px", r[1] + "/" + r[2])]);
    });
  }
  var group = function (kids, extra) {
    return el("padding:0 22px;border-left:1px solid " + RULE + ";" + (extra || ""), kids);
  };

  // V1: four labelled groups side by side, each with its own colour
  function v1() {
    function pair(k, lab, v, colour) {
      return el("display:flex;flex-direction:column;align-items:flex-start;gap:1px;margin-right:18px", [
        el("display:flex;align-items:center;gap:6px", [ico(k, colour, 15), span("color:" + colour + ";font-size:18px", String(v)), plus(k)]),
        span("color:" + DIMQ + ";font-size:11px;letter-spacing:0.08em;margin-left:21px", lab)]);
    }
    var health = el("padding:0 22px 0 4px", [head("HEALTH")].concat(health_rows(80)));
    var def = group([head("DEFENCE"), el("display:flex", [pair("ac", "AC", P.ac, C.def), pair("ev", "EV", P.ev, C.def), pair("sh", "SH", P.sh, C.def)])]);
    var att = group([head("ATTRIBUTES"), el("display:flex", [pair("str", "STR", P.str, C.att), pair("int", "INT", P.int, C.att), pair("dex", "DEX", P.dex, C.att)])]);
    var gear = group([head("FROM YOUR GEAR"), el("", GRANTS.map(chip))]);
    return el("display:flex;align-items:flex-start;padding:4px 4px 12px;margin-bottom:12px;border-bottom:1px solid " + RULE, [health, def, att, gear]);
  }

  // V2: defence leads (it's the gear page); attributes and health smaller
  function v2() {
    function big(k, lab, v) {
      return el("display:flex;flex-direction:column;align-items:center;min-width:64px", [
        el("display:flex;align-items:center;gap:7px", [ico(k, C.def, 20), span("color:" + C.def + ";font-size:30px;line-height:34px", String(v))]),
        span("color:" + DIMQ + ";font-size:11px;letter-spacing:0.14em", lab)]);
    }
    var def = el("padding:0 26px 0 6px", [
      el("display:flex;gap:18px", [big("ac", "ARMOUR", P.ac), big("ev", "EVASION", P.ev), big("sh", "SHIELD", P.sh)]),
      el("margin-top:10px", GRANTS.map(chip))]);
    function small(k, lab, v) {
      return el("display:flex;align-items:center;gap:7px;height:22px", [
        ico(k, C.att, 13), span("width:30px;color:" + DIMQ + ";font-size:13px", lab),
        span("color:" + C.att + ";font-size:15px", String(v)), plus(k)]);
    }
    var att = group([small("str", "Str", P.str), small("int", "Int", P.int), small("dex", "Dex", P.dex)]);
    var health = group(health_rows(90), "padding-top:12px");
    return el("display:flex;align-items:flex-start;padding:6px 4px 14px;margin-bottom:12px;border-bottom:1px solid " + RULE, [def, att, health]);
  }

  // V3: Qud's attribute boxes: each number in its own box, boxes shaped by
  // kind (defence with the icon on top, attributes plain), health as bars
  function v3() {
    function box(k, lab, v, colour, withIcon) {
      return el("width:62px;padding:6px 0 4px;text-align:center;border:1px solid " + (withIcon ? "#2c4a52" : "#4a4430") + ";"
        + "background:" + (withIcon ? "rgba(143,200,220,0.05)" : "rgba(226,207,154,0.05)") + ";border-radius:" + (withIcon ? "3px" : "0"), [
        withIcon ? el("display:flex;justify-content:center;margin-bottom:2px", [ico(k, colour, 14)]) : null,
        el("display:flex;justify-content:center;align-items:baseline", [span("color:" + colour + ";font-size:22px;line-height:24px", String(v)), plus(k)]),
        span("display:block;color:" + DIMQ + ";font-size:11px;letter-spacing:0.12em;margin-top:1px", lab)]);
    }
    var health = el("padding:4px 22px 0 4px", [head("HEALTH")].concat(health_rows(80)));
    var def = group([head("DEFENCE"), el("display:flex;gap:6px", [box("ac", "AC", P.ac, C.def, 1), box("ev", "EV", P.ev, C.def, 1), box("sh", "SH", P.sh, C.def, 1)])]);
    var att = group([head("ATTRIBUTES"), el("display:flex;gap:6px", [box("str", "STR", P.str, C.att), box("int", "INT", P.int, C.att), box("dex", "DEX", P.dex, C.att)])]);
    var gear = group([head("FROM YOUR GEAR"), el("display:flex;flex-direction:column;gap:6px;align-items:flex-start", GRANTS.map(chip))]);
    return el("display:flex;align-items:flex-start;padding:4px 4px 12px;margin-bottom:12px;border-bottom:1px solid " + RULE, [health, def, att, gear]);
  }

  window.sdc_qud_top = function (v) { return ({ 1: v1, 2: v2, 3: v3 })[v](); };
})();
