// S15: §347 A44〜A46 の最小の起動確認（390px／PC）: 🦍 の行（はみ出し・タップ）→ 🪕 で録る（本物のタッチ）→ 録った直後のボタン → ✂️ 部分録り直し（タッチで 2 小節目）→ 🎯 補正 → 外す → コンソールのエラー
"use strict";
var L = require("../lib/lib"), ok = L.ok;
(async function () {
  var B;
  try {
    B = await L.start({ mobile: process.env.PC ? false : true, http: 8785, cdp: 9494 });
    console.log("S15 flow (" + (process.env.PC ? "pc" : "mobile") + ")");
    await B.ev("__qa.song({ name: 'S15', bpm: 100, bars: 4, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    await B.ev("UGDaw.state().cue = 0; UGDaw.state().view='arr'; UGDaw.xmas.host.back()"); await B.sleep(300);
    var f0 = JSON.parse(await B.ev("JSON.stringify({n: document.querySelectorAll('[data-flow]').length, ovf: document.documentElement.scrollWidth > document.documentElement.clientWidth, h: Math.round((document.querySelector('.dfl-b')||{getBoundingClientRect:function(){return {height:0};}}).getBoundingClientRect().height)})"));
    ok(f0.n === 6 && !f0.ovf && f0.h >= 36, "🦍 row: 6 buttons ≥ 36px, no page overflow", f0);
    await B.tap('[data-flow="band"]'); await B.sleep(400);
    ok(await B.ev("UGXmas.ui.tab === 'band' && !!document.querySelector('.dxb')"), "tap 🎸 バンド → band tab");
    await B.ev("UGDaw.xmas.host.back()"); await B.sleep(300);
    await B.tap('[data-flow="play"]'); await B.sleep(500);
    ok(await B.ev("UGDaw.state().view === 'play'"), "tap 🪕 弾く → play panel");
    await B.ev("UGDawPlay.act(UGDaw.playp.host, 'inst:uke')"); await B.sleep(200);
    // 録る（タッチでこする）
    await B.ev("document.querySelector('.dpl-pad').scrollIntoView({block:'center'})"); await B.sleep(100);
    await B.tap('[data-pl="rec"]'); var r = await L.waitRec(B, "count");
    await L.until(B, r.t0 + 0.1, 0.02); await L.strum(B, "down", 8);
    await L.until(B, r.t0 + 2.5, 0.02); await L.strum(B, "down", 8);
    await B.tap('[data-pl="stop"]'); await B.sleep(600);
    var nx = await B.ev("!!document.querySelector('[data-pl=\"toPunch\"]') && !!document.querySelector('[data-pl=\"toQz\"]')");
    ok(nx, "after recording: ✂️ 一部を録り直す / 🎯 拍に合わせる buttons");
    var cid = await B.ev("UGDawPlay.ui().last.cid"), orig = await B.ev("JSON.stringify(UGDawModel.findClip(UGDaw.project(), UGDawPlay.ui().last.cid).clip.notes)");
    await B.tap('[data-pl="toPunch"]'); await B.sleep(300);
    var pu = JSON.parse(await B.ev("JSON.stringify({mode: UGDawPlay.ui().mode, sel: !!document.querySelector('.dpl-pbar'), ovf: document.documentElement.scrollWidth > document.documentElement.clientWidth})"));
    ok(pu.mode === "punch" && pu.sel && !pu.ovf, "punch mode + bar selects, no overflow", pu);
    await B.ev("(function(){var s=document.querySelector('.dpl-pbar'); s.value='2'; s.onchange();})()"); await B.sleep(200);
    await B.ev("document.querySelector('.dpl-pad').scrollIntoView({block:'center'})"); await B.sleep(100);
    await B.tap('[data-pl="rec"]'); r = await L.waitRec(B, "count");
    await L.until(B, r.t0 + 0.2, 0.02); await L.strum(B, "up", 8);
    await B.sleep(3200);
    var pr = JSON.parse(await B.ev("(function(){var c=UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip; return JSON.stringify({mt: c.ext.mtakes ? c.ext.mtakes.list.map(function(t){return t.id+':'+t.name;}) : null, bar1: c.notes.filter(function(n){return n[0] < 3840;}).length});})()"));
    ok(pr.mt && pr.mt.length === 2 && /録り直し/.test(pr.mt[1]), "✂️ punch made take B (bars 2), take A kept", pr);
    var outside = await B.ev("(function(){var c=UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip, o=" + orig + "; var a=c.notes.filter(function(n){return n[0] < 3840;}).map(function(n){return n[0]+':'+n[2];}).join(','), b=o.filter(function(n){return n[0] < 3840;}).map(function(n){return n[0]+':'+n[2];}).join(','); return a===b;})()");
    ok(outside, "bar 1 notes are the same as before the punch");
    // 🎯
    await B.tap('[data-pl="toQz"]').catch(function () {}); await B.sleep(200);
    await B.ev("UGDawPlay.ui().qzOpen = true; UGDawPlay.ui().mode = 'dub'; UGDawPlay.ui().cid = '" + cid + "'; UGDaw.playp.host.render()"); await B.sleep(200);
    await B.ev("document.querySelector('[data-pl=\"qapply\"]').scrollIntoView({block:'center'})");
    await B.tap('[data-pl="qa:75"]'); await B.sleep(150); await B.tap('[data-pl="qapply"]'); await B.sleep(300);
    var q = await B.ev("!!UGDawPlay.qzOf(UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip)");
    ok(q, "🎯 補正する (75%) stores the original");
    await B.ev("document.querySelector('[data-pl=\"qrm\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="qrm"]'); await B.sleep(300);
    ok(!(await B.ev("!!UGDawPlay.qzOf(UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip)")), "↩ 補正を外す");
    var ovf2 = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth");
    ok(!ovf2, "play panel: no overflow with 🎯 open");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(0);
})();
