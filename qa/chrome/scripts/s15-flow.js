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
    // 画面の切りかえは決まった時間でなく、状態を待つ（上限つき・時間切れは状態をログに残す）
    await B.tap('[data-flow="band"]'); await L.waitFor(B, "UGXmas.ui.tab === 'band' && !!document.querySelector('.dxb')", { ms: 3000, soft: true, label: "band tab" });
    ok(await B.ev("UGXmas.ui.tab === 'band' && !!document.querySelector('.dxb')"), "tap 🎸 バンド → band tab");
    await B.ev("UGDaw.xmas.host.back()"); await B.sleep(300);
    await B.tap('[data-flow="play"]'); await L.waitFor(B, "UGDaw.state().view === 'play'", { ms: 3000, soft: true, label: "play panel" });
    ok(await B.ev("UGDaw.state().view === 'play'"), "tap 🪕 弾く → play panel");
    await B.ev("UGDawPlay.act(UGDaw.playp.host, 'inst:uke')"); await B.sleep(200);
    // 録る（タッチでこする）
    await B.ev("document.querySelector('.dpl-pad').scrollIntoView({block:'center'})"); await B.sleep(100);
    await B.tap('[data-pl="rec"]'); var r = await L.waitRec(B, "count");
    await L.until(B, r.t0 + 0.1, 0.02); await L.strum(B, "down", 8);
    // ⏹ の直前のこすりだけ、指を止めてから離す（L.FLING_HOLD_MS・fling のあとのタップの抑止を避ける。Linux Chromium 156・Codex の診断 2026-12）
    var gts = await L.gtBegin(B);
    await L.until(B, r.t0 + 2.5, 0.02); var sm = await L.strum(B, "down", 8, { holdMs: L.FLING_HOLD_MS, obs: true });
    // ⏹: 観測つきのタップ → 録音が終わる・クリップができる・次のボタンが出る まで待つ（click が届かなければ診断を残して失敗）
    var c0 = await B.ev("JSON.stringify([].concat.apply([], UGDaw.project().tracks.map(function(t){return t.clips.map(function(c){return c.id;});})))");
    var so = await B.tapObs('[data-pl="stop"]', { label: "s15-stop" }), end = await L.waitRec(B, null, 2500, { soft: true });
    await L.waitFor(B, "!!document.querySelector('[data-pl=\"toPunch\"]') && !!document.querySelector('[data-pl=\"toQz\"]')", { ms: 2000, soft: true, label: "buttons after recording" });
    var nx = await B.ev("!!document.querySelector('[data-pl=\"toPunch\"]') && !!document.querySelector('[data-pl=\"toQz\"]')");
    var mk = JSON.parse(await B.ev("(function(){var u=UGDawPlay.ui(), f=u.last?UGDawModel.findClip(UGDaw.project(),u.last.cid):null; return JSON.stringify({last:u.last?u.last.cid:'', n:f?f.clip.notes.length:0, rec:UGDawPlay.rec()?UGDawPlay.rec().state:null, ac:__qa.now()});})()"));
    var stopOk = so.clicked && so.clickOnEl && !(end && end.timeout) && mk.rec === null && mk.n > 0 && JSON.parse(c0).indexOf(mk.last) < 0 && mk.ac < r.tEnd - 0.5;
    var gst = await L.gtEnd(B, gts, "s15-stop");
    var sdet = { strum: sm, gestures: gst, clicked: so.clicked, clickOnEl: so.clickOnEl, seq: (so.ev || []).filter(function (e) { return e.ph === "cap"; }).map(function (e) { return e.type + "@" + e.t + (e.conn ? "" : "(detached)"); }).join(" "), removedAt: so.removedAt, hitIsEl: so.pre && so.pre.hitIsEl, after: mk, tEnd: r.tEnd };
    console.log("   stop tap:", JSON.stringify(sdet));
    if (!stopOk && !so.diag) { console.log("   stop diag: " + B.diag("s15-stop-fail", { tap: so, after: mk, end: end })); }
    ok(nx && stopOk, "after recording: ⏹ tap fired click, recording ended, a new clip; ✂️ 一部を録り直す / 🎯 拍に合わせる buttons", sdet);
    // ここから先は、いま録ったクリップ（✂️・🎯）を使う。できていなければ続けない（ないクリップを触って落ちない・続きは未判定）
    if (!(nx && stopOk)) { throw L.block("s15: ⏹ did not end the recording with a new clip and the next buttons" + (so.clicked ? "" : " (click did not fire)"), sdet); }
    var cid = await B.ev("UGDawPlay.ui().last.cid"), orig = await B.ev("JSON.stringify(UGDawModel.findClip(UGDaw.project(), UGDawPlay.ui().last.cid).clip.notes)");
    await B.tap('[data-pl="toPunch"]'); await L.waitFor(B, "UGDawPlay.ui().mode === 'punch' && !!document.querySelector('.dpl-pbar')", { ms: 2000, soft: true, label: "punch mode" });
    var pu = JSON.parse(await B.ev("JSON.stringify({mode: UGDawPlay.ui().mode, sel: !!document.querySelector('.dpl-pbar'), ovf: document.documentElement.scrollWidth > document.documentElement.clientWidth})"));
    ok(pu.mode === "punch" && pu.sel && !pu.ovf, "punch mode + bar selects, no overflow", pu);
    if (!(pu.mode === "punch" && pu.sel)) { throw L.block("s15: ✂️ punch mode did not open (no bar select)", pu); }
    await B.ev("(function(){var s=document.querySelector('.dpl-pbar'); s.value='2'; s.onchange();})()"); await B.sleep(200);
    await B.ev("document.querySelector('.dpl-pad').scrollIntoView({block:'center'})"); await B.sleep(100);
    await B.tap('[data-pl="rec"]'); r = await L.waitRec(B, "count");
    await L.until(B, r.t0 + 0.2, 0.02); await L.strum(B, "up", 8);
    // 録音が範囲の終わりで終わるのを待つ（以前は決まった 3.2 秒）。上限 ＝ 範囲の終わりまで ＋ 4 秒
    var nowp = await B.ev("__qa.now()"); await L.waitRec(B, null, Math.max(3200, (r.tEnd - nowp) * 1000 + 4000), { soft: true });
    var pr = JSON.parse(await B.ev("(function(){var c=UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip; return JSON.stringify({mt: c.ext.mtakes ? c.ext.mtakes.list.map(function(t){return t.id+':'+t.name;}) : null, bar1: c.notes.filter(function(n){return n[0] < 3840;}).length});})()"));
    ok(pr.mt && pr.mt.length === 2 && /録り直し/.test(pr.mt[1]), "✂️ punch made take B (bars 2), take A kept", pr);
    var outside = await B.ev("(function(){var c=UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip, o=" + orig + "; var a=c.notes.filter(function(n){return n[0] < 3840;}).map(function(n){return n[0]+':'+n[2];}).join(','), b=o.filter(function(n){return n[0] < 3840;}).map(function(n){return n[0]+':'+n[2];}).join(','); return a===b;})()");
    ok(outside, "bar 1 notes are the same as before the punch");
    // 🎯
    await B.tap('[data-pl="toQz"]').catch(function () {}); await B.sleep(200);
    await B.ev("UGDawPlay.ui().qzOpen = true; UGDawPlay.ui().mode = 'dub'; UGDawPlay.ui().cid = '" + cid + "'; UGDaw.playp.host.render()"); await B.sleep(200);
    await B.ev("document.querySelector('[data-pl=\"qapply\"]').scrollIntoView({block:'center'})");
    await B.tap('[data-pl="qa:75"]'); await B.sleep(150); await B.tap('[data-pl="qapply"]'); await L.waitFor(B, "!!UGDawPlay.qzOf(UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip)", { ms: 2000, soft: true, label: "qz stored" });
    var q = await B.ev("!!UGDawPlay.qzOf(UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip)");
    ok(q, "🎯 補正する (75%) stores the original");
    await B.ev("document.querySelector('[data-pl=\"qrm\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="qrm"]'); await L.waitFor(B, "!UGDawPlay.qzOf(UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip)", { ms: 2000, soft: true, label: "qz removed" });
    ok(!(await B.ev("!!UGDawPlay.qzOf(UGDawModel.findClip(UGDaw.project(), '" + cid + "').clip)")), "↩ 補正を外す");
    var ovf2 = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth");
    ok(!ovf2, "play panel: no overflow with 🎯 open");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) {
    L.crashed(e);
    // 止めた（block）ときも、続きと関係なく確かめられる「コンソールのエラー」は確かめる
    if (e.blocked) { try { var errs2 = B.errs().filter(function (x) { return !/favicon/.test(x.t); }); ok(errs2.length === 0, "no console errors", errs2); } catch (e2) {} }
  }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(L.exitCode());
})();
