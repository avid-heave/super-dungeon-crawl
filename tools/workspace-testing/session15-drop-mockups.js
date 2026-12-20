// Session 15: mockups for the drop menu (selection feedback + jumping to a
// section without selecting it). Load with drive.py's load: step while the
// drop menu (d) is open, then call sdc_drop_mock("A"|"B"|"C").
// Everything shown is hand-set for Walliam's pack in the workspace (see the
// SCENE below); pictures and names come from the live player data.
//
//   A  CDDA: a TO DROP column beside the list
//   B  Cogmind: picked rows light up, a DROPPING bar at the bottom
//   C  ADOM's proposal: picked items move across to an ON THE FLOOR column
(function () {
    "use strict";
    var D = require.s.contexts._.defined;
    var player = D["game-local/player"], cr = D["game-local/cell_renderer"],
        util = D["game-local/util"];

    // slot numbers in player.inv (consumables have slots from 52)
    var SCENE = {
        tabs: [["Gear", 3], ["Potions", 2], ["Scrolls", 0], ["Evocables", 0]],
        page: 0,
        sections: [
            { name: "Hand weapons", key: ")", rows: [
                { s: 0, k: "a", tag: "weapon" }, { s: 7, k: "h", pick: 1 },
                { s: 8, k: "i", pick: 1 } ] },
            { name: "Armour", key: "[", cursor: true, rows: [
                { s: 1, k: "b", tag: "worn" }, { s: 2, k: "c", tag: "worn" },
                { s: 3, k: "d" }, { s: 4, k: "e" }, { s: 6, k: "g", pick: 1 } ] },
            { name: "Jewellery", key: "\"=", rows: [
                { s: 5, k: "f" }, { s: 9, k: "j" } ] }
        ],
        // picked on another page: 2 of the 3 potions of might
        elsewhere: [{ s: 52, k: "m", pick: 2, page: "Potions" }]
    };

    var CSS = [
        ".sdc-dm{--bg:#0c1416;--txt:#9fb3ad;--dim:#5d7570;--rule:#22332f;--hi:#cfc041;",
        "  --pick:#8fe08f;--pickbg:#173327;--teal:#2a6f7a;box-sizing:border-box;",
        "  width:min(980px,94vw);margin-top:10px;padding:12px 16px 10px;background:var(--bg);",
        "  color:var(--txt);font-size:15px;line-height:normal;white-space:normal}",
        ".sdc-dm .dm-top{display:flex;align-items:baseline;gap:18px;margin-bottom:10px}",
        ".sdc-dm .dm-title{color:#e0e0d0;letter-spacing:.08em}",
        ".sdc-dm .dm-tabs{display:flex;gap:4px}",
        ".sdc-dm .dm-tab{padding:1px 9px;border:1px solid #2a3836;border-radius:3px;color:var(--dim);font-size:13px}",
        ".sdc-dm .dm-tab.on{color:#e0e0d0;border-color:#3b5450;background:#14201f}",
        ".sdc-dm .dm-n{margin-left:6px;padding:0 5px;border-radius:8px;background:#2f5a3a;color:#dff5df;font-size:11px}",
        ".sdc-dm .dm-cat{background:var(--teal);color:#071214;font-weight:600;letter-spacing:.12em;font-size:11px;",
        "  text-transform:uppercase;padding:1px 8px;margin:10px 0 3px;display:flex;align-items:center}",
        ".sdc-dm .dm-cat:first-child{margin-top:0}",
        ".sdc-dm .dm-cat .dm-ck{margin-left:auto;letter-spacing:0;text-transform:none;font-weight:600}",
        ".sdc-dm .dm-cat.cur{outline:2px solid var(--hi);outline-offset:1px}",
        ".sdc-dm .dm-cat .dm-hint{margin-left:auto;letter-spacing:0;text-transform:none;font-weight:600;",
        "  background:#071214;color:var(--hi);padding:0 6px;border-radius:2px}",
        ".sdc-dm .dm-row{display:flex;align-items:center;height:30px;padding:0 6px;position:relative}",
        ".sdc-dm .dm-pic{width:28px;height:28px;margin-right:8px;flex:none}",
        ".sdc-dm .dm-key{width:16px;color:var(--dim);flex:none}",
        ".sdc-dm .dm-mark{width:18px;flex:none;color:#3f524e}",
        ".sdc-dm .dm-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
        ".sdc-dm .dm-tag{margin-left:8px;color:var(--dim);font-size:13px}",
        ".sdc-dm .dm-foot{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:10px;padding-top:8px;",
        "  border-top:1px solid var(--rule);font-size:13px;color:var(--dim)}",
        ".sdc-dm .dm-foot b{color:var(--txt);font-weight:normal;border:1px solid #3b5450;border-radius:3px;padding:0 4px;margin-right:4px}",
        ".sdc-dm .dm-label{position:absolute;right:16px;top:12px;color:#cfc041;font-size:12px}",
        // A ---------------------------------------------------------------
        ".sdc-dm.A .dm-cols{display:flex;gap:18px}",
        ".sdc-dm.A .dm-list{flex:1.35;min-width:0}",
        ".sdc-dm.A .dm-side{flex:1;min-width:0;border-left:1px solid var(--rule);padding-left:16px}",
        ".sdc-dm.A .dm-row.p .dm-mark{color:var(--pick);font-weight:bold}",
        ".sdc-dm.A .dm-row.p .dm-name{color:var(--pick)}",
        ".sdc-dm.A .dm-side .dm-row{height:28px}",
        ".sdc-dm.A .dm-side .dm-name{color:#e8f5e8}",
        ".sdc-dm .dm-qty{color:var(--pick);margin-right:6px;flex:none}",
        ".sdc-dm.A .dm-side .dm-from{margin-left:auto;color:var(--dim);font-size:12px;padding-left:8px}",
        ".sdc-dm.A .dm-total{margin-top:10px;color:var(--txt);font-size:13px}",
        // B ---------------------------------------------------------------
        ".sdc-dm.B .dm-row.p{background:var(--pickbg);box-shadow:inset 3px 0 0 var(--pick)}",
        ".sdc-dm.B .dm-row.p .dm-name{color:#e8f8e8}",
        ".sdc-dm.B .dm-box{width:12px;height:12px;border:1px solid #3f524e;border-radius:2px;margin-right:10px;flex:none;",
        "  display:flex;align-items:center;justify-content:center;font-size:11px;line-height:1}",
        ".sdc-dm.B .dm-row.p .dm-box{background:var(--pick);border-color:var(--pick);color:#071214}",
        ".sdc-dm.B .dm-row.p .dm-box::before{content:'\\2713';font-weight:bold}",
        ".sdc-dm.B .dm-bar{display:flex;align-items:center;gap:10px;margin-top:10px;padding:6px 10px;",
        "  background:#14261d;border:1px solid #2f5a3a;border-radius:2px}",
        ".sdc-dm.B .dm-bar .dm-what{color:#e8f8e8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
        ".sdc-dm.B .dm-bar .dm-big{color:var(--pick);font-weight:bold;letter-spacing:.1em;font-size:12px;flex:none}",
        ".sdc-dm.B .dm-bar .dm-sep{color:#4f7a5a}",
        ".sdc-dm.B .dm-bar .dm-keys{margin-left:auto;flex:none;font-size:13px;color:var(--txt)}",
        ".sdc-dm.B .dm-bar .dm-keys b{color:#071214;background:var(--pick);border-radius:2px;padding:0 4px;font-weight:600}",
        // C ---------------------------------------------------------------
        ".sdc-dm.C .dm-cols{display:flex;gap:0}",
        ".sdc-dm.C .dm-list{flex:1.2;min-width:0;padding-right:14px}",
        ".sdc-dm.C .dm-floor{flex:1;min-width:0;padding:0 12px 8px;border-left:1px solid var(--rule);",
        "  background:repeating-linear-gradient(45deg,#101a18 0 6px,#0e1715 6px 12px)}",
        ".sdc-dm.C .dm-floor .dm-cat{background:#4a5e3a;color:#0b1208}",
        ".sdc-dm.C .dm-row.p{opacity:.38}",
        ".sdc-dm.C .dm-row.p .dm-mark{color:var(--pick);opacity:1}",
        ".sdc-dm.C .dm-floor .dm-row .dm-name{color:#e8f5e8}",
        ".sdc-dm.C .dm-floor .dm-from{margin-left:auto;color:var(--dim);font-size:12px;padding-left:8px}",
        ".sdc-dm.C .dm-empty{color:var(--dim);font-size:13px;padding:6px}",
        ".sdc-dm.C .dm-total{margin-top:8px;color:var(--txt);font-size:13px;padding-left:6px}",
        ".sdc-dm.C .dm-back{margin-left:auto;padding-left:10px;flex:none;display:flex;align-items:center;gap:6px}",
        ".sdc-dm.C .dm-back b{min-width:12px;text-align:center;color:#e0e0d0;font-weight:normal;border:1px solid #4f6a5a;",
        "  border-radius:3px;padding:0 4px;background:#14201f}",
        ".sdc-dm.C .dm-backpg{color:var(--dim);font-size:12px}"
    ].join("\n");

    function pic(slot)
    {
        var it = player.inv[slot];
        var r = new cr.DungeonCellRenderer();
        var c = document.createElement("canvas");
        util.init_canvas(c, r.cell_width, r.cell_height);
        r.init(c);
        if (it && it.tile) it.tile.forEach(function (t) { r.draw_main(t, 0, 0); });
        c.className = "dm-pic";
        return c;
    }

    function el(tag, cls, text)
    {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function name_of(slot, n)
    {
        var it = player.inv[slot];
        if (n && it.quantity > 1 && n < it.quantity)
            return it.name.replace(/^\d+ /, "");   // "potions of might"
        return it.name.replace(/^(a|an) /, "");
    }

    function article(slot)
    {
        var nm = player.inv[slot].name;
        return /^\d/.test(nm) ? nm : "a " + nm.replace(/^(a|an) /, "");
    }

    function picked()
    {
        var out = [];
        SCENE.sections.forEach(function (sec) {
            sec.rows.forEach(function (r) { if (r.pick) out.push(r); });
        });
        return out.concat(SCENE.elsewhere);
    }

    function tabs()
    {
        var t = el("div", "dm-tabs");
        SCENE.tabs.forEach(function (tb, i) {
            var e = el("span", "dm-tab" + (i === SCENE.page ? " on" : ""), tb[0]);
            if (tb[1]) e.appendChild(el("span", "dm-n", String(tb[1])));
            t.appendChild(e);
        });
        return t;
    }

    function heading(sec, variant)
    {
        var h = el("div", "dm-cat" + (sec.cursor ? " cur" : ""), sec.name);
        if (sec.cursor)
        {
            var unworn = sec.rows.filter(function (r) { return !r.tag; }).length;
            h.appendChild(el("span", "dm-hint",
                             "Space: pick all " + unworn + " not worn"));
        }
        else
            h.appendChild(el("span", "dm-ck", sec.key));
        return h;
    }

    function row(r, variant)
    {
        var e = el("div", "dm-row" + (r.pick ? " p" : ""));
        e.appendChild(pic(r.s));
        if (variant === "B")
            e.appendChild(el("span", "dm-box"));
        e.appendChild(el("span", "dm-key", r.k));
        if (variant !== "B")
            e.appendChild(el("span", "dm-mark", variant === "C" && r.pick
                                                 ? "\u2192" : r.pick ? "+" : "-"));
        e.appendChild(el("span", "dm-name", name_of(r.s)));
        if (r.tag) e.appendChild(el("span", "dm-tag", r.tag));
        return e;
    }

    function list(variant)
    {
        var l = el("div", "dm-list");
        SCENE.sections.forEach(function (sec) {
            l.appendChild(heading(sec, variant));
            sec.rows.forEach(function (r) { l.appendChild(row(r, variant)); });
        });
        return l;
    }

    function picked_row(r, variant)
    {
        var e = el("div", "dm-row");
        if (variant === "C")
        {
            // C: the letter that puts it back, on the right (on another
            // page: that page's name before it, as letters are per page)
            var back = el("span", "dm-back");
            if (r.page) back.appendChild(el("span", "dm-backpg", r.page));
            back.appendChild(el("b", null, r.k));
            e.appendChild(pic(r.s));
            var it2 = player.inv[r.s];
            if (it2.quantity > 1)
                e.appendChild(el("span", "dm-qty",
                                 r.pick < it2.quantity ? r.pick + " of " + it2.quantity
                                                       : String(it2.quantity)));
            e.appendChild(el("span", "dm-name", name_of(r.s, r.pick)));
            e.appendChild(back);
            return e;
        }
        e.appendChild(pic(r.s));
        var it = player.inv[r.s];
        if (it.quantity > 1)
            e.appendChild(el("span", "dm-qty",
                             r.pick < it.quantity ? r.pick + " of " + it.quantity
                                                  : String(it.quantity)));
        e.appendChild(el("span", "dm-name", name_of(r.s, r.pick)));
        if (r.page) e.appendChild(el("span", "dm-from", r.page));
        return e;
    }

    function count_text(ps)
    {
        var n = 0;
        ps.forEach(function (r) { n += r.pick; });
        return n + " items";
    }

    function foot(extra)
    {
        var f = el("div", "dm-foot");
        var keys = [["a-z", "pick"], ["[ ) = ! ?", "jump to a section"],
                    ["\u2190 \u2192", "pages"], ["-", "clear"],
                    ["Enter", "drop"], ["Esc", "cancel"]];
        if (extra) keys = extra;
        keys.forEach(function (k) {
            var s = el("span");
            s.appendChild(el("b", null, k[0]));
            s.appendChild(document.createTextNode(k[1]));
            f.appendChild(s);
        });
        return f;
    }

    function build(variant)
    {
        var v = el("div", "sdc-dm " + variant);
        var top = el("div", "dm-top");
        top.appendChild(el("span", "dm-title", "DROP"));
        top.appendChild(tabs());
        v.appendChild(top);
        var ps = picked();
        if (variant === "A")
        {
            var cols = el("div", "dm-cols");
            cols.appendChild(list("A"));
            var side = el("div", "dm-side");
            var h = el("div", "dm-cat", "To drop");
            h.appendChild(el("span", "dm-ck", count_text(ps)));
            side.appendChild(h);
            ps.forEach(function (r) { side.appendChild(picked_row(r)); });
            side.appendChild(el("div", "dm-total",
                                "Enter drops these. - clears them all."));
            cols.appendChild(side);
            v.appendChild(cols);
            v.appendChild(foot());
        }
        else if (variant === "B")
        {
            v.appendChild(list("B"));
            var bar = el("div", "dm-bar");
            bar.appendChild(el("span", "dm-big", "DROPPING " + count_text(ps).split(" ")[0]));
            var names = ps.map(function (r) {
                var it = player.inv[r.s];
                return it.quantity > 1 ? r.pick + " " + name_of(r.s, r.pick)
                                       : name_of(r.s);
            });
            bar.appendChild(el("span", "dm-what", names.join("  \u00b7  ")));
            var k = el("span", "dm-keys");
            k.appendChild(el("b", null, "Enter"));
            k.appendChild(document.createTextNode(" drop"));
            bar.appendChild(k);
            v.appendChild(bar);
            v.appendChild(foot([["a-z", "pick"], ["[ ) = ! ?", "jump to a section"],
                                ["\u2190 \u2192", "pages"], ["-", "clear"],
                                ["Esc", "cancel"]]));
        }
        else
        {
            var cols2 = el("div", "dm-cols");
            var left = list("C");
            left.insertBefore(el("div", "dm-cat", "In your pack"), left.firstChild);
            left.firstChild.style.background = "transparent";
            left.firstChild.style.color = "#e0e0d0";
            left.firstChild.style.padding = "0 0 4px";
            cols2.appendChild(left);
            var floor = el("div", "dm-floor");
            var fh = el("div", "dm-cat", "On the floor");
            fh.style.marginTop = "0";
            fh.appendChild(el("span", "dm-ck", count_text(ps)));
            floor.appendChild(fh);
            ps.forEach(function (r) { floor.appendChild(picked_row(r, "C")); });
            floor.appendChild(el("div", "dm-total", "Press an item's letter to put it back."));
            cols2.appendChild(floor);
            v.appendChild(cols2);
            v.appendChild(foot());
        }
        return v;
    }

    window.sdc_drop_mock = function (variant) {
        var menu = document.querySelector("#ui-stack .menu_inventory");
        if (!menu) return "no menu open";
        if (!document.getElementById("sdc-dm-css"))
        {
            var st = document.createElement("style");
            st.id = "sdc-dm-css";
            st.textContent = CSS;
            document.head.appendChild(st);
        }
        Array.prototype.forEach.call(menu.children, function (c) {
            if (!c.classList.contains("sdc-dm")) c.style.display = "none";
        });
        var old = menu.querySelector(".sdc-dm");
        if (old) old.remove();
        menu.appendChild(build(variant));
        var r = menu.querySelector(".sdc-dm").getBoundingClientRect();
        return [Math.round(r.width), Math.round(r.height)];
    };

    // ---- C2 (round 3): the floor column grouped by page; only the group
    // of the page you're on has live letters (letters are per page: the
    // dagger is h on Gear, the potion of haste is h on Potions)
    var C2_CSS = [
        ".sdc-dm.C .dm-grp{display:flex;align-items:center;margin:10px 0 2px;padding:0 6px;font-size:11px;",
        "  letter-spacing:.14em;color:var(--dim)}",
        ".sdc-dm.C .dm-grp.live{color:#e0e0d0}",
        ".sdc-dm.C .dm-off .dm-name,.sdc-dm.C .dm-off .dm-qty,.sdc-dm.C .dm-off .dm-pic{opacity:.45}",
        ".sdc-dm.C .dm-off .dm-back b{color:var(--dim);border-color:#2a3836;background:transparent}",
        ".sdc-dm.C .dm-row.part{opacity:1}",
        ".sdc-dm.C .dm-row.part .dm-mark{color:var(--pick)}"
    ].join("\n");

    var POTIONS = [{ name: "Potions", key: "!", rows: [
        { s: 54, k: "h", pick: 1 }, { s: 52, k: "m", pick: 2, part: true } ] }];

    function floor_row(r, live)
    {
        var e = el("div", "dm-row" + (live ? "" : " dm-off"));
        e.appendChild(pic(r.s));
        var it = player.inv[r.s];
        if (it.quantity > 1)
            e.appendChild(el("span", "dm-qty", r.pick < it.quantity
                                                ? r.pick + " of " + it.quantity
                                                : String(it.quantity)));
        e.appendChild(el("span", "dm-name", name_of(r.s, r.pick)));
        var back = el("span", "dm-back");
        back.appendChild(el("b", null, r.k));
        e.appendChild(back);
        return e;
    }

    function build_c2(page)
    {
        var gear = SCENE.sections.map(function (sec) {
            var c = {}; for (var k in sec) c[k] = sec[k];
            if (page !== 0) c.cursor = false;
            return c;
        });
        var v = el("div", "sdc-dm C");
        var top = el("div", "dm-top");
        top.appendChild(el("span", "dm-title", "DROP"));
        var t = el("div", "dm-tabs");
        [["Gear", 3], ["Potions", 3], ["Scrolls", 0], ["Evocables", 0]].forEach(function (tb, i) {
            var e = el("span", "dm-tab" + (i === page ? " on" : ""), tb[0]);
            if (tb[1]) e.appendChild(el("span", "dm-n", String(tb[1])));
            t.appendChild(e);
        });
        top.appendChild(t);
        v.appendChild(top);
        var cols = el("div", "dm-cols");
        var left = el("div", "dm-list");
        var lab = el("div", "dm-cat", "In your pack");
        lab.style.background = "transparent"; lab.style.color = "#e0e0d0";
        lab.style.padding = "0 0 4px";
        left.appendChild(lab);
        (page === 0 ? gear : POTIONS).forEach(function (sec) {
            left.appendChild(heading(sec, "C"));
            sec.rows.forEach(function (r) {
                var e = row(r, "C");
                if (r.part)
                {
                    e.className = "dm-row part";
                    e.querySelector(".dm-mark").textContent = "#";
                    e.appendChild(el("span", "dm-tag", "1 stays"));
                }
                left.appendChild(e);
            });
        });
        cols.appendChild(left);
        var floor = el("div", "dm-floor");
        var fh = el("div", "dm-cat", "On the floor");
        fh.style.marginTop = "0";
        fh.appendChild(el("span", "dm-ck", "6 items"));
        floor.appendChild(fh);
        var groups = [["From gear", 0, []], ["From potions", 1, POTIONS[0].rows]];
        SCENE.sections.forEach(function (sec) {
            sec.rows.forEach(function (r) { if (r.pick) groups[0][2].push(r); });
        });
        groups.forEach(function (g) {
            var live = g[1] === page;
            floor.appendChild(el("div", "dm-grp" + (live ? " live" : ""), g[0].toUpperCase()));
            g[2].forEach(function (r) { floor.appendChild(floor_row(r, live)); });
        });
        floor.appendChild(el("div", "dm-total",
            "Letters put back items from this page. Click any item to put it back."));
        cols.appendChild(floor);
        v.appendChild(cols);
        v.appendChild(foot());
        return v;
    }

    window.sdc_drop_mock_c2 = function (page) {
        var menu = document.querySelector("#ui-stack .menu_inventory");
        if (!menu) return "no menu open";
        window.sdc_drop_mock("C");   // styles, hides the menu
        if (!document.getElementById("sdc-dm-css2"))
        {
            var st = document.createElement("style");
            st.id = "sdc-dm-css2"; st.textContent = C2_CSS;
            document.head.appendChild(st);
        }
        menu.querySelector(".sdc-dm").replaceWith(build_c2(page));
        var r = menu.querySelector(".sdc-dm").getBoundingClientRect();
        return [Math.round(r.width), Math.round(r.height)];
    };
})();
