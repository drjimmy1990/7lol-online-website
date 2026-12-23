/* eslint-disable */
/* The guide's page. No network, no storage. Data comes from data.js (made by qa/page/make.py). */
(function () {
  "use strict";
  var G = window.GUIDE, $ = function (i) { return document.getElementById(i); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function lat(x, c) { var n = el("bdi", c, x); n.dir = "ltr"; return n; }
  var WA = document.body.dataset.waBase;
  all("[data-wa]").forEach(function (a) { a.href = WA + "?text=" + encodeURIComponent(a.dataset.wa); a.target = "_blank"; a.rel = "noopener"; });

  var self = $("self"); if (self) { self.href = "https://wa.me/?text=" + encodeURIComponent("العشر أدوات المجانية بالشرح والأوامر: " + location.href.split("#")[0]); self.target = "_blank"; self.rel = "noopener"; }   /* not on /guide */

  /* 1 · the guide's film: a big button first, the player's own controls after it */
  var film = $("film").querySelector("video"), play = $("play"); film.controls = false;
  function started() { play.hidden = true; film.controls = true; }
  play.onclick = function () { started(); var p = film.play(); if (p && p.catch) p.catch(function () {}); film.focus({ preventScroll: true }); };
  film.addEventListener("play", started); film.addEventListener("ended", function () { film.controls = false; play.hidden = false; if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); });

  /* copy: some in-app browsers block the clipboard, so the text gets selected and the button says what to do */
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest(".copy"); if (!b) return; var code = b.parentNode.querySelector("code"), t = code.textContent;
    function say(w, c) { b.textContent = w; b.classList.toggle("ok", c); clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = "انسخ"; b.classList.remove("ok"); }, 2600); }
    function byHand() {
      var r = document.createRange(); r.selectNodeContents(code); var s = getSelection(); s.removeAllRanges(); s.addRange(r); var ok = false;
      try { ok = document.execCommand("copy"); } catch (x) {} say(ok ? "اتنسخ" : "اضغط مطوّل وانسخ", ok);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { say("اتنسخ", true); }, byHand); else byHand();
  });

  /* 2 · real screens of the guide */
  var glass = $("glass"), tabs = all("#tabs button");
  function tab(b) {
    tabs.forEach(function (t) { t.setAttribute("aria-selected", String(t === b)); }); glass.textContent = ""; $("cap").textContent = b.lastElementChild.textContent;
    var i = el("img"); i.src = "/tree/img/in-" + b.dataset.k + ".webp"; i.width = 640; i.height = 1280; i.alt = b.dataset.alt; i.loading = "lazy"; glass.appendChild(i);
  }
  tabs.forEach(function (b) { b.onclick = function () { tab(b); }; }); tab(tabs[0]);

  /* 3 · who are you */
  var cast = $("cast"), pack = $("pack");
  G.packs.forEach(function (p, n) {
    var b = el("button"); b.setAttribute("role", "tab"); var st = el("span", "stand"), im = el("img"); im.src = p.r; im.width = p.w; im.height = p.h; im.alt = ""; im.loading = "lazy"; st.appendChild(im); b.appendChild(st); b.appendChild(el("b", "", p.s));
    b.onclick = function () {
      all("button", cast).forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); }); pack.textContent = ""; var l = el("div"); l.appendChild(el("h3", "", p.t)); l.appendChild(el("p", "", p.b)); pack.appendChild(l);
      var o = el("ol"); p.x.forEach(function (t) { var li = el("li"); li.appendChild(lat(t.n, "name")); li.appendChild(el("p", "", t.y)); o.appendChild(li); }); var m = el("li", "rest", "و" + p.m + " أدوات كمان في الباقة"); o.appendChild(m); pack.appendChild(o);
    }; cast.appendChild(b); if (!n) b.onclick();
  });

  /* 4 · the branches grow as you reach them; the buy bar shows between the film and the price */
  if ("IntersectionObserver" in window) {
    var grow = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("on"); grow.unobserve(e.target); } }); }, { rootMargin: "0px 0px -12% 0px" });
    if (!calm) { document.documentElement.classList.add("js"); all(".trunk li, #paidfor").forEach(function (l) { grow.observe(l); }); }
    var seen = {}, bar = $("bar"); var w = new IntersectionObserver(function (es) { es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; }); bar.hidden = seen.pay || !(seen.inside || seen.who || seen.branches || seen.faq); });
    ["inside", "who", "branches", "pay", "faq"].forEach(function (i) { w.observe($(i)); });
  }
})();
