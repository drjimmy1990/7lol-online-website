/* eslint-disable */
/* The office page. The demo is a script: no fetch, no storage, no account. Change the number or the prices here and in index.html only. */
(function () {
  "use strict";
  var WA = "https://wa.me/201201104696", $ = function (i) { return document.getElementById(i); }, all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  all("[data-wa]").forEach(function (a) { a.href = WA + "?text=" + encodeURIComponent(a.dataset.wa); a.target = "_blank"; a.rel = "noopener"; });

  /* a link to one part (/office#pay) lands on it after the cards, the fonts and the pictures have their size */
  var aim = null; try { aim = location.hash.length > 1 && document.querySelector(location.hash); } catch (e) { }
  if (aim) {
    var land = function () { if (aim) aim.scrollIntoView({ behavior: "instant", block: "start" }); };
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (n) { addEventListener(n, function () { aim = null; }, { passive: true, once: true }); });
    land(); document.fonts && document.fonts.ready.then(land); addEventListener("load", function () { land(); setTimeout(land, 400); setTimeout(function () { land(); aim = null; }, 1200); });
  }

  /* the wall of little squares that light up green */
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  all(".sq").forEach(function (c) {
    var g = c.getContext("2d"), S = 34, w, h, n, on = false, seed = [];
    function size() { w = c.clientWidth; h = c.clientHeight; c.width = w; c.height = h; n = Math.ceil(w / S); seed = []; for (var i = 0; i < n * Math.ceil(h / S); i++) seed[i] = [Math.random() * 6.3, .3 + Math.random() * .9, Math.random()]; draw(0); }
    function draw(t) { g.clearRect(0, 0, w, h); for (var i = 0; i < seed.length; i++) { var s = seed[i], a = s[2] > .9 ? Math.pow(Math.max(0, Math.sin(t / 1000 * s[1] + s[0])), 3) * .3 : 0, x = i % n * S, y = (i / n | 0) * S; g.fillStyle = a > .01 ? "rgba(200,240,49," + a + ")" : "rgba(255,255,255,.022)"; g.fillRect(x + 2, y + 2, S - 4, S - 4); } }
    var last = 0; function loop(t) { if (!on) return; if (t - last > 70) { last = t; draw(t); } requestAnimationFrame(loop); }
    size(); addEventListener("resize", size);
    if (!calm) new IntersectionObserver(function (e) { var v = e[0].isIntersecting; if (v && !on) { on = true; requestAnimationFrame(loop); } on = v; }).observe(c);
  });
  /* the phone's fixed buttons: away while the office itself or the booking form is on screen */
  var inView = {}, watch = new IntersectionObserver(function (es) { es.forEach(function (e) { inView[e.target.id] = e.isIntersecting; }); $("bar").classList.toggle("on", !inView.office && !inView.book); });
  watch.observe($("office")); watch.observe($("book"));

  /* the booking: the form becomes a ready WhatsApp message to us. Nothing is saved on the site, and the visitor presses send. (The night-shift film's page has the same form.) */
  var bf = $("book"), bd = $("bookd");
  bf.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var v = function (n) { return bf.elements[n].value.replace(/\s+/g, " ").trim(); };
    if (!v("name")) { bf.elements.name.value = ""; bf.reportValidity(); return; }
    var t = ["حجز مكتب الـ AI", "الاسم: " + v("name")]; if (v("work")) t.push("الشغل: " + v("work")); if (v("need")) t.push("عايزه يعمل: " + v("need")); t.push("بلّغوني أول ما البيع يفتح.");
    var a = document.createElement("a"); a.href = WA + "?text=" + encodeURIComponent(t.join("\n")); a.target = "_blank"; a.rel = "noopener"; a.textContent = "افتحه من هنا";
    bd.textContent = "الواتساب بيفتح والرسالة مكتوبة فيه. دوس إرسال عشان حجزك يوصلنا. لو مفتحش: "; bd.appendChild(a); a.click();
  });

  /* ---------- the office ---------- */
  var D = { top: "الإدارة", mkt: "التسويق", des: "التصميم", ops: "التشغيل" }, HUE = { top: 80, mkt: 18, des: 265, ops: 200 };
  function man(id, title, dept, color, hair, glasses) { return { id: dept + "." + id, title: title, dept: dept, name: D[dept], hue: HUE[dept], look: { color: color, hair: hair, glasses: glasses ? "yes" : "no" } }; }
  var P = [man("hr", "الـ HR", "top", "#C8F031", 2, 1), man("sec", "السكرتير", "top", "#F2F4EC", 1),
    man("ads", "التسويق", "mkt", "#FF7A45", 3), man("pen", "كاتب المحتوى", "mkt", "#FFB84D", 0, 1),
    man("art", "المصمم", "des", "#A78BFA", 4), man("eye", "المدير الفني", "des", "#F472B6", 1, 1),
    man("sum", "المحاسب", "ops", "#38BDF8", 0, 1), man("care", "خدمة العملاء", "ops", "#34D399", 3), man("dig", "الباحث", "ops", "#FACC15", 2)];
  var NEW = [man("cut", "المونتير", "des", "#FB7185", 2), man("lang", "المترجم", "mkt", "#22D3EE", 4), man("dev", "المبرمج", "ops", "#E2E8F0", 1, 1)];
  // ask, answer, who gets it next, does it wait for you
  var JOB = {
    "top.hr": ["رشّحلي موظف", "الفيديوهات كترت والمصمم مش ملاحق. بأرشّح <b>مونتير</b>.", "", "hire"],
    "top.sec": ["لمّلي اللي مستني موافقتي", "تلات حاجات: بوست الجمعة، وفاتورة بـ 1,910 جنيه، وترشيح المونتير.", "", 0],
    "mkt.ads": ["جهّز بوست لعرض الجمعة", "«الجمعة من غير قهوة؟ لأ. كيلو البن بـ 558 بدل 620، ويوصلك بكرة.»", "top.sec", 1],
    "mkt.pen": ["اختصر الإعلان في سطر", "«بن طازة على بابك بكرة. اطلب قبل 12.»", "mkt.ads", 0],
    "des.art": ["اعمل غلاف للعرض", "عملت اتجاهين: كوباية في ضلمة، أو كيس البن على أبيض. بعتهم للمدير الفني.", "des.eye", 0],
    "des.eye": ["راجع الغلاف", "السعر صغير على الموبايل. رجّعته للمصمم بملاحظة واحدة.", "des.art", 0],
    "ops.sum": ["طلّع فاتورة 3 كيلو", "3 × 620 = 1,860 جنيه، والتوصيل 50. <b>الإجمالي 1,910 جنيه.</b>", "top.sec", 1],
    "ops.care": ["رد على زبون طلبه اتأخر", "«أستاذ سامي، طلبك خرج وهيوصل قبل 6. آسفين على التأخير.» الرسالة مستنياك.", "top.sec", 1],
    "ops.dig": ["قارنلي أسعار المنافسين", "لقيت تلات أسعار للكيلو: 590 و640 و700. إنت في النص.", "mkt.ads", 0],
    "des.cut": ["قصّ فيديو 30 ثانية", "قصّيته على تلات لقطات: البن، والطحن، والكوباية. مستني الموسيقى.", "des.eye", 0],
    "mkt.lang": ["ترجم الإعلان", "“Fresh coffee at your door tomorrow. Order before 12.”", "mkt.ads", 0],
    "ops.dev": ["ضيف زرار طلب للموقع", "الزرار جاهز على نسخة التجربة. مش هيطلع للزباين غير بموافقتك.", "top.sec", 1] };
  var MEET = [["mkt.ads", "عرض الجمعة جاهز، وناقصه صورة."], ["des.art", "الصورة خلال ساعة. عايز السعر النهائي."], ["ops.sum", "558 للكيلو بعد الخصم، ولسه بنكسب."], ["top.hr", "والفيديوهات محتاجة مونتير."]];

  var stage = $("stage"), talk = $("talk"), asks = $("asks"), W, sel = "", busy = {}, meeting = false, night = false, run = 0, ok = {}, timers = [];
  var by = function (id) { return P.filter(function (p) { return p.id === id; })[0]; }, later = function (f, ms) { timers.push(setTimeout(f, ms)); };
  function show(who, text, sub) { talk.innerHTML = (who ? "<b>" + who + (sub ? " <small>· " + sub + "</small>" : "") + "</b>" : "") + "<p>" + text + "</p>"; }
  function chips(list) { asks.replaceChildren.apply(asks, list.map(function (c) { var b = document.createElement("button"); b.textContent = c[0]; if (c[2]) b.className = c[2]; b.onclick = c[1]; return b; })); }
  function tick(k) {
    if (ok[k]) return; ok[k] = 1; all("#steps li").forEach(function (l) { if (l.dataset.k === k) l.classList.add("ok"); });
    if (ok.task && ok.hire && ok.meet) later(function () { if (meeting) return; talk.innerHTML = "<b>ده كان محل بن وهمي.</b><p>تخيّله على شغلك إنت.</p>"; var a = document.createElement("a"); a.className = "go"; a.href = "#prices"; a.textContent = "آخده إزاي؟"; talk.append(a); chips([]); }, 5200);
  }
  function pick(id) {
    if (meeting) return; var p = by(id), j = JOB[id]; if (!p) return; sel = id; W.select(id);
    if (busy[id]) return show(p.title, '<span class="dots">شغّال عليها</span>', D[p.dept]);
    show(p.title, "قاعد على مكتبه ومستني منك شغل.", D[p.dept]); chips([[j[0], function () { give(id); }], ["موظف تاني", next, "no"]]);
  }
  function give(id) {
    var p = by(id), j = JOB[id]; if (busy[id]) return; busy[id] = 1; chips([]); W.status(id, "working", j[0]); W.focus(p.dept); W.select(id);
    show(p.title, '<span class="dots">تمام، شغّال عليها</span>', j[0]);
    later(function () {
      delete busy[id]; W.status(id, j[3] ? "waiting" : "done", j[0]); if (j[2]) W.message(id, j[2]); if (sel !== id) return; show(p.title, j[1], j[0]); tick("task");
      if (j[3] === "hire") chips([["وافق وعيّنه", function () { W.status(id, "done", ""); hire("des.cut"); }], ["مش دلوقتي", function () { W.status(id, "idle", ""); chips([]); show(p.title, "تمام. مش هيدخل حد من غير موافقتك.", D[p.dept]); }, "no"]]);
      else if (j[3]) chips([["موافق", function () { W.status(id, "done", ""); chips([["موظف تاني", next]]); show(p.title, "تمام، اتسجلت موافقتك. في المكتب الحقيقي الخطوة اللي بعدها كانت هتبدأ دلوقتي.", j[0]); }], ["رجّعها", function () { W.status(id, "idle", ""); chips([["موظف تاني", next]]); show(p.title, "رجعت لمكتبه، ومفيش حاجة خرجت للزبون.", j[0]); }, "no"]]);
      else chips([["موظف تاني", next]]);
    }, 2800);
  }
  function next() { var k = P.map(function (p) { return p.id; }), i = (k.indexOf(sel) + 2) % k.length; pick(k[i]); W.focus(by(k[i]).dept); }
  function hire(id) {
    var i = NEW.findIndex(function (p) { return p.id === id; }); if (i < 0) return pick(id); var p = NEW.splice(i, 1)[0]; P.push(p); sel = id; W.focus(p.dept); W.hire(p);
    show(p.title, "داخل من الباب دلوقتي، ورايح على مكتبه.", "أول يوم"); chips([]); if (!NEW.length) $("bHire").disabled = true;
    later(function () { tick("hire"); if (sel === id && !meeting) pick(id); }, 3600);
  }
  $("bHire").onclick = function () { if (!W || meeting) return; if (!NEW.length) return show("", "المكتب كده كامل في الديمو."); sel = ""; show("مين ناقصك؟", "اختار وظيفة، وهو يدخل من الباب."); chips(NEW.map(function (p) { return [p.title, function () { hire(p.id); }]; })); };
  $("bMeet").onclick = function () {
    if (!W) return; var b = this; if (meeting) return endMeet();
    meeting = true; run++; var me = run; b.textContent = "فضّ الاجتماع"; chips([]); sel = ""; W.meeting(MEET.map(function (m) { return m[0]; })); show("الاجتماع: عرض الجمعة", '<span class="dots">رايحين على الترابيزة</span>');
    MEET.forEach(function (m, i) { later(function () { if (!meeting || me !== run) return; W.speaker(m[0]); show(by(m[0]).title, m[1], "في الاجتماع"); }, 4200 + i * 3000); });
    later(function () { if (!meeting || me !== run) return; W.speaker(""); show("القرار", "العرض ينزل الجمعة بـ 558 جنيه. اللي عليك: توافق على الصورة وعلى المونتير."); chips([["تمام، ارجعوا لشغلكم", endMeet]]); }, 4200 + MEET.length * 3000 + 400);
  };
  function endMeet() { meeting = false; $("bMeet").textContent = "اجتماع"; W.speaker(""); W.meeting([]); W.near(); chips([]); show("", "رجعوا لمكاتبهم. دوس على أي موظف."); tick("meet"); }
  $("bNight").onclick = function () { if (!W) return; night = !night; W.theme(!night); this.textContent = night ? "نهار" : "ليل"; this.setAttribute("aria-pressed", String(night)); };

  // the wheel and the up-down swipe belong to the page; the office turns by dragging sideways
  stage.addEventListener("wheel", function (e) { if (!e.ctrlKey) e.stopPropagation(); }, { capture: true, passive: true });
  function life() { // the office keeps working while you watch
    if (W && !meeting && !document.hidden && document.body.dataset.view !== "full") {
      var free = P.filter(function (p) { return !busy[p.id] && p.id !== sel; }), a = free[Math.random() * free.length | 0], b = P[Math.random() * P.length | 0];
      if (a) { W.status(a.id, ["working", "working", "done", "working", "idle"][Math.random() * 5 | 0], ""); if (b !== a) W.message(a.id, b.id); }
    } setTimeout(life, 2400);
  }
  function open() {
    var s = document.createElement("script"); s.src = "/office/floor.js?v=8cff8595"; s.onload = function () {
      try {
        W = window.mountDemo(stage, P, pick, { top: [D.top], mkt: [D.mkt], des: [D.des], ops: [D.ops] });
        $("desk").hidden = false; P.forEach(function (p, i) { if (i % 3 !== 1) W.status(p.id, "working", ""); });
        W.theme(true); pick("mkt.ads"); W.select(null); W.near(); later(function () { stage.classList.add("live"); }, 900); setTimeout(life, 2600); window.__office = W;
        new IntersectionObserver(function (e) { document.body.dataset.view = e[0].isIntersecting ? "" : "full"; }).observe(stage); // draw nothing when it is off the screen
      } catch (e) { console.warn(e); all("#stage canvas,.pin").forEach(function (x) { x.remove(); }); document.body.classList.add("flat"); }
    }; document.body.append(s);
  }
  if (document.readyState === "complete") open(); else addEventListener("load", open);
})();
