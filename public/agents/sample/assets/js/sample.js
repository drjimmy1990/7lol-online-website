/* sample.js — free preview: jump to a guide tab and a mini 4-client config preview */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    document.addEventListener("click", function (ev) {
      var open = ev.target.closest("[data-open-guide]");
      if (!open) return;
      var tab = document.querySelector('.tab-btn[data-tab-target="guide-' + open.getAttribute("data-open-guide") + '"]');
      if (tab) tab.click();
    });

    var box = document.getElementById("sample-config");
    if (!box || !window.AIWGen) return;
    var client = "claude-code";
    var raw = "";
    var files = { "claude-code": ".mcp.json", cursor: ".cursor/mcp.json", codex: ".codex/config.toml", antigravity: ".agents/mcp_config.json" };
    var win = document.getElementById("sample-win");
    var code = document.getElementById("sample-code");

    function render() {
      var picked = window.SAMPLE_SERVERS.filter(function (s) {
        return box.querySelector('[data-ss="' + s.id + '"]').checked;
      });
      var opts = { isWindows: win.checked };
      if (client === "codex") {
        raw = window.AIWGen.generateCodexToml(picked, opts);
        code.innerHTML = window.AIW.highlightToml(raw);
      } else {
        raw = window.AIWGen.generateJsonConfig(picked, client, opts);
        code.innerHTML = window.AIW.highlightJson(raw);
      }
      document.getElementById("sample-file").textContent = files[client];
      var tabs = box.querySelectorAll("[data-sc]");
      for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle("active", tabs[i].getAttribute("data-sc") === client);
    }

    box.addEventListener("click", function (ev) {
      var tab = ev.target.closest("[data-sc]");
      if (tab) { client = tab.getAttribute("data-sc"); render(); return; }
      var copy = ev.target.closest("#sample-copy");
      if (copy) window.AIW.copyText(raw, copy, "اتنسخ الكونفيج ✓");
    });
    box.addEventListener("change", render);
    render();
  });
})();
