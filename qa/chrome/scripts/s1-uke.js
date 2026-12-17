// S1: ウクレレ（タッチ・390px）: 4 回こすって録る／パターンで弾く（ずれの補正の影響）
"use strict";
var L = require("../lib/lib"), ok = L.ok;
(async function () {
  var B = await L.start({ mobile: true, http: 8765, cdp: 9472 });
  try {
    console.log("S1 ukulele 390px touch");
    var sg = await B.ev("JSON.stringify(__qa.song({ name: 'S1', bpm: 120, bars: 8, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } }))");
    await B.ev("UGDaw.state().cue = 0; __qa.rmsOn()");
    // 本物の入口: ＋ トラック → 🪕 ウクレレを弾いて録る
    await B.tap('[data-ar="addTrack"]'); await B.sleep(300);
    await B.tap('[data-ar="addPlay"]'); await B.sleep(500);
    var st = JSON.parse(await B.ev("JSON.stringify(__qa.state())"));
    ok(st.view === "play" && st.inst === "uke", "open 🪕 from ＋ トラック", st);
    var lay = JSON.parse(await B.ev("JSON.stringify({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, small: Array.prototype.slice.call(document.querySelectorAll('.dpl button, .dpl .dpl-key, .dpl .dpl-dpad')).filter(function(e){var r=e.getBoundingClientRect(); return r.width>0 && (r.height<44);}).map(function(e){return e.textContent.slice(0,12)+':'+Math.round(e.getBoundingClientRect().height);}).slice(0,12), ta: getComputedStyle(document.querySelector('.dpl-pad')).touchAction, autoLat: UGDaw.playp.host.autoLat()})"));
    ok(lay.sw <= lay.cw, "390px: no horizontal overflow", lay);
    console.log("   autoLat(ms)=" + lay.autoLat + " small buttons:" + JSON.stringify(lay.small));
    await B.ev("__qa.clear()");
    await B.tap('[data-pl="rec"]');
    var r = await L.waitRec(B, "count", 20000, { soft: true }); // 時間切れを自分で ok() にする所（soft）
    ok(!r.timeout, "● starts the count-in", r);
    if (r.timeout) { throw new Error("count-in did not start — the rest needs it"); }
    var beat = 0.5, k, t0 = r.t0, hits = [];
    for (k = 0; k < 4; k++) { await L.until(B, t0 + k * 2 * beat * 2, 0.03); hits.push(await B.ev("__qa.now()")); await L.strum(B, k % 2 ? "up" : "down", 6); }
    r = await L.waitRec(B, null, 15000);
    var res = JSON.parse(await B.ev("(function(){var u=UGDawPlay.ui(), c=u.last?__qa.clipNotes(u.last.cid):null, f=u.last?UGDawModel.findClip(UGDaw.project(),u.last.cid):null; return JSON.stringify({n:c?c.length:0, starts:c?c.map(function(n){return n[0];}):[], perf:f?f.clip.ext.perf.v:0, comp: f?[f.clip.ext.perf.comp,f.clip.ext.perf.auto]:null, snd: __qa.snd.filter(function(s){return s.rec;}).length, rms: __qa.rmsMax(" + t0 + "," + (t0 + 8) + ")});})()"));
    ok(res.n >= 12 && res.n <= 16 && res.perf === 1, "4 touch strums → one clip (perf v1)", res);
    ok(res.snd >= res.n && res.rms > 0.001, "the strums sounded (noteTo calls and output level)", { snd: res.snd, rms: res.rms });
    var near = res.starts.filter(function (t, i) { return true; }).map(function (t) { var b = Math.round(t / 1920) * 1920; return t - b; });
    console.log("   strum ticks from the 2-beat grid (incl. CDP timing):", JSON.stringify(near));

    // パターンで弾く（フォーク・曲のコード）: 音符は小節の格子の上か
    await B.ev("UGDaw.stop(); UGDaw.state().cue = 0;");
    await B.tap('[data-pl="mode:new"]');
    var auto = await B.ev("UGDawPlay.ui().auto"); if (!auto) { await B.tap('[data-pl="auto"]'); }
    await B.tap('[data-pl="pplay"]');
    await B.fn(function () { var s = document.querySelector(".dpl-ppat"); s.value = "folk"; s.dispatchEvent(new Event("change")); });
    await B.ev("__qa.clear()");
    await B.tap('[data-pl="rec"]');
    r = await L.waitRec(B, "count");
    r = await L.waitRec(B, null, 15000);
    var pp = JSON.parse(await B.ev("(function(){var u=UGDawPlay.ui(), f=u.last?UGDawModel.findClip(UGDaw.project(),u.last.cid):null, c=f?f.clip.notes:[]; return JSON.stringify({n:c.length, first:c.slice(0,8).map(function(n){return [n[0],n[2]];}), perf: f?{comp:f.clip.ext.perf.comp, auto:f.clip.ext.perf.auto}:null, gat: c.filter(function(n){return n[0]%240>40 && n[0]%240<200;}).length});})()"));
    ok(pp.n === 96, "pattern play (folk, song chords): 96 notes", pp.n);
    ok(pp.first.length && pp.first[0][0] === 0, "pattern play: the first stroke starts on the bar line (tick 0)", pp);
    await B.shot(require("path").join(require("../lib/env").out("shots"), "s1.png"));
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  await L.stop(B); process.exit(L.exitCode());
})();
