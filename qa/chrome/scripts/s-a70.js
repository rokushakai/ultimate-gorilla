// §354 A70 🎶 仕上げ（Chrome・本物のタップ・390px／PC Studio の最小のスモーク）: 🎸 → 🪄 → 自然 → 🎶 → B → ✅ → ↶ ↷
// 使い方: node s-a70.js [mobile|pc]
"use strict";
var path = require("path");
var Q22 = path.join(__dirname, "..", "lib"), L = require(path.join(Q22, "lib")), ok = L.ok;
var S0 = require(path.join(require(path.join(__dirname, "..", "lib", "env")).REPO, "tests/arr-song.js"));
var MOB = (process.argv[2] || "mobile") === "mobile", tag = MOB ? "390px" : "PC";
var CH = "(function(){var o={},i,pr=['I','vi','IV','V'];for(i=0;i<16;i++){o[String(i)]=pr[i%4];}return o;})()";
var OVER = "function(proj){var tid=UGArr.melodyPick(UGDaw.project(),'').id,mm=UGArr.melodyMap(UGDaw.project(),tid),n=0,o=0;proj.tracks.forEach(function(t){if(!t.ext||(t.ext.band!=='bell'&&t.ext.band!=='harp'&&t.ext.band!=='piano')){return;}t.clips.forEach(function(c){c.notes.forEach(function(q){if(t.ext.band==='piano'&&q[3]>0.7){return;}var a=c.start+q[0],b=a+Math.max(1,q[1]),ov=0;mm.busy.forEach(function(z){ov+=Math.max(0,Math.min(b,z[1])-Math.max(a,z[0]));});n++;if(ov>30&&t.ext.band!=='piano'){o++;}});});});return {n:n,over:n?o/n:0};}";
(async function () {
  var B;
  console.log("s-a70 (" + tag + ")");
  async function tap(sel) { var e = await B.ev("!!document.querySelector(" + JSON.stringify(sel) + ")"); if (!e) { throw new Error("no " + sel); } if (MOB) { await B.tap(sel); } else { await B.click(sel); } await B.sleep(350); }
  async function S() { return JSON.parse(await B.ev("JSON.stringify({playing: UGDaw.isPlaying(), cs: UGArr.cmpState(UGDaw.xmas.host)})")); }
  async function waitFor(f, ms) { var t = Date.now(), s; for (;;) { s = await S(); if (f(s) || Date.now() - t > ms) { return s; } await B.sleep(100); } }
  function sig() { return B.ev("JSON.stringify(UGDaw.project().tracks.filter(function(t){return t.ext&&t.ext.band;}).map(function(t){return t.clips.map(function(c){return c.notes;});}))"); }
  try {
    var port = 8950 + Math.floor(Math.random() * 25);
    B = await L.start({ mobile: MOB, http: port, cdp: port + 1000 });
    if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    var notes = S0.a69Notes(5760, 1440);
    await B.ev("__qa.song({ name: 'A70', bpm: 120, bars: 16, meter: [12, 8], chords: " + CH + " })");
    await B.ev("(function(){var p=UGDaw.project(),M=UGDawModel,t=M.newTrack(p,'歌メロ',M.synthInstrument('pad')); M.newMidiClip(p,t,0," + 5760 * 16 + "," + JSON.stringify(notes) + ",'歌メロ'); M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:4}); M.addSection(p,{name:'ラストサビ',bar:13,bars:4}); UGDaw.flushSave&&UGDaw.flushSave(); UGDaw.state().view='arr'; UGDaw.view.set(UGDaw.view.mode());})()"); await B.sleep(500);
    await tap('[data-ar="band"]'); await tap('[data-xb="view:arr"]');
    ok(!(await B.ev("!!document.querySelector('[data-xa=\"mx:1\"]')")), tag + " OFF: no 🎶 row");
    await tap('[data-xa="ml:nat"]');
    ok(await B.ev("!!document.querySelector('[data-xa=\"mx:0\"].on') && !!document.querySelector('[data-xa=\"mx:1\"]')"), tag + " 自然: 🎶 仕上げ row, A69 のまま selected");
    var j0 = await B.ev("JSON.stringify(UGDaw.project().tracks)"), u0 = Number(await B.ev("UGDaw.state().undo.length"));
    await tap('[data-xa="mx:1"]');
    var rh = await B.ev("(function(){var e=document.querySelector('.dxa-roleh'); if(!e){return null;} var r=e.getBoundingClientRect(); return {t:e.textContent, w:r.width, vw:innerWidth, right:r.right};})()");
    ok(rh && /ラストサビ/.test(rh.t) && rh.right <= rh.vw + 1, tag + " 🎶 on: the section roles are explained and fit the width", rh);
    await B.ev("(document.querySelector('.dxa-roleh')||document.body).scrollIntoView({block:'center'})"); await B.sleep(200); await B.shot(path.join(require(path.join(__dirname, "..", "lib", "env")).out("shots"), "shot-a70-mx-" + (MOB ? "mobile" : "pc") + ".png"));
    await tap('[data-xa="cmp:std"]'); var s = await waitFor(function (x) { return x.playing && x.cs.which === "std" && x.cs.st === "play"; }, 10000);
    ok(s.playing && s.cs.which === "std", tag + " B plays with 🎶", s.cs);
    var pv = JSON.parse(await B.ev("JSON.stringify((" + OVER + ")(UGArr.ui().cmp.cache.std.shadow))"));
    ok(pv.n > 0 && pv.over === 0, tag + " B preview: bell/harp over the singing 0 %", pv);
    var shB = await B.ev("JSON.stringify(UGArr.ui().cmp.cache.std.shadow.tracks.filter(function(t){return t.ext&&t.ext.band;}).map(function(t){return t.clips.map(function(c){return c.notes;});}))");
    ok((await B.ev("JSON.stringify(UGDaw.project().tracks)")) === j0, tag + " listening did not change the song");
    await tap('[data-xa="cmpApply"]');
    ok((await sig()) === shB && Number(await B.ev("UGDaw.state().undo.length")) === u0 + 1 && !(await B.ev("UGDaw.isPlaying()")), tag + " ✅: the song has the B (🎶) MIDI that was heard, one undo step");
    ok(await B.ev("UGDaw.project().ext.band.arr.mx === 1"), tag + " the choice mx:1 is saved in the song");
    var j1 = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    await tap('[data-xa="cmpUndo"]'); ok((await B.ev("JSON.stringify(UGDaw.project().tracks)")) === j0, tag + " ↶: back");
    await tap('[data-xb="redo"]'); ok((await B.ev("JSON.stringify(UGDaw.project().tracks)")) === j1, tag + " ↷: 🎶 again");
    await tap('[data-xa="mx:0"]'); ok(!(await B.ev("!!UGArr.ui().cmp.cache.std")) && (await B.ev("UGArr.ui().set.mx")) === 0, tag + " back to A69 のまま: old previews dropped");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, tag + " no console errors", errs);
    ok(!(await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth")), tag + " no page overflow");
    await B.shot(path.join(require(path.join(__dirname, "..", "lib", "env")).out("shots"), "shot-a70-" + (MOB ? "mobile" : "pc") + ".png"));
    await L.stop(B);
  } catch (e) { ok(false, tag + " scenario stopped", e.message); try { await L.stop(B); } catch (e2) {} }
  console.log(JSON.stringify(L.summary()));
  process.exit(L.exitCode());
})();
