// Scrolling for the pages drawn over the game's inventory menus: the Worn
// page (wornpage.js) and the drop menu (dropmenu.js). The skill screen
// (skillpage.js) uses reveal and moved.
// The game's own menu scrolls its lines (menu.js), but on those pages its
// lines are hidden, so it takes all of them to be on screen: it never
// scrolls, and Page Down goes to the very end. Here:
//   - reveal(pane, row): scroll the pane just enough to show the row; a row
//     right under a heading shows the heading too, as the game's menus do.
//   - pages register with add(find): Page Up/Down and the game's other
//     paging keys (> + and < ;, Space where the menu doesn't pick with it)
//     then move the cursor by one screen of the pane the cursor is in.
//   - moved(ev): whether the pointer itself moved, or the wheel is turning
//     the list under it (the cursor keys also scroll the list, and that must
//     not hand the highlight to a pointer that is just resting there).
define(["jquery", "comm"], function ($, comm) {
    "use strict";

    var HEADS = ".wp-grp, .wp-cat, .dm-cat, .dm-grp";

    function reveal(pane, row)
    {
        if (!pane || !row || pane.scrollHeight <= pane.clientHeight) return;
        var p = pane.getBoundingClientRect();
        var first = row;
        while (first.previousElementSibling
               && first.previousElementSibling.matches(HEADS))
        {
            first = first.previousElementSibling;
        }
        // the very first row: all the way up, titles included
        if (pane.querySelector(".wp-row, .dm-row") === row)
            pane.scrollTop = 0;
        // a title that stays at the top of the pane covers part of it
        var stuck = pane.querySelector(":scope > .sdc-stuck");
        var top = p.top + pane.clientTop + (stuck ? stuck.offsetHeight : 0);
        var bottom = p.top + pane.clientTop + pane.clientHeight;
        var a = first.getBoundingClientRect().top - 4;
        var b = row.getBoundingClientRect().bottom + 4;
        if (a < top)
            pane.scrollTop -= top - a;
        else if (b > bottom)
            pane.scrollTop += Math.min(b - bottom, a - top);
    }

    var last_x = null, last_y = null, wheel_at = 0;
    window.addEventListener("wheel", function () { wheel_at = Date.now(); },
                            { capture: true, passive: true });
    function moved(ev)
    {
        var m = ev.screenX !== last_x || ev.screenY !== last_y
                || Date.now() - wheel_at < 400;
        last_x = ev.screenX;
        last_y = ev.screenY;
        return m;
    }

    // find(popup) -> { menu, pane, row, space } for the page on it, or null
    var finders = [];
    function add(find) { finders.push(find); }

    function page(v, dir)
    {
        var lis = Array.from(v.menu.querySelectorAll(".menu_contents li.selectable"));
        if (!lis.length) return;
        var cur = lis.findIndex(function (l) { return l.classList.contains("hovered"); });
        var row_h = v.row ? v.row.offsetHeight : 28;
        var n = Math.max(1, Math.floor(v.pane.clientHeight / (row_h || 28)) - 1);
        var to = Math.max(0, Math.min(lis.length - 1, Math.max(cur, 0) + dir * n));
        // the menu's own arrow keys, so that it stays in step; each would
        // tell the game where the cursor is, and twenty such messages at
        // once can jam the game's connection (it answers each with the whole
        // list), so only the last one is sent
        var send = comm.send_message, last = null;
        comm.send_message = function (msg, d) {
            if (msg === "menu_hover") last = d;
            else send.apply(comm, arguments);
        };
        try
        {
            for (var i = Math.max(cur, 0); i !== to; i += dir)
                $(document).trigger($.Event("game_keydown.menu",
                                            { which: dir > 0 ? 40 : 38 }));
        }
        finally { comm.send_message = send; }
        if (last) comm.send_message("menu_hover", last);
    }

    window.addEventListener("keydown", function (ev) {
        if (ev.ctrlKey || ev.metaKey || ev.altKey
            || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName || ""))
        {
            return;
        }
        var dir = /^(PageDown|>|\+)$/.test(ev.key) || ev.key === " " ? 1
                : /^(PageUp|<|;)$/.test(ev.key) ? -1 : 0;
        if (!dir) return;
        var pops = document.querySelectorAll("#ui-stack .ui-popup");
        var top = pops.length ? pops[pops.length - 1] : null;
        if (!top) return;
        for (var i = 0; i < finders.length; ++i)
        {
            var v = finders[i](top);
            if (!v || !v.pane || !v.pane.offsetParent) continue;
            if (ev.key === " " && !v.space) return;
            page(v, dir);
            ev.preventDefault();
            ev.stopImmediatePropagation();
            return;
        }
    }, true);

    return { reveal: reveal, moved: moved, add: add };
});
