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
function exitCode() { var f = RES.filter(function (r) { return !r.pass; }).length; return f || !RES.length || BLOCKED ? 1 : 0; }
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
// ページの中でタッチの時刻を記録する（passive・capture なので、アプリの動きは変えない）
var STRUM_OBS = "(function(){if(window.__qaStrum){return;} var o={ev:[]}; ['touchstart','touchmove','touchend','touchcancel','pointerdown','pointerup','pointercancel'].forEach(function(t){window.addEventListener(t,function(e){o.ev.push({t:t,ts:Math.round(e.timeStamp*10)/10,x:Math.round((e.changedTouches&&e.changedTouches[0]?e.changedTouches[0].clientX:e.clientX)||0)});},{capture:true,passive:true});}); window.__qaStrum=o;})()";
// 弦をこする（ダウン ＝ 左 → 右）
//   o.holdMs: 最後の touchMove のあと、指を最後の位置で止めたまま holdMs（単調増加の時計で測る）待ってから touchEnd する
//     ねらい: 速いまま離すと Chrome が GestureFlingStart を作り、次のタップが GestureFlingCancel → タップの抑止で click にならない（2026-12 Codex が Linux Chromium 156 で特定）
//     止まった指なら速さ 0 で離れるので fling にならない。原因が確かめられた所だけで使う（既定は今までどおり すぐ離す）
//   o.obs: ブラウザーが受けたタッチの時刻も記録する
//   返す（o を渡したとき）: { startSend…endAck（Node の送信と応答 ms）, lastMoveAck, gapNode（最後の move の応答 → touchEnd の送信）, br:{ gap（ブラウザーの最後の touchmove → touchend）, moves } }
async function strum(B, dir, steps, o) {
  var p = await B.pos(".dpl-pad"), x0 = p.x - p.w * 0.47, x1 = p.x + p.w * 0.47, y = p.y, n = steps || 6, i;
  if (dir === "up") { var tt = x0; x0 = x1; x1 = tt; }
  if (!o) {
    await B.touch("touchStart", [{ x: x0, y: y }]);
    for (i = 1; i <= n; i++) { await B.touch("touchMove", [{ x: x0 + (x1 - x0) * i / n, y: y }]); }
    await B.touch("touchEnd", []);
    return null;
  }
  if (o.obs) { await B.ev(STRUM_OBS + "; window.__qaStrum.ev = []"); }
  var h0 = process.hrtime.bigint(), ms = function () { return Math.round(Number(process.hrtime.bigint() - h0) / 1e4) / 100; }, tm = { holdMs: o.holdMs || 0, steps: n, dir: dir || "down" };
  tm.startSend = ms(); await B.touch("touchStart", [{ x: x0, y: y }]); tm.startAck = ms();
  for (i = 1; i <= n; i++) { tm.lastMoveSend = ms(); await B.touch("touchMove", [{ x: x0 + (x1 - x0) * i / n, y: y }]); tm.lastMoveAck = ms(); }
  if (o.holdMs) { for (;;) { var left = o.holdMs - (ms() - tm.lastMoveAck); if (left <= 0) { break; } await C.sleep(Math.max(1, Math.min(left, 10))); } }
  tm.endSend = ms(); await B.touch("touchEnd", []); tm.endAck = ms();
  tm.gapNode = Math.round((tm.endSend - tm.lastMoveAck) * 100) / 100;
  if (o.obs) {
    var ev = JSON.parse(await B.ev("JSON.stringify(window.__qaStrum.ev)")), mv = ev.filter(function (e) { return e.t === "touchmove"; }), en = ev.filter(function (e) { return e.t === "touchend" || e.t === "touchcancel"; })[0];
    tm.br = { moves: mv.length, end: en ? en.t : null, gap: mv.length && en ? Math.round((en.ts - mv[mv.length - 1].ts) * 10) / 10 : null, span: mv.length ? Math.round((mv[mv.length - 1].ts - mv[0].ts) * 10) / 10 : null };
  }
  return tm;
}
async function mstrum(B, dir, steps) {
  var p = await B.pos(".dpl-pad"), x0 = p.x - p.w * 0.47, x1 = p.x + p.w * 0.47, y = p.y, n = steps || 6, i;
  if (dir === "up") { var tt = x0; x0 = x1; x1 = tt; }
  await B.mouse("mouseMoved", x0, y); await B.mouse("mousePressed", x0, y);
  for (i = 1; i <= n; i++) { await B.mouse("mouseMoved", x0 + (x1 - x0) * i / n, y); }
  await B.mouse("mouseReleased", x1, y);
}
// こすり終わりに指を止める時間（ms）。Chrome が「指が止まった」とみなす 80ms をこえるように 95ms（2026-12 Codex の診断・最終 move → touchEnd の実測は lib の strum() が記録）
var FLING_HOLD_MS = 95;
// ジェスチャーのトレース（診断用・UG_QA_GTRACE=1 のときだけ）: 操作の前に gtBegin、確かめたいタップのあとに gtEnd（GestureFlingStart・Cancel・タップの抑止を 1 行に出す）
async function gtBegin(B) { if (!process.env.UG_QA_GTRACE) { return null; } try { return await B.gtStart(); } catch (e) { return { err: e.message }; } }
async function gtEnd(B, h, label) {
  if (!h || !h.ok) { return null; }
  var tr = await B.gtStop(); if (!tr) { return null; }
  var s = { flingStart: tr.gs.GestureFlingStart || 0, flingCancel: tr.gs.GestureFlingCancel || 0, tapDown: tr.gs.GestureTapDown || 0, tap: tr.gs.GestureTap || 0, sup: tr.sup, tl: tr.tl };
  console.log("   gestures " + label + ": " + JSON.stringify(s)); C.diag("gestures-" + label, tr); return s;
}
// 前の工程が失敗して、続きの確認が成り立たないとき: 続きを止める（存在しないクリップやボタンを触って落ちない）
//   使い方: if (!stopOk) { throw L.block("⏹ did not stop the recording", sdet); } → catch で L.crashed(e)
//   止めた理由をログと診断に残す。続きの確認は数えない（run.js で「未判定」＝ 期待の件数 − 合格 − 失敗 になる）。終了コードは 1 のまま
var BLOCKED = null;
function block(reason, detail) {
  BLOCKED = { reason: reason, at: RES.length };
  console.log("  BLOCKED " + reason + " — the checks after this depend on it and are not run (未判定)");
  try { C.diag("blocked", { reason: reason, detail: detail, results: RES }); } catch (e) {}
  var e = new Error("BLOCKED " + reason); e.blocked = true; return e;
}
// catch で使う: 止めた（block）なら何もしない。思いがけない例外なら今までどおり "scenario crashed" の失敗にする
function crashed(e, name) { if (e && e.blocked) { return; } ok(false, name || "scenario crashed", e && e.message); }
function summary() { var f = RES.filter(function (r) { return !r.pass; }), s = { pass: RES.length - f.length, fail: f.length, fails: f }; if (BLOCKED) { s.blocked = BLOCKED.reason; } return s; }
module.exports = { C: C, ok: ok, start: start, stop: stop, until: until, waitRec: waitRec, waitFor: waitFor, snap: snap, exitCode: exitCode, strum: strum, mstrum: mstrum, summary: summary, block: block, crashed: crashed, gtBegin: gtBegin, gtEnd: gtEnd, FLING_HOLD_MS: FLING_HOLD_MS, RES: RES, REPO: REPO };
