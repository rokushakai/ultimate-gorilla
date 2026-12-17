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
// 後片付け: Chrome を閉じる（Browser.close → 必要なときだけ SIGTERM・SIGKILL）→ HTTP サーバーを止める。失敗があったらコンソールの記録を診断に残す
async function stop(B) {
  var r = null;
  if (RES.some(function (x) { return !x.pass; }) && B && B.log && B.log.length) { C.diag("console-at-stop", B.log); }
  try { r = await B.close(); } catch (e) { r = { err: e.message }; }
  try { await C.closeServer(B.srv); } catch (e2) {}
  return r;
}
// 台本の終了コード: 失敗が 1 つでもある・1 件も確かめていない → 1（run.js も件数と終了コードの両方で判定する）
function exitCode() { var f = RES.filter(function (r) { return !r.pass; }).length; return f || !RES.length ? 1 : 0; }
// 失敗したときの状態（録音・再生・画面）。待つ処理の時間切れのログに使う
async function snap(B) {
  try {
    return JSON.parse(await B.ev("(function(){var o={}; try{var r=window.UGDawPlay&&UGDawPlay.rec(); o.rec=r?{state:r.state,t0:r.t0,tEnd:r.tEnd,mode:r.mode}:null;}catch(e){o.recErr=String(e);} try{o.ac=window.__qa?__qa.now():null;}catch(e){} try{o.playing=UGDaw.isPlaying(); o.view=UGDaw.state().view;}catch(e){o.dawErr=String(e);} try{var u=UGDawPlay.ui(); o.ui={inst:u.inst,mode:u.mode,last:u.last?u.last.cid:'',held:Object.keys(u.held||{}).length,msg:String(u.msg||'').replace(/<[^>]*>/g,'').slice(0,200)};}catch(e){} try{o.tab=window.UGXmas?UGXmas.ui.tab:'';}catch(e){} o.modals=[].map.call(document.querySelectorAll('.modal:not(.hidden)'),function(m){return m.id;}); o.hidden=document.hidden; return JSON.stringify(o);})()"));
  } catch (e) { return { snapErr: e.message }; }
}
// 待つ処理の時間切れ: 状態をログと診断ファイルに残して Error を返す（呼び出し元は throw する）
async function waitFail(B, what, extra) {
  var s = await snap(B), d = { what: what, extra: extra, state: s }, f = C.diag("wait-timeout", d);
  console.log("  WAIT-TIMEOUT " + what + "  " + JSON.stringify({ extra: extra, state: s }).slice(0, 700) + "  (" + f + ")");
  var e = new Error("WAIT-TIMEOUT " + what + " | " + JSON.stringify(s).slice(0, 300)); e.snap = s; return e;
}
// AudioContext の時刻 t まで待つ（少し前で返す）
//   上限: o.ms（既定 ＝ 目標までの時間 ＋ 5 秒）。時計が o.stallMs（既定 3 秒）進まない・t が数でない ときも失敗（以前は止まったまま待ちつづけた）
async function until(B, t, early, o) {
  o = o || {}; early = early || 0.015;
  if (typeof t !== "number" || !isFinite(t)) { throw await waitFail(B, "until: the target time is not a number (" + t + ")"); }
  var n = await B.ev("__qa.now()"), w0 = Date.now(), lim = o.ms || Math.max(0, (t - n) * 1000) + 5000, last = n, moved = Date.now();
  for (;;) {
    if (n >= t - early) { return n; }
    if (n !== last) { last = n; moved = Date.now(); }
    if (Date.now() - moved > (o.stallMs || 3000)) { throw await waitFail(B, "until: the AudioContext clock is not advancing (" + n + ", target " + t + ")"); }
    if (Date.now() - w0 > lim) { throw await waitFail(B, "until: timed out after " + lim + " ms (now " + n + ", target " + t + ")"); }
    await C.sleep(Math.max(2, Math.min(50, (t - n - early) * 1000 - 8)));
    n = await B.ev("__qa.now()");
  }
}
// 録音の状態を待つ（st: "count"・"rec"・null ＝ 終わった）。上限 ms（既定 20 秒）
//   時間切れは失敗（例外・状態をログに残す）。o.soft のときだけ { timeout: true, last, snap } を返す（呼び出し元が自分で ok() にする所）
async function waitRec(B, st, ms, o) {
  var t = Date.now(), lim = ms || 20000;
  for (;;) {
    var s = JSON.parse(await B.ev("JSON.stringify(UGDawPlay.rec() ? {s: UGDawPlay.rec().state, t0: UGDawPlay.rec().t0, L: UGDawPlay.rec().L, tEnd: UGDawPlay.rec().tEnd} : null)"));
    if ((st === null && !s) || (s && s.s === st)) { return s; }
    if (Date.now() - t > lim) {
      var what = "waitRec: wanted " + (st === null ? "recording ended" : "state '" + st + "'") + " within " + lim + " ms, last " + JSON.stringify(s);
      if (o && o.soft) { var sn = await snap(B); console.log("  WAIT-TIMEOUT " + what + "  " + JSON.stringify(sn).slice(0, 500)); C.diag("wait-timeout", { what: what, state: sn }); return { timeout: true, last: s, snap: sn, ms: Date.now() - t }; }
      throw await waitFail(B, what);
    }
    await C.sleep(15);
  }
}
// 画面やクリップの状態を待つ: 式 expr が真になるまで（上限 o.ms・既定 3 秒）。返す { v, ms }。時間切れは失敗（o.soft なら { timeout: true, ms, snap }）
async function waitFor(B, expr, o) {
  o = o || {}; var t = Date.now(), lim = o.ms || 3000, v;
  for (;;) {
    v = await B.ev(expr);
    if (v) { return { v: v, ms: Date.now() - t }; }
    if (Date.now() - t > lim) {
      var what = "waitFor " + (o.label || expr.slice(0, 120)) + " within " + lim + " ms";
      if (o.soft) { var sn = await snap(B); console.log("  WAIT-TIMEOUT " + what + "  " + JSON.stringify(sn).slice(0, 500)); C.diag("wait-timeout", { what: what, state: sn }); return { timeout: true, ms: Date.now() - t, snap: sn }; }
      throw await waitFail(B, what);
    }
    await C.sleep(o.every || 25);
  }
}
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
module.exports = { C: C, ok: ok, start: start, stop: stop, until: until, waitRec: waitRec, waitFor: waitFor, snap: snap, exitCode: exitCode, strum: strum, mstrum: mstrum, summary: summary, RES: RES, REPO: REPO };
