// §353 A69 歌メロ連動（Chrome・本物のタップ・390px／PC Studio）: 🎸 → 🪄 → 自然 → A/B/C → ✅ → ↶ ↷・積極的・4/4・操作の数
// 使い方: node s-a69.js [mobile|pc]
"use strict";
var path = require("path");
var Q22 = path.join(__dirname, "..", "lib"), L = require(path.join(Q22, "lib")), ok = L.ok;
var S0 = require(path.join(require(path.join(__dirname, "..", "lib", "env")).REPO, "tests/arr-song.js"));
var MOB = (process.argv[2] || "mobile") === "mobile", tag = MOB ? "390px" : "PC";
var CH = "(function(){var o={},i,pr=['I','vi','IV','V'];for(i=0;i<16;i++){o[String(i)]=pr[i%4];}return o;})()";
// ページの中: 飾り（ベル・ハープ）のうち、歌が鳴っている所に 30 tick より長く重なる音の割合（主旋律は UGArr.melodyMap）
var OVER = "function(proj){var tid=UGArr.melodyPick(UGDaw.project(),'').id,mm=UGArr.melodyMap(UGDaw.project(),tid),n=0,o=0;proj.tracks.forEach(function(t){if(!t.ext||(t.ext.band!=='bell'&&t.ext.band!=='harp')){return;}t.clips.forEach(function(c){c.notes.forEach(function(q){var a=c.start+q[0],b=a+Math.max(1,q[1]),ov=0;mm.busy.forEach(function(z){ov+=Math.max(0,Math.min(b,z[1])-Math.max(a,z[0]));});n++;if(ov>30){o++;}});});});return {n:n,over:n?Math.round(o/n*1000)/1000:0};}";
async function page(meter) {
  var port = 8950 + Math.floor(Math.random() * 25), B = await L.start({ mobile: MOB, http: port, cdp: port + 1000 });
  if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
  var tpb = meter[0] === 12 ? 5760 : 3840, U = meter[0] === 12 ? 1440 : 960, notes = S0.a69Notes(tpb, U);
  await B.ev("__qa.song({ name: 'A69', bpm: 120, bars: 16, meter: " + JSON.stringify(meter) + ", chords: " + CH + " })");
  await B.ev("(function(){var p=UGDaw.project(),M=UGDawModel,t=M.newTrack(p,'歌メロ',M.synthInstrument('pad')); M.newMidiClip(p,t,0," + tpb * 16 + "," + JSON.stringify(notes) + ",'歌メロ'); M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:8}); UGDaw.flushSave&&UGDaw.flushSave(); UGDaw.state().view='arr'; UGDaw.view.set(UGDaw.view.mode());})()"); await B.sleep(500);
  return B;
}
(async function () {
  var B, taps = 0, scrolls = 0, views = 0, last = "";
  console.log("s-a69 (" + tag + ")");
  async function where() { return B.ev("UGDaw.state().view + '/' + (window.UGXmas ? UGXmas.ui.tab : '') + '/' + (window.UGBand ? UGBand.ui().view : '')"); }
  async function tap(sel) {
    var vis = await B.ev("(function(){var e=document.querySelector(" + JSON.stringify(sel) + "); if(!e){return 'none';} var r=e.getBoundingClientRect(); return (r.top>=0 && r.bottom<=innerHeight && r.height>0) ? 'in' : 'out';})()");
    if (vis === "none") { throw new Error("no " + sel); }
    if (vis === "out") { scrolls++; }
    if (MOB) { await B.tap(sel); } else { await B.click(sel); } taps++; await B.sleep(350);
    var w = await where(); if (w !== last) { views++; last = w; }
  }
  async function S() { return JSON.parse(await B.ev("JSON.stringify({playing: UGDaw.isPlaying(), cs: UGArr.cmpState(UGDaw.xmas.host), tick: Math.floor(UGDaw.playTick()), tick0: UGDaw.player() ? UGDaw.player().segs[0].tick0 : -1, st: (document.querySelector('.dxa-cst')||{}).textContent})")); }
  async function waitFor(f, ms) { var t = Date.now(), s; for (;;) { s = await S(); if (f(s) || Date.now() - t > ms) { return s; } await B.sleep(100); } }
  try {
    // ---------- 1. 12/8: 🎸 → 🪄 → 自然 → A → B → C → B → ✅（操作の数）----------
    B = await page([12, 8]); last = await where();
    await tap('[data-ar="band"]'); await tap('[data-xb="view:arr"]');
    var row = await B.ev("(function(){var e=document.querySelector('[data-xa=\"ml:nat\"]'); if(!e){return null;} var r=e.getBoundingClientRect(), c=document.querySelector('[data-xa=\"cmp:std\"]').getBoundingClientRect(); return {top:Math.round(r.top), bottom:Math.round(r.bottom), h:innerHeight, below: r.top > c.bottom, w: Math.round(r.width), hh: Math.round(r.height)};})()");
    ok(row && row.below, tag + " 🪄: 歌メロ連動 row right below the A/B/C compare", row);
    ok(await B.ev("!!document.querySelector('[data-xa=\"ml:off\"].on')"), tag + " OFF is selected at first");
    var j0 = await B.ev("JSON.stringify(UGDaw.project().tracks)"), u0 = Number(await B.ev("UGDaw.state().undo.length"));
    await tap('[data-xa="ml:nat"]');
    var mt = await B.ev("(document.querySelector('[data-xa=\"mt:auto\"]')||{}).textContent || ''");
    ok(/自動: 歌メロ/.test(mt) && /候補 2/.test(mt), tag + " 自然: 主旋律 自動: 歌メロ (2 candidates: the pad track of the song and 歌メロ)", mt);
    await tap('[data-xa="cmp:simple"]'); var s = await waitFor(function (x) { return x.playing && x.tick > 2 * 5760 + 300; }, 9000);
    ok(s.playing && s.cs.which === "simple", tag + " A plays (自然)", s.st);
    var bA = Number(await B.ev("UGDawModel.tickToBar(UGDaw.project(), UGDaw.playTick()).bar - 1"));
    await tap('[data-xa="cmp:std"]'); s = await S();
    ok(s.playing && s.cs.which === "std" && s.tick0 === bA * 5760, tag + " B from the same bar (" + (bA + 1) + ")", [bA, s.tick0]);
    await tap('[data-xa="cmp:rich"]'); s = await S(); ok(s.playing && s.cs.which === "rich", tag + " C plays");
    var oc = JSON.parse(await B.ev("JSON.stringify((" + OVER + ")(UGArr.ui().cmp.cache.rich.shadow))"));
    var oo = JSON.parse(await B.ev("(function(){var s=JSON.parse(JSON.stringify(UGArr.ui().set)); s.ml='off'; s.plan='rich'; var r=UGArr.plan(UGDaw.project(), s); return JSON.stringify((" + OVER + ")(r.shadow));})()"));
    ok(oo.n > 0 && oo.over >= 0.3 && oc.over <= 0.05, tag + " C (自然): bell/harp over the singing " + Math.round(oo.over * 100) + "% (OFF) → " + Math.round(oc.over * 100) + "%", [oo, oc]);
    await tap('[data-xa="cmp:std"]'); var shB = await B.ev("JSON.stringify(UGArr.ui().cmp.cache.std.shadow.tracks.filter(function(t){return t.ext&&t.ext.band;}).map(function(t){return t.clips.map(function(c){return c.notes;});}))");
    ok((await B.ev("JSON.stringify(UGDaw.project().tracks)")) === j0, tag + " listening did not change the song");
    await tap('[data-xa="cmpApply"]');
    var shA = await B.ev("JSON.stringify(UGDaw.project().tracks.filter(function(t){return t.ext&&t.ext.band;}).map(function(t){return t.clips.map(function(c){return c.notes;});}))");
    ok(shA === shB && Number(await B.ev("UGDaw.state().undo.length")) === u0 + 1 && !(await B.ev("UGDaw.isPlaying()")), tag + " ✅: the song has exactly the B (自然) MIDI that was heard, one undo step");
    console.log("  ops: taps " + taps + ", scrolls " + scrolls + ", view changes " + views);
    ok(taps === 8, tag + " operations: 8 taps (A68 = 7 + 自然), scrolls " + scrolls + ", views " + views, { taps: taps, scrolls: scrolls, views: views });
    var j1 = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    await tap('[data-xa="cmpUndo"]'); ok((await B.ev("JSON.stringify(UGDaw.project().tracks)")) === j0, tag + " ↶: back");
    await tap('[data-xb="redo"]'); ok((await B.ev("JSON.stringify(UGDaw.project().tracks)")) === j1, tag + " ↷: 自然 again");
    // 積極的に変える → 見本をすてる → A が鳴る
    await tap('[data-xa="ml:act"]'); ok(!(await B.ev("!!UGArr.ui().cmp.cache.std")), tag + " 積極的: the old previews are dropped");
    await tap('[data-xa="cmp:simple"]'); s = await waitFor(function (x) { return x.playing; }, 5000); ok(s.playing && s.cs.which === "simple", tag + " 積極的: A plays");
    await tap('[data-xa="cmpStop"]'); s = await S(); ok(!s.playing && /停止中/.test(s.st), tag + " ⏹ stops");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, tag + " 12/8: no console errors", errs);
    ok(!(await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth")), tag + " no page overflow");
    await B.shot(path.join(require(path.join(__dirname, "..", "lib", "env")).out("shots"), "shot-a69-" + (MOB ? "mobile" : "pc") + ".png"));
    await L.stop(B);
    // ---------- 2. 4/4: 積極的 → C ----------
    B = await page([4, 4]); last = await where();
    await tap('[data-ar="band"]'); await tap('[data-xb="view:arr"]'); await tap('[data-xa="ml:act"]'); await tap('[data-xa="cmp:rich"]');
    s = await waitFor(function (x) { return x.playing; }, 5000);
    var o4 = JSON.parse(await B.ev("JSON.stringify((" + OVER + ")(UGArr.ui().cmp.cache.rich.shadow))"));
    ok(s.playing && s.cs.which === "rich" && o4.over <= 0.05, tag + " 4/4 積極的: C plays, bell/harp over the singing " + Math.round(o4.over * 100) + "%", o4);
    await tap('[data-xa="cmpStop"]');
    var errs4 = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs4.length === 0, tag + " 4/4: no console errors", errs4);
    await L.stop(B);
  } catch (e) { ok(false, tag + " scenario stopped", e.message); try { await L.stop(B); } catch (e2) {} }
  console.log(JSON.stringify(L.summary()));
  process.exit(L.exitCode());
})();
