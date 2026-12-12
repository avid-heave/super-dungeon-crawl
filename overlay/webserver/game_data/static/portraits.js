// Big pixel-art portraits in the new-game menu for this fork's additions
// (the Leprechaun species and the Clown background): shown beside the
// description whenever one of them is highlighted.
define(["jquery"], function ($) {
    "use strict";

    var WHO = {
        leprechaun: "Leprechaun",
        clown: "Clown",
    };

    function chosen(popup)
    {
        var b = popup.querySelector(".button.selected");
        if (!b)
            return null;
        var t = b.textContent.toLowerCase();
        for (var k in WHO)
            if (new RegExp("\\b" + k + "\\b").test(t))
                return k;
        return null;
    }

    function update(popup)
    {
        var key = chosen(popup);
        var card = popup.querySelector(".sdc-portrait");
        if (!key)
        {
            if (card && !card.hidden)
                card.hidden = true;
            return;
        }
        if (!card)
        {
            card = document.createElement("div");
            card.className = "sdc-portrait";
            popup.appendChild(card);
        }
        if (card.getAttribute("data-who") !== key)
            card.setAttribute("data-who", key);
        // beside the box when the window has room for it, else under it
        var room = window.innerWidth - popup.getBoundingClientRect().right;
        var side = room >= 272 ? "beside" : "below";
        if (card.getAttribute("data-place") !== side)
            card.setAttribute("data-place", side);
        if (card.hidden)
            card.hidden = false;
    }

    function watch(popup)
    {
        if (popup.sdc_portraits)
            return;
        popup.sdc_portraits = true;
        new MutationObserver(function () { update(popup); })
            .observe(popup, { subtree: true, attributes: true,
                              attributeFilter: ["class"] });
        update(popup);
    }

    function init()
    {
        var stack = document.getElementById("ui-stack");
        if (!stack || !window.MutationObserver)
            return;
        new MutationObserver(function () {
            stack.querySelectorAll(".newgame-choice").forEach(watch);
        }).observe(stack, { childList: true, subtree: true });
    }

    $(init);
    return {};
});
