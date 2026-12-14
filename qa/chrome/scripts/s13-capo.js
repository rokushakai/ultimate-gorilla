// S13: A37 実機 QA のカポ 2 つのモード（390px・タッチ）: ボタン・表示・録った高さ・はみ出し・自動追従でフレットの数が変わるか
"use strict";
var L = require("../lib/lib"), ok = L.ok, path = require("path"), os = require("os");
var ROOT = process.env.UG_ROOT || L.REPO;
(async function () {
  var B;
  try {
    B = await L.start({ root: ROOT, mobile: process.env.PC ? false : true, http: 8783, cdp: 9492 });
    console.log("S13 capo modes (" + (process.env.PC ? "pc" : "mobile") + ")");
    await B.ev("localStorage.removeItem('ultimateGorillaDawPlayV1')");
    await B.ev("__qa.song({ name: 'S13', bpm: 100, bars: 4, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    await B.ev("UGDaw.state().cue = 0");
    await B.tap('[data-ar="addTrack"]'); await B.sleep(300); await B.tap('[data-ar="addPlayG"]'); await B.sleep(500);
    // 設定を開いて カポ 2・形で（タップで）
    await B.ev("document.querySelector('.dpl-set').open = true"); await B.sleep(100);
    await B.tap('[data-pl="capo:1"]'); await B.sleep(150); await B.ev("document.querySelector('.dpl-set').open = true"); await B.tap('[data-pl="capo:1"]'); await B.sleep(150);
    var st0 = JSON.parse(await B.ev("JSON.stringify({c: UGDawPlay.ui().capo, m: UGDawPlay.ui().cmode, info: (document.querySelector('.dpl-cinfo')||{}).textContent})"));
    ok(st0.c === 2 && st0.m === "snd" && /押さえる形 B♭ → 🔊 鳴る音 C/.test(st0.info), "default 🔊 鳴る音で, capo 2 by taps; the line shows shape B♭ → sound C", st0);
    await B.ev("document.querySelector('.dpl-set').open = true"); await B.tap('[data-pl="cmode:form"]'); await B.sleep(200);
    if (await B.ev("UGDawPlay.ui().auto")) { await B.tap('[data-pl="auto"]'); await B.sleep(150); }
    var bt = JSON.parse(await B.ev("JSON.stringify([].map.call(document.querySelectorAll('.dpl-ch'), function(b){ var r=b.getBoundingClientRect(); return {t: b.textContent, d: b.getAttribute('data-pl'), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), song: b.classList.contains('dpl-chsong')}; }))"));
    var vw = await B.ev("document.documentElement.clientWidth");
    console.log("   buttons:", bt.map(function (b) { return b.t + "=" + b.d + (b.song ? "*" : ""); }).join(" "));
    ok(bt.some(function (b) { return b.t === "C→D" && b.d === "ch:D"; }) && bt.some(function (b) { return b.t === "B♭→C" && b.d === "ch:C" && b.song; }), "✋ 形で: buttons show shape → sound (C→D), song chords are marked (B♭→C)", bt.slice(0, 6));
    ok(bt.every(function (b) { return b.h >= 44 && b.r <= vw; }), "every chord button is ≥ 44 px tall and inside the screen (" + vw + " px)", bt.map(function (b) { return [b.w, b.h, b.r]; }));
    var ovf = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth");
    ok(!ovf, "no horizontal overflow");
    // C の形をタップ → こすって録る
    var cx = await B.ev("(function(){var b=[].filter.call(document.querySelectorAll('.dpl-ch'),function(x){return x.textContent==='C→D';})[0]; b.scrollIntoView({block:'center'}); var r=b.getBoundingClientRect(); return JSON.stringify({x:r.left+r.width/2,y:r.top+r.height/2});})()");
    cx = JSON.parse(cx); await B.touch("touchStart", [cx]); await B.touch("touchEnd", []); await B.sleep(250);
    var lab = JSON.parse(await B.ev("JSON.stringify({ch: UGDawPlay.ui().chord, info: document.querySelector('.dpl-cinfo').textContent, frets: [].map.call(document.querySelectorAll('.dpl-str span'), function(s){return s.innerHTML.split('<br>')[1];}).join('')})"));
    ok(lab.ch === "D" && /押さえる形 C → 🔊 鳴る音 D/.test(lab.info) && lab.frets === "×32010", "tapping C→D: sound D, line 'shape C → sound D', the strings show the C shape (×32010 from the capo)", lab);
    await B.ev("document.querySelector('.dpl-pad').scrollIntoView({block:'center'})"); await B.sleep(100);
    await B.tap('[data-pl="rec"]'); var r = await L.waitRec(B, "count");
    await B.ev("__qa.clear()");
    await L.until(B, r.t0 + 0.2, 0.02); await L.strum(B, "down", 8);
    await B.sleep(300); await B.tap('[data-pl="stop"]'); await B.sleep(500);
    var g = JSON.parse(await B.ev("(function(){var u=UGDawPlay.ui(), f=u.last?UGDawModel.findClip(UGDaw.project(),u.last.cid):null; return JSON.stringify({p: f?f.clip.notes.map(function(n){return n[2];}):[], perf: f?{capo:f.clip.ext.perf.capo, cmode:f.clip.ext.perf.cmode}:null, snd: __qa.snd.filter(function(s){return s.k==='n';}).map(function(s){return s.m;}).slice(0,5)});})()"));
    ok(g.p.slice(0, 5).join(",") === "50,54,57,62,66" && g.snd.join(",") === "50,54,57,62,66" && g.perf.capo === 2 && g.perf.cmode === "form", "touch strum with the C shape at capo 2 (✋ 形で): heard and recorded D = 50 54 57 62 66", g);
    // 自動追従（再生）: フレットの数が曲のコードに合わせて変わる
    await B.ev("UGDaw.stop(); UGDaw.state().cue = 0"); await B.ev("document.querySelector('[data-pl=\"auto\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="auto"]'); await B.sleep(150);
    await B.ev("UGDaw.play()"); var seen = {}, t1 = Date.now();
    while (Date.now() - t1 < 7000) { var s = await B.ev("(function(){return UGDawPlay.ui().chord + '|' + document.querySelector('.dpl-cinfo').textContent.replace(/[^A-Za-z♭#→ 形音]/g,'') + '|' + [].map.call(document.querySelectorAll('.dpl-str span'), function(x){return x.innerHTML.split('<br>')[1];}).join('');})()"); seen[s] = 1; await B.sleep(120); }
    await B.ev("UGDaw.stop()");
    var sk = Object.keys(seen); console.log("   follow:", sk.join("  "));
    ok(sk.some(function (k) { return /^C\|/.test(k); }) && sk.some(function (k) { return /^Am\|/.test(k); }) && sk.every(function (k) { var a = k.split("|"); return a[2] && a[2] !== ""; }) && new Set(sk.map(function (k) { return k.split("|")[2]; })).size >= 2, "🎼 曲のコードに合わせる while playing: the sound follows the song (C, Am…), the line and the fret numbers change with it", sk);
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(0);
})();
