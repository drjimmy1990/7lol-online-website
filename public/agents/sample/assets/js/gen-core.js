/* gen-core.js — Single source for 4-client MCP config + one-click installer script generation.
   Classic script in the browser (window.AIWGen) and CommonJS in Node (build.mjs, tests). */
(function (root) {
  "use strict";

  // Catalog entries that are not stdio MCP servers: putting them in a client config only yields a broken entry.
  var NOT_STDIO = {
    "mcp-inspector": 1, "supergateway": 1, "fastmcp": 1, "fastmcp-ts": 1,
    "mcp-proxy": 1, "mcp-cli": 1, "mcptools": 1, "mcp-remote": 1
  };
  // Remote endpoints that depend on the user's own account region/zone.
  var ZONE_ENDPOINT = { "make-mcp": 1 };

  var CLIENTS = {
    "claude-code": { name: "Claude Code", dir: ".claude.json", verify: "claude mcp list" },
    "cursor": { name: "Cursor", dir: ".cursor/mcp.json", verify: "Cursor Settings > MCP" },
    "codex": { name: "OpenAI Codex", dir: ".codex/config.toml", verify: "codex mcp list" },
    "antigravity": { name: "Google Antigravity", dir: ".gemini/config/mcp_config.json", verify: "Manage MCP Servers" }
  };

  /* ---------- eligibility ---------- */
  function configBlock(s) {
    if (!s) return "missing";
    if (s.runner === "reference") return "reference";
    if (NOT_STDIO[s.id]) return "cli-tool";
    return null;
  }
  // Stopped projects get no installer entry and no copyable command anywhere.
  var HEALTH_BLOCK = { "archived": 1, "dead": 1, "deprecated": 1 };
  function trustBlock(s) {
    if (HEALTH_BLOCK[s.health]) return s.health;
    if (s.unverified_pkg) return "unverified-package";
    return null;
  }
  function installBlock(s) {
    var c = configBlock(s) || trustBlock(s);
    if (c) return c;
    if (ZONE_ENDPOINT[s.id]) return "zone-endpoint";
    return null;
  }
  // Manual config files and CLI lines: same trust rule as the installer.
  function manualBlock(s) {
    return (s && trustBlock(s)) || configBlock(s);
  }

  /* ---------- helpers ---------- */
  function tomlStr(val) {
    return '"' + String(val).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
  }
  function tomlKey(id) { return /^[A-Za-z0-9_-]+$/.test(id) ? id : tomlStr(id); }
  function shellQuote(arg) {
    var s = String(arg);
    if (/^[A-Za-z0-9_./:@=+-]+$/.test(s)) return s;
    return '"' + s.replace(/"/g, '\\"') + '"';
  }
  function makeEnv(name, client, envValues) {
    var v = envValues && envValues[name];
    if (v && String(v).trim()) return String(v).trim();
    return client === "cursor" ? "${env:" + name + "}" : "${" + name + "}";
  }
  function resolveStdio(s, isWin) {
    var cmd = s.command || "npx";
    var args = Array.isArray(s.args) ? s.args.slice() : [];
    if (isWin && cmd === "npx") return { command: "cmd", args: ["/c", "npx"].concat(args) };
    return { command: cmd, args: args };
  }
  function isRemote(s) { return s.runner === "remote" && !!s.url_endpoint; }
  function hasHeaders(s) { return !!(s.headers && Object.keys(s.headers).length); }
  function envList(s) { return Array.isArray(s.env_vars) ? s.env_vars : []; }

  function jsonEntry(s, client, isWin, valueFor) {
    var entry = {};
    if (isRemote(s)) {
      // Claude Code treats an entry with a url and no type as a broken stdio server.
      if (client === "claude-code") entry.type = "http";
      entry[client === "antigravity" ? "serverUrl" : "url"] = s.url_endpoint;
      if (hasHeaders(s)) {
        entry.headers = {};
        Object.keys(s.headers).forEach(function (hk) {
          entry.headers[hk] = String(s.headers[hk]).replace(/\$\{([A-Za-z0-9_]+)\}/g, function (_, v) { return valueFor(v); });
        });
      }
      return entry;
    }
    var io = resolveStdio(s, isWin);
    entry.command = io.command;
    entry.args = io.args;
    if (envList(s).length) {
      entry.env = {};
      envList(s).forEach(function (v) { entry.env[v] = valueFor(v); });
    }
    return entry;
  }

  function terminalNote(s) {
    if (s.id === "mcp-remote") return "# " + s.id + ": bridge for a remote URL, run it yourself with your server address";
    var io = resolveStdio(s, false);
    return "# " + s.id + ": terminal tool, not a client server. Run it with: " + [io.command].concat(io.args).map(shellQuote).join(" ");
  }

  /* ---------- manual config files ---------- */
  function generateJsonConfig(servers, client, opts) {
    opts = opts || {};
    var mcpServers = {};
    (servers || []).forEach(function (s) {
      if (manualBlock(s)) return;
      mcpServers[s.id] = jsonEntry(s, client, !!opts.isWindows, function (v) { return makeEnv(v, client, opts.envValues); });
    });
    return JSON.stringify({ mcpServers: mcpServers }, null, 2);
  }

  function generateCodexToml(servers, opts) {
    opts = opts || {};
    var envValues = opts.envValues || {};
    var blocks = [];
    var notes = [];
    (servers || []).forEach(function (s) {
      var why = manualBlock(s);
      if (why) { if (why === "cli-tool") notes.push(terminalNote(s)); return; }
      var k = tomlKey(s.id);
      var lines = ["[mcp_servers." + k + "]"];
      if (isRemote(s)) {
        lines.push("url = " + tomlStr(s.url_endpoint));
        if (envList(s).length) lines.push("bearer_token_env_var = " + tomlStr(envList(s)[0]));
      } else {
        var io = resolveStdio(s, !!opts.isWindows);
        lines.push("command = " + tomlStr(io.command));
        lines.push("args = [" + io.args.map(tomlStr).join(", ") + "]");
        if (envList(s).length) {
          lines.push("", "[mcp_servers." + k + ".env]");
          envList(s).forEach(function (v) {
            var val = envValues[v] && String(envValues[v]).trim() ? String(envValues[v]).trim() : "<YOUR_" + v + ">";
            lines.push(v + " = " + tomlStr(val));
          });
        }
      }
      blocks.push(lines.join("\n"));
    });
    if (!blocks.length && !notes.length) return "# اختار أداة MCP قابلة للتشغيل من القايمة أو الباقات الجاهزة.";
    return notes.concat(blocks).join("\n\n");
  }

  function generateCliCommands(servers, client, opts) {
    opts = opts || {};
    var isWin = !!opts.isWindows;
    var lines = [];
    (servers || []).forEach(function (s) {
      var why = manualBlock(s);
      if (why) { if (why === "cli-tool") lines.push(terminalNote(s)); return; }
      var io, envs;
      if (client === "claude-code") {
        if (isRemote(s)) {
          var hdr = "";
          if (hasHeaders(s)) Object.keys(s.headers).forEach(function (hk) { hdr += " --header " + shellQuote(hk + ": " + s.headers[hk]); });
          lines.push("claude mcp add --transport http " + s.id + " " + shellQuote(s.url_endpoint) + hdr);
        } else {
          io = resolveStdio(s, isWin);
          envs = envList(s).map(function (v) { return " -e " + v + "=<YOUR_" + v + ">"; }).join("");
          lines.push("claude mcp add " + s.id + envs + " -- " + [io.command].concat(io.args).map(shellQuote).join(" "));
        }
      } else if (client === "codex") {
        if (isRemote(s)) {
          var b = envList(s).length ? " --bearer-token-env-var " + envList(s)[0] : "";
          lines.push("codex mcp add " + s.id + " --url " + shellQuote(s.url_endpoint) + b);
        } else {
          io = resolveStdio(s, isWin);
          envs = envList(s).map(function (v) { return " --env " + v + "=<YOUR_" + v + ">"; }).join("");
          lines.push("codex mcp add " + s.id + envs + " -- " + [io.command].concat(io.args).map(shellQuote).join(" "));
        }
      }
    });
    return lines.join("\n");
  }

  /* ---------- installer spec ---------- */
  function isSecretName(n) {
    return /KEY|TOKEN|SECRET|PASSWORD|_DSN|DATABASE_URI|DATABASE_URL|CONNECTION_STRING|(POSTGRES|MONGO|REDIS)\w*(URL|URI)/.test(n);
  }

  // Server with every user value replaced by a {{NAME}} placeholder.
  function installSpec(s, client, isWin) {
    var vars = [];
    function addVar(name, label, secret) {
      if (!vars.some(function (v) { return v.name === name; })) vars.push({ name: name, label: label, secret: secret });
      return "{{" + name + "}}";
    }
    var copy = {};
    Object.keys(s).forEach(function (k) { copy[k] = s[k]; });
    var pathCount = 0;
    copy.args = (s.args || []).map(function (a) {
      if (!/^\/?path\/to\//.test(a)) return a;
      pathCount++;
      var name = s.id.toUpperCase().replace(/[^A-Z0-9]/g, "_") + "_PATH" + (pathCount > 1 ? pathCount : "");
      return addVar(name, "Full folder/file path for " + s.id + " (instead of " + a + ")", false);
    });
    // A key is only useful to a remote server when a header carries it.
    var usesEnv = !isRemote(s) || hasHeaders(s);
    var entry = jsonEntry(copy, client, isWin, function (v) { return addVar(v, v, isSecretName(v)); });
    if (!usesEnv) vars = [];

    var toml = null;
    var bearerEnv = null; // Codex reads a remote server's key from this variable, never from the file
    if (client === "codex") {
      // Each line is a list of segments: plain text, or {v: NAME} for an escaped user value.
      var seg = function (template) {
        var parts = String(template).split(/\{\{([A-Z0-9_]+)\}\}/);
        var out = ['"'];
        parts.forEach(function (p, i) {
          if (i % 2) out.push({ v: p });
          else if (p) out.push(tomlStr(p).slice(1, -1));
        });
        out.push('"');
        return out;
      };
      var k = tomlKey(s.id);
      toml = [["[mcp_servers." + k + "]"]];
      if (isRemote(s)) {
        toml.push(["url = " + tomlStr(s.url_endpoint)]);
        if (entry.headers) {
          var line = ["http_headers = { "];
          Object.keys(entry.headers).forEach(function (hk, i) {
            line.push((i ? ", " : "") + tomlKey(hk) + " = ");
            line = line.concat(seg(entry.headers[hk]));
          });
          line.push(" }");
          toml.push(line);
        }
        if (!entry.headers && envList(s).length) {
          bearerEnv = envList(s)[0];
          toml.push(["bearer_token_env_var = " + tomlStr(bearerEnv)]);
        }
      } else {
        toml.push(["command = " + tomlStr(entry.command)]);
        var argsLine = ["args = ["];
        entry.args.forEach(function (a, i) {
          if (i) argsLine.push(", ");
          argsLine = argsLine.concat(seg(a));
        });
        argsLine.push("]");
        toml.push(argsLine);
        if (entry.env) {
          toml.push([""], ["[mcp_servers." + k + ".env]"]);
          Object.keys(entry.env).forEach(function (ek) { toml.push([ek + " = "].concat(seg(entry.env[ek]))); });
        }
      }
    }
    return {
      id: s.id,
      entry: entry,
      toml: toml,
      vars: vars,
      tool: isRemote(s) ? null : (s.command || "npx"),
      signin: isRemote(s) && !hasHeaders(s) && !bearerEnv,
      bearerEnv: bearerEnv,
      unlisted: !!s.unlisted_source
    };
  }

  function installPlan(servers, client, isWin) {
    var included = [], skipped = [];
    (servers || []).forEach(function (s) {
      var why = installBlock(s);
      if (why) skipped.push({ id: s.id, why: why });
      else included.push(installSpec(s, client, isWin));
    });
    return { included: included, skipped: skipped };
  }

  var SKIP_EN = {
    "reference": "a reading list, not a server",
    "cli-tool": "a terminal tool, not a client server",
    "unverified-package": "package source not confirmed yet, review the official repository before installing",
    "zone-endpoint": "address depends on your account zone, add it by hand",
    "archived": "archived project: its repository is read-only and gets no more fixes",
    "dead": "its repository is empty or not working",
    "deprecated": "deprecated by its owner, use the official replacement"
  };

  var WHY_AR = {
    "reference": "قايمة قراءة مش سيرفر",
    "cli-tool": "أداة بتتشغّل من الترمنال مش من إعداد البرنامج",
    "unverified-package": "تحذير: مصدر الحزمة لسه متأكدناش منه — راجع المستودع الرسمي قبل التثبيت",
    "zone-endpoint": "عنوانها بيختلف حسب منطقة حسابك، فضيفها بإيدك",
    "archived": "المشروع مؤرشف ومبقاش بيتصلّح، فمش بنثبّته. دوّر على بديل شغال",
    "dead": "الريبو فاضي أو مش شغال، فمش بنثبّته. دوّر على بديل شغال",
    "deprecated": "أصحابه وقّفوه (Deprecated)، فمش بنثبّته. استخدم البديل الرسمي"
  };

  var UNLISTED_EN = "its package registry lists no source repository, check it before you continue";

  /* ---------- Windows PowerShell ---------- */
  function psq(s) { return "'" + String(s).replace(/'/g, "''") + "'"; }

  function psCommon(client) {
    var c = CLIENTS[client];
    var override = client === "codex"
      ? "if (-not $env:AIW_HOME -and $env:CODEX_HOME) { $Target = Join-Path $env:CODEX_HOME 'config.toml' }"
      : client === "claude-code"
        ? "if (-not $env:AIW_HOME -and $env:CLAUDE_CONFIG_DIR) { $Target = Join-Path $env:CLAUDE_CONFIG_DIR '.claude.json' }"
        : "";
    return [
      "$ErrorActionPreference = 'Stop'",
      "# JavaScriptSerializer ships with Windows PowerShell 5.1, so PowerShell 7 hands over to it.",
      "if ($PSVersionTable.PSEdition -eq 'Core') {",
      "  & \"$env:WINDIR\\System32\\WindowsPowerShell\\v1.0\\powershell.exe\" -NoProfile -ExecutionPolicy Bypass -File $PSCommandPath",
      "  exit $LASTEXITCODE",
      "}",
      "$HomeDir = if ($env:AIW_HOME) { $env:AIW_HOME } else { $env:USERPROFILE }",
      "$Target = Join-Path $HomeDir " + psq(c.dir.replace(/\//g, "\\")),
      override,
      "$Utf8 = New-Object System.Text.UTF8Encoding($false)",
      "$Values = @{}",
      "$Add = New-Object System.Collections.ArrayList",
      "$Signin = New-Object System.Collections.ArrayList",
      "$EnvNames = New-Object System.Collections.ArrayList",
      "$Tools = @{}",
      "",
      "function Stop-Install([string]$Message) {",
      "  Write-Host \"[X] $Message\" -ForegroundColor Red",
      "  Write-Host '    Nothing was changed in your config.'",
      "  exit 1",
      "}",
      "function Read-Answer([string]$Prompt, [bool]$Secret) {",
      "  if ([Console]::IsInputRedirected) {",
      "    Write-Host \"${Prompt}: \"",
      "    return [string][Console]::In.ReadLine()",
      "  }",
      "  if (-not $Secret) { return [string](Read-Host $Prompt) }",
      "  $sec = Read-Host $Prompt -AsSecureString",
      "  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)",
      "  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }",
      "  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }",
      "}",
      "function Test-Yes([string]$Prompt) {",
      "  return (Read-Answer \"$Prompt [y/N]\" $false).Trim().ToLower() -in @('y','yes')",
      "}",
      "function Get-Value([string]$Name, [string]$Label, [bool]$Secret) {",
      "  if ($Values[$Name]) { return $true }",
      "  $current = [Environment]::GetEnvironmentVariable($Name)",
      "  $hint = if ($current) { ' (Enter = use the one already set on this PC)' } else { ' (Enter = skip this server)' }",
      "  $answer = (Read-Answer \"    $Label$hint\" $Secret).Trim()",
      "  if (-not $answer -and $current) { $answer = $current }",
      "  if (-not $answer) { return $false }",
      "  $Values[$Name] = $answer",
      "  return $true",
      "}",
      "function Request-Server([string]$Id, [object[]]$Vars) {",
      "  Write-Host \"- $Id\" -ForegroundColor Cyan",
      "  if ($Existing -ccontains $Id) {",
      "    if (-not (Test-Yes \"    '$Id' is already in your config. Replace it?\")) { Write-Host '    kept your current settings'; return $false }",
      "  }",
      "  foreach ($v in $Vars) {",
      "    if (-not (Get-Value $v[0] $v[1] $v[2])) { Write-Host \"[!] $Id skipped: no value for $($v[0])\" -ForegroundColor Yellow; return $false }",
      "  }",
      "  return $true",
      "}",
      "function Backup-Target {",
      "  if (-not (Test-Path -LiteralPath $Target)) { return }",
      "  $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'",
      "  $backup = \"$Target.backup-$stamp\"",
      "  $n = 1",
      "  while (Test-Path -LiteralPath $backup) { $n++; $backup = \"$Target.backup-$stamp-$n\" }",
      "  Copy-Item -LiteralPath $Target -Destination $backup",
      "  Write-Host \"[OK] Backup: $backup\" -ForegroundColor Green",
      "}",
      "function Save-Target([string]$Text) {",
      "  $dir = Split-Path -Parent $Target",
      "  if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }",
      "  $tmp = \"$Target.aiw-new\"",
      "  [IO.File]::WriteAllText($tmp, $Text, $Utf8)",
      "  [IO.File]::Copy($tmp, $Target, $true)",
      "  [IO.File]::Delete($tmp)",
      "}",
      ""
    ];
  }

  function psFooter(client, plan) {
    var c = CLIENTS[client];
    return [
      "",
      "foreach ($t in $Tools.Keys) {",
      "  if (-not (Get-Command $t -ErrorAction SilentlyContinue)) {",
      "    $how = @{ npx = 'install Node.js from https://nodejs.org'; uvx = 'install uv from https://docs.astral.sh/uv/'; docker = 'install Docker Desktop from https://docs.docker.com/desktop/' }[$t]",
      "    Write-Host \"[!] '$t' was not found on this PC: $how\" -ForegroundColor Yellow",
      "  }",
      "}",
      "if ($Signin.Count) { Write-Host \"[i] May ask you to sign in in the browser on first use: $($Signin -join ', ')\" }",
      "Write-Host '[i] Keys you typed are stored as plain text in the config file and its backups. Do not share them.'",
      "foreach ($name in $EnvNames) {",
      "  Write-Host \"[!] Set $name before opening Codex. Codex reads the key from that variable.\" -ForegroundColor Yellow",
      "  Write-Host \"    Run:  setx $name YOUR_KEY   then open a new window and start Codex.\"",
      "}",
      "Write-Host " + psq("[OK] Done. Restart " + c.name + ", then check with: " + c.verify) + " -ForegroundColor Green",
      "exit 0",
      ""
    ];
  }

  function psHeaderText(client, plan) {
    var c = CLIENTS[client];
    var out = [
      "Write-Host ''",
      "Write-Host " + psq("== 7lol.online MCP installer for " + c.name + " ==") + " -ForegroundColor Cyan",
      "Write-Host \"Config file: $Target\"",
      "Write-Host " + psq("Close " + c.name + " before you continue.")
    ];
    plan.skipped.forEach(function (k) {
      out.push("Write-Host " + psq("[!] Not installed by this script: " + k.id + " (" + SKIP_EN[k.why] + ")") + " -ForegroundColor Yellow");
    });
    plan.included.forEach(function (p) {
      if (p.unlisted) out.push("Write-Host " + psq("[!] " + p.id + ": " + UNLISTED_EN) + " -ForegroundColor Yellow");
    });
    out.push("Write-Host ''");
    return out;
  }

  function psJsonScript(client, plan) {
    var lines = psCommon(client).concat([
      "Add-Type -AssemblyName System.Web.Extensions",
      "$Json = New-Object System.Web.Script.Serialization.JavaScriptSerializer",
      "$Json.MaxJsonLength = [int]::MaxValue",
      "$Json.RecursionLimit = 1000",
      "",
      "function Format-Json([string]$Text) {",
      "  $tokens = [regex]::Matches($Text, '\"[^\"\\\\]*(?:\\\\.[^\"\\\\]*)*\"|[{}\\[\\],:]|[^{}\\[\\],:\"\\s]+')",
      "  $sb = New-Object System.Text.StringBuilder",
      "  $depth = 0",
      "  for ($i = 0; $i -lt $tokens.Count; $i++) {",
      "    $t = $tokens[$i].Value",
      "    if ($t -eq '{' -or $t -eq '[') {",
      "      $close = if ($t -eq '{') { '}' } else { ']' }",
      "      if ($i + 1 -lt $tokens.Count -and $tokens[$i + 1].Value -eq $close) { [void]$sb.Append($t + $close); $i++; continue }",
      "      $depth++",
      "      [void]$sb.Append($t + \"`n\" + ('  ' * $depth))",
      "    } elseif ($t -eq '}' -or $t -eq ']') {",
      "      $depth--",
      "      [void]$sb.Append(\"`n\" + ('  ' * $depth) + $t)",
      "    } elseif ($t -eq ',') { [void]$sb.Append(\",`n\" + ('  ' * $depth)) }",
      "    elseif ($t -eq ':') { [void]$sb.Append(': ') }",
      "    else { [void]$sb.Append($t) }",
      "  }",
      "  return $sb.ToString() + \"`n\"",
      "}",
      "",
      "$Entries = @{}"
    ]);
    plan.included.forEach(function (p) {
      lines.push("$Entries[" + psq(p.id) + "] = " + psq(JSON.stringify(p.entry)));
    });
    lines = lines.concat(psHeaderText(client, plan), [
      "$Data = $null",
      "if (Test-Path -LiteralPath $Target) {",
      "  $raw = [IO.File]::ReadAllText($Target)",
      "  if ($raw.Trim()) {",
      "    try { $Data = $Json.DeserializeObject($raw) } catch { Stop-Install 'Your config file is not valid JSON. Fix it first, then run this again.' }",
      "    if (-not ($Data -is [System.Collections.Generic.Dictionary[string,object]])) { Stop-Install 'Your config file does not hold a JSON object.' }",
      "  }",
      "}",
      "if ($null -eq $Data) { $Data = [System.Collections.Generic.Dictionary[string,object]]::new() }",
      "if (-not $Data.ContainsKey('mcpServers') -or $null -eq $Data['mcpServers']) { $Data['mcpServers'] = [System.Collections.Generic.Dictionary[string,object]]::new() }",
      "$Servers = $Data['mcpServers']",
      "if (-not ($Servers -is [System.Collections.Generic.Dictionary[string,object]])) { Stop-Install '\"mcpServers\" in your config is not an object.' }",
      "$Existing = @($Servers.Keys)",
      ""
    ]);
    plan.included.forEach(function (p) { lines.push(psRequest(p)); });
    lines = lines.concat([
      "",
      "if (-not $Add.Count) { Write-Host 'Nothing to change.'; exit 0 }",
      "Write-Host ''",
      "Write-Host \"Will add: $($Add -join ', ')\"",
      "if (-not (Test-Yes 'Write these to your config now?')) { Write-Host 'Cancelled. Nothing was changed.'; exit 0 }",
      "try {",
      "  foreach ($id in $Add) {",
      "    $text = [regex]::Replace($Entries[$id], '\\{\\{([A-Z0-9_]+)\\}\\}', {",
      "      param($m)",
      "      $quoted = $Json.Serialize([string]$Values[$m.Groups[1].Value])",
      "      $quoted.Substring(1, $quoted.Length - 2)",
      "    })",
      "    $Servers[$id] = $Json.DeserializeObject($text)",
      "  }",
      "  $result = Format-Json ($Json.Serialize($Data))",
      "  [void]$Json.DeserializeObject($result)",
      "  Backup-Target",
      "  Save-Target $result",
      "} catch { Write-Host \"[X] Failed: $($_.Exception.Message)\" -ForegroundColor Red; Write-Host '    If a backup was made it sits next to your config file.'; exit 1 }",
      "Write-Host \"[OK] Added $($Add.Count) server(s) to $Target\" -ForegroundColor Green"
    ], psFooter(client, plan));
    return lines.join("\n");
  }

  function psRequest(p) {
    var vars = "@(" + p.vars.map(function (v) {
      return "(,@(" + psq(v.name) + ", " + psq(v.label) + ", $" + (v.secret ? "true" : "false") + "))";
    }).join(" + ") + ")";
    var after = "[void]$Add.Add(" + psq(p.id) + ")";
    if (p.tool) after += "; $Tools[" + psq(p.tool) + "] = 1";
    if (p.signin) after += "; [void]$Signin.Add(" + psq(p.id) + ")";
    if (p.bearerEnv) after += "; [void]$EnvNames.Add(" + psq(p.bearerEnv) + ")";
    return "if (Request-Server " + psq(p.id) + " " + vars + ") { " + after + " }";
  }

  function psTomlScript(client, plan) {
    var lines = psCommon(client).concat([
      "function TomlEsc([string]$s) { return ($s -replace '[\\x00-\\x1f]', '').Replace('\\', '\\\\').Replace('\"', '\\\"') }",
      "# Splits a header such as [mcp_servers.\"a.b\".env] into its parts.",
      "function Get-HeaderParts([string]$Line) {",
      "  $m = [regex]::Match($Line, '^\\s*\\[\\[?((?:\"(?:[^\"\\\\]|\\\\.)*\"|''[^'']*''|[^\\]\"''])*)\\]')",
      "  if (-not $m.Success) { return @() }",
      "  return @([regex]::Matches($m.Groups[1].Value, '\"(?:[^\"\\\\]|\\\\.)*\"|''[^'']*''|[^.\\s\"'']+') | ForEach-Object { $_.Value.Trim('\"', \"'\") })",
      "}",
      "$script:Multi = ''",
      "$script:Depth = 0",
      "function Update-State([string]$Line) {",
      "  $i = 0",
      "  $quote = ''",
      "  while ($i -lt $Line.Length) {",
      "    $c = [string]$Line[$i]",
      "    $three = if ($i + 2 -lt $Line.Length) { $Line.Substring($i, 3) } else { '' }",
      "    if ($script:Multi) {",
      "      if ($three -eq $script:Multi) { $script:Multi = ''; $i += 3; continue }",
      "      if ($script:Multi -eq '\"\"\"' -and $c -eq '\\') { $i += 2; continue }",
      "    } elseif ($quote) {",
      "      if ($quote -eq '\"' -and $c -eq '\\') { $i += 2; continue }",
      "      if ($c -eq $quote) { $quote = '' }",
      "    } else {",
      "      if ($c -eq '#') { break }",
      "      if ($three -eq '\"\"\"' -or $three -eq \"'''\") { $script:Multi = $three; $i += 3; continue }",
      "      if ($c -eq '\"' -or $c -eq \"'\") { $quote = $c }",
      "      elseif ($c -eq '[' -or $c -eq '{') { $script:Depth++ }",
      "      elseif ($c -eq ']' -or $c -eq '}') { $script:Depth-- }",
      "    }",
      "    $i++",
      "  }",
      "}",
      "# Reads the file once: which servers exist, and the text left after dropping the ones in $Drop.",
      "function Read-Toml([string[]]$SourceLines, $Drop) {",
      "  $script:Multi = ''; $script:Depth = 0",
      "  $found = @{}; $locked = @{}",
      "  $kept = New-Object System.Collections.ArrayList",
      "  $held = New-Object System.Collections.ArrayList",
      "  $skip = $false; $table = @()",
      "  foreach ($line in $SourceLines) {",
      "    $top = (-not $script:Multi) -and $script:Depth -eq 0",
      "    if ($top -and $line -match '^\\s*\\[') {",
      "      $table = @(Get-HeaderParts $line)",
      "      $skip = $false",
      "      if ($table.Count -ge 2 -and $table[0] -ceq 'mcp_servers') {",
      "        $found[$table[1]] = 1",
      "        $skip = $Drop -ccontains $table[1]",
      "      }",
      "      if (-not $skip) { $kept.AddRange($held); [void]$kept.Add($line) }",
      "      $held.Clear()",
      "      continue",
      "    }",
      "    if ($top) {",
      "      if ($table.Count -eq 0 -and $line -match '^\\s*mcp_servers\\s*=') { $locked['*'] = 1 }",
      "      elseif ($table.Count -eq 0 -and $line -match '^\\s*mcp_servers\\s*\\.\\s*[\"'']?([A-Za-z0-9_-]+)') { $locked[$Matches[1]] = 1 }",
      "      elseif ($table.Count -eq 1 -and $table[0] -ceq 'mcp_servers' -and $line -match '^\\s*[\"'']?([A-Za-z0-9_-]+)[\"'']?\\s*[=.]') { $locked[$Matches[1]] = 1 }",
      "    }",
      "    Update-State $line",
      "    if (-not $skip) { [void]$kept.Add($line) }",
      "    elseif ($line -match '^\\s*(#.*)?$') { [void]$held.Add($line) }",
      "    else { $held.Clear() }",
      "  }",
      "  $kept.AddRange($held)",
      "  return @{ found = $found; locked = $locked; kept = $kept; broken = ($script:Multi -ne '' -or $script:Depth -ne 0) }",
      "}",
      ""
    ], psHeaderText(client, plan), [
      "$raw = ''",
      "if (Test-Path -LiteralPath $Target) { $raw = [IO.File]::ReadAllText($Target) }",
      "$NewLine = if ($raw.Contains(\"`r`n\")) { \"`r`n\" } else { \"`n\" }",
      "$Source = if ($raw) { @($raw -split \"`r?`n\") } else { @() }",
      "$scan = Read-Toml $Source @()",
      "if ($scan.broken) { Stop-Install 'Your config.toml has an unclosed string or bracket. Fix it first, then run this again.' }",
      "if ($scan.locked['*']) { Stop-Install 'Your config.toml defines mcp_servers on one line, which this script will not edit.' }",
      "$Existing = @($scan.found.Keys)",
      ""
    ]);
    plan.included.forEach(function (p) {
      lines.push("if ($scan.locked[" + psq(p.id) + "]) { Write-Host " + psq("[!] " + p.id + " skipped: written in a form this script will not edit") + " -ForegroundColor Yellow }");
      lines.push("else" + psRequest(p));
    });
    lines = lines.concat([
      "",
      "if (-not $Add.Count) { Write-Host 'Nothing to change.'; exit 0 }",
      "Write-Host ''",
      "Write-Host \"Will add: $($Add -join ', ')\"",
      "if (-not (Test-Yes 'Write these to your config now?')) { Write-Host 'Cancelled. Nothing was changed.'; exit 0 }",
      "$Blocks = @{}"
    ]);
    plan.included.forEach(function (p) {
      var rows = p.toml.map(function (parts) {
        var expr = parts.map(function (part) {
          return typeof part === "string" ? psq(part) : "(TomlEsc $Values[" + psq(part.v) + "])";
        }).join(" + ");
        return "    (" + expr + ")";
      });
      lines.push("if ($Add -contains " + psq(p.id) + ") {", "  $Blocks[" + psq(p.id) + "] = @(", rows.join("\n"), "  )", "}");
    });
    lines = lines.concat([
      "try {",
      "  $kept = (Read-Toml $Source @($Add)).kept",
      "  $text = ($kept -join $NewLine).TrimEnd()",
      "  foreach ($id in $Add) {",
      "    if ($text) { $text += $NewLine + $NewLine }",
      "    $text += $Blocks[$id] -join $NewLine",
      "  }",
      "  Backup-Target",
      "  Save-Target ($text + $NewLine)",
      "} catch { Write-Host \"[X] Failed: $($_.Exception.Message)\" -ForegroundColor Red; Write-Host '    If a backup was made it sits next to your config file.'; exit 1 }",
      "Write-Host \"[OK] Added $($Add.Count) server(s) to $Target\" -ForegroundColor Green"
    ], psFooter(client, plan));
    return lines.join("\n");
  }

  function windowsPs1(servers, client) {
    var plan = installPlan(servers, client, true);
    var head = [
      "# install-mcp-windows.ps1 - built by the 7lol.online config generator for " + CLIENTS[client].name,
      "# Adds the servers you picked to your user config. Backs the file up first. Asks for keys; none are stored here.",
      "# Easiest way to run it: keep it next to install-mcp-windows.bat and double-click the .bat file.",
      ""
    ];
    var body = client === "codex" ? psTomlScript(client, plan) : psJsonScript(client, plan);
    return (head.join("\n") + body).replace(/\n/g, "\r\n");
  }

  function windowsBat() {
    return [
      "@echo off",
      "rem Double-click wrapper for install-mcp-windows.ps1 (7lol.online)",
      "setlocal",
      "set \"SCRIPT=\"",
      "for /f \"delims=\" %%F in ('dir /b /a-d /o-d \"%~dp0install-mcp-windows*.ps1\" 2^>nul') do if not defined SCRIPT set \"SCRIPT=%~dp0%%F\"",
      "if not defined SCRIPT goto missing",
      "echo Running: \"%SCRIPT%\"",
      "powershell.exe -NoProfile -ExecutionPolicy Bypass -File \"%SCRIPT%\"",
      "echo.",
      "pause",
      "exit /b",
      ":missing",
      "echo install-mcp-windows.ps1 was not found next to this file.",
      "echo Download it into the same folder, then double-click this file again.",
      "pause",
      "exit /b 1",
      ""
    ].join("\r\n");
  }

  /* ---------- Mac / Linux bash (3.2 compatible) ---------- */
  function shq(s) { return "'" + String(s).replace(/'/g, "'\\''") + "'"; }

  var NODE_MERGE = [
    "const fs = require('fs');",
    "const [mode, target, payload, out] = process.argv.slice(2);",
    "let data = {};",
    "if (fs.existsSync(target)) {",
    "  const raw = fs.readFileSync(target, 'utf8').replace(/^\\uFEFF/, '');",
    "  if (raw.trim()) data = JSON.parse(raw);",
    "}",
    "const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);",
    "if (!isObj(data)) throw new Error('not an object');",
    "if (data.mcpServers == null) data.mcpServers = {};",
    "if (!isObj(data.mcpServers)) throw new Error('mcpServers is not an object');",
    "if (mode === 'list') { process.stdout.write(Object.keys(data.mcpServers).join('\\n')); process.exit(0); }",
    "const entries = JSON.parse(fs.readFileSync(payload, 'utf8'));",
    "const fill = (v) => typeof v === 'string' ? v.replace(/\\{\\{([A-Z0-9_]+)\\}\\}/g, (_, n) => process.env['AIW_VAR_' + n])",
    "  : Array.isArray(v) ? v.map(fill)",
    "  : isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x)])) : v;",
    "for (const id of process.env.AIW_IDS.split(' ')) data.mcpServers[id] = fill(entries[id]);",
    "fs.writeFileSync(out, JSON.stringify(data, null, 2) + '\\n');",
    "JSON.parse(fs.readFileSync(out, 'utf8'));"
  ];

  var PY_MERGE = [
    "import io, json, os, re, sys",
    "mode, target = sys.argv[1], sys.argv[2]",
    "data = {}",
    "if os.path.exists(target):",
    "    raw = io.open(target, encoding='utf-8-sig').read()",
    "    if raw.strip():",
    "        data = json.loads(raw)",
    "if not isinstance(data, dict):",
    "    sys.exit('not an object')",
    "if data.get('mcpServers') is None:",
    "    data['mcpServers'] = {}",
    "if not isinstance(data['mcpServers'], dict):",
    "    sys.exit('mcpServers is not an object')",
    "if mode == 'list':",
    "    sys.stdout.write('\\n'.join(data['mcpServers']))",
    "    sys.exit(0)",
    "entries = json.load(io.open(sys.argv[3], encoding='utf-8'))",
    "def fill(v):",
    "    if isinstance(v, str):",
    "        return re.sub(r'\\{\\{([A-Z0-9_]+)\\}\\}', lambda m: os.environ['AIW_VAR_' + m.group(1)], v)",
    "    if isinstance(v, list):",
    "        return [fill(x) for x in v]",
    "    if isinstance(v, dict):",
    "        return dict((k, fill(x)) for k, x in v.items())",
    "    return v",
    "for i in os.environ['AIW_IDS'].split(' '):",
    "    data['mcpServers'][i] = fill(entries[i])",
    "text = json.dumps(data, indent=2, ensure_ascii=False) + '\\n'",
    "json.loads(text)",
    "io.open(sys.argv[4], 'w', encoding='utf-8', newline='\\n').write(text)"
  ];

  var AWK_TOML = [
    "function scan(s,   i,n,c,t,q) {",
    "  n = length(s); q = \"\"",
    "  for (i = 1; i <= n; i++) {",
    "    c = substr(s, i, 1); t = substr(s, i, 3)",
    "    if (multi != \"\") {",
    "      if (t == multi) { multi = \"\"; i += 2 } else if (multi == dq3 && c == \"\\\\\") i++",
    "    } else if (q != \"\") {",
    "      if (q == dq && c == \"\\\\\") i++; else if (c == q) q = \"\"",
    "    } else {",
    "      if (c == \"#\") break",
    "      if (t == dq3 || t == sq3) { multi = t; i += 2 }",
    "      else if (c == dq || c == sq) q = c",
    "      else if (c == \"[\" || c == \"{\") depth++",
    "      else if (c == \"]\" || c == \"}\") depth--",
    "    }",
    "  }",
    "}",
    "function unquote(p,   f) {",
    "  gsub(/^[ \\t]+|[ \\t]+$/, \"\", p); f = substr(p, 1, 1)",
    "  if (f == dq || f == sq) p = substr(p, 2, length(p) - 2)",
    "  return p",
    "}",
    "function header(s,   i,n,c,q,cur) {",
    "  sub(/^[ \\t]*\\[\\[?/, \"\", s); n = length(s); q = \"\"; cur = \"\"; parts = 0",
    "  for (i = 1; i <= n; i++) {",
    "    c = substr(s, i, 1)",
    "    if (q != \"\") { if (c == q) q = \"\"; cur = cur c; continue }",
    "    if (c == dq || c == sq) { q = c; cur = cur c; continue }",
    "    if (c == \"]\") break",
    "    if (c == \".\") { part[++parts] = unquote(cur); cur = \"\"; continue }",
    "    cur = cur c",
    "  }",
    "  part[++parts] = unquote(cur)",
    "}",
    "BEGIN {",
    "  dq = sprintf(\"%c\", 34); sq = sprintf(\"%c\", 39); dq3 = dq dq dq; sq3 = sq sq sq",
    "  n = split(ENVIRON[\"AIW_IDS\"], a, \" \"); for (i = 1; i <= n; i++) drop[a[i]] = 1",
    "  multi = \"\"; depth = 0; skip = 0; held = 0; root = 1; inservers = 0",
    "}",
    "{",
    "  line = $0; sub(/\\r$/, \"\", line)",
    "  if (NR == 1) sub(/^\\357\\273\\277/, \"\", line)",
    "  top = (multi == \"\" && depth == 0)",
    "  if (top && line ~ /^[ \\t]*\\[/) {",
    "    header(line); root = 0; skip = 0; inservers = (parts == 1 && part[1] == \"mcp_servers\")",
    "    if (parts >= 2 && part[1] == \"mcp_servers\") { found[part[2]] = 1; if (part[2] in drop) skip = 1 }",
    "    if (!skip && mode == \"keep\") { for (i = 1; i <= held; i++) print hold[i]; print }",
    "    held = 0; next",
    "  }",
    "  if (top) {",
    "    k = line; sub(/^[ \\t]+/, \"\", k)",
    "    if (root && k ~ /^mcp_servers[ \\t]*=/) locked[\"*\"] = 1",
    "    else if ((root && sub(/^mcp_servers[ \\t]*\\.[ \\t]*/, \"\", k)) || (inservers && k !~ /^(#|$)/)) {",
    "      sub(/[ \\t]*[=.].*$/, \"\", k); locked[unquote(k)] = 1",
    "    }",
    "  }",
    "  scan(line)",
    "  if (mode != \"keep\") next",
    "  if (!skip) print",
    "  else if (line ~ /^[ \\t]*(#.*)?$/) hold[++held] = $0",
    "  else held = 0",
    "}",
    "END {",
    "  if (mode == \"keep\") { for (i = 1; i <= held; i++) print hold[i] }",
    "  else {",
    "    for (k in found) print \"found \" k",
    "    for (k in locked) print \"locked \" k",
    "    if (multi != \"\" || depth != 0) print \"broken\"",
    "  }",
    "}"
  ];

  function shRequest(p) {
    var chain = ["request " + shq(p.id)];
    p.vars.forEach(function (v) {
      chain.push("need_var " + v.name + " " + (v.secret ? 1 : 0) + " " + shq(v.label) + " " + shq(p.id));
    });
    var after = "add " + shq(p.id);
    if (p.tool) after += "; TOOLS=\"$TOOLS " + p.tool + "\"";
    if (p.signin) after += "; SIGNIN=\"$SIGNIN " + p.id + "\"";
    if (p.bearerEnv) after += "; ENV_NAMES=\"$ENV_NAMES " + p.bearerEnv + "\"";
    return "if " + chain.join(" && ") + "; then " + after + "; fi";
  }

  function shScript(servers, client) {
    var plan = installPlan(servers, client, false);
    var c = CLIENTS[client];
    var toml = client === "codex";
    var override = toml
      ? "[ -z \"${AIW_HOME:-}\" ] && [ -n \"${CODEX_HOME:-}\" ] && TARGET=\"$CODEX_HOME/config.toml\""
      : client === "claude-code"
        ? "[ -z \"${AIW_HOME:-}\" ] && [ -n \"${CLAUDE_CONFIG_DIR:-}\" ] && TARGET=\"$CLAUDE_CONFIG_DIR/.claude.json\""
        : "";
    var lines = [
      "#!/usr/bin/env bash",
      "# install-mcp-mac-linux.sh - built by the 7lol.online config generator for " + c.name,
      "# Adds the servers you picked to your user config. Backs the file up first. Asks for keys; none are stored here.",
      "# Run it with:  bash install-mcp-mac-linux.sh",
      "set -u",
      "umask 077",
      "HOME_DIR=\"${AIW_HOME:-$HOME}\"",
      "TARGET=\"$HOME_DIR/" + c.dir + "\"",
      override,
      "IDS=\"\"; TOOLS=\"\"; SIGNIN=\"\"; EXISTING=\"\"; ENV_NAMES=\"\"",
      "WORK=\"$(mktemp -d \"${TMPDIR:-/tmp}/aiw.XXXXXX\")\" || exit 1",
      "trap 'rm -rf \"$WORK\"' EXIT",
      "",
      "say() { printf '%s\\n' \"$*\"; }",
      "stop() { say \"[X] $*\"; say \"    Nothing was changed in your config.\"; exit 1; }",
      "yes_no() {",
      "  local a=\"\"",
      "  printf '%s [y/N]: ' \"$1\"",
      "  IFS= read -r a || a=\"\"",
      "  case \"$a\" in y|Y|yes|YES|Yes) return 0 ;; esac",
      "  return 1",
      "}",
      "need_var() { # NAME SECRET LABEL SERVER",
      "  local ref=\"V_$1\" current val=\"\" hint=\" (Enter = skip this server)\"",
      "  [ -n \"${!ref:-}\" ] && return 0",
      "  current=\"${!1:-}\"",
      "  [ -n \"$current\" ] && hint=\" (Enter = use the one already set on this machine)\"",
      "  printf '    %s%s: ' \"$3\" \"$hint\"",
      "  if [ \"$2\" = 1 ] && [ -t 0 ]; then IFS= read -r -s val || val=\"\"; printf '\\n'; else IFS= read -r val || val=\"\"; fi",
      "  val=\"${val%$'\\r'}\"",
      "  [ -z \"$val\" ] && val=\"$current\"",
      "  [ -z \"$val\" ] && { say \"[!] $4 skipped: no value for $1\"; return 1; }",
      "  printf -v \"V_$1\" '%s' \"$val\"",
      "  export \"AIW_VAR_$1=$val\"",
      "}",
      "request() {",
      "  say \"- $1\"",
      "  if [ -n \"${LOCKED:-}\" ] && printf '%s\\n' \"$LOCKED\" | grep -qxF -- \"$1\"; then say \"[!] $1 skipped: written in a form this script will not edit\"; return 1; fi",
      "  if printf '%s\\n' \"$EXISTING\" | grep -qxF -- \"$1\"; then",
      "    yes_no \"    '$1' is already in your config. Replace it?\" || { say \"    kept your current settings\"; return 1; }",
      "  fi",
      "  return 0",
      "}",
      "add() { IDS=\"${IDS:+$IDS }$1\"; }",
      "backup() {",
      "  [ -f \"$TARGET\" ] || return 0",
      "  local stamp n=1 dest",
      "  stamp=\"$(date +%Y%m%d-%H%M%S)\"",
      "  dest=\"$TARGET.backup-$stamp\"",
      "  while [ -e \"$dest\" ]; do n=$((n+1)); dest=\"$TARGET.backup-$stamp-$n\"; done",
      "  cp -p \"$TARGET\" \"$dest\" || stop \"Could not make a backup.\"",
      "  say \"[OK] Backup: $dest\"",
      "}",
      "replace_target() { # NEW_FILE  (keeps symlinks and permissions of an existing config)",
      "  if [ -e \"$TARGET\" ]; then cat \"$1\" > \"$TARGET\"; else cp \"$1\" \"$TARGET\"; fi || stop \"Could not write the config file.\"",
      "}",
      "",
      "say \"\"",
      "say " + shq("== 7lol.online MCP installer for " + c.name + " =="),
      "say \"Config file: $TARGET\"",
      "say " + shq("Close " + c.name + " before you continue.")
    ];
    plan.skipped.forEach(function (k) {
      lines.push("say " + shq("[!] Not installed by this script: " + k.id + " (" + SKIP_EN[k.why] + ")"));
    });
    plan.included.forEach(function (p) {
      if (p.unlisted) lines.push("say " + shq("[!] " + p.id + ": " + UNLISTED_EN));
    });
    lines.push("say \"\"", "");

    if (!toml) {
      var entries = {};
      plan.included.forEach(function (p) { entries[p.id] = p.entry; });
      lines.push("cat > \"$WORK/entries.json\" <<'AIW_ENTRIES'", JSON.stringify(entries, null, 2), "AIW_ENTRIES");
      lines.push("cat > \"$WORK/merge.js\" <<'AIW_NODE'");
      lines = lines.concat(NODE_MERGE, ["AIW_NODE"]);
      lines.push("cat > \"$WORK/merge.py\" <<'AIW_PY'");
      lines = lines.concat(PY_MERGE, ["AIW_PY"]);
      lines = lines.concat([
        "if command -v node >/dev/null 2>&1; then ENGINE=node; SCRIPT=\"$WORK/merge.js\"",
        "elif python3 -c 'import json' >/dev/null 2>&1; then ENGINE=python3; SCRIPT=\"$WORK/merge.py\"",
        "else stop \"Node.js or Python 3 is needed to edit the JSON file safely. Install Node.js from https://nodejs.org\"",
        "fi",
        "EXISTING=\"$(\"$ENGINE\" \"$SCRIPT\" list \"$TARGET\" 2>/dev/null)\" || stop \"Your config file is not valid JSON. Fix it first, then run this again.\"",
        "EXISTING=\"$(printf '%s' \"$EXISTING\" | tr -d '\\r')\""
      ]);
    } else {
      lines.push("cat > \"$WORK/toml.awk\" <<'AIW_AWK'");
      lines = lines.concat(AWK_TOML, ["AIW_AWK"]);
      lines = lines.concat([
        "LOCKED=\"\"",
        "if [ -f \"$TARGET\" ]; then",
        "  SCAN=\"$(LC_ALL=C AIW_IDS='' awk -v mode=list -f \"$WORK/toml.awk\" \"$TARGET\")\" || stop \"Could not read your config.toml.\"",
        "  printf '%s\\n' \"$SCAN\" | grep -qx broken && stop \"Your config.toml has an unclosed string or bracket. Fix it first, then run this again.\"",
        "  EXISTING=\"$(printf '%s\\n' \"$SCAN\" | sed -n 's/^found //p')\"",
        "  LOCKED=\"$(printf '%s\\n' \"$SCAN\" | sed -n 's/^locked //p')\"",
        "  printf '%s\\n' \"$LOCKED\" | grep -qxF '*' && stop \"Your config.toml defines mcp_servers on one line, which this script will not edit.\"",
        "fi"
      ]);
    }
    lines.push("");
    plan.included.forEach(function (p) { lines.push(shRequest(p)); });
    lines = lines.concat([
      "",
      "[ -z \"$IDS\" ] && { say \"Nothing to change.\"; exit 0; }",
      "say \"\"",
      "say \"Will add: $IDS\"",
      "yes_no \"Write these to your config now?\" || { say \"Cancelled. Nothing was changed.\"; exit 0; }",
      "export AIW_IDS=\"$IDS\"",
      "mkdir -p \"$(dirname \"$TARGET\")\" || stop \"Could not create the config folder.\""
    ]);
    if (!toml) {
      lines = lines.concat([
        "\"$ENGINE\" \"$SCRIPT\" merge \"$TARGET\" \"$WORK/entries.json\" \"$WORK/new\" || stop \"Merging failed.\"",
        "backup",
        "replace_target \"$WORK/new\""
      ]);
    } else {
      lines.push("toml_esc() { printf '%s' \"$1\" | tr -d '\\000-\\037' | sed -e 's/\\\\/\\\\\\\\/g' -e 's/\"/\\\\\"/g'; }");
      plan.included.forEach(function (p, i) {
        lines.push("block_" + i + "() {");
        p.toml.forEach(function (parts) {
          var fmt = "", args = [];
          parts.forEach(function (part) {
            if (typeof part === "string") fmt += part.replace(/\\/g, "\\\\").replace(/%/g, "%%");
            else { fmt += "%s"; args.push("\"$(toml_esc \"$V_" + part.v + "\")\""); }
          });
          lines.push("  printf " + shq(fmt + "\\n") + (args.length ? " " + args.join(" ") : ""));
        });
        lines.push("}");
      });
      lines.push(
        "if [ -f \"$TARGET\" ]; then",
        "  LC_ALL=C awk -v mode=keep -f \"$WORK/toml.awk\" \"$TARGET\" > \"$WORK/kept\" || stop \"Merging failed.\"",
        "else : > \"$WORK/kept\"; fi",
        "# drop trailing blank lines, then append the new blocks",
        "awk '{ l[NR] = $0 } /[^ \\t\\r]/ { last = NR } END { for (i = 1; i <= last; i++) print l[i] }' \"$WORK/kept\" > \"$WORK/new\"",
        "for id in $IDS; do",
        "  [ -s \"$WORK/new\" ] && printf '\\n' >> \"$WORK/new\"",
        "  case \"$id\" in"
      );
      plan.included.forEach(function (p, i) { lines.push("    " + shq(p.id) + ") block_" + i + " >> \"$WORK/new\" ;;"); });
      lines.push("  esac", "done", "backup", "replace_target \"$WORK/new\"");
    }
    lines = lines.concat([
      "say \"[OK] Added to $TARGET: $IDS\"",
      "for t in $(printf '%s\\n' $TOOLS | sort -u); do",
      "  command -v \"$t\" >/dev/null 2>&1 && continue",
      "  case \"$t\" in",
      "    npx) say \"[!] 'npx' was not found: install Node.js from https://nodejs.org\" ;;",
      "    uvx) say \"[!] 'uvx' was not found: install uv from https://docs.astral.sh/uv/\" ;;",
      "    docker) say \"[!] 'docker' was not found: install Docker from https://docs.docker.com/get-docker/\" ;;",
      "    *) say \"[!] '$t' was not found on this machine\" ;;",
      "  esac",
      "done",
      "[ -n \"$SIGNIN\" ] && say \"[i] May ask you to sign in in the browser on first use:$SIGNIN\"",
      "say \"[i] Keys you typed are stored as plain text in the config file and its backups. Do not share them.\"",
      "for name in $ENV_NAMES; do",
      "  say \"[!] Set $name before opening Codex. Codex reads the key from that variable.\"",
      "  say \"    Run:  export $name=YOUR_KEY   (add it to ~/.zshrc or ~/.bashrc), then start Codex from a new terminal.\"",
      "done",
      "say " + shq("[OK] Done. Restart " + c.name + ", then check with: " + c.verify),
      ""
    ]);
    return lines.join("\n");
  }

  var api = {
    CLIENTS: CLIENTS,
    configBlock: configBlock, installBlock: installBlock, manualBlock: manualBlock, WHY_AR: WHY_AR,
    installPlan: installPlan,
    isSecretName: isSecretName,
    resolveStdio: resolveStdio,
    generateJsonConfig: generateJsonConfig,
    generateCodexToml: generateCodexToml,
    generateCliCommands: generateCliCommands,
    windowsPs1: windowsPs1,
    windowsBat: windowsBat,
    macLinuxSh: shScript
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.AIWGen = api;
})(typeof window !== "undefined" ? window : this);
