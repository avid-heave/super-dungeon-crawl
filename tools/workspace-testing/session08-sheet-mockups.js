// Session 08 mockups: jewellery and talisman sheets, drawn into the game's
// real description popup. Numbers measured in the workspace game:
// wearing a +3 ring of strength and a ring of protection from fire,
// describing a +5 ring of dexterity; and a dragon-coil talisman at
// Shapeshifting 0.
(function () {
  var C = { lab: "#8f8f8f", val: "#f0f0f0", dim: "#6c6c6c", head: "#d9b45a",
            good: "#78e07a", bad: "#ff8a7a", same: "#9a9a9a" };
  function sp(c, t, x) { return '<span style="color:' + c + ';' + (x || "") + '">' + t + '</span>'; }
  function hdr(t) {
    return '<div style="margin:14px 0 4px;color:' + C.head + ';font-size:12px;letter-spacing:0.16em;'
      + 'border-bottom:1px solid #3a3320;padding-bottom:2px">' + t + '</div>';
  }
  function tags(l) {
    return '<div style="margin:6px 0 2px">' + l.map(function (t) {
      return '<span style="display:inline-block;border:1px solid #555;border-radius:10px;'
        + 'padding:0 8px;margin-right:6px;font-size:13px;color:#ccc">' + t + '</span>'; }).join("") + '</div>';
  }
  function up(t) { return sp(C.good, "▲ " + t); }
  function dn(t) { return sp(C.bad, "▼ " + t); }
  function same() { return sp(C.same, "= same"); }
  function table(cols, rows, widths) {
    var w = widths || [];
    var o = '<table style="border-collapse:collapse;margin-top:2px">';
    o += '<tr><td></td>' + cols.map(function (c, i) {
      return '<td style="padding:2px 18px 2px 0;font-size:12px;color:' + C.dim + ';letter-spacing:0.06em;'
        + 'vertical-align:bottom;' + (w[i] ? 'width:' + w[i] + 'px' : '') + '">' + c + '</td>'; }).join("") + '</tr>';
    rows.forEach(function (r) {
      o += '<tr><td style="padding:1px 22px 1px 0;color:' + C.lab + '">' + r[0] + '</td>'
        + r.slice(1).map(function (v, i) {
          return '<td style="padding:1px 18px 1px 0;color:' + (i === 0 ? C.val : "#bbb") + ';'
            + (i === 0 ? 'font-weight:bold' : '') + '">' + v + '</td>'; }).join("") + '</tr>';
    });
    return o + '</table>';
  }
  // groups: [{title, n}] (n = 1 plain column or 2 value+change); rows: label then cells;
  // a cell is a string, or [value, change] ("" change = unchanged: value dimmed)
  function table2(groups, rows, top, opt) {
    opt = opt || {};
    // fixed widths: every value column and every change column is the same
    // width, so value-to-mark gaps match; long titles wrap
    var LAB = opt.lab || 112, ONE = 70, VAL = 62, CHG = 118, W = LAB;
    var cg = '<col style="width:' + LAB + 'px">';
    groups.forEach(function (g) {
      if (g.n === 2) { var ch = g.chg || CHG;
        cg += '<col style="width:' + VAL + 'px"><col style="width:' + ch + 'px">'; W += VAL + ch; }
      else { cg += '<col style="width:' + (g.w || ONE) + 'px">'; W += g.w || ONE; }
    });
    var o = '<table style="border-collapse:collapse;margin-top:2px;table-layout:fixed;width:' + W + 'px">'
      + '<colgroup>' + cg + '</colgroup>';
    if (top) {
      o += '<tr><td></td>';
      top.forEach(function (t) {
        o += '<td colspan="' + t.span + '" style="padding:0 12px 2px 0;vertical-align:bottom">' + (t.html || "") + '</td>';
      });
      o += '</tr>';
    }
    o += '<tr><td></td>';
    groups.forEach(function (g) {
      o += '<td colspan="' + g.n + '" style="padding:2px 12px 3px 0;font-size:12px;color:' + C.dim
        + ';letter-spacing:0.06em;vertical-align:' + (g.top ? 'top' : 'bottom') + ';line-height:1.25">'
        + (g.top ? '' : '') + g.title + '</td>';
    });
    o += '</tr>';
    rows.forEach(function (r) {
      o += '<tr><td style="padding:1px 0;color:' + C.lab + '">' + r[0] + '</td>';
      r.slice(1).forEach(function (c, i) {
        var first = i === 0;
        if (Array.isArray(c)) {
          var changed = c[1] !== "";            // null: new, no mark, not dimmed
          o += '<td style="padding:1px 0;white-space:nowrap;color:' + (changed ? "#d8d8d8" : "#666") + '">' + c[0] + '</td>'
            + '<td style="padding:1px 0;white-space:nowrap">' + (c[1] || "") + '</td>';
        } else
          o += '<td style="padding:1px 0;white-space:nowrap;color:' + (first ? C.val : "#bbb") + ';'
            + (first ? 'font-weight:bold' : '') + '">' + c + '</td>';
      });
      o += '</tr>';
    });
    return o + '</table>';
  }

  function more() {
    return '<div style="margin-top:12px;color:' + C.dim + '">▸ More  ' + sp("#888", "(M)") + '   '
      + sp(C.dim, "the game's full text") + '</div>';
  }
  function wrap(o) {
    return '<div class="sdc-itemsheet" style="padding:2px 4px 4px;font-size:15px;line-height:1.45">' + o + '</div>';
  }
  function cell(v, d) { return v + (d ? '  ' + d : ''); }

  // ---- rings ---------------------------------------------------------
  var ringTop = '<div style="color:#cfcfcf">Increases the dexterity of its wearer.</div>'
    + tags(["Ring", "Dex+5"]);

  // A: one table, a column per ring you could take off
  window.mock_ring_A = function () {
    var o = ringTop + hdr("IF YOU PUT IT ON");
    o += table2([{ title: "NOW", n: 1 }, { title: "SWAP: +3 RING OF STRENGTH", n: 2 },
                 { title: "SWAP: RING OF PROTECTION FROM FIRE", n: 2 }], [
      ["Str", "10", ["7", dn("−3")], ["10", ""]],
      ["Dex", "18", ["23", up("+5")], ["23", up("+5")]],
      ["EV", "11.8", ["12.2", up("+0.4")], ["12.2", up("+0.4")]],
      ["Resist", "rF+", ["rF+", ""], ["none", dn("−rF+")]]
    ]);
    o += more();
    return wrap(o);
  };

  function pill(t) {
    return '<span style="display:inline-block;border:1px solid #6a5a30;color:#d9b45a;border-radius:8px;'
      + 'padding:0 6px;font-size:10px;letter-spacing:0.12em;line-height:15px">' + t + '</span>';
  }
  var ringRows = [
      ["Str", "10", ["7", dn("−3")], ["10", ""]],
      ["Dex", "18", ["23", up("+5")], ["23", up("+5")]],
      ["EV", "11.8", ["12.2", up("+0.4")], ["12.2", up("+0.4")]],
      ["Resist", "rF+", ["rF+", ""], ["none", dn("−rF+")]]
  ];
  // Aa: a faint grey pill inline before the name
  function ipill(t) {
    return '<span style="display:inline-block;border:1px solid #4a4a4a;color:#8a8a8a;border-radius:7px;'
      + 'padding:0 5px;font-size:10px;letter-spacing:0.08em;line-height:13px;margin-right:6px;'
      + 'vertical-align:1px;text-transform:lowercase">' + t + '</span>';
  }
  window.mock_ring_Aa = function () {
    var o = ringTop + hdr("IF YOU PUT IT ON");
    o += table2([{ title: "NOW", n: 1 },
                 { title: ipill("swap") + "+3 RING OF STRENGTH", n: 2 },
                 { title: ipill("swap") + "RING OF PROTECTION FROM FIRE", n: 2 }], ringRows);
    return wrap(o + more());
  };
  // Ab: dim lowercase "swap", the name a little brighter
  window.mock_ring_Ab = function () {
    function t(n) { return '<span style="color:#5c5c5c;letter-spacing:0;text-transform:none">vs </span>'
      + '<span style="color:#a8a8a8">' + n + '</span>'; }
    var o = ringTop + hdr("IF YOU PUT IT ON");
    // first two columns as before; both ring columns equally wider (62 + 202)
    // NOW, ring 1 and ring 2 all the same width, so the numbers sit at an even rhythm
    o += table2([{ title: "NOW", n: 1, w: 264 }, { title: t("+3 RING OF STRENGTH"), n: 2, chg: 202 },
                 { title: t("RING OF PROTECTION FROM FIRE"), n: 2, chg: 202 }], ringRows);
    return wrap(o + more());
  };

  // B: one card per choice, gains and losses in words
  window.mock_ring_B = function () {
    function card(title, gains, losses) {
      return '<div style="flex:1;border:1px solid #3a3a3a;border-radius:3px;padding:8px 12px;'
        + 'background:rgba(255,255,255,0.02)">'
        + '<div style="color:' + C.lab + ';font-size:12px;letter-spacing:0.06em;margin-bottom:4px">' + title + '</div>'
        + gains.map(function (g) { return '<div>' + sp(C.good, "+ ") + sp(C.val, g) + '</div>'; }).join("")
        + losses.map(function (g) { return '<div>' + sp(C.bad, "− ") + sp("#e8c0b8", g) + '</div>'; }).join("")
        + '</div>';
    }
    var o = ringTop + hdr("PUT ON, TAKING OFF…");
    o += '<div style="display:flex;gap:12px;margin-top:6px">'
      + card("+3 RING OF STRENGTH (LEFT)", ["Dex 18 → 23", "EV 11.8 → 12.2"], ["Str 10 → 7"])
      + card("RING OF PROTECTION FROM FIRE (RIGHT)", ["Dex 18 → 23", "EV 11.8 → 12.2"], ["Fire resistance (rF+)"])
      + '</div>';
    o += more();
    return wrap(o);
  };

  // ---- talisman --------------------------------------------------------
  var talTop = '<div style="color:#cfcfcf">Transforms the wearer into a mighty golden dragon, resistant to fire, '
    + 'cold and poison, with a breath attack that recharges as you gain XP.</div>'
    + tags(["Talisman", "Giant", "Melds all weapons and armour"]);

  function skillbar() {
    // Shapeshifting 0.0; full power from 17, maximum at 25 (track 0..27)
    var W = 420, x = function (v) { return Math.round(v / 27 * W); };
    return '<div style="margin:6px 0 2px">'
      + '<div style="position:relative;height:30px;width:' + W + 'px">'
      + '<div style="position:absolute;left:0;top:12px;width:' + W + 'px;height:4px;background:#333"></div>'
      + '<div style="position:absolute;left:' + x(17) + 'px;top:12px;width:' + (x(25) - x(17)) + 'px;height:4px;background:#5a7a3a"></div>'
      + '<div style="position:absolute;left:' + (x(0) - 1) + 'px;top:6px;width:3px;height:16px;background:#ffd84a"></div>'
      + '<div style="position:absolute;left:' + (x(17) - 1) + 'px;top:8px;width:2px;height:12px;background:#9c9"></div>'
      + '<div style="position:absolute;left:' + (x(25) - 1) + 'px;top:8px;width:2px;height:12px;background:#9c9"></div>'
      + '</div>'
      + '<div style="position:relative;height:16px;width:' + W + 'px;font-size:12px">'
      + '<span style="position:absolute;left:0;color:#ffd84a">you 0.0</span>'
      + '<span style="position:absolute;left:' + (x(17) - 30) + 'px;color:#9c9">full 17</span>'
      + '<span style="position:absolute;left:' + (x(25) - 20) + 'px;color:#9c9">max 25</span>'
      + '</div></div>';
  }

  // A: one table (now, at your skill, form at 17 / 25), caveats, then skill
  window.mock_tal_A = function () {
    var o = talTop + hdr("TRANSFORMED");
    o += table2([{ title: "NOW", n: 1 }, { title: "AT YOUR SKILL", n: 2 },
                 { title: "FORM AT 17", n: 1, w: 104 }, { title: "FORM AT 25", n: 1, w: 104 }], [
      ["Max HP", "13", ["2", dn("−85%")], "+50%", "+50%"],
      ["AC", "2.0", ["0.0", dn("−2.0")], "+12", "+18"],
      ["EV", "11.8", ["7.0", dn("−4.8")], "", ""],
      ["Str", "10", [sp(C.good, "+10"), null], "+10", "+10"],
      ["Swing time", "1.4", ["1.0", up("0.4 faster")], "", ""],
      ["Claws", "—", ["+0", null], "+8", "+18"],
      ["Breath", "—", ["3d2 ×2", null], "3d18 ×2", "3d28 ×2"],
      ["Resist", "none", [sp(C.good, "rF+ rC+ rPois"), null], "", ""]
    ]);
    o += hdr("WHILE TRANSFORMED");
    o += '<div>' + sp(C.lab, "Melds: ") + 'robe, +9 shortbow of a ziggurat</div>';
    o += '<div>' + sp(C.lab, "Mutations suppressed: ") + 'anatomy</div>';
    o += hdr("SHAPESHIFTING");
    o += skillbar();
    o += '<div style="color:#aaa">At 100% training you would reach 17 in about 11 XLs.</div>';
    o += more();
    return wrap(o);
  };

  // B: the skill bar on top; each stat's values sit right under the marks
  window.mock_tal_B = function () {
    var W = 440, L = 150;                       // bar width, label column
    var x = function (v) { return L + Math.round(v / 27 * W); };
    var marks = [[0, "YOU · 0.0", "#ffd84a"], [17, "FULL · 17", "#9c9"], [25, "MAX · 25", "#9c9"]];
    function row(lab, vals, cols)
    {
      var h = '<div style="position:relative;height:24px">'
        + '<span style="position:absolute;left:0;color:' + C.lab + '">' + lab + '</span>';
      vals.forEach(function (v, i) {
        h += '<span style="position:absolute;left:' + x(marks[i][0]) + 'px;transform:translateX('
          + (i === 0 ? '0' : '-50%') + ');color:' + (cols && cols[i] || (i === 0 ? C.val : "#cfe8c0"))
          + ';' + (i === 0 ? 'font-weight:bold' : '') + '">' + v + '</span>';
      });
      return h + '</div>';
    }
    var o = talTop + hdr("AT YOUR SKILL");
    function li(sign, t) { return '<div>' + sp(sign === "+" ? C.good : C.bad, sign + " ") + t + '</div>'; }
    o += '<div style="display:flex;gap:40px">'
      + '<div>' + li("+", "Str +10") + li("+", "rF+ rC+ rPois") + li("+", "Swing time 1.4 → 1.0")
      + li("+", "Claws +0") + li("+", "Breath 3d2 ×2") + '</div>'
      + '<div>' + li("−", "Max HP 13 → 2 (−85%)") + li("−", "AC 2.0 → 0.0") + li("−", "EV 11.8 → 7.0") + '</div>'
      + '</div>';
    o += hdr("WHILE TRANSFORMED");
    o += '<div>' + sp(C.lab, "Melds: ") + 'robe, +9 shortbow of a ziggurat</div>';
    o += '<div>' + sp(C.lab, "Mutations suppressed: ") + 'anatomy</div>';
    o += hdr("WITH MORE SHAPESHIFTING");
    // skill bar with three marks and labels above
    o += '<div style="position:relative;height:40px;margin-top:4px">';
    marks.forEach(function (m, i) {
      o += '<span style="position:absolute;left:' + x(m[0]) + 'px;top:0;font-size:12px;letter-spacing:0.06em;color:'
        + m[2] + ';transform:translateX(' + (i === 0 ? '0' : '-50%') + ')">' + m[1] + '</span>';
    });
    o += '<div style="position:absolute;left:' + L + 'px;top:24px;width:' + W + 'px;height:4px;background:#333"></div>'
      + '<div style="position:absolute;left:' + x(17) + 'px;top:24px;width:' + (x(25) - x(17)) + 'px;height:4px;background:#5a7a3a"></div>';
    marks.forEach(function (m) {
      o += '<div style="position:absolute;left:' + (x(m[0]) - 1) + 'px;top:19px;width:3px;height:14px;background:' + m[2] + '"></div>';
    });
    o += '</div>';
    o += row("Max HP", ["−85%", "+50%", "+50%"], ["#ff8a7a"]);
    o += row("AC", ["+0", "+12", "+18"]);
    o += row("Unarmed damage", ["+0", "+8", "+18"]);
    o += row("Breath attack", ["3d2 ×2", "3d18 ×2", "3d28 ×2"]);
    o += '<div style="color:#aaa;margin-top:4px">At 100% training you would reach 17 in about 11 XLs.</div>';
    o += more();
    return wrap(o);
  };

  // A+B: A's now / at-your-skill table, then B's caveats and growth
  window.mock_tal_AB = function () {
    var o = talTop + hdr("TRANSFORMED");
    // only stats you have now and in the form: before, after, change
    o += table2([{ title: "NOW", n: 1 }, { title: "AT YOUR SKILL", n: 2 }], [
      ["Max HP", "13", ["2", dn("−11")]],
      ["AC", "2.0", ["0.0", dn("−2.0")]],
      ["EV", "11.8", ["7.0", dn("−4.8")]],
      ["Str", "10", ["20", up("+10")]],
      ["Swing time", "1.4", ["1.0", up("0.4 faster")]]
    ]);
    // things you only have in the form
    function plus(t) { return '<div>' + sp(C.good, "+ ") + t + '</div>'; }
    o += '<div style="margin-top:8px">'
      + plus("Breath attack 3d2 ×2")
      + plus("Unarmed damage +0")
      + plus("rF+ rC+ rPois")
      + '</div>';
    // B's sections, unchanged
    var b = window.mock_tal_B();
    var i = b.indexOf("WHILE TRANSFORMED");
    i = b.lastIndexOf("<div", i);
    return wrap(o + b.slice(i).replace(/<\/div>$/, ""));
  };

  window.mock_put = function (name) {
    var box = document.querySelector('#ui-stack .describe-item .body .simplebar-content')
      || document.querySelector('#ui-stack .describe-item .body');
    box.innerHTML = window[name]();
    return "ok " + name;
  };
})();
