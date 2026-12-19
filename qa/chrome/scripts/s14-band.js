// S14: §347 A41〜A43 の最小の起動確認（390px）: 🎸 バンド伴奏の入口 → タブ → 見本 → ▶ 作ったら → 確定 → ↶。📐 のパネル。コンソールのエラー・はみ出し
"use strict";
var L = require("../lib/lib"), ok = L.ok;
(async function () {
  var B;
  try {
    B = await L.start({ mobile: process.env.PC ? false : true, http: 8784, cdp: 9493 });
    console.log("S14 band (" + (process.env.PC ? "pc" : "mobile") + ")");
    await B.ev("__qa.song({ name: 'S14', bpm: 112, bars: 16, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V', '4': 'I', '5': 'vi', '6': 'IV', '7': 'V', '8': 'IV', '9': 'V', '10': 'iii', '11': 'vi', '12': 'IV', '13': 'V', '14': 'I', '15': 'I' } })");
    await B.ev("(function(){var p=UGDaw.project(), M=UGDawModel; M.addSection(p,{name:'Aメロ',bar:1,bars:8}); M.addSection(p,{name:'サビ',bar:9,bars:8}); UGDaw.render && UGDaw.render();})()");
    await B.ev("UGDaw.state().view='arr'; UGDaw.xmas.host.back()"); await B.sleep(300);
    var hasBtn = await B.ev("!!document.querySelector('[data-ar=\"band\"]')");
    ok(hasBtn, "arrangement tool row has 🎸 バンド伴奏");
    await B.tap('[data-ar="band"]'); await B.sleep(400);
    var st = JSON.parse(await B.ev("JSON.stringify({tab: UGXmas.ui.tab, parts: document.querySelectorAll('.dxb-part').length, ids: [].map.call(document.querySelectorAll('.dxb-part .dxb-on'), function(b){return b.getAttribute('data-xb').slice(3)+(b.classList.contains('on')?'+':'-');}), ovf: document.documentElement.scrollWidth > document.documentElement.clientWidth, vw: document.documentElement.clientWidth})"));
    // v3.14（A65）: 楽器は 9 行（元の 5 つ ＋ ストリングス・ハープ・ベル・パッド）。元の 5 つはそのまま先頭・新しい 4 つは OFF ではじまる
    ok(st.tab === "band" && st.parts === 9 && !st.ovf, "band tab opens: 9 instrument rows (v3.14), no horizontal overflow", st);
    ok(st.ids.slice(5).join() === "str-,harp-,bell-,pad-", "the 4 new rows (str/harp/bell/pad) are listed last and start OFF", st.ids);
    ok(st.ids.slice(0, 5).map(function (x) { return x.slice(0, -1); }).join() === "drums,bass,piano,gtr,uke", "the first 5 rows are the v3.13 instruments in the same order", st.ids);
    var small = await B.ev("[].filter.call(document.querySelectorAll('.dxb button'), function(b){var r=b.getBoundingClientRect(); return r.width>0 && (r.height<32 || r.right>document.documentElement.clientWidth+1);}).map(function(b){return b.textContent.slice(0,12)+':'+Math.round(b.getBoundingClientRect().height);})");
    ok(small.length === 0, "band buttons ≥ 32px tall and inside the screen", small);
    await B.tap('[data-xb="view:secs"]'); await B.sleep(200); await B.tap('[data-xb="rec"]'); await B.sleep(200);
    var g = JSON.parse(await B.ev("JSON.stringify({cells: document.querySelectorAll('.dxb-cell').length, ovf: document.documentElement.scrollWidth > document.documentElement.clientWidth})"));
    ok(g.cells >= 10 && !g.ovf, "section grid + おすすめの起伏, no overflow", g);
    var before = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    await B.tap('[data-xb="plan"]'); await B.sleep(400);
    var pl = await B.ev("(document.querySelector('.dxb-plan')||{}).textContent||''");
    ok(/見本/.test(pl) && (await B.ev("JSON.stringify(UGDaw.project().tracks)")) === before, "plan shown, song unchanged", pl.slice(0, 120));
    await B.ev("UGDaw.clearLog()"); await B.tap('[data-xb="hear:new"]'); await B.sleep(2500);
    var lg = JSON.parse(await B.ev("JSON.stringify({playing: UGDaw.isPlaying(), msg: UGDaw.state().msg || '', band: UGDaw.log().filter(function(e){var t=(UGDaw.player()&&UGDaw.player().shadow)?UGDawModel.findTrack(UGDaw.player().shadow,e.track):null; return t&&t.ext&&t.ext.band;}).length, n: UGDaw.log().length, fb: UGDaw.log().filter(function(e){return e.fb;}).length})"));
    ok(lg.playing && lg.band > 0, "▶ 作ったら plays the shadow song (notes of the new band tracks are scheduled)", lg);
    var hp = JSON.parse(await B.ev("JSON.stringify({playing: !!UGDaw.state().playing || !!(UGDaw.playing && UGDaw.playing()), same: JSON.stringify(UGDaw.project().tracks) === " + JSON.stringify(before) + "})"));
    var snd = await B.ev("(__qa.snd||[]).length");
    ok(hp.same, "▶ 作ったら does not change the song", hp);
    console.log("   preview sounds logged:", snd);
    await B.tap('[data-xb="hear:new"]'); await B.sleep(200);
    await B.tap('[data-xb="apply"]'); await B.sleep(500);
    var ap = JSON.parse(await B.ev("JSON.stringify({bt: UGDaw.project().tracks.filter(function(t){return t.ext&&t.ext.band;}).map(function(t){return t.name+':'+t.clips.length;}), msg: (document.querySelector('.dxb .dxm-msg')||document.querySelector('.daw-msg')||{}).textContent})"));
    ok(ap.bt.length >= 3, "確定: band tracks created", ap);
    await B.tap('[data-xb="undo"]'); await B.sleep(400);
    var un = await B.ev("UGDaw.project().tracks.filter(function(t){return t.ext&&t.ext.band;}).length");
    ok(un === 0, "↶ removes the band tracks", un);
    // 📐 のパネル（ギター）
    await B.ev("UGDaw.xmas.host.back()"); await B.sleep(200);
    await B.ev("UGDaw.playp.open('', { inst: 'gtr' }); UGDaw.playp.host.render()"); await B.sleep(300);
    var my = JSON.parse(await B.ev("JSON.stringify({my: !!document.querySelector('.dpl-my'), ovf: document.documentElement.scrollWidth > document.documentElement.clientWidth})"));
    ok(my.my && !my.ovf, "📐 panel in the guitar play view, no overflow", my);
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(L.exitCode());
})();
