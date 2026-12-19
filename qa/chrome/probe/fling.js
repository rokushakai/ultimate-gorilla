// 診断: ストラム（速いタッチの横こすり）のすぐあとのタップで click が届くか ＋ Chrome の中のジェスチャー（GestureFlingStart など）をトレースで見る
//   回帰の 910 件には入らない（観測だけ）。2026-12 Codex が Linux Chromium 156 で特定した
//   「GestureFlingStart → 次のタップ → GestureFlingCancel → タップの抑止 → click 欠落」を、ほかの環境で確かめるため
// 使い方: node qa/chrome/probe/fling.js [--pc] [--hold 95] [--after stop300|stop0|cancel0] [--n 5]
//   --hold: strum() の holdMs（0 ＝ 今までどおり すぐ離す）
//   --after: stop300 ＝ こすって 300ms 後に ⏹（s13）・stop0 ＝ すぐ ⏹（s15）・cancel0 ＝ すぐ ✖（s5）
// 出力: 1 行 1 試行の JSON（click・録音の終わり・新しいクリップ・ジェスチャーの数・最後の move → touchEnd の時間）と まとめ
"use strict";
var L = require("../lib/lib"), C = L.C;
var argv = process.argv.slice(2);
function opt(k, d) { var i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; }
var PC = argv.indexOf("--pc") >= 0, HOLD = Number(opt("--hold", 0)), AFTER = opt("--after", "stop300"), N = Number(opt("--n", 5));
(async function () {
  var B, rows = [], code = 0;
  try {
    B = await L.start({ mobile: !PC, http: 8851, cdp: 9551 });
    await B.ev("__qa.song({ name: 'FL', bpm: 100, bars: 4, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    await B.ev("UGDaw.state().cue = 0; UGDaw.state().view='arr'; UGDaw.xmas.host.back()"); await B.sleep(300);
    await B.tap('[data-flow="play"]'); await L.waitFor(B, "UGDaw.state().view === 'play'", { ms: 3000 });
    await B.ev("UGDawPlay.act(UGDaw.playp.host, 'inst:uke')"); await B.sleep(200);
    var ver = await B.send("Browser.getVersion");
    console.log("fling probe  " + (PC ? "pc" : "mobile") + "  hold " + HOLD + "  after " + AFTER + "  n " + N + "  " + (ver.result ? ver.result.product : ""));
    for (var k = 0; k < N; k++) {
      await B.ev("UGDaw.stop(); document.querySelector('.dpl-pad').scrollIntoView({block:'center'})"); await B.sleep(200);
      var c0 = JSON.parse(await B.ev("JSON.stringify([].concat.apply([], UGDaw.project().tracks.map(function(t){return t.clips.map(function(c){return c.id;});})))"));
      await B.tap('[data-pl="rec"]'); var r = await L.waitRec(B, "count");
      await L.until(B, r.t0 + 0.2, 0.02);
      var gt = await B.gtStart();
      var sm = await L.strum(B, "down", 8, { holdMs: HOLD, obs: true });
      if (AFTER === "stop300") { await B.sleep(300); }
      var sel = AFTER === "cancel0" ? '[data-pl="cancel"]' : '[data-pl="stop"]';
      var so = await B.tapObs(sel, { label: "probe-" + AFTER });
      var end = await L.waitRec(B, null, 2500, { soft: true });
      var tr = gt && gt.ok ? await B.gtStop() : { err: gt && gt.err };
      var mk = JSON.parse(await B.ev("(function(){var u=UGDawPlay.ui(), f=u.last?UGDawModel.findClip(UGDaw.project(),u.last.cid):null; return JSON.stringify({last:u.last?u.last.cid:'', n:f?f.clip.notes.length:0, notes:f?f.clip.notes.slice(0,5).map(function(x){return x[0]+'/'+x[1]+'/'+x[2];}):[], rec:UGDawPlay.rec()?UGDawPlay.rec().state:null});})()"));
      var made = AFTER === "cancel0" ? (c0.indexOf(mk.last) >= 0 || !mk.last) : c0.indexOf(mk.last) < 0 && mk.n > 0;
      var fl = tr.gs ? { start: tr.gs.GestureFlingStart || 0, cancel: tr.gs.GestureFlingCancel || 0, tap: tr.gs.GestureTap || 0, sup: tr.sup, tl: tr.tl } : tr;
      var row = { k: k + 1, clicked: so.clicked, clickOnEl: so.clickOnEl, ended: !(end && end.timeout), madeOk: made, n: mk.n, notes: mk.notes, gapNode: sm.gapNode, gapBrowser: sm.br && sm.br.gap, moves: sm.br && sm.br.moves, fling: fl, order: so.order };
      rows.push(row); console.log(JSON.stringify(row));
      if (k === 0 && tr.names) { C.diag("fling-trace-" + (PC ? "pc" : "mobile") + "-h" + HOLD + "-" + AFTER, tr); }
      await B.ev("UGDaw.stop()"); await B.sleep(300);
    }
  } catch (e) { console.log("probe crashed: " + e.message); code = 1; }
  var sum = { pc: PC, hold: HOLD, after: AFTER, n: rows.length, clicked: rows.filter(function (r) { return r.clicked; }).length, ok: rows.filter(function (r) { return r.clicked && r.ended && r.madeOk; }).length,
    flingStart: rows.filter(function (r) { return r.fling && r.fling.start > 0; }).length,
    gapBrowser: rows.map(function (r) { return r.gapBrowser; }), gapNode: rows.map(function (r) { return r.gapNode; }) };
  console.log("SUMMARY " + JSON.stringify(sum));
  if (B) { await L.stop(B); }
  process.exit(code);
})();
