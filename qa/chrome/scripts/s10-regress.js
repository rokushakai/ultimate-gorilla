// S10: 回帰（RPG の起動・ゲームセンターの全ゲーム）＋ ギターのタッチ ＋ テンポが変わる 6/8 のパターンで弾く
"use strict";
var L = require("../lib/lib"), ok = L.ok, C = require("../lib/cdp"), boot = require("../lib/boot");
(async function () {
  var srv = await C.serve(L.REPO, 8778), B = await C.launch({ port: 9485 });
  try {
    console.log("S10 regression");
    await B.mobile();
    await B.nav("http://127.0.0.1:8778/", 4000);
    var rpg = JSON.parse(await B.ev("JSON.stringify({dbg: !!document.getElementById('btn-debug-center') || !!document.querySelector('.dbgc-open'), title: document.title, field: !!document.getElementById('btn-up')})"));
    ok(rpg.field && !rpg.dbg, "RPG boots on the normal URL (no debug menu)", rpg);
    var e0 = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(e0.length === 0, "RPG boot: no console errors", e0);
    await boot.openDaw(B, "http://127.0.0.1:8778/", true); await B.ev("(function(){['btn-opening-close','btn-goal-close'].forEach(function(id){var b=document.getElementById(id); if(b&&b.offsetParent){b.click();}});})()");
    await B.ev("document.getElementById('btn-settings').click()"); await B.sleep(300); await B.ev("document.getElementById('btn-debug-center').click()"); await B.sleep(300);
    await B.ev("document.querySelector('[data-dbgc-go=\"arcade\"]') && document.querySelector('[data-dbgc-go=\"arcade\"]').click()"); await B.sleep(600);
    var games = JSON.parse(await B.ev("JSON.stringify(UGArcade.list().map(function(g){return g.id;}))"));
    console.log("   games:", games.join(" "));
    var bad = [];
    for (var i = 0; i < games.length; i++) {
      var n0 = B.errs().length;
      await B.fn(function (id) { var st = document.getElementById("arcade-stage"); document.getElementById("arcade-menu").classList.add("hidden"); st.classList.remove("hidden"); UGArcade.start(id, st, { soundEnabled: true, hiScore: 0, onEnd: function () {}, onExit: function () {} }); }, games[i]);
      await B.sleep(1200);
      await B.ev("UGArcade.stop()"); await B.sleep(200);
      var ne = B.errs().slice(n0).filter(function (e) { return !/favicon/.test(e.t); });
      if (ne.length) { bad.push([games[i], ne.map(function (e) { return e.t; })]); }
    }
    ok(bad.length === 0, "every game-center game starts and stops without console errors (" + games.length + " games)", bad);
    await L.stop({ close: B.close, srv: { close: function () {} } });
  } catch (e) { ok(false, "regression part crashed", e.message); try { B.close(); } catch (x) {} }
  srv.close();
  // ギター（タッチ）・テンポが変わる 6/8
  B = await L.start({ mobile: true, http: 8779, cdp: 9486 });
  try {
    await B.ev("__qa.song({ name: 'S10', bpm: 90, bars: 8, meter: [6, 8], tempo: [[2880 * 2, 60]], chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    await B.ev("UGDaw.state().cue = 0");
    await B.tap('[data-ar="addTrack"]'); await B.sleep(300); await B.tap('[data-ar="addPlayG"]'); await B.sleep(500);
    await B.tap('[data-pl="ch:C"]');
    await B.tap('[data-pl="rec"]'); var r = await L.waitRec(B, "count");
    // 最後のこすり（上）は ⏹ の直前なので、離す前に指を止める（fling を起こさない。README「こすり終わりの指」）。1 回目のこすりは前のまま
    var gts = await L.gtBegin(B);
    await L.until(B, r.t0 + 0.3, 0.02); await L.strum(B, "down", 8); await L.until(B, r.t0 + 1.5, 0.02); var sm = await L.strum(B, "up", 8, { holdMs: L.FLING_HOLD_MS, obs: true });
    // ⏹: 観測つきのタップ。click が届いて、録音が終わり、新しいクリップができたことを確かめる（DOM の click()・内部 API・やりなおしは使わない）
    var c0 = JSON.parse(await B.ev("JSON.stringify([].concat.apply([], UGDaw.project().tracks.map(function(t){return t.clips.map(function(c){return c.id;});})))"));
    var so = await B.tapObs('[data-pl="stop"]', { label: "s10-stop" });
    var end = await L.waitRec(B, null, 2500, { soft: true }); await B.sleep(500);
    var g = JSON.parse(await B.ev("(function(){var u=UGDawPlay.ui(), f=u.last?UGDawModel.findClip(UGDaw.project(),u.last.cid):null; return JSON.stringify({last: u.last?u.last.cid:'', n: f?f.clip.notes.length:0, inst: f?f.clip.ext.perf.inst:'', p: f?f.clip.notes.map(function(n){return n[2];}):[], t: f?f.track.name:'', rec: UGDawPlay.rec() ? UGDawPlay.rec().state : null});})()"));
    var gst = await L.gtEnd(B, gts, "s10-stop");
    var stopOk = so.clicked && so.clickOnEl && !(end && end.timeout) && g.rec === null && !!g.last && c0.indexOf(g.last) < 0;
    var sdet = { strum: sm, gestures: gst, clicked: so.clicked, clickOnEl: so.clickOnEl, order: so.order, removedAt: so.removedAt, ended: !(end && end.timeout), newClip: !!g.last && c0.indexOf(g.last) < 0 };
    console.log("   stop tap:", JSON.stringify(sdet));
    if (!stopOk) { console.log("   stop diag: " + (so.diag || B.diag("s10-stop-fail", { tap: so, after: g, before: c0, end: end }))); }
    ok(stopOk && g.inst === "gtr" && g.n >= 10 && g.p.slice(0, 5).join(",") === "48,52,55,60,64" && g.p.slice(5, 10).join(",") === "64,60,55,52,48", "🎸 guitar by touch: C (x32010) down = 48 52 55 60 64, then up = 64 60 55 52 48; ⏹ tap fired click, recording ended, a new clip keeps what was played", { g: g, stop: sdet });
    // テンポ 90 → 60（3 小節目から）の 6/8 で 🎵 c8（付点 4 分ダウン）
    await B.ev("UGDaw.stop(); UGDaw.state().cue = 0"); await B.tap('[data-pl="mode:new"]');
    if (!(await B.ev("UGDawPlay.ui().auto"))) { await B.tap('[data-pl="auto"]'); }
    await B.tap('[data-pl="pplay"]'); await B.fn(function () { var s = document.querySelector(".dpl-ppat"); s.value = "c8"; s.dispatchEvent(new Event("change")); });
    await B.tap('[data-pl="rec"]'); await L.waitRec(B, "count"); await L.waitRec(B, null, 30000);
    var tp = JSON.parse(await B.ev("(function(){var u=UGDawPlay.ui(), f=u.last?UGDawModel.findClip(UGDaw.project(),u.last.cid):null, s=[]; (f?f.clip.notes:[]).forEach(function(n){ if(!s.length || n[0]-s[s.length-1] > 100){ s.push(n[0]); } }); return JSON.stringify(s);})()"));
    ok(JSON.stringify(tp) === JSON.stringify([0, 1440, 2880, 4320, 5760, 7200, 8640, 10080]), "6/8 with a tempo change (90 → 60 at bar 3): pattern play strokes stay on every dotted-quarter beat", tp);
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  await L.stop(B); process.exit(L.exitCode());
})();
