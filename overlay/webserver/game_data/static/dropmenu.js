// The drop menu (session 16; the owner's pick of the session 15 mockups:
// design C, round 3, after ADOM's 2017 proposal). The game's drop menu (d)
// drawn as two columns:
//   - IN YOUR PACK: the page's items under teal section headings, each with
//     its jump key at the right. A picked item fades and gets an arrow; part
//     of a stack shows "#" and how many stay.
//   - ON THE FLOOR: everything picked, on every page, grouped by the page it
//     came from (FROM GEAR, FROM POTIONS...). Letters are per page (the
//     dagger is h on Gear, the potion of haste is h on Potions), so only the
//     group of the page you're on has bright key boxes; the others are
//     dimmed. Clicking any of them puts it back.
// Page tabs at the top carry how many items are picked on each page.
// Game side (patches/zzzzzzzzzz-drop-menu.patch): [ ) " = ! ? and the other
// item symbols jump to their section (switching page if needed) instead of
// picking every item of that kind; the section's heading is then outlined
// and Space picks all of it except what you're wearing. The game sends
// "sdc_drop" after every key: the page's rows, every pick and the armed
// section. The game's own menu stays underneath (hidden): letters, arrows,
// Space, Enter and Escape work as before, and the row the game hovers is
// the one marked here.
// The page keeps inside the popup's frame: the two columns scroll on their
// own, the pack following the cursor and the section jumps (listscroll.js);
// the tabs and the key hints stay put.
// Option drop_page; off shows the game's plain list (the jump keys stay).
// Debug: window.sdc_drop_last() (data shown).
define(["jquery", "comm", "./sdc_api", "./player", "./cell_renderer", "./util", "./listscroll"],
function ($, comm, api, player, cr, util, scroll) {
    "use strict";

    api.register_option({ key: "drop_page",
                          label: "Drop menu with pack and floor columns",
                          default: true });

    var data = null;   // the last sdc_drop message
    var n_data = 0;

    function el(tag, cls, text)
    {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function pic(slot)
    {
        var it = (player.inv || {})[slot];
        if (!it || !it.tile)
            return el("span", "dm-pic");
        var r = new cr.DungeonCellRenderer();
        var c = document.createElement("canvas");
        util.init_canvas(c, r.cell_width, r.cell_height);
        r.init(c);
        it.tile.forEach(function (t) { r.draw_main(t, 0, 0); });
        c.className = "dm-pic";
        return c;
    }

    // "a +0 dagger" -> "+0 dagger"; "3 potions of might" -> "potions of
    // might" with plural set (the count is shown on its own)
    function bare(name, plural)
    {
        name = name.replace(/^(a|an|the) /, "");
        return plural ? name.replace(/^\d+ /, "") : name;
    }

    function menu_of_view(v) { return v.closest(".menu_inventory"); }

    function hovered_index(m)
    {
        var li = m.querySelector(".menu_contents li.hovered");
        return li ? $(li).index() : -1;
    }

    function armed_now(m)
    {
        return data && data.armed >= 0 && hovered_index(m) === data.armed_hover;
    }

    function send(cmd)
    {
        comm.send_message("sdc_drop_cmd", cmd);
    }

    // ------------------------------------------------------------ the view

    function tabs()
    {
        var t = el("div", "dm-tabs");
        var counts = (data.pages || []).map(function () { return 0; });
        (data.picked || []).forEach(function (p) { counts[p.page] += p.n; });
        (data.pages || []).forEach(function (pg, i) {
            var e = el("span", "dm-tab" + (i === data.page ? " on" : "")
                               + (pg.has ? "" : " none"), pg.name);
            if (counts[i]) e.appendChild(el("span", "dm-n", String(counts[i])));
            if (pg.has && i !== data.page)
                e.setAttribute("data-page", i);
            t.appendChild(e);
        });
        return t;
    }

    function section_info(rows, hi)
    {
        // the items of the section starting at heading row hi
        var n = 0, worn = 0, picked = 0;
        for (var j = hi + 1; j < rows.length && !rows[j].head; ++j)
        {
            if (rows[j].locked) continue;
            if (rows[j].eq) { worn++; continue; }
            n++;
            if (rows[j].sel >= rows[j].qty) picked++;
        }
        return { n: n, worn: worn, all: n > 0 && picked === n };
    }

    function heading(rows, hi, armed)
    {
        var r = rows[hi];
        var h = el("div", "dm-cat" + (armed ? " cur" : ""), r.head);
        h.setAttribute("data-key", r.keys.charAt(0));
        if (armed)
        {
            var s = section_info(rows, hi);
            var hint = !s.n ? "all worn"
                     : s.n === 1 ? (s.all ? "Space: put it back"
                                    : s.worn ? "Space: pick the one not worn"
                                    : "Space: pick it")
                     : s.all ? "Space: put all " + s.n + " back"
                     : "Space: pick all " + s.n + (s.worn ? " not worn" : "");
            h.appendChild(el("span", "dm-hint", hint));
        }
        else
            h.appendChild(el("span", "dm-ck", r.keys));
        return h;
    }

    function pack_row(r, on)
    {
        var part = r.sel > 0 && r.sel < r.qty;
        var full = r.sel > 0 && !part;
        var e = el("div", "dm-row" + (full ? " p" : "") + (part ? " part" : "")
                          + (on ? " on" : "") + (r.locked ? " locked" : ""));
        e.setAttribute("data-i", r.i);
        e.appendChild(pic(r.slot));
        e.appendChild(el("span", "dm-key", r.letter));
        e.appendChild(el("span", "dm-mark", full ? "\u2192" : part ? "#" : "-"));
        e.appendChild(el("span", "dm-name", bare(r.name)));
        if (part)
            e.appendChild(el("span", "dm-tag", (r.qty - r.sel) + " stay"
                                              + (r.qty - r.sel === 1 ? "s" : "")));
        else if (r.eq)
            e.appendChild(el("span", "dm-tag", r.eq));
        return e;
    }

    function floor_row(p, live)
    {
        var e = el("div", "dm-row" + (live ? "" : " dm-off"));
        e.setAttribute("data-slot", p.slot);
        e.appendChild(pic(p.slot));
        if (p.qty > 1)
            e.appendChild(el("span", "dm-qty", p.n < p.qty ? p.n + " of " + p.qty
                                                           : String(p.qty)));
        e.appendChild(el("span", "dm-name", bare(p.name, p.qty > 1)));
        var back = el("span", "dm-back");
        back.appendChild(el("b", null, p.letter));
        e.appendChild(back);
        return e;
    }

    function foot()
    {
        var f = el("div", "dm-foot");
        [["a-z", "pick"], ["[ ) = ! ?", "jump to a section"],
         ["\u2190 \u2192", "pages"], ["-", "clear"], ["Enter", "drop"],
         ["Esc", "cancel"]].forEach(function (k) {
            var s = el("span");
            s.appendChild(el("b", null, k[0]));
            s.appendChild(document.createTextNode(k[1]));
            f.appendChild(s);
        });
        return f;
    }

    function build(m)
    {
        var rows = data.rows || [];
        var hov = hovered_index(m);
        var armed = armed_now(m);
        var v = el("div", "sdc-dm");

        var top = el("div", "dm-top");
        top.appendChild(el("span", "dm-title", "DROP"));
        top.appendChild(tabs());
        v.appendChild(top);

        var cols = el("div", "dm-cols");
        var left = el("div", "dm-list");
        left.appendChild(el("div", "dm-col-title sdc-stuck", "In your pack"));
        rows.forEach(function (r, k) {
            if (r.head)
                left.appendChild(heading(rows, k, armed && r.i === data.armed));
            else
                left.appendChild(pack_row(r, !armed && r.i === hov));
        });
        if (!rows.length)
            left.appendChild(el("div", "dm-empty", "-"));
        cols.appendChild(left);

        var floor = el("div", "dm-floor");
        var picked = data.picked || [];
        var total = 0;
        picked.forEach(function (p) { total += p.n; });
        var fh = el("div", "dm-cat sdc-stuck", "On the floor");
        if (total)
            fh.appendChild(el("span", "dm-ck", total + (total === 1 ? " item" : " items")));
        floor.appendChild(fh);
        (data.pages || []).forEach(function (pg, i) {
            var ps = picked.filter(function (p) { return p.page === i; });
            if (!ps.length) return;
            var live = i === data.page;
            floor.appendChild(el("div", "dm-grp" + (live ? " live" : ""),
                                 "FROM " + pg.name.toUpperCase()));
            ps.forEach(function (p) { floor.appendChild(floor_row(p, live)); });
        });
        if (total)
            floor.appendChild(el("div", "dm-total",
                "Letters put back items from this page. Click any item to put it back."));
        else
            floor.appendChild(el("div", "dm-empty", "Nothing yet."));
        cols.appendChild(floor);
        v.appendChild(cols);
        v.appendChild(foot());
        return v;
    }

    // after a redraw: keep both columns where they were, then follow what
    // changed: a jump to a section shows it from its heading, a moved cursor
    // shows its row, a new pick shows on the floor
    function place(m, v, old)
    {
        var list = v.querySelector(".dm-list"), floor = v.querySelector(".dm-floor");
        var was = m.__sdc_drop_was || {};
        var now = { page: data.page, hov: hovered_index(m),
                    armed: armed_now(m) ? data.armed : -1,
                    picks: (data.picked || []).map(function (p) { return p.slot; }) };
        m.__sdc_drop_was = now;
        if (old)
        {
            floor.scrollTop = old.floor;
            if (was.page === now.page)
                list.scrollTop = old.list;
        }
        var row = list.querySelector('.dm-row[data-i="' + now.hov + '"]');
        if (now.armed >= 0)
        {
            if (was.armed !== now.armed || was.page !== now.page)
            {
                var head = list.querySelector(".dm-cat.cur"), last = head;
                while (last && last.nextElementSibling
                       && last.nextElementSibling.classList.contains("dm-row"))
                {
                    last = last.nextElementSibling;
                }
                scroll.reveal(list, last);
                scroll.reveal(list, head);
            }
        }
        else if (was.hov !== now.hov || was.page !== now.page || was.armed >= 0)
            scroll.reveal(list, row);
        if (was.picks)
        {
            var fresh = now.picks.filter(function (s) { return was.picks.indexOf(s) < 0; });
            if (fresh.length)
                scroll.reveal(floor, floor.querySelector(
                    '.dm-row[data-slot="' + fresh[fresh.length - 1] + '"]'));
        }
    }

    // ------------------------------------------------------------ clicks

    $(document).on("click", ".sdc-dm .dm-list .dm-row[data-i]", function (ev) {
        if (ev.which !== 1) return;
        var m = menu_of_view(this);
        var i = +this.getAttribute("data-i");
        var li = m && m.querySelectorAll(".menu_contents li")[i];
        if (!li) return;
        // a click on the row the game hovers would otherwise reach the game
        // as Space while a section is armed (picking the whole section)
        if (armed_now(m))
            send({ disarm: true });
        $(li).trigger($.Event("click", { which: 1 }));
    }).on("click", ".sdc-dm .dm-list .dm-cat[data-key]", function (ev) {
        if (ev.which !== 1) return;
        // the first click jumps (outlines it), the second picks the section
        var m = menu_of_view(this);
        var armed = this.classList.contains("cur") && armed_now(m);
        comm.send_message("key", { keycode: armed ? 32
                                   : this.getAttribute("data-key").charCodeAt(0) });
    }).on("click", ".sdc-dm .dm-floor .dm-row[data-slot]", function (ev) {
        if (ev.which !== 1) return;
        send({ put_back: +this.getAttribute("data-slot") });
    }).on("click", ".sdc-dm .dm-tab[data-page]", function (ev) {
        if (ev.which !== 1) return;
        send({ page: +this.getAttribute("data-page") });
    });

    // Down on an outlined heading goes to its first item, which the game
    // already hovers: keep the key from moving past it
    window.addEventListener("keydown", function (ev) {
        if (ev.key !== "ArrowDown" || ev.shiftKey || ev.ctrlKey || ev.altKey
            || ev.metaKey)
        {
            return;
        }
        var pops = document.querySelectorAll("#ui-stack .ui-popup");
        var top = pops.length ? pops[pops.length - 1] : null;
        var v = top && top.querySelector(".sdc-dm:not(.sdc-sk)");
        if (!v || !v.offsetParent) return;
        var m = menu_of_view(v);
        if (!armed_now(m)) return;
        send({ disarm: true });
        data.armed = -1;
        soon();
        ev.preventDefault();
        ev.stopImmediatePropagation();
    }, true);

    // ------------------------------------------------------------ syncing

    function is_drop_menu(m)
    {
        return /^Drop what\?/.test($(m).children(".menu_title").text().trim());
    }

    function sync()
    {
        $("#ui-stack .menu_inventory").each(function () {
            var m = this;
            var want = data && api.get("drop_page") && is_drop_menu(m);
            var old = m.querySelector(":scope > .sdc-dm");
            if (!want)
            {
                if (old) old.remove();
                m.classList.remove("sdc-dm-on");
                return;
            }
            // redraw when the data, the hover or the menu's lines change
            var n_lines = m.querySelectorAll(".menu_contents li").length;
            var key = [n_data, hovered_index(m), n_lines].join(",");
            if (old && m.__sdc_drop_key === key)
                return;
            try
            {
                var v = build(m);
                var at = old && { list: old.querySelector(".dm-list").scrollTop,
                                  floor: old.querySelector(".dm-floor").scrollTop };
                if (old) old.replaceWith(v);
                else m.appendChild(v);
                m.__sdc_drop_key = key;
                m.classList.add("sdc-dm-on");
                place(m, v, at);
            }
            catch (err)
            {
                api.warn("drop menu", err);
            }
        });
    }

    var pending = false;
    function soon()
    {
        if (pending) return;
        pending = true;
        window.requestAnimationFrame(function () { pending = false; sync(); });
    }

    // paging keys move by a screen of the pack (Space picks here)
    scroll.add(function (popup) {
        var v = popup.querySelector(".sdc-dm:not(.sdc-sk)");
        var m = v && menu_of_view(v);
        if (!m) return null;
        return { menu: m, pane: v.querySelector(".dm-list"),
                 row: v.querySelector(".dm-list .dm-row"), space: false };
    });

    // watch the popup area (it is replaced when the game screen is rebuilt)
    var observed = null;
    var obs = new MutationObserver(function (list) {
        for (var i = 0; i < list.length; ++i)
        {
            var t = list[i].target;
            if (!(t.closest && t.closest(".sdc-dm")))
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
    api.on("setting", function (key) { if (key === "drop_page") soon(); });
    window.setInterval(watch, 1000);

    try {
        comm.register_handlers({ sdc_drop: function (d) {
            data = d;
            n_data++;
            soon();
        } });
    }
    catch (err) { api.warn("sdc_drop handler", err); }

    window.sdc_drop_last = function () { return data; };

    return {};
});
