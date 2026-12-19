// QA 用の小さな CDP ドライバー（Chrome を headless で動かす・リポジトリは読むだけ）
"use strict";
var cp = require("child_process"), os = require("os"), path = require("path"), fs = require("fs"), http = require("http"), E = require("./env");
// Chrome の場所: CHROME → Mac のいつもの場所 → PATH の google-chrome／chromium → Playwright の Chromium
function findChrome() {
  if (process.env.CHROME) { return process.env.CHROME; }
  var c = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"], i, d;
  (process.env.PATH || "").split(path.delimiter).forEach(function (p) { ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"].forEach(function (n) { c.push(path.join(p, n)); }); });
  d = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(os.homedir(), ".cache", "ms-playwright");
  try { fs.readdirSync(d).filter(function (n) { return /^chromium-\d+$/.test(n); }).sort().reverse().forEach(function (n) { c.push(path.join(d, n, "chrome-linux64", "chrome")); c.push(path.join(d, n, "chrome-linux", "chrome")); }); } catch (e) {}
  for (i = 0; i < c.length; i++) { try { if (fs.statSync(c[i]).isFile()) { return c[i]; } } catch (e2) {} }
  throw new Error("Chrome not found: set CHROME to the Chrome/Chromium binary");
}
var CHROME = findChrome();
// 足す引数: UG_CHROME_ARGS（空白で区切る）。Linux では /dev/shm が小さいコンテナー向けの引数を足し、root で動くときは --no-sandbox を足す
function extraArgs() {
  var a = (process.env.UG_CHROME_ARGS || "").split(/\s+/).filter(Boolean);
  if (process.platform === "linux") { a.push("--disable-dev-shm-usage"); if (process.getuid && process.getuid() === 0 && a.indexOf("--no-sandbox") < 0) { a.push("--no-sandbox"); } }
  return a;
}
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

// 読むだけの静的サーバー（localhost）
function serve(root, port) {
  var types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wav": "audio/wav", ".webp": "image/webp", ".jpg": "image/jpeg", ".ico": "image/x-icon" };
  var srv = http.createServer(function (req, res) {
    var u = decodeURIComponent(req.url.split("?")[0]); if (u.slice(-1) === "/") { u += "index.html"; }
    var f = path.join(root, path.normalize(u).replace(/^(\.\.[\/\\])+/, ""));
    if (f.indexOf(root) !== 0) { res.writeHead(403); res.end(); return; }
    fs.readFile(f, function (e, b) { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" }); res.end(b); });
  });
  // 港がふさがっているときは、待ちつづけずに失敗にする（以前は listen のエラーで止まったままになった）
  return new Promise(function (r, j) { srv.once("error", function (e) { j(new Error("HTTP port " + port + ": " + e.message)); }); srv.listen(port, "127.0.0.1", function () { r(srv); }); });
}
// HTTP サーバーを止める（残った接続も切って、閉じ終わるまで待つ・上限 2 秒）
function closeServer(srv) {
  return new Promise(function (r) {
    if (!srv || typeof srv.close !== "function") { r(false); return; }
    var done = false, fin = function () { if (!done) { done = true; r(true); } };
    try { srv.close(fin); } catch (e) { fin(); }
    if (typeof srv.closeAllConnections === "function") { try { srv.closeAllConnections(); } catch (e2) {} } else { fin(); }
    setTimeout(fin, 2000);
  });
}
// その港で CDP がもう応答しているか（ほかの Chrome につながないため）
async function cdpBusy(port) { try { await fetch("http://127.0.0.1:" + port + "/json/version", { signal: AbortSignal.timeout(400) }); return true; } catch (e) { return false; } }
// 台本の名前（診断のファイル名に使う）
function scriptTag() { return (path.basename(process.argv[1] || "qa", ".js") + "-" + (process.argv.slice(2).join("-") || "") + (process.env.PC ? "-pc" : "")).replace(/[^A-Za-z0-9._-]/g, "_").replace(/-+$/, ""); }
// 診断を JSON で残す（<RUNDIR>/out/diag/）。失敗の調べに使う
function diag(name, obj) {
  try { var f = path.join(E.out("diag"), scriptTag() + "-" + String(name).replace(/[^A-Za-z0-9._-]/g, "_") + "-" + Date.now() + ".json"); fs.writeFileSync(f, JSON.stringify(obj, null, 1)); return f; } catch (e) { return "diag write failed: " + e.message; }
}
function note(msg) { try { fs.writeSync(2, "[cdp " + scriptTag() + "] " + msg + "\n"); } catch (e) {} }

// ページに入れるイベントの観測（window.__qaObs）。押す要素に印をつけて、届いたイベントの順・時刻・要素が入れかわったかを記録する
//   arm(sel, x, y): 印をつける・押す前の状態（位置・見えているか・その点で一番上の要素）を返す
//   peek(): いままでの記録　disarm(): 記録を止めて全部返す
var OBS_SRC = "(" + function () {
  if (window.__qaObs) { return; }
  var O = window.__qaObs = { on: false, ev: [], el: null, t0: 0, removedAt: null, muts: 0, mo: null };
  function ac() { try { var h = window.UGDaw && window.UGDaw.playp && window.UGDaw.playp.host, a = h && h.ac && h.ac(); return a ? a.currentTime : null; } catch (e) { return null; } }
  function desc(t) {
    if (!t) { return "null"; } if (t === window) { return "window"; } if (t === document) { return "document"; } if (!t.getAttribute) { return String(t.nodeName); }
    var s = t.nodeName.toLowerCase(), a = t.getAttribute("data-pl") || t.getAttribute("data-k") || t.getAttribute("data-dr") || t.getAttribute("data-ar") || t.getAttribute("data-flow");
    return a ? s + "[" + a + "]" : (typeof t.className === "string" && t.className ? s + "." + t.className.split(" ")[0] : s);
  }
  function onEl(t) { var m = O.el; return !!(m && t && (t === m || (m.contains && t.nodeType === 1 && m.contains(t)))); }
  function rec(ev, phase) {
    if (!O.on) { return; }
    var pn = performance.now(), a = ac(), lag = (pn - ev.timeStamp) / 1000, t = ev.target;
    O.ev.push({ type: ev.type, ph: phase, t: Math.round((pn - O.t0) * 10) / 10, ts: Math.round((ev.timeStamp - O.t0) * 10) / 10, ac: a, evT: a === null ? null : a - Math.min(0.05, lag >= 0 && lag < 1 ? lag : 0), tgt: desc(t), conn: !!(t && t.isConnected), onEl: onEl(t), trusted: ev.isTrusted, pid: ev.pointerId, dp: ev.defaultPrevented });
  }
  ["pointerdown", "pointerup", "pointercancel", "touchstart", "touchend", "touchcancel", "mousedown", "mouseup", "click"].forEach(function (type) {
    window.addEventListener(type, function (ev) { rec(ev, "cap"); }, true);
    // 泡の段階（アプリの処理のあと）: preventDefault されたか
    if (type !== "click") { window.addEventListener(type, function (ev) { if (O.on && ev.defaultPrevented) { rec(ev, "bub"); } }, false); }
  });
  O.arm = function (sel, x, y) {
    var el = document.querySelector(sel), r, cs, hit;
    O.ev = []; O.removedAt = null; O.muts = 0; O.el = el; O.t0 = performance.now(); O.on = true;
    if (O.mo) { O.mo.disconnect(); }
    O.mo = new MutationObserver(function (ms) { O.muts += ms.length; if (O.el && !O.el.isConnected && O.removedAt === null) { O.removedAt = Math.round((performance.now() - O.t0) * 10) / 10; } });
    O.mo.observe(document.documentElement, { childList: true, subtree: true });
    if (!el) { return { found: false }; }
    r = el.getBoundingClientRect(); cs = getComputedStyle(el); hit = (x === null || x === undefined) ? null : document.elementFromPoint(x, y);
    return { found: true, tgt: desc(el), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], vw: [innerWidth, innerHeight], display: cs.display, visibility: cs.visibility, opacity: cs.opacity, pe: cs.pointerEvents, ta: cs.touchAction, disabled: !!el.disabled, hit: desc(hit), hitIsEl: !!(hit && (hit === el || el.contains(hit))), ac: ac() };
  };
  O.peek = function () { function first(tp) { return O.ev.filter(function (e) { return e.type === tp && e.ph === "cap"; })[0] || null; } return { n: O.ev.length, click: first("click"), down: first("pointerdown"), up: first("pointerup") || first("pointercancel"), removedAt: O.removedAt, ac: ac() }; };
  O.disarm = function () {
    O.on = false; if (O.mo) { O.mo.disconnect(); O.mo = null; }
    var el = O.el, c = O.ev.filter(function (e) { return e.type === "click" && e.ph === "cap"; })[0] || null;
    O.el = null;
    return { ev: O.ev, click: c, clickOnEl: !!(c && c.onEl), removedAt: O.removedAt, muts: O.muts, connNow: !!(el && el.isConnected), order: O.ev.filter(function (e) { return e.ph === "cap"; }).map(function (e) { return e.type + (e.onEl ? "" : "(other)") + (e.conn ? "" : "(detached)"); }).join(" > "), ac: ac() };
  };
} + ")()";

async function launch(o) {
  o = o || {};
  // プロフィール: 台本が渡したもの（保存の互換テストは同じプロフィールで起動しなおす）はそのまま。渡さないときは、この実行の profiles/ に作り、閉じたら消す
  var port = o.port || 9470, own = !o.profile, prof = o.profile || E.profile("cdp");
  // その港にもう別の Chrome がいたら、少し待つ（前の台本の Chrome が閉じるところ）。それでもいたら、つながずに止める
  var w;
  for (w = 0; w < 50 && await cdpBusy(port); w++) { await sleep(100); }
  if (await cdpBusy(port)) { throw new Error("CDP port " + port + " is already in use by another Chrome — not connecting to it"); }
  var args = ["--headless=new", "--disable-gpu", "--autoplay-policy=no-user-gesture-required", "--allow-file-access-from-files", "--remote-debugging-port=" + port, "--user-data-dir=" + prof, "--no-first-run", "--no-default-browser-check", "--enable-precise-memory-info", "--js-flags=--expose-gc", "--host-resolver-rules=MAP ug.test 127.0.0.1", "--window-size=" + (o.w || 1440) + "," + (o.h || 900)].concat(extraArgs(), ["about:blank"]);
  // Chrome の stderr はファイルに残す（<RUNDIR>/out/chrome-logs/）。ふつうに閉じたら消し、異常に終わったときだけ残す
  var log = [];
  var clog = path.join(E.out("chrome-logs"), scriptTag() + "-" + port + "-" + process.pid + "-" + Date.now() + ".txt"), cfd = fs.openSync(clog, "w");
  var ch = cp.spawn(CHROME, args, { stdio: ["ignore", "ignore", cfd] }), gone = false, closing = null, exitInfo = null, keepLog = false;
  try { fs.closeSync(cfd); } catch (e0) {}
  function dropProfile() { if (own && E.ownProfile(prof)) { try { fs.rmSync(prof, { recursive: true, force: true }); return !fs.existsSync(prof); } catch (e) { return false; } } return null; }
  ch.on("exit", function (code, sig) {
    gone = true; exitInfo = { code: code, signal: sig };
    // 閉じる操作の前に Chrome が終わった ＝ 異常（ログを残す）
    if (!closing) { keepLog = true; log.push({ k: "CHROME-EXIT", t: "Chrome exited unexpectedly (code " + code + ", signal " + sig + ") — log " + clog }); note("Chrome exited unexpectedly (code " + code + ", signal " + sig + "), log kept: " + clog); }
    dropProfile();
  });
  // 台本が close せずに終わっても Chrome を残さない（最後の手段 SIGKILL。プロフィールの残りは run.js が片付ける）
  process.on("exit", function () { if (!gone) { note("Chrome pid " + ch.pid + " still running at exit → SIGKILL (the script did not close it)"); try { ch.kill("SIGKILL"); } catch (e) {} } dropProfile(); });
  function waitGone(ms) { var t = Date.now(); return new Promise(function (r) { (function chk() { if (gone) { r(true); } else if (Date.now() - t > ms) { r(false); } else { setTimeout(chk, 50); } })(); }); }
  var list, i;
  for (i = 0; i < 80; i++) { if (gone) { throw new Error("Chrome exited at start: " + CHROME + " " + extraArgs().join(" ") + " — log " + clog); } try { list = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json(); if (list.some(function (t) { return t.type === "page"; })) { break; } } catch (e) {} await sleep(250); }
  if (!list || !list.some(function (t) { return t.type === "page"; })) { closing = Promise.resolve(); keepLog = true; try { ch.kill("SIGKILL"); } catch (e) {} throw new Error("Chrome did not open a page on port " + port + " in 20 s — log " + clog); }
  var page = list.filter(function (t) { return t.type === "page"; })[0], ws = new WebSocket(page.webSocketDebuggerUrl), id = 0, wait = {}, lis = {};
  await new Promise(function (r) { ws.onopen = r; });
  ws.onmessage = function (m) {
    var d = JSON.parse(m.data);
    if (d.id && wait[d.id]) { wait[d.id](d); delete wait[d.id]; return; }
    if (d.method && lis[d.method]) { lis[d.method].slice().forEach(function (f) { try { f(d.params); } catch (e) {} }); }
    if (d.method === "Runtime.exceptionThrown") { var ed = d.params.exceptionDetails; log.push({ k: "EXC", t: (ed.exception ? ed.exception.description : ed.text).split("\n").slice(0, 3).join(" | ") }); }
    if (d.method === "Runtime.consoleAPICalled" && (d.params.type === "error" || d.params.type === "warning" || d.params.type === "assert")) { log.push({ k: d.params.type, t: d.params.args.map(function (a) { return a.value !== undefined ? String(a.value) : a.description; }).join(" ").slice(0, 300) }); }
    if (d.method === "Log.entryAdded" && (d.params.entry.level === "error" || d.params.entry.level === "warning")) { log.push({ k: "LOG-" + d.params.entry.level, t: d.params.entry.text.slice(0, 300) + " " + (d.params.entry.url || "") }); }
  };
  function send(method, params) { return new Promise(function (r) { var k = ++id; wait[k] = r; ws.send(JSON.stringify({ id: k, method: method, params: params || {} })); }); }
  await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable"); await send("Performance.enable");
  var B = {
    send: send, log: log, sleep: sleep,
    // 閉じる: CDP の Browser.close → 終わるのを待つ → 終わらなければ SIGTERM → SIGKILL（自分が起動した Chrome だけ）→ プロフィールを消す
    //   すぐに閉じはじめる（await しない呼び出しでも以前と同じく閉じる）。Promise は { how, ms, exit, profileRemoved } を返す
    close: function () {
      if (closing) { return closing; }
      var t = Date.now(), how = gone ? "already-exited" : "Browser.close";
      closing = (async function () {
        if (!gone) {
          try { await Promise.race([send("Browser.close"), sleep(2000)]); } catch (e) {}
          if (!(await waitGone(4000))) { how = "SIGTERM"; try { ch.kill("SIGTERM"); } catch (e2) {} if (!(await waitGone(3000))) { how = "SIGKILL"; try { ch.kill("SIGKILL"); } catch (e3) {} await waitGone(3000); } }
        }
        try { ws.close(); } catch (e4) {}
        var res = { how: how, ms: Date.now() - t, exit: exitInfo, exited: gone, profileRemoved: dropProfile() };
        if (how === "SIGTERM" || how === "SIGKILL" || !gone) { keepLog = true; note("Chrome close needed " + how + " (" + JSON.stringify(res) + "), log kept: " + clog); }
        if (!keepLog) { try { fs.rmSync(clog, { force: true }); } catch (e5) {} }
        return res;
      })();
      return closing;
    },
    // 式を評価（Promise は待つ）。エラーは投げる
    ev: async function (expr) {
      var r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.error) { throw new Error("CDP " + JSON.stringify(r.error)); }
      if (r.result.exceptionDetails) { var ed = r.result.exceptionDetails; throw new Error("PAGE " + (ed.exception ? ed.exception.description : ed.text).split("\n").slice(0, 4).join(" | ")); }
      return r.result.result.value;
    },
    // 関数を文字列にしてページで呼ぶ: B.fn(function (a, b) {...}, a, b)
    fn: function (f) { var a = Array.prototype.slice.call(arguments, 1); return B.ev("(" + f.toString() + ").apply(null, " + JSON.stringify(a) + ")"); },
    nav: async function (url, ms) { await send("Page.navigate", { url: url }); await sleep(ms || 4000); },
    mobile: async function () {
      await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
      await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      await send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", platform: "iPhone" });
    },
    desktop: async function () {
      await send("Emulation.setTouchEmulationEnabled", { enabled: false });
      await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await send("Emulation.setUserAgentOverride", { userAgent: "" });
    },
    // 要素の中心（または割合の位置）の画面座標
    pos: function (sel, fx, fy) { return B.fn(function (sel, fx, fy) { var e = typeof sel === "string" ? document.querySelector(sel) : null; if (!e) { return null; } e.scrollIntoView({ block: "center" }); var r = e.getBoundingClientRect(); return { x: r.left + r.width * (fx === null ? 0.5 : fx), y: r.top + r.height * (fy === null ? 0.5 : fy), w: r.width, h: r.height }; }, sel, fx === undefined ? null : fx, fy === undefined ? null : fy); },
    touch: function (type, pts) { return send("Input.dispatchTouchEvent", { type: type, touchPoints: pts.map(function (p, i) { return { x: p.x, y: p.y, id: p.id === undefined ? i : p.id, radiusX: 4, radiusY: 4, force: 1 }; }) }); },
    tap: async function (sel, fx, fy) { var p = await B.pos(sel, fx, fy); if (!p) { throw new Error("no element " + sel); } await B.touch("touchStart", [p]); await sleep(30); await B.touch("touchEnd", []); await sleep(60); return p; },
    // イベントの観測（ページに __qaObs を入れる・読みこみなおしたら入れなおす）
    obsArm: async function (sel, x, y) { await B.ev(OBS_SRC); return B.fn(function (sel, x, y) { return window.__qaObs.arm(sel, x, y); }, sel, x === undefined ? null : x, y === undefined ? null : y); },
    obsPeek: function () { return B.ev("JSON.stringify(window.__qaObs ? window.__qaObs.peek() : null)").then(JSON.parse); },
    obsDisarm: function () { return B.ev("JSON.stringify(window.__qaObs ? window.__qaObs.disarm() : null)").then(JSON.parse); },
    // 観測つきのタップ: 押す前の位置・見えているか・その点の要素 → touchStart/End（B.tap と同じ間合い）→ click が届くのを待つ（上限 clickMs・やりなおさない）
    //   返す: { clicked, clickOnEl, order（届いた順）, removedAt（押しているあいだに要素が消えた時刻）, pre, ev, node（CDP の送信と応答の ms） }
    //   click が届かなかったら診断を out/diag に書く（成功にはしない・DOM の click() で代わりに押さない）
    tapObs: async function (sel, o) {
      o = o || {};
      var p = await B.pos(sel, o.fx, o.fy); if (!p) { throw new Error("no element " + sel); }
      var pre = await B.obsArm(sel, p.x, p.y), n = process.hrtime.bigint(), ms = function () { return Number(process.hrtime.bigint() - n) / 1e6; }, nd = {};
      nd.startSend = 0; await B.touch("touchStart", [p]); nd.startAck = ms(); await sleep(30); nd.endSend = ms(); await B.touch("touchEnd", []); nd.endAck = ms();
      var t = Date.now(), pk;
      for (;;) { pk = await B.obsPeek(); if ((pk && pk.click) || Date.now() - t > (o.clickMs || 800)) { break; } await sleep(20); }
      var rep = await B.obsDisarm() || {};
      rep.sel = sel; rep.label = o.label || sel; rep.pos = p; rep.pre = pre; rep.node = nd; rep.clicked = !!rep.click; rep.waitedMs = Date.now() - t;
      if (!rep.clicked) { rep.diag = diag("noclick-" + (o.label || "tap"), rep); note("tap " + sel + ": click did not fire — order " + rep.order + " — " + rep.diag); }
      return rep;
    },
    diag: diag,
    // CDP のイベントを受ける（Tracing など）
    on: function (method, f) { (lis[method] = lis[method] || []).push(f); return function () { lis[method] = (lis[method] || []).filter(function (g) { return g !== f; }); }; },
    // ジェスチャーのトレース（診断用）: Chrome の中で作られた GestureFlingStart・GestureFlingCancel・タップの抑止などを記録する
    //   gtStart() → 操作 → gtStop() が { names: {名前: 数}, ev: [{n, ts(ms), d}] } を返す。テストの判定は変えない（観測だけ）
    gtStart: async function () {
      var buf = []; B._gt = { buf: buf, off: B.on("Tracing.dataCollected", function (p) { Array.prototype.push.apply(buf, p.value || []); }) };
      var r = await send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { recordMode: "recordAsMuchAsPossible", includedCategories: ["input", "latencyInfo", "benchmark", "disabled-by-default-input"] } });
      if (r.error) { B._gt.off(); B._gt = null; return { err: r.error.message }; }
      return { ok: true };
    },
    gtStop: async function () {
      var g = B._gt; if (!g) { return null; }
      var done = new Promise(function (res) { var off = B.on("Tracing.tracingComplete", function () { off(); res(); }); });
      await send("Tracing.end"); await Promise.race([done, sleep(5000)]); g.off(); B._gt = null;
      var re = /Fling|GestureTap|TapSuppress|TapDown|TapCancel|ShowPress|GestureScroll|TouchEvent|Gesture/i, names = {}, ev = [];
      g.buf.forEach(function (e) {
        var s = e.name + " " + JSON.stringify(e.args || {}); if (!re.test(s)) { return; }
        var k = e.name + (e.args && e.args.data && e.args.data.type ? ":" + e.args.data.type : "") + (e.args && e.args.type ? ":" + e.args.type : "");
        names[k] = (names[k] || 0) + 1; ev.push({ n: k, ts: Math.round(e.ts / 100) / 10, ph: e.ph, d: e.dur ? Math.round(e.dur / 100) / 10 : undefined, a: JSON.stringify(e.args || {}).slice(0, 200) });
      });
      // gs: ブラウザーが振り分けたジェスチャーの数（GestureFlingStart など）・sup: タップの抑止の記録・tl: 時刻（最初のジェスチャーから ms）
      var gs = {}, sup = {}, tl = [], t0 = null;
      ev.forEach(function (e) {
        var m = /DispatchTouchscreenGestureEvent:(\w+)/.exec(e.n); if (/Suppress/i.test(e.n)) { sup[e.n] = (sup[e.n] || 0) + 1; }
        if (!m) { return; } gs[m[1]] = (gs[m[1]] || 0) + 1; if (t0 === null) { t0 = e.ts; }
        if (!/ScrollUpdate/.test(m[1])) { tl.push(m[1].replace("Gesture", "") + "@" + Math.round(e.ts - t0)); }
      });
      return { gs: gs, sup: sup, tl: tl.join(" "), names: names, ev: ev, total: g.buf.length };
    },
    mouse: function (type, x, y, btn) { return send("Input.dispatchMouseEvent", { type: type, x: x, y: y, button: btn || "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "mouse" }); },
    click: async function (sel) { var p = await B.pos(sel); if (!p) { throw new Error("no element " + sel); } await B.mouse("mouseMoved", p.x, p.y); await B.mouse("mousePressed", p.x, p.y); await sleep(20); await B.mouse("mouseReleased", p.x, p.y); await sleep(60); return p; },
    shot: async function (file) { var r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(file, Buffer.from(r.result.data, "base64")); return file; },
    heap: async function (gc) { if (gc) { await send("HeapProfiler.collectGarbage"); } var r = await send("Runtime.getHeapUsage"); return Math.round(r.result.usedSize / 1024 / 1024 * 10) / 10; },
    errs: function () { return log.filter(function (l) { return l.k === "EXC" || l.k === "error" || l.k === "LOG-error"; }); }
  };
  return B;
}
module.exports = { launch: launch, serve: serve, closeServer: closeServer, sleep: sleep, CHROME: CHROME, extraArgs: extraArgs, diag: diag, note: note, scriptTag: scriptTag };
