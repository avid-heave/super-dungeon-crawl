// Session 16: mockups for a character picture on the main menu's
// last-played card. Capture first, in a game (load on the game page):
// __cap(9, 5) returns JSON {doll, scene} (the player's sprite alone, and the
// 9x5 cells around it, as PNG data URLs, drawn by the page's own renderer).
// Then on the main menu set window.__CAP to that object and call
// sdc_portrait_mock("A"|"B"|"C"): A framed portrait, B the map around the
// character fading into the card, C the sprite at 4x rising above the card.
window.__cap = function (w, h) {
  var D = require.s.contexts._.defined, P = D["game-local/player"], MK = D["game-local/map_knowledge"],
      CR = D["game-local/cell_renderer"], util = D["game-local/util"];
  var r = new CR.DungeonCellRenderer(), c = document.createElement("canvas");
  // the sprite alone, transparent
  util.init_canvas(c, r.cell_width, r.cell_height); r.init(c);
  var cell = MK.get(P.pos.x, P.pos.y).t;
  cell.doll.forEach(function (d) { r.draw_player(d[0], 0, 0, 0, 0, d[1]); });
  var doll = c.toDataURL("image/png");
  // the map around it, w x h cells
  var r2 = new CR.DungeonCellRenderer(), c2 = document.createElement("canvas");
  util.init_canvas(c2, r2.cell_width * w, r2.cell_height * h); r2.init(c2);
  var x0 = P.pos.x - (w - 1) / 2, y0 = P.pos.y - (h - 1) / 2;
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++)
    r2.render_cell(x0 + x, y0 + y, x * r2.cell_width, y * r2.cell_height);
  return JSON.stringify({doll: doll, scene: c2.toDataURL("image/png"), cw: r.cell_width, w: w, h: h});
};
(function () {
  var CSS = [
    // shared
    "#lobby .sdc-game-last a.sdc-game-play{position:relative}",
    "#lobby .pt-img{image-rendering:pixelated;image-rendering:crisp-edges;display:block}",
    // A: framed portrait
    "#lobby .ptA{flex:none;width:112px;height:112px;display:flex;align-items:center;justify-content:center;",
    "  border:1px solid rgba(242,232,58,.55);background:radial-gradient(circle at 50% 58%,rgba(242,232,58,.22),rgba(242,232,58,.05) 55%,rgba(0,0,0,.35) 75%);",
    "  box-shadow:inset 0 0 0 3px rgba(5,15,15,.9),inset 0 0 0 4px rgba(242,232,58,.18)}",
    // B: where you stand
    "#lobby .ptB{flex:none;width:256px;height:128px;margin:-16px 0 -16px -18px;overflow:hidden;position:relative;",
    "  -webkit-mask-image:linear-gradient(90deg,#000 55%,transparent),linear-gradient(180deg,transparent,#000 18%,#000 82%,transparent);",
    "  -webkit-mask-composite:source-in;mask-composite:intersect}",
    "#lobby .ptB img{position:absolute;left:50%;top:50%;width:576px;height:320px;transform:translate(-50%,-50%) translate(-40px,0)}",
    // C: hero
    "#lobby .ptC{flex:none;width:128px;height:96px;position:relative;margin:-16px 0 -16px 0}",
    "#lobby .ptC img.pt-img{position:absolute;left:0;bottom:4px;width:128px;height:128px;filter:drop-shadow(0 0 10px rgba(242,232,58,.25))}",
    "#lobby .ptC .pt-shadow{position:absolute;left:18px;right:18px;bottom:6px;height:14px;border-radius:50%;",
    "  background:radial-gradient(ellipse at center,rgba(0,0,0,.75),transparent 70%)}",
    "#lobby .ptC-card{margin-top:34px}"
  ].join("\n");
  function img(src, w) { var i = document.createElement("img"); i.className = "pt-img"; i.src = src; if (w) i.style.width = i.style.height = w + "px"; return i; }
  window.sdc_portrait_mock = function (v) {
    if (!document.getElementById("pt-css")) { var s = document.createElement("style"); s.id = "pt-css"; s.textContent = CSS; document.head.appendChild(s); }
    var root = document.getElementById("play_now");
    var card = root.querySelector(".sdc-game-last"), a = card.querySelector("a");
    a.querySelectorAll(".ptA,.ptB,.ptC").forEach(function (e) { e.remove(); });
    card.classList.remove("ptC-card");
    var box;
    if (v === "A") { box = document.createElement("span"); box.className = "ptA"; box.appendChild(img(__CAP.doll, 96)); }
    if (v === "B") { box = document.createElement("span"); box.className = "ptB"; var i = img(__CAP.scene); i.className = "pt-img"; box.appendChild(i); }
    if (v === "C") { box = document.createElement("span"); box.className = "ptC"; box.appendChild(Object.assign(document.createElement("span"), {className: "pt-shadow"})); box.appendChild(img(__CAP.doll)); card.classList.add("ptC-card"); }
    if (box) a.insertBefore(box, a.firstChild);
    a.focus();
    return v;
  };
})();
