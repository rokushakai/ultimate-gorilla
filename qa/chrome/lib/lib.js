// シナリオの共通部品
"use strict";
var C = require("./cdp"), fs = require("fs"), path = require("path"), boot = require("./boot"), E = require("./env");
var REPO = E.REPO;
var RES = [];
function ok(c, name, detail) { RES.push({ pass: !!c, name: name, detail: detail }); console.log((c ? "  ok   " : "  FAIL ") + name + (detail !== undefined ? "  " + JSON.stringify(detail).slice(0, 600) : "")); return !!c; }
async function start(o) {
  o = o || {};
  var port = o.http || 8765, srv = await C.serve(o.root || REPO, port), B = await C.launch({ port: o.cdp || 9472 });
  var base = "http://" + (process.env.UG_HOST || "127.0.0.1") + ":" + port + "/";
  await B.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: o.dl || E.out("dl"), eventsEnabled: true });
  await boot.openDaw(B, base, !!o.mobile);
  var r = await boot.toDaw(B);
  if (r !== "ok") { throw new Error("DAW did not open: " + r); }
  await B.ev(fs.readFileSync(path.join(__dirname, "page.js"), "utf8"));
  B.base = base; B.srv = srv;
  return B;
}
async function stop(B) { try { B.close(); } catch (e) {} try { B.srv.close(); } catch (e2) {} }
// AudioContext の時刻 t まで待つ（少し前で返す）
async function until(B, t, early) { var n; for (;;) { n = await B.ev("__qa.now()"); if (n >= t - (early || 0.015)) { return n; } await C.sleep(Math.max(2, Math.min(50, (t - n - (early || 0.015)) * 1000 - 8))); } }
async function waitRec(B, st, ms) { var t = Date.now(); for (;;) { var s = await B.ev("JSON.stringify(UGDawPlay.rec() ? {s: UGDawPlay.rec().state, t0: UGDawPlay.rec().t0, L: UGDawPlay.rec().L, tEnd: UGDawPlay.rec().tEnd} : null)"); s = JSON.parse(s); if ((st === null && !s) || (s && s.s === st)) { return s; } if (Date.now() - t > (ms || 20000)) { return { timeout: true, last: s }; } await C.sleep(15); } }
// 弦をこする（ダウン ＝ 左 → 右）
async function strum(B, dir, steps) {
  var p = await B.pos(".dpl-pad"), x0 = p.x - p.w * 0.47, x1 = p.x + p.w * 0.47, y = p.y, n = steps || 6, i;
  if (dir === "up") { var tt = x0; x0 = x1; x1 = tt; }
  await B.touch("touchStart", [{ x: x0, y: y }]);
  for (i = 1; i <= n; i++) { await B.touch("touchMove", [{ x: x0 + (x1 - x0) * i / n, y: y }]); }
  await B.touch("touchEnd", []);
}
async function mstrum(B, dir, steps) {
  var p = await B.pos(".dpl-pad"), x0 = p.x - p.w * 0.47, x1 = p.x + p.w * 0.47, y = p.y, n = steps || 6, i;
  if (dir === "up") { var tt = x0; x0 = x1; x1 = tt; }
  await B.mouse("mouseMoved", x0, y); await B.mouse("mousePressed", x0, y);
  for (i = 1; i <= n; i++) { await B.mouse("mouseMoved", x0 + (x1 - x0) * i / n, y); }
  await B.mouse("mouseReleased", x1, y);
}
function summary() { var f = RES.filter(function (r) { return !r.pass; }); return { pass: RES.length - f.length, fail: f.length, fails: f }; }
module.exports = { C: C, ok: ok, start: start, stop: stop, until: until, waitRec: waitRec, strum: strum, mstrum: mstrum, summary: summary, RES: RES, REPO: REPO };
