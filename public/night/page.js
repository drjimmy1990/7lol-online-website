/* the page of the night-shift film: copy buttons and "send it to yourself". No network, no storage. */
(function () {
  "use strict";
  var self = document.getElementById("self"); self.href = "https://wa.me/?text=" + encodeURIComponent("العشر مشاريع اللي في الفيديو، وورقة الوردية: " + location.href.split("#")[0]); self.target = "_blank"; self.rel = "noopener";
  // the office by day and by night: the line follows the finger, the mouse or the arrow keys, and moves once by itself when it is first seen
  var dn = document.getElementById("dn"), r = dn.querySelector("input"), mine = false;
  function put(v) { dn.style.setProperty("--x", v + "%"); r.value = v; }
  r.addEventListener("input", function () { mine = true; dn.style.setProperty("--x", r.value + "%"); });
  r.addEventListener("pointerdown", function () { mine = true; });
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var seen = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return; seen.disconnect(); var t0 = performance.now(), P = [[0, 50], [1100, 86], [3000, 14], [4300, 50]];
      (function go(t) {
        if (mine) return; var q = t - t0, i = 1; while (i < P.length - 1 && q > P[i][0]) i++; var a = P[i - 1], b = P[i], u = Math.max(0, Math.min(1, (q - a[0]) / (b[0] - a[0])));
        put(a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u)); if (q < 4300) requestAnimationFrame(go);
      })(t0);
    }, { threshold: .45 }); seen.observe(dn);
  }
  // the office booking: the form becomes a ready WhatsApp message to us. Nothing is saved on the site, and the visitor presses send.
  var bf = document.getElementById("bookf"), bd = document.getElementById("bookd");
  bf.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var v = function (n) { return bf.elements[n].value.replace(/\s+/g, " ").trim(); };
    if (!v("name")) { bf.elements.name.value = ""; bf.reportValidity(); return; }
    var t = ["حجز مكتب الـ AI", "الاسم: " + v("name")]; if (v("work")) t.push("الشغل: " + v("work")); if (v("need")) t.push("عايزه يعمل: " + v("need")); t.push("بلّغوني أول ما البيع يفتح.");
    var a = document.createElement("a"); a.href = "https://wa.me/201201104696?text=" + encodeURIComponent(t.join("\n")); a.target = "_blank"; a.rel = "noopener"; a.textContent = "افتحه من هنا";
    bd.textContent = "الواتساب بيفتح والرسالة مكتوبة فيه. دوس إرسال عشان حجزك يوصلنا. لو مفتحش: "; bd.appendChild(a); a.click();
  });
  if (location.hash === "#book") document.getElementById("book").open = true;
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest(".copy"); if (!b) return; var code = b.parentNode.querySelector("code"), t = code.textContent;
    function say(w, ok) { b.textContent = w; b.classList.toggle("ok", ok); clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = "انسخ"; b.classList.remove("ok"); }, 2600); }
    function byHand() { var r = document.createRange(); r.selectNodeContents(code); var s = getSelection(); s.removeAllRanges(); s.addRange(r); var ok = false; try { ok = document.execCommand("copy"); } catch (x) {} say(ok ? "اتنسخ" : "اضغط مطوّل وانسخ", ok); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { say("اتنسخ", true); }, byHand); else byHand();
  });
})();
