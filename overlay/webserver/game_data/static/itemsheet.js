// Item sheet (session 07; the owner chose layout A of three mockups): the
// description popup of a weapon or armour becomes a stat sheet.
//   - a warning first ("Too large for you to equip"),
//   - the item's one-line description and tags (skill, hands, brand...),
//   - labelled rows in a fixed order with this item's value, the value with
//     what you have now, and the difference (▲ better / ▼ worse),
//   - properties: "+" gained, "−" lost compared with your current item,
//   - enchantment and notes, the game's quote in full (session 09, owner's
//     wish: no one-line excerpt), then "More (M)": the game's full text
//     (nothing is dropped, only the search / colouring tag lines).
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
                          label: "Stat sheet for weapons, armour, rings and talismans",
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

    // Rings, amulets and talismans (session 08) -------------------------------
    // The game sends the player's stats now and in each case: with the item,
    // or with it instead of each item that would come off ("vs <name>"),
    // or without it (worn), or in the talisman's form at your skill.

    function dec1(v) { return (Math.floor(v / 10) / 10).toFixed(1); }
    function pips(v, per) { var n = Math.floor(v / per); return n > 0 ? new Array(n + 1).join("+") : (n < 0 ? new Array(-n + 1).join("-") : "0"); }

    // label, key, format, which way is better (+1 higher, -1 lower)
    var GEAR_ROWS = [
        ["Str", "str", String, 1], ["Int", "int", String, 1], ["Dex", "dex", String, 1],
        ["Max HP", "hp", String, 1], ["Max MP", "mp", String, 1],
        ["AC", "ac", dec1, 1], ["EV", "ev", dec1, 1], ["SH", "sh", dec1, 1],
        ["Slay", "slay", signed, 1],
        ["Will", "will", function (v) { return v >= 5000 ? "∞" : pips(v, 40); }, 1],
        ["Stealth", "stealth", function (v) { return pips(v, 50); }, 1],
        ["Swing time", "delay", function (v) { return (v / 1000).toFixed(1); }, -1]
    ];
    var RES = [["rF", "rF"], ["rC", "rC"], ["rElec", "rElec"], ["rPois", "rPois"],
               ["rN", "rN"], ["rCorr", "rCorr"]];

    function res_label(k, n)
    {
        if (!n) return "";
        if (k === "rPois" || k === "rElec" || k === "rCorr")
            return n > 0 ? k + (k === "rPois" && n > 1 ? "∞" : "") : k + "-";
        return k + (n > 0 ? new Array(n + 1).join("+") : new Array(-n + 1).join("-"));
    }
    // what changed between two snapshots, per resistance: [gained, lost]
    function res_changes(a, b)
    {
        var up = [], down = [];
        RES.forEach(function (r) {
            var x = a[r[0]] || 0, y = b[r[0]] || 0;
            if (y > x) up.push(res_label(r[0], y));
            else if (y < x) down.push(y ? res_label(r[0], y) : "no " + r[0]);
        });
        if (b.sinv && !a.sinv) up.push("SInv");
        if (a.sinv && !b.sinv) down.push("no SInv");
        return [up, down];
    }

    function res_list(s)
    {
        var l = [];
        RES.forEach(function (r) {
            var n = s[r[0]] || 0;
            if (!n) return;
            l.push(res_label(r[0], n));
        });
        if (s.sinv) l.push("SInv");
        return l;
    }

    function mark(good, t) { return sp(good ? C.good : C.bad, (good ? "▲ " : "▼ ") + t); }

    // one cell pair: value, and its change from now ("" = unchanged: dimmed)
    function change_cell(row, now, v)
    {
        var a = now[row[1]], b = v[row[1]];
        if (a === b) return [row[2](b), ""];
        var shown_a = row[2](a), shown_b = row[2](b);
        if (shown_a === shown_b) return [shown_b, ""];
        var good = row[3] > 0 ? b > a : b < a;
        var txt;
        if (row[1] === "delay")
            txt = ((Math.abs(b - a)) / 1000).toFixed(1) + (b < a ? " faster" : " slower");
        else if (row[1] === "will" || row[1] === "stealth")
            txt = (b > a ? "+" : "−") + Math.abs(Math.floor(b / (row[1] === "will" ? 40 : 50))
                                               - Math.floor(a / (row[1] === "will" ? 40 : 50)));
        else if (row[1] === "ac" || row[1] === "ev" || row[1] === "sh")
            txt = (b > a ? "+" : "−") + dec1(Math.abs(Math.floor(b / 10) * 10 - Math.floor(a / 10) * 10));
        else
            txt = (b > a ? "+" : "−") + Math.abs(b - a);
        return [shown_b, mark(good, txt)];
    }

    // groups: [{title, n}] with n 1 (plain) or 2 (value + change); the
    // first two columns are fixed; each compared column is as wide as its
    // title needs, its change column taking the rest
    function gear_table(groups, rows)
    {
        var o = '<table style="border-collapse:collapse;margin-top:2px;table-layout:auto">'
            + '<colgroup><col style="width:112px"><col style="width:70px"></colgroup><tr><td></td>';
        groups.forEach(function (g) {
            o += '<td colspan="' + g.n + '" style="padding:2px 24px 3px 0;font-size:12px;color:' + C.dim
                + ';letter-spacing:0.06em;vertical-align:bottom;line-height:1.25">'
                + '<div style="white-space:nowrap;max-width:330px;overflow:hidden;text-overflow:ellipsis">'
                + g.title + '</div></td>';
        });
        o += '</tr>';
        rows.forEach(function (r) {
            o += '<tr><td style="padding:1px 0;color:' + C.lab + ';white-space:nowrap">' + r[0] + '</td>';
            r.slice(1).forEach(function (c, i) {
                if (Array.isArray(c))
                {
                    var changed = c[1] !== "";
                    o += '<td style="padding:1px 0;white-space:nowrap;width:62px;min-width:62px;color:'
                        + (changed ? "#d8d8d8" : "#666") + '">' + c[0] + '</td>'
                        + '<td style="padding:1px 24px 1px 0;white-space:nowrap">' + (c[1] || "") + '</td>';
                }
                else
                    o += '<td style="padding:1px 0;white-space:nowrap;' + (i === 0
                        ? 'color:' + C.val + ';font-weight:bold' : 'color:#bbb') + '">' + c + '</td>';
            });
            o += '</tr>';
        });
        return o + '</table>';
    }

    // a talisman leads with what the form changes most: HP and defences
    var TAL_ORDER = ["hp", "mp", "ac", "ev", "sh", "str", "int", "dex", "delay", "slay", "will", "stealth"];

    function gear_rows(now, cases, only_changed, order)
    {
        var rows = [];
        var list = order ? order.map(function (k) {
            return GEAR_ROWS.filter(function (r) { return r[1] === k; })[0]; }) : GEAR_ROWS;
        list.forEach(function (row) {
            if (now[row[1]] == null) return;
            var differs = cases.some(function (c) { return row[2](c[row[1]]) !== row[2](now[row[1]]); });
            if (only_changed && !differs) return;
            rows.push([row[0], row[2](now[row[1]])].concat(cases.map(function (c) {
                return change_cell(row, now, c); })));
        });
        // resistances as one row: the list, and what is gained or lost
        var rn = res_list(now);
        var any = cases.some(function (c) { return res_list(c).join(" ") !== rn.join(" "); });
        if (any)
            rows.push(["Resist", rn.join(" ") || "none"].concat(cases.map(function (c) {
                var rc = res_list(c), ch = res_changes(now, c);
                var t = (ch[0].length ? sp(C.good, "▲ " + ch[0].join(" ")) : "")
                    + (ch[1].length ? (ch[0].length ? " " : "") + sp(C.bad, "▼ " + ch[1].join(" ")) : "");
                return [rc.join(" ") || "none", t];
            })));
        return rows;
    }

    // "A ring that increases ..." -> "Increases ..." (the title names it)
    function tidy_first(t)
    {
        var o = String(t || "").trim(), r = o;
        r = r.replace(/^an? \w+ containing\s+/i, "Contains ")
             .replace(/^(?:an?|the)\s+(?:[\w'-]+\s+){0,2}[\w'-]+,?\s+(?:that|which)\s+/i, "");
        return r === o ? o : r.charAt(0).toUpperCase() + r.slice(1);
    }
    function first_sentence(t) { var m = /^.*?[.!?](?=\s|$)/.exec(String(t || "").trim()); return m ? m[0] : String(t || "").trim(); }

    // the game's quote in full, last in the sheet; More (M) after it
    function footer(info)
    {
        var o = "";
        if (info.lore)
            o += '<div class="sdc-is-quote" style="margin-top:12px;white-space:pre-wrap;'
                + 'color:#8a8a8a;font-style:italic;font-size:14px">' + esc(info.lore) + '</div>';
        o += '<div class="sdc-is-more" style="margin-top:12px;color:' + C.dim
            + ';cursor:pointer">▸ More  ' + sp("#888", "(M)") + '   '
            + sp(C.dim, "the game's full text" + (info.found ? ", where found" : ""))
            + '</div><div class="sdc-is-moretext" style="display:none;margin-top:6px;'
            + 'white-space:pre-wrap;color:#aaa;font-size:14px">' + esc(info.more) + '</div>';
        return o;
    }

    function warn_html(info, d)
    {
        if (!(info.warn || d.useless && info.warn !== "")) return "";
        return '<div style="margin:0 0 10px;padding:5px 10px;border-left:3px solid '
            + C.warn + ';background:rgba(255,90,70,0.10);color:' + C.warn + '">⚠ '
            + esc(info.warn || "Useless to you.") + '</div>';
    }

    // short property names from the game's search tags: {Dex+5} {rF+}
    function short_props(t)
    {
        var m = /Stash search prefixes:([^\n]*)/.exec(t || "");
        if (!m) return [];
        return (m[1].match(/\{[^}]+\}/g) || []).map(function (x) { return x.slice(1, -1); })
            .filter(function (x) { return !/^(inventory|jewellery|talisman|artefact|unidentified|identified)$/i.test(x); });
    }

    function build_jewellery(d, info)
    {
        var o = warn_html(info, d);
        o += '<div style="color:#cfcfcf">' + esc(tidy_first(first_sentence(info.first))) + '</div>';
        o += tags([d.kind === "amulet" ? "Amulet" : "Ring"].concat(short_props(info.raw)));
        var cases = d.cases || [];
        if (cases.length)
        {
            o += hdr(d.equipped ? "IF YOU TAKE IT OFF" : "IF YOU PUT IT ON");
            var groups = [{ title: "NOW", n: 1 }].concat(cases.map(function (c) {
                if (c.case === "vs")
                    return { n: 2, title: '<span style="color:#5c5c5c;letter-spacing:0">vs </span>'
                             + '<span style="color:#a8a8a8">' + esc(plain(c.name)).toUpperCase() + '</span>' };
                return { n: 2, title: c.case === "without" ? "WITHOUT IT" : "WITH THIS" };
            }));
            var rows = gear_rows(d.now, cases, true);
            if (rows.length)
                o += gear_table(groups, rows);
            else
                o += '<div style="color:#999">No change to your stats.</div>';
        }
        // properties the table can't show (randarts: Fly, *Contam ...)
        var shown = /^(rF|rC|rElec|rPois|rN|rCorr|SInv|Str|Int|Dex|AC|EV|SH|Slay|Will|Stlth|HP|MP)/;
        var other = (info.props || []).filter(function (p) { return !shown.test(p.name); });
        if (other.length)
        {
            o += hdr("PROPERTIES");
            other.forEach(function (p) {
                o += '<div>' + sp(C.val, esc(p.name)) + '  ' + sp(C.dim, esc(p.short)) + '</div>';
            });
        }
        o += footer(info);
        return '<div class="sdc-itemsheet" style="padding:2px 4px 4px;font-size:15px;line-height:1.45">' + o + '</div>';
    }

    // the game's talisman table: header, then Min / Max / Cur rows
    function talisman_table(t)
    {
        var lines = String(t || "").split("\n"), out = null;
        for (var i = 0; i < lines.length; i++)
        {
            if (/^-{10,}\s*$/.test(lines[i]) && i > 0)
            {
                var head = lines[i - 1].trim().split(/\s{2,}/);
                var rows = {};
                for (var j = i + 1; j < lines.length && j < i + 5; j++)
                {
                    var c = lines[j].trim().split(/\s{2,}/);
                    if (/^(Min|Max|Cur)$/.test(c[0])) rows[c[0]] = c.slice(1);
                }
                if (rows.Min && rows.Max && rows.Cur) out = { head: head, rows: rows };
                break;
            }
        }
        return out;
    }

    var TAL_NAMES = { "HP": "Max HP", "UC Base Dmg": "Unarmed damage", "Breath Dmg": "Breath attack" };

    function build_talisman(d, info, full)
    {
        // the game frames its skill table with ____ lines, which parse_text
        // takes for the quote's separator: read the full text here
        var t = String(full || info.raw).replace(/\r/g, ""), o = warn_html(info, d), m;
        var parts = t.split(/\n_{6,}\n?/);
        info.lore = parts.length > 3 ? parts.slice(3).join("\n").trim() : "";
        info.more = t.split("\n").filter(function (l) {
            return !/^(Stash search prefixes|Menu\/colouring prefixes):/.test(l) && !/^_{6,}\s*$/.test(l);
        }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
        var para = (parts[0].split(/\n\s*\n/).filter(function (x) { return /\S/.test(x); })[0] || "")
            .replace(/\s+/g, " ");
        var tr = /Transforms the wearer[^.]*\./.exec(para);
        o += '<div style="color:#cfcfcf">' + esc(tr ? tr[0] : first_sentence(para)) + '</div>';
        var tg = ["Talisman"];
        if ((m = /Size:\s*(\w+)/.exec(t))) tg.push(m[1]);
        if ((m = /Melds:\s*([^\n]+)/.exec(t))) tg.push("Melds " + m[1].trim().toLowerCase());
        o += tags(tg);

        var tab = talisman_table(t);
        var form = (d.cases || []).filter(function (c) { return c.case === "form"; })[0];
        if (form)
        {
            o += hdr("TRANSFORMED");
            var rows = gear_rows(d.now, [form], true, TAL_ORDER).filter(function (r) { return r[0] !== "Resist"; });
            if (rows.length)
                o += gear_table([{ title: "NOW", n: 1 }, { title: "AT YOUR SKILL", n: 2 }], rows);
            // what you only have in the form, and resistances gained or lost
            var plus = [], minus = [];
            if (tab)
                tab.head.slice(1).forEach(function (h, i) {
                    if (/\bHP\b|\bAC\b/.test(h)) return;
                    plus.push((TAL_NAMES[h] || h) + " " + tab.rows.Cur[i + 1]);
                });
            var ch = res_changes(d.now, form);
            if (ch[0].length) plus.push(ch[0].join(" "));
            if (ch[1].length) minus.push(ch[1].join(" "));
            if (plus.length || minus.length)
                o += '<div style="margin-top:8px">'
                    + plus.map(function (x) { return '<div>' + sp(C.good, "+ ") + esc(x) + '</div>'; }).join("")
                    + minus.map(function (x) { return '<div>' + sp(C.bad, "− ") + esc(x) + '</div>'; }).join("")
                    + '</div>';
        }

        var melds = form && form.melds && form.melds.length ? form.melds.map(plain) : [];
        var supp = (m = /Mutations Suppressed:\s*([^\n]+)/i.exec(t)) ? m[1].trim().toLowerCase() : "";
        if (melds.length || supp)
        {
            o += hdr("WHILE TRANSFORMED");
            if (melds.length)
                o += '<div>' + sp(C.lab, "Melds: ") + esc(melds.join(", ")) + '</div>';
            if (supp)
                o += '<div>' + sp(C.lab, "Mutations suppressed: ") + esc(supp) + '</div>';
        }

        if (tab)
        {
            o += hdr("WITH MORE SHAPESHIFTING");
            var you = parseFloat(tab.rows.Cur[0]), lo = parseFloat(tab.rows.Min[0]),
                hi = parseFloat(tab.rows.Max[0]);
            // marks placed as a share of the popup's width (minus the label
            // column and room for the last label), so they always fit
            var span = Math.max(27, hi + 2), L = 150, R = 60;
            var frac = function (v) { return Math.max(0, Math.min(v, span)) / span; };
            var x = function (v) { return "calc(" + L + "px + (100% - " + (L + R) + "px) * " + frac(v).toFixed(4) + ")"; };
            // FULL only while your skill is below it (once reached, its values
            // are yours: owner, session 09); marks at the same skill are
            // drawn as one ("YOU, MAX · 7.0")
            var marks = [];
            [[you, "YOU", tab.rows.Cur, "#ffd84a"], [lo, "FULL", tab.rows.Min, "#9c9"],
             [hi, "MAX", tab.rows.Max, "#9c9"]].forEach(function (k, i) {
                if (i === 1 && you >= lo - 0.05) return;
                var same = marks.filter(function (m) { return Math.abs(m.v - k[0]) < 0.05; })[0];
                if (same) { same.name += ", " + k[1]; return; }
                marks.push({ v: k[0], name: k[1], vals: k[2], col: k[3], you: i === 0 });
            });
            o += '<div class="sdc-is-mk" style="position:relative;height:40px;margin-top:4px">';
            marks.forEach(function (k, i) {
                o += '<span data-k="' + i + '" style="position:absolute;left:' + x(k.v) + ';top:0;font-size:12px;'
                    + 'letter-spacing:0.06em;white-space:nowrap;color:' + k.col
                    + ';transform:translateX(' + (k.you ? '0' : '-50%') + ')">'
                    + k.name + " · " + esc(k.vals[0]) + '</span>';
            });
            o += '<div style="position:absolute;left:' + L + 'px;top:24px;right:' + R + 'px;height:4px;background:#333"></div>'
                + '<div style="position:absolute;left:' + x(lo) + ';top:24px;width:calc((100% - ' + (L + R)
                + 'px) * ' + (frac(hi) - frac(lo)).toFixed(4) + ');height:4px;background:#5a7a3a"></div>';
            marks.forEach(function (k) {
                o += '<div style="position:absolute;left:calc(' + x(k.v) + ' - 1px);top:19px;width:3px;'
                    + 'height:14px;background:' + k.col + '"></div>';
            });
            o += '</div>';
            tab.head.slice(1).forEach(function (h, i) {
                o += '<div class="sdc-is-mk" style="position:relative;height:24px"><span style="position:absolute;left:0;color:'
                    + C.lab + '">' + esc(TAL_NAMES[h] || h) + '</span>';
                marks.forEach(function (k, j) {
                    var val = k.vals[i + 1] || "";
                    var col = k.you ? (/^-/.test(val) ? "#ff8a7a" : C.val) : "#cfe8c0";
                    o += '<span data-k="' + j + '" style="position:absolute;left:' + x(k.v) + ';transform:translateX('
                        + (k.you ? '0' : '-50%') + ');white-space:nowrap;color:' + col
                        + (k.you ? ';font-weight:bold' : '') + '">' + esc(val) + '</span>';
                });
                o += '</div>';
            });
            if ((m = /(At 100% training you would reach [^\n]*?XLs\.)/.exec(t)))
                o += '<div style="color:#aaa;margin-top:4px">' + esc(m[1]) + '</div>';
        }
        o += footer(info);
        return '<div class="sdc-itemsheet" style="padding:2px 4px 4px;font-size:15px;line-height:1.45">' + o + '</div>';
    }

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
        o += footer(info);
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
        try
        {
            var info0 = parse_text(original);
            html = d.kind === "ring" || d.kind === "amulet" ? build_jewellery(d, info0)
                 : d.kind === "talisman" ? build_talisman(d, info0, original)
                 : build(d, info0);
        }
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
        space_marks(box);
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
              .on("click.sdcis", ".sdc-is-more", function () { toggle("more"); });
        return true;
    }

    // skill-bar marks close together: measure what was drawn. When two
    // would touch, the left one ends at its mark and the right one starts at
    // its mark. If that still touches, a label goes up a line (over its mark)
    // and a value moves right just enough.
    function space_marks(box)
    {
        var rows = box.querySelectorAll(".sdc-is-mk");
        if (!rows.length) return;
        var i, r, spans = box.querySelectorAll(".sdc-is-mk span[data-k]");
        for (i = 0; i < spans.length; i++)
        {
            var e0 = spans[i];
            e0.style.marginLeft = ""; e0.style.top = "";
            if (e0.sdc_tf == null) e0.sdc_tf = e0.style.transform;
            e0.style.transform = e0.sdc_tf;
        }
        rows[0].style.marginTop = "";
        var rect = function (e) { return e.getBoundingClientRect(); };
        var up = false;
        for (r = 0; r < rows.length; r++)
        {
            var items = Array.prototype.slice.call(rows[r].querySelectorAll("span[data-k]"))
                .filter(function (e) { return e.textContent; })
                .sort(function (x, y) { return rect(x).left - rect(y).left; });
            // the row's name (values rows) is the floor nothing may cross
            var name = rows[r].querySelector("span:not([data-k])");
            var floor = name ? rect(name).right : -1e9;
            var end = floor, ends2 = -1e9, prev = null;
            items.forEach(function (e) {
                if (rect(e).left < end + 10 && prev && !prev.sdc_flip)
                {
                    // left one ends at its mark, this one starts at its mark
                    var keep = [prev.style.transform, e.style.transform];
                    prev.style.transform = "translateX(-100%)";
                    e.style.transform = "translateX(0)";
                    var p0 = prev.sdc_prev_end;
                    if (rect(prev).left < p0 + 10 || rect(e).left < rect(prev).right + 10)
                    { prev.style.transform = keep[0]; e.style.transform = keep[1]; }
                    else { prev.sdc_flip = true; end = rect(prev).right; }
                }
                if (rect(e).left < end + 10)
                {
                    if (r === 0 && rect(e).left >= ends2 + 10)
                    { e.style.top = "-18px"; up = true; ends2 = rect(e).right; e.sdc_prev_end = -1e9; prev = null; return; }
                    var d = Math.ceil(end + 10 - rect(e).left);
                    e.style.marginLeft = d + "px";
                }
                e.sdc_prev_end = end;
                e.sdc_flip = false;
                end = rect(e).right;
                prev = e;
            });
        }
        if (up) rows[0].style.marginTop = "22px";
    }
    window.addEventListener("resize", function () {
        if (active && document.body.contains(active.pop)) space_marks(active.box);
    });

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
        // the popup usually comes just after its data: keep looking for it
        // for a while, whether or not the page is being watched
        if (d.kind === "none") { window.setTimeout(scan, 0); return; }
        var t0 = kit_now();
        (function look() {
            scan();
            var pops = document.querySelectorAll("#ui-stack > .ui-popup");
            var mine = d.gen === undefined
                || Array.prototype.some.call(pops, function (p) { return gen_of(p) === d.gen; });
            if (!mine && kit_now() - t0 < 2500) window.setTimeout(look, 100);
        })();
    }

    // Starting or resuming a game from the main menu rebuilds the game
    // screen, #ui-stack included, but this module isn't loaded again: watch
    // the new one (session 09: the old one was watched forever, so a popup
    // was only caught when its data happened to come after it, the
    // owner's "random" sheets with no reason line).
    var obs = new MutationObserver(function () { scan(); }), observed = null;
    function watch()
    {
        var st = document.getElementById("ui-stack");
        if (!st || st === observed) return;
        obs.disconnect();
        observed = st;
        obs.observe(st, { childList: true, subtree: true });
        report("watching the popup area" + (n_watch++ ? " again (game screen rebuilt)" : ""));
    }
    var n_watch = 0;
    watch();
    api.on("game_init", watch);
    window.setInterval(watch, 1000);

    // M inside a sheet: toggle More (the game ignores it)
    document.addEventListener("keydown", function (ev) {
        if (!active || !document.body.contains(active.pop)
            || ev.altKey || ev.ctrlKey || ev.metaKey) return;
        var k = (ev.key || "").toLowerCase();
        if (k === "!") active.spell = true;
        if (k === "m" && toggle("more"))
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
    window.sdc_itemsheet_diag = function () {
        return diag.join("\n") + "\nwatching the current popup area: "
            + (!!observed && observed === document.getElementById("ui-stack"));
    };
    window.sdc_itemsheet_feed = function (d) { on_item(d); };   // tests
    window.sdc_itemsheet_parse = parse_text;

    return {};
});
