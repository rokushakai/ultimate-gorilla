// §351 ▶ の待ち・取り消し・やりなおし（v3.14 の iPhone で「1.1 から進まない・読みこみ中」）: 待ちが無期限にならない・止まったら理由と次にすることを出す・自動でくり返さない・曲は変えない
"use strict";
var H = require("./harness");
var ok = H.ok;

module.exports = async function () {
  H.suite("playwait");
  function boot(meter) {
    var env = H.load(), W = env.window, X = W.UGXmas, D = W.UGDaw, M = W.UGDawModel, R = H.makeEl("div");
    W.UGArcade.start("daw", R, {});
    if (meter) { D.xmas.host.newSong(M.emptyProject(Date.now(), { num: meter[0], den: meter[1], bpm: 120 })); }
    else { D.xmas.host.newSong(X.tplNewProject(X.tplPlan(null, "pop", "new", 1, 1, "full")).project); }
    D.xmas.host.back();
    var ac = W.UGMelody.audioInit(), PW = D.playWait || {};
    PW.lim = 60; PW.asset = 60; PW.smp = 80; PW.stall = 80; // テストでは短く
    return { env: env, W: W, D: D, M: M, X: X, ac: ac, PW: PW, T: D.transport };
  }
  async function until(S, f, ms) { for (var g = 0; g < (ms || 2000) / 5 && !f(); g++) { await S.env.wait(5); } return f(); }
  function run(S, sec) { var P = S.D.player(), end = S.ac.currentTime + sec, g = 0; while (P && S.ac.currentTime < end && g++ < 40000) { S.ac.currentTime += 0.025; S.D.pump(); P = S.D.player(); } }
  function steps(S) { return S.D.diag.log().filter(function (e) { return e.k === "play"; }).map(function (e) { return e.s; }); }
  function songOf(S) { return JSON.stringify(S.D.project().tracks) + "|" + S.D.state().undo.length; }

  ok(!!(boot().D.playWait), "UGDaw.playWait (the wait limits) exists");

  // 1. 楽器の録音が返ってこない → 決まった時間のあとで、代わりの音で鳴る（理由を出す）
  var S1 = boot(); S1.W.UGMelody.loadSamples = function () {}; S1.D.diag.clear();
  var j1 = songOf(S1); S1.D.play();
  ok(!S1.D.isPlaying() && /楽器の録音を読みこんでいます/.test(S1.D.state().msg), "samples never answer: ▶ waits with a message", S1.D.state().msg);
  await until(S1, function () { return S1.D.isPlaying(); }, 1000);
  ok(S1.D.isPlaying() && /代わりの音/.test(S1.D.state().msg), "…after the limit it plays with the stand-in sound and says so", S1.D.state().msg);
  ok(steps(S1).join(",") === "waitSmp,smpTimeout,ok", "diag: waitSmp → smpTimeout → ok", steps(S1));
  run(S1, 2); ok(S1.D.playTick() > 0, "…and the position moves (not stuck at 1.1)", S1.D.playTick());
  S1.D.stop(); ok(songOf(S1) === j1, "the song and undo are unchanged by the wait");

  // 2. マスターのリミッターの準備（AudioWorklet）が返ってこない → 決まった時間のあとで、リミッターなしで鳴る
  var S2 = boot([4, 4]), p2 = S2.D.project();
  if (!p2.master) { p2.master = { vol: 80, rev: 0, dly: 0, fx: { items: [] } }; } if (!p2.master.fx) { p2.master.fx = { items: [] }; }
  S2.M.fxSet(p2.master, "lim", "on", true);
  var adds = 0; S2.ac.audioWorklet = { addModule: function () { adds++; return new Promise(function () {}); } }; S2.W.AudioWorkletNode = function () { throw new Error("no"); };
  S2.D.diag.clear(); var j2 = songOf(S2); S2.D.play();
  ok(!S2.D.isPlaying() && /リミッターを準備しています/.test(S2.D.state().msg), "limiter worklet never answers: ▶ waits with a message", S2.D.state().msg);
  await until(S2, function () { return S2.D.isPlaying(); }, 1000);
  ok(S2.D.isPlaying() && /リミッターなし/.test(S2.D.state().msg), "…after the limit it plays without the limiter and says so (was: waits forever)", S2.D.state().msg);
  ok(steps(S2).join(",") === "waitLim,limTimeout,ok", "diag: waitLim → limTimeout → ok", steps(S2));
  S2.D.stop(); S2.D.diag.clear(); S2.D.play();
  ok(S2.D.isPlaying() && steps(S2).join(",") === "ok" && adds === 1, "▶ again: no second wait, the worklet is not loaded again", [steps(S2), adds]);
  S2.D.stop(); ok(songOf(S2) === j2, "the song and undo are unchanged");

  // 3. 音声の素材（IndexedDB）が返ってこない → 決まった時間のあとで、その音声なしで鳴る
  var S3 = boot([12, 8]), p3 = S3.D.project(), t3 = S3.M.newTrack(p3, "音声", S3.M.audioInstrument());
  S3.M.addAudioClip(p3, t3.id, 0, { id: "a_hang", sec: 2 }, "声");
  S3.D.audio.state().st.a_hang = "loading"; // 読みはじめたまま返ってこない
  S3.D.diag.clear(); var j3 = songOf(S3); S3.D.play();
  ok(!S3.D.isPlaying() && /音声の素材を読みこんでいます/.test(S3.D.state().msg), "audio assets never answer: ▶ waits with a message", S3.D.state().msg);
  await until(S3, function () { return S3.D.isPlaying(); }, 1000);
  ok(S3.D.isPlaying() && /音声のクリップ/.test(S3.D.state().msg) && /秒/.test(S3.D.state().msg), "…after the limit it plays without those audio clips and says why (was: waits forever)", S3.D.state().msg);
  ok(steps(S3).join(",") === "waitAssets,assetTimeout,ok", "diag: waitAssets → assetTimeout → ok", steps(S3));
  run(S3, 2); ok(S3.D.playTick() > 0, "12/8: the position moves", S3.D.playTick());
  S3.D.stop(); ok(songOf(S3) === j3, "the song and undo are unchanged");

  // 4. 待っているあいだに ⏹ → やめる（あとで読めても勝手に鳴らない・古い「読みこんでいます」を残さない）
  S3.D.diag.clear(); S3.D.play(); var w4 = !S3.D.isPlaying() && /読みこんでいます/.test(S3.D.state().msg);
  S3.D.stop();
  ok(w4 && !S3.D.isPlaying() && !/読みこんでいます/.test(S3.D.state().msg) && !S3.D.audio.state().playTok, "⏹ while waiting: cancelled, the waiting message is cleared", S3.D.state().msg);
  await S3.env.wait(S3.PW.asset + 80);
  ok(!S3.D.isPlaying() && steps(S3).indexOf("assetTimeout") < 0, "…and nothing starts by itself later", steps(S3));

  // 5. AudioContext が動かない（iPhone の suspended / interrupted）→ 止めて、理由と ▶ をもう一度を出す（自動ではくり返さない）
  var S5 = boot([12, 8]), res = 0; S5.ac.state = "interrupted"; S5.ac.resume = function () { res++; return new Promise(function () {}); };
  S5.D.diag.clear(); var j5 = songOf(S5); S5.D.play();
  var r0 = res; ok(S5.D.isPlaying() && r0 === 1, "context not running: ▶ asks it to resume once (inside the tap)", res);
  await until(S5, function () { return !S5.D.isPlaying(); }, 1500);
  ok(!S5.D.isPlaying() && /もう一度 ▶/.test(S5.D.state().msg) && /interrupted/.test(S5.D.state().msg), "…the clock does not run: playback is stopped with the reason and what to do (was: ⏸ at 1.1 forever)", S5.D.state().msg);
  ok(steps(S5).join(",") === "ok,stall", "diag: ok → stall", steps(S5));
  await S5.env.wait(S5.PW.stall * 3);
  ok(res === r0 && !S5.D.isPlaying() && steps(S5).length === 2, "no automatic retry loop after the stop", [res, steps(S5)]);
  ok(songOf(S5) === j5 && S5.T.now() === 0, "the song is unchanged and ▶ starts from the same place", S5.T.now());
  S5.ac.state = "running"; S5.D.play(); await S5.env.wait(S5.PW.stall * 3);
  ok(S5.D.isPlaying() && S5.D.state().msg === "", "▶ again once the sound is back: plays normally, message cleared", S5.D.state().msg);
  run(S5, 2); ok(S5.D.playTick() > 0, "…and the position moves");
  S5.D.stop();

  // 6. 再生中に止まった（ほかのアプリ・通知で中断）→ その位置で止めて、▶ で続きから
  S5.D.play(); run(S5, 3); var at6 = Math.floor(S5.D.playTick()); S5.ac.state = "suspended";
  await until(S5, function () { return !S5.D.isPlaying(); }, 1500);
  ok(!S5.D.isPlaying() && Math.abs(S5.T.now() - at6) <= 1 && at6 > 0 && /suspended/.test(S5.D.state().msg), "interrupted in the middle: stops at that position with the reason", [at6, S5.T.now()]);
  S5.ac.state = "running"; S5.D.play();
  ok(S5.D.isPlaying() && Math.abs(S5.D.player().segs[0].tick0 - at6) <= 1, "▶ continues from there", S5.D.player() && S5.D.player().segs[0].tick0);
  S5.D.stop();

  // 7. 動いている AudioContext は止めない（テストの時計は進まなくても state が running なら続ける）
  var S7 = boot([4, 4]); S7.D.play(); await S7.env.wait(S7.PW.stall * 3);
  ok(S7.D.isPlaying(), "running context: the watchdog never stops normal playback");
  // 8. 再生中にコードを変える（伴奏を作りなおす → 同じ位置から鳴らしなおす）
  run(S7, 2); var at8 = Math.floor(S7.D.playTick()), sn = S7.D.xmas.host.snapAll(); S7.D.xmas.host.commit(sn, "コード");
  ok(S7.D.isPlaying() && Math.abs(S7.D.player().segs[0].tick0 - at8) <= 1, "chord change while playing: plays on from the same place", [at8, S7.D.player() && S7.D.player().segs[0].tick0]);
  // 9. 一時停止 → 続きから
  run(S7, 1); var at9 = Math.floor(S7.D.playTick()); S7.T.toggle(); S7.T.toggle();
  ok(S7.D.isPlaying() && Math.abs(S7.D.player().segs[0].tick0 - at9) <= 1, "pause → ▶: continues from the same place");
  S7.D.stop();

  // 10. 待ちきれずに鳴らしたあと ⏹ → あとで遅れて読みこめても、止めた曲を勝手に鳴らさない
  // 楽器の録音
  var SA = boot(), cbA = []; SA.W.UGMelody.loadSamples = function (pr, cb) { cbA.push(cb); };
  SA.D.play(); await until(SA, function () { return SA.D.isPlaying(); }, 1000); var pA = SA.D.isPlaying();
  SA.D.stop(); SA.D.diag.clear();
  cbA.forEach(function (f) { if (typeof f === "function") { f(); } });
  await SA.env.wait(SA.PW.smp + 1100); // XM().load の自分の時間切れ（smp ＋ 1 秒）も過ぎる
  ok(pA && cbA.length > 0 && !SA.D.isPlaying() && steps(SA).length === 0, "samples answer late (after the timeout and ⏹): the stopped song does not start by itself", [pA, cbA.length, steps(SA)]);
  // マスターのリミッター
  var SB = boot([4, 4]), pB = SB.D.project(), resB = null;
  if (!pB.master) { pB.master = { vol: 80, rev: 0, dly: 0, fx: { items: [] } }; } if (!pB.master.fx) { pB.master.fx = { items: [] }; }
  SB.M.fxSet(pB.master, "lim", "on", true);
  SB.ac.audioWorklet = { addModule: function () { return new Promise(function (r) { resB = r; }); } }; SB.W.AudioWorkletNode = function () { throw new Error("no"); };
  SB.D.play(); await until(SB, function () { return SB.D.isPlaying(); }, 1000); var pBp = SB.D.isPlaying();
  SB.D.stop(); SB.D.diag.clear(); if (resB) { resB(); } await SB.env.wait(30);
  ok(pBp && !!resB && !SB.D.isPlaying() && steps(SB).length === 0, "limiter worklet answers late (after the timeout and ⏹): the stopped song does not start by itself", [pBp, !!resB, steps(SB)]);
  // 音声の素材
  var SC = boot([12, 8]), pC = SC.D.project(), tC = SC.M.newTrack(pC, "音声", SC.M.audioInstrument());
  SC.M.addAudioClip(pC, tC.id, 0, { id: "a_late", sec: 2 }, "声");
  var audC = SC.D.audio.state(); audC.st.a_late = "loading";
  SC.D.play(); await until(SC, function () { return SC.D.isPlaying(); }, 1000); var pCp = SC.D.isPlaying();
  SC.D.stop(); SC.D.diag.clear();
  var wC = (audC.wait.a_late || []).slice(); audC.wait.a_late = []; audC.st.a_late = "ready"; wC.forEach(function (f) { f(); }); await SC.env.wait(30);
  ok(pCp && wC.length > 0 && !SC.D.isPlaying() && steps(SC).length === 0, "audio assets answer late (after the timeout and ⏹): the stopped song does not start by itself", [pCp, wC.length, steps(SC)]);

  // 11. 画面の診断は ?debug=1 のときだけ・中身は段階の名前と音の状態だけ（曲名・トラック名・素材の id・エラーの文は出さない）
  var TAIL = /（診断: [A-Za-z]+(\/[a-z]+)?( → [A-Za-z]+(\/[a-z]+)?)*）$/;
  var SN = boot(); SN.W.UGMelody.loadSamples = function () {}; SN.D.play(); await until(SN, function () { return SN.D.isPlaying(); }, 1000);
  var mN = SN.D.state().msg; SN.D.stop();
  ok(/代わりの音/.test(mN) && !/診断/.test(mN), "normal URL: the reason is shown without the diagnosis", mN);
  var SD = boot(); SD.W.location = { search: "?debug=1" }; SD.W.UGMelody.loadSamples = function () {};
  SD.D.project().name = "ひみつの曲"; SD.D.play(); await until(SD, function () { return SD.D.isPlaying(); }, 1000);
  var mD = SD.D.state().msg; SD.D.stop();
  ok(TAIL.test(mD) && /waitSmp\/running → smpTimeout/.test(mD) && mD.indexOf("ひみつ") < 0, "?debug=1: the timeout message ends with the diagnosis (step names and sound state only)", mD);
  var SE = boot([12, 8]); SE.W.location = { search: "?debug=1" }; SE.D.project().name = "ひみつの曲";
  SE.ac.state = "interrupted"; SE.ac.resume = function () { return new Promise(function () {}); }; SE.D.diag.clear(); SE.D.play();
  await until(SE, function () { return !SE.D.isPlaying(); }, 1500); var mE = SE.D.state().msg;
  ok(TAIL.test(mE) && /stall\/interrupted/.test(mE) && mE.indexOf("ひみつ") < 0, "?debug=1: the stall message ends with the diagnosis", mE);
};
