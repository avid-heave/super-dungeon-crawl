// Paperdoll mockups, round 3 (session 12): one per game, each following only
// that game's equipment screen. Drawn as a "Worn" page of the inventory, with
// the game's own item pictures and Aldric's sprite. sdc_mock3(name, opt).
(function () {
  var D = require.s.contexts._.defined;
  var CR = D["game-local/cell_renderer"], util = D["game-local/util"];
  var P = D["game-local/player"], MK = D["game-local/map_knowledge"];

  function inv(ch) {
    for (var k in P.inv) {
      var it = P.inv[k];
      if (+k < 52 && it.base_type < 100 && it.letter === ch.charCodeAt(0)) return it;
    }
  }
  function cv(draw, w, h) {
    var r = new CR.DungeonCellRenderer(), c = document.createElement("canvas");
    util.init_canvas(c, r.cell_width, r.cell_height); r.init(c); draw(r);
    c.style.cssText = "width:" + w + "px;height:" + (h || w) + "px;image-rendering:pixelated;display:block";
    return c;
  }
  function pic(l, size) { var it = inv(l); return cv(function (r) { it.tile.forEach(function (t) { r.draw_main(t, 0, 0); }); }, size); }
  function doll(size) {
    var cell = MK.get(P.pos.x, P.pos.y).t;
    return cv(function (r) { cell.doll.forEach(function (d) { r.draw_player(d[0], 0, 0, 0, 0, d[1]); }); }, size);
  }
  function el(css, kids, html) {
    var d = document.createElement("div"); d.style.cssText = css || "";
    (kids || []).forEach(function (k) { if (k) d.appendChild(k); });
    if (html !== undefined) d.innerHTML = html;
    return d;
  }
  function at(node, x, y) { node.style.position = "absolute"; node.style.left = x + "px"; node.style.top = y + "px"; return node; }
  function nm(l) { return inv(l).name.replace(/^(a|an) /, ""); }
  // what each item does (the game's base numbers)
  var FX = { a: ["Dmg 10", "Delay 1.4"], b: ["AC 6", "Encumbrance 10"], c: ["SH 3"], d: ["AC 1"], e: ["AC 1"],
             f: ["AC 1"], g: ["AC 1"], h: ["Regen+"], i: ["rF+"], j: ["Str +3"], k: ["Dmg 11", "Delay 1.5"],
             l: ["rPois"] };

  function page(body, title) {
    var m = document.querySelector(".menu_inventory");
    m.innerHTML = "";
    m.appendChild(el("margin-bottom:12px;white-space:pre", [], '<span class="fg15">' + (title || "Worn    (Left/Right/Tab to switch category)") + '</span>'));
    m.appendChild(body);
  }

  // ---------------------------------------------------------------- Diablo II
  // No figure: the slots themselves make the body's shape, each sized to its
  // item (tall weapon and shield, big body armour, small rings). The pack is a
  // grid below. Pointing at an item shows a floating box of centred lines.
  function diablo(opt) {
    var U = 32, W = 336;
    var stone = "background:#16130f;background-image:radial-gradient(circle at 30% 20%, rgba(255,255,255,0.03), rgba(0,0,0,0) 60%);";
    var root = el("position:relative;width:" + W + "px;padding:16px;" + stone
      + "border:3px solid #3b362e;box-shadow:inset 0 0 0 1px #000, inset 0 0 0 4px #24201a, 0 0 0 1px #000;font-family:Georgia,serif");
    var eq = el("position:relative;height:" + (8 * U + 8) + "px");
    function slot(l, x, y, w, h, scale) {
      var b = el("width:" + w + "px;height:" + h + "px;box-sizing:border-box;background:#070605;"
        + "border:1px solid #4a443a;box-shadow:inset 0 0 6px #000;display:flex;align-items:center;justify-content:center;"
        + (opt.hot === l ? "background:#0c1a33;border-color:#6b78a8;" : ""));
      if (l) b.appendChild(pic(l, scale));
      return at(b, x, y);
    }
    // the classic arrangement, in 32-pixel cells
    eq.appendChild(slot("d", 4 * U - 8, 0, 2 * U, 2 * U, 64));          // helm
    eq.appendChild(slot("h", 6 * U + 4, U / 2, U, U, 32));              // amulet
    eq.appendChild(slot("a", 0, U, 2 * U, 4 * U, 64));                  // weapon
    eq.appendChild(slot("b", 4 * U - 8, 2 * U + 10, 2 * U, 3 * U, 64)); // armour
    eq.appendChild(slot("c", 8 * U - 16 + 8, U, 2 * U, 4 * U, 64));     // shield
    eq.appendChild(slot("f", 0, 5 * U + 20, 2 * U, 2 * U, 64));         // gloves
    eq.appendChild(slot("i", 3 * U - 14, 5 * U + 30, U, U, 32));        // ring
    eq.appendChild(slot("e", 4 * U - 8, 5 * U + 30, 2 * U, U, 32));     // belt slot: the cloak
    eq.appendChild(slot("j", 6 * U + 4, 5 * U + 30, U, U, 32));         // ring
    eq.appendChild(slot("g", 8 * U - 8, 5 * U + 20, 2 * U, 2 * U, 64)); // boots
    root.appendChild(eq);
    // pack grid: 10 x 4 cells; the axe takes 2 x 3 like Diablo's axes
    var grid = el("position:relative;margin-top:14px;width:" + (10 * U) + "px;height:" + (4 * U) + "px;"
      + "background-color:#070605;background-image:linear-gradient(#2a2620 1px, transparent 1px),linear-gradient(90deg,#2a2620 1px, transparent 1px);"
      + "background-size:" + U + "px " + U + "px;border:1px solid #4a443a");
    grid.appendChild(at(el("width:" + (2 * U) + "px;height:" + (3 * U) + "px;background:rgba(40,60,120,0.25);display:flex;align-items:center;justify-content:center", [pic("k", 64)]), 0, 0));
    grid.appendChild(at(el("width:" + U + "px;height:" + U + "px;background:rgba(40,60,120,0.25)", [pic("l", 32)]), 2 * U, 0));
    root.appendChild(grid);
    // floating description for the item pointed at
    if (opt.hot) {
      var l = opt.hot, magic = /ring|amulet/.test(inv(l).name);
      var tip = el("padding:8px 14px;background:rgba(0,0,0,0.88);text-align:center;font-size:15px;line-height:20px;white-space:nowrap");
      tip.appendChild(el("color:" + (magic ? "#7b7bff" : "#e8e8e8"), [], nm(l)));
      FX[l].forEach(function (t) { tip.appendChild(el("color:#e8e8e8", [], t)); });
      tip.appendChild(el("color:#9a9a9a;font-size:13px", [], "Worn"));
      root.appendChild(at(tip, opt.tx || 40, opt.ty || 120));
    }
    page(el("display:flex;justify-content:center", [root]));
  }

  // ------------------------------------------------------------ Baldur's Gate
  // The character stands large in a recessed panel; square slots in two
  // columns flank it; weapons in a row underneath (a second weapon ready to
  // swap); the pack below; a stone side panel with the key numbers.
  function baldur(opt) {
    var gold = "#c9a55a";
    var frame = "background:linear-gradient(#3a342b,#2a251f);border:2px solid #14110d;"
      + "box-shadow:inset 0 0 0 1px #6b5a3a, inset 0 0 0 3px #1a1611, inset 0 0 0 4px #5a4a30;border-radius:4px;";
    function slot(l, size, dim) {
      var b = el("width:" + size + "px;height:" + size + "px;box-sizing:border-box;border-radius:3px;"
        + "background:radial-gradient(circle,#2b241b,#110e0a);border:2px solid #0d0b08;"
        + "box-shadow:inset 0 0 0 1px #5e4e32, 0 1px 0 #6e6048;display:flex;align-items:center;justify-content:center;"
        + (opt.hot === l ? "box-shadow:inset 0 0 0 2px " + gold + ", 0 0 8px rgba(201,165,90,0.5);" : "")
        + (dim ? "opacity:0.75;" : ""));
      if (l) b.appendChild(pic(l, 40));
      return b;
    }
    var S = 52;
    var col = function (ls) { return el("display:flex;flex-direction:column;gap:12px", ls.map(function (l) { return slot(l, S); })); };
    var well = el("width:220px;height:" + (5 * S + 4 * 12) + "px;display:flex;align-items:center;justify-content:center;border-radius:4px;"
      + "background:radial-gradient(ellipse at 50% 70%, #3a3020 0%, #17130d 55%, #0a0806 100%);"
      + "box-shadow:inset 0 0 0 2px #0a0806, inset 0 0 0 3px #5e4e32, inset 0 0 30px #000", [doll(208)]);
    var name = el("text-align:center;font-family:Georgia,serif;font-size:20px;letter-spacing:0.2em;color:" + gold + ";margin-bottom:12px", [], "ALDRIC");
    var top = el("display:flex;gap:14px;align-items:center", [col(["d", "b", "e", "f", "i"]), well, col(["h", "g", "j"])]);
    // right column has three slots; keep it top-aligned like the left one
    top.lastChild.style.alignSelf = "flex-start";
    var lab = function (t) { return el("font-family:Georgia,serif;font-size:12px;letter-spacing:0.12em;color:#a8946a;margin:14px 0 6px", [], t); };
    var weapons = el("display:flex;gap:10px;align-items:center", [slot("a", S), slot("c", S),
      el("width:14px"), slot("k", S, true), slot(null, S, true)]);
    var pack = el("display:flex;gap:6px", [slot("l", 44)].concat([1, 2, 3, 4, 5, 6, 7].map(function () { return slot(null, 44); })));
    var left = el("padding:18px 20px;" + frame, [name, top, lab("WEAPONS"), weapons, lab("PACK"), pack]);
    // side panel: the key numbers in carved boxes
    function stat(label, value, big) {
      return el("margin-bottom:12px;padding:8px 10px;text-align:center;background:linear-gradient(#211c16,#15120e);"
        + "box-shadow:inset 0 0 0 1px #5e4e32, inset 0 0 12px #000;border-radius:3px", [
        el("font-family:Georgia,serif;font-size:11px;letter-spacing:0.14em;color:#a8946a", [], label),
        el("font-family:Georgia,serif;font-size:" + (big ? 30 : 20) + "px;color:#efe3c4;margin-top:2px", [], value)]);
    }
    var side = el("width:150px;padding:18px 14px;" + frame, [
      stat("ARMOUR CLASS", P.ac, true), stat("HIT POINTS", P.hp + " / " + P.hp_max), stat("EVASION", P.ev),
      stat("SHIELD", P.sh), stat("DAMAGE", "10"), stat("STRENGTH", P.str)]);
    page(el("display:flex;gap:10px;align-items:stretch", [left, side]));
  }

  // ------------------------------------------------------------------- Ultima
  // A tall paperdoll window: the figure fills it and wears the gear (rings
  // and amulet shown on the body), no slot boxes. Buttons down the left,
  // the name on a scroll at the bottom, a backpack that opens the item list.
  // Pointing at the figure names the piece under the pointer.
  function ultima(opt) {
    var W = 470, H = 520;
    var root = el("position:relative;width:" + W + "px;height:" + H + "px;border-radius:6px;"
      + "background:linear-gradient(135deg,#6f685c,#4f493f 45%,#5d564b);"
      + "box-shadow:inset 0 0 0 2px #2a2621, inset 0 0 0 5px #8b8371, inset 0 0 0 7px #2a2621, inset 0 0 40px rgba(0,0,0,0.6)");
    // the figure's backdrop
    var stage = at(el("width:330px;height:420px;border-radius:4px;"
      + "background:radial-gradient(ellipse at 50% 60%, #9c9482 0%, #7a7363 55%, #5e584c 100%);"
      + "box-shadow:inset 0 0 0 1px #2a2621, inset 0 0 24px rgba(0,0,0,0.45)"), 120, 20);
    root.appendChild(stage);
    var Z = 10, F = 32 * Z, fx = 120 + (330 - F) / 2, fy = 20 + (420 - F) / 2 + 6;
    root.appendChild(at(doll(F), fx, fy));
    // amulet and rings drawn on the body where they're worn
    [["h", 16, 10.2, 32], ["i", 6.4, 18.4, 30], ["j", 24, 20.2, 30]].forEach(function (p) {
      var c = pic(p[0], p[3]); c.style.filter = "drop-shadow(0 0 3px rgba(255,240,180,0.7))";
      root.appendChild(at(c, fx + p[1] * Z - p[3] / 2, fy + p[2] * Z - p[3] / 2));
    });
    // buttons down the left
    var btn = function (t, k) {
      return el("width:84px;padding:6px 0;text-align:center;font-family:Georgia,serif;font-size:13px;color:#2a2419;"
        + "background:linear-gradient(#cfc4a6,#a89c7c);border-radius:3px;box-shadow:inset 0 0 0 1px #5a5142, 0 1px 0 #2a2621",
        [], t + ' <span style="color:#6a5f48;font-family:monospace">' + k + '</span>');
    };
    root.appendChild(at(el("display:flex;flex-direction:column;gap:10px",
      [btn("Skills", "m"), btn("Abilities", "a"), btn("Spells", "I"), btn("Character", "%")]), 20, 30));
    // backpack: opens the item list
    var bag = el("width:72px;height:72px;display:flex;align-items:center;justify-content:center;border-radius:50%;"
      + "background:radial-gradient(circle,#7d7563,#4c463c);box-shadow:inset 0 0 0 1px #2a2621", []);
    bag.innerHTML = '<svg width="44" height="44" viewBox="0 0 44 44"><path d="M12 14 q10 -10 20 0 v4 h4 q2 0 2 3 v16 q0 3 -3 3 h-26 q-3 0 -3 -3 v-16 q0 -3 2 -3 h4z" fill="#6b4a2a" stroke="#2a1a0c" stroke-width="2"/><path d="M15 14 q7 -7 14 0" fill="none" stroke="#2a1a0c" stroke-width="2"/><rect x="18" y="22" width="8" height="6" rx="1" fill="#c9a55a" stroke="#2a1a0c"/></svg>';
    root.appendChild(at(bag, 26, H - 100));
    // name scroll
    var scroll = el("width:330px;padding:8px 0;text-align:center;font-family:Georgia,serif;font-size:17px;color:#2a2014;"
      + "background:linear-gradient(#efe2bd,#d6c595);border-radius:3px;"
      + "box-shadow:inset 0 0 0 1px #8a7650, -6px 0 0 -2px #b9a676, 6px 0 0 -2px #b9a676", [], "Aldric" + P.title);
    root.appendChild(at(scroll, 120, H - 58));
    // the piece under the pointer
    if (opt.hot) {
      var l = opt.hot;
      var tip = el("padding:6px 12px;background:rgba(20,16,10,0.85);border:1px solid #8b8371;border-radius:3px;"
        + "text-align:center;font-family:Georgia,serif;font-size:15px;line-height:19px;white-space:nowrap");
      tip.appendChild(el("color:#f0c060", [], nm(l)));
      FX[l].forEach(function (t) { tip.appendChild(el("color:#e8e0cc", [], t)); });
      root.appendChild(at(tip, opt.tx, opt.ty));
    }
    page(el("display:flex;justify-content:center", [root]));
  }

  // ------------------------------------------------------------ Caves of Qud
  // Text first: the body as a tree of parts, each with what it holds; the
  // item list on the right; the selected entry's description at the bottom.
  function qud(opt) {
    var BG = "#0c1416", TXT = "#9fb3ad", DIMQ = "#4f6662", HI = "#cfc041", HEAD = "#e0e0d0";
    var parts = [
      ["Head", 0, "d"], ["Neck", 0, "h"], ["Back", 0, "e"], ["Body", 0, "b"],
      ["Right Arm", 0, null], ["Right Hand", 1, "a"], ["Finger", 2, "j"],
      ["Left Arm", 0, null], ["Left Hand", 1, "c"], ["Finger", 2, "i"],
      ["Hands", 0, "f"], ["Feet", 0, "g"],
    ];
    var rows = parts.map(function (p) {
      var hot = opt.hot && opt.hot === p[2];
      var r = el("display:flex;align-items:center;height:28px;padding:0 6px;white-space:pre;" + (hot ? "background:#1d2a25;" : ""));
      r.appendChild(el("width:16px;color:" + HI, [], hot ? ">" : ""));
      r.appendChild(el("width:150px;color:" + (hot ? HI : TXT), [], new Array(p[1] * 2 + 1).join(" ") + p[0]));
      if (p[2]) {
        var c = pic(p[2], 24); c.style.marginRight = "8px"; r.appendChild(c);
        r.appendChild(el("color:" + (hot ? "#fff" : "#7ac47a"), [], nm(p[2])));
      } else r.appendChild(el("color:" + DIMQ, [], "-"));
      return r;
    });
    var left = el("flex:0 0 470px", [el("color:" + HEAD + ";margin-bottom:6px;letter-spacing:0.08em", [], "EQUIPMENT")].concat(rows));
    function cat(t) { return el("color:" + HEAD + ";margin:8px 0 2px", [], "[-] " + t); }
    function item(l) {
      return el("display:flex;align-items:center;height:28px;padding-left:18px;white-space:pre;color:" + TXT,
        [(function () { var c = pic(l, 24); c.style.marginRight = "8px"; return c; })(),
         el("", [], l + ") " + nm(l))]);
    }
    var right = el("flex:1 1 auto;border-left:1px solid #22332f;padding-left:18px",
      [el("color:" + HEAD + ";margin-bottom:6px;letter-spacing:0.08em", [], "INVENTORY"),
       cat("Hand Weapons"), item("k"), cat("Jewellery"), item("l")]);
    var stats = el("display:flex;gap:26px;padding:6px 8px;margin-bottom:12px;border-bottom:1px solid #22332f;color:" + TXT, [],
      ["AC " + P.ac, "EV " + P.ev, "SH " + P.sh, "Str " + P.str, "Int " + P.int, "Dex " + P.dex, "HP " + P.hp + "/" + P.hp_max]
        .map(function (t) { var a = t.split(" "); return a[0] + ' <span style="color:' + HEAD + '">' + a[1] + '</span>'; }).join(""));
    if (opt.top && window.sdc_qud_top) stats = window.sdc_qud_top(opt.top);
    var desc = opt.hot ? el("margin-top:14px;padding:10px 12px;border:1px solid #22332f;color:" + TXT, [
      el("color:#fff;margin-bottom:4px", [], nm(opt.hot)),
      el("", [], FX[opt.hot].join("   "))]) : null;
    var root = el("background:" + BG + ";padding:14px 16px;width:880px;font-size:15px", [stats,
      el("display:flex;gap:10px", [left, right]), desc]);
    page(root);
  }

  // ----------------------------------------------------------------- Cogmind
  // Parts grouped by kind, one line each: letter, name, a bar for how much it
  // adds, the number. Bars for the totals at the top. The selected part's
  // numbers with dotted leaders on the right.
  function cogmind(opt) {
    var BG = "#000", FG = "#c8c8c8", GRN = "#38d45a", TEAL = "#1d6e7e", DIMC = "#5a5a5a";
    function bar(v, max, w, col) {
      var n = Math.round(w * v / max);
      return el("display:inline-block;width:" + w + "px;height:10px;background:#1a1a1a;vertical-align:middle;position:relative", [
        el("position:absolute;left:0;top:0;bottom:0;width:" + n + "px;background:" + (col || GRN))]);
    }
    function head(t) {
      return el("margin:10px 0 4px;padding:1px 6px;background:" + TEAL + ";color:#000;font-weight:bold;letter-spacing:0.08em", [], t);
    }
    function part(l, val, max, label) {
      var hot = opt.hot === l;
      var r = el("display:flex;align-items:center;gap:10px;height:26px;padding:0 6px;white-space:pre;"
        + (hot ? "background:#0f2a14;" : ""));
      r.appendChild(el("width:14px;color:" + (hot ? "#fff" : GRN), [], l));
      var c = pic(l, 22); r.appendChild(c);
      r.appendChild(el("width:230px;overflow:hidden;text-overflow:ellipsis;color:" + (hot ? "#fff" : GRN), [], nm(l)));
      r.appendChild(bar(val, max, 90));
      r.appendChild(el("width:70px;text-align:right;color:" + FG, [], label));
      return r;
    }
    var left = el("flex:0 0 470px", [
      head("WEAPON"), part("a", 10, 15, "Dmg 10"), part("c", 3, 15, "SH 3"),
      head("ARMOUR"), part("b", 6, 13, "AC 6"), part("d", 1, 13, "AC 1"), part("e", 1, 13, "AC 1"),
      part("f", 1, 13, "AC 1"), part("g", 1, 13, "AC 1"),
      head("JEWELLERY"), part("h", 1, 1, "Regen+"), part("i", 1, 1, "rF+"), part("j", 3, 5, "Str +3")]);
    function total(lab, v, max) {
      return el("display:flex;align-items:center;gap:10px;height:22px", [
        el("width:30px;color:" + FG, [], lab), bar(v, max, 220), el("color:#fff", [], String(v))]);
    }
    var top = el("display:flex;gap:40px;padding:4px 6px 8px;border-bottom:1px solid #222", [
      el("", [total("AC", P.ac, 30), total("EV", P.ev, 30), total("SH", P.sh, 30)]),
      el("", [total("Str", P.str, 30), total("Int", P.int, 30), total("Dex", P.dex, 30)])]);
    function lead(k, v) {
      var r = el("display:flex;white-space:pre;color:" + FG);
      r.appendChild(el("", [], k + " "));
      r.appendChild(el("flex:1;min-width:0;overflow:hidden;color:" + DIMC, [], new Array(60).join(".")));
      r.appendChild(el("color:#fff", [], " " + v));
      return r;
    }
    var l = opt.hot || "a";
    var info = el("flex:0 0 330px;box-sizing:border-box;min-width:0;border:1px solid #2a2a2a;padding:8px 12px;align-self:flex-start;margin-top:10px", [
      el("display:flex;gap:10px;align-items:center;margin-bottom:8px", [pic(l, 32), el("color:" + GRN, [], nm(l))]),
      lead("Slot", "Weapon"), lead("Base damage", "10"), lead("Base delay", "1.4"), lead("Skill", "Long Blades"),
      lead("Enchantment", "+0")]);
    var root = el("background:" + BG + ";padding:12px 14px;width:860px;font-size:15px;border:1px solid #2a2a2a", [top,
      el("display:flex;gap:20px", [left, info])]);
    page(root);
  }

  window.sdc_mock3 = function (which, opt) {
    ({ diablo: diablo, baldur: baldur, ultima: ultima, qud: qud, cogmind: cogmind })[which](opt || {});
    return "ok";
  };
})();
