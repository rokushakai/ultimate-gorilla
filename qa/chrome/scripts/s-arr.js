// §349 A65〜A67 の画面の確かめ（390px／PC）: 曲（12/8・16 小節・A4 B4 サビ8）→ 🎄 → 🎸 バンド → 🪄 → スタイル → 案 → 見本 → ✅
// 使い方: node s-arr.js [mobile|pc] [shot]
"use strict";
var path = require("path"), fs = require("fs");
var Q22 = path.join(__dirname, "..", "lib"), L = require(path.join(Q22, "lib")), ok = L.ok;
var MOB = (process.argv[2] || "mobile") === "mobile", SHOT = process.argv[3] === "shot";
(async function () {
  var B = await L.start({ mobile: MOB, http: MOB ? 8881 : 8882, cdp: MOB ? 9581 : 9582 }), n = 0;
  async function ev(js) { return B.ev(js); }
  async function tap(sel) { n++; if (MOB) { await B.tap(sel); } else { await B.click(sel); } await B.sleep(350); }
  try {
    console.log("s-arr (" + (MOB ? "390px" : "PC Studio") + ")");
    if (!MOB) { await ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    await ev("__qa.song({ name: 'ARR', bpm: 120, bars: 16, meter: [12, 8], chords: (function(){var o={},i,pr=['I','vi','IV','V'];for(i=0;i<16;i++){o[String(i)]=pr[i%4];}return o;})() })");
    await ev("(function(){var p=UGDaw.project(),M=UGDawModel; M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:8}); UGDaw.view.set(UGDaw.view.mode());})()");
    // 🎄 を開いて 🎸 バンドのタブ（ここまでは数えない: 既存の画面）
    await ev("UGDaw.state().view = 'xmas'; UGXmas.ui.tab = 'band'; UGDaw.xmas.host.render();"); await B.sleep(400);
    var j0 = await ev("JSON.stringify(UGDaw.project().tracks)"), u0 = Number(await ev("UGDaw.state().undo.length"));
    await tap('[data-xb="view:arr"]');
    ok(await ev("document.querySelectorAll('[data-xa^=\"style:\"]').length === 6"), "🪄 view: six styles");
    await tap('[data-xa="style:b68"]');
    ok(await ev("document.querySelectorAll('[data-xa^=\"pick:\"]').length === 3"), "three proposal cards");
    if (SHOT) { await B.shot(path.join(require(path.join(__dirname, "..", "lib", "env")).out("shots"), "arr-" + (MOB ? "m" : "pc") + "-1.png")); }
    await tap('[data-xa="pick:rich"]');
    ok(await ev("!!document.querySelector('[data-xb=\"apply\"]') && !!document.querySelector('.dxb-plan')"), "pick: preview table and ✅ shown");
    ok((await ev("JSON.stringify(UGDaw.project().tracks)")) === j0, "picking does not change the song");
    if (SHOT) { await B.shot(path.join(require(path.join(__dirname, "..", "lib", "env")).out("shots"), "arr-" + (MOB ? "m" : "pc") + "-2.png")); }
    await tap('[data-xb="apply"]');
    var bt = JSON.parse(await ev("JSON.stringify(UGDaw.project().tracks.filter(function(t){return t.ext&&t.ext.band;}).map(function(t){return t.ext.band;}))"));
    ok(bt.length >= 5 && Number(await ev("UGDaw.state().undo.length")) === u0 + 1, "✅: band tracks made, one undo step", bt);
    console.log("  OPS from the band tab: " + n + " (🪄 → スタイル → 案 → ✅)");
    var ovf = await ev("document.documentElement.scrollWidth > document.documentElement.clientWidth"); ok(!ovf, "no page overflow");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario stopped", e.message); }
  await L.stop(B);
  console.log(JSON.stringify(L.summary()));
  process.exit(L.exitCode());
})();
