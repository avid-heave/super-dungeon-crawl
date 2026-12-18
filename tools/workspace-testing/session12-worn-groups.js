// Worn page grouping mockups (session 12): regroup the live page's
// EQUIPMENT rows into Weapons / Armour / Jewellery (game's own category
// words), armour still head to feet. sdc_worn_groups("A"|"B"|"C").
//   A: gaps only.  B: small spaced-caps headings, like the stats row's.
//   C: "[-] Armour" headings like the INVENTORY column, rows indented.
(function () {
    var GROUPS = [
        ["Weapons",   ["Weapon", "Offhand"]],
        ["Armour",    ["Head", "Back", "Body", "Hands", "Feet", "Lower Body",
                       "Floating Nearby"]],
        ["Jewellery", ["Neck", "Ring"]],
        ["Talisman",  ["Talisman"]],
    ];
    window.sdc_worn_groups = function (style) {
        var eq = document.querySelector(".sdc-worn .wp-eq");
        if (!eq.__orig)
            eq.__orig = Array.from(eq.querySelectorAll(".wp-row"));
        var rows = eq.__orig;
        eq.querySelectorAll(".wp-grp").forEach(function (g) { g.remove(); });
        rows.forEach(function (r) { r.style.paddingLeft = ""; r.remove(); });
        GROUPS.forEach(function (g, gi) {
            var mine = [];
            g[1].forEach(function (part) {
                rows.forEach(function (r) {
                    if (r.querySelector(".wp-part").textContent === part)
                        mine.push(r);
                });
            });
            if (!mine.length) return;
            var head = document.createElement("div");
            head.className = "wp-grp";
            // a one-row group named like its row: a gap, no heading
            var solo = mine.length === 1 && g[1].length === 1;
            if (style === "A" || solo)
                head.style.cssText = "height:" + (gi ? 12 : 0) + "px";
            else if (style === "B")
            {
                head.style.cssText = "font-size:11px;letter-spacing:0.14em;color:#5d7570;"
                    + "margin:" + (gi ? 12 : 2) + "px 0 3px 22px";
                head.textContent = g[0].toUpperCase();
            }
            else
            {
                head.style.cssText = "color:#e0e0d0;margin:" + (gi ? 8 : 0) + "px 0 2px";
                head.textContent = "[-] " + g[0];
            }
            eq.appendChild(head);
            mine.forEach(function (r) {
                if (style === "C") r.style.paddingLeft = "20px";
                eq.appendChild(r);
            });
        });
        return "ok";
    };
})();
