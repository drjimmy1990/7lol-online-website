/* guide.js — Inline 4-client config switcher tabs inside Deep Guide pages */
(function () {
  "use strict";
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest(".tab-btn[data-tab-target]");
    if (!btn) return;
    var wrap = btn.closest(".install-tabs");
    if (!wrap) return;
    var targetId = btn.getAttribute("data-tab-target");
    var btns = wrap.querySelectorAll(".tab-btn");
    var panels = wrap.querySelectorAll(".tab-panel");
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle("active", btns[i] === btn);
    for (var j = 0; j < panels.length; j++) panels[j].classList.toggle("active", panels[j].id === targetId);
  });
})();
