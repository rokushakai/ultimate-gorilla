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
  return new Promise(function (r) { srv.listen(port, "127.0.0.1", function () { r(srv); }); });
}

async function launch(o) {
  o = o || {};
  // プロフィール: 台本が渡したもの（保存の互換テストは同じプロフィールで起動しなおす）はそのまま。渡さないときは、この実行の profiles/ に作り、閉じたら消す
  var port = o.port || 9470, own = !o.profile, prof = o.profile || E.profile("cdp");
  var args = ["--headless=new", "--disable-gpu", "--autoplay-policy=no-user-gesture-required", "--allow-file-access-from-files", "--remote-debugging-port=" + port, "--user-data-dir=" + prof, "--no-first-run", "--no-default-browser-check", "--enable-precise-memory-info", "--js-flags=--expose-gc", "--host-resolver-rules=MAP ug.test 127.0.0.1", "--window-size=" + (o.w || 1440) + "," + (o.h || 900)].concat(extraArgs(), ["about:blank"]);
  var ch = cp.spawn(CHROME, args, { stdio: "ignore" }), gone = false;
  ch.on("exit", function () { gone = true; if (own && E.ownProfile(prof)) { try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {} } });
  // 台本が close せずに終わっても Chrome を残さない（プロフィールの残りは run.js が片付ける）
  process.on("exit", function () { if (!gone) { try { ch.kill("SIGKILL"); } catch (e) {} } if (own && E.ownProfile(prof)) { try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e2) {} } });
  var list, i;
  for (i = 0; i < 80; i++) { if (gone) { throw new Error("Chrome exited at start: " + CHROME + " " + extraArgs().join(" ")); } try { list = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json(); if (list.some(function (t) { return t.type === "page"; })) { break; } } catch (e) {} await sleep(250); }
  var page = list.filter(function (t) { return t.type === "page"; })[0], ws = new WebSocket(page.webSocketDebuggerUrl), id = 0, wait = {}, log = [];
  await new Promise(function (r) { ws.onopen = r; });
  ws.onmessage = function (m) {
    var d = JSON.parse(m.data);
    if (d.id && wait[d.id]) { wait[d.id](d); delete wait[d.id]; return; }
    if (d.method === "Runtime.exceptionThrown") { var ed = d.params.exceptionDetails; log.push({ k: "EXC", t: (ed.exception ? ed.exception.description : ed.text).split("\n").slice(0, 3).join(" | ") }); }
    if (d.method === "Runtime.consoleAPICalled" && (d.params.type === "error" || d.params.type === "warning" || d.params.type === "assert")) { log.push({ k: d.params.type, t: d.params.args.map(function (a) { return a.value !== undefined ? String(a.value) : a.description; }).join(" ").slice(0, 300) }); }
    if (d.method === "Log.entryAdded" && (d.params.entry.level === "error" || d.params.entry.level === "warning")) { log.push({ k: "LOG-" + d.params.entry.level, t: d.params.entry.text.slice(0, 300) + " " + (d.params.entry.url || "") }); }
  };
  function send(method, params) { return new Promise(function (r) { var k = ++id; wait[k] = r; ws.send(JSON.stringify({ id: k, method: method, params: params || {} })); }); }
  await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable"); await send("Performance.enable");
  var B = {
    send: send, log: log, sleep: sleep,
    close: function () { try { ws.close(); } catch (e) {} try { ch.kill(); } catch (e2) {} },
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
    mouse: function (type, x, y, btn) { return send("Input.dispatchMouseEvent", { type: type, x: x, y: y, button: btn || "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "mouse" }); },
    click: async function (sel) { var p = await B.pos(sel); if (!p) { throw new Error("no element " + sel); } await B.mouse("mouseMoved", p.x, p.y); await B.mouse("mousePressed", p.x, p.y); await sleep(20); await B.mouse("mouseReleased", p.x, p.y); await sleep(60); return p; },
    shot: async function (file) { var r = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(file, Buffer.from(r.result.data, "base64")); return file; },
    heap: async function (gc) { if (gc) { await send("HeapProfiler.collectGarbage"); } var r = await send("Runtime.getHeapUsage"); return Math.round(r.result.usedSize / 1024 / 1024 * 10) / 10; },
    errs: function () { return log.filter(function (l) { return l.k === "EXC" || l.k === "error" || l.k === "LOG-error"; }); }
  };
  return B;
}
module.exports = { launch: launch, serve: serve, sleep: sleep, CHROME: CHROME, extraArgs: extraArgs };
