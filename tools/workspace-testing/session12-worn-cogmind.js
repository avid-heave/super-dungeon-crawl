// Worn page mockups (session 12): two things from the Cogmind-style
// paperdoll mockup carried over to the built Qud page:
//   filled headings (Cogmind's teal bars) and a selected-item panel with
//   one row per number and dotted leaders.
// sdc_worn_cog(variant, letter): variant 1 = filled group headings, panel
// at the top of the right column (INVENTORY under it), bottom box gone;
// variant 2 = filled section titles, the bottom box as the panel.
// The long sword's rows are the numbers the stat sheet receives (damage
// rating, your attack delay, ...), written in by hand here.
(function () {
    var TEAL = "#2a6f7a", INK = "#071214", DOTS = "#3b5450";
    var SWORD = [["Damage rating", "11"], ["Attack delay", "1.3"],
                 ["Min delay", "0.7 at skill 14"], ["Accuracy", "+1"],
                 ["Skill", "Long Blades 2.0"], ["Enchantment", "+0"]];
    function bar(el, text, small)
    {
        el.textContent = text;
        el.style.cssText = "background:" + TEAL + ";color:" + INK + ";font-weight:600;"
            + "letter-spacing:0.12em;font-size:" + (small ? 11 : 13) + "px;"
            + "padding:1px 8px;border-radius:1px;"
            + (small ? "margin:12px 0 4px 0;" : "margin-bottom:8px;");
    }
    // rows from the page's effect strings
    function rows_for(letter, it)
    {
        if (letter === "a")
            return { rows: SWORD, chips: [] };
        var rows = [], chips = [];
        (it.fx || []).forEach(function (f) {
            var m = /^(AC|EV|SH|Str|Int|Dex|HP|MP|Slay)([+-][\d.]+)$/.exec(f)
                 || /^(rF|rC|rN|Will|Stlth)([+-]+)$/.exec(f);
            if (m) rows.push([m[1], m[2]]);
            else chips.push(f);
        });
        return { rows: rows, chips: chips };
    }
    function lead(k, v)
    {
        var r = document.createElement("div");
        r.style.cssText = "display:flex;white-space:pre;line-height:22px;min-width:0";
        r.innerHTML = '<span style="color:#9fb3ad">' + k + ' </span>'
            + '<span style="flex:1;min-width:0;overflow:hidden;color:' + DOTS + '">'
            + new Array(80).join(".") + '</span>'
            + '<span style="color:#fff"> ' + v + '</span>';
        return r;
    }
    function panel(letter, wide)
    {
        var d = sdc_worn_last(), it = d.items[letter];
        var p = document.createElement("div");
        var head = document.createElement("div");
        bar(head, it.name.toUpperCase(), false);
        p.appendChild(head);
        var top = document.createElement("div");
        top.style.cssText = "display:flex;gap:10px;align-items:center;margin:2px 0 6px";
        var pic = document.querySelector('.sdc-worn .wp-row[data-letter="' + letter + '"] canvas');
        if (pic)
        {
            var c = pic.cloneNode(); c.getContext("2d").drawImage(pic, 0, 0);
            c.style.cssText = "width:32px;height:32px;image-rendering:pixelated";
            top.appendChild(c);
        }
        var slot = document.createElement("span");
        slot.style.color = "#9fb3ad";
        slot.textContent = { a: "Weapon", c: "Offhand", d: "Head", e: "Back", b: "Body",
                             f: "Hands", g: "Feet", h: "Neck", i: "Ring", j: "Ring" }[letter] || "";
        top.appendChild(slot);
        p.appendChild(top);
        var rc = rows_for(letter, it);
        var body = document.createElement("div");
        body.style.cssText = wide ? "display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:28px" : "";
        rc.rows.forEach(function (r) { body.appendChild(lead(r[0], r[1])); });
        p.appendChild(body);
        if (rc.chips.length)
        {
            var ch = document.createElement("div");
            ch.style.cssText = "margin-top:6px;display:flex;gap:6px";
            rc.chips.forEach(function (t) {
                var s = document.createElement("span");
                s.className = "wp-chip"; s.textContent = t; ch.appendChild(s);
            });
            p.appendChild(ch);
        }
        return p;
    }
    window.sdc_worn_cog = function (variant, letter)
    {
        var v = document.querySelector(".sdc-worn");
        var inv = v.querySelector(".wp-inv"), desc = v.querySelector(".wp-desc");
        var old = v.querySelector(".sdc-cog-panel"); if (old) old.remove();
        if (variant === 1)
        {
            v.querySelectorAll(".wp-grp").forEach(function (g) { bar(g, g.textContent, true); });
            v.querySelector(".wp-grp").style.marginTop = "2px";
            var p = panel(letter, false);
            p.className = "sdc-cog-panel";
            p.style.cssText = "margin-bottom:18px;padding-bottom:12px;border-bottom:1px solid #22332f";
            inv.insertBefore(p, inv.firstChild);
            desc.style.display = "none";
        }
        else
        {
            v.querySelectorAll(".wp-title").forEach(function (t) { bar(t, t.textContent, false); });
            desc.innerHTML = "";
            desc.style.cssText = "margin-top:14px;padding:0 0 8px;border:1px solid #22332f";
            var p2 = panel(letter, true);
            p2.className = "sdc-cog-panel";
            p2.firstChild.style.marginBottom = "4px";
            Array.from(p2.children).slice(1).forEach(function (c) { c.style.marginLeft = "12px"; c.style.marginRight = "12px"; });
            desc.appendChild(p2);
        }
        return "ok";
    };
})();

