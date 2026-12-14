// Item sheet (session 07; the owner chose layout A of three mockups): the
// description popup of a weapon or armour becomes a stat sheet.
//   - a warning first ("Too large for you to equip"),
//   - the item's one-line description and tags (skill, hands, brand...),
//   - labelled rows in a fixed order with this item's value, the value with
//     what you have now, and the difference (▲ better / ▼ worse),
//   - properties: "+" gained, "−" lost compared with your current item,
//   - enchantment and notes, then "More (M)": the game's full text (nothing
//     is dropped, only the search / colouring tag lines), and the quote
//     folded to one line ("(L) read").
// Numbers come from the patched crawl's "sdc_item" message (describe.cc
// _sdc_item_sheet), sent just before the popup: for weapons damage rating,
// swing time, fastest swing and the skill for it, accuracy and skill, for
// this item and the wielded one; for armour AC / EV / SH before and after
// (the game's own preview), encumbrance and short properties (rF+, Stlth-).
// Properties and notes are read from the popup's own text.
// Option item_sheet. The popup is matched to its message by the item's name
// and retried for 2.5 s if it opens first; if the game's text is put back
// after the sheet, the sheet is put on again. If no sheet can be made, a
// small grey "stat sheet: ..." line at the bottom says why (the owner's Mac
// showed the plain text at random in session 08; cause not found yet).
// Debug: window.sdc_itemsheet_last() (data shown), window.sdc_itemsheet_diag(),
// window.sdc_itemsheet_feed(msg) (hand it a message, for tests).
define(["jquery", "./sdc_api", "comm"], function ($, api, comm) {
    "use strict";

    api.register_option({ key: "item_sheet",
                          label: "Stat sheet for weapons and armour",
                          default: true });

    var msgs = [];            // recent sdc_item messages: { d, t }
    var diag = [];            // what happened, for window.sdc_itemsheet_diag()
    var n_msgs = 0;           // sdc_item messages since the page loaded
    function note(t) { diag.push(Math.round(kit_now()) + " " + t); diag = diag.slice(-40); }
    // also into sdc-page.log in the saves folder (the Mac app's server
    // writes it; other servers pass it to crawl, which ignores it)
    function report(t)
    {
        note(t);
        try { comm.send_message("sdc_log", { text: "sheet: " + t }); } catch (e) {}
    }
    var C = { lab: "#8f8f8f", val: "#f0f0f0", dim: "#6c6c6c", head: "#d9b45a",
              good: "#78e07a", bad: "#ff8a7a", same: "#9a9a9a", warn: "#ff6a5a" };

    function esc(s)
    {
        return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
        });
    }
    function sp(c, t, extra)
    {
        return '<span style="color:' + c + ';' + (extra || "") + '">' + t + '</span>';
    }
    function cap(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
    function tenth(v) { return (v / 10).toFixed(1); }
    // the game truncates AC / EV / SH (hundredths) to one decimal
    function hund(v) { return (Math.floor(v / 10) / 10).toFixed(1).replace(/\.0$/, ""); }
    function signed(v) { return (v >= 0 ? "+" : "") + v; }

    // Text --------------------------------------------------------------------

    var NOT_PROPS = /^(Base |Damage rating|Your skill|Current|Stash search|Menu\/colouring|Encumbrance|Max blocks)/;

    // "Flame:     It burns..." (+ indented continuation lines) and
    // "'Of fire resistance': It protects you from fire."
    function parse_props(text)
    {
        var out = [], cur = null;
        String(text || "").split("\n").forEach(function (raw) {
            var line = raw.replace(/\s+$/, "");
            var m = /^([A-Za-z*+\-][^:]{0,15}):\s{2,}(\S.*)$/.exec(line);
            var e = /^'Of ([^']+)': (.*)$/.exec(line);
            if (m && !NOT_PROPS.test(m[1]))
            {
                cur = { name: m[1], text: m[2] };
                out.push(cur);
            }
            else if (e)
            {
                cur = { name: cap(e[1]), text: e[2] };
                out.push(cur);
            }
            else if (cur && /^\s{6,}\S/.test(line))
                cur.text += " " + line.trim();
            else
                cur = null;
        });
        out.forEach(function (p) {
            // short ones whole; long ones (brands with lore) their first
            // sentence: the rest is under More
            var s = /^(.*?[.!?])(\s|$)/.exec(p.text);
            p.short = p.text.length <= 150 || !s ? p.text : s[1];
        });
        return out;
    }

    function parse_text(text)
    {
        var t = String(text || "").replace(/\r/g, "");
        var lore = "", parts = t.split(/\n_{6,}\n?/);
        if (parts.length > 1) { t = parts[0]; lore = parts.slice(1).join("\n").trim(); }
        var r = { raw: t, lore: lore };
        r.first = (t.split(/\n\s*\n/).filter(function (x) { return /\S/.test(x); })[0]
                   || "").trim().replace(/\s+/g, " ");
        var m;
        if ((m = /useless to you:?\s*([^\n]*)/i.exec(t)))
            r.warn = cap(m[1].replace(/!$/, ".")) || "Useless to you.";
        else if ((m = /^(You cannot [^\n]*)/m.exec(t)))
            r.warn = m[1];
        if ((m = /falls into the '([^']+)' category/.exec(t))) r.cat = m[1];
        if (/two-handed weapon/.test(t)) r.hands = "Two-handed";
        else if (/one-handed weapon/.test(t)) r.hands = "One-handed";
        if ((m = /category\.\s*((?:(?!It is a (?:one|two)-handed)[^\n])*?)\s*It is a (?:one|two)-handed/.exec(t)))
            r.special = m[1].trim();
        if ((m = /maximally enchanted to \+(\d+)/.exec(t))) r.max = +m[1];
        if (/cannot be enchanted further/.test(t)) r.maxed = true;
        if (/Wearing a shield would reduce your attack speed/.test(t))
            r.notes = (r.notes || []).concat("A shield would slow it down.");
        if (/Wearing heavy armour would reduce your attack speed/.test(t))
            r.notes = (r.notes || []).concat("Heavy armour would slow it down.");
        if (/ancient artefact cannot be changed/.test(t))
            r.notes = (r.notes || []).concat("Artefact: can't be changed.");
        if ((m = /You found it ([^\n]*?)\./.exec(t))) r.found = m[1];
        r.props = parse_props(t);
        // "More": the full text without the search / colouring tag lines
        r.more = t.split("\n").filter(function (l) {
            return !/^(Stash search prefixes|Menu\/colouring prefixes):/.test(l)
                   && !/^\s*\{[^}]*\}\s*$/.test(l);
        }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
        return r;
    }

    // Layout ------------------------------------------------------------------

    function hdr(t)
    {
        return '<div style="margin:12px 0 4px;color:' + C.head + ';font-size:12px;'
            + 'letter-spacing:2px;border-bottom:1px solid #3a3320;padding-bottom:2px">'
            + t + '</div>';
    }
    function tags(list)
    {
        return '<div style="margin-top:6px">' + list.filter(Boolean).map(function (t) {
            return '<span style="display:inline-block;margin:0 6px 4px 0;padding:0 8px;'
                + 'border:1px solid #555;border-radius:10px;color:#c9c9c9;'
                + 'font-size:13px">' + esc(t) + '</span>';
        }).join("") + '</div>';
    }
    // dir: +1 higher is better, -1 lower is better, 0 no judgement
    function delta(a, b, dir, fmt, words)
    {
        if (a == null || b == null || dir === 0) return "";
        var d = a - b;
        if (Math.abs(d) < 1e-9) return sp(C.same, "= same");
        var good = dir > 0 ? d > 0 : d < 0;
        var txt = words ? words(d) : (d > 0 ? "+" : "−") + fmt(Math.abs(d));
        return sp(good ? C.good : C.bad, (good ? "▲ " : "▼ ") + txt);
    }

    function table(cols, rows)
    {
        var o = '<table style="border-collapse:collapse;width:100%">'
            + '<tr style="color:' + C.dim + ';font-size:12px"><td></td>';
        cols.forEach(function (c) { o += '<td>' + esc(c) + '</td>'; });
        o += '<td></td></tr>';
        rows.forEach(function (r) {
            o += '<tr><td style="color:' + C.lab + ';padding:2px 14px 2px 0;'
                + 'width:120px;white-space:nowrap">' + r[0] + '</td>'
                + '<td style="color:' + C.val + ';font-weight:bold;width:190px">'
                + r[1] + '</td>';
            if (cols.length > 1)
                o += '<td style="color:' + C.dim + ';width:190px">'
                    + (r[2] == null ? "" : r[2]) + '</td>';
            o += '<td>' + (r[3] || "") + '</td></tr>';
        });
        return o + '</table>';
    }

    // a property that is bad to have: "Stlth-", "*Noise", "-Cast", "Will-"
    function bad_prop(n) { return /^[*\-]|-+$/.test(n); }

    function props_html(mine, theirs, compare, keep)
    {
        keep = keep || [];
        var o = "";
        var names = theirs.map(function (p) { return p.name.toLowerCase(); });
        var mynames = mine.map(function (p) { return p.name.toLowerCase(); });
        mine.forEach(function (p) {
            var gained = compare && names.indexOf(p.name.toLowerCase()) < 0;
            var col = bad_prop(p.name) ? C.bad : C.good;
            o += '<div>' + (compare ? sp(gained ? col : C.same, gained ? "+ " : "= ")
                                    : sp(C.same, "· "))
                + sp(C.val, esc(p.name), "font-weight:bold") + '  '
                + sp("#bbb", esc(p.short)) + '</div>';
        });
        if (compare)
            theirs.forEach(function (p) {
                if (mynames.indexOf(p.name.toLowerCase()) >= 0) return;
                // kept under another name ("rF+" from "Of resistance")
                if (keep.indexOf(p.name) >= 0) return;
                var good = bad_prop(p.name);
                o += '<div>' + sp(good ? C.good : C.bad, "− ")
                    + sp(good ? "#8a8" : "#a88", esc(p.name)) + '  '
                    + sp(C.dim, "yours: " + esc(p.short)
                         + (good ? " (gone, which is good)" : "")) + '</div>';
            });
        return o ? hdr("PROPERTIES") + o : "";
    }

    function weapon_rows(a, b)
    {
        return [
            ["Damage", a.dmg, b && b.dmg, delta(a.dmg, b && b.dmg, 1, String)],
            ["Swing time", tenth(a.delay), b && tenth(b.delay),
             delta(a.delay, b && b.delay, -1, null, function (d) {
                 return tenth(Math.abs(d)) + (d > 0 ? " slower" : " faster"); })],
            ["Fastest", tenth(a.min) + " at skill " + a.minsk,
             b && (tenth(b.min) + " at " + b.minsk), ""],
            ["Accuracy", signed(a.acc), b && signed(b.acc),
             delta(a.acc, b && b.acc, 1, String)],
            ["Skill", tenth(a.skl) + " " + esc(a.sk), b && (tenth(b.skl) + " " + esc(b.sk)), ""]
        ].map(function (r) { if (!b) r[2] = ""; return r; });
    }

    function armour_rows(d)
    {
        var a = d.this, b = d.useless ? null : d.cur, st = d.stats, rows = [];
        var worn = d.equipped;
        if (st)
        {
            // columns: with this / now, or now / without it when worn
            var A = worn ? [st.ac0, st.ev0, st.sh0] : [st.ac1, st.ev1, st.sh1];
            var B = worn ? [st.ac1, st.ev1, st.sh1] : [st.ac0, st.ev0, st.sh0];
            rows.push(["AC", hund(A[0]), hund(B[0]), delta(A[0], B[0], 1, hund)]);
            rows.push(["EV", hund(A[1]), hund(B[1]), delta(A[1], B[1], 1, hund)]);
            if (d.kind == "shield" || A[2] || B[2])
                rows.push(["SH", hund(A[2]), hund(B[2]), delta(A[2], B[2], 1, hund)]);
        }
        else
            rows.push(["AC", a.base + " base" + (a.plus ? " " + signed(a.plus) : ""), "", ""]);
        if (a.enc != null)
            rows.push(["Encumbrance", a.enc, b && b.enc != null ? b.enc : (st && !worn ? "0" : ""),
                       st && !worn ? delta(a.enc, b && b.enc != null ? b.enc : 0, -1, String) : ""]);
        var res = function (p) { return (p || []).filter(function (x) {
            return !/^Stlth/.test(x); }); };
        var stl = function (p) { return (p || []).filter(function (x) {
            return /^Stlth/.test(x); })[0] || ""; };
        var ra = res(a.props), rb = b ? res(b.props) : [];
        if (ra.length || rb.length)
        {
            var gain = ra.filter(function (x) { return rb.indexOf(x) < 0; });
            var lose = rb.filter(function (x) { return ra.indexOf(x) < 0; });
            var dd = !st || worn ? "" : (gain.length ? sp(C.good, "▲ +" + gain.join(" +")) : "")
                + (lose.length ? " " + sp(C.bad, "▼ −" + lose.join(" −")) : "")
                || sp(C.same, "= same");
            rows.push(["Resist", ra.join(" ") || "none", st && !worn ? (rb.join(" ") || "none") : "", dd]);
        }
        var sa = stl(a.props), sb = b ? stl(b.props) : "";
        if (sa || sb)
        {
            var score = function (s) { return !s ? 0 : (s.match(/\+/g) || []).length
                                       - (s.match(/-/g) || []).length; };
            rows.push(["Stealth", sa || "normal", st && !worn ? (sb || "normal") : "",
                       st && !worn ? delta(score(sa), score(sb), 1, null, function (x) {
                           return x > 0 ? "better" : "worse"; }) : ""]);
        }
        if (!st || worn && !b) rows.forEach(function (r) { if (!st) r[2] = ""; });
        return rows;
    }

    // "+3 Rubber Chicken {Squeak *Noise}" -> "+3 Rubber Chicken"
    function plain(n) { return String(n || "").replace(/\s*\{[^}]*\}\s*$/, ""); }

    function build(d, info)
    {
        var a = d.this, b = d.cur;
        if (b) b.name = plain(b.name);
        var o = "";
        if (info.warn || d.useless && info.warn !== "")
            o += '<div style="margin:0 0 10px;padding:5px 10px;border-left:3px solid '
                + C.warn + ';background:rgba(255,90,70,0.10);color:' + C.warn + '">⚠ '
                + esc(info.warn || "Useless to you.") + '</div>';
        o += '<div style="color:#cfcfcf">' + esc(info.first) + '</div>';
        var brand = d.kind == "weapon" && info.props.length ? info.props[0].name : "";
        o += tags([info.cat || (d.kind == "weapon" ? a.sk : cap(d.kind == "shield" ? "Shield" : "Armour")),
                   info.hands, brand && /^[A-Z][a-z]+$/.test(brand) ? brand : ""]);
        var compare = !!b && !d.useless;
        if (d.kind == "weapon")
        {
            o += hdr("ATTACK");
            o += table(compare ? ["THIS", "YOURS · " + b.name] : ["THIS"],
                       weapon_rows(a, compare ? b : null));
        }
        else
        {
            o += hdr("DEFENCE");
            var cols = d.stats ? (d.equipped ? ["NOW", "WITHOUT IT"]
                                             : ["WITH THIS", "NOW" + (b ? " · " + b.name : "")])
                               : ["THIS"];
            o += table(cols, armour_rows(d));
        }
        var theirs = compare ? parse_props(b.desc) : [];
        o += props_html(info.props, theirs, compare, a.props);
        if (info.special)
            o += '<div style="margin-top:8px;color:#bbb">' + esc(info.special) + '</div>';
        var notes = [];
        if (info.max != null)
            notes.push("Enchanted " + signed(a.plus != null ? a.plus : 0)
                       + " of a possible +" + info.max + ".");
        else if (info.maxed)
            notes.push("Can't be enchanted further.");
        notes = notes.concat(info.notes || []);
        if (notes.length)
            o += '<div style="margin-top:10px;color:#aaa">' + esc(notes.join("  ")) + '</div>';
        o += '<div class="sdc-is-more" style="margin-top:12px;color:' + C.dim
            + ';cursor:pointer">▸ More  ' + sp("#888", "(M)") + '   '
            + sp(C.dim, "the game's full text" + (info.found ? ", where found" : ""))
            + '</div><div class="sdc-is-moretext" style="display:none;margin-top:6px;'
            + 'white-space:pre-wrap;color:#aaa;font-size:14px">' + esc(info.more) + '</div>';
        if (info.lore)
        {
            o += '<div class="sdc-is-lore" style="margin-top:6px;color:#5c5c5c;'
                + 'font-style:italic;white-space:nowrap;overflow:hidden;'
                + 'text-overflow:ellipsis;cursor:pointer">'
                + esc(info.lore.split("\n")[0]) + ' '
                + sp("#777", "(L) read", "font-style:normal") + '</div>'
                + '<div class="sdc-is-loretext" style="display:none;margin-top:6px;'
                + 'white-space:pre-wrap;color:#8a8a8a;font-style:italic;font-size:14px">'
                + esc(info.lore) + '</div>';
        }
        return '<div class="sdc-itemsheet" style="padding:2px 4px 4px;font-size:15px;'
            + 'line-height:1.45">' + o + '</div>';
    }

    // Popup -------------------------------------------------------------------

    var active = null;   // { el, original }

    function content_el(pop)
    {
        var body = pop.querySelector(".describe-item .body");
        if (!body) return null;
        return body.querySelector(".simplebar-content")
            || body.querySelector(".simplebar-scroll-content") || body;
    }

    // the popup's text with its line breaks (drawn as <br> and blocks)
    function text_of(el)
    {
        var c = el.cloneNode(true);
        c.querySelectorAll("br").forEach(function (b) {
            b.replaceWith(document.createTextNode("\n"));
        });
        // each paragraph is a <pre>: a blank line between them
        c.querySelectorAll("pre").forEach(function (b) {
            b.appendChild(document.createTextNode("\n\n"));
        });
        c.querySelectorAll("div, p").forEach(function (b) {
            b.appendChild(document.createTextNode("\n"));
        });
        return c.textContent;
    }

    function title_of(pop)
    {
        var h = pop.querySelector(".describe-item .header > span");
        return h ? h.textContent.toLowerCase() : "";
    }

    // the game's number for a popup (ui.js puts it on the wrapper)
    function gen_of(pop) { return +pop.getAttribute("data-generation-id") || 0; }

    // the message for this popup: the one stamped with its number; from a
    // game without the stamp, the newest whose item name is in the popup's
    // title ("c - a +0 dagger."); never another item's
    function data_for(pop)
    {
        var title = title_of(pop), now = kit_now(), gen = gen_of(pop);
        msgs = msgs.filter(function (m) { return now - m.t < 60000; });
        for (var i = msgs.length - 1; i >= 0; i--)
        {
            if (msgs[i].d.gen === undefined || !gen) continue;
            if (msgs[i].d.gen === gen) return msgs[i].d;
        }
        for (var i = msgs.length - 1; i >= 0; i--)
        {
            if (msgs[i].d.gen !== undefined && gen) continue;
            var n = plain(msgs[i].d.this && msgs[i].d.this.name).toLowerCase();
            if (n && title.indexOf(n) >= 0) return msgs[i].d;
        }
        return null;
    }

    function set_reason(pop, box, why)
    {
        var r = pop.querySelector(".sdc-is-why");
        if (!r)
        {
            r = document.createElement("div");
            r.className = "sdc-is-why";
            r.style.cssText = "margin:2px 0 6px;color:#9a9a9a;font-size:11px;"
                + "font-style:italic";
            // under the item's name: always in view, outside the text that
            // the sheet replaces
            var h = pop.querySelector(".describe-item .header");
            if (h && h.parentNode) h.parentNode.insertBefore(r, h.nextSibling);
            else (box || pop).appendChild(r);
        }
        if (r.textContent !== "stat sheet: " + why)   // no observer loop
            r.textContent = "stat sheet: " + why;
    }

    function clear_reason(pop)
    {
        var r = pop.querySelector(".sdc-is-why");
        if (r) r.parentNode.removeChild(r);
    }

    function secs(ms) { return (Math.round(ms / 100) / 10) + " s"; }
    function q(t) { return "\u201c" + String(t).replace(/\.$/, "") + "\u201d"; }

    // a weapon or armour description, by the game's own lines
    function is_gear_text(t)
    {
        return /Base (accuracy|attack delay|armour rating|shield rating)|Encumbrance rating/i.test(t);
    }

    // why there is no sheet, after the retries
    function give_up_reason(pop)
    {
        var title = title_of(pop), t0 = pop.sdc_is_t0, now = kit_now(), gen = gen_of(pop);
        function who(m)
        {
            return (m.d.gen !== undefined ? "popup " + m.d.gen + ", " : "")
                + q(plain(m.d.this && m.d.this.name));
        }
        var me = (gen ? "popup " + gen + ", " : "") + q(title);
        if (pop.sdc_is_fail === "no body")
            return "couldn't find the popup's text (page layout changed?)";
        if (pop.sdc_is_fail === "empty body")
            return "the popup's text was empty";
        if (!n_msgs)
            return "no stat-sheet data has come from the game since the page loaded"
                + " (the game side of the fork may be missing)";
        var real = msgs.filter(function (m) { return m.d.kind !== "none"; });
        var near = real.filter(function (m) { return Math.abs(m.t - t0) < 3000; });
        if (near.length)
            return "data came, but for " + who(near[near.length - 1]) + "; this is " + me;
        var m = real[real.length - 1];
        return "the game sent no data for " + me + " (" + n_msgs + " since the page loaded"
            + (m ? "; the last, " + secs(now - m.t) + " ago, was for " + who(m) : "") + ")";
    }

    function apply(pop)
    {
        if (!api.get("item_sheet")) return true;
        var box = content_el(pop);
        if (!box) { note("no body"); pop.sdc_is_fail = "no body"; return false; }
        if (box.querySelector(".sdc-itemsheet")) return true;
        if (active && active.pop === pop && active.spell) return true;
        var d = active && active.pop === pop ? active.d : data_for(pop);
        if (!d) { note("no data for " + title_of(pop)); return false; }
        // the game's note that this kind of item has no sheet
        if (d.kind === "none") { clear_reason(pop); return true; }
        var original = active && active.pop === pop ? active.text : text_of(box);
        if (!/\S/.test(original))
        {
            note("empty body"); pop.sdc_is_fail = "empty body"; return false;
        }
        pop.sdc_is_fail = "";
        var html;
        try { html = build(d, parse_text(original)); }
        catch (err)
        {
            report("build failed on popup " + gen_of(pop) + ": " + err);
            api.warn("item sheet", err);
            set_reason(pop, box, "couldn't build the sheet for " + q(title_of(pop)) + ": "
                       + String(err && err.message || err).slice(0, 100));
            return true;
        }
        var keep = active && active.pop === pop ? active.keep : box.innerHTML;
        box.innerHTML = html;
        var late = pop.sdc_is_t0 ? kit_now() - pop.sdc_is_t0 : 0;
        if (active && active.pop === pop) report("put back on popup " + gen_of(pop));
        else report("shown on popup " + gen_of(pop) + " " + q(title_of(pop)) + ", "
                    + secs(late) + " after it opened");
        // late data is the likeliest cause of the plain text on the Mac:
        // say so when it happens, even though the sheet made it
        if (!(active && active.pop === pop) && late > 400)
            set_reason(pop, box, "data came " + secs(late) + " after the popup opened");
        else if (!(active && active.pop === pop))
            clear_reason(pop);
        active = { pop: pop, box: box, keep: keep, d: d, text: original, spell: false };
        $(box).off("click.sdcis")
              .on("click.sdcis", ".sdc-is-more", function () { toggle("more"); })
              .on("click.sdcis", ".sdc-is-lore", function () { toggle("lore"); });
        return true;
    }

    function toggle(which)
    {
        if (!active) return false;
        var el = active.box.querySelector(".sdc-is-" + which + "text");
        if (!el) return false;
        el.style.display = el.style.display == "none" ? "" : "none";
        return true;
    }

    function kit_now() { return window.performance ? performance.now() : Date.now(); }

    // a popup that opened before its data: keep trying for a while, then
    // say why on the popup (the owner's Mac showed the plain text at random)
    var retry_timer = 0;

    function scan()
    {
        var target = null;
        try
        {
            if (active && !document.body.contains(active.pop)) active = null;
            // the newest description in the stack, even under another popup
            var stack = document.querySelectorAll("#ui-stack > .ui-popup");
            for (var i = stack.length - 1; i >= 0 && !target; i--)
                if (stack[i].querySelector(".describe-item")) target = stack[i];
            if (!target) return;
            if (!target.sdc_is_t0) target.sdc_is_t0 = kit_now();
            if (apply(target)) return;
            window.clearTimeout(retry_timer);
            if (kit_now() - target.sdc_is_t0 < 2500)
                retry_timer = window.setTimeout(scan, 120);
            else
            {
                var box = content_el(target);
                var txt = box ? text_of(box) : "";
                if ((target.sdc_is_fail || is_gear_text(txt)) && !target.sdc_is_told)
                {
                    target.sdc_is_told = true;
                    var why = give_up_reason(target);
                    report("NOT shown on popup " + gen_of(target) + " " + q(title_of(target))
                           + ": " + why);
                    set_reason(target, box || target, why);
                }
            }
        }
        catch (err)
        {
            report("page error while checking: " + err);
            if (target)
                set_reason(target, content_el(target) || target,
                           "page error while checking: " + String(err && err.message || err).slice(0, 100));
        }
    }

    function on_item(d)
    {
        msgs.push({ d: d, t: kit_now() });
        if (d.kind !== "none") n_msgs++;
        msgs = msgs.slice(-8);
        if (d.kind === "none")
            note("no sheet for popup " + d.gen);
        else
            report("got data for popup " + d.gen + " " + q(plain(d.this && d.this.name)));
        window.setTimeout(scan, 0);
    }

    var obs = new MutationObserver(function () { scan(); });
    function watch()
    {
        var st = document.getElementById("ui-stack");
        if (!st) { window.setTimeout(watch, 500); return; }
        obs.observe(st, { childList: true, subtree: true });
    }
    watch();

    // M / L inside a sheet: toggle More and the quote (the game ignores them)
    document.addEventListener("keydown", function (ev) {
        if (!active || !document.body.contains(active.pop)
            || ev.altKey || ev.ctrlKey || ev.metaKey) return;
        var k = (ev.key || "").toLowerCase();
        if (k === "!") active.spell = true;
        if ((k === "m" && toggle("more")) || (k === "l" && toggle("lore")))
        {
            ev.preventDefault();
            ev.stopImmediatePropagation();
        }
    }, true);

    try {
        comm.register_handlers({ sdc_item: on_item });
    }
    catch (err) { api.warn("sdc_item handler", err); }

    window.sdc_itemsheet_last = function () { return active && active.d; };
    window.sdc_itemsheet_diag = function () { return diag.join("\n"); };
    window.sdc_itemsheet_feed = function (d) { on_item(d); };   // tests
    window.sdc_itemsheet_parse = parse_text;

    return {};
});
