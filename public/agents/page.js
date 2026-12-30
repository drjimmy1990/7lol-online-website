/* eslint-disable */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var svg = function (d) { return '<svg viewBox="0 0 34 34" aria-hidden="true">' + d + "</svg>"; };

  /* eight of the 196, as the encyclopedia's own catalogue has them (qa/test.py compares the files with its generator) */
  var GUNS = [
    { id: "chrome-devtools-mcp", n: "العينين", t: "Chrome", bot: "review", c: "npx", a: ["-y", "chrome-devtools-mcp"], say: "بقيت أشوف الصفحة والأخطاء بعيني، بدل ما تبعتلي صور.", i: '<path d="M3 17s5-9 14-9 14 9 14 9-5 9-14 9S3 17 3 17z"/><circle cx="17" cy="17" r="4"/>' },
    { id: "playwright-mcp", n: "الإيدين", t: "Playwright", bot: "creative", c: "npx", a: ["-y", "@playwright/mcp"], say: "بقيت أضغط، وأكتب، وأملا الفورمات في المتصفح.", i: '<path d="M12 18V7a2.4 2.4 0 0 1 4.8 0v8m0-1.500a2.400 2.400 0 0 1 4.800 0V16m0-.5a2.400 2.400 0 0 1 4.800 0V21c0 6-3.500 9-8 9-4 0-6-2-8-5.500L7 19.500c-1-2 1.500-4 3.200-2.200L12 19.500"/>' },
    { id: "workspace-mcp", n: "الإيميل", t: "Google", bot: "office", c: "uvx", a: ["workspace-mcp", "--tool-tier", "core", "--read-only"], e: ["GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET"], say: "بقيت أقرا إيميلك وملفاتك ومواعيدك. قراءة بس، مش هبعت حاجة.", i: '<rect x="4" y="8" width="26" height="19" rx="2.500"/><path d="m5 10 12 9 12-9"/>' },
    { id: "excel-mcp", n: "الشيت", t: "Excel", bot: "data", c: "uvx", a: ["excel-mcp-server", "stdio", "--allow-dir", "/path/to/workbooks"], w: "/path/to/workbooks", say: "بقيت أفتح ملف الـ Excel وأكتب المعادلات جواه.", i: '<rect x="5" y="5" width="24" height="24" rx="2.500"/><path d="M5 13h24M5 21h24M14 5v24"/>' },
    { id: "context7-mcp", n: "الكتاب", t: "Context7", bot: "writer", c: "npx", a: ["-y", "@upstash/context7-mcp"], say: "بقيت أرجع لآخر توثيق رسمي قبل ما أكتب الكود.", i: '<path d="M17 9c-3-2.500-7-3-12-3v20c5 0 9 .5 12 3 3-2.500 7-3 12-3V6c-5 0-9 .5-12 3zm0 0v20"/>' },
    { id: "figma-context-mcp", n: "المسطرة", t: "Figma", bot: "designer", c: "npx", a: ["-y", "figma-developer-mcp", "--stdio"], e: ["FIGMA_API_KEY"], say: "بقيت أقرا المقاسات والألوان من تصميم Figma نفسه.", i: '<path d="m4 23 19-19 7 7-19 19zM9 18l3 3m1-7 2 2m2-6 3 3m1-7 2 2"/>' },
    { id: "github-mcp-server", n: "المفتاح", t: "GitHub", bot: "dev", u: "https://api.githubcopilot.com/mcp/", h: { Authorization: "Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}" }, e: ["GITHUB_PERSONAL_ACCESS_TOKEN"], say: "بقيت أقرا المشروع كله على GitHub وأراجع التعديلات.", i: '<circle cx="11" cy="23" r="6"/><path d="M15.500 18.500 29 5m-5 5 4 4m-8 0 3 3"/>' },
    { id: "firecrawl-mcp", n: "الشبكة", t: "Firecrawl", bot: "research", c: "npx", a: ["-y", "firecrawl-mcp"], e: ["FIRECRAWL_API_KEY"], say: "بقيت أسحب أي موقع كنص نضيف وأشتغل عليه.", i: '<circle cx="17" cy="17" r="13"/><path d="M4 17h26M17 4c4 4 5.500 8 5.500 13S21 26 17 30c-4-4-5.500-8-5.500-13S13 8 17 4z"/>' }
  ];
  var CLIENTS = [
    { k: "claude-code", n: "Claude Code", f: ".mcp.json", p: "احفظه في فولدر مشروعك بالاسم ده." },
    { k: "cursor", n: "Cursor", f: "~/.cursor/mcp.json", p: "ده مكانه على جهازك." },
    { k: "codex", n: "Codex", f: "~/.codex/config.toml", p: "ده مكانه على جهازك." },
    { k: "antigravity", n: "Antigravity", f: "~/.gemini/config/mcp_config.json", p: "ده مكانه على جهازك." }
  ];
  var picked = [], client = CLIENTS[0], win = !/Mac|iPhone|iPad|Linux(?!.*Android)/.test(navigator.userAgent), last = null;

  function command(g) { return win && g.c === "npx" ? { command: "cmd", args: ["/c", "npx"].concat(g.a) } : { command: g.c, args: g.a.slice() }; }
  function hold(name, k) { return k === "cursor" ? "${env:" + name + "}" : "${" + name + "}"; }
  function file(guns, k) {
    if (k === "codex") {
      var q = JSON.stringify;
      return guns.map(function (g) {
        var l = ["[mcp_servers." + g.id + "]"];
        if (g.u) { l.push("url = " + q(g.u)); if (g.e) l.push("bearer_token_env_var = " + q(g.e[0])); return l.join("\n"); }
        var c = command(g); l.push("command = " + q(c.command), "args = [" + c.args.map(function (x) { return q(x); }).join(", ") + "]");
        if (g.e) { l.push("", "[mcp_servers." + g.id + ".env]"); g.e.forEach(function (v) { l.push(v + " = " + q("<YOUR_" + v + ">")); }); }
        return l.join("\n");
      }).join("\n\n");
    }
    var all = {};
    guns.forEach(function (g) {
      var o = {};
      if (g.u) {
        if (k === "claude-code") o.type = "http";
        o[k === "antigravity" ? "serverUrl" : "url"] = g.u;
        if (g.h) { o.headers = {}; Object.keys(g.h).forEach(function (h) { o.headers[h] = g.h[h].replace(/\$\{(\w+)\}/g, function (_, v) { return hold(v, k); }); }); }
      } else {
        var c = command(g); o.command = c.command; o.args = c.args;
        if (g.e) { o.env = {}; g.e.forEach(function (v) { o.env[v] = hold(v, k); }); }
      }
      all[g.id] = o;
    });
    return JSON.stringify({ mcpServers: all }, null, 2);
  }
  window.EN = { guns: GUNS, file: function (ids, k, w) { var was = win; win = w; var s = file(GUNS.filter(function (g) { return ids.indexOf(g.id) >= 0; }), k); win = was; return s; } };

  var esc = function (s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
  function show() {
    var guns = GUNS.filter(function (g) { return picked.indexOf(g.id) >= 0; }), text = guns.length ? file(guns, client.k) : client.k === "codex" ? "" : '{\n  "mcpServers": {}\n}';
    var out = $("out"); out.innerHTML = esc(text);
    if (last && picked.indexOf(last.id) >= 0) {
      out.innerHTML = out.innerHTML.replace(client.k === "codex" ? "mcp_servers." + last.id + "]" : '"' + last.id + '"', function (m) { return "<mark>" + m + "</mark>"; });
      var m = out.querySelector("mark"), box = out.parentNode; if (m) box.scrollTop = Math.max(0, m.offsetTop - box.offsetTop - 60);
    }
    $("fname").textContent = client.f; $("os").textContent = win ? "Windows" : "Mac / Linux"; $("copy").disabled = !guns.length;
    [].forEach.call($("clients").children, function (b) { var on = b.dataset.k === client.k; b.setAttribute("aria-selected", on); });
    [].forEach.call($("guns").children, function (b) { b.setAttribute("aria-pressed", picked.indexOf(b.dataset.id) >= 0); });
    var keys = [], path = guns.some(function (g) { return g.w; }); guns.forEach(function (g) { (g.e || []).forEach(function (v) { keys.push(v); }); });
    var need = guns.length ? "<b>ملف حقيقي.</b> " + client.p : "كل سلاح تختاره بيتكتب هنا.";
    if (path) need += " بدّل <code>/path/to/workbooks</code> بمكان ملفاتك.";
    if (keys.length) need += " ومحتاج منك " + (keys.length === 1 ? "المفتاح ده" : "المفاتيح دي") + ": " + keys.map(function (v) { return "<code>" + v + "</code>"; }).join("، ") + ".";
    if (guns.length) need += " لو عندك ملف قبل كده متمسحوش: المثبّت اللي في الموسوعة بيضيف عليه وبياخد نسخة منه.";
    $("need").innerHTML = need;
    var n = guns.length; $("count").hidden = !n; $("count").textContent = n === 1 ? "سلاح واحد" : n === 2 ? "سلاحين" : n + " أسلحة";
    var now = last && picked.indexOf(last.id) >= 0 ? last : guns[guns.length - 1];
    $("talk").textContent = now ? now.say : "إيديا فاضية. أعرف أتكلم بس.";
    var src = "img/bot-" + (now ? now.bot : "ai") + ".webp", bot = $("bot");
    if (bot.getAttribute("src").split("/").pop() !== src.split("/").pop()) { bot.src = bot.getAttribute("src").replace(/[^/]+$/, src.split("/").pop()); bot.classList.remove("en-swap"); void bot.offsetWidth; bot.classList.add("en-swap"); }
  }
  function toggle(g) { var i = picked.indexOf(g.id); if (i >= 0) picked.splice(i, 1); else { picked.push(g.id); last = g; } show(); }

  var touched = false;
  GUNS.forEach(function (g) {
    var b = document.createElement("button"); b.type = "button"; b.className = "en-gun"; b.dataset.id = g.id;
    b.innerHTML = svg(g.i) + "<b>" + g.n + '</b><span dir="ltr">' + g.t + "</span>"; b.onclick = function () { touched = true; toggle(g); }; $("guns").appendChild(b);
  });
  CLIENTS.forEach(function (c) { var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.dataset.k = c.k; b.textContent = c.n; b.onclick = function () { touched = true; client = c; show(); }; $("clients").appendChild(b); });
  $("os").onclick = function () { win = !win; show(); };
  $("copy").onclick = function () {
    var b = this, t = $("out").textContent, done = function (ok) { b.textContent = ok ? "اتنسخ" : "علّم وانسخ"; setTimeout(function () { b.textContent = "انسخ"; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); else done(false);
  };
  show();
  // the first weapon goes into his hands by itself, once, so it is clear what the buttons do
  setTimeout(function () { if (!touched) toggle(GUNS[0]); }, still ? 0 : 1100);

  var VIEWS = [
    ["guide", "40 شرح من الأول", "الأداة بتعمل إيه، ومحتاجة إيه، و4 خطوات بالرسم."],
    ["stuck", "لو وقفت معاك", "أشهر الأعطال وحلها، ورسالة جاهزة تنسخها للـ AI يكمّل معاك."],
    ["install", "مثبّت بدل ملفات الإعداد", "تختار أدواتك وتنزّل المثبّت، وهو يكتب الإعداد وياخد نسخة من القديم."],
    ["skills", "32 ملف Skill", "طريقة شغل جاهزة تدّيها للـ AI بدل ما تشرحها كل مرة."],
    ["agents", "16 مخطط Agent", "شغلانة كاملة مرسومة خطوة خطوة، ومعاها أول برومبت."],
    ["prompts", "30 برومبت بالمصري", "24 منهم لغير المبرمجين."],
    ["books", "3 كتب PDF", "كتاب كامل، ونسخة متظبطة للموبايل، وورقة للطباعة."]
  ];
  var base = $("bot").getAttribute("src").replace(/[^/]+$/, "");
  function view(v) { $("vp").src = base + "in-" + v[0] + "-pc.webp"; $("vm").srcset = base + "in-" + v[0] + "-m.webp"; $("vp").alt = v[1]; [].forEach.call($("views").children, function (b) { b.setAttribute("aria-selected", b.dataset.v === v[0]); }); }
  VIEWS.forEach(function (v) { var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.dataset.v = v[0]; b.innerHTML = "<b>" + v[1] + "</b><span>" + v[2] + "</span>"; b.onclick = function () { view(v); if (innerWidth < 761) document.querySelector(".en-screen").scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }); }; $("views").appendChild(b); });
  view(VIEWS[0]);

  // the places of the stopped and the unconfirmed tools in the catalogue's own order
  var NO = [16, 78, 80, 81, 82, 84, 88, 104, 112, 124, 128, 131, 133, 148, 149, 157, 160, 174, 194], UN = [17, 25, 32, 34, 45, 65, 108, 113, 127, 141, 143, 145, 167, 175, 177], h = "";
  for (var i = 0; i < 196; i++) h += '<i class="' + (NO.indexOf(i) >= 0 ? "no" : UN.indexOf(i) >= 0 ? "un" : "ok") + '"></i>';
  $("dots").innerHTML = h;

  [].forEach.call(document.querySelectorAll("[data-wa]"), function (a) { a.href = document.body.dataset.waBase + "?text=" + encodeURIComponent(a.dataset.wa); a.target = "_blank"; a.rel = "noopener"; });
  var bar = $("bar"), seen = { bench: true, pay: false };
  if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; }); bar.hidden = seen.bench || seen.pay || scrollY < 500; }); io.observe($("bench")); io.observe($("pay")); }
})();
