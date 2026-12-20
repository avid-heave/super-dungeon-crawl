// Session 16: mockups for marking the most recently played character in the
// main menu's Continue section. Load on the main menu, then call
// sdc_recent_mock("now"|"A"|"B"|"C"). The characters are made up (names,
// levels, places and times are hand-written); the menu's own render() draws
// them, then each variant changes the cards.
//
//   now  today: sorted by name, all cards alike, focus on the first
//   A    newest first: the last played card first, marked; a time on each
//   B    order kept (by name): the last played card marked, focus starts on it
//   C    a wide "last played" card above the rest, which are newest first
(function () {
    "use strict";
    var now = Date.now() / 1000;
    var H = 3600, D = 86400;
    var CHARS = [   // name, desc, seconds ago, place
        ["Aldric", "a level 9 Human Fighter", 9 * D, "Lair:2"],
        ["Bramble", "a level 4 Gnoll Wanderer", 2 * D + 3 * H, "D:5"],
        ["Corvin", "a level 15 Deep Elf Conjurer", 16 * D, "Elf:2"],
        ["Dagny", "a level 7 Mountain Dwarf Berserker", 5 * D, "D:8"],
        ["Elsk", "a level 2 Spriggan Enchanter", 21 * D, "D:2"],
        ["Fennick", "a level 11 Kobold Brigand", 3 * D + 5 * H, "Orc:1"],
        ["Grimble", "a level 6 Minotaur Fighter", 1 * D + 2 * H, "D:7"],
        ["Hollis", "a level 12 Felid Wanderer", 20 * 60, "Snake:3"],
        ["Isolde", "a level 3 Vine Stalker Monk", 30 * D, "D:3"],
        ["Jory", "a level 8 Troll Monk", 7 * D, "D:10"],
        ["Kestrel", "a level 10 Tengu Air Elementalist", 12 * D, "Lair:5"],
        ["Lunet", "a level 1 Octopode Transmuter", 4 * H, "D:1"]
    ];
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
                  "Sep", "Oct", "Nov", "Dec"];
    // the backups list's own style: "21:40" today, else "Dec 18 18:02"
    function when(t)
    {
        var d = new Date(t * 1000), n = new Date();
        var hm = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
        return d.toDateString() === n.toDateString() ? hm
            : MONTHS[d.getMonth()] + " " + d.getDate() + " " + hm;
    }

    var CSS = [
        "#lobby .sdc-game-when{font-size:12px;color:var(--sdc-muted);margin-top:auto}",
        "#lobby .sdc-game.sdc-game-last{border-color:var(--sdc-gold);",
        "  background:linear-gradient(180deg,rgba(242,232,58,.09),rgba(242,232,58,.02) 60%),var(--sdc-panel)}",
        "#lobby .sdc-game-last .sdc-game-tag{background:var(--sdc-gold);color:#141400;border-color:var(--sdc-gold)}",
        "#lobby .sdc-game-last .sdc-game-when{color:#e8e2a0}",
        // C: one wide card
        "#lobby .sdc-last-wide{margin-bottom:12px}",
        "#lobby .sdc-last-wide .sdc-game-play{flex-direction:row;align-items:center;gap:18px;padding:16px 18px}",
        "#lobby .sdc-last-wide .sdc-lw-main{display:flex;flex-direction:column;gap:6px;flex:1}",
        "#lobby .sdc-last-wide .sdc-game-name{font-size:24px}",
        "#lobby .sdc-last-wide .sdc-lw-side{display:flex;flex-direction:column;align-items:flex-end;gap:6px;",
        "  font-size:13px;color:#e8e2a0}",
        "#lobby .sdc-last-wide .sdc-lw-key{font-size:12px;color:var(--sdc-muted)}",
        "#lobby .sdc-last-wide .sdc-lw-key b{color:var(--sdc-text);font-weight:normal;border:1px solid #6d6720;",
        "  border-radius:3px;padding:0 5px;margin-right:4px}"
    ].join("\n");

    function data(order)
    {
        var chars = CHARS.map(function (c) {
            return { name: c[0], mode: "normal", game: "normal", desc: c[0] + ", " + c[1],
                     playing: false, t: now - c[2], place: c[3] };
        });
        if (order === "newest")
            chars.sort(function (a, b) { return b.t - a.t; });
        // the menu's own data is gone once it has drawn: new-game cards made up
        return { chars: chars, backups: [], local: true,
                 modes: ["normal", "seeded", "tutorial", "sprint"].map(function (m) {
                     return { game: m, mode: m, label: m.charAt(0).toUpperCase() + m.slice(1) };
                 }) };
    }

    function draw(d)
    {
        var root = document.getElementById("play_now");
        if (!document.getElementById("sdc-recent-css"))
        {
            var st = document.createElement("style");
            st.id = "sdc-recent-css";
            st.textContent = CSS;
            document.head.appendChild(st);
        }
        var h = document.createElement("div");
        h.id = "sdc-lobby-data";
        h.hidden = true;
        h.setAttribute("data-lobby", JSON.stringify(d));
        root.textContent = "";
        root.appendChild(h);
        window.sdc_lobby.render(root);
        var cont = root.querySelectorAll(".sdc-games")[0];
        return { root: root, grid: cont, cards: Array.prototype.slice.call(cont.children) };
    }

    function add_times(v, chars, last)
    {
        v.cards.forEach(function (card, i) {
            var a = card.querySelector(".sdc-game-play");
            a.appendChild(Object.assign(document.createElement("span"),
                { className: "sdc-game-when", textContent: when(chars[i].t) }));
        });
    }

    function mark(card)
    {
        card.classList.add("sdc-game-last");
        card.querySelector(".sdc-game-tag").textContent = "Last played";
    }

    window.sdc_recent_mock = function (variant) {
        var d, v, newest;
        if (variant === "now")
        {
            v = draw(data("name"));
            v.cards[0].querySelector("a").focus();
            return "now";
        }
        if (variant === "A")
        {
            d = data("newest");
            v = draw(d);
            add_times(v, d.chars);
            mark(v.cards[0]);
            v.cards[0].querySelector("a").focus();
            return "A";
        }
        if (variant === "B")
        {
            d = data("name");
            v = draw(d);
            add_times(v, d.chars);
            newest = 0;
            d.chars.forEach(function (c, i) { if (c.t > d.chars[newest].t) newest = i; });
            mark(v.cards[newest]);
            v.cards[newest].querySelector("a").focus();
            return "B";
        }
        // C
        d = data("newest");
        v = draw(d);
        add_times(v, d.chars);
        var first = v.cards[0], c0 = d.chars[0];
        var wide = document.createElement("div");
        wide.className = "sdc-game sdc-game-continue sdc-game-last sdc-last-wide";
        var a = document.createElement("a");
        a.className = "sdc-game-play";
        a.href = first.querySelector("a").getAttribute("href");
        var main = document.createElement("span");
        main.className = "sdc-lw-main";
        var head = first.querySelector(".sdc-game-head").cloneNode(true);
        head.querySelector(".sdc-game-tag").textContent = "Last played";
        main.appendChild(head);
        main.appendChild(first.querySelector(".sdc-game-desc").cloneNode(true));
        var side = document.createElement("span");
        side.className = "sdc-lw-side";
        side.appendChild(Object.assign(document.createElement("span"),
            { textContent: c0.place + "  \u00b7  " + when(c0.t) }));
        var key = document.createElement("span");
        key.className = "sdc-lw-key";
        key.innerHTML = "<b>Enter</b>continue";
        side.appendChild(key);
        a.appendChild(main);
        a.appendChild(side);
        wide.appendChild(a);
        v.grid.parentNode.insertBefore(wide, v.grid);
        first.remove();
        a.focus();
        return "C";
    };
})();
