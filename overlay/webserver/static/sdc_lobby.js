// Super Dungeon Crawl lobby: saved characters and new-game cards.
//
// Every host (the webtiles server, the Windows exe, the Android app) sends
// the same "set_game_links" content: a hidden #sdc-lobby-data element whose
// data-lobby attribute holds JSON. client.js (patched by patch_client.py)
// calls window.sdc_lobby.render() on #play_now before binding its links.
//
//   {
//     "user":  "player",
//     "chars": [{"name", "mode", "game", "desc", "playing"}],
//     "modes": [{"game", "mode", "label", "rc"}],
//     "error": "optional message",
//     "notice": "optional message that isn't an error" (e.g. "Restored ..."),
//     "backups": Mac app only: [{"name", "saved", "ended" ("dead", "quit",
//                "won", "bailed out" or ""), "ended_time", "points": [{"file",
//                "place", "xl", "turn", "time", "why", "desc", "before"}]}],
//                points newest first (see macos/localserver.c)
//     "local": true for the Windows / Android apps (no accounts),
//     "version": optional label for the bottom-right corner (the Mac app
//                sends its build number, e.g. "1.7.1-mac.4 · Stone Soup 0.35.0")
//   }
//
// Keyboard: the arrow keys move between the cards, Enter or Space opens one,
// Escape closes a new-game name box. The first card has focus when the lobby
// appears. (WebKit, as in the Mac app, does not Tab to links by default, so
// Tab and Shift+Tab also step through the cards.)
//
// A character plays as "#play-<game>~<name>"; the server splits it. "mode" is
// crawl's game type (normal, seeded, tutorial, hints, sprint, descent).
// Normal, seeded, tutorial and hints share one save slot per name; sprint and
// descent have their own.
(function () {
    "use strict";

    var NAME_RE = /^[A-Za-z0-9_-]{1,20}$/;
    var MODE_LABELS = {
        normal: "Dungeon", seeded: "Seeded", tutorial: "Tutorial",
        hints: "Hints", sprint: "Sprint", descent: "Descent"
    };
    var MODE_DESCS = {
        normal: "The full dungeon",
        seeded: "Choose the dungeon's seed",
        tutorial: "Learn the basics",
        hints: "A normal game with hints",
        sprint: "A short, fast dungeon",
        descent: "Down only, no going back"
    };

    function slot(mode)
    {
        return mode === "sprint" || mode === "descent" ? mode : "main";
    }

    function el(tag, cls, text)
    {
        var e = document.createElement(tag);
        if (cls)
            e.className = cls;
        if (text != null)
            e.textContent = text;
        return e;
    }

    function play(game, name)
    {
        location.hash = "#play-" + game + (name ? "~" + name : "");
    }

    function cap(s)
    {
        return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
    }

    function char_card(c)
    {
        var card = el("div", "sdc-game " + (c.playing ? "sdc-game-playing"
                                                      : "sdc-game-continue"));
        var a = el("a", "sdc-game-play");
        a.href = "#play-" + c.game + "~" + c.name;
        var head = el("span", "sdc-game-head");
        head.appendChild(el("span", "sdc-game-name", c.name));
        head.appendChild(el("span", "sdc-game-tag",
                            c.playing ? "Playing" : "Continue"));
        a.appendChild(head);
        // crawl's short_desc is "Name, a level 3 Gnoll Fighter"
        var desc = c.desc || "";
        if (desc.toLowerCase().indexOf(c.name.toLowerCase() + ", ") === 0)
            desc = desc.slice(c.name.length + 2);
        a.appendChild(el("span", "sdc-game-desc",
                         c.playing ? "Game in progress" : cap(desc)));
        if (c.mode !== "normal")
            a.appendChild(el("span", "sdc-game-mode",
                             MODE_LABELS[c.mode] || c.mode));
        card.appendChild(a);
        return card;
    }

    function mode_card(m, data, taken)
    {
        var card = el("div", "sdc-game sdc-game-new");
        var a = el("a", "sdc-game-play");
        a.href = "javascript:";
        var head = el("span", "sdc-game-head");
        head.appendChild(el("span", "sdc-game-name", m.label));
        head.appendChild(el("span", "sdc-game-tag", "New"));
        a.appendChild(head);
        a.appendChild(el("span", "sdc-game-desc", MODE_DESCS[m.mode] || ""));
        card.appendChild(a);

        var form = el("form", "sdc-newchar");
        form.hidden = true;
        var input = el("input", "text");
        input.type = "text";
        input.maxLength = 20;
        input.placeholder = "Character name";
        input.autocomplete = "off";
        input.spellcheck = false;
        input.setAttribute("autocapitalize", "words");
        input.setAttribute("aria-label", "Character name for " + m.label);
        var go = el("button", "button", "Start");
        go.type = "submit";
        var msg = el("div", "sdc-newchar-msg");
        var row = el("div", "sdc-newchar-row");
        row.appendChild(input);
        row.appendChild(go);
        form.appendChild(row);
        form.appendChild(msg);
        card.appendChild(form);

        function taken_here(name)
        {
            var used = taken[slot(m.mode)] || {};
            return used[name.toLowerCase()];
        }

        a.addEventListener("click", function (ev) {
            ev.preventDefault();
            var open = !form.hidden;
            document.querySelectorAll("#play_now .sdc-newchar").forEach(
                function (f) { f.hidden = true; });
            if (open)
                return;
            form.hidden = false;
            msg.textContent = "";
            if (!input.value && data.user && NAME_RE.test(data.user)
                && !taken_here(data.user))
            {
                input.value = data.user;
            }
            input.focus();
            input.select();
        });
        input.addEventListener("keydown", function (ev) {
            if (ev.key !== "Escape")
                return;
            ev.preventDefault();
            ev.stopPropagation();
            form.hidden = true;
            a.focus();
        });
        form.addEventListener("submit", function (ev) {
            ev.preventDefault();
            var name = input.value.trim();
            if (!NAME_RE.test(name))
            {
                msg.textContent = "1-20 letters, digits, - or _";
                return;
            }
            var other = taken_here(name);
            if (other)
            {
                msg.textContent = name + " already has a "
                    + (MODE_LABELS[other] || other).toLowerCase()
                    + " game saved: continue it above, or pick another name";
                return;
            }
            play(m.game, name);
        });
        return card;
    }

    // ---- save backups (Mac app, session 09) --------------------------------

    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
                  "Sep", "Oct", "Nov", "Dec"];
    var ENDED = { dead: "Died", quit: "Quit", won: "Won",
                  "bailed out": "Left the dungeon" };

    function when(t)
    {
        if (!t)
            return "";
        var d = new Date(t * 1000), now = new Date();
        var hm = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
        if (d.toDateString() === now.toDateString())
            return hm;
        return MONTHS[d.getMonth()] + " " + d.getDate() + " " + hm;
    }

    function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }

    function backup_card(b, panel)
    {
        var card = el("div", "sdc-game sdc-game-backup");
        var a = el("a", "sdc-game-play");
        a.href = "javascript:";
        var head = el("span", "sdc-game-head");
        head.appendChild(el("span", "sdc-game-name", b.name));
        // the tag says how the character ended; none while it has a save
        if (!b.saved && b.ended)
            head.appendChild(el("span", "sdc-game-tag sdc-bk-ended",
                                (ENDED[b.ended] || cap(b.ended)) + " " + when(b.ended_time)));
        a.appendChild(head);
        a.appendChild(el("span", "sdc-game-desc",
                         plural((b.points || []).length, "restore point")));
        card.appendChild(a);
        a.addEventListener("click", function (ev) {
            ev.preventDefault();
            if (panel.sdc_for === b.name && !panel.hidden)
            {
                panel.hidden = true;
                return;
            }
            show_points(b, panel, a);
        });
        return card;
    }

    function show_points(b, panel, from)
    {
        panel.textContent = "";
        panel.sdc_for = b.name;
        panel.sdc_from = from;
        panel.hidden = false;
        var last = !b.saved && b.ended === "dead";
        (b.points || []).forEach(function (pt, i) {
            var row = el("div", "sdc-bk-row");
            var a = el("a", "sdc-game-play sdc-bk-point");
            a.href = "javascript:";
            a.appendChild(el("span", "sdc-bk-time", when(pt.time)));
            if (pt.before)
            {
                a.appendChild(el("span", "sdc-bk-note", "before restore"));
                var d = pt.desc || "";
                if (d.toLowerCase().indexOf(b.name.toLowerCase() + ", ") === 0)
                    d = d.slice(b.name.length + 2);
                a.appendChild(el("span", "sdc-bk-desc", cap(d)));
            }
            else
            {
                a.appendChild(el("span", "sdc-bk-place", pt.place));
                a.appendChild(el("span", "sdc-bk-xl", "XL" + pt.xl));
                a.appendChild(el("span", "sdc-bk-turn",
                                 "turn " + Number(pt.turn).toLocaleString("en-US")));
                if (last && i === 0)
                    a.appendChild(el("span", "sdc-bk-note", "last before death"));
            }
            row.appendChild(a);
            var ask = el("div", "sdc-bk-ask");
            ask.hidden = true;
            row.appendChild(ask);
            a.addEventListener("click", function (ev) {
                ev.preventDefault();
                panel.querySelectorAll(".sdc-bk-ask").forEach(function (q) { q.hidden = true; });
                ask.textContent = "";
                ask.appendChild(el("span", "sdc-bk-q",
                    b.saved ? "Restore? Your current save is kept as a backup."
                            : "Restore " + b.name + " to this point?"));
                var yes = el("a", "sdc-game-play sdc-bk-btn", "Restore");
                yes.href = "javascript:";
                var no = el("a", "sdc-game-play sdc-bk-btn sdc-bk-cancel", "Cancel");
                no.href = "javascript:";
                ask.appendChild(yes);
                ask.appendChild(no);
                ask.hidden = false;
                yes.addEventListener("click", function (e2) {
                    e2.preventDefault();
                    ask.textContent = "";
                    ask.appendChild(el("span", "sdc-bk-q", "Restoring…"));
                    try
                    {
                        window.socket.send(JSON.stringify({ msg: "sdc_restore",
                                                            name: b.name, file: pt.file }));
                    }
                    catch (err)
                    {
                        ask.textContent = "Couldn't reach the game's server.";
                    }
                });
                no.addEventListener("click", function (e2) {
                    e2.preventDefault();
                    ask.hidden = true;
                    a.focus();
                });
                yes.focus();
            });
            panel.appendChild(row);
        });
        var first = panel.querySelector(".sdc-bk-point");
        if (first)
            first.focus();
    }

    // Escape inside the backups list: close the question, then the list
    function backups_escape()
    {
        var panel = document.querySelector("#play_now .sdc-bk-panel");
        if (!panel || panel.hidden)
            return false;
        var open = Array.prototype.filter.call(panel.querySelectorAll(".sdc-bk-ask"),
                                               function (q) { return !q.hidden; })[0];
        if (open)
        {
            open.hidden = true;
            var p = open.parentNode.querySelector(".sdc-bk-point");
            if (p)
                p.focus();
            return true;
        }
        panel.hidden = true;
        if (panel.sdc_from && panel.sdc_from.isConnected)
            panel.sdc_from.focus();
        return true;
    }

    function rc_link(m)
    {
        var a = el("a", "edit_rc_link sdc-rc-link", "Edit options (RC)");
        a.href = "javascript:";
        a.setAttribute("data-game_id", m.game);
        return a;
    }

    function render(root)
    {
        root = root && root.jquery ? root[0] : root;
        if (!root)
            return;
        var holder = root.querySelector("#sdc-lobby-data");
        if (!holder)
            return;
        var data;
        try
        {
            data = JSON.parse(holder.getAttribute("data-lobby"));
        }
        catch (e)
        {
            return;
        }
        // "Edit RC" links the server sent: client.js may have bound them
        // already (an unpatched, cached client.js binds before we run)
        var sent_rc = {};
        root.querySelectorAll(".edit_rc_link").forEach(function (a) {
            sent_rc[a.getAttribute("data-game_id")] = a;
        });
        root.textContent = "";
        // the Windows and Android apps have no accounts: no login bar
        document.body.classList.toggle("sdc-local", !!data.local);

        // names already used per save slot (lowercase: Windows saves are
        // case-insensitive files)
        var taken = {};
        (data.chars || []).forEach(function (c) {
            var s = slot(c.mode);
            (taken[s] = taken[s] || {})[c.name.toLowerCase()] = c.mode;
        });

        if (data.error)
            root.appendChild(el("div", "sdc-lobby-error", data.error));
        if (data.notice)
            root.appendChild(el("div", "sdc-lobby-notice", data.notice));

        var chars = data.chars || [];
        if (chars.length)
        {
            root.appendChild(el("h2", "sdc-section-title", "Continue"));
            var grid = el("div", "sdc-games");
            chars.forEach(function (c) { grid.appendChild(char_card(c)); });
            root.appendChild(grid);
        }

        var backups = (data.backups || []).filter(function (b) {
            return b.points && b.points.length;
        });
        if (backups.length)
        {
            root.appendChild(el("h2", "sdc-section-title", "Backups"));
            var bgrid = el("div", "sdc-games");
            var panel = el("div", "sdc-bk-panel");
            panel.hidden = true;
            backups.forEach(function (b) { bgrid.appendChild(backup_card(b, panel)); });
            root.appendChild(bgrid);
            root.appendChild(panel);
        }

        root.appendChild(el("h2", "sdc-section-title", "New game"));
        var modes = el("div", "sdc-games");
        (data.modes || []).forEach(function (m) {
            modes.appendChild(mode_card(m, data, taken));
        });
        root.appendChild(modes);

        var rc = (data.modes || []).filter(function (m) { return m.rc; });
        if (rc.length)
        {
            var links = el("div", "sdc-rc-links");
            rc.forEach(function (m) {
                var a = sent_rc[m.game];
                if (a)
                {
                    a.className = "edit_rc_link sdc-rc-link";
                    a.textContent = "Edit options (RC)";
                }
                links.appendChild(a || rc_link(m));
            });
            root.appendChild(links);
        }

        if (data.version)
            root.appendChild(el("div", "sdc-version", data.version));

        focus_first(root);
    }

    // ---- keyboard ----------------------------------------------------------

    function cards()
    {
        var root = document.getElementById("play_now");
        if (!root || !root.offsetParent)      // lobby hidden (in a game)
            return [];
        return Array.prototype.slice.call(
            root.querySelectorAll(".sdc-game-play"));
    }

    // a visible text field has focus (the stock page focuses the login box,
    // which the local apps then hide: that one doesn't count)
    function typing(t)
    {
        return !!t && !!t.offsetParent
            && (t.isContentEditable
                || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    }

    function dialog_open()
    {
        // the account / RC dialogs and the stock prompts
        var open = false;
        document.querySelectorAll(".floating_dialog, #prompt").forEach(
            function (d) { if (d.offsetParent) open = true; });
        return open;
    }

    // The lobby is often rendered while still hidden (client.js shows it
    // afterwards), and a hidden element can't take focus: retry for a while.
    var focus_timer = null;
    function focus_first(root)
    {
        clearTimeout(focus_timer);
        var tries = 0;
        (function attempt() {
            // not while the player is typing (a login box on the web server)
            // or has already picked a card
            var act = document.activeElement;
            if (typing(act) || dialog_open()
                || (act && act.classList.contains("sdc-game-play")))
                return;
            var first = root.querySelector(".sdc-game-play");
            if (!first || !first.isConnected)
                return;
            first.focus({ preventScroll: true });
            if (document.activeElement !== first && ++tries < 50)
                focus_timer = setTimeout(attempt, 100);
        })();
    }

    // The nearest card in a direction, by the cards' positions on screen, so
    // it follows the grid however many columns the window fits.
    function neighbour(from, list, dir)
    {
        var r = from.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var best = null, best_d = Infinity;
        list.forEach(function (c) {
            if (c === from)
                return;
            var q = c.getBoundingClientRect();
            var x = q.left + q.width / 2, y = q.top + q.height / 2;
            var dx = x - cx, dy = y - cy;
            var along, across;
            if (dir === "left")       { along = -dx; across = dy; }
            else if (dir === "right") { along = dx;  across = dy; }
            else if (dir === "up")    { along = -dy; across = dx; }
            else                      { along = dy;  across = dx; }
            if (along < 4)
                return;
            // stay in the same row / column where possible
            var d = along + Math.abs(across) * 3;
            if (d < best_d)
            {
                best_d = d;
                best = c;
            }
        });
        return best;
    }

    var DIRS = { ArrowLeft: "left", ArrowRight: "right",
                 ArrowUp: "up", ArrowDown: "down" };

    document.addEventListener("keydown", function (ev) {
        if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.defaultPrevented)
            return;
        var list = cards();
        if (!list.length || typing(ev.target) || dialog_open())
            return;
        if (ev.key === "Escape" && backups_escape())
        {
            ev.preventDefault();
            return;
        }
        var cur = list.indexOf(document.activeElement);
        var next = null;
        if (DIRS[ev.key])
        {
            next = cur < 0 ? list[0] : neighbour(list[cur], list, DIRS[ev.key]);
            if (!next && cur >= 0)
                next = list[cur];             // at an edge: stay
        }
        else if (ev.key === "Tab")
        {
            var step = ev.shiftKey ? -1 : 1;
            next = cur < 0 ? list[ev.shiftKey ? list.length - 1 : 0]
                           : list[(cur + step + list.length) % list.length];
        }
        else if ((ev.key === " " || ev.key === "Enter") && cur >= 0)
        {
            // Enter already follows a link; Space doesn't
            ev.preventDefault();
            list[cur].click();
            return;
        }
        else if (ev.key === "Enter" && cur < 0)
        {
            next = list[0];
        }
        if (!next)
            return;
        ev.preventDefault();
        next.focus();
    });

    window.sdc_lobby = { render: render };

    // Also render whenever new lobby data lands in #play_now, so the lobby
    // works even with a cached client.js from before patch_client.py hooked
    // it (require.js loads client.js unversioned). Rendering removes the
    // data element, so a hooked client.js and this never render twice.
    function watch()
    {
        var root = document.getElementById("play_now");
        if (!root || !window.MutationObserver)
            return;
        new MutationObserver(function () {
            if (root.querySelector("#sdc-lobby-data"))
                render(root);
        }).observe(root, { childList: true });
        render(root);
    }
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", watch);
    else
        watch();
})();
