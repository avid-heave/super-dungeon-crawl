// Paperdoll mockups, round 2 (session 12): the figure is the centrepiece,
// gear sits where it's worn, each item says what it does, totals alongside.
// Shown as a new first page of the inventory ("Worn"), before the game's
// own Gear page. sdc_mock2("D"|"E"[, {hot: slot}]).
(function () {
  var D = require.s.contexts._.defined;
  var CR = D["game-local/cell_renderer"], util = D["game-local/util"];
  var P = D["game-local/player"], MK = D["game-local/map_knowledge"];
  var GOLD = "#d9b45a", EDGE = "#4d4129", DIM = "#8a8a8a", NAME = "#9ad07a";

  function inv(ch) {
    for (var k in P.inv) {
      var it = P.inv[k];
      if (+k < 52 && it.base_type < 100 && it.letter === ch.charCodeAt(0)) return it;
    }
  }
  function canvas(draw, size) {
    var r = new CR.DungeonCellRenderer(), c = document.createElement("canvas");
    util.init_canvas(c, r.cell_width, r.cell_height); r.init(c); draw(r);
    c.style.cssText = "width:" + size + "px;height:" + size + "px;image-rendering:pixelated;display:block";
    return c;
  }
  function item_pic(it, size) { return canvas(function (r) { it.tile.forEach(function (t) { r.draw_main(t, 0, 0); }); }, size); }
  function doll(size) {
    var cell = MK.get(P.pos.x, P.pos.y).t;
    return canvas(function (r) { cell.doll.forEach(function (d) { r.draw_player(d[0], 0, 0, 0, 0, d[1]); }); }, size);
  }
  function el(css, kids, html) {
    var d = document.createElement("div"); d.style.cssText = css || "";
    (kids || []).forEach(function (k) { d.appendChild(k); });
    if (html) d.innerHTML = html;
    return d;
  }

  // slot: label, letter, what it does (the game's base numbers), body point on
  // the 32x32 sprite (measured on Aldric's sprite)
  var S = {
    helmet:  ["Helmet",   "d", "AC 1",                 [16, 5]],
    amulet:  ["Amulet",   "h", "Regen+",               [16, 10]],
    body:    ["Body",     "b", "AC 6",                 [17, 14]],
    cloak:   ["Cloak",    "e", "AC 1",                 [9, 24]],
    weapon:  ["Weapon",   "a", "Dmg 10 · Delay 1.4",   [5, 14]],
    offhand: ["Off-hand", "c", "SH 3",                 [25, 17]],
    gloves:  ["Gloves",   "f", "AC 1",                 [7, 18]],
    ring1:   ["Ring",     "i", "rF+",                  [7, 19]],
    ring2:   ["Ring",     "j", "Str +3",               [23, 20]],
    boots:   ["Boots",    "g", "AC 3",                 [13, 29]],
  };
  function nm(it) { return it.name.replace(/^(a|an) /, ""); }

  function slot_box(s, size, hot) {
    var it = inv(S[s][1]);
    var b = el("position:relative;flex:0 0 auto;width:" + size + "px;height:" + size + "px;box-sizing:border-box;"
      + "background:#0d0b08;border:1px solid " + (hot ? GOLD : EDGE) + ";border-radius:3px;"
      + "display:flex;align-items:center;justify-content:center;"
      + (hot ? "box-shadow:0 0 0 1px " + GOLD + ",0 0 12px rgba(217,180,90,0.4);" : ""));
    b.appendChild(item_pic(it, size >= 56 ? 48 : 32));
    var l = el("position:absolute;right:3px;bottom:1px;font-size:12px;line-height:14px;color:" + (hot ? "#fff" : NAME)
      + ";text-shadow:0 0 2px #000,0 0 2px #000");
    l.textContent = S[s][1];
    b.appendChild(l);
    b.dataset.slot = s;
    return b;
  }

  function page(title, body) {
    var m = document.querySelector(".menu_inventory");
    if (!m.__orig) { m.__orig = Array.from(m.childNodes); }
    m.innerHTML = "";
    var t = el("margin-bottom:10px;white-space:pre", [], '<span class="fg15">' + title + '</span>');
    m.appendChild(t); m.appendChild(body);
    return m;
  }

  function totals_line() {
    var parts = [["AC", P.ac], ["EV", P.ev], ["SH", P.sh], ["Str", P.str], ["Int", P.int], ["Dex", P.dex]];
    return parts.map(function (p) {
      return '<span style="color:' + DIM + '">' + p[0] + '</span> <span style="color:#fff">' + p[1] + '</span>';
    }).join('<span style="display:inline-block;width:18px"></span>')
      + '<span style="display:inline-block;width:28px"></span>'
      + '<span style="color:' + NAME + '">rF+</span><span style="display:inline-block;width:14px"></span>'
      + '<span style="color:' + NAME + '">Regen+</span>';
  }

  // D: big figure, every slot as a callout pinned to where it's worn
  function layoutD(opt) {
    var Z = 8, F = 32 * Z;                       // figure size
    var W = 900, H = 376, fx = (W - F) / 2, fy = 34;
    var stage = el("position:relative;width:" + W + "px;height:" + H + "px");
    stage.appendChild(el("position:absolute;left:" + (fx - 40) + "px;top:" + (fy - 20) + "px;width:" + (F + 80) + "px;height:" + (F + 50) + "px;"
      + "background:radial-gradient(ellipse at 50% 55%, #241d12 0%, #120e09 45%, rgba(0,0,0,0) 72%)"));
    var fig = doll(F); fig.style.position = "absolute"; fig.style.left = fx + "px"; fig.style.top = fy + "px";
    stage.appendChild(fig);
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    svg.style.cssText = "position:absolute;left:0;top:0;pointer-events:none";
    stage.appendChild(svg);
    var left = ["helmet", "weapon", "gloves", "ring1", "cloak"];
    var right = ["amulet", "body", "offhand", "ring2", "boots"];
    var B = 46, rowH = 62, top0 = 20;
    function callout(s, i, side) {
      var it = inv(S[s][1]), hot = opt.hot === s;
      var y = top0 + i * rowH;
      var box = slot_box(s, B, hot);
      var txt = el("display:flex;flex-direction:column;justify-content:center;gap:2px;"
        + (side === "L" ? "text-align:right;align-items:flex-end" : ""));
      var n = el("font-size:15px;line-height:17px;white-space:nowrap;color:" + (hot ? "#fff" : NAME)); n.textContent = nm(it);
      var e = el("font-size:13px;line-height:15px;color:" + DIM); e.textContent = S[s][2];
      txt.appendChild(n); txt.appendChild(e);
      var row = el("position:absolute;top:" + y + "px;display:flex;gap:12px;align-items:center;"
        + (side === "L" ? "right:" + (W - fx + 46) + "px" : "left:" + (fx + F + 46) + "px"));
      if (side === "L") { row.appendChild(txt); row.appendChild(box); } else { row.appendChild(box); row.appendChild(txt); }
      stage.appendChild(row);
      // leader line from the box's inner edge to the body point
      var bx = side === "L" ? fx - 46 : fx + F + 46, by = y + B / 2;
      var px = fx + S[s][3][0] * Z, py = fy + S[s][3][1] * Z;
      var mx = side === "L" ? bx + 18 : bx - 18;
      var pl = document.createElementNS(svg.namespaceURI, "polyline");
      pl.setAttribute("points", bx + "," + by + " " + mx + "," + by + " " + px + "," + py);
      pl.setAttribute("fill", "none");
      pl.setAttribute("stroke", hot ? GOLD : "rgba(217,180,90,0.38)"); pl.setAttribute("stroke-width", hot ? 1.5 : 1);
      svg.appendChild(pl);
      var dot = document.createElementNS(svg.namespaceURI, "circle");
      dot.setAttribute("cx", px); dot.setAttribute("cy", py); dot.setAttribute("r", hot ? 3.5 : 2.5);
      dot.setAttribute("fill", hot ? GOLD : "rgba(217,180,90,0.7)");
      svg.appendChild(dot);
    }
    left.forEach(function (s, i) { callout(s, i, "L"); });
    right.forEach(function (s, i) { callout(s, i, "R"); });
    var tot = el("position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:15px;padding-top:12px;border-top:1px solid #2a2418",
      [], totals_line());
    stage.appendChild(tot);
    page("Worn    (Left/Right/Tab to switch category)", stage);
  }

  // E: figure in a frame with the slots set into the frame at body height;
  // the right side shows the selected item and what all the gear adds up to
  function layoutE(opt) {
    var Z = 8, F = 32 * Z, B = 52;
    var FW = 440, FH = 400;
    var frame = el("position:relative;flex:0 0 auto;width:" + FW + "px;height:" + FH + "px;box-sizing:border-box;"
      + "border:1px solid #5a4a2a;border-radius:6px;"
      + "box-shadow:inset 0 0 0 4px #0b0906, inset 0 0 0 5px #3a2f1c, inset 0 0 60px rgba(0,0,0,0.9);"
      + "background:radial-gradient(ellipse at 50% 52%, #2a2215 0%, #14100a 50%, #0a0806 80%)");
    var fx = (FW - F) / 2, fy = (FH - F) / 2 + 4;
    var fig = doll(F); fig.style.cssText += ";position:absolute;left:" + fx + "px;top:" + fy + "px";
    frame.appendChild(fig);
    // slot positions inside the frame, at the height of the body part
    var pos = {
      helmet: [FW / 2 - B / 2, 14], amulet: [FW / 2 + 52, 52],
      cloak: [16, 66], body: [FW - 16 - B, 66],
      weapon: [16, 160], offhand: [FW - 16 - B, 160],
      gloves: [16, 240], ring1: [80, 268], ring2: [FW - 80 - B, 268],
      boots: [FW / 2 - B / 2, FH - 14 - B],
    };
    Object.keys(pos).forEach(function (s) {
      var b = slot_box(s, B, opt.hot === s);
      b.style.position = "absolute"; b.style.left = pos[s][0] + "px"; b.style.top = pos[s][1] + "px";
      frame.appendChild(b);
    });

    // right: the selected item, then what the gear adds up to
    var hs = opt.hot, hit = hs && inv(S[hs][1]);
    function hdr(t) {
      return el("margin:16px 0 6px;color:" + GOLD + ";font-size:12px;letter-spacing:0.16em;border-bottom:1px solid #3a3320;padding-bottom:2px", [], t);
    }
    function src(letters) {   // the items a number comes from, as small pictures
      return el("display:flex;gap:4px;align-items:center", letters.map(function (l) {
        var p = item_pic(inv(l), 24); p.title = l; return p;
      }));
    }
    function line(label, value, letters, colour) {
      var r = el("display:flex;align-items:center;gap:10px;min-height:26px");
      r.appendChild(el("width:58px;color:" + DIM, [], label));
      r.appendChild(el("width:70px;color:" + (colour || "#fff"), [], value));
      r.appendChild(src(letters || []));
      return r;
    }
    var info = el("flex:1 1 auto;min-width:300px;font-size:15px");
    if (hit) {
      var card = el("display:flex;gap:14px;align-items:center;padding:10px 12px;background:rgba(255,255,255,0.06);"
        + "border:1px solid #3a3320;border-radius:4px");
      card.appendChild(item_pic(hit, 64));
      card.appendChild(el("", [
        el("color:" + DIM + ";font-size:12px;letter-spacing:0.08em", [], S[hs][0].toUpperCase()),
        el("color:#fff;font-size:16px;margin:2px 0", [], '<span style="color:' + GOLD + '">' + S[hs][1] + '</span> - ' + nm(hit)),
        el("color:" + NAME, [], S[hs][2])]));
      info.appendChild(card);
    }
    info.appendChild(hdr("DEFENCE"));
    info.appendChild(line("AC", P.ac, ["b", "d", "e", "f", "g"]));
    info.appendChild(line("EV", P.ev, []));
    info.appendChild(line("SH", P.sh, ["c"]));
    info.appendChild(hdr("ATTRIBUTES"));
    info.appendChild(line("Str", P.str + ' <span style="color:' + NAME + '">+3</span>', ["j"]));
    info.appendChild(line("Int", P.int, []));
    info.appendChild(line("Dex", P.dex, []));
    info.appendChild(hdr("RESISTANCES AND MORE"));
    info.appendChild(line("rF+", "", ["i"], NAME));
    info.appendChild(line("Regen+", "", ["h"], NAME));
    var wrapd = el("display:flex;gap:26px;align-items:flex-start", [frame, info]);
    page("Worn    (Left/Right/Tab to switch category)", wrapd);
  }

  window.sdc_mock2 = function (which, opt) {
    ({ D: layoutD, E: layoutE })[which](opt || {});
    var r = document.querySelector(".ui-popup-outer").getBoundingClientRect();
    return JSON.stringify([Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]);
  };
})();
