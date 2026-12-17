// S18: §347 A53〜A55 の最小の起動確認（390px／PC）: ⏪ あとから録る（タッチで弾く）・🌊 ノリ・➡️ 次にすること（44px・はみ出し）・📤 MIDI・コンソールのエラー
"use strict";
var L = require("../lib/lib"), ok = L.ok;
(async function () {
  var B;
  try {
    B = await L.start({ mobile: process.env.PC ? false : true, http: 8788, cdp: 9497 });
    console.log("S18 A53-A55 (" + (process.env.PC ? "pc" : "mobile") + ")");
    await B.ev("__qa.song({ name: 'S18', bpm: 100, bars: 4, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    await B.ev("UGDaw.state().cue = 0; UGDaw.flowGo('play')"); await B.sleep(400);
    await B.ev("UGDawPlay.act(UGDaw.playp.host, 'inst:uke')"); await B.sleep(200);
    await B.ev("document.querySelector('[data-pl=\"rplay\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="rplay"]');
    // 画面・再生・クリップの状態を待つ（上限つき・時間切れは状態をログに残す）
    await L.waitFor(B, "UGDaw.playp.host.playing() && !UGDawPlay.rec()", { ms: 3000, soft: true, label: "accompaniment playing" }); await B.sleep(300);
    var playing = await B.ev("UGDaw.playp.host.playing() && !UGDawPlay.rec()");
    ok(playing, "▶ 伴奏を鳴らす: playing, not recording");
    await B.ev("document.querySelector('.dpl-pad').scrollIntoView({block:'center'})");
    await L.strum(B, "down", 8); await B.sleep(500); await L.strum(B, "up", 8); await B.sleep(500); await L.strum(B, "down", 8); await B.sleep(300);
    var cnt = await B.ev("(document.querySelector('.dpl-retn')||{}).textContent||''");
    ok(/\d+ 音/.test(cnt), "live count shown on ⏪", cnt);
    await B.ev("document.querySelector('[data-pl=\"rkeep\"]').scrollIntoView({block:'center'})"); var l0 = await B.ev("UGDawPlay.ui().last ? UGDawPlay.ui().last.cid : ''"); await B.tap('[data-pl="rkeep"]'); await L.waitFor(B, "(function(){var l=UGDawPlay.ui().last; return !!(l && l.cid !== " + JSON.stringify(l0) + " && UGDawModel.findClip(UGDaw.project(), l.cid));})()", { ms: 3000, soft: true, label: "kept clip" });
    var kept = JSON.parse(await B.ev("(function(){var l=UGDawPlay.ui().last, f=l?UGDawModel.findClip(UGDaw.project(), l.cid):null; return JSON.stringify(f?{n:f.clip.notes.length, ret:f.clip.ext.perf&&f.clip.ext.perf.ret}:null);})()"));
    ok(kept && kept.n >= 8 && kept.ret === 1, "⏪ kept a new clip from the touch strums", kept);
    await B.tap('[data-pl="rplay"]'); await B.sleep(200);
    var nx = JSON.parse(await B.ev("(function(){var bs=[].slice.call(document.querySelectorAll('.dpl-next .modal-btn')); return JSON.stringify({n: bs.length, minH: Math.min.apply(null, bs.map(function(b){return Math.round(b.getBoundingClientRect().height);})), minW: Math.min.apply(null, bs.map(function(b){return Math.round(b.getBoundingClientRect().width);})), ovf: document.documentElement.scrollWidth > document.documentElement.clientWidth});})()"));
    ok(nx.n >= 8 && nx.minH >= 44 && nx.minW >= 44 && !nx.ovf, "➡️ next block: buttons ≥ 44px, no page overflow", nx);
    await B.ev("document.querySelector('[data-pl=\"nQz:50\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="nQz:50"]'); await L.waitFor(B, "/拍に合わせました/.test(UGDawPlay.ui().msg)", { ms: 2000, soft: true, label: "quantized" });
    ok(/拍に合わせました/.test(await B.ev("UGDawPlay.ui().msg")), "🎯 50% in one tap");
    await B.ev("document.querySelector('[data-pl=\"nMidi\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="nMidi"]'); await L.waitFor(B, "!!document.querySelector('.dpl-mo')", { ms: 3000, soft: true, label: "MIDI written" });
    var mo = JSON.parse(await B.ev("JSON.stringify({t:(document.querySelector('.dpl-mo')||{}).textContent||'', a: !!document.querySelector('.dpl-next a[download]'), v: UGDaw.state().view})"));
    ok(/書き出しました/.test(mo.t) && mo.a && mo.v === "play", "📤 MIDI in the panel (download link, same screen)", mo);
    // 🌊: ドラムのクリップを足して、ノリを入れる
    await B.ev("(function(){var p=UGDaw.project(), M=UGDawModel, t=M.newTrack(p,'ドラム',M.drumInstrument()), n=[], k; for(k=0;k<16;k++){n.push([k*480,0,42,0.7]);} M.newMidiClip(p,t,0,M.barToTick(p,2),n,'ドラム'); var u=UGDawPlay.ui(); u.gvOpen=true; u.gvSrc='c:'+u.last.cid; u.gvGrid='8'; u.gvCid=t.clips[0].id; UGDaw.playp.host.render();})()"); await B.sleep(200);
    await B.ev("document.querySelector('[data-pl=\"gvapply\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="gvapply"]'); await L.waitFor(B, "/ノリを入れました|動かす音・強さを変える音がありません/.test(UGDawPlay.ui().msg)", { ms: 2000, soft: true, label: "groove applied" });
    var gm = await B.ev("UGDawPlay.ui().msg"); ok(/ノリを入れました|動かす音・強さを変える音がありません/.test(gm), "🌊 apply by tap", gm);
    var ovf = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth"); ok(!ovf, "no page overflow (🌊 open)");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(L.exitCode());
})();
