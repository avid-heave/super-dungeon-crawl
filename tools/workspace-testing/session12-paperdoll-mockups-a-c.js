// Paperdoll mockups for the inventory screen (session 12).
// Drawn into the game's real inventory popup, with the game's own item
// pictures and the character's own sprite layers. sdc_mock("A"|"B"|"C"[, opts]).
(function () {
  var D = require.s.contexts._.defined;
  var CR = D["game-local/cell_renderer"], util = D["game-local/util"];
  var P = D["game-local/player"], MK = D["game-local/map_knowledge"];

  var GOLD = "#d9b45a", EDGE = "#4d4129", DIM = "#6c6c6c", LAB = "#8f8f8f";

  function inv_by_letter(ch) {
    for (var k in P.inv) {
      var it = P.inv[k];
      if (it.letter === ch.charCodeAt(0) && it.base_type < 100 && +k < 52) return it;
    }
    return null;
  }
  function tile_canvas(tiles, size) {
    var r = new CR.DungeonCellRenderer(), c = document.createElement("canvas");
    util.init_canvas(c, r.cell_width, r.cell_height); r.init(c);
    tiles.forEach(function (t) { r.draw_main(t, 0, 0); });
    c.style.cssText = "width:" + size + "px;height:" + size + "px;image-rendering:pixelated;display:block";
    return c;
  }
  function doll_canvas(size) {
    var cell = MK.get(P.pos.x, P.pos.y).t;
    var r = new CR.DungeonCellRenderer(), c = document.createElement("canvas");
    util.init_canvas(c, r.cell_width, r.cell_height); r.init(c);
    cell.doll.forEach(function (d) { r.draw_player(d[0], 0, 0, 0, 0, d[1]); });
    c.style.cssText = "width:" + size + "px;height:" + size + "px;image-rendering:pixelated;display:block";
    return c;
  }

  // Aldric's worn gear, slot by slot (the real build would get this from the game)
  var SLOTS = {
    weapon: ["Weapon", "a"], offhand: ["Off-hand", "c"], body: ["Body", "b"],
    helmet: ["Helmet", "d"], cloak: ["Cloak", "e"], gloves: ["Gloves", "i"],
    boots: ["Boots", "j"], amulet: ["Amulet", "f"], ring1: ["Ring", "g"], ring2: ["Ring", "h"],
  };
  var EMPTY = {};   // slots to draw empty

  function row_for(letter) {
    var out = null;
    document.querySelectorAll(".menu_inventory li.selectable").forEach(function (li) {
      if (li.innerText.trim().indexOf(letter + " - ") === 0) out = li;
    });
    return out;
  }

  // one slot box: the item's picture, its letter in the corner
  function box(slot, size, opt) {
    opt = opt || {};
    var s = SLOTS[slot], it = EMPTY[slot] ? null : inv_by_letter(s[1]);
    var b = document.createElement("div");
    var hot = opt.hot === slot;
    b.style.cssText = "position:relative;width:" + size + "px;height:" + size + "px;box-sizing:border-box;"
      + "background:#0d0b08;border:1px " + (it ? "solid" : "dashed") + " " + (hot ? GOLD : it ? EDGE : "#33302a") + ";"
      + "border-radius:3px;display:flex;align-items:center;justify-content:center;"
      + (hot ? "box-shadow:0 0 0 1px " + GOLD + ", 0 0 10px rgba(217,180,90,0.35);" : "");
    if (it) {
      b.appendChild(tile_canvas(it.tile, opt.tile || 32));
      var l = document.createElement("span");
      l.textContent = s[1];
      l.style.cssText = "position:absolute;right:2px;bottom:0;font-size:12px;line-height:14px;color:"
        + (hot ? "#fff" : "#9ad07a") + ";text-shadow:0 0 2px #000,0 0 2px #000";
      b.appendChild(l);
    } else {
      var e = document.createElement("span");
      e.textContent = s[0].toLowerCase();
      e.style.cssText = "font-size:11px;color:#4a463e";
      b.appendChild(e);
    }
    if (opt.label) {
      var w = document.createElement("div");
      w.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:3px";
      var t = document.createElement("div");
      t.textContent = s[0];
      t.style.cssText = "font-size:11px;color:" + (hot ? GOLD : DIM) + ";letter-spacing:0.04em";
      w.appendChild(b); w.appendChild(t);
      return w;
    }
    return b;
  }

  function el(css, kids) {
    var d = document.createElement("div"); d.style.cssText = css || "";
    (kids || []).forEach(function (k) { d.appendChild(k); });
    return d;
  }

  function reset() {
    var m = document.querySelector(".menu_inventory");
    var old = document.getElementById("sdc_pd");
    if (old) {
      var keep = old.querySelector(".sdc_pd_list");
      while (keep.firstChild) m.appendChild(keep.firstChild);
      old.remove();
    }
    document.querySelectorAll(".menu_inventory li.hovered").forEach(function (li) { li.classList.remove("hovered"); });
    return m;
  }

  // wrap the menu's own children so the doll can sit beside or above them
  function wrap(m, dir) {
    var list = el("min-width:0;flex:1 1 auto");
    list.className = "sdc_pd_list";
    while (m.firstChild) list.appendChild(m.firstChild);
    var root = el("display:flex;flex-direction:" + dir + ";gap:22px;align-items:" + (dir === "row" ? "flex-start" : "stretch"));
    root.id = "sdc_pd";
    m.appendChild(root);
    return { root: root, list: list };
  }

  function hot_row(opt) {
    if (!opt.hot) return;
    var li = row_for(SLOTS[opt.hot][1]);
    if (li) li.classList.add("hovered");
  }

  // A: the doll in the middle, slots around it, beside the list
  function layoutA(opt) {
    var m = reset(), w = wrap(m, "row");
    var S = 46;
    var col = function (slots) {
      return el("display:flex;flex-direction:column;gap:10px", slots.map(function (s) { return box(s, S, opt); }));
    };
    var dollBox = el("width:144px;height:214px;display:flex;align-items:center;justify-content:center;"
      + "background:radial-gradient(ellipse at 50% 60%, #1d1810 0%, #0a0806 70%);border:1px solid #2a2418;border-radius:4px",
      [doll_canvas(128)]);
    var top = el("display:flex;gap:12px;align-items:flex-start", [
      col(["helmet", "cloak", "body", "gloves"]), dollBox, col(["amulet", "ring1", "ring2", "boots"])]);
    var hands = el("display:flex;gap:12px;justify-content:center;margin-top:12px",
      [box("weapon", S, opt), box("offhand", S, opt)]);
    var panel = el("flex:0 0 auto;padding:4px 2px 0", [top, hands]);
    w.root.appendChild(panel);
    w.root.appendChild(w.list);
    hot_row(opt);
  }

  // B: one strip of slots across the top, small doll at its start
  function layoutB(opt) {
    var m = reset(), w = wrap(m, "column");
    var order = ["weapon", "offhand", "body", "helmet", "cloak", "gloves", "boots", "amulet", "ring1", "ring2"];
    var o2 = Object.assign({ label: true }, opt);
    var strip = el("display:flex;gap:8px;align-items:flex-start;padding-bottom:12px;border-bottom:1px solid #2a2418", [
      el("width:64px;height:64px;margin-right:8px;margin-top:-6px", [doll_canvas(64)])
    ].concat(order.map(function (s, i) {
      var b = box(s, 44, o2);
      if (i === 2 || i === 7) b.style.marginLeft = "10px";   // hands | armour | jewellery
      return b;
    })));
    w.root.style.gap = "10px";
    w.root.appendChild(strip);
    w.root.appendChild(w.list);
    hot_row(opt);
  }

  // C: the doll takes over from the worn rows; the list keeps only what you
  // carry but aren't wearing; one line under the doll names the selected slot
  function layoutC(opt) {
    layoutA(opt);
    var m = document.querySelector(".menu_inventory");
    // hide worn rows, then any heading left with no rows under it
    var lis = Array.from(m.querySelectorAll(".sdc_pd_list li"));
    lis.forEach(function (li) {
      if (/\((worn|weapon)\)\s*$/.test(li.innerText)) li.style.display = "none";
    });
    lis.forEach(function (li, i) {
      if (!li.classList.contains("level1")) return;
      var j = i + 1, any = false;
      while (j < lis.length && !lis[j].classList.contains("level1")) {
        if (lis[j].style.display !== "none") any = true; j++;
      }
      if (!any) li.style.display = "none";
    });
    var it = opt.hot && !EMPTY[opt.hot] ? inv_by_letter(SLOTS[opt.hot][1]) : null;
    var cap = el("margin-top:14px;text-align:center;font-size:15px;color:#fff;white-space:nowrap");
    cap.innerHTML = it ? '<span style="color:' + GOLD + '">' + SLOTS[opt.hot][1] + '</span> - '
      + it.name.replace(/^(a|an) /, "") : "";
    m.querySelector("#sdc_pd > div").appendChild(cap);
  }

  window.sdc_mock = function (which, opt) {
    opt = opt || {};
    EMPTY = {};
    (opt.empty || []).forEach(function (s) { EMPTY[s] = 1; });
    ({ A: layoutA, B: layoutB, C: layoutC })[which](opt);
    var r = document.querySelector(".ui-popup-outer").getBoundingClientRect();
    return JSON.stringify({ popup: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] });
  };
})();
