// The skill screen (m) in the drop menu's look (session 18; the owner's pick
// of the mockups: design A, with a key that shows design C's panel instead).
//   - YOUR SKILLS: every skill the screen shows, under teal headings.
//   - at the right, either IN TRAINING (what your experience goes to, with
//     targets; those skills fade in the list, as picked items do in the drop
//     menu) or SELECTED SKILL (the skill under the cursor: a level bar with
//     its target, when the target is reached, what one more level changes,
//     the game's text). Tab switches; the choice is remembered.
// Game side (patches/zzzzzzzzzzz-skill-screen.patch): "sdc_skills" when the
// screen opens and after every key, "sdc_skill_sel" for the skill the cursor
// moved to. The game's own screen (a grid of text) stays underneath, hidden:
// letters, switches, targets and help are its own keys. The cursor is the
// page's (arrows, Page Up/Down, Home/End, pointer); Enter and Space press the
// letter of the skill under it.
// Not used for the tutorial and hints mode, whose texts explain the game's
// own screen, nor with the phone menus (mobilemenus.js has its own).
// Option skill_page; off shows the game's screen.
// Debug: window.sdc_skills_last() (data shown).
define(["jquery", "comm", "./sdc_api", "./listscroll", "require"],
function ($, comm, api, scroll, req) {
    "use strict";

    api.register_option({ key: "skill_page",
                          label: "Skill screen with training and selected skill columns",
                          default: true,
                          choices: [[true, "On"], [false, "Off"]] });

    // headings for the groups the game separates with blank lines
    var GROUPS = [
        ["Weapons", ["Fighting", "Maces & Flails", "Axes", "Polearms", "Staves",
                     "Unarmed Combat", "Throwing", "Short Blades", "Long Blades",
                     "Ranged Weapons"]],
        ["Defence", ["Armour", "Dodging", "Shields", "Stealth"]],
        ["Magic", ["Spellcasting", "Conjurations", "Hexes", "Summonings",
                   "Necromancy", "Forgecraft", "Translocations", "Alchemy",
                   "Fire Magic", "Ice Magic", "Air Magic", "Earth Magic"]],
        ["Other", null]     // Invocations, Evocations, Shapeshifting
    ];
    var MAX = 270;          // levels come in tenths

    var data = null;        // the last sdc_skills message
    var sel = null;         // the details of one skill (sel.cur)
    var cur = -1;           // the skill under the cursor
    var picks = -1;         // data.picks when the cursor last followed a letter
    var shown = false;      // the skill screen was open at the last look
    var n_draw = 0;         // raised by anything that needs a redraw
    var STORE = "sdc-skill-view";
    var view = "train";
    try { if (localStorage.getItem(STORE) === "skill") view = "skill"; }
    catch (e) { /* no storage: starts on In training */ }

    function el(tag, cls, text)
    {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function add(parent)
    {
        for (var i = 1; i < arguments.length; ++i)
            if (arguments[i]) parent.appendChild(arguments[i]);
        return parent;
    }

    // ------------------------------------------------------------ pictures
    // the game's own skill pictures, which only its desktop tiles version
    // shows, without their button frame

    var gui = null, gui_img = null, pics = {}, waiting = [];

    function load_gui()
    {
        if (gui) return;
        req(["./tileinfo-gui"], function (g) {
            var img = new Image();
            img.onload = function () {
                gui = g;
                gui_img = img;
                redraw();
                waiting.splice(0).forEach(function (f) { f(); });
            };
            var known = document.querySelector("img[src*='gui.png']");
            img.src = known ? known.src : req.toUrl("./gui.png");
        });
    }

    function picture(tile, max)
    {
        if (pics[tile]) return pics[tile];
        var c = document.createElement("canvas");
        c.width = c.height = 32;
        var i = gui.get_tile_info(tile);
        var w = i.ex - i.sx, h = i.ey - i.sy;
        var x = c.getContext("2d");
        x.drawImage(gui_img, i.sx, i.sy, w, h, i.ox || 0, i.oy || 0, w, h);
        x.clearRect(0, 0, 32, 3);
        x.clearRect(0, 29, 32, 3);
        x.clearRect(0, 0, 3, 32);
        x.clearRect(29, 0, 3, 32);
        // the ground is black, or dark red on the gold pictures of mastered skills
        var d = x.getImageData(0, 0, 32, 32), p = d.data, ground = max ? 170 : 30;
        for (var k = 0; k < p.length; k += 4)
            if (p[k] + p[k + 1] + p[k + 2] < ground) p[k + 3] = 0;
        x.putImageData(d, 0, 0);
        pics[tile] = c;
        return c;
    }

    function pic(s)
    {
        var c = document.createElement("canvas");
        c.className = "dm-pic";
        c.width = c.height = 32;
        if (gui)
        {
            try { c.getContext("2d").drawImage(picture(s.tile, s.max), 0, 0); }
            catch (err) { api.warn("skill picture", err); }
        }
        return c;
    }

    // ------------------------------------------------------------ the skills

    function groups()
    {
        var left = data.skills.slice();
        return GROUPS.map(function (g) {
            var mine = left.filter(function (s) {
                return !g[1] || g[1].indexOf(s.name) >= 0;
            });
            left = left.filter(function (s) { return mine.indexOf(s) < 0; });
            return { name: g[0], skills: mine };
        }).filter(function (g) { return g.skills.length; });
    }

    function ordered()
    {
        return groups().reduce(function (a, g) { return a.concat(g.skills); }, []);
    }

    function skill(sk)
    {
        return data.skills.filter(function (s) { return s.sk === sk; })[0];
    }

    // 0 not trained, 1 trained, 2 focused. In automatic mode a skill that is
    // on but not in use gets no experience: that counts as not trained.
    function state(s) { return s.share > 0 ? (s.on === 2 ? 2 : 1) : 0; }
    function level(s) { return data.enhanced ? s.enh : s.base; }
    function tenths(n) { return (n / 10).toFixed(1); }
    function signed(n) { return n > 0 ? "+" + n : String(n); }

    // the right side; Gnolls train everything evenly, so there is nothing to
    // list and only the skill's panel is of use
    function side() { return data.even ? "skill" : view; }

    // ------------------------------------------------------------ the view

    function num(cls, text) { return el("span", "sk-num " + cls, text); }

    function level_num(s)
    {
        var l = level(s);
        return num("sk-lv" + (s.max ? " sk-max" : l > s.base ? " sk-up"
                              : l < s.base ? " sk-down" : ""), tenths(l));
    }

    function apt_num(s)
    {
        var e = num("sk-apt", signed(s.apt));
        if (s.manual) e.appendChild(el("span", "sk-manual", "+4"));
        return e;
    }

    function cost_num(s)
    {
        return data.special ? null
            : num("sk-cost" + (s.manual ? " sk-manual" : ""), s.cost || "");
    }

    // where a skill is going: its target, or its level after the potion
    function goal_num(s)
    {
        var to = s["new"] != null ? s["new"] : s.target;
        return num("sk-goal" + (s["new"] != null ? " sk-new" : ""),
                   to > level(s) ? "\u2192 " + tenths(to) : "");
    }

    // the same columns wherever a skill is listed, so that training a skill
    // never hides its aptitude or cost
    var APT = ["sk-apt", "Apt"], COST = ["sk-cost", "Cost"];
    function captions(cols)
    {
        var e = el("span", "sk-end");
        cols.forEach(function (c) {
            if (c !== COST || !data.special) e.appendChild(num(c[0], c[1]));
        });
        return e;
    }

    function share_bar(s)
    {
        // full at half of all experience, so that ordinary shares differ
        var e = el("span", "sk-share t" + state(s)), i = el("i");
        i.style.width = Math.min(100, s.share * 2) + "%";
        return add(e, i);
    }

    function switch_tabs(key, label, names, on, cls)
    {
        var e = add(el("span", "sk-sw" + (cls ? " " + cls : "")),
                    el("b", null, label || key));
        e.setAttribute("data-key", key);
        names.forEach(function (n, i) {
            var t = el("span", "dm-tab" + (i === on ? " on" : ""),
                       n.charAt(0).toUpperCase() + n.slice(1));
            t.setAttribute("data-n", i);
            e.appendChild(t);
        });
        return e;
    }

    function head()
    {
        var t = add(el("div", "dm-top"), el("span", "dm-title", "SKILLS"));
        data.switches.forEach(function (w) {
            t.appendChild(switch_tabs(w.key, w.key, w.names, w.on));
        });
        if (!data.even)
            t.appendChild(switch_tabs("Tab", "Tab", ["In training", "Selected skill"],
                                      side() === "skill" ? 1 : 0, "sk-side"));
        return t;
    }

    function foot()
    {
        var keys = [];
        var letters = data.skills.some(function (s) { return s.letter; });
        if (data.asking === "help")
            keys = [["a-z", "describe a skill"], ["?", "how skills work"], ["Esc", "back"]];
        else if (data.asking === "target")
            keys = [["a-z", "set its target"], ["Esc", "back"]];
        else
        {
            if (letters && !data.even)
            {
                keys.push(["a-z", data.focus ? "train / focus / off" : "train / off"],
                          ["A-Z", "train only this"]);
                if (!data.special)
                    keys.push(["=", "set a target"]);
            }
            if (has_target())
                keys.push(["-", "clear targets"]);
            if (!data.special)
                keys.push(["?", "help"]);
            keys.push([data.special ? "Enter" : "Esc", "done"]);
        }
        var f = el("div", "dm-foot");
        keys.forEach(function (k) {
            f.appendChild(add(el("span"), el("b", null, k[0]),
                              document.createTextNode(k[1])));
        });
        return f;
    }

    function has_target()
    {
        return !data.special && data.skills.some(function (s) { return s.target; });
    }

    function list()
    {
        var training = side() === "train";
        var box = el("div", "dm-list");
        var title = el("div", "dm-col-title sdc-stuck");
        if (data.asking)
            title.appendChild(el("span", "sk-ask", data.asking === "help"
                ? "Press a skill's letter to read about it"
                : "Press a skill's letter to set its target"));
        else
            title.appendChild(el("span", null, "Your skills"));
        box.appendChild(add(title, captions(
            (training ? [] : [["sk-tr", "Train"]]).concat([["sk-lv", "Level"], APT, COST]))));

        groups().forEach(function (g) {
            box.appendChild(el("div", "dm-cat", g.name));
            g.skills.forEach(function (s) {
                var st = state(s);
                var r = el("div", "dm-row t" + st + (s.sk === cur ? " on" : "")
                                  + (training && st && !data.even ? " p" : "")
                                  + (s.letter ? "" : " sk-fixed"));
                r.setAttribute("data-sk", s.sk);
                var mark = s.max || !s.letter ? "" : training && st ? "\u2192"
                         : "-+*".charAt(s.on);
                add(r, pic(s), el("span", "dm-key", s.letter || ""),
                    el("span", "dm-mark", mark), el("span", "dm-name", s.name));
                var end = el("span", "sk-end");
                // (at the right too for the skills in training)
                if (!data.special && s.target && !(training && st))
                    end.appendChild(goal_num(s));
                if (!training)
                    add(end, num("sk-tr", st ? s.share + "%" : ""));
                if (!training && st)
                    r.appendChild(share_bar(s));
                add(end, level_num(s), apt_num(s), cost_num(s));
                box.appendChild(add(r, end));
            });
        });
        return box;
    }

    function training_column()
    {
        var box = el("div", "dm-floor");
        var on = ordered().filter(state);
        var h = el("div", "dm-cat sdc-stuck", "In training");
        if (on.length)
            h.appendChild(el("span", "dm-ck", on.length + (on.length === 1 ? " skill"
                                                                           : " skills")));
        box.appendChild(h);
        // no empty column when there are no targets
        var goals = data.special || on.some(function (s) { return s.target; });
        if (on.length)
            box.appendChild(add(el("div", "dm-row sk-caps"), captions(
                [["sk-lv", "Level"]].concat(goals
                    ? [["sk-goal", data.special ? "New" : "Target"]] : [],
                    [APT, COST, ["sk-tr", "Train"]])),
                add(el("span", "dm-back"), el("b", null, "a"))));
        var focused = on.some(function (s) { return state(s) === 2; });
        [[2, "FOCUSED"], [1, "TRAINING"]].forEach(function (g) {
            var mine = on.filter(function (s) { return state(s) === g[0]; });
            if (!mine.length) return;
            if (focused)
                box.appendChild(el("div", "dm-grp live", g[1]));
            mine.forEach(function (s) {
                var r = el("div", "dm-row t" + g[0]);
                r.setAttribute("data-sk", s.sk);
                add(r, pic(s), el("span", "dm-name", s.name), share_bar(s),
                    add(el("span", "sk-end"), level_num(s), goals ? goal_num(s) : null,
                        apt_num(s), cost_num(s), num("sk-tr", s.share + "%"),
                        s.letter ? add(el("span", "dm-back"), el("b", null, s.letter))
                                 : null));
                box.appendChild(r);
            });
        });
        if (!on.length)
            box.appendChild(el("div", "dm-empty", "Nothing yet."));
        else if (data.auto)
            box.appendChild(el("div", "dm-total",
                "In automatic mode, skills are trained as you use them."));
        return box;
    }

    function lead(name, value, good)
    {
        return add(el("div", "sk-lead"), el("span", null, name),
                   el("s", null, new Array(90).join(".")),
                   el("b", good ? "sk-good" : null, value));
    }

    // 0 to 27: your level, the target (or what the potion gives) and the
    // skill at which your weapon is at its fastest
    function level_bar(s)
    {
        var l = level(s), to = s["new"] != null ? s["new"] : s.target;
        var b = el("div", "sk-big t" + state(s));
        function at(e, n) { e.style.left = n / MAX * 100 + "%"; return e; }
        if (to > l)
        {
            var ahead = el("em");
            ahead.style.left = l / MAX * 100 + "%";
            ahead.style.width = (to - l) / MAX * 100 + "%";
            b.appendChild(ahead);
        }
        var fill = el("i");
        fill.style.width = l / MAX * 100 + "%";
        b.appendChild(fill);
        function above(n, name)
        {
            b.appendChild(at(el("u"), n));
            b.appendChild(at(add(el("span", "sk-up-lab", name + " "),
                                 el("b", null, tenths(n))), n));
        }
        above(l, "you");
        if (to > 0 && to !== l)
            above(to, s["new"] != null ? "new" : "target");
        b.appendChild(at(el("span", "sk-lo-lab sk-ends", "0"), 0));
        b.appendChild(at(el("span", "sk-lo-lab sk-ends", "27"), MAX));
        (sel.marks || []).forEach(function (m) {
            b.appendChild(at(el("u", "sk-mark"), m.at));
            b.appendChild(at(el("span", "sk-lo-lab", m.name + ": min delay at "
                                                     + m.at / 10), m.at));
        });
        return b;
    }

    function panel()
    {
        // the frame's height goes by the list, not by this skill's text: it
        // must not jump as the cursor moves
        var outer = el("div", "sk-panel");
        var box = el("div", "dm-floor");
        outer.appendChild(box);
        box.appendChild(el("div", "dm-cat sdc-stuck", "Selected skill"));
        var s = sel && skill(sel.cur);
        if (!s) return outer;
        var st = state(s);
        var how = s.max ? "Mastered"
                : !st ? (s.on ? "On, but not getting experience" : "Not training")
                : (st === 2 ? "Focused, " : "Training, ") + s.share
                  + "% of your experience";
        box.appendChild(add(el("div", "sk-head"), pic(s),
            add(el("div"), el("div", "sk-name", s.name),
                el("div", "sk-how" + (st || s.max ? "" : " sk-not"), how))));
        box.appendChild(level_bar(s));
        box.appendChild(lead("Aptitude", signed(s.apt)
                             + (s.manual ? ", +4 from a manual" : "")));
        if (s.cost)
            box.appendChild(lead("Cost", s.cost));
        if (s.enh !== s.base)
            box.appendChild(data.enhanced ? lead("Base level", tenths(s.base))
                                          : lead("Enhanced level", tenths(s.enh)));
        if (sel.eta === "never")
            box.appendChild(el("div", "sk-line", "You cannot currently reach "
                                                 + tenths(s.target) + "."));
        else if (sel.eta)
            box.appendChild(lead("Reaches " + tenths(s.target) + " in", sel.eta));
        if ((sel.gains && sel.gains.length) || sel.fail)
        {
            box.appendChild(el("div", "sk-sub", "ONE MORE LEVEL GIVES"));
            (sel.gains || []).forEach(function (g) {
                box.appendChild(lead(g.what, g.by, g.by.charAt(0) === "+"));
            });
            if (sel.fail)
                box.appendChild(lead("Spell failure", "up to "
                    + (sel.fail > 0 ? "+" : "\u2212") + Math.abs(sel.fail) + "%",
                    sel.fail < 0));
        }
        var text = el("div", "sk-text");
        String(sel.text || "").split(/\n\s*\n/).concat(sel.note || [])
            .forEach(function (p) {
                if (p.trim()) text.appendChild(el("p", null, p.replace(/\s*\n\s*/g, " ")));
            });
        box.appendChild(text);
        return outer;
    }

    function build()
    {
        var manual = data.skills.some(function (s) { return s.manual; });
        var v = add(el("div", "sdc-dm sdc-sk sk-" + side()
                              + (manual ? " sk-manuals" : "")), head());
        if (data.special)
            v.appendChild(el("div", "sk-news",
                "You have gained great experience. Select the skills to train."));
        if (data.error)
            v.appendChild(el("div", "sk-error", data.error));
        return add(v, add(el("div", "dm-cols"), list(),
                          side() === "skill" ? panel() : training_column()),
                   foot());
    }

    // labels over the bar: keep them inside it and apart from each other
    function space_labels(v)
    {
        var bar = v.querySelector(".sk-big");
        if (!bar) return;
        var box = bar.getBoundingClientRect();
        [".sk-up-lab", ".sk-lo-lab"].forEach(function (cls) {
            var ends = Array.from(bar.querySelectorAll(cls + ".sk-ends"));
            var labs = Array.from(bar.querySelectorAll(cls + ":not(.sk-ends)"))
                .map(function (e) {
                    var r = e.getBoundingClientRect();
                    return { e: e, w: r.width, at: r.left, x: r.left };
                }).sort(function (a, b) { return a.at - b.at; });
            var lo = box.left - 4, hi = box.right + 4;
            if (labs.length === 2 && labs[0].x + labs[0].w + 14 > labs[1].x)
            {
                var over = labs[0].x + labs[0].w + 14 - labs[1].x;
                labs[0].x -= over / 2;
                labs[1].x += over / 2;
            }
            if (labs.length && labs[0].x < lo)
            {
                labs[0].x = lo;
                if (labs[1]) labs[1].x = Math.max(labs[1].x, lo + labs[0].w + 14);
            }
            var last = labs[labs.length - 1];
            if (last && last.x + last.w > hi)
            {
                last.x = hi - last.w;
                if (labs.length === 2)
                    labs[0].x = Math.min(labs[0].x, last.x - labs[0].w - 14);
            }
            labs.forEach(function (l) {
                if (l.x !== l.at)
                    l.e.style.marginLeft = (l.x - l.at) + "px";
            });
            // the 0 and 27 give way to a label
            ends.forEach(function (e) {
                var r = e.getBoundingClientRect();
                if (labs.some(function (l) {
                        return l.x < r.right + 6 && l.x + l.w > r.left - 6;
                    }))
                {
                    e.style.visibility = "hidden";
                }
            });
        });
    }

    // ------------------------------------------------------------ the cursor

    var send_timer = 0, sent_at = 0;

    // tell the game which skill the cursor is on; the last one only, and not
    // more often than it answers (a burst of messages can jam its connection)
    function tell()
    {
        if (send_timer) return;
        var wait = Math.max(0, 60 - (Date.now() - sent_at));
        send_timer = window.setTimeout(function () {
            send_timer = 0;
            if (!data || !shown || (sel && sel.cur === cur)) return;
            sent_at = Date.now();
            comm.send_message("sdc_skill_cmd", { cur: cur });
        }, wait);
    }

    function go(sk)
    {
        if (sk === cur) return;
        cur = sk;
        tell();
        redraw();
    }

    function step(by)
    {
        var o = ordered();
        var at = o.findIndex(function (s) { return s.sk === cur; });
        // up and down go round, as on the game's screen; pages stop at the end
        var to = Math.abs(by) === 1 ? (at + by + o.length) % o.length
                                    : Math.max(0, Math.min(o.length - 1, at + by));
        go(o[to].sk);
    }

    function press(ch) { comm.send_message("key", { keycode: ch.charCodeAt(0) }); }

    function press_skill(sk)
    {
        var s = skill(sk);
        if (s && s.letter) press(s.letter);
    }

    function set_view(to)
    {
        if (data.even || to === view) return;
        view = to;
        try { localStorage.setItem(STORE, view); }
        catch (e) { /* lasts until the page is reloaded */ }
        redraw();
    }

    function clear_targets()
    {
        if (has_target()) comm.send_message("sdc_skill_cmd", { clear: true });
    }

    // the page, when it is what the keys go to
    function top_view()
    {
        var pops = document.querySelectorAll("#ui-stack .ui-popup");
        var v = pops.length && pops[pops.length - 1].querySelector(".sdc-sk");
        return v && v.offsetParent ? v : null;
    }

    window.addEventListener("keydown", function (ev) {
        if (!data || ev.ctrlKey || ev.altKey || ev.metaKey
            || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName || ""))
        {
            return;
        }
        var v = top_view();
        if (!v) return;
        var pane = v.querySelector(".dm-list"), row = pane.querySelector(".dm-row");
        var page = Math.max(2, Math.floor(pane.clientHeight
                                          / (row && row.offsetHeight || 30)) - 1);
        switch (ev.key)
        {
        case "ArrowUp": step(-1); break;
        case "ArrowDown": step(1); break;
        case "PageUp": step(-page); break;
        case "PageDown": step(page); break;
        case "Home": step(-999); break;
        case "End": step(999); break;
        case "ArrowLeft": case "ArrowRight": break;
        case "Tab": case "!":
            set_view(view === "train" ? "skill" : "train"); break;
        case "-": clear_targets(); break;
        case "Enter":
            if (data.special) return;       // done: the game's own key
            press_skill(cur); break;
        case " ": press_skill(cur); break;
        default: return;
        }
        ev.preventDefault();
        ev.stopImmediatePropagation();
    }, true);

    $(document).on("click", ".sdc-sk .dm-row[data-sk]", function (ev) {
        if (ev.which === 1) press_skill(+this.getAttribute("data-sk"));
    }).on("mousemove", ".sdc-sk .dm-list .dm-row[data-sk]", function (ev) {
        if (scroll.moved(ev.originalEvent)) go(+this.getAttribute("data-sk"));
    }).on("click", ".sdc-sk .sk-sw", function (ev) {
        if (ev.which !== 1) return;
        var t = ev.target.closest(".dm-tab"), key = this.getAttribute("data-key");
        if (t && t.classList.contains("on")) return;
        if (key === "Tab")
            set_view(t ? (t.getAttribute("data-n") === "1" ? "skill" : "train")
                       : view === "train" ? "skill" : "train");
        else
            press(key);
    });

    // ------------------------------------------------------------ syncing

    function sync()
    {
        var menus = document.querySelectorAll("#ui-stack .menu_skills");
        if (shown && !menus.length)
            data = sel = null;          // closed: don't show old numbers next time
        shown = menus.length > 0;
        menus.forEach(function (m) {
            // inside the menu: a click outside it closes the screen (ui.js)
            var old = m.querySelector(":scope > .sdc-sk");
            var want = data && api.get("skill_page")
                       && !document.body.classList.contains("sdc-mm");
            m.classList.toggle("sdc-sk-on", !!want);
            if (!want)
            {
                if (old) old.remove();
                return;
            }
            if (old && m.__sdc_drawn === n_draw) return;
            try
            {
                load_gui();
                var v = build();
                var at = old && [old.querySelector(".dm-list").scrollTop,
                                 old.querySelector(".dm-floor").scrollTop,
                                 old.__sdc_side];
                v.__sdc_side = side() + (side() === "skill" ? sel && sel.cur : "");
                if (old) old.replaceWith(v);
                else m.appendChild(v);
                m.__sdc_drawn = n_draw;
                space_labels(v);
                var pane = v.querySelector(".dm-list");
                if (at)
                {
                    pane.scrollTop = at[0];
                    if (at[2] === v.__sdc_side)
                        v.querySelector(".dm-floor").scrollTop = at[1];
                }
                if (m.__sdc_cur !== cur)
                    scroll.reveal(pane, pane.querySelector(".dm-row.on"));
                m.__sdc_cur = cur;
            }
            catch (err)
            {
                m.classList.remove("sdc-sk-on");
                api.warn("skill screen", err);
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
    function redraw() { n_draw++; soon(); }

    // watch the popup area (it is replaced when the game screen is rebuilt)
    var observed = null;
    var obs = new MutationObserver(soon);
    function watch()
    {
        var st = document.getElementById("ui-stack");
        if (!st || st === observed) return;
        obs.disconnect();
        observed = st;
        obs.observe(st, { childList: true });
        soon();
    }
    watch();
    api.on("game_init", watch);
    api.on("setting", function (key) {
        if (key === "skill_page" || key === "mobile_menus" || key === "mobile") redraw();
    });
    window.setInterval(watch, 1000);
    window.addEventListener("resize", function () { if (shown) redraw(); });

    try {
        comm.register_handlers({
            sdc_skills: function (d) {
                data = d;
                if (d.sel && (picks !== d.picks || !skill(cur) || cur === d.sel.cur))
                {
                    cur = d.sel.cur;
                    sel = d.sel;
                }
                else if (skill(cur))
                {
                    sel = null;     // the cursor is ahead of the game: ask again
                    tell();
                }
                picks = d.picks;
                redraw();
            },
            sdc_skill_sel: function (d) {
                if (!data) return;
                sel = d;
                redraw();
                if (d.cur !== cur) tell();
            }
        });
    }
    catch (err) { api.warn("sdc_skills handler", err); }

    window.sdc_skills_last = function () { return { data: data, sel: sel, cur: cur }; };

    // for combatlog.js: a skill's picture by its name in tileinfo-gui
    // ("AXES"), handed to fn when the pictures have loaded
    function icon(key, fn)
    {
        if (gui) { fn(gui[key + "_ON"] ? pic({ tile: gui[key + "_ON"] }) : null); return; }
        waiting.push(function () { icon(key, fn); });
        load_gui();
    }

    return { icon: icon };
});
