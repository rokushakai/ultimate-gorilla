// §352 A68 3 つの編曲案（A シンプル・B スタンダード・C リッチ）を同じ位置から聴き比べる
"use strict";
var H = require("./harness");
var S0 = require("./arr-song");
var ok = H.ok, J = S0.J;

module.exports = async function () {
  H.suite("a68");
  var PLANS = ["simple", "std", "rich"];
  function boot(o) {
    var S = S0.boot(o || { meter: [12, 8] }), PW = S.D.playWait || {};
    PW.lim = 60; PW.asset = 60; PW.smp = 80; PW.stall = 80; // テストでは短く
    S.ac = S.W.UGMelody.audioInit(); S.h = S.D.xmas.host; S.PW = PW;
    S.D.state().view = "xmas"; S.X.ui.tab = "band"; S.B.ui().view = "arr";
    S.act = function (v) { return S.U.act(S.h, v); };
    S.cs = function () { return S.U.cmpState ? S.U.cmpState(S.h) : {}; };
    S.html = function () { S.h.render(); return S.R.innerHTML; };
    S.run = function (sec) { var P = S.D.player(), end = S.ac.currentTime + sec, g = 0; while (P && S.ac.currentTime < end && g++ < 40000) { S.ac.currentTime += 0.025; S.D.pump(); P = S.D.player(); } };
    S.until = async function (f, ms) { for (var g = 0; g < (ms || 2000) / 5 && !f(); g++) { await S.env.wait(5); } return f(); };
    S.bar = function (b) { return S.M.barToTick(S.p(), b); }; // b は 0 から
    S.set = function (plan) { var s = JSON.parse(J(S.U.ui().set || S.U.defSet())); s.plan = plan; return s; };
    S.bandNotes = function (proj) { var o = {}; proj.tracks.forEach(function (t) { if (t.ext && t.ext.band) { o[t.ext.band] = t.clips.map(function (c) { return [c.start, c.len, c.notes]; }); } }); return J(o); };
    return S;
  }
  var api = boot();
  ok(typeof api.U.cmpState === "function", "UGArr.cmpState exists (the compare state for the screen)");

  // ---------- 1. 画面: 🪄 のいちばん上に A/B/C・位置・状態 ----------
  var G = boot(), x = G.html();
  ok(/data-xa="cmp:simple"/.test(x) && /data-xa="cmp:std"/.test(x) && /data-xa="cmp:rich"/.test(x), "🪄: three compare buttons A/B/C", x.length);
  ok(x.indexOf('data-xa="cmp:simple"') >= 0 && x.indexOf('data-xa="cmp:simple"') < x.indexOf('data-xa="style:'), "…placed above the style rows (no scrolling on a phone)");
  ok(/>A<|"dxa-cl">A/.test(x) && /シンプル/.test(x) && /スタンダード/.test(x) && /リッチ/.test(x), "A = シンプル, B = スタンダード, C = リッチ");
  var secs = G.M.sectionsOf(G.p());
  ok(/data-xa="cmpAt:head"/.test(x) && secs.every(function (s) { return x.indexOf('data-xa="cmpAt:' + s.id + '"') >= 0; }), "position chips: head + every section (Aメロ・Bメロ・サビ)");
  ok(/停止中/.test(x), "status shows 停止中 before anything plays");

  // ---------- 2. A を 1 タップ ＝ その案を頭から（範囲の中をくり返す）・曲は変えない ----------
  if (G.D.flushSave) { G.D.flushSave(); } var LSK = "ultimateGorillaDawV1:p:" + G.p().id, ls0 = G.W.localStorage.getItem(LSK);
  var j0 = G.json(), u0 = G.D.state().undo.length;
  G.act("cmp:simple");
  var c = G.U.ui().cmp, P = G.D.player();
  ok(G.D.isPlaying() && G.cs().st === "play" && G.cs().which === "simple", "tap A: plays the シンプル proposal at once", G.cs());
  ok(P && P.shadow && c.cache.simple && P.shadow === c.cache.simple.shadow && P.segs[0].tick0 === 0 && P.loop === true, "…from the head, looping, with the A shadow song", P && [P.segs[0].tick0, P.loop]);
  ok(P.opts.a === 0 && P.opts.b === G.bar(8), "…the compare window is 8 bars from the head", P && [P.opts.a, P.opts.b]);
  ok(G.json() === j0 && G.D.state().undo.length === u0, "the song is not changed by listening");
  ok(Object.keys(c.cache).join() === "simple", "only the proposal that was tapped is made (on demand)", Object.keys(c.cache));
  x = G.html(); ok(/再生中/.test(x) && /aria-pressed="true"[^>]*data-xa="cmp:simple"|data-xa="cmp:simple"[^>]*aria-pressed="true"/.test(x), "screen: 再生中 and the A button is marked", x.match(/dxa-cst[^<]*<[^<]*/));

  // ---------- 3. 再生中に B → A を止めて、同じ小節から B（二重にならない）----------
  var tA = c.tok;
  var spb = 60 / 120 * 1.5 * 4; // 12/8・BPM 120（付点 4 分 ＝ 拍）の 1 小節の秒（だいたい）
  G.run(spb * 2.5); var at = Math.floor(G.D.playTick()), barNow = G.M.tickToBar(G.p(), at).bar - 1;
  G.act("cmp:std"); P = G.D.player();
  ok(G.cs().which === "std" && P && P.shadow === c.cache.std.shadow && P.shadow !== c.cache.simple.shadow, "tap B while A plays: B plays now", G.cs());
  ok(!G.h.hearing(tA) && P.tag === c.tok && P.tag !== tA, "…A is stopped (one player only, no double sound)");
  ok(barNow >= 2 && P.segs[0].tick0 === G.bar(barNow), "…from the start of the bar that was playing (same bar)", [at, barNow, P.segs[0].tick0]);
  G.run(spb * 1.2); var at2 = Math.floor(G.D.playTick()), bar2 = G.M.tickToBar(G.p(), at2).bar - 1;
  G.act("cmp:rich"); P = G.D.player();
  ok(G.cs().which === "rich" && P.shadow === c.cache.rich.shadow && P.segs[0].tick0 === G.bar(bar2), "tap C: C from the same bar", [bar2, P.segs[0].tick0]);
  ok(Object.keys(c.cache).sort().join() === "rich,simple,std", "all three proposals made once each");

  // ---------- 4. A/B/C の独立: 同じ設定・シードで案だけがちがう・作りなおしても同じ MIDI ----------
  var nA = G.bandNotes(c.cache.simple.shadow), nB = G.bandNotes(c.cache.std.shadow), nC = G.bandNotes(c.cache.rich.shadow);
  ok(nA !== nB && nB !== nC && nA !== nC, "A, B and C are different arrangements");
  var fresh = PLANS.map(function (pl) { var r = G.U.plan(G.p(), G.set(pl)); return r.ok ? G.bandNotes(r.shadow) : "x"; });
  ok(fresh[0] === nA && fresh[1] === nB && fresh[2] === nC, "each equals UGArr.plan with the same settings and seed (same MIDI)");
  ok(c.cache.simple.shadow.tracks.length < c.cache.rich.shadow.tracks.length, "C (rich) has more tracks than A (simple)", [c.cache.simple.shadow.tracks.length, c.cache.rich.shadow.tracks.length]);
  ok(G.json() === j0, "…and the song is still unchanged");
  if (G.D.flushSave) { G.D.flushSave(); } ok(!!ls0 && G.W.localStorage.getItem(LSK) === ls0, "the saved song (localStorage) is byte-identical after listening to A, B and C", !!ls0);

  // ---------- 5. 同じ案をもう一度 ＝ 止める・⏹ ----------
  G.act("cmp:rich");
  ok(!G.D.isPlaying() && G.cs().st === "stop" && G.U.ui().cmp.last === "rich", "tap the playing C again: stops (C stays the chosen one)", G.cs());
  x = G.html(); ok(/停止中/.test(x), "screen: 停止中");
  G.act("cmp:simple"); G.act("cmpStop");
  ok(!G.D.isPlaying() && G.cs().st === "stop" && G.U.ui().cmp.last === "simple", "⏹: stops");

  // ---------- 6. セクションから比べる ----------
  var sabi = secs.filter(function (s) { return s.name === "サビ"; })[0];
  G.act("cmpAt:" + sabi.id);
  ok(!G.D.isPlaying() && G.U.ui().cmp.at === sabi.id, "choose サビ while stopped: nothing plays yet");
  G.act("cmp:std"); P = G.D.player();
  ok(P && P.segs[0].tick0 === sabi.tick && P.opts.a === sabi.tick && P.opts.b === sabi.tick + sabi.len, "tap B: plays from サビ (the window is the section)", P && [P.segs[0].tick0, P.opts.a, P.opts.b, sabi.tick, sabi.len]);
  var am = secs.filter(function (s) { return s.name === "Aメロ"; })[0];
  G.act("cmpAt:" + am.id); P = G.D.player();
  ok(G.cs().which === "std" && P && P.segs[0].tick0 === am.tick && P.opts.b === am.tick + am.len, "change the position while playing: the same proposal from Aメロ");
  G.act("cmp:rich"); P = G.D.player();
  ok(P.segs[0].tick0 === am.tick, "switch inside the section: C from the same bar of Aメロ", P.segs[0].tick0);
  G.act("cmpAt:head"); G.act("cmpStop");

  // ---------- 7. ✅ この編曲にする ＝ 最後に選んだ案・見本と同じ MIDI・↶ 1 回 ----------
  var G7 = boot(), j7 = G7.json();
  G7.act("cmp:simple"); G7.act("cmp:std"); var shB = G7.bandNotes(G7.U.ui().cmp.cache.std.shadow);
  x = G7.html(); ok(/data-xa="cmpApply"/.test(x) && /この編曲にする（B スタンダード）/.test(x), "✅ この編曲にする（B スタンダード） is offered for the last one");
  G7.act("cmpApply"); var j7b = G7.json();
  ok(!G7.D.isPlaying() && G7.D.state().undo.length === 1, "✅: stops the audition and makes one undo step", G7.D.state().undo.length);
  ok(G7.bandNotes(G7.p()) === shB, "the song now has exactly the MIDI that was heard as B");
  ok(G7.p().ext.band && G7.p().ext.band.ar && G7.U.ui().cmp && Object.keys(G7.U.ui().cmp.cache).length === 0, "after ✅ the old previews are dropped");
  G7.h.undo(); ok(G7.json() === j7, "↶ once: back to the song before (byte-identical)");
  G7.h.redo(); ok(G7.json() === j7b, "↷: the B arrangement again");
  // 同じ確定を A65 の確定（UGArr.apply）でしたときと同じ曲になる（聴き比べの状態を曲に書かない）
  var G7b = boot(); G7b.apply(G7b.set("std"));
  function noIds(s) { return s.replace(/"(id|track|clip|tid|cid)":"[^"]*"/g, '"$1":""').replace(/"(created|updated|now|savedAt|saved|at)":\d+/g, '"$1":0'); }
  ok(noIds(G7b.json()) === noIds(j7b), "the confirmed song equals the A65 confirm of the same proposal (no compare data in the song)");
  ok(!/cmp|shadow/.test(j7b), "no compare/preview data in the saved song");
  // 書き出し（MIDI・JSON・ZIP）が、A68 で決めた曲でも今までどおり
  var mx = G7.M.midiExport(G7.p()), mr = mx && mx.bytes ? G7.M.midiRead(mx.bytes, "a68.mid") : null;
  ok(mx && mx.bytes && mx.bytes.length > 100 && mr && mr.ok, "MIDI export of the confirmed song: ok and readable", mr && mr.why);
  var rec = JSON.parse(JSON.stringify(G7.M.toRecord(G7.p(), 1)));
  ok(rec && J(rec.project ? rec.project.tracks : rec.tracks) === J(G7.p().tracks), "JSON record keeps every track");
  var zx = await new Promise(function (res) { G7.D.pack.exportZip(res); });
  ok(zx && zx.ok && zx.blob, "ZIP export: ok", zx && zx.why);

  // ---------- 8. 設定・曲が変わったら古い見本をすてる ----------
  var G8 = boot(); G8.act("cmp:simple"); var oldA = G8.U.ui().cmp.cache.simple;
  G8.act("mood:calm");
  ok(!G8.D.isPlaying() && Object.keys(G8.U.ui().cmp.cache).length === 0 && G8.cs().st === "stop", "change a setting: the audition stops and previews are dropped");
  G8.act("cmp:simple"); ok(G8.U.ui().cmp.cache.simple !== oldA && G8.bandNotes(G8.U.ui().cmp.cache.simple.shadow) === G8.bandNotes(G8.U.plan(G8.p(), G8.set("simple")).shadow), "…the next tap makes it again with the new setting");
  G8.act("cmpStop"); var before = G8.bandNotes(G8.U.ui().cmp.cache.simple.shadow);
  var rc = G8.chord({ 1: "ii", 5: "ii" }); G8.D.state().view = "xmas"; G8.X.ui.tab = "band"; G8.B.ui().view = "arr";
  x = G8.html();
  ok(rc.ok && Object.keys(G8.U.ui().cmp.cache).length === 0, "change the song's chords: the previews are dropped", rc.ok);
  G8.act("cmp:simple"); var after = G8.bandNotes(G8.U.ui().cmp.cache.simple.shadow);
  ok(after !== before && after === G8.bandNotes(G8.U.plan(G8.p(), G8.set("simple")).shadow), "…A is made again from the new chords", [after.length, before.length]);
  G8.act("cmpStop");
  var G8b = boot(); G8b.act("seed"); ok(Object.keys(G8b.U.ui().cmp.cache).length === 0, "🎲 seed: previews dropped");

  // ---------- 9. 読みこみ（楽器の録音）を待つ・時間切れ・古い待ちは鳴らない ----------
  var G9 = boot(), cbs = []; G9.X.needLoad = function () { return true; }; G9.W.UGMelody.loadSamples = function (pr, cb) { cbs.push(cb); };
  G9.act("cmp:simple");
  ok(!G9.D.isPlaying() && G9.cs().st === "wait" && G9.cs().which === "simple", "samples not ready: A waits (読み込み中)", G9.cs());
  x = G9.html(); ok(/読み込み中/.test(x), "screen: 読み込み中");
  G9.act("cmp:std"); var nWait = cbs.length;
  ok(G9.cs().st === "wait" && G9.cs().which === "std", "tap B while A is loading: now B waits");
  cbs[0](); await G9.env.wait(10);
  ok(!G9.D.isPlaying() && G9.cs().which === "std", "A's late answer does not start A (the old wait was cancelled)", G9.cs());
  cbs[1](); await G9.env.wait(10);
  ok(G9.D.isPlaying() && G9.D.player().shadow === G9.U.ui().cmp.cache.std.shadow && G9.cs().st === "play", "B's answer: B plays", nWait);
  G9.act("cmpStop");
  G9.act("cmp:rich"); ok(G9.cs().st === "wait", "C loading…"); G9.act("cmpStop");
  ok(G9.cs().st === "stop" && !G9.D.audio.state().playTok, "⏹ while loading: the wait is cancelled");
  cbs[cbs.length - 1](); await G9.env.wait(G9.PW.smp + 1100);
  ok(!G9.D.isPlaying(), "…and C's late answer (or the time limit) does not start anything");
  // 時間切れ: 返ってこない → 代わりの音で鳴る・理由を出す
  G9.W.UGMelody.loadSamples = function () {}; G9.act("cmp:simple");
  await G9.until(function () { return G9.D.isPlaying(); }, 1500);
  x = G9.html();
  ok(G9.D.isPlaying() && G9.cs().st === "play" && /代わりの音/.test(x), "samples never answer: after the limit A plays with the stand-in sound and the reason is on the compare panel", G9.cs());
  G9.act("cmpStop");

  // ---------- 10. 音が止まったまま（iPhone）→ 止めて理由・自動でくり返さない・曲の位置は変えない ----------
  var G10 = boot(), rs = 0; G10.ac.state = "interrupted"; G10.ac.resume = function () { rs++; return new Promise(function () {}); };
  var cue0 = G10.D.state().cue, pos0 = G10.D.state().pos;
  G10.act("cmp:std");
  await G10.until(function () { return !G10.D.isPlaying(); }, 1500);
  x = G10.html();
  ok(!G10.D.isPlaying() && G10.cs().st === "stop" && /もう一度/.test(x) && /interrupted/.test(x), "context not running: the audition is stopped with the reason (watchdog of §351)", G10.cs());
  await G10.env.wait(G10.PW.stall * 3);
  ok(rs === 1 && !G10.D.isPlaying() && G10.D.state().cue === cue0 && G10.D.state().pos === pos0, "…no automatic retry; the song's ▶ position is not moved", [rs, G10.D.state().cue, G10.D.state().pos]);
  G10.ac.state = "running"; G10.act("cmp:std");
  ok(G10.D.isPlaying() && G10.cs().st === "play", "tap B again: plays");
  G10.act("cmpStop");

  // ---------- 11. 作れないとき（トラック 16 本の上限）→ 理由・鳴らさない・曲は変えない ----------
  var G11 = boot(), p11 = G11.p(), k;
  for (k = p11.tracks.length; k < 14; k++) { G11.M.newTrack(p11, "空き" + k, G11.M.synthInstrument("pad")); }
  var j11 = G11.json();
  G11.act("cmp:rich"); x = G11.html();
  ok(!G11.D.isPlaying() && /16/.test(x) && G11.json() === j11, "rich needs too many tracks: the reason is shown, nothing plays, the song is unchanged", G11.cs());
  G11.act("cmp:simple"); var ts = G11.U.ui().cmp.cache.simple;
  ok(!ts || !ts.ok || ts.shadow.tracks.length <= 16, "a proposal that fits stays within 16 tracks", ts && ts.shadow ? ts.shadow.tracks.length : null);
  G11.act("cmpStop");

  // ---------- 12. 4/4 の曲・メロディは変えない・手で直したクリップは残す ----------
  var G12 = boot({ meter: [4, 4] }), mel0 = J(G12.p().tracks.filter(function (t) { return /^メロディ/.test(t.name); }));
  G12.act("cmp:std"); G12.run(4.2); var b12 = G12.M.tickToBar(G12.p(), Math.floor(G12.D.playTick())).bar - 1;
  G12.act("cmp:simple"); ok(G12.D.player().segs[0].tick0 === G12.bar(b12) && b12 >= 1, "4/4: switching keeps the bar too", [b12, G12.D.player().segs[0].tick0]);
  G12.act("cmpApply");
  ok(J(G12.p().tracks.filter(function (t) { return /^メロディ/.test(t.name); })) === mel0, "4/4: ✅ keeps the melody track byte-identical");
  // 手で直したバンドのクリップ → 次の ✅ でも残す（A65 と同じ）
  var bt = G12.p().tracks.filter(function (t) { return t.ext && t.ext.band === "bass"; })[0], cl = bt && bt.clips[0];
  if (cl) { cl.notes[0][2] = cl.notes[0][2] + 1; var sn = G12.h.snapAll(); G12.h.commit(sn, "手で直した"); }
  var hand = cl ? J(cl.notes) : "";
  G12.D.state().view = "xmas"; G12.X.ui.tab = "band"; G12.B.ui().view = "arr"; G12.html();
  G12.act("cmp:rich"); G12.act("cmpApply");
  var cl2 = G12.p().tracks.filter(function (t) { return t.ext && t.ext.band === "bass"; })[0];
  ok(cl && cl2 && cl2.clips.some(function (z) { return J(z.notes) === hand; }), "a hand-edited band clip is kept by the next ✅ (same as A65)");
};
