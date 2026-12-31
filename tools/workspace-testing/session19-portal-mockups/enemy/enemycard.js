// Mockup of the dangerous-enemy banner in the timed portal card's style (session 19).
// sdc_enemy_mock(id, host, {opt: 1-5, top: "eyes"|"surge"|"none", small, still})
(function () {
    "use strict";
    var N = 32, CS = 7, H, EDGE, HEAD, PIC_X, TEXT_X, CELL;
    var MONO = "'SDC Mono','DejaVu Sans Mono',Menlo,monospace";
    var RAMP = " .:-=+*o%#&@".split("");
    var kit = { now: function () { return performance.now(); } };
    var ENEMIES = {"sigmund": {"title": "SIGMUND", "seen": "You encounter Sigmund the Dreaded.", "gear": "He is wielding a +0 scythe.", "threat": "Tough", "img": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAFEUlEQVR4AaSXXYhVVRTH/+c6oVGCUT5leAN703T0KcrmCj70YulDD1E5Fgx9g1ISZtktmgIjRihmgqH5yJHoaaYeeimcO0TUgzpaCj0InSGFoJwZSdDBmXtav3XPuffM/SYP+3/W3mutvdd/rb3PvjMZ3doT2fRqmKr91pJAlMkQoN6K0R+ZQGnETo38Y/Ny0ZLAcvfyyIOXR3EnIWPDtkk0JdAke625MrsM86fP6P5i5Lrp6WnjoLZI1CXQLDArgzX33K01fxaEDMNQg4ODqJXuu6LFqy4B5jiJt1fSrUZEhpeH8jq7lBUycejaHKizs1P9/f2JqqWsIeCBmWbBox130lNZJ0UEIdu/H9ylbDYrJOMLPw3okU0dGn5zlc+xV2Bo2WoI1MwwIrEuKk6u1bGRM+rt7fXg6CHR09PjwXduW6nux1YnJP7fGQiKxcbMu14jpu8zHfYbCQjeteV2yXwgMdnn1WtJoqYCXm7LOsofYl3HaFR0mckcKR+2w4cPexUgwRb8cHpBU2evS1Ofugz/WvQ5rV41BJpN6DLjBTtgBKTskDCVnvx8QB0nbgoS73wxr/yBa8ocvYGpJeoT+GBBQf4jBZPXJOuzCsGR+57o0MHbhjRf2K6DFnh+21ZdikqVvjR204ngd9JUo6XNtB6a+qghwBnwkhPYQH/YlsiVFvNV1ve9pbBwQ+Endygr6aJhgyFrPgXzRUcfEqammdYvpkSic9QQMG3UfW5cRsRBcNMpFwQGaeSbRc0c+FDd+++qkHi8Q+vMHrK8JIL3jLyvUUmbhzY65ubmBKIVHjL2lHxkfsva5enfFP06rncDqWAybz86BSsz2U2Z5/rdqzUz8a+yuVWiElfvW6Fw1wp1vrpSOZvTY8Hv7dyksYN7xXP1+0VxXrg1GadJ1CMQrOs+Ikg88MZel+ngLDB6bE6QIHjWSMycWtRzVpn9ny0ob9UrnL/o8/A99/x5hV/97rfjWLGoV154UfP/XPFqmD2qR8D0chLPfPylnjYyKKZ4SZafPPPXD82KzHfYie/7ZckXpMQnjo8rt3GDIMF8yecwL3jWCv/d3Enlxrc7ZE8jAmbyiSLwezbRFCwSccF8+/V1EZSMkz2mxICgVBAZzzFRbgHVePjUo2VFMwI4ETQBY1VnzP4CfoBAt3v5i3neqfcq7PnR1a0IuFP88jpwgADZAjICHNjjFnKnIfZvKB4a6FdyINshQOCI/QUcJEC2gAuKrDdYOD5FYN22WzMCHrh6jzlIYNI+TYJzRkILx2WUNUkbLlWB+QzT8ER+funlsq4eASa6Ixmzv4BsAX/3EZxPk+C2UhBL60q5oBRdtU9EMmEYuiVY8h+4IE3AA7O/gP0F7C9gFnqmh/GlhC4Bl1TWgkMMn0RfLfccfcrvBNM704RAOWP2F5AtiB3dmQtki/0xunt2zj/P2GZCmrCrNrHvN7srq17JpWRqX89k5SomW8D+AjPiBKxbatgpIShpKu+0jX7FUu6xVoKyMqlAQLbALDVOpqO5z8TWTgEUKSyzrbXPLLb5tlq/kaxUwJwaBTZTpXHIQEUjX5x7AD2Ib86US+NuUoHGHhVLRJDK0HsE9w6BvWOvOn6mrWkkvKwCNR4pRcQXkM9klA6kqidrY7DPvoYmJAgMzFttExCfF8jbT+qOYjnxwFZxoONfs5EoEp9hFVH3kYRU+ml3CwICgHh/WQik12IcYMcPYDSgN1G//QcAAP//J9zDrAAAAAZJREFUAwBOQGlYbLzAiAAAAABJRU5ErkJggg=="}, "hydra": {"title": "FIVE-HEADED HYDRA", "seen": "You encounter a five-headed hydra.", "gear": "", "threat": "Nasty", "img": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAEhElEQVR4AZTWsasdVRAG8LOxESGFhSIoduEqQSMSBUHLyEOxtPIF0lkIFlb6B4g2WgiCFoKQpxaWwUbtFAIqQYVgHjYiCmIjJpAqyc385u5s9m7u3vfy2G/PmZlvZr5zdve8e6TN/y0noaktPPWVXSMOTG2+xJyA5UtfPYEgMfHI+6+UbYRZzoibuaNa8tawSUAWPvfiz00hycZLb3w2TtzG6XDlVK5a5lGAoBhuXVMBS4m/7x9vD+6eblcuHGnmCkrhi3ErJ+J5yZGrhjxztSO4JmIsIAsfW1zMxn/vnQ1uawpJVITPfBsnkpa4eHLDbvIIkccfvkFECRiaX/jisUz449rJdvTJG7kTCikiWZFtnCje4cohRA21+OTJVyd4KYKAfJ4CnpUEiTsfLNZ2wjM8iCOvL9zFmAuxcrXE1NZDHfWCsyQgn7NnhCSBWisw8gXxUBy8np+rM1ejaqnNpxfgpwATQAakAluswIaKG9ln3znZ7nom+ya1/MYCHiShvxGQnw2VUyLyPYtFU1wcNnHE+3q57TjEGNUosEEdiJyOgBjb8MyQw8GG9vGZo+3x5/5qv3z/QLhbNug57OSIw/XzaeZOvH35Unv3+G8pvgTKA4mBJJeAsFMEJ7ChO/3WT+3X7x5KKPTwh7v5ZQgGlnZI/IWPTqU4K9Q8YincqEaM6o4RrtbGAtIxutUDTRGKWOW5E9/mCjXCPf/J/9nIyvisuriEvfrpFbRZzAnITzOyiIA8lk88+0/uhBVqaEc0Ac2D3zT3ieGaX93fz9yIZZ0Y165NArK579WBoZixf2mywZsXH80idgTKJgp/LjeSiICYrq6pgDwRfaNW5Ls1r+Z8q7SWL5eVA5/mhOLjbcrlh+APIsYCsrlTSrKCQbztfwEfWDlYPa7mh8l1Go5FlIChufNaQed3ke0An0RvvbmVg3k1PyiXcIurumHnUZzPnHrProLOb2QNgth8fg6Xe596mplvvpfMMz8ol3B1QLK6Rsgd8NwAURBxvGpEn9+pxf35Cdbbzy8PtuWqJwfM5fXjcBLy5UEioFiBLWi7X7/78+YTZHv+xgIeVJ6RrWmdot6X8kdeF8iDaOv/giAh5mFERNh5mStup0Bh0LRQjXE1L38UUDOGlgJMOrcJgQ+EIEV47lZfIEKwctkaGzXGB/HgqQcxXV35DqymG/8X9KH1QeGClVm5l9TIrlNQ48jUsBDm+jUWsB653crfeuW2A+ZW5uswr5EQdkDjGOavOxGQVRS3MjuQjv7mC+mnc4PTrzBwDitgaYtrhZVNCEHsb/b/bePfA71fQ+HcPT4IBz8ML2H4Zq9MrhXa8jGTqHGMLV6jeSB/KVduLyLc7VAC2s6Z+9p4hTJr9ZqL/fna3vBDhQ+nb2SlwJUHWU5WtzyKV9PN99x6DWxvraCom4Th4RNhF3oRmTKepyNu296B5Zdf7zUre+/YTp6SwR8u74RGGhLmn1QF+cSIIBIXCBIrnnGbgO7l53dxhjGMLtCmwth++RDy348/oOQLSQRwaAzmeMZAdxMAAP//idKK1wAAAAZJREFUAwCw54gdl+GdSwAAAABJRU5ErkJggg=="}, "ogre": {"title": "TWO-HEADED OGRE", "seen": "You encounter a two-headed ogre.", "gear": "It is wielding a +0 giant spiked club and a +0 giant club.", "threat": "Nasty", "img": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAE9UlEQVR4AZSWT2hcVRTGv9GiWLA+MSCYpA7FgLgaEJTowrdSrJsgYsFCEMF1py5cyuBSsZ1uLWgMFKxIGxAsuPF1YcYKyoBSFynytIlYqfpUEFqV6f2deefNncmbJh3e9849f+4937n/3tymW/sNQniMoNoT22ibcTevWyEw2Fp9U4NPT2jw7VmTIQHJBrGNmNIexM7PJIFBkiQ2aOiKDMIeS26t+f3S5Z/089U/9dXx11QmNJvwSW6L+wdr/RMTILmyLFMgYQhdGASEpvTAzD2WiORmKF+VHohZTGnfjYgJqCgKpWkqSLRbhSIiOnXmnN5+90MbkzYwJbxouw+JXs5MRT6E1T5OwKonYTskXmu3lBdSKymMTJIken2tp/SpRRsEefj5Z7WRXzWdNjYUJKBdAhKO0jQSRoAEVO1mktPurvWVpqmYmZVguHj0mD44eETIoNqz9VthEpv7aM8uv6G0KXVSVQiBEAli9BgBEpAoC+vvLki0l1quKpcU42RIoPJHO/bRLl3Kh/xc3SaNQLA2nIR3oHrAMnS7XXU0+i31+6Zs/bhRLYPbcBCbNmkN4WN2UtPHZsEJ4DESa3miZiJ1X27JZ6DT6YjfwXDswPXPV4XEBgnabqON3ZHvcgY83uRSty9IAGaBpWGfPBb2QHa+JwebDbju0gaZeE0jEs+AnQSS+SlgDGYhTVMVRSEuHnY8IDF+QBsbuPLLd/r4hRllOZ4RKGakjVoxAUtCMtx5IYF+kYjkp44sa/a+ROx6QIwfw0n7/L7bcRtIDEypeTmB0VVbBtEJtJJCTP/hE6uWvHSPCSeEcW7fHsQYKAR0sjGzKU7AFKqk2m4/UXulLzr5DLy1tCjWmKodC80Z6+c6EsPlv/5HKMtlY1DISn/4jWAZg7M6CRUBqqDKJEmUZZmdghBYPbMPLthNmD76kBxMPQEQAb9+/4memLtDTgBfDHI4SbdXBDDArigKpWHT+XGMl8ATEuvABlyvk3kxtNbFOYEGR4wwJ0F7ElQwaUPH/sW596vqe5vXMG8DH6lJoxPAbiSYItabmVjpS1ku0WZ/4COZ47ljZ2xjxskZaHHuToToQ3/GoTCWkWUOzkaAPTEBDA0CONd0cECIGw9AwvFS8y6dPn3SKl/fvK75cPw+uvgP4xiI9zEwoCNjTBIwn+92lgXwKQZcMt9cOCvAhjuwZ0MvPrLX+vjmcx1JH/oDxkS34OhVR6BBIDPBieikUtqUaL/z5d+WkCkmIRVTOeP5zkf2Nq+JGOz0ZQzGRJ9EHQFiqjVCibFeTjWJsEME6TqkPDn2nTCNwIApZPNxKVGFH8ejn/0hJ4EkAdKJ9EL1kEDi2wl1BAbHn763mkIGyAupmdAawpPF8vzvB8xJ9T/8t1D1px/9zTl8jc1uHYEGVRLL7mcWuJQAbWzrYRnwk9Tb6L1QPZLj5mNwBAH2OtQRIK4iwTEiMeBc4/x378O2DGwsZgEiJD106FXcdlXTz5Tx11j1uKYRwGfg+uQv9oVX7jedF4m9QvQY+59cNpW7who7vKYRGDDVVOW33qW7nxEXCcmjMRuPv3clUmX/EbOvL4ljPOaQtlWv8JtGQCTnCxdiqidKzmAAn90bkPOq+Voya9EyeCzxY5hKgCgGBNxiJMAWMHUwj2EGAH1D/E2fqQSYQgeVg5uNhB94H5ehz1TCwacbAAAA//8iTed3AAAABklEQVQDAJXS41HbzlrrAAAAAElFTkSuQmCC"}, "dragon": {"title": "FIRE DRAGON", "seen": "You encounter a fire dragon.", "gear": "", "threat": "Nasty", "img": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAFaUlEQVR4AazXXahVVRAH8LUloywpBTOVoCIxTAxCiURIxCzwQSoxeqiMoMh6sqdCyCDoqZ7MIIish6yLKQVCqUhFGGEEhUWmRD2olWEf1iX64LR+45ntvqdtT1327Jk1M2v+/zVr7b3PnVT+n79BLZNSzd4r411dzkZAUl+VPv/g8IJlZf66O/ry+cwZbLlqbZFHk/3bt0Ssj8AggzI60uePwovP/6WT1poBDJTcdN73Rd7mpU1Zf2SsLFmzXmLTR0AgJYrUAV1VexkPbp6xIhyzr5lbjn12OOx6i5hVAt7z+yUBvHrRzDKS19Tc/i3AzmRFCKCnNtwrP4SP8faJveWxaUcC/KcDH3OVra8/H622YuDigK9e+Gchw7wAN6G3A8BNlvDGzyfL48/dVm5csrg88eCO8vSVt3IHCCLDguGzdetuv7905ya4hC8+nUxNkCSgbQKxpwpYAXCrfHf/gdyzsvvUqSImme6QaHSu+ht7XHVctiaBdeDixdfxJ15sQXu4FBNV+OHvzimvfvNB4Xv0mRe5oxO6IRaOepNbVV7Z2mbuwXfK5pl/FR1CYt+2rwsiy++8PHNDRwdmbBqLloan3hJg28JVsVr7r73ZiZVTp9asMxeSddSuqtpxIWE7kbAVSWT+6Uc28oOAlhOtI2avvmh6gCuiA9q755Wx8uSKJeWRr3aWN8enSQsZ6YLCsZUOr7q09iNhwpE978VhrfZg0viPR+O5BMyuzrLzy5fCB/yFh1aU919eG8D7vv2t7Dv4SVl+6QVl1/huqSEJUgcBbNVIWUT1FeeIThJTZs8qDmv1NZOmTJtTdWnqrRnaJTXgeddPL4c+PFk27t0fwMsXXFtSHvjhQHvigVmpg1trtX4LO3fOrNh/fiRsSbVhxiFkRNuqM65ctQHw+57dy2yyA7pAOLf/uosKQYKhc4DJ/LrfVmz/HcIdG3ZIadyIMzA4+tFb7GILgBsAXnr3WEnw6os3HxLZAbr628vqtVsnOIePXLwBx48djxcWf1cQaOYsuqUA3rbxngAESmoipiT2to7ba9a8KYV0SXjsgCcJrbbynGTsTVnHOl5ViS1gNABJHTQdqWaJrx2DOICAnQ3CtnKHThwJmiAD9POtr5U/jh7navLwGRAdoEkCs1MC3CkHks7jh8bjYNomthXLEae9F/jyTFR/tza7uk5fXQKnPWfu0XYFE1xRZ8ABtHqiA6Y4cHJ1gngU+ZCp8bbl1Z5wnY1AgCsEHDCpM7GPp8HqiW0DAlB+zYkLGQafWLV7SfQRiLZjf2LT2nyJBHAt0l5aD1xxJBOQzsfQGTA2SV7V/yLRR6AArsn5BQRuSBQYOIheTL4PwBw8JNiIAybOAP9/kegSUBxIfFZ9gAyGIhbbMlxJvJp9H8QRtkVACWCktJ+NVJKwXXWOelWV9jGM4tWTgcYHqI6bKhEDrGAdlzUXropvgg8TQQSwGMDMM2aLIWE8Km0HJI4EW/DRmLEXkCeAIKEDo+BZj5+tC7YEoTqOxbYEqiN+fFQdgarjAhZG56aQR9FBJGzhvlz+FOBpp24J+BGiQGePggiwTKaNFZr89w2xDQmeMbormd/1de2WgDYlCftNkLF3/AoR4ApoebyU6m8EY0/GaK55ma/t5sjtShKIH5JIADGR5GQT2cRkYwXZpEtEDBHCJurKI8Z0ShKIsUlAuhMSyEQiMX2p+fpEB+XY2m7NYR2HvH0MzQ+HICIcxJjOYlmIzph4nwBOf9euvsCqegIBYwESr+AE8FLSmWV3XVZSd0maOCrm2E41tq+8othSvtG8CVvQCSJBitetl5L/B2gF/ZfUkyufREgOkgbsnnlC5R8AAAD//+vupMAAAAAGSURBVAMAuXg1jMrFXisAAAAASUVORK5CYII="}};
    var THREAT = { Nasty: "#ff6a5a", Tough: "#ffe070" };      // the monster card's colours

    function sizes(small)
    {
        CS = small ? 5 : 7; H = small ? 186 : 262; EDGE = CS * 4; HEAD = small ? 42 : 58;
        PIC_X = small ? 18 : 22; TEXT_X = small ? 196 : 270;
        CELL = "bold " + CS * 8.5 / 7 + "px 'SDC Glyph','DejaVu Sans Mono',Menlo,monospace";
    }

    function rgb(h)
    {
        return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); });
    }
    function mix(a, b, t)
    {
        a = rgb(a); b = rgb(b);
        return "#" + a.map(function (v, i) {
            return ("0" + Math.round(v + (b[i] - v) * t).toString(16)).slice(-2);
        }).join("");
    }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function ease(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

    // the same numbers every time, so a panel's edge doesn't change shape
    // from one frame, or one visit, to the next
    function rng(s)
    {
        return function () {
            s = s + 0x6D2B79F5 | 0;
            var t = Math.imul(s ^ s >>> 15, 1 | s);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function hash(x, y)
    {
        var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
        n = Math.imul(n ^ n >>> 13, 1274126177);
        return ((n ^ n >>> 16) >>> 0) / 4294967296;
    }
    function noise(x, y)
    {
        var a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b;
        u = u * u * (3 - 2 * u);
        v = v * v * (3 - 2 * v);
        var p = hash(a, b), q = hash(a + 1, b), r = hash(a, b + 1), s = hash(a + 1, b + 1);
        return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
    }

    function div(parent, css, text)
    {
        var d = document.createElement("div");
        d.style.cssText = "position:absolute;" + css;
        if (text != null) d.textContent = text;
        parent.appendChild(d);
        return d;
    }

    // a sharp canvas of w x h css px, drawn in css px
    function canvas(parent, x, y, w, h)
    {
        var c = document.createElement("canvas"), g = c.getContext("2d");
        c.width = w * 2;
        c.height = h * 2;
        c.style.cssText = "position:absolute;left:" + x + "px;top:" + y + "px;width:" + w
            + "px;height:" + h + "px;";
        g.scale(2, 2);
        parent.appendChild(c);
        return g;
    }
    function begin(g, w, h)
    {
        g.globalAlpha = 1;
        g.clearRect(0, 0, w, h);
        g.font = CELL;
        g.textAlign = "center";
        g.textBaseline = "middle";
    }
    // one block: ground bg (or none) with character ch
    function cell(g, x, y, ch, col, bg)
    {
        if (bg) { g.fillStyle = bg; g.fillRect(x * CS, y * CS, CS + 0.3, CS + 0.3); }
        if (ch) { g.fillStyle = col; g.fillText(ch, x * CS + CS / 2, y * CS + CS * 0.57); }
    }
    // character number r (0-1) of a set, moving on `rate` times a second
    function shifting(set, r, s, rate) { return set[(r * 97 + s * rate | 0) % set.length]; }

    // the panel: a dark ground whose edge crumbles into characters
    function panel(card, P, w)
    {
        var cw = Math.ceil((w + EDGE * 2) / CS), ch = Math.ceil((H + EDGE * 2) / CS);
        var ground = canvas(card, -EDGE, -EDGE, cw * CS, ch * CS);
        var g = canvas(card, -EDGE, -EDGE, cw * CS, ch * CS);
        var R = rng(12), bits = [], x, y;
        ground.fillStyle = P.back;
        for (y = 0; y < ch; y++) for (x = 0; x < cw; x++)
        {
            var X = x * CS - EDGE + 3.5, Y = y * CS - EDGE + 3.5;
            var n = noise(x * 0.17, y * 0.17 + 5) * 0.6 + noise(x * 0.35 + 11, y * 0.35 + 17) * 0.4;
            // px inside the edge, which wanders in and out
            var q = Math.min(X, Y, w - X, H - Y) + (n - 0.5) * 34;
            if (q > 2 || R() < (q + 20) / 26 * 0.8)
            {
                ground.globalAlpha = q > 2 ? 0.95 : 0.8;
                ground.fillRect(x * CS, y * CS, CS + 0.3, CS + 0.3);
            }
            if (q < 13 && q > -22 && R() < 0.85 - Math.abs(q - 2) / 26)
                bits.push({ x: x, y: y, r: R(), a: clamp(1 - Math.abs(q - 1) / 24, 0.15, 1) });
        }
        return function (s) {
            begin(g, cw * CS, ch * CS);
            bits.forEach(function (b) {
                g.globalAlpha = b.a * (0.775 + 0.225 * Math.sin(s * (0.6 + b.r) + b.r * 40));
                cell(g, b.x, b.y, shifting(P.set, b.r, s, 0.3 + b.r),
                     b.r > 0.82 ? P.glow : b.r > 0.35 ? P.hue : P.mid);
            });
        };
    }

    function pixel(d, n, R)
    {
        var r = d[n * 4], g = d[n * 4 + 1], b = d[n * 4 + 2], a = d[n * 4 + 3] / 255;
        var l = (r * 0.3 + g * 0.59 + b * 0.11) / 255 * a, x = n % N, y = n / N | 0;
        function shade(f) { return "rgb(" + [r, g, b].map(f).join(",") + ")"; }
        return { x: x, y: y, l: l, lit: a > 0.5 && l > 0.035,
                 live: Math.max(r, g, b) - Math.min(r, g, b) > 45,    // coloured parts move
                 col: shade(function (v) { return Math.min(255, v * 1.7 + 58) | 0; }),
                 bg: shade(function (v) { return v * 0.55 | 0; }),
                 r: R(), t: Math.hypot(x - 15.5, y - 15.5) / 22 + R() * 0.35 };
    }

    // what looks over the top edge: it swells up, looks left and right, blinks
    function watcher(card, P, w)
    {
        var W = 35, HH = 12, MID = 17, UP = 8;
        var g = canvas(card, -EDGE + CS * Math.round((w / 2 + EDGE - W * CS / 2) / CS), -UP * CS,
                       W * CS, HH * CS);
        var skin = mix(P.deep, P.mid, 0.38);
        return function (s) {
            begin(g, W * CS, HH * CS);
            var up = ease(0.6, 1.3, s), x, y;
            for (x = 0; x < W; x++)
            {
                var top = 7.4 * up * Math.exp(-Math.pow((x - MID) / 10.5, 6))
                          + (noise(x * 0.6, 5) - 0.5) * 1.8;
                for (y = 0; y < HH - 1; y++)
                {
                    var d = top - (UP - 0.5 - y), r = hash(x, y);
                    // below the edge its foot crumbles into the panel
                    if (d < 0 || (y > 7 && r > 0.75 - (y - 8) * 0.3)) continue;
                    var rim = d < 1.6 || Math.abs(x - MID) > 10;
                    cell(g, x, y, shifting(P.set, r, s, 0.3 + r * 2),
                         rim ? (hash(y, x) > 0.7 ? P.glow : P.hue) : mix(skin, P.hue, 0.28),
                         y > 7 ? mix(skin, P.deep, 0.6) : rim ? mix(skin, P.mid, 0.35) : skin);
                }
            }
            if (up < 0.98) return;
            var c = s % 4.3;
            eyes(g, P, c < 1.3 ? 0 : c < 2.4 ? 1 : c < 3.5 ? -1 : 0,
                 s < 1.5 || (c > 3.9 && c < 4.05));
        };
    }
    function eyes(g, P, look, shut)
    {
        P.eyes.forEach(function (e) {
            var rows = e[1], w = rows[0].length, mid = (w - 1) / 2, last = rows.length - 1;
            rows.forEach(function (l, y) {
                for (var x = 0; x < w; x++)
                {
                    if (l[x] === ".") continue;
                    var X = e[0] + x, Y = 2 + y;
                    if (shut)
                    {
                        if (y === (last + 1 >> 1)) cell(g, X, Y, "=", P.eye, "#0a0806");
                        continue;
                    }
                    // the pupil is one block wide, more in a big eye
                    var in_pupil = Math.abs(x - mid - look * (w > 9 ? 2 : 1)) <= (w > 9 ? 1 : 0.5);
                    if (l[x] === "d")
                    {
                        var on = in_pupil && (last < 2 || (y > 0 && y < last));
                        cell(g, X, Y, on ? "#" : "", "#fff6d8", on ? P.eye : "#050302");
                    }
                    else if (in_pupil && P.pupil === "slit")
                        cell(g, X, Y, "", "", "#050302");
                    else
                        cell(g, X, Y, "%#&@"[(x + y) % 4], "#ffffff",
                             in_pupil && P.pupil === "hot" ? mix(P.eye, "#ffffff", 0.6)
                                                           : mix(P.eye, "#000000", y ? 0.25 : 0.12));
                }
            });
        });
    }

    // a line of text, written out letter by letter behind a small block cursor
    function text(card, y, font, col, str, from, dur, x, css)
    {
        var d = div(card, "left:" + (x || TEXT_X) + "px;top:" + y + "px;white-space:pre;font:"
                          + font + " " + MONO + ";color:" + col + ";" + (css || ""), str);
        var h = d.offsetHeight, shown = str;
        return function (s) {
            var p = clamp((s - from) / dur, 0, 1), n = str.length * p | 0;
            var now = p >= 1 ? str : p <= 0 ? "" : str.slice(0, n) + "▓▒░";
            if (now === shown) return;
            shown = now;
            d.textContent = now;
            // the cursor's blocks may come from a taller font
            d.style.height = h + "px";
            d.style.clipPath = p >= 1 ? "" : "inset(0 -90px)";
        };
    }


    // colours from the enemy's own picture: its strongest colour, dark to bright
    function palette(d)
    {
        var bins = [], i;
        for (i = 0; i < 24; i++) bins.push([0, 0, 0, 0]);
        for (i = 0; i < d.length; i += 4)
        {
            var r = d[i], g = d[i + 1], b = d[i + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b);
            if (d[i + 3] < 128 || hi - lo < 40) continue;
            var h = hi === r ? ((g - b) / (hi - lo) + 6) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4;
            var q = bins[Math.floor(h * 4) % 24], w = (hi - lo) / 255;
            q[0] += w; q[1] += r * w; q[2] += g * w; q[3] += b * w;
        }
        var best = bins.reduce(function (a, b) { return b[0] > a[0] ? b : a; });
        var c = best[0] < 4 ? [170, 160, 150] : [1, 2, 3].map(function (j) { return best[j] / best[0]; });
        var top = Math.max.apply(null, c), hue = "#" + c.map(function (v) { return ("0" + Math.round(v / top * 205).toString(16)).slice(-2); }).join("");
        return { deep: mix(hue, "#050505", 0.93), mid: mix(hue, "#000000", 0.5), hue: mix(hue, "#c0b0a0", 0.12), glow: mix(hue, "#fff4e0", 0.62) };
    }

    function picture(card, d, P)
    {
        var g = canvas(card, PIC_X, Math.round((H - N * CS) / 2), N * CS, N * CS), R = rng(5), px = [], n;
        for (n = 0; n < N * N; n++) px.push(pixel(d, n, R));
        return function (s) {
            begin(g, N * CS, N * CS);
            px.forEach(function (q) {
                var age = s * 1.3 - q.t;
                if (age < 0) { if (age > -0.25 && Math.random() < 0.3) cell(g, q.x, q.y, RAMP[1 + Math.random() * 10 | 0], P.mid); return; }
                if (!q.lit) return;
                var hot = age < 0.22;
                cell(g, q.x, q.y, hot ? RAMP[4 + Math.random() * 8 | 0] : q.live ? shifting(P.set, q.r, s, 0.6 + q.r * 2) : RAMP[Math.min(11, 3 + q.l * 14 | 0)], hot ? "#ffffff" : q.col, q.bg);
            });
        };
    }

    // the bar: ends at the word, or breaks up after it
    function bar(card, P, y, w, h, crumbles, room)
    {
        var rows = Math.round(h / CS), solid = crumbles ? Math.ceil(w / CS) * CS : w, n = crumbles ? clamp(Math.floor((room - solid) / CS), 0, 18) : 0, R = rng(8), bits = [], x, r;
        if (crumbles) h = rows * CS;
        var g = canvas(card, TEXT_X, y, solid + n * CS, h);
        if (n) for (x = -2; x < n; x++) for (r = 0; r < rows; r++) { var p = 1 - (x + 1.5) / n; if (x < 1 || R() < Math.pow(p, 1.25) + (noise(x * 0.5, r * 0.9) - 0.5) * 0.5) bits.push({ x: x, y: r, r: R(), p: p, bg: x < 2 || R() < p * 1.05 }); }
        return function (s) {
            var t = clamp((s - 0.25) / 0.3, 0, 1); begin(g, solid + n * CS, h); g.fillStyle = P.hue; g.fillRect(0, 0, (solid - (n ? 2 * CS : 0)) * t, h); if (t < 1) return;
            bits.forEach(function (b) { if (s < 0.55 + (b.x + 2) * 0.025) return; var X = solid + b.x * CS, Y = b.y * CS; if (b.bg) { g.fillStyle = mix(P.hue, P.back, clamp((1 - b.p) * 0.6, 0, 1)); g.fillRect(X, Y, CS + 0.3, CS + 0.3); } g.globalAlpha = b.x < 0 ? 0.45 : 1; g.fillStyle = b.bg ? P.ink : P.hue; g.fillText(shifting(P.set, b.r, s, 0.5 + b.r), X + CS / 2, Y + CS * 0.57); g.globalAlpha = 1; });
        };
    }

    // the edge heaves up and spatters
    function surge(card, P, w)
    {
        var W = 45, HH = 13, UP = 9, g = canvas(card, -EDGE + CS * Math.round((w / 2 + EDGE - W * CS / 2) / CS), -UP * CS, W * CS, HH * CS), pal = [P.glow, P.hue, P.mid];
        return function (s) {
            begin(g, W * CS, HH * CS); var t = ease(0.6, 1.8, s), x, y, i;
            for (i = 0; i < 26 && s > 1; i++) { var r = hash(i, 1), u = (s * (0.45 + r * 0.4) + hash(i, 2)) % 1; g.globalAlpha = 1 - u * 0.5; cell(g, Math.round(22 + (hash(i, 3) - 0.5) * 26 * u), Math.round(7 - 13 * u * (1 - u) * (1.1 + r) * 0.9), "*o%"[i % 3], pal[u < 0.4 ? 0 : 1], u < 0.5 ? mix(P.mid, "#000000", 0.3) : null); }
            g.globalAlpha = 1;
            for (x = 0; x < W; x++) { var h = (3.8 * Math.exp(-Math.pow((x - 22) / 7, 2)) + 0.7 * Math.sin(x * 0.8 + s * 2.4) * Math.exp(-Math.pow((x - 22) / 9, 2))) * t; if (h < 0.5) continue;
                for (y = 1; y < 4; y++) if (hash(x, y + 40) < Math.min(0.9, h * 0.45) - y * 0.16) cell(g, x, 9 + y, shifting(P.set, hash(x, y), s, 0.8), pal[1], mix(P.mid, P.back, 0.55 + y * 0.1));
                if (h < 1.3 && hash(x, 60) > h * 0.75) continue;
                for (y = 0; y < Math.round(h); y++) { var c = pal[Math.min(2, Math.round(h) - y - 1)]; cell(g, x, 9 - y, shifting(P.set, hash(x, y), s, 1.4), mix(c, "#ffffff", 0.15), mix(c, "#000000", 0.5)); } }
        };
    }

    var pen = document.createElement("canvas").getContext("2d");
    function width(font, s) { pen.font = font + " " + MONO; return pen.measureText(s).width; }
    // on one line, or in near-equal halves
    function lines(s, font, room)
    {
        if (!room || width(font, s) <= room) return [s];
        var best = 0;
        for (var i = 0; i < s.length; i++) if (s[i] === " " && Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2)) best = i;
        return [s.slice(0, best), s.slice(best + 1)];
    }

    window.sdc_enemy_pictures = {}; Object.keys(ENEMIES).forEach(function (k) { sdc_enemy_pictures[k] = ENEMIES[k].img; });
    window.sdc_enemy_mock = function (id, host, o) {
        sizes(o.small);
        var E = ENEMIES[id], img = new Image(), box = document.createElement("div");
        host.appendChild(box);
        img.onload = function () {
            var c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = N; x.drawImage(img, 0, 0); var d = x.getImageData(0, 0, N, N).data, P = palette(d);
            P.set = "*%&#=+~x".split(""); P.back = mix(P.deep, "#0a0c0c", 0.45); P.body = mix(P.glow, "#ece8e4", 0.78); P.ink = mix(P.deep, "#000000", 0.3); P.eye = E.threat === "Nasty" ? "#ff5038" : "#ffd850"; P.pupil = E.threat === "Nasty" ? "hot" : "slit";
            P.eyes = E.threat === "Nasty" ? [[10, ["##...", "####.", ".####"]], [20, ["...##", ".####", "####."]]] : [[10, [".###.", "#####", ".###."]], [20, [".###.", "#####", ".###."]]];
            var one = o.opt > 3, crumbles = o.opt === 2 || o.opt === 5, f = o.small ? 14 : 15, lead = o.small ? 20 : 22, font = f + "px", col = one ? 0 : o.small ? 286 : 312;
            var said = [lines(E.seen, font, col)]; if (E.gear) said.push(lines(E.gear, font, col));
            var longest = Math.max.apply(null, said.concat([["Threat: Nasty"]]).map(function (l) { return Math.max.apply(null, l.map(function (t) { return width("bold " + font, t); })); }));
            // the name: as large as the option allows, smaller when it is long
            var size = one ? (o.small ? 34 : 46) : (o.small ? 27 : 36), tr = size / 8, pad = Math.round(size * 0.36), n = E.title.length, room = one ? Math.max(longest, o.small ? 340 : 400) : col - (crumbles ? CS * 6 : 0);
            function tw(z) { return width("bold " + z + "px", E.title) + z / 8 * (n - 1) + z * 0.72; }
            while (tw(size) > room && size > 16) size--;
            tr = size / 8; pad = Math.round(size * 0.36);
            var bh = Math.round(size * 1.34 / CS) * CS, bw = tw(size);
            if (o.opt === 3) { bw = Math.max(col - 12, longest); tr = (bw - pad * 2 - width("bold " + size + "px", E.title)) / (n - 1); }
            var w = one ? Math.ceil(TEXT_X + Math.max(longest, bw + (crumbles ? CS * 7 : 0)) + (o.small ? 30 : 40)) : TEXT_X + col + (o.small ? 24 : 30);
            box.style.cssText = "position:relative;width:" + w + "px;height:" + (H + HEAD) + "px";
            var card = div(box, "left:0;top:" + HEAD + "px;width:" + w + "px;height:" + H + "px");
            var gap = o.small ? 7 : 10, big = o.small ? 15 : 22, tall = bh + big + said.reduce(function (a, l) { return a + l.length * lead; }, 0) + (said.length - 1) * gap + big * 0.8 + lead, y = Math.round((H - tall) / 2), at = 0.65;
            var parts = [panel(card, P, w), picture(card, d, P), bar(card, P, y, bw, bh, crumbles, w - TEXT_X - (o.small ? 14 : 20))];
            parts.push(text(card, y, "bold " + size + "px/" + bh + "px", P.ink, E.title, 0.35, 0.25, TEXT_X + pad, "letter-spacing:" + tr + "px;")); y += bh + big;
            said.forEach(function (l, i) { l.forEach(function (t) { parts.push(text(card, y, font + "/" + lead + "px", P.body, t, at, 0.3)); y += lead; at += 0.25; }); y += i < said.length - 1 ? gap : 0; });
            y += Math.round(big * 0.8); parts.push(text(card, y, "bold " + font + "/" + lead + "px", THREAT[E.threat], "Threat: " + E.threat, at + 0.1, 0.25));
            if (o.top === "eyes") parts.push(watcher(card, P, w)); if (o.top === "surge") parts.push(surge(card, P, w));
            var t0 = kit.now(), last = -1, mine = [CS, H, EDGE, HEAD, PIC_X, TEXT_X, CELL];
            (function frame() { if (!document.body.contains(card)) return; var s = (kit.now() - t0) / 1000; if (s - last > 0.03 || o.still) { last = s; CS = mine[0]; CELL = mine[6]; parts.forEach(function (p) { p(o.still ? 9.6 : s); }); } if (!o.still) requestAnimationFrame(frame); })();
            if (!o.still) card.animate([{ clipPath: "inset(48% -50px 48% -50px)" }, { clipPath: "inset(-90px -50px -34px -50px)" }], { duration: 260, easing: "steps(6)" });
        };
        img.src = E.img;
        return box;
    };
})();