// Round 2: collapsible item panel (key 1) and INVENTORY (key 2) with a
// chevron and a key hint; the inventory's category headings become the
// same teal bars as the equipment groups (no "[-]": only collapsible
// headings get a marker). sdc_worn_cog3(letter, {panel, inv}) with
// true = open.
(function () {
    var TEAL = "#2a6f7a", INK = "#071214";
    function key(k, onTeal)
    {
        return '<span style="float:right;font-size:11px;line-height:14px;margin-top:1px;padding:0 5px;'
            + 'border:1px solid ' + (onTeal ? "rgba(7,18,20,0.55)" : "#3b5450") + ';border-radius:3px;'
            + 'color:' + (onTeal ? INK : "#9fb3ad") + ';font-weight:600;letter-spacing:0">' + k + '</span>';
    }
    function chev(open) { return '<span style="display:inline-block;width:14px">' + (open ? "▾" : "▸") + '</span>'; }
    window.sdc_worn_cog3 = function (letter, open) {
        sdc_worn_cog(1, letter);
        var v = document.querySelector(".sdc-worn");
        // item panel heading: chevron + key 1; body hidden when closed
        var p = v.querySelector(".sdc-cog-panel"), ph = p.firstChild;
        ph.innerHTML = chev(open.panel) + ph.textContent + key("1", true);
        Array.from(p.children).slice(1).forEach(function (c) { c.style.display = open.panel ? "" : "none"; });
        // folded: keep the open panel's divider and spacing below the bar
        if (!open.panel) { p.style.paddingBottom = "12px"; ph.style.marginBottom = "0"; }
        // INVENTORY title: chevron + key 2
        var inv = v.querySelector(".wp-inv"), t = inv.querySelector(".wp-title");
        t.innerHTML = chev(open.inv) + "INVENTORY" + key("2", false);
        t.style.marginLeft = "0";
        // its categories as teal bars, no "[-]"
        inv.querySelectorAll(".wp-cat").forEach(function (c, i) {
            var txt = c.textContent.replace(/^\[-\]\s*/, "").toUpperCase();
            c.textContent = txt;
            c.style.cssText = "background:" + TEAL + ";color:" + INK + ";font-weight:600;letter-spacing:0.12em;"
                + "font-size:11px;padding:1px 8px;border-radius:1px;margin:" + (i ? 12 : 2) + "px 0 4px 0";
        });
        Array.from(inv.children).forEach(function (c) {
            if (c !== t && c !== p) c.style.display = open.inv ? "" : "none";
        });
        return "ok";
    };
})();

// Round 3: the folded item panel (sdc_worn_fold(variant, letter, open)):
//   A: the panel's heading is a section title like INVENTORY ("SELECTED
//      ITEM"), the item's name moves inside it; folded = two peer titles.
//   B: folded keeps the name bar plus one dim summary line.
//   C: a taller name bar and more air below it, no divider.
(function () {
    function title(t, k, open) {
        return '<span style="display:inline-block;width:14px">' + (open ? "▾" : "▸") + '</span>' + t
            + '<span style="float:right;font-size:11px;line-height:14px;margin-top:2px;padding:0 5px;'
            + 'border:1px solid #3b5450;border-radius:3px;color:#9fb3ad;font-weight:600">' + k + '</span>';
    }
    window.sdc_worn_fold = function (variant, letter, open) {
        sdc_worn_cog3(letter, { panel: true, inv: true });
        var v = document.querySelector(".sdc-worn"), p = v.querySelector(".sdc-cog-panel");
        var bar = p.firstChild, body = Array.from(p.children).slice(1);
        var it = sdc_worn_last().items[letter];
        if (variant === "A")
        {
            var t = document.createElement("div");
            t.className = "wp-title";
            t.innerHTML = title("SELECTED ITEM", "1", open);
            p.insertBefore(t, bar);
            bar.remove();
            // the name, white, beside the picture and slot
            var top = body[0];
            var nm = document.createElement("span");
            nm.style.cssText = "color:#fff"; nm.textContent = it.name;
            top.insertBefore(nm, top.children[1]);
            top.children[2].style.cssText = "color:#5d7570;margin-left:6px";
            body.forEach(function (c) { c.style.display = open ? "" : "none"; });
            p.style.cssText = "margin-bottom:" + (open ? 18 : 16) + "px;padding-bottom:" + (open ? 12 : 0)
                + "px;border-bottom:" + (open ? "1px solid #22332f" : "none");
        }
        else if (variant === "B")
        {
            bar.innerHTML = bar.innerHTML.replace("▾", "▸");
            var rows = Array.from(p.querySelectorAll("div[style*='white-space: pre']")).slice(0, 3);
            var sum = document.createElement("div");
            sum.style.cssText = "color:#7d918c;font-size:14px;margin:8px 0 0 14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
            sum.textContent = rows.map(function (r) {
                return r.firstChild.textContent.trim() + " " + r.lastChild.textContent.trim();
            }).join("  ·  ");
            body.forEach(function (c) { c.style.display = "none"; });
            p.insertBefore(sum, bar.nextSibling);
            p.style.cssText = "margin-bottom:18px;padding-bottom:12px;border-bottom:1px solid #22332f";
        }
        else
        {
            bar.innerHTML = bar.innerHTML.replace("▾", "▸");
            bar.style.padding = "5px 8px"; bar.style.marginBottom = "0";
            body.forEach(function (c) { c.style.display = "none"; });
            p.style.cssText = "margin-bottom:22px;padding-bottom:0;border-bottom:none";
        }
        return "ok";
    };
})();
