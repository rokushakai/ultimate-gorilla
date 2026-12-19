// S26: §347 A64 の実測（390px／PC）: アレンジのクリップから別テイク。(a) いままで（クリップ → 🪕 重ねる・別テイク → 🎞️ → 🔴）(b) A64（クリップ → 🎞️ もう 1 テイク）(c) ドラムを録った直後の 🪕 から ウクレレに戻って（いまの流れ／A64）
"use strict";
var L = require("../lib/lib"), ok = L.ok, P = require("../lib/prodlib"), fs = require("fs"), path = require("path");
var MOB = !process.env.PC;
(async function () {
  var B = await L.start({ mobile: MOB, http: MOB ? 8815 : 8816, cdp: MOB ? 9525 : 9526 }), Q = P(B), tap = Q.tap, pick = Q.pick;
  function J(o) { return JSON.stringify(o); }
  async function ev(js) { return B.ev(js); }
  async function play(r) { var k; for (k = 0; k < 2; k++) { await L.until(B, r.t0 + k * 1.0 + 0.01, 0.03); await (MOB ? L.strum(B, "down", 5) : L.mstrum(B, "down", 5)); Q.perf(1); } }
  // クリップを選ぶ（もう選ばれていて 🎞️ が見えていれば押さない ＝ 実際に要る操作だけ数える）
  async function selClip() { var seen = await ev("(function(){var e=document.querySelector('[data-cl=\"take1\"]'); if(!e) return false; var r=e.getBoundingClientRect(); return r.width>0;})()"); var cur = await ev("JSON.stringify(UGDaw.state().sel)"); if (!(seen && cur === J({ kind: "clip", id: await ev("__s26.uke") }))) { await tap("クリップを選ぶ", '[data-clip="' + (await ev("__s26.uke")) + '"]', 300); } }
  async function takes() { return JSON.parse(await ev("JSON.stringify(UGDawPlay.takesOf(UGDawModel.findClip(UGDaw.project(), __s26.uke).clip))")); }
  try {
    console.log("S26 A64 clip take (" + (MOB ? "390px" : "PC Studio") + ")");
    if (!MOB) { await ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    await ev("__qa.song({ name: 'S26', bpm: 120, bars: 8, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    await ev("(function(){var p=UGDaw.project(),M=UGDawModel,Y=UGDawPlay,t=M.newTrack(p,'ウクレレ（弾いた）',M.synthInstrument('pluck')),n=[[0,900,67,0.8],[6,900,60,0.8],[12,900,64,0.8],[18,900,72,0.8],[1920,900,67,0.7],[1926,900,60,0.7],[1932,900,64,0.7],[1938,900,72,0.7]],c=M.newMidiClip(p,t,0,7680,n,'🪕 弾いた'); c.notes=M.cleanNotes(c.notes); c.ext.perf={v:2,inst:'uke',tun:'high',src:'live',str:c.notes.map(function(x){return [67,60,64,72].indexOf(x[2]);}),passes:[],comp:0,auto:0,sig:Y.sigOf(c.notes)}; var dt=M.newTrack(p,'ドラム（叩いた）',M.drumInstrument()), dc=M.newMidiClip(p,dt,0,3840,[[0,0,36,0.9]],'🥁 叩いた'); dc.ext.perf={v:2,inst:'drum',tun:'',src:'live',str:[-1],passes:[],comp:0,auto:0,sig:Y.sigOf(dc.notes),q:0}; window.__s26={uke:c.id, drum:dc.id}; UGDaw.state().cue=0; UGDaw.playp.host.autoLat=function(){return 0;}; UGDaw.state().view='arr'; UGDaw.xmas.host.render(); return true;})()");
    // (a) いままで
    Q.stage("a いままで（アレンジ → 別テイク）");
    await tap("クリップを選ぶ", '[data-clip="' + (await ev("__s26.uke")) + '"]', 300);
    await tap("🪕 重ねる・別テイク", '[data-cl="playx"]', 500);
    await tap("🎞️ 別テイク", '[data-pl="mode:take"]', 300);
    await Q.rec("🔴", [[0.0, async function (r) { await play(r); }]]);
    var tA = await takes(); ok(tA.ok && tA.list.length === 2 && tA.cur === "B", "(a) old flow: take B recorded", tA.list && tA.list.map(function (x) { return x.id; }));
    // (b) A64（クリップを選んでいないアレンジから）
    Q.stage("x 戻る（数えない）"); await tap("← DAW", '[data-pl="back"]', 400); await ev("UGDaw.state().sel = null; UGDaw.xmas.host.render();"); await B.sleep(200);
    Q.stage("b A64（アレンジ → 🎞️ もう 1 テイク）");
    await selClip();
    var u0 = Number(await ev("UGDaw.state().undo.length"));
    await tap("🎞️ もう 1 テイク（すぐ録る）", '[data-cl="take1"]', 100);
    var r = await L.waitRec(B, "count"); ok(r && (await ev("UGDawPlay.ui().inst")) === "uke" && (await ev("UGDawPlay.rec().mode")) === "take", "(b) A64: count-in started at once, ukulele, take mode", r && r.state);
    await play(r); await L.waitRec(B, null, 30000); await B.sleep(300);
    var tB = await takes(); ok(tB.ok && tB.list.length === 3 && tB.cur === "C" && Number(await ev("UGDaw.state().undo.length")) === u0 + 1, "(b) take C recorded, one undo step", tB.list && tB.list.map(function (x) { return x.id; }));
    // (c) ドラムを録った直後の 🪕 から（制作の流れの工程 6）
    await ev("UGDawPlay.open(UGDaw.playp.host, (UGDawModel.findClip(UGDaw.project(), __s26.drum).track.id), {cid: __s26.drum, mode: 'dub', inst: 'drum'}); UGDawPlay.ui().last = {cid: __s26.drum, mode: 'new', text: ''}; UGDaw.state().view = 'play'; UGDaw.playp.host.render();"); await B.sleep(300);
    Q.stage("c1 いまの流れ（🪕 の中で楽器・トラック・🎞️・🔴）");
    var ukTid = await ev("UGDawModel.findClip(UGDaw.project(), __s26.uke).track.id");
    await tap("ウクレレ", '[data-pl="inst:uke"]', 300); await pick("録るトラック（ウクレレ）", ".dpl-trk", ukTid, 300); await tap("🎞️ 別テイク", '[data-pl="mode:take"]', 300);
    await Q.rec("🔴", [[0.0, async function (rr) { await play(rr); }]]);
    var tC = await takes(); ok(tC.list.length === 4, "(c1) take D recorded (old flow inside 🪕)");
    await ev("UGDawPlay.open(UGDaw.playp.host, (UGDawModel.findClip(UGDaw.project(), __s26.drum).track.id), {cid: __s26.drum, mode: 'dub', inst: 'drum'}); UGDaw.state().view = 'play'; UGDaw.playp.host.render();"); await B.sleep(300);
    Q.stage("c2 A64（← DAW → クリップ → 🎞️）");
    await tap("← DAW", '[data-pl="back"]', 400);
    await selClip();
    await tap("🎞️ もう 1 テイク（すぐ録る）", '[data-cl="take1"]', 100);
    var r2 = await L.waitRec(B, "count"); await play(r2); await L.waitRec(B, null, 30000); await B.sleep(300);
    var tD = await takes(); ok(tD.list.length === 5 && tD.cur === "E", "(c2) take E recorded via the clip", tD.list.map(function (x) { return x.id; }));
    // やめる: 曲は変わらない
    Q.stage("x 戻る（数えない）"); await tap("← DAW", '[data-pl="back"]', 400); await selClip();
    var j0 = await ev("JSON.stringify(UGDaw.project().tracks)");
    await tap("🎞️ もう 1 テイク（すぐ録る）", '[data-cl="take1"]', 100); await L.waitRec(B, "count"); await B.tap('[data-pl="cancel"]'); await B.sleep(300);
    ok((await ev("JSON.stringify(UGDaw.project().tracks)")) === j0 && !(await ev("!!UGDawPlay.rec()")), "cancel during the count-in: tracks byte-identical");
    // バンドのクリップ・フリーズ: 理由
    var why = await ev("UGDawPlay.takeWhy(UGDaw.playp.host, '__none__')"); ok(!!why, "a reason for an unknown clip");
    var ovf = await ev("document.documentElement.scrollWidth > document.documentElement.clientWidth"); ok(!ovf, "no page overflow");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario stopped", e.message); }
  console.log("STAGES " + JSON.stringify(Q.R.stages.map(function (s) { return { n: s.name, ops: s.taps + s.sel + s.input, perf: s.perf, views: s.views, steps: s.steps }; })));
  fs.writeFileSync(path.join(require("../lib/env").out("results"), "s26-" + (MOB ? "mobile" : "pc") + ".json"), JSON.stringify(Q.R, null, 1));
  console.log(JSON.stringify(L.summary()));
  await L.stop(B); process.exit(L.exitCode());
})();
