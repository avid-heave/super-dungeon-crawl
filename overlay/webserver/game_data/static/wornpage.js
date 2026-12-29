// The inventory's Worn page (session 12; the owner chose the Caves of Qud
// style mockup with stats row 1): the game's "Worn" page (the first page of
// `i`, patches/zzzzzzzzz-worn-page.patch) drawn as
//   - a stats row in four groups: Health (HP and MP bars), Defence (AC, EV,
//     SH), Attributes (Str, Int, Dex, with what the gear adds in green) and
//     From your gear (what the worn items grant: rF+, Regen, ...),
//   - EQUIPMENT: one row per slot (the owner dropped Qud's arms and
//     fingers: left and right don't matter here), in small-headed groups
//     (the owner's choice B): WEAPONS (Weapon, Offhand), ARMOUR (Head,
//     Back, Body, Hands, Feet, head to feet), JEWELLERY (Neck, Ring, Ring),
//     then gizmo/talisman after a gap; with what each holds,
//   - INVENTORY: the gear carried but not worn, by kind,
//   - the selected item (mac.18, the owner's pick of the Cogmind-style
//     mockups, fold version A): a SELECTED ITEM panel at the top of the
//     right column with its picture, name, slot, one row per number with
//     dotted leaders (the game's "info" rows, as on the stat sheets, plus
//     what taking it off would change) and chips for other properties.
//     SELECTED ITEM (key 1) and INVENTORY (key 2) fold; only foldable
//     headings get a marker (owner: "[-]" means collapsible). Group and
//     category headings are teal bars (Cogmind's). Key 3 (or the LAYOUT
//     hint at the stats row's right) switches to mac.17's look (small grey
//     group headings, the item in a box under the lists) and back; the
//     owner preferred a key on the page to another setting.
// The game's own menu stays underneath (hidden): arrow keys, letters and
// Enter work as on any inventory page, and the row the game hovers is the
// one marked here with ">". Clicking a row opens the item, as clicking its
// line in the list does. The rows, effects, gear bonuses and grants come
// from the game's "sdc_worn" message, sent just before the page.
// The page keeps inside the popup's frame: the stats row and the selected
// item stay put, EQUIPMENT and INVENTORY scroll on their own and follow the
// cursor (listscroll.js).
// Option worn_page; off shows the game's plain list.
// Debug: window.sdc_worn_last() (data shown).
define(["jquery", "comm", "./sdc_api", "./player", "./cell_renderer",
        "./util", "./stats", "./listscroll"],
function ($, comm, api, player, cr, util, stats, scroll) {
    "use strict";

    api.register_option({ key: "worn_page",
                          label: "Body view on the inventory's Worn page",
                          default: true });
    // which sections of the panel layout are folded (keys 1 and 2, or a
    // click on the heading) and which layout shows (key 3: mac.18's item
    // panel, the default, or mac.17's item box; the owner wanted a key on
    // the page rather than another setting); remembered between openings
    var fold = { panel: false, inv: false, box: false };
    try
    {
        var saved = JSON.parse(window.localStorage.getItem("sdc-worn-fold") || "{}");
        fold.panel = !!saved.panel;
        fold.inv = !!saved.inv;
        fold.box = !!saved.box;
    }
    catch (err) { }
    function save_fold()
    {
        try { window.localStorage.setItem("sdc-worn-fold", JSON.stringify(fold)); }
        catch (err) { }
    }
    function layout() { return fold.box ? "box" : "panel"; }

    var data = null;           // the last sdc_worn message
    var n_data = 0;
    var pointed = null;        // letter of the row under the pointer

    // the gear item with this letter (gear letters are their slot)
    function inv_item(letter)
    {
        var inv = player.inv || {};
        for (var k in inv)
        {
            var it = inv[k];
            if (+k < 52 && it && it.base_type !== 100
                && it.letter === letter.charCodeAt(0))
            {
                return it;
            }
        }
        return null;
    }

    function tile(letter, size)
    {
        var it = inv_item(letter);
        if (!it || !it.tile)
            return $("<span class='wp-pic'>").css({ width: size, height: size });
        var r = new cr.DungeonCellRenderer();
        var c = document.createElement("canvas");
        util.init_canvas(c, r.cell_width, r.cell_height);
        r.init(c);
        it.tile.forEach(function (t) { r.draw_main(t, 0, 0); });
        return $(c).addClass("wp-pic").css({ width: size, height: size });
    }

    function icon(name)
    {
        return $("<svg class='wp-ico' viewBox='0 0 16 16' aria-hidden='true'>"
                 + stats.icon_svg(name) + "</svg>");
    }

    // the game's menu lines: { letter: li } and the carried part, in order
    function menu_lines(m)
    {
        var by = {}, carried = [], worn = {};
        (data.rows || []).forEach(function (r) { if (r.letter) worn[r.letter] = 1; });
        $(m).find(".menu_contents li").each(function () {
            var text = $(this).text().replace(/^\s+/, "");
            var mm = /^(\S) - (.*)$/.exec(text);
            if (mm)
            {
                by[mm[1]] = this;
                if (!worn[mm[1]])
                    carried.push({ letter: mm[1], name: mm[2].replace(/^(a|an|the) /, ""),
                                   li: this });
            }
            else if (this.classList.contains("level1") && carried.length >= 0)
            {
                var head = text.replace(/\s*\(.*$/, "").trim();
                if (head)
                    carried.push({ head: head });
            }
        });
        // drop headings with nothing under them (the worn items' kinds)
        carried = carried.filter(function (c, i) {
            return !c.head || (carried[i + 1] && !carried[i + 1].head);
        });
        return { by: by, carried: carried };
    }

    function hovered_letter(m)
    {
        var li = m.querySelector(".menu_contents li.hovered");
        if (!li) return null;
        var mm = /^(\S) - /.exec($(li).text().replace(/^\s+/, ""));
        return mm ? mm[1] : null;
    }

    function open_item(view, letter)
    {
        var li = view.lines.by[letter];
        if (li)
            $(li).trigger($.Event("click", { which: 1 }));
    }

    // ------------------------------------------------------------ stats row

    function stats_row()
    {
        var p = player, adds = data.adds || {};
        var row = $("<div class='wp-stats'>");

        var health = $("<div class='wp-group wp-health'>")
            .append($("<div class='wp-head'>").text("HEALTH"));
        [["HP", p.hp, p.hp_max, "hp"], ["MP", p.mp, p.mp_max, "mp"]].forEach(function (b) {
            var pct = b[2] > 0 ? Math.max(0, Math.min(100, 100 * b[1] / b[2])) : 0;
            health.append($("<div class='wp-bar-row'>").append(
                $("<span class='wp-bar-lab'>").text(b[0]),
                $("<span class='wp-bar wp-" + b[3] + "'>").append(
                    $("<i>").css("width", pct + "%")),
                $("<span class='wp-bar-num wp-" + b[3] + "'>").text(b[1] + "/" + b[2])));
        });

        function pair(key, lab, value, cls)
        {
            var top = $("<span class='wp-pair-top'>").append(
                icon(key), $("<span class='wp-num'>").text(value));
            if (adds[key])
                top.append($("<span class='wp-add'>")
                    .text((adds[key] > 0 ? "+" : "") + adds[key]));
            return $("<span class='wp-pair " + cls + "'>").append(
                top, $("<span class='wp-lab'>").text(lab));
        }
        var def = $("<div class='wp-group'>").append(
            $("<div class='wp-head'>").text("DEFENCE"),
            $("<div class='wp-pairs'>").append(pair("ac", "AC", p.ac, "wp-def"),
                pair("ev", "EV", p.ev, "wp-def"), pair("sh", "SH", p.sh, "wp-def")));
        var att = $("<div class='wp-group'>").append(
            $("<div class='wp-head'>").text("ATTRIBUTES"),
            $("<div class='wp-pairs'>").append(pair("str", "STR", p.str, "wp-att"),
                pair("int", "INT", p.int, "wp-att"), pair("dex", "DEX", p.dex, "wp-att")));
        var grants = (data.grants || []);
        var gear = $("<div class='wp-group wp-gear'>").append(
            $("<div class='wp-head'>").text("FROM YOUR GEAR"),
            $("<div class='wp-chips'>").append(grants.length
                ? grants.map(function (g) { return $("<span class='wp-chip'>").text(g); })
                : $("<span class='wp-none'>").text("-")));
        var lay = $("<div class='wp-group wp-layout wp-fold' data-fold='box'>").append(
            $("<div class='wp-head'>").append(document.createTextNode("LAYOUT"),
                                              $("<span class='wp-kbd'>").text("3")));
        return row.append(health, def, att, gear, lay);
    }

    // ------------------------------------------- folding (panel layout)

    function fold_head(text, key, hotkey)
    {
        return $("<div class='wp-title wp-fold'>").attr("data-fold", key)
            .append($("<span class='wp-chev'>"), document.createTextNode(text),
                    $("<span class='wp-kbd'>").text(hotkey));
    }
    function apply_fold(el)
    {
        // (the item-box layout has nothing to fold)
        $(el).toggleClass("wp-folded-panel", fold.panel && !fold.box)
             .toggleClass("wp-folded-inv", fold.inv && !fold.box);
    }
    function toggle(key)
    {
        fold[key] = !fold[key];
        save_fold();
        if (key === "box")
        {
            // the other layout: draw the page again
            $(".menu_inventory").each(function () {
                if (this.__sdc_worn) { $(this.__sdc_worn.el).remove(); this.__sdc_worn = null; }
            });
            sync();
            return;
        }
        $(".sdc-worn").each(function () { apply_fold(this); });
        $(".menu_inventory").each(function () {
            if (this.__sdc_worn) steady_panel(this.__sdc_worn);
        });
    }
    // the Worn page on the topmost popup, if it is showing
    function top_view()
    {
        var pops = document.querySelectorAll("#ui-stack .ui-popup");
        var top = pops.length ? pops[pops.length - 1] : null;
        var v = top && top.querySelector(".sdc-worn");
        return v && v.offsetParent ? v : null;
    }
    // 1, 2 and 3 do nothing on the inventory screen in the game, so the
    // page keeps them: 1 folds the item panel, 2 the inventory (panel
    // layout only), 3 switches layout
    window.addEventListener("keydown", function (ev) {
        if (["1", "2", "3"].indexOf(ev.key) < 0 || ev.ctrlKey || ev.metaKey
            || ev.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName || ""))
        {
            return;
        }
        var v = top_view();
        if (!v || (ev.key !== "3" && !v.classList.contains("wp-L-panel")))
            return;
        toggle({ "1": "panel", "2": "inv", "3": "box" }[ev.key]);
        ev.preventDefault();
        ev.stopImmediatePropagation();
    }, true);

    // ------------------------------------------- the selected-item panel

    var DOTS = new Array(120).join(".");
    function lead(label, value)
    {
        return $("<div class='wp-lead'>").append(
            $("<span class='wp-lead-k'>").text(label),
            $("<span class='wp-lead-dots'>").text(DOTS),
            $("<span class='wp-lead-v'>").text(value));
    }
    // an effect string as a row ("AC+1.1" -> AC, +1.1) or null for a chip
    function fx_row(f)
    {
        var m = /^(AC|EV|SH|Str|Int|Dex|HP|MP|Slay)([+-][\d.]+)$/.exec(f);
        return m ? [m[1], m[2]] : null;
    }
    function fill_panel(body, l)
    {
        var $b = $(body).empty();
        var it = l && (data.items || {})[l];
        if (!it)
        {
            $b.append($("<div class='wp-none'>").text("-"));
            return;
        }
        var row = (data.rows || []).filter(function (r) { return r.letter === l && !r.again; })[0];
        var top = $("<div class='wp-sel-top'>").append(tile(l, 32),
            $("<span class='wp-sel-name'>").text(it.name));
        if (row)
            top.append($("<span class='wp-sel-slot'>").text(row.part));
        $b.append(top);
        var rows = (it.info || []).slice(), chips = [];
        (it.fx || []).forEach(function (f) {
            if (/^(Dmg|Delay) /.test(f)) return;   // in the info rows already
            var r = fx_row(f);
            if (r) rows.push(r); else chips.push(f);
        });
        rows.forEach(function (r) { $b.append(lead(r[0], r[1])); });
        if (it.melded)
            chips.unshift("melded");
        if (chips.length)
            $b.append($("<div class='wp-chips wp-sel-chips'>").append(chips.map(function (c) {
                return $("<span class='wp-chip'>").toggleClass("wp-chip-dim", c === "melded").text(c);
            })));
    }

    // ----------------------------------------------------------- the page

    function build(m)
    {
        var view = { lines: menu_lines(m), rows: {} };
        var items = data.items || {};
        var $v = $("<div class='sdc-worn'>");
        $v.append(stats_row());

        var eq = $("<div class='wp-eq'>").append($("<div class='wp-title'>").text("EQUIPMENT"));
        var rank = null;
        (data.rows || []).forEach(function (r) {
            // groups (owner's choice B): a small heading where a group
            // starts; rows without a group (gizmo, talisman) get a gap
            if (r.rank !== undefined && r.rank !== rank)
            {
                if (r.group)
                    eq.append($("<div class='wp-grp'>").toggleClass("wp-first", rank === null)
                              .text(r.group.toUpperCase()));
                else if (rank !== null)
                    eq.append($("<div class='wp-gap'>"));
                rank = r.rank;
            }
            var $r = $("<div class='wp-row'>").attr("data-letter", r.letter || "");
            $r.append($("<span class='wp-cur'>"),
                      $("<span class='wp-part'>").css("padding-left", (r.depth * 18) + "px")
                          .text(r.part));
            if (r.letter && items[r.letter])
            {
                var it = items[r.letter];
                $r.append(tile(r.letter, 24),
                          $("<span class='wp-key'>").text(r.letter + ")"),
                          $("<span class='wp-name'>").text(it.name));
                if (r.again || r.melded || it.melded)
                    $r.addClass("wp-dim");
                if (r.melded || it.melded)
                    $r.append($("<span class='wp-tag'>").text("melded"));
                (view.rows[r.letter] = view.rows[r.letter] || []).push($r[0]);
            }
            else
                $r.append($("<span class='wp-empty'>").text("-"));
            eq.append($r);
        });

        var panel_layout = layout() === "panel";
        var right = $("<div class='wp-inv'>");
        var carried = right;
        if (panel_layout)
        {
            var sel = $("<div class='wp-sel'>").append(
                fold_head("SELECTED ITEM", "panel", "1"),
                $("<div class='wp-sel-body wp-fold-body'>"));
            view.sel = sel.find(".wp-sel-body")[0];
            carried = $("<div class='wp-inv-body wp-fold-body'>");
            right.append(sel, fold_head("INVENTORY", "inv", "2"), carried);
        }
        else
        {
            carried = $("<div class='wp-inv-body'>");
            right.append($("<div class='wp-title'>").text("INVENTORY"), carried);
        }
        view.lines.carried.forEach(function (c) {
            if (c.head)
            {
                carried.append($("<div class='wp-cat'>").text(c.head));
                return;
            }
            var $r = $("<div class='wp-row wp-carried'>").attr("data-letter", c.letter)
                .append($("<span class='wp-cur'>"), tile(c.letter, 24),
                        $("<span class='wp-key'>").text(c.letter + ")"),
                        $("<span class='wp-name'>").text(c.name));
            (view.rows[c.letter] = view.rows[c.letter] || []).push($r[0]);
            carried.append($r);
        });
        if (!view.lines.carried.length)
            carried.append($("<div class='wp-none'>").text("-"));

        var desc = $("<div class='wp-desc'>");
        view.desc = desc[0];
        view.names = {};
        view.eq = eq[0];
        view.inv = carried[0];
        view.lines.carried.forEach(function (c) { if (c.letter) view.names[c.letter] = c.name; });

        $v.addClass(panel_layout ? "wp-L-panel" : "wp-L-box");
        $v.append($("<div class='wp-cols'>").append(eq, right));
        if (!panel_layout)
            $v.append(desc);
        apply_fold($v[0]);

        $v.on("mouseenter mousemove", ".wp-row[data-letter]", function (ev) {
            var l = this.getAttribute("data-letter");
            // only when the pointer itself moves: the lists also scroll
            // under a pointer at rest
            if (!scroll.moved(ev.originalEvent) || !l || l === pointed) return;
            pointed = l;
            mark(m);
        }).on("mouseleave", ".wp-row", function () {
            pointed = null;
            mark(m);
        }).on("click", ".wp-fold", function (ev) {
            if (ev.which === 1)
                toggle(this.getAttribute("data-fold"));
        }).on("click", ".wp-row[data-letter]", function (ev) {
            var l = this.getAttribute("data-letter");
            if (l && ev.which === 1)
                open_item(view, l);
        });
        view.el = $v[0];
        return view;
    }

    // many properties: the gear group goes on a line of its own under the
    // others instead of piling up in a narrow column
    function place_gear(v)
    {
        var chips = v.querySelector(".wp-gear .wp-chips");
        v.classList.remove("wp-gear-below");
        var row = v.querySelector(".wp-stats");
        if (chips.offsetHeight > 56 || row.scrollWidth > row.clientWidth + 1)
            v.classList.add("wp-gear-below");
    }

    // for the items in the list under it, the item panel keeps one height,
    // that of the one with most to say: the list would otherwise jump as the
    // cursor goes from item to item, and a pointer would be on another row.
    // (Worn items may need more; the pointer isn't on the list then.)
    function steady_panel(view)
    {
        if (!view.sel || view.steady || !view.sel.offsetParent) return;
        var h = 0;
        view.lines.carried.forEach(function (c) {
            if (!c.letter) return;
            fill_panel(view.sel, c.letter);
            h = Math.max(h, view.sel.offsetHeight);
        });
        view.sel.style.minHeight = h + "px";
        // (in a small window the panel gives way, down to five rows of list)
        view.inv.style.minHeight = Math.min(150, view.inv.scrollHeight) + "px";
        view.steady = true;
        fill_panel(view.sel, view.marked);
    }

    // the list a row is in
    function pane_of(view, row)
    {
        return view.eq.contains(row) ? view.eq : view.inv;
    }

    // the ">" row and the description box
    function mark(m)
    {
        var view = m && m.__sdc_worn;
        if (!view) return;
        var h = hovered_letter(m);
        if (h !== view.hovered)
        {
            // the game's cursor moved (arrow keys, paging): it takes over
            // from the pointer, and its row is brought into view
            view.hovered = h;
            pointed = null;
            show_mark(view, h);
            var r = (view.rows[h] || [])[0];
            if (r) scroll.reveal(pane_of(view, r), r);
            return;
        }
        show_mark(view, pointed || h);
    }

    function show_mark(view, l)
    {
        if (l === view.marked) return;
        view.marked = l;
        $(view.el).find(".wp-row.wp-on").removeClass("wp-on");
        (view.rows[l] || []).forEach(function (r) { r.classList.add("wp-on"); });
        if (view.sel)
        {
            fill_panel(view.sel, l);
            return;
        }
        var $d = $(view.desc).empty();
        var it = l && (data.items || {})[l];
        if (it)
        {
            $d.append($("<div class='wp-desc-name'>").text(it.name),
                      $("<div class='wp-desc-fx'>").text(
                          it.melded ? "melded" : (it.fx || []).join("   ")));
        }
        else if (l && view.names[l])
            $d.append($("<div class='wp-desc-name'>").text(view.names[l]));
    }

    // put the page on the Worn menu, take it off other pages
    function sync()
    {
        $("#ui-stack .menu_inventory").each(function () {
            var m = this;
            var title = $(m).children(".menu_title").text().trim();
            var want = /^Worn\b/.test(title) && data && api.get("worn_page");
            var view = m.__sdc_worn;
            var n_lines = $(m).find(".menu_contents li").length;
            var was = view && { eq: view.eq.scrollTop, inv: view.inv.scrollTop };
            if (view && (!want || view.data !== data || view.n_lines !== n_lines))
            {
                $(view.el).remove();
                m.__sdc_worn = null;
                view = null;
                $(m).removeClass("sdc-worn-on");
            }
            if (want && !view)
            {
                try
                {
                    view = build(m);
                    view.data = data;
                    view.n_lines = n_lines;
                    m.__sdc_worn = view;
                    $(m).children(".menu_title").after(view.el);
                    $(m).addClass("sdc-worn-on");
                    place_gear(view.el);
                    steady_panel(view);
                    if (was)
                    {
                        view.eq.scrollTop = was.eq;
                        view.inv.scrollTop = was.inv;
                    }
                }
                catch (err)
                {
                    api.warn("worn page", err);
                    return;
                }
            }
            if (view)
                mark(m);
        });
    }

    var pending = false;
    function soon()
    {
        if (pending) return;
        pending = true;
        window.requestAnimationFrame(function () { pending = false; sync(); });
    }

    // paging keys move by a screen of the list the cursor is in
    scroll.add(function (popup) {
        var v = popup.querySelector(".sdc-worn");
        var m = v && v.closest(".menu_inventory");
        var view = m && m.__sdc_worn;
        if (!view) return null;
        var r = (view.rows[hovered_letter(m)] || [])[0];
        return { menu: m, pane: r ? pane_of(view, r) : view.eq, row: r, space: true };
    });
    window.addEventListener("resize", function () {
        $(".menu_inventory").each(function () {
            if (this.__sdc_worn) place_gear(this.__sdc_worn.el);
        });
    });

    // watch the popup area (it is replaced when the game screen is rebuilt)
    var observed = null;
    var obs = new MutationObserver(function (list) {
        for (var i = 0; i < list.length; ++i)
        {
            var t = list[i].target;
            if (!(t.closest && t.closest(".sdc-worn")))
            {
                soon();
                return;
            }
        }
    });
    function watch()
    {
        var st = document.getElementById("ui-stack");
        if (!st || st === observed) return;
        obs.disconnect();
        observed = st;
        obs.observe(st, { childList: true, subtree: true, characterData: true,
                          attributes: true, attributeFilter: ["class"] });
    }
    watch();
    api.on("game_init", watch);
    api.on("setting", function (key) {
        if (key === "worn_page")
        {
            $(".menu_inventory").each(function () {
                if (this.__sdc_worn) { $(this.__sdc_worn.el).remove(); this.__sdc_worn = null; }
            });
            soon();
        }
    });
    window.setInterval(watch, 1000);

    try {
        comm.register_handlers({ sdc_worn: function (d) {
            data = d;
            n_data++;
            soon();
        } });
    }
    catch (err) { api.warn("sdc_worn handler", err); }

    window.sdc_worn_last = function () { return data; };

    return {};
});
