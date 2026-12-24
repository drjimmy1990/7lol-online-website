/* the page of the shoebox film: copy buttons and "send it to yourself". No network, no storage. */
(function () {
  "use strict";
  var self = document.getElementById("self"); self.href = "https://wa.me/?text=" + encodeURIComponent("العشر مشاريع اللي في الفيديو بأوامر التركيب: " + location.href.split("#")[0]); self.target = "_blank"; self.rel = "noopener";
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest(".copy"); if (!b) return; var code = b.parentNode.querySelector("code"), t = code.textContent;
    function say(w, ok) { b.textContent = w; b.classList.toggle("ok", ok); clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = "انسخ"; b.classList.remove("ok"); }, 2600); }
    function byHand() { var r = document.createRange(); r.selectNodeContents(code); var s = getSelection(); s.removeAllRanges(); s.addRange(r); var ok = false; try { ok = document.execCommand("copy"); } catch (x) {} say(ok ? "اتنسخ" : "اضغط مطوّل وانسخ", ok); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { say("اتنسخ", true); }, byHand); else byHand();
  });
})();
