// S17: §347 A50〜A52 の最小の起動確認（390px／PC）: ポストロール（タッチで録る）・🧩 テイクの組み合わせの表（はみ出し）・🎼 コード進行を録る（ボタンをタップ）・コンソールのエラー
"use strict";
var L = require("../lib/lib"), ok = L.ok;
(async function () {
  var B;
  try {
    B = await L.start({ mobile: process.env.PC ? false : true, http: 8787, cdp: 9496 });
    console.log("S17 A50-A52 (" + (process.env.PC ? "pc" : "mobile") + ")");
    await B.ev("__qa.song({ name: 'S17', bpm: 100, bars: 4, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    await B.ev("UGDaw.state().cue = 0; UGDaw.flowGo('play')"); await B.sleep(400);
    await B.ev("UGDawPlay.act(UGDaw.playp.host, 'inst:uke')"); await B.sleep(200);
    await B.ev("document.querySelector('.dpl-pad').scrollIntoView({block:'center'})"); await B.sleep(100);
    await B.tap('[data-pl="rec"]'); var r = await L.waitRec(B, "count"), k;
    for (k = 0; k < 4; k++) { await L.until(B, r.t0 + 0.1 + k * 2.4, 0.02); await L.strum(B, "down", 8); }
    await B.sleep(Math.max(0, (r.tEnd - (await B.ev("__qa.now()"))) * 1000 + 600));
    var cid = await B.ev("UGDawPlay.ui().last.cid");
    await B.tap('[data-pl="toPunch"]'); await B.sleep(300);
    await B.ev("(function(){var s=document.querySelector('.dpl-pbar'); s.value='2'; s.onchange();})()"); await B.sleep(200);
    await B.ev("document.querySelector('[data-pl=\"poroll:1\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="poroll:1"]'); await B.sleep(200);
    var zones = await B.ev("(document.querySelector('.dpl-zones')||{}).textContent||''");
    ok(/2 録る/.test(zones) && /3 聞く/.test(zones), "zones: 🔴 2 録る / ⏩ 3 聞く", zones);
    await B.ev("UGDaw.clearLog(); document.querySelector('.dpl-pad').scrollIntoView({block:'center'})"); await B.tap('[data-pl="rec"]'); r = await L.waitRec(B, "count");
    await L.until(B, r.t0 + 0.15, 0.02); await L.strum(B, "up", 8);
    await L.until(B, r.tEnd + 0.3, 0.02);
    var stPost = await B.ev("UGDawPlay.rec() ? UGDawPlay.rec().state : 'none'");
    await L.strum(B, "down", 8); // ポストロールの中（録らない）
    await B.sleep(Math.max(0, ((await B.ev("UGDawPlay.rec() ? UGDawPlay.rec().tPost : 0")) - (await B.ev("__qa.now()"))) * 1000 + 700));
    var res = JSON.parse(await B.ev("(function(){var p=UGDaw.project(), c=UGDawModel.findClip(p,'" + cid + "').clip, b2=UGDawModel.barToTick(p,1), b3=UGDawModel.barToTick(p,2), lg=UGDaw.log().filter(function(e){return e.track===UGDawModel.findClip(p,'" + cid + "').track.id;}).map(function(e){return e.tick;}); return JSON.stringify({takes: c.ext.mtakes ? c.ext.mtakes.list.length : 0, post: lg.filter(function(t){return t>=b3;}).length, inR: lg.filter(function(t){return t>=b2&&t<b3;}).length});})()"));
    ok(stPost === "post" && res.takes === 2 && res.post > 0 && res.inR === 0, "postroll: state post, old take plays after the range, range silent, take B made", [stPost, res]);
    // 🧩
    await B.ev("UGDawPlay.ui().mode='take'; UGDawPlay.ui().cid='" + cid + "'; UGDawPlay.ui().compOpen = true; UGDaw.playp.host.render()"); await B.sleep(300);
    var cg = JSON.parse(await B.ev("JSON.stringify({cells: document.querySelectorAll('.dpl-cc').length, ovf: document.documentElement.scrollWidth > document.documentElement.clientWidth, h: Math.round((document.querySelector('.dpl-cc')||{getBoundingClientRect:function(){return {height:0};}}).getBoundingClientRect().height)})"));
    ok(cg.cells === 8 && !cg.ovf && cg.h >= 36, "🧩 grid: 2 takes × 4 bars, cells ≥ 36px, no page overflow", cg);
    await B.ev("document.querySelector('[data-pl=\"cc:0:A\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="cc:0:A"]'); await B.sleep(150);
    await B.tap('[data-pl="cok"]'); await B.sleep(300);
    var nt = await B.ev("UGDawModel.findClip(UGDaw.project(),'" + cid + "').clip.ext.mtakes.list.length");
    ok(nt === 3, "🧩 new comp take C", nt);
    // 🎼 コード進行を録る（ボタンをタップ）
    await B.ev("UGDawPlay.ui().ckOpen = true; UGDawPlay.ui().ckbars = 4; UGDawPlay.ui().cover = 'all'; UGDaw.playp.host.render()"); await B.sleep(200);
    await B.ev("document.querySelector('[data-pl=\"ckrec\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="ckrec"]'); await B.sleep(200);
    var t0 = null, g = 0; while (g++ < 200) { t0 = await B.ev("UGDawPlay.ui().crec && UGDawPlay.ui().crec.state !== 'wait' ? UGDawPlay.ui().crec.t0 : null"); if (t0) { break; } await B.sleep(30); }
    var seq = ["Am", "F", "G", "C"];
    for (k = 0; k < 4; k++) { await L.until(B, t0 + k * 2.4 + 0.03, 0.02); await B.ev("(function(){var b=[].filter.call(document.querySelectorAll('.dpl-ch'),function(x){return x.getAttribute('data-pl')==='ch:" + seq[k] + "';})[0]; if(b){b.scrollIntoView({block:'center'});} return !!b;})()"); await B.tap('[data-pl="ch:' + seq[k] + '"]'); }
    await B.sleep(Math.max(0, (t0 + 9.8 - (await B.ev("__qa.now()"))) * 1000 + 800));
    var cr = JSON.parse(await B.ev("JSON.stringify(UGDawPlay.ui().cres ? UGDawPlay.ui().cres.list.map(function(x){return x.name+'@'+(x.t/3840);}) : null)"));
    ok(cr && cr.join(",") === "Am@0,F@1,G@2,C@3", "tapped chords placed on bars 1-4", cr);
    await B.ev("document.querySelector('[data-pl=\"ckok\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="ckok"]'); await B.sleep(300);
    var ch = await B.ev("JSON.stringify(UGDaw.project().ext.xmChords)");
    ok(ch === JSON.stringify({ "0": "vi", "1": "IV", "2": "V", "3": "I" }), "confirm → song chords vi IV V I", ch);
    var ovf = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth");
    ok(!ovf, "no page overflow");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(L.exitCode());
})();
