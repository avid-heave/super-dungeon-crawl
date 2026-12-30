// Session 18: mockups for the skill screen (m) in the drop menu's look.
// Load on an open skill screen, set window.sdc_skill_data (the numbers
// session18-skill-scrape.py read off the real screen), then call
//   sdc_skill_mock("A"|"B"|"C", { cur: "Axes", mode: "manual", show: "useful" })
//   A  two columns, as the drop menu: YOUR SKILLS / IN TRAINING
//   B  every number at once: one row per skill, two halves, level bars
//   C  the list, and a panel for the skill under the cursor
// Every number comes from the game. The headings (Weapons, Defence, Magic,
// Other), the key hints' wording and the layouts are proposals.
(function () {
    "use strict";
    var D = require.s.contexts._.defined;
    var GROUPS = [
        ["Weapons", ["Fighting", "Maces & Flails", "Axes", "Polearms", "Staves", "Unarmed Combat",
                     "Throwing", "Short Blades", "Long Blades", "Ranged Weapons"]],
        ["Defence", ["Armour", "Dodging", "Shields", "Stealth"]],
        ["Magic", ["Spellcasting", "Conjurations", "Hexes", "Summonings", "Necromancy", "Forgecraft",
                   "Translocations", "Alchemy", "Fire Magic", "Ice Magic", "Air Magic", "Earth Magic"]],
        ["Other", ["Invocations", "Evocations", "Shapeshifting"]]
    ];
    var CSS = `
    .menu_skills.sk-on > :not(.sdc-dm) { display: none !important; }
    .sdc-dm.sk { --off: #5d7570; --train: #4f9a5f; --focus: #8fe08f; margin-top: 0; font-family: inherit; }
    .sdc-dm.sk .dm-top { gap: 14px; }
    .sdc-dm.sk .sk-sw { display: flex; gap: 4px; align-items: baseline; }
    .sdc-dm.sk .sk-sw + .sk-sw { margin-left: 10px; }
    .sdc-dm.sk .sk-sw > b, .sdc-dm.sk .sk-k { font-weight: normal; font-size: 13px; color: var(--txt);
        border: 1px solid #3b5450; border-radius: 3px; padding: 0 5px; margin-right: 3px; }
    .sdc-dm.sk canvas.dm-pic { image-rendering: pixelated; }
    .sdc-dm.sk .sk-num { flex: none; text-align: right; font-variant-numeric: tabular-nums; }
    .sdc-dm.sk .sk-lv { width: 42px; color: #e0e0d0; }
    .sdc-dm.sk .sk-boost { color: var(--pick); }
    .sdc-dm.sk .sk-apt { width: 34px; color: var(--dim); font-size: 13px; }
    .sdc-dm.sk .sk-cost { width: 44px; color: var(--dim); font-size: 13px; }
    .sdc-dm.sk .sk-tr { width: 48px; color: var(--pick); }
    .sdc-dm.sk .sk-tg { width: 56px; color: var(--txt); font-size: 13px; }
    .sdc-dm.sk .sk-cap { margin-left: auto; display: flex; letter-spacing: .06em; text-transform: uppercase;
        color: var(--dim); font-size: 11px; font-weight: 600; }
    .sdc-dm.sk .sk-cap .sk-num { color: inherit; font-size: 11px; }
    .sdc-dm.sk .dm-col-title { display: flex; padding-right: 6px; padding-left: 0; white-space: nowrap; }
    .menu_skills.sk-on { width: auto !important; max-width: none !important; }
    .sdc-dm.sk .sk-end { margin-left: auto; display: flex; align-items: center; }
    .sdc-dm.sk .sk-share { position: relative; flex: none; width: 74px; height: 8px; background: #1b2624; border-radius: 1px; }
    .sdc-dm.sk .sk-share i { position: absolute; inset: 0 auto 0 0; background: var(--train); border-radius: 1px; }
    .sdc-dm.sk .sk-share.f i { background: var(--focus); }
    /* 0 to 27, with the target as a tick */
    .sdc-dm.sk .sk-track { position: relative; flex: none; width: 108px; height: 8px; background: #1b2624; border-radius: 1px; }
    .sdc-dm.sk .sk-track i { position: absolute; inset: 0 auto 0 0; background: #3f524e; border-radius: 1px; }
    .sdc-dm.sk .t1 .sk-track i, .sdc-dm.sk .sk-track.t1 i { background: var(--train); }
    .sdc-dm.sk .t2 .sk-track i, .sdc-dm.sk .sk-track.t2 i { background: var(--focus); }
    .sdc-dm.sk .sk-track u { position: absolute; top: -3px; bottom: -3px; width: 2px; background: #e0e0d0; }
    .sdc-dm.sk .dm-row.t1 .dm-mark, .sdc-dm.sk .dm-row.t2 .dm-mark { color: var(--pick); }
    .sdc-dm.sk .dm-row.off .dm-name { color: var(--off); }
    .sdc-dm.sk .dm-row.on .dm-name { color: #fff; }
    .sdc-dm.sk .dm-row.t1 .dm-name, .sdc-dm.sk .dm-row.t2 .dm-name { color: #e8f5e8; }
    .sdc-dm.sk .dm-row.off .sk-lv { color: var(--txt); }
    .sdc-dm.sk .dm-row.off .sk-lv.sk-boost { color: #5f9a62; }

    /* A */
    .sdc-dm.A .dm-list { flex: 1; } .sdc-dm.A .dm-floor { flex: 1.08; }
    .sdc-dm.A .dm-list .dm-row .dm-name { color: var(--txt); }
    .sdc-dm.A .dm-list .dm-row.on .dm-name { color: #fff; }
    .sdc-dm.A .dm-row.p > * { opacity: .42; }
    .sdc-dm.A .dm-row.p > .dm-mark { opacity: 1; }
    .sdc-dm.A .dm-row.p.on > * { opacity: .7; }
    .sdc-dm.sk .sk-goal { white-space: nowrap; width: 66px; color: var(--txt); text-align: left; padding-left: 6px; box-sizing: border-box; }
    .sdc-dm.sk .dm-floor .sk-tr { width: 38px; margin-right: 2px; }
    .sdc-dm.sk .dm-floor .dm-back { margin-left: 0; }

    .sdc-dm.C .sk-lv { width: 52px; }

    /* D */
    .sdc-dm.D .dm-list { flex: 1; } .sdc-dm.D .dm-floor { flex: 1.08; }
    .sdc-dm.D .dm-floor .sk-selcat { background: var(--teal); color: #071214; margin-top: 18px; }
    .sdc-dm.sk.D .sk-head canvas { width: 32px; height: 32px; }
    .sdc-dm.sk.D .sk-head { gap: 10px; }
    .sdc-dm.sk.D .sk-hname { font-size: 15px; } .sdc-dm.sk.D .sk-hsub { font-size: 13px; }
    .sdc-dm.sk.D .sk-big { margin-top: 26px; margin-bottom: 28px; }

    /* B */
    .sdc-dm.B { width: min(1120px, 94vw); }
    .sdc-dm.B .dm-half { flex: 1; min-width: 0; }
    .sdc-dm.B .dm-half + .dm-half { border-left: 1px solid var(--rule); margin-left: 14px; padding-left: 14px; }
    .sdc-dm.B .dm-half > .dm-cat { cursor: default; }
    .sdc-dm.B .sk-track { margin-left: auto; width: 86px; }

    /* C */
    .sdc-dm.C .dm-floor > .dm-cat { background: var(--teal); color: #071214; }
    .sdc-dm.C .dm-list { flex: 1; }
    .sdc-dm.C .dm-floor { flex: 1.15; padding: 0 16px 12px; }
    .sdc-dm.C .dm-list .sk-share { width: 64px; margin-left: 12px; }
    .sdc-dm.C .off .sk-share { visibility: hidden; }
    .sdc-dm.sk .sk-head { display: flex; gap: 14px; align-items: center; margin: 6px 0 4px; }
    .sdc-dm.sk .sk-head canvas { width: 64px; height: 64px; flex: none; image-rendering: pixelated; }
    .sdc-dm.sk .sk-hname { color: #fff; font-size: 20px; }
    .sdc-dm.sk .sk-hsub { color: var(--pick); font-size: 14px; margin-top: 2px; }
    .sdc-dm.sk .sk-hsub.none { color: var(--dim); }
    .sdc-dm.sk .sk-big { position: relative; height: 12px; margin: 34px 4px 32px; background: #1b2624; border-radius: 1px; }
    .sdc-dm.sk .sk-big i { position: absolute; inset: 0 auto 0 0; border-radius: 1px; background: #3f524e; }
    .sdc-dm.sk .sk-big.t1 i { background: var(--train); } .sdc-dm.sk .sk-big.t2 i { background: var(--focus); }
    .sdc-dm.sk .sk-big em { position: absolute; inset: 0 auto 0 0; background: repeating-linear-gradient(90deg, #2f5a3a 0 3px, transparent 3px 6px); }
    .sdc-dm.sk .sk-big u { position: absolute; top: -4px; bottom: -4px; width: 2px; margin-left: -1px; background: #e0e0d0; text-decoration: none; }
    .sdc-dm.sk .sk-big u.m { top: 12px; bottom: -6px; background: #7f958f; }
    .sdc-dm.sk .sk-big span { position: absolute; transform: translateX(-50%); white-space: nowrap; font-size: 12px; color: var(--txt); }
    .sdc-dm.sk .sk-big span.up { bottom: 19px; } .sdc-dm.sk .sk-big span.dn { top: 19px; color: var(--dim); }
    .sdc-dm.sk .sk-big span b { color: #fff; font-weight: normal; }
    .sdc-dm.sk .sk-lead { display: flex; line-height: 23px; }
    .sdc-dm.sk .sk-lead s { flex: 1; text-decoration: none; overflow: hidden; white-space: nowrap; color: #3b5450; margin: 0 6px; }
    .sdc-dm.sk .sk-lead b { color: #fff; font-weight: normal; }
    .sdc-dm.sk .sk-lead b.g { color: var(--pick); }
    .sdc-dm.sk .sk-sub { font-size: 11px; letter-spacing: .14em; color: var(--dim); margin: 12px 0 2px; }
    .sdc-dm.sk .sk-text { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--rule); font-size: 13px; line-height: 19px; }
    .sdc-dm.sk .sk-text p { margin: 0 0 7px; }
    `;
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function add(p) { for (var i = 1; i < arguments.length; ++i) if (arguments[i]) p.appendChild(arguments[i]); return p; }

    var gui = D["game-local/tileinfo-gui"], img = null;
    var KEY = { "Alchemy": "TRANSMUTATIONS", "Maces & Flails": "MACES_FLAILS" };
    // the game's own skill pictures (its Mac/Windows tiles version shows them)
    function pic(s) {
        var c = document.createElement("canvas"); c.className = "dm-pic"; c.width = c.height = 32;
        var k = KEY[s.name] || s.name.toUpperCase().replace(/ /g, "_");
        var st = s.mark === "*" ? "FOCUS" : s.mark === "+" ? "ON" : "INACTIVE";
        var t = gui[k + "_" + st]; if (t == null) t = gui[k + "_ON"];
        if (t == null) { console.warn("sdc no picture", k); return c; }
        var i = gui.get_tile_info(t);
        var x = c.getContext("2d"), w = i.ex - i.sx, h = i.ey - i.sy;
        x.drawImage(img, i.sx, i.sy, w, h, i.ox || 0, i.oy || 0, w, h);
        // without the button frame and its black ground, like the item pictures
        x.clearRect(0, 0, 32, 3); x.clearRect(0, 0, 3, 32); x.clearRect(29, 0, 3, 32); x.clearRect(0, 29, 32, 3);
        var d = x.getImageData(0, 0, 32, 32);
        for (var p = 0; p < d.data.length; p += 4)
            if (d.data[p] + d.data[p + 1] + d.data[p + 2] < 30) d.data[p + 3] = 0;
        x.putImageData(d, 0, 0);
        return c;
    }
    function st(s) { return s.mark === "*" ? 2 : s.mark === "+" ? 1 : 0; }
    function cls(s, cur) { return "dm-row " + ["off", "t1", "t2"][st(s)] + (s.name === cur ? " on" : ""); }
    function num(c, t) { return el("span", "sk-num " + c, t); }
    function apt(s) { return num("sk-apt", s.apt > 0 ? "+" + s.apt : String(s.apt)); }
    function lvl(s) { return num("sk-lv" + (s.level > s.base ? " sk-boost" : ""), s.level.toFixed(1)); }
    function target(s) { return s.target && s.target !== "--" ? s.target : ""; }
    function share(s) { var e = el("span", "sk-share" + (st(s) === 2 ? " f" : "")), i = el("i"); i.style.width = Math.min(100, (+s.train || 0) * MAXW) + "%"; return add(e, i); }
    var MAXW = 2;
    function track(s) {
        var e = el("span", "sk-track"), i = el("i"); i.style.width = s.level / 27 * 100 + "%"; e.appendChild(i);
        if (target(s)) { var u = el("u"); u.style.left = target(s) / 27 * 100 + "%"; e.appendChild(u); }
        return e;
    }
    function groups(all) {
        var by = {}; all.forEach(function (s) { by[s.name] = s; });
        return GROUPS.map(function (g) { return [g[0], g[1].map(function (n) { return by[n]; }).filter(Boolean)]; })
                     .filter(function (g) { return g[1].length; });
    }
    function sw(key, names, on) {
        var e = add(el("span", "sk-sw"), el("b", null, key));
        names.forEach(function (n) { e.appendChild(el("span", "dm-tab" + (n === on ? " on" : ""), n)); });
        return e;
    }
    function top_(o) {
        return add(el("div", "dm-top"), el("span", "dm-title", "SKILLS"),
                   sw("/", ["Auto", "Manual"], o.mode || "Manual"), sw("*", ["Useful", "All"], o.show || "Useful"),
                   o.boost ? sw("_", ["Enhanced", "Base"], "Enhanced") : null);
    }
    function foot(extra) {
        var f = el("div", "dm-foot");
        [["a-z", "train / focus / off"], ["A-Z", "train only this"], ["=", "set a target"]].concat(extra || [],
         [["?", "help"], ["Esc", "done"]]).forEach(function (k) {
            f.appendChild(add(el("span"), el("b", null, k[0]), document.createTextNode(k[1]))); });
        return f;
    }
    function cap(cols) { var c = el("span", "sk-cap"); cols.forEach(function (x) { c.appendChild(num(x[0], x[1])); }); return c; }
    function start(s, mark) {
        return add(document.createDocumentFragment(), pic(s), el("span", "dm-key", s.letter),
                   el("span", "dm-mark", mark || s.mark), el("span", "dm-name", s.name));
    }

    function A(all, o) {
        var left = el("div", "dm-list");
        left.appendChild(add(el("div", "dm-col-title sdc-stuck", "Your skills"), cap([["sk-lv", "Level"], ["sk-apt", "Apt"], ["sk-cost", "Cost"]])));
        groups(all).forEach(function (g) {
            left.appendChild(el("div", "dm-cat", g[0]));
            g[1].forEach(function (s) {
                left.appendChild(add(el("div", cls(s, o.cur) + (st(s) ? " p" : "")), start(s, st(s) ? "\u2192" : "-"),
                    add(el("span", "sk-end"), lvl(s), apt(s), num("sk-cost", s.cost))));
            });
        });
        return [left, training(all)];
    }
    function training(all) {
        var right = el("div", "dm-floor"), on = all.filter(st);
        right.appendChild(add(el("div", "dm-cat sdc-stuck", "In training"), el("span", "dm-ck", on.length + " skills")));
        [[2, "FOCUSED"], [1, "TRAINING"]].forEach(function (g) {
            var l = on.filter(function (s) { return st(s) === g[0]; });
            if (!l.length) return;
            right.appendChild(el("div", "dm-grp live", g[1]));
            l.forEach(function (s) {
                var goal = num("sk-goal", target(s) ? "\u2192 " + target(s) : "");
                right.appendChild(add(el("div", "dm-row t" + st(s)), pic(s), el("span", "dm-name", s.name),
                    add(el("span", "sk-end"), lvl(s), goal, share(s), num("sk-tr", s.train + "%"),
                        add(el("span", "dm-back"), el("b", null, s.letter)))));
            });
        });
        return right;
    }

    function B(all, o) {
        var gs = groups(all), n = all.length;
        // fill the left half first; keep a group whole
        var L = [], R = [], c = 0;
        gs.forEach(function (g) { if (!R.length && (c === 0 || c + g[1].length <= n / 2 + 1)) { L.push(g); c += g[1].length; } else R.push(g); });
        return [L, R].map(function (gs) {
            var h = el("div", "dm-half");
            h.appendChild(add(el("div", "dm-col-title", "\u00a0"), cap([["sk-lv", "Level"], ["sk-tg", "Target"], ["sk-tr", "Train"], ["sk-cost", "Cost"], ["sk-apt", "Apt"]])));
            gs.forEach(function (g) {
                h.appendChild(el("div", "dm-cat", g[0]));
                g[1].forEach(function (s) {
                    h.appendChild(add(el("div", cls(s, o.cur)), start(s), track(s), lvl(s), num("sk-tg", target(s)),
                                      num("sk-tr", s.train ? s.train + "%" : ""), num("sk-cost", s.cost), apt(s)));
                });
            });
            return h;
        });
    }

    function lead(k, v, g) { return add(el("div", "sk-lead"), el("span", null, k), el("s", null, new Array(80).join(".")), el("b", g ? "g" : null, v)); }
    function C(all, o) {
        var left = el("div", "dm-list");
        left.appendChild(add(el("div", "dm-col-title sdc-stuck", "Your skills"), cap([["sk-lv", "Level"], ["sk-tr sk-cap-t", "Train"]])));
        groups(all).forEach(function (g) {
            left.appendChild(el("div", "dm-cat", g[0]));
            g[1].forEach(function (s) {
                left.appendChild(add(el("div", cls(s, o.cur)), start(s),
                    add(el("span", "sk-end"), share(s), num("sk-tr", s.train ? s.train + "%" : ""), lvl(s))));
            });
        });
        left.querySelector(".sk-cap").replaceChildren(num("sk-tr", "Train"), num("sk-lv", "Level"));
        return [left, panel(el("div", "dm-floor"), all, o, true)];
    }
    // the drop menu's twin with the selected skill under it
    function D_(all, o) {
        var left = el("div", "dm-list");
        left.appendChild(add(el("div", "dm-col-title sdc-stuck", "Your skills"), cap([["sk-lv", "Level"], ["sk-apt", "Apt"], ["sk-cost", "Cost"]])));
        groups(all).forEach(function (g) {
            left.appendChild(el("div", "dm-cat", g[0]));
            g[1].forEach(function (s) {
                left.appendChild(add(el("div", cls(s, o.cur)), start(s), add(el("span", "sk-end"), lvl(s), apt(s), num("sk-cost", s.cost))));
            });
        });
        return [left, panel(training(all), all, o, false)];
    }
    function panel(p, all, o, full) {
        var s = all.filter(function (x) { return x.name === o.cur; })[0];
        p.appendChild(el("div", "dm-cat sk-selcat" + (full ? " sdc-stuck" : ""), "Selected skill"));
        p.appendChild(add(el("div", "sk-head"), pic(s), add(el("div"), el("div", "sk-hname", s.name),
            !full ? null : el("div", "sk-hsub" + (st(s) ? "" : " none"), st(s) ? ["", "Training", "Focused"][st(s)] + ", " + s.train + "% of your experience" : "Not training"))));
        var big = el("div", "sk-big t" + st(s)), tg = target(s);
        if (tg) { var em = el("em"); em.style.width = tg / 27 * 100 + "%"; big.appendChild(em); }
        var i = el("i"); i.style.width = s.level / 27 * 100 + "%"; big.appendChild(i);
        function mark(v, up, name) {
            var u = el("u", up ? null : "m"); u.style.left = v / 27 * 100 + "%"; big.appendChild(u);
            var x = el("span", up ? "up" : "dn"); x.style.left = v / 27 * 100 + "%";
            if (tg && up && tg - s.level < 6) x.style.transform = name === "you" ? "translateX(-100%) translateX(4px)" : "translateX(-4px)";
            x.innerHTML = up ? name + " <b>" + (+v).toFixed(1) + "</b>" : name; big.appendChild(x);
        }
        mark(s.level, true, "you"); if (tg) mark(tg, true, "target");
        (s.marks || []).forEach(function (m) { mark(m[0], false, m[1]); });
        [[0, "0"], [27, "27"]].forEach(function (m) { var x = el("span", "dn", m[1]); x.style.left = m[0] / 27 * 100 + "%"; big.appendChild(x); });
        p.appendChild(big);
        if (full) {   // in D the list has these
            p.appendChild(lead("Aptitude", s.apt > 0 ? "+" + s.apt : String(s.apt)));
            p.appendChild(lead("Cost", s.cost));
        }
        if (s.level !== s.base) p.appendChild(lead("Without cross-training", s.base.toFixed(1)));
        var eta = /At current training \(\d+%\) you reach [\d.]+ in about ([\d.]+) XLs/.exec(s.desc);
        if (eta) p.appendChild(lead("Reaches " + tg + " in", "about " + eta[1] + " XLs"));
        var inc = /training 1 level of this skill would (.*)/.exec(s.desc);
        if (inc) {
            p.appendChild(el("div", "sk-sub", "ONE MORE LEVEL GIVES"));
            var re = /(AC|EV|SH) by (\d+\.\d+)/g, m;
            while ((m = re.exec(inc[1]))) p.appendChild(lead(m[1], "+" + m[2], +m[2] > 0));
            var f = /improve your spell failure by up to (\d+%)/.exec(s.desc);
            if (f) p.appendChild(lead("Spell failure", "up to \u2212" + f[1], true));
        }
        var tx = el("div", "sk-text");
        s.desc.split("\n").slice(1).filter(function (l) { return l.trim() && !/^(Your current|At |\s*\(|With your|It would)/.test(l); })
              .forEach(function (l) { tx.appendChild(el("p", null, l)); });
        if (full) p.appendChild(tx);   // in D the text is on ?
        return p;
    }

    window.sdc_skill_mock = function (which, o) {
        o = o || {};
        var all = window.sdc_skill_data.skills, st_ = document.getElementById("sk-css");
        if (!st_) { st_ = el("style"); st_.id = "sk-css"; document.head.appendChild(st_); }
        st_.textContent = CSS;
        o.boost = all.some(function (s) { return s.level !== s.base; });
        var pops = document.querySelectorAll(".menu_skills"), m = pops[pops.length - 1];
        m.querySelectorAll(":scope > .sdc-dm").forEach(function (e) { e.remove(); });
        var v = el("div", "sdc-dm sk " + which), cols = el("div", "dm-cols");
        ({ A: A, B: B, C: C, D: D_ })[which](all, o).forEach(function (c) { cols.appendChild(c); });
        add(v, top_(o), cols, foot(o.cur && which === "C" ? [] : []));
        m.appendChild(v); m.classList.add("sk-on");
        m.style.display = "flex"; m.style.maxHeight = "inherit";
        v.style.cssText = "display:flex;flex-direction:column;min-height:0";
        var row = v.querySelector(".dm-row.on"), list = row && row.closest(".dm-list");
        if (list) list.scrollTop = Math.max(0, row.offsetTop + row.offsetHeight - list.offsetTop - list.clientHeight + 40);
        return true;
    };
    window.sdc_skill_ready = new Promise(function (ok) {
        function go() { img = new Image(); img.onload = function () { ok(true); }; img.src = require.toUrl("game-local/gui.png"); }
        if (gui) return go();
        require(["game-local/tileinfo-gui"], function (g) { gui = g; go(); });
    });
})();
