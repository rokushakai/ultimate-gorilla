// S16: §347 A47〜A49 の最小の起動確認: ✂️ プリロール（本物のタッチ）・ピアノロールの 🎯・コンソールのエラー・はみ出し
"use strict";
var L = require("../lib/lib"), ok = L.ok;
(async function () {
  var B;
  try {
    B = await L.start({ mobile: process.env.PC ? false : true, http: 8786, cdp: 9495 });
    console.log("S16 preroll / roll qz (" + (process.env.PC ? "pc" : "mobile") + ")");
    await B.ev("__qa.song({ name: 'S16', bpm: 100, bars: 4, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    await B.ev("UGDaw.state().cue = 0; UGDaw.flowGo('play')"); await B.sleep(400);
    await B.ev("UGDawPlay.act(UGDaw.playp.host, 'inst:uke')"); await B.sleep(200);
    await B.ev("document.querySelector('.dpl-pad').scrollIntoView({block:'center'})"); await B.sleep(100);
    await B.tap('[data-pl="rec"]'); var r = await L.waitRec(B, "count"), k;
    for (k = 0; k < 4; k++) { await L.until(B, r.t0 + 0.1 + k * 2.4, 0.02); await L.strum(B, "down", 8); }
    await B.sleep(Math.max(0, (r.tEnd - (await B.ev("__qa.now()"))) * 1000 + 600));
    var cid = await B.ev("UGDawPlay.ui().last ? UGDawPlay.ui().last.cid : ''");
    ok(!!cid, "recorded 4 bars by touch", cid);
    var orig = await B.ev("JSON.stringify(UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip.notes)");
    await B.tap('[data-pl="toPunch"]'); await B.sleep(300);
    await B.ev("(function(){var s=document.querySelector('.dpl-pbar'); s.value='3'; s.onchange();})()"); await B.sleep(200);
    await B.ev("document.querySelector('[data-pl=\"proll:1\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="proll:1"]'); await B.sleep(200);
    var lab = await B.ev("(document.querySelector('.dpl-row b') && document.body.innerHTML.indexOf('プリロール 1 小節') >= 0)");
    ok(lab, "preroll 1 selected and shown");
    await B.ev("UGDaw.clearLog()");
    await B.ev("document.querySelector('.dpl-pad').scrollIntoView({block:'center'})"); await B.tap('[data-pl="rec"]'); r = await L.waitRec(B, "count");
    var st = JSON.parse(await B.ev("JSON.stringify({tick0: UGDaw.player().segs[0].tick0, a: UGDawPlay.rec().a, bar2: UGDawModel.barToTick(UGDaw.project(), 1)})"));
    ok(st.tick0 === st.bar2 && st.a === st.bar2 * 2, "playback starts 1 bar before the punch (bar 2), recording range = bar 3", st);
    await L.until(B, r.t0 - 1.2, 0.02); await L.strum(B, "up", 8); // プリロールの中（録らない）
    await L.until(B, r.t0 + 0.15, 0.02); await L.strum(B, "up", 8);
    await B.sleep(Math.max(0, (r.tEnd - (await B.ev("__qa.now()"))) * 1000 + 700));
    var lg = JSON.parse(await B.ev("(function(){var p=UGDaw.project(), f=UGDawModel.findClip(p,'" + cid + "'); return JSON.stringify(UGDaw.log().filter(function(e){return e.track===f.track.id;}).map(function(e){return e.tick;}));})()"));
    ok(lg.some(function (t) { return t >= st.bar2 && t < st.bar2 * 2; }) && !lg.some(function (t) { return t >= st.bar2 * 2 && t < st.bar2 * 3; }), "preroll plays the old take, the punch range is silent", lg.slice(0, 10));
    var res = JSON.parse(await B.ev("(function(){var c=UGDawModel.findClip(UGDaw.project(),'" + cid + "').clip, o=" + orig + ", a=UGDawModel.barToTick(UGDaw.project(),2), b=UGDawModel.barToTick(UGDaw.project(),3); function out(ns){return JSON.stringify(ns.filter(function(n){return n[0]+c.start<a-0||n[0]+c.start>=b;}).map(function(n){return [n[0],n[2]];}));} return JSON.stringify({takes: c.ext.mtakes ? c.ext.mtakes.list.length : 0, inR: c.notes.filter(function(n){return n[0]+c.start>=a&&n[0]+c.start<b;}).length, same: out(c.notes)===out(o)});})()"));
    ok(res.takes === 2 && res.inR > 0 && res.same, "take B: only the in-range strum recorded, outside unchanged", res);
    // ピアノロールの 🎯（ふつうの MIDI のクリップ）
    var pc = await B.ev("(function(){var p=UGDaw.project(), M=UGDawModel, t=p.tracks[0], c=M.newMidiClip(p, t, M.barToTick(p,4), M.barToTick(p,1), [[40,400,60,0.6],[48,400,64,0.6],[1000,400,62,0.6],[1890,400,65,0.6]], 'てがき'); UGDaw.xmas.host.back(); UGDaw.xmas.host.edit(c.id); return c.id;})()"); await B.sleep(400);
    await B.ev("(function(){var b=document.querySelector('[data-roll=\"phr\"]'); if(b){b.scrollIntoView({block:'center'});}})()"); await B.tap('[data-roll="phr"]'); await B.sleep(300);
    var hasQ = await B.ev("!!document.querySelector('[data-roll=\"qapply\"]')");
    ok(hasQ, "piano roll ✂️ panel has 🎯 タイミング");
    await B.ev("document.querySelector('[data-roll=\"qa:100\"]').scrollIntoView({block:'center'})"); await B.tap('[data-roll="qa:100"]'); await B.sleep(200);
    await B.ev("document.querySelector('[data-roll=\"qg:4\"]').scrollIntoView({block:'center'})"); await B.tap('[data-roll="qg:4"]'); await B.sleep(200);
    await B.ev("document.querySelector('[data-roll=\"qapply\"]').scrollIntoView({block:'center'})"); await B.tap('[data-roll="qapply"]'); await B.sleep(300);
    var q = await B.ev("JSON.stringify(UGDawModel.findClip(UGDaw.project(),'" + pc + "').clip.notes.map(function(n){return n[0];}))");
    ok(q === "[0,8,960,1920]", "🎯 100% 4 分: chord shape kept, each on the beat", q);
    await B.ev("document.querySelector('[data-roll=\"qrm\"]').scrollIntoView({block:'center'})"); await B.tap('[data-roll="qrm"]'); await B.sleep(300);
    q = await B.ev("JSON.stringify(UGDawModel.findClip(UGDaw.project(),'" + pc + "').clip.notes.map(function(n){return n[0];}))");
    ok(q === "[40,48,1000,1890]", "↩ 補正を外す → original", q);
    var ovf = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth");
    ok(!ovf, "no page overflow");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(L.exitCode());
})();
