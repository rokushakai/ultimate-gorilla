// §351 ▶ の待ち・取り消し・やりなおし（Chrome・ローカルの修正版・本物のタップ）。故障を入れて、無期限に待たない・理由が画面に出る・自動でくり返さない・曲は変えない
// 使い方: node s-playwait.js [mobile|pc]
"use strict";
var path = require("path");
var Q22 = path.join(__dirname, "..", "lib"), L = require(path.join(Q22, "lib")), ok = L.ok;
var MOB = (process.argv[2] || "mobile") === "mobile";
var CH = "{ '0': 'I', '1': 'vi', '2': 'IV', '3': 'V', '4': 'I', '5': 'vi', '6': 'IV', '7': 'V' }";
async function page(sc, meter, kind) {
  var port = 8960 + Math.floor(Math.random() * 30), B = await L.start({ mobile: MOB, http: port, cdp: port + 1000 });
  if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
  await B.ev("__qa.song({ name: 'W', bpm: 120, bars: 8, meter: " + meter + (kind === "empty" ? "" : ", chords: " + CH) + " })");
  if (kind === "band") { await B.ev("(function(){ var cfg=UGBand.defCfg(); cfg.fill=false; var sn=UGDaw.xmas.host.snapAll(); UGBand.apply(UGDaw.project(),cfg,{kind:'all'},{}); UGDaw.xmas.host.commit(sn,'band'); })()"); }
  await B.ev("UGDaw.state().view = 'arr'; UGDaw.view.set(UGDaw.view.mode()); UGDaw.playWait.lim = 1500; UGDaw.playWait.asset = 1500; UGDaw.playWait.smp = 1500; UGDaw.playWait.stall = 1500;"); await B.sleep(400);
  B.sc = sc; return B;
}
async function press(B, sel) { if (MOB) { await B.tap(sel); } else { await B.click(sel); } await B.sleep(150); }
async function S(B) { return JSON.parse(await B.ev("JSON.stringify({pos: (document.querySelector('.daw-pos')||{}).textContent, playing: UGDaw.isPlaying(), msg: UGDaw.state().msg, shown: [].slice.call(document.querySelectorAll('.daw-msg')).map(function(e){return e.textContent;}).join(' '), ctx: UGMelody.audio.ctx ? UGMelody.audio.ctx.state : '-', btn: (document.querySelector('[data-act=\"play\"]')||{}).textContent, steps: UGDaw.diag.log().filter(function(e){return e.k==='play';}).map(function(e){return e.s;}), song: JSON.stringify(UGDaw.project().tracks).length + ':' + UGDaw.state().undo.length})")); }
async function waitFor(B, f, ms) { var t = Date.now(), s; for (;;) { s = await S(B); if (f(s) || Date.now() - t > ms) { return s; } await B.sleep(100); } }
function moved(s) { return s.pos !== "1.1" && /^\d+\.\d+$/.test(s.pos); }
(async function () {
  var tag = MOB ? "390px" : "PC", B, s, s0;
  console.log("s-playwait (" + tag + ")");
  // 1. ふつう: 12/8 バンド・4/4 コードだけ・空の曲
  var cases = [["[12, 8]", "band"], ["[4, 4]", "chords"], ["[12, 8]", "empty"]], i;
  for (i = 0; i < cases.length; i++) {
    B = await page("none", cases[i][0], cases[i][1]); await B.ev("UGDaw.diag.clear()"); await press(B, '[data-act="play"]');
    s = await waitFor(B, moved, 4000); ok(s.playing && moved(s) && s.msg === "", tag + " normal " + cases[i][0] + " " + cases[i][1] + ": ▶ → the position moves", s);
    await press(B, '[data-act="play"]'); var sp = await S(B); await press(B, '[data-act="play"]'); s = await waitFor(B, function (x) { return x.playing && x.pos !== sp.pos; }, 3000);
    ok(!sp.playing && s.playing && moved(s), tag + " " + cases[i][0] + ": ⏸ then ▶ continues", [sp.pos, s.pos]);
    if (cases[i][1] === "band") { var p0 = s.pos; await B.ev("(function(){var sn=UGDaw.xmas.host.snapAll(); var p=UGDaw.project(); p.ext=p.ext||{}; UGDaw.xmas.host.commit(sn,'コード');})()"); s = await waitFor(B, function (x) { return x.playing && x.pos !== p0; }, 3000); ok(s.playing && moved(s), tag + " chord change while playing: keeps playing", [p0, s.pos]); }
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, tag + " " + cases[i][1] + ": no console errors", errs);
    await L.stop(B);
  }
  // 2. 楽器の録音が返ってこない
  B = await page("smpHang", "[12, 8]", "band"); await B.ev("window.__late = []; UGMelody.loadSamples = function(p, cb){ window.__late.push(cb); }; UGDaw.diag.clear();"); s0 = await S(B); await press(B, '[data-act="play"]');
  s = await S(B); ok(!s.playing && /楽器の録音を読みこんでいます/.test(s.shown), tag + " samples hang: waiting message on screen", s);
  s = await waitFor(B, moved, 5000); ok(s.playing && moved(s) && /代わりの音/.test(s.shown) && s.steps.join() === "waitSmp,smpTimeout,ok" && s.song === s0.song, tag + " …plays with the stand-in sound after the limit, reason on screen, song unchanged", s);
  await press(B, '[data-act="stop"]'); var nl = Number(await B.ev("window.__late.length")); await B.ev("window.__late.forEach(function(f){ if (typeof f === 'function') { f(); } })"); await B.sleep(2800); s = await S(B);
  ok(nl > 0 && !s.playing && s.steps.join() === "waitSmp,smpTimeout,ok", tag + " samples answer late (after the timeout and ⏹): the stopped song does not start by itself", [nl, s.playing, s.steps]);
  await L.stop(B);
  // 3. リミッターのワークレットが返ってこない（前は無期限）・⏹ で取り消し
  B = await page("limHang", "[12, 8]", "chords");
  await B.ev("(function(){ var p=UGDaw.project(); if(!p.master){p.master={vol:80,rev:0,dly:0,fx:{items:[]}};} if(!p.master.fx){p.master.fx={items:[]};} UGDawModel.fxSet(p.master,'lim','on',true); AudioWorklet.prototype.addModule = function(){ return new Promise(function(){}); }; UGDaw.diag.clear(); })()");
  s0 = await S(B); await press(B, '[data-act="play"]'); s = await S(B);
  ok(!s.playing && /リミッターを準備しています/.test(s.shown), tag + " limiter hang: waiting message", s);
  await press(B, '[data-act="stop"]'); s = await S(B); await B.sleep(2200); var s2 = await S(B);
  ok(!s.playing && !/準備しています/.test(s.shown) && !s2.playing && s2.steps.join() === "waitLim", tag + " ⏹ while waiting: cancelled, message cleared, nothing starts later", [s.shown, s2.steps]);
  await B.ev("UGDaw.diag.clear()"); await press(B, '[data-act="play"]');
  s = await waitFor(B, moved, 5000); ok(s.playing && moved(s) && /リミッターなし/.test(s.shown) && s.steps.join() === "waitLim,limTimeout,ok", tag + " ▶ again: after the limit plays without the limiter, reason on screen (was: forever)", s);
  await L.stop(B);
  // 4. AudioContext が止まったまま（resume が効かない）→ 止めて理由 → 音が戻ったら ▶ で鳴る
  B = await page("ctxStuck", "[12, 8]", "band");
  await B.ev("(function(){ var c=UGMelody.audioInit(); window.__rs = 0; window.__origResume = AudioContext.prototype.resume; c.suspend(); AudioContext.prototype.resume = function(){ window.__rs++; return new Promise(function(){}); }; UGDaw.diag.clear(); })()"); await B.sleep(300);
  s0 = await S(B); await press(B, '[data-act="play"]');
  s = await waitFor(B, function (x) { return !x.playing && /もう一度 ▶/.test(x.shown); }, 6000);
  var rs = Number(await B.ev("window.__rs"));
  ok(!s.playing && /もう一度 ▶/.test(s.shown) && /suspended/.test(s.shown) && s.btn.indexOf("▶") >= 0 && s.steps.slice(-1)[0] === "stall", tag + " context stuck: playback stopped with the reason and ▶ shown (was: ⏸ at 1.1 forever)", s);
  await B.sleep(3500); var rs2 = Number(await B.ev("window.__rs")), s3 = await S(B);
  ok(rs2 === rs && !s3.playing && s3.steps.length === s.steps.length && s3.song === s0.song, tag + " …no automatic retry, song unchanged", [rs, rs2, s3.steps]);
  await B.ev("AudioContext.prototype.resume = window.__origResume;"); await press(B, '[data-act="play"]');
  s = await waitFor(B, moved, 5000); ok(s.playing && moved(s) && s.ctx === "running" && s.msg === "", tag + " ▶ again (tap) resumes the sound and plays", s);
  var errs4 = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs4.length === 0, tag + " no console errors", errs4);
  await L.stop(B);
  console.log(JSON.stringify(L.summary()));
  process.exit(L.exitCode());
})();
