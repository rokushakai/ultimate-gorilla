// A68: 3 案を順に聴いて 1 つに決めるまでの操作の数を実測する（本物のタップ・390px／PC）
// 使い方: node s-ops.js a65|a68 [mobile|pc]
"use strict";
var path = require("path");
var Q22 = path.join(__dirname, "..", "lib"), L = require(path.join(Q22, "lib")), ok = L.ok;
var FLOW = process.argv[2] || "a65", MOB = (process.argv[3] || "mobile") === "mobile";
var CH = "(function(){var o={},i,pr=['I','vi','IV','V'];for(i=0;i<16;i++){o[String(i)]=pr[i%4];}return o;})()";
(async function () {
  var port = 8930 + Math.floor(Math.random() * 20), B = await L.start({ mobile: MOB, http: port, cdp: port + 1000 }), log = [], taps = 0, scrolls = 0, views = 0, lastView = "";
  if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
  await B.ev("__qa.song({ name: 'OPS', bpm: 120, bars: 16, meter: [12, 8], chords: " + CH + " })");
  await B.ev("(function(){var p=UGDaw.project(),M=UGDawModel; M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:8}); UGDaw.state().view='arr'; UGDaw.view.set(UGDaw.view.mode());})()"); await B.sleep(500);
  async function where() { return B.ev("UGDaw.state().view + '/' + (window.UGXmas ? UGXmas.ui.tab : '') + '/' + (window.UGBand ? UGBand.ui().view : '')"); }
  lastView = await where();
  async function tap(sel, what) {
    var vis = await B.ev("(function(){var e=document.querySelector(" + JSON.stringify(sel) + "); if(!e){return 'none';} var r=e.getBoundingClientRect(); return (r.top>=0 && r.bottom<=innerHeight && r.height>0) ? 'in' : 'out';})()");
    if (vis === "none") { throw new Error("no " + sel); }
    if (vis === "out") { scrolls++; }
    if (MOB) { await B.tap(sel); } else { await B.click(sel); } taps++; await B.sleep(700);
    var w = await where(); if (w !== lastView) { views++; lastView = w; }
    var st = JSON.parse(await B.ev("JSON.stringify({pick: UGArr.ui().pick, hearBand: UGBand.ui().hear ? UGBand.ui().hear.which : '', playing: UGDaw.isPlaying(), cmp: UGArr.ui().cmp ? (UGArr.ui().cmp.which || '') : ''})"));
    log.push({ n: taps, what: what, scroll: vis === "out", view: w, st: st });
    console.log("  " + taps + ". " + what + (vis === "out" ? "  (scroll)" : "") + "  " + w + "  " + JSON.stringify(st));
  }
  try {
    console.log("ops " + FLOW + " " + (MOB ? "390px" : "PC"));
    await tap('[data-ar="band"]', "🎸 バンド伴奏 を開く");
    await tap('[data-xb="view:arr"]', "🪄 おまかせ編曲");
    var tFirst = 0;
    if (FLOW === "a65") {
      await tap('[data-xa="pick:simple"]', "案 シンプル"); await tap('[data-xb="hear:new"]', "▶ 作ったら（A を聴く）"); tFirst = taps;
      await tap('[data-xa="pick:std"]', "案 スタンダード"); await tap('[data-xb="hear:new"]', "⏹（まだ A が鳴っているので止める）"); await tap('[data-xb="hear:new"]', "▶ 作ったら（B を聴く）");
      await tap('[data-xa="pick:rich"]', "案 リッチ"); await tap('[data-xb="hear:new"]', "⏹"); await tap('[data-xb="hear:new"]', "▶ 作ったら（C を聴く）");
      await tap('[data-xa="pick:std"]', "案 スタンダード（決める案に戻る）"); await tap('[data-xb="apply"]', "✅ 確定");
    } else {
      await tap('[data-xa="cmp:simple"]', "▶ A シンプル"); tFirst = taps;
      await tap('[data-xa="cmp:std"]', "▶ B スタンダード"); await tap('[data-xa="cmp:rich"]', "▶ C リッチ");
      await tap('[data-xa="cmp:std"]', "▶ B スタンダード（決める案に戻る）"); await tap('[data-xa="cmpApply"]', "✅ この編曲にする");
    }
    var u = Number(await B.ev("UGDaw.state().undo.length")), bt = Number(await B.ev("UGDaw.project().tracks.filter(function(t){return t.ext&&t.ext.band;}).length"));
    ok(u === 1 && bt > 0, FLOW + ": applied with one undo step", [u, bt]);
    var per = FLOW === "a65" ? 3 : 1;
    console.log(JSON.stringify({ flow: FLOW, mode: MOB ? "390px" : "PC", taps: taps, scrolls: scrolls, views: views, untilFirstSound: tFirst, perSwitch: per, log: log.map(function (e) { return e.n + ":" + e.what + (e.scroll ? "(scroll)" : ""); }) }));
  } catch (e) { ok(false, "stopped", e.message); }
  await L.stop(B); console.log(JSON.stringify(L.summary())); process.exit(L.exitCode());
})();
