/* core.js — Zero-dependency classic JS shared across all offline file:// pages */
(function () {
  "use strict";

  var KEYS = {
    theme: "aiw_theme",
    basket: "aiw_basket",
    favs: "aiw_favs",
    compare: "aiw_compare",
    courseDone: "aiw_course_done"
  };

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }
  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      // ignore quota / private mode
    }
  }

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function normalizeAr(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .trim();
  }

  // Toast helper
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("visible");
    }, 2200);
  }

  // Copy text (works reliably under file:// via fallback textarea)
  function copyText(text, btn, okLabel) {
    var done = function () {
      toast(okLabel || "اتنسخ ✓");
      if (btn) {
        var prev = btn.getAttribute("data-orig-label") || btn.textContent;
        btn.setAttribute("data-orig-label", prev);
        btn.textContent = "اتنسخ ✓";
        btn.disabled = false;
        setTimeout(function () {
          btn.textContent = prev;
        }, 1400);
      }
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }
  function fallbackCopy(text, cb) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    cb();
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast("بدأ تحميل " + filename);
  }

  // Syntax highlighters (JSON / TOML / CLI)
  function highlightJson(str) {
    var esc = escHtml(str);
    return esc.replace(
      /(&quot;(?:\\.|[^&]|&(?!quot;))*?&quot;)(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?)/g,
      function (m, q, colon, kw, num) {
        if (q) {
          if (colon) return '<span class="tok-key">' + q + "</span>" + colon;
          return '<span class="tok-str">' + q + "</span>";
        }
        if (kw) return '<span class="tok-bool">' + kw + "</span>";
        if (num) return '<span class="tok-num">' + num + "</span>";
        return m;
      }
    );
  }

  function highlightToml(str) {
    return str.split("\n").map(function (line) {
      var trimmed = line.trim();
      if (trimmed.indexOf("#") === 0) return '<span class="tok-com">' + escHtml(line) + "</span>";
      if (/^\[.*\]$/.test(trimmed)) return '<span class="tok-key">' + escHtml(line) + "</span>";
      var eq = line.indexOf("=");
      if (eq !== -1) {
        var k = line.slice(0, eq);
        var v = line.slice(eq + 1);
        return '<span class="tok-key">' + escHtml(k) + "</span>=" + highlightJson(v);
      }
      return escHtml(line);
    }).join("\n");
  }

  function highlightCli(str) {
    return str.split("\n").map(function (line) {
      if (line.trim().indexOf("#") === 0) return '<span class="tok-com">' + escHtml(line) + "</span>";
      return escHtml(line)
        .replace(/^(claude|codex|npx|uvx|docker)/, '<span class="tok-key">$1</span>')
        .replace(/(\s--?[A-Za-z0-9-]+)/g, '<span class="tok-bool">$1</span>')
        .replace(/(https?:\/\/[^\s"]+)/g, '<span class="tok-str">$1</span>');
    }).join("\n");
  }

  // Persistent state helpers
  function getBasket() { return readJson(KEYS.basket, []); }
  function setBasket(arr) {
    var uniq = [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && uniq.indexOf(arr[i]) === -1) uniq.push(arr[i]);
    }
    writeJson(KEYS.basket, uniq);
    syncBadges();
    document.dispatchEvent(new CustomEvent("aiw:basket-change", { detail: uniq }));
    return uniq;
  }
  function toggleBasket(id) {
    var list = getBasket();
    var idx = list.indexOf(id);
    if (idx === -1) {
      list.push(id);
      setBasket(list);
      toast("اتضافت للشنطة ✓");
      return true;
    } else {
      list.splice(idx, 1);
      setBasket(list);
      toast("اتشالت من الشنطة");
      return false;
    }
  }
  function addManyToBasket(ids) {
    var list = getBasket();
    var added = 0;
    for (var i = 0; i < ids.length; i++) {
      if (ids[i] && list.indexOf(ids[i]) === -1) {
        list.push(ids[i]);
        added++;
      }
    }
    setBasket(list);
    if (added > 0) toast("اتضاف " + added + " أداة للشنطة ✓");
    else toast("الأدوات دي موجودة فعلاً في الشنطة");
    return list;
  }

  function getFavs() { return readJson(KEYS.favs, []); }
  function toggleFav(id) {
    var list = getFavs();
    var idx = list.indexOf(id);
    if (idx === -1) {
      list.push(id);
      writeJson(KEYS.favs, list);
      toast("اتضافت للمفضلة ★");
      return true;
    } else {
      list.splice(idx, 1);
      writeJson(KEYS.favs, list);
      toast("اتشالت من المفضلة");
      return false;
    }
  }

  function getCompare() { return readJson(KEYS.compare, []); }
  function setCompare(arr) {
    var uniq = [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && uniq.indexOf(arr[i]) === -1) uniq.push(arr[i]);
    }
    if (uniq.length > 4) uniq = uniq.slice(uniq.length - 4);
    writeJson(KEYS.compare, uniq);
    syncCompareTray();
    document.dispatchEvent(new CustomEvent("aiw:compare-change", { detail: uniq }));
    return uniq;
  }
  function toggleCompare(id) {
    var list = getCompare();
    var idx = list.indexOf(id);
    if (idx === -1) {
      if (list.length >= 4) {
        toast("أقصى عدد للمقارنة ٤ أدوات");
        return false;
      }
      list.push(id);
      setCompare(list);
      toast("اتضافت للمقارنة");
      return true;
    } else {
      list.splice(idx, 1);
      setCompare(list);
      toast("اتشالت من المقارنة");
      return false;
    }
  }

  function getCourseDone() { return readJson(KEYS.courseDone, []); }
  function toggleCourseDone(slug) {
    var list = getCourseDone();
    var idx = list.indexOf(slug);
    if (idx === -1) list.push(slug);
    else list.splice(idx, 1);
    writeJson(KEYS.courseDone, list);
    syncCourseProgress();
    return idx === -1;
  }

  function syncBadges() {
    var bCount = getBasket().length;
    var badges = document.querySelectorAll("[data-basket-count]");
    for (var i = 0; i < badges.length; i++) badges[i].textContent = String(bCount);

    var basketBtns = document.querySelectorAll("[data-basket-toggle]");
    var bSet = getBasket();
    for (var j = 0; j < basketBtns.length; j++) {
      var id = basketBtns[j].getAttribute("data-basket-toggle");
      var inB = bSet.indexOf(id) !== -1;
      basketBtns[j].classList.toggle("added", inB);
      var lbl = basketBtns[j].querySelector(".btn-lbl") || basketBtns[j];
      if (basketBtns[j].getAttribute("data-short")) {
        lbl.textContent = inB ? "اتضاف ✓" : "+ الشنطة";
      } else {
        lbl.textContent = inB ? "موجود في الشنطة ✓" : "أضف لشنطة الإعدادات";
      }
      var card = basketBtns[j].closest(".tool-card");
      if (card) card.classList.toggle("in-basket", inB);
    }

    var favSet = getFavs();
    var favBtns = document.querySelectorAll("[data-fav-toggle]");
    for (var k = 0; k < favBtns.length; k++) {
      var fid = favBtns[k].getAttribute("data-fav-toggle");
      var inF = favSet.indexOf(fid) !== -1;
      favBtns[k].classList.toggle("active", inF);
      favBtns[k].setAttribute("aria-pressed", inF ? "true" : "false");
    }

    var cmpSet = getCompare();
    var cmpBtns = document.querySelectorAll("[data-compare-toggle]");
    for (var m = 0; m < cmpBtns.length; m++) {
      var cid = cmpBtns[m].getAttribute("data-compare-toggle");
      var inC = cmpSet.indexOf(cid) !== -1;
      cmpBtns[m].classList.toggle("active", inC);
      cmpBtns[m].textContent = inC ? "في المقارنة ✓" : "قارن";
    }
  }

  function syncCompareTray() {
    var tray = document.getElementById("compare-tray");
    if (!tray) return;
    var list = getCompare();
    var data = window.GUIDE_DATA;
    var byId = data && data.serversById ? data.serversById : {};
    var pills = tray.querySelector(".compare-pills");
    if (!list.length) {
      tray.classList.remove("visible");
      return;
    }
    var html = "";
    for (var i = 0; i < list.length; i++) {
      var s = byId[list[i]];
      var name = s ? s.name : list[i];
      html += '<span class="compare-chip"><span class="lt">' + escHtml(name) + '</span> <button type="button" data-cmp-rm="' + escHtml(list[i]) + '" aria-label="إزالة">×</button></span>';
    }
    if (pills) pills.innerHTML = html;
    tray.classList.add("visible");
  }

  function syncCourseProgress() {
    var data = window.GUIDE_DATA;
    var total = (data && data.courseModules) ? data.courseModules.length : 7;
    var done = getCourseDone();
    var pct = Math.round((done.length / Math.max(1, total)) * 100);
    var fills = document.querySelectorAll("[data-course-fill]");
    for (var i = 0; i < fills.length; i++) fills[i].style.width = pct + "%";
    var texts = document.querySelectorAll("[data-course-text]");
    for (var j = 0; j < texts.length; j++) {
      texts[j].textContent = done.length === 0
        ? "ابدأ من الدرس 00: مثلث القوة وحزمة ضد الوحش (" + total + " دروس مصوّرة)"
        : "خلصت " + done.length + " من " + total + " دروس (" + pct + "%) — كمّل رحلتك!";
    }
    var cards = document.querySelectorAll("[data-course-card]");
    for (var k = 0; k < cards.length; k++) {
      var slug = cards[k].getAttribute("data-course-card");
      cards[k].classList.toggle("done", done.indexOf(slug) !== -1);
      var st = cards[k].querySelector(".course-done-pill");
      if (st) st.style.display = done.indexOf(slug) !== -1 ? "inline-flex" : "none";
    }
  }

  // Theme
  function applyTheme(t) {
    var next = t === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem(KEYS.theme, next); } catch (e) {}
    var suns = document.querySelectorAll(".ico-sun");
    var moons = document.querySelectorAll(".ico-moon");
    for (var i = 0; i < suns.length; i++) suns[i].style.display = next === "dark" ? "block" : "none";
    for (var j = 0; j < moons.length; j++) moons[j].style.display = next === "dark" ? "none" : "block";
  }

  // Global init
  document.addEventListener("DOMContentLoaded", function () {
    // Index serversById if GUIDE_DATA loaded
    if (window.GUIDE_DATA && window.GUIDE_DATA.servers && !window.GUIDE_DATA.serversById) {
      var map = {};
      for (var i = 0; i < window.GUIDE_DATA.servers.length; i++) {
        var s = window.GUIDE_DATA.servers[i];
        map[s.id] = s;
      }
      window.GUIDE_DATA.serversById = map;
    }

    // Theme
    var savedTheme = "light";
    try { savedTheme = localStorage.getItem(KEYS.theme) || "light"; } catch (e) {}
    applyTheme(savedTheme);

    var themeBtns = document.querySelectorAll("[data-theme-toggle]");
    for (var t = 0; t < themeBtns.length; t++) {
      themeBtns[t].addEventListener("click", function () {
        var cur = document.documentElement.getAttribute("data-theme") || "light";
        applyTheme(cur === "dark" ? "light" : "dark");
      });
    }

    // Mobile menu
    var menuBtn = document.querySelector("[data-mobile-menu]");
    var mobileNav = document.getElementById("mobile-nav");
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener("click", function () {
        var open = mobileNav.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    // Reading progress bar
    var bar = document.querySelector(".reading-progress");
    if (bar) {
      var updateBar = function () {
        var doc = document.documentElement;
        var max = doc.scrollHeight - doc.clientHeight;
        var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
        bar.style.width = pct.toFixed(1) + "%";
      };
      window.addEventListener("scroll", updateBar, { passive: true });
      updateBar();
    }

    // Delegated clicks (copy, basket, fav, compare)
    document.addEventListener("click", function (ev) {
      var copyBtn = ev.target.closest("[data-copy]");
      if (copyBtn) {
        var txt = copyBtn.getAttribute("data-copy");
        var refId = copyBtn.getAttribute("data-copy-target");
        if (!txt && refId) {
          var target = document.getElementById(refId);
          if (target) txt = target.textContent;
        }
        if (txt != null) copyText(txt, copyBtn);
        return;
      }
      var bBtn = ev.target.closest("[data-basket-toggle]");
      if (bBtn) {
        ev.preventDefault();
        toggleBasket(bBtn.getAttribute("data-basket-toggle"));
        return;
      }
      var fBtn = ev.target.closest("[data-fav-toggle]");
      if (fBtn) {
        ev.preventDefault();
        toggleFav(fBtn.getAttribute("data-fav-toggle"));
        syncBadges();
        return;
      }
      var cBtn = ev.target.closest("[data-compare-toggle]");
      if (cBtn) {
        ev.preventDefault();
        toggleCompare(cBtn.getAttribute("data-compare-toggle"));
        syncBadges();
        return;
      }
      var rmCmp = ev.target.closest("[data-cmp-rm]");
      if (rmCmp) {
        toggleCompare(rmCmp.getAttribute("data-cmp-rm"));
        syncBadges();
        return;
      }
      var clearCmp = ev.target.closest("[data-cmp-clear]");
      if (clearCmp) {
        setCompare([]);
        syncBadges();
        return;
      }
      var addMany = ev.target.closest("[data-add-many]");
      if (addMany) {
        var ids = (addMany.getAttribute("data-add-many") || "").split(",").filter(Boolean);
        addManyToBasket(ids);
        return;
      }
    });

    // Scroll reveal
    var reveals = document.querySelectorAll(".reveal");
    if (reveals.length && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add("in");
            io.unobserve(entries[i].target);
          }
        }
      }, { threshold: 0.08 });
      for (var r = 0; r < reveals.length; r++) io.observe(reveals[r]);
    } else {
      for (var r2 = 0; r2 < reveals.length; r2++) reveals[r2].classList.add("in");
    }

    syncBadges();
    syncCompareTray();
    syncCourseProgress();
  });

  window.AIW = {
    escHtml: escHtml,
    normalizeAr: normalizeAr,
    toast: toast,
    copyText: copyText,
    downloadFile: downloadFile,
    highlightJson: highlightJson,
    highlightToml: highlightToml,
    highlightCli: highlightCli,
    getBasket: getBasket,
    setBasket: setBasket,
    toggleBasket: toggleBasket,
    addManyToBasket: addManyToBasket,
    getFavs: getFavs,
    toggleFav: toggleFav,
    getCompare: getCompare,
    setCompare: setCompare,
    toggleCompare: toggleCompare,
    getCourseDone: getCourseDone,
    toggleCourseDone: toggleCourseDone,
    syncBadges: syncBadges,
    syncCompareTray: syncCompareTray,
    syncCourseProgress: syncCourseProgress
  };
})();
