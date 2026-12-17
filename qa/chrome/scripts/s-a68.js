// §352 A68 聴き比べ（Chrome・本物のタップ・390px／PC Studio）: A/B/C・同じ小節・セクション・読み込み中・時間切れ・止まったとき・✅・↶ ↷・4/4
// 使い方: node s-a68.js [mobile|pc]
"use strict";
var path = require("path");
var Q22 = path.join(__dirname, "..", "lib"), L = require(path.join(Q22, "lib")), ok = L.ok;
var MOB = (process.argv[2] || "mobile") === "mobile", tag = MOB ? "390px" : "PC";
var CH = "(function(){var o={},i,pr=['I','vi','IV','V'];for(i=0;i<16;i++){o[String(i)]=pr[i%4];}return o;})()";
async function page(meter) {
  var port = 8900 + Math.floor(Math.random() * 25), B = await L.start({ mobile: MOB, http: port, cdp: port + 1000 });
  if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
  await B.ev("__qa.song({ name: 'CMP', bpm: 120, bars: 16, meter: " + meter + ", chords: " + CH + " })");
  await B.ev("(function(){var p=UGDaw.project(),M=UGDawModel; M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:8}); UGDaw.state().view='arr'; UGDaw.view.set(UGDaw.view.mode());})()"); await B.sleep(400);
  await press(B, '[data-ar="band"]'); await press(B, '[data-xb="view:arr"]');
  return B;
}
async function press(B, sel) { if (MOB) { await B.tap(sel); } else { await B.click(sel); } await B.sleep(250); }
async function S(B) { return JSON.parse(await B.ev("JSON.stringify({pos: (document.querySelector('.daw-pos')||{}).textContent, playing: UGDaw.isPlaying(), cs: UGArr.cmpState(UGDaw.xmas.host), st: (document.querySelector('.dxa-cst')||{}).textContent, panel: (document.querySelector('.dxa-cmp')||{}).textContent, on: [].slice.call(document.querySelectorAll('.dxa-cb[aria-pressed=\"true\"]')).map(function(e){return e.getAttribute('data-xa');}), tick0: UGDaw.player() ? UGDaw.player().segs[0].tick0 : -1, a: UGDaw.player() ? UGDaw.player().opts.a : -1, b: UGDaw.player() ? UGDaw.player().opts.b : -1, shadow: !!(UGDaw.player() && UGDaw.player().shadow), tick: Math.floor(UGDaw.playTick()), song: JSON.stringify(UGDaw.project().tracks).length + ':' + UGDaw.state().undo.length})")); }
async function waitFor(B, f, ms) { var t = Date.now(), s; for (;;) { s = await S(B); if (f(s) || Date.now() - t > ms) { return s; } await B.sleep(100); } }
function barT(B, b) { return B.ev("UGDawModel.barToTick(UGDaw.project(), " + b + ")").then(Number); }
function barOf(B, t) { return B.ev("UGDawModel.tickToBar(UGDaw.project(), " + t + ").bar - 1").then(Number); }
(async function () {
  var B, s, s0;
  console.log("s-a68 (" + tag + ")");
  // 1. 12/8: A → 位置が進む → 同じ小節から B → C → C で止める
  B = await page("[12, 8]"); s0 = await S(B);
  await press(B, '[data-xa="cmp:simple"]'); s = await waitFor(B, function (x) { return x.playing && x.pos !== "1.1"; }, 6000);
  ok(s.playing && s.cs.which === "simple" && /再生中: A シンプル/.test(s.st) && s.on.join() === "cmp:simple" && s.shadow && s.tick0 === 0, tag + " tap A: plays A from the head, button and status show it", s);
  s = await waitFor(B, function (x) { return x.tick >= 2 * 5760 + 500; }, 9000); var bA = await barOf(B, s.tick);
  await press(B, '[data-xa="cmp:std"]'); s = await S(B);
  ok(s.playing && s.cs.which === "std" && s.on.join() === "cmp:std" && s.tick0 === await barT(B, bA) && bA >= 2, tag + " tap B while A plays: B from the start of the same bar (" + (bA + 1) + ")", [bA, s.tick0]);
  var one = await B.ev("(function(){var h=UGDaw.xmas.host, c=UGArr.ui().cmp; return String(UGDaw.player().tag === c.tok && c.tok.cmp === 'std');})()");
  ok(one === "true", tag + " one player only (the A audition was replaced)");
  await press(B, '[data-xa="cmp:rich"]'); s = await S(B); ok(s.cs.which === "rich" && s.playing, tag + " tap C: C plays");
  await press(B, '[data-xa="cmp:rich"]'); s = await S(B);
  ok(!s.playing && /停止中/.test(s.st) && /選んだ案: C リッチ/.test(s.st) && s.song === s0.song, tag + " tap C again: stops; the song is unchanged", s.st);
  // 2. セクション: サビ → B ＝ 9 小節目から・Aメロに変えると鳴りなおす
  var sabi = await B.ev("UGDawModel.sectionsOf(UGDaw.project()).filter(function(z){return z.name==='サビ';})[0].id");
  var amid = await B.ev("UGDawModel.sectionsOf(UGDaw.project()).filter(function(z){return z.name==='Aメロ';})[0].id");
  await press(B, '[data-xa="cmpAt:' + sabi + '"]'); await press(B, '[data-xa="cmp:std"]'); s = await waitFor(B, function (x) { return x.playing; }, 4000);
  ok(s.playing && s.tick0 === await barT(B, 8) && s.a === s.tick0 && s.b === await barT(B, 16) && /サビ・9 小節目から/.test(s.st), tag + " サビ: B from bar 9, the window is the section", [s.tick0, s.a, s.b, s.st]);
  await press(B, '[data-xa="cmpAt:' + amid + '"]'); s = await S(B);
  ok(s.playing && s.cs.which === "std" && s.tick0 === 0 && s.b === await barT(B, 4), tag + " change to Aメロ while playing: B again from Aメロ", [s.tick0, s.b]);
  await press(B, '[data-xa="cmpStop"]'); s = await S(B); ok(!s.playing && /停止中/.test(s.st), tag + " ⏹ 止める");
  await press(B, '[data-xa="cmpAt:head"]');
  // 3. ✅ この編曲にする（B）→ ↶（文の中のボタン）→ ↷
  await press(B, '[data-xa="cmp:std"]'); var j0 = await B.ev("JSON.stringify(UGDaw.project().tracks)"), u0 = Number(await B.ev("UGDaw.state().undo.length"));
  await press(B, '[data-xa="cmpApply"]'); await B.sleep(300);
  var j1 = await B.ev("JSON.stringify(UGDaw.project().tracks)"), u1 = Number(await B.ev("UGDaw.state().undo.length")), msg = await B.ev("(document.querySelector('.dxa-cmp .dxm-msg')||{}).textContent || ''");
  ok(j1 !== j0 && u1 === u0 + 1 && /B スタンダード にしました/.test(msg) && !(await B.ev("UGDaw.isPlaying()")), tag + " ✅ この編曲にする: B applied, one undo step, message", msg);
  await press(B, '[data-xa="cmpUndo"]'); await B.sleep(300);
  ok((await B.ev("JSON.stringify(UGDaw.project().tracks)")) === j0, tag + " ↶ (button in the message): back to before");
  await press(B, '[data-xb="redo"]'); await B.sleep(300);
  ok((await B.ev("JSON.stringify(UGDaw.project().tracks)")) === j1, tag + " ↷: B again");
  var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, tag + " 12/8: no console errors", errs);
  var ovf = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth"); ok(!ovf, tag + " no page overflow");
  await L.stop(B);
  // 4. 読み込み中・⏹ で取り消し・時間切れのあとで鳴る（理由）
  B = await page("[12, 8]");
  await B.ev("window.__late = []; UGXmas.needLoad = function(){ return true; }; UGMelody.loadSamples = function(p, cb){ window.__late.push(cb); }; UGDaw.playWait.smp = 1500;");
  await press(B, '[data-xa="cmp:simple"]'); s = await S(B);
  ok(!s.playing && s.cs.st === "wait" && /読み込み中: A シンプル/.test(s.st) && /読み込み中/.test(s.panel), tag + " samples loading: 読み込み中 on the A button and status", s.st);
  await press(B, '[data-xa="cmp:std"]'); s = await S(B); ok(s.cs.st === "wait" && s.cs.which === "std", tag + " tap B while loading: B waits instead");
  await B.ev("window.__late[0]()"); await B.sleep(300); s = await S(B);
  ok(!s.playing && s.cs.which === "std", tag + " A's late answer does not start A", s.cs);
  await press(B, '[data-xa="cmpStop"]'); await B.ev("window.__late.forEach(function(f){f();})"); await B.sleep(2800); s = await S(B);
  ok(!s.playing && s.cs.st === "stop" && /停止中/.test(s.st), tag + " ⏹ while loading: cancelled; late answers start nothing", s.cs);
  await press(B, '[data-xa="cmp:rich"]'); s = await waitFor(B, function (x) { return x.playing; }, 5000);
  ok(s.playing && s.cs.which === "rich" && /代わりの音/.test(s.panel), tag + " samples never answer: after the limit C plays with the stand-in sound, reason on the panel", s.panel.slice(0, 200));
  await press(B, '[data-xa="cmpStop"]');
  await L.stop(B);
  // 5. 音が止まったまま（iPhone の interrupted に近い）→ 止めて理由・自動でくり返さない・タップで鳴る
  B = await page("[12, 8]");
  await B.ev("(function(){ var c=UGMelody.audioInit(); window.__rs=0; window.__or=AudioContext.prototype.resume; c.suspend(); AudioContext.prototype.resume=function(){ window.__rs++; return new Promise(function(){}); }; UGDaw.playWait.stall=1500; })()"); await B.sleep(300);
  await press(B, '[data-xa="cmp:std"]');
  s = await waitFor(B, function (x) { return !x.playing && /もう一度/.test(x.panel); }, 7000); var rs = Number(await B.ev("window.__rs"));
  ok(!s.playing && /停止中/.test(s.st) && /もう一度/.test(s.panel) && /suspended/.test(s.panel), tag + " sound stuck: the audition stops with the reason on the panel", s.panel.slice(0, 200));
  await B.sleep(3000); var rs2 = Number(await B.ev("window.__rs")); s = await S(B);
  ok(rs2 === rs && !s.playing, tag + " …no automatic retry", [rs, rs2]);
  await B.ev("AudioContext.prototype.resume = window.__or;"); await press(B, '[data-xa="cmp:std"]'); s = await waitFor(B, function (x) { return x.playing && x.pos !== "1.1"; }, 6000);
  ok(s.playing && s.cs.which === "std", tag + " tap B again: plays", s.pos);
  await press(B, '[data-xa="cmpStop"]');
  var errs5 = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs5.length === 0, tag + " no console errors", errs5);
  await L.stop(B);
  // 6. 4/4: 同じ小節から切りかえ
  B = await page("[4, 4]");
  await press(B, '[data-xa="cmp:std"]'); s = await waitFor(B, function (x) { return x.tick >= 3840 + 400; }, 6000); var b4 = await barOf(B, s.tick);
  await press(B, '[data-xa="cmp:rich"]'); s = await S(B);
  ok(s.playing && s.cs.which === "rich" && b4 >= 1 && s.tick0 === await barT(B, b4), tag + " 4/4: C from the same bar (" + (b4 + 1) + ")", [b4, s.tick0]);
  await press(B, '[data-xa="cmpStop"]');
  await L.stop(B);
  console.log(JSON.stringify(L.summary()));
  process.exit(L.exitCode());
})();
