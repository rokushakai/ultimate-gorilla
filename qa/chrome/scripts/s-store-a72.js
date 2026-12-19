// v3.17 公開前: 保存の往復 v3.16 → v3.17 → v3.16 → v3.17（同じプロフィール・同じオリジン・隔離した一時プロフィール）
//   X: v3.16 で作る（A69 自然）→ v3.17 で 🎶 ON ＋ 手直し ＋ ⭐ 保存 → v3.16 で開く・別の所を直す → v3.17 で開く
//   Y: …→ v3.16 でコードを変える → v3.17 で開く
//   Z: …→ v3.16 で 🪄 ✅ をもう一度（🎶 の設定が消える条件）→ v3.17 で ⭐ から戻す
"use strict";
var path = require("path"), fs = require("fs");
var Q22 = path.join(__dirname, "..", "lib");
var C = require(path.join(Q22, "cdp")), boot = require(path.join(Q22, "boot"));
var E = require(path.join(__dirname, "..", "lib", "env")), REPO = E.REPO, V316 = E.old("v316");
var MEL = JSON.stringify(require(path.join(REPO, "tests/arr-song.js")).a69Notes(5760, 1440));
var PORT = 8879, CDP = 9579, PROF = E.profile("store-a72"), BASE = "http://127.0.0.1:" + PORT + "/";
var RES = [];
function ok(c, name, d) { RES.push({ pass: !!c, name: name, detail: d }); console.log((c ? "  ok   " : "  FAIL ") + name + (d !== undefined ? "  " + JSON.stringify(d).slice(0, 500) : "")); return !!c; }
function J(o) { return JSON.stringify(o); }
async function phase(root, fn) {
  var srv = await C.serve(root, PORT), B = await C.launch({ port: CDP, profile: PROF });
  try { await boot.openDaw(B, BASE, true); var r = await boot.toDaw(B); if (r !== "ok") { throw new Error("DAW did not open: " + r); } await fn(B); }
  catch (e) { ok(false, "phase stopped (" + path.basename(root) + ")", e.message); }
  var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors (" + path.basename(root) + ")", errs);
  try { await Promise.race([B.send("Browser.close"), C.sleep(3000)]); } catch (e) {}
  var k; for (k = 0; k < 40 && fs.existsSync(path.join(PROF, "SingletonLock")); k++) { await C.sleep(250); }
  try { await B.close(); } catch (e) {} await new Promise(function (r) { srv.close(r); }); await C.sleep(500);
}
// ページの中の状態
var STATE = "(function(){var p=UGDaw.project(),mel='',band={},mx=0,over=0,busy=[],eds=0,X=UGXmas;" +
  "p.tracks.forEach(function(t){if(t.name==='歌メロ'){mel=JSON.stringify(t.clips.map(function(c){return c.notes;}));t.clips.forEach(function(c){c.notes.forEach(function(q){busy.push([c.start+q[0],c.start+q[0]+q[1]]);});});}});" +
  "p.tracks.forEach(function(t){if(!t.ext||!t.ext.band){return;}band[t.ext.band]=JSON.stringify(t.clips.map(function(c){return [c.start,c.len,c.notes];}));t.clips.forEach(function(c){var ar=(c.ext.xgen&&c.ext.xgen.ar)||(c.ext.band&&c.ext.band.ar);if(ar&&ar.mx===1){mx++;}if(c.ext.xgen&&X.clipState(c)==='edited'){eds++;}" +
  "if(t.ext.band==='bell'||t.ext.band==='harp'){c.notes.forEach(function(q){var a=c.start+q[0];if(busy.some(function(z){return a>=z[0]-30&&a<z[1];})){over++;}});}});});" +
  "var arr=p.ext&&p.ext.band&&p.ext.band.arr||{},mb=UGDawModel.midiExport(p),h=0,i;if(mb.ok){for(i=0;i<mb.bytes.length;i++){h=(h*31+mb.bytes[i])|0;}}" +
  "var fav='';try{fav=localStorage.getItem('ultimateGorillaArrFavV1')||'';}catch(e){}" +
  "return JSON.stringify({all:JSON.stringify(p.tracks),ext:JSON.stringify(p.ext),mel:mel,band:band,clipMx:mx,arrMl:arr.ml===undefined?null:arr.ml,arrMx:arr.mx===undefined?null:arr.mx,arrFx:!!arr.fx,over:over,editedClips:eds,tracks:p.tracks.length,name:p.name,midi:h+':'+(mb.ok?mb.bytes.length:0),fav:fav.length,favN:(function(){try{return JSON.parse(fav).items.length;}catch(e){return 0;}})(),chord9:p.ext&&p.ext.xmChords?p.ext.xmChords['9']:''});})()";
function mkSong(name) { return "(function(){UGDaw.proj.create('empty',{num:12,den:8,bpm:120}); var p=UGDaw.project(); p.name=" + J(name) + "; var M=UGDawModel,i; var mt=M.newTrack(p,'歌メロ',M.synthInstrument('pad')); M.newMidiClip(p,mt,0,5760*16," + MEL + ",'歌メロ'); p.ext=p.ext||{}; p.ext.xmKey=0; p.ext.xmMode='maj'; p.ext.xmChords={}; for(i=0;i<16;i++){p.ext.xmChords[String(i)]=['I','vi','IV','V'][i%4];} M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:4}); M.addSection(p,{name:'ラストサビ',bar:13,bars:4}); UGDaw.markDirty(); UGDaw.saveNow(); return p.id;})()"; }
function arrange(ml, mx) { return "(function(){var h=UGDaw.xmas.host; UGDaw.state().view='xmas'; UGXmas.ui.tab='band'; UGBand.ui().view='arr'; h.render(); UGArr.act(h,'ml:" + ml + "');" + (mx !== null ? " UGArr.act(h,'mx:" + mx + "');" : "") + " UGArr.act(h,'cmp:rich'); UGArr.act(h,'cmpApply'); UGArr.cmpStop(h); UGDaw.markDirty(); UGDaw.saveNow(); return JSON.stringify({msg:(UGArr.ui().cmp&&UGArr.ui().cmp.msg||'').replace(/<[^>]*>/g,'').slice(0,90)});})()"; }
var EDIT = "(function(){var h=UGDaw.xmas.host,p=UGDaw.project(),t=p.tracks.filter(function(t){return t.ext&&t.ext.band==='piano';})[0],sn=h.snapAll(),c=t.clips[t.clips.length-1]; c.notes[0][3]=0.33; c.ext.name=(c.ext.name||'')+'（手直し）'; h.commit(sn,'手直し'); UGDaw.markDirty(); UGDaw.saveNow(); return 1;})()";
var FAVSAVE = "(function(){var p=UGDaw.project(),c=UGArr.favCapture(p,UGArr.cleanSet(p.ext.band.arr),'往復のお気に入り'),r=c.ok?UGArr.favSave(c.item):c; return JSON.stringify({ok:r.ok,id:c.ok?c.item.id:''});})()";
(async function () {
  var ID = {}, A = {}, B1 = {}, V = {}, D = {}, favId = "";
  console.log("s-store-a72: v3.16 → v3.17 (🎶 ＋ ⭐) → v3.16 (edit / chord / 🪄 again) → v3.17");
  // ---------- 1. v3.16: 3 曲を A69 の 自然 で作る ----------
  await phase(V316, async function (B) {
    ok((await B.ev("String(!!(window.UGArr && UGArr.favList))")) === "false" && /v=3\.16$/.test(await B.ev("document.querySelector('script[src*=\"arcade-daw.js\"]').getAttribute('src')")), "phase 1 is v3.16");
    var nm = ["X", "Y", "Z"], k;
    for (k = 0; k < 3; k++) { ID[nm[k]] = await B.ev(mkSong("往復" + nm[k])); await B.ev(arrange("nat", null)); B1[nm[k]] = JSON.parse(await B.ev(STATE)); }
    ok(ID.X && B1.X.arrMl === "nat" && B1.X.arrMx === null && B1.X.over === 0, "v3.16: three songs arranged with A69 自然 and saved", { arrMl: B1.X.arrMl, over: B1.X.over });
  });
  // ---------- 2. v3.17: 開いても同じ → 🎶 ON で ✅ → ピアノを手直し → ⭐ 保存 ----------
  await phase(REPO, async function (B) {
    ok(/v=3\.17$/.test(await B.ev("document.querySelector('script[src*=\"arcade-daw.js\"]').getAttribute('src')")), "phase 2 is v3.17");
    var nm = ["X", "Y", "Z"], k;
    for (k = 0; k < 3; k++) {
      await B.ev("UGDaw.proj.open(" + J(ID[nm[k]]) + ")"); var o = JSON.parse(await B.ev(STATE));
      ok(o.all === B1[nm[k]].all && o.midi === B1[nm[k]].midi, "v3.17 opens the v3.16 song " + nm[k] + " unchanged (tracks; MIDI bytes the same)", { midi: [o.midi, B1[nm[k]].midi] });
      await B.ev(arrange("nat", 1)); await B.ev(EDIT); A[nm[k]] = JSON.parse(await B.ev(STATE));
      ok(A[nm[k]].arrMx === 1 && A[nm[k]].clipMx > 0 && A[nm[k]].over === 0 && A[nm[k]].mel === B1[nm[k]].mel && A[nm[k]].editedClips === 1, "v3.17 " + nm[k] + ": 🎶 on (" + A[nm[k]].clipMx + " clips with mx), no overlap, melody unchanged, one hand edit", { arrMx: A[nm[k]].arrMx, ed: A[nm[k]].editedClips });
    }
    var fs1 = JSON.parse(await B.ev("UGDaw.proj.open(" + J(ID.X) + ") || 1; " + FAVSAVE)); favId = fs1.id;
    A.X = JSON.parse(await B.ev(STATE));
    ok(fs1.ok && A.X.favN === 1, "v3.17: ⭐ favorite saved on this device", fs1);
  });
  // ---------- 3. v3.16: X 開いて別の所を直す・Y コードを変える・Z 🪄 ✅ をもう一度 ----------
  await phase(V316, async function (B) {
    await B.ev("UGDaw.proj.open(" + J(ID.X) + ")"); var x0 = JSON.parse(await B.ev(STATE));
    ok(x0.all === A.X.all && x0.ext === A.X.ext && x0.midi === A.X.midi, "v3.16 opens X: every track, the saved choice (incl. mx) and the MIDI bytes are the same", { arrMx: x0.arrMx });
    ok(x0.favN === 1, "v3.16: the favorites store is still on the device (v3.16 does not use it)");
    await B.ev("(function(){var p=UGDaw.project(),M=UGDawModel,h=UGDaw.xmas.host,sn=h.snapAll(); p.name='往復X（v3.16で直した）'; var t=M.newTrack(p,'メモ',M.synthInstrument('epiano')); M.newMidiClip(p,t,5760*15,5760,[[0,960,48,0.5]],'メモ'); h.commit(sn,'メモ'); UGDaw.markDirty(); UGDaw.saveNow(); return 1;})()");
    var mc = JSON.parse(await B.ev("(function(){var c=UGXmas.myCapture(UGDaw.project(),null,'テンプレ'); var r=c.ok?UGXmas.mySave(c.item):c; return JSON.stringify({ok:r.ok,n:UGXmas.myList().length});})()"));
    V.X = JSON.parse(await B.ev(STATE));
    ok(mc.ok && V.X.favN === 1, "v3.16: saving a My Template keeps the favorites", mc);
    await B.ev("UGDaw.proj.open(" + J(ID.Y) + ")");
    var cy = JSON.parse(await B.ev("(function(){var p=UGDaw.project(),X=UGXmas,h=UGDaw.xmas.host,sn=h.snapAll(),pl=X.chordPlan(p,{'9':'ii'},'keep'); if(!pl.ok){return JSON.stringify({ok:false,why:pl.why});} var r=X.chordApply(p,pl); h.commit(sn,'chord'); UGDaw.markDirty(); UGDaw.saveNow(); return JSON.stringify({ok:r.ok});})()"));
    V.Y = JSON.parse(await B.ev(STATE));
    ok(cy.ok && V.Y.chord9 === "ii" && V.Y.over === 0 && V.Y.mel === A.Y.mel && V.Y.editedClips === 1, "v3.16: chord change on Y regenerates (A69 answers, no overlap), melody and the hand edit kept", { over: V.Y.over, ed: V.Y.editedClips });
    await B.ev("UGDaw.proj.open(" + J(ID.Z) + ")"); await B.ev(arrange("nat", null));
    V.Z = JSON.parse(await B.ev(STATE));
    ok(V.Z.arrMx === null && V.Z.clipMx === 0 && V.Z.over === 0 && V.Z.mel === A.Z.mel && V.Z.editedClips === 1, "v3.16: 🪄 ✅ again on Z drops the 🎶 setting (A69 自然 again), no overlap, melody and hand edit kept", { arrMx: V.Z.arrMx, clipMx: V.Z.clipMx });
  });
  // ---------- 4. v3.17 で開く・⭐ から戻す ----------
  await phase(REPO, async function (B) {
    var nm = ["X", "Y", "Z"], k;
    for (k = 0; k < 3; k++) { await B.ev("UGDaw.proj.open(" + J(ID[nm[k]]) + ")"); D[nm[k]] = JSON.parse(await B.ev(STATE)); }
    ok(D.X.all === V.X.all && D.X.ext === V.X.ext && D.X.name === "往復X（v3.16で直した）" && D.X.arrMx === 1 && D.X.clipMx === A.X.clipMx, "v3.17 reopens X exactly as v3.16 saved it (the 🎶 choice and marks survive a plain v3.16 edit)");
    ok(D.Y.all === V.Y.all && D.Y.arrMx === 1, "v3.17 reopens Y as v3.16 saved it (choice mx kept; the regenerated clips use A69 answers until 🪄 ✅ again)");
    ok(D.Z.all === V.Z.all && D.Z.arrMx === null, "v3.17 reopens Z as v3.16 saved it (🎶 off after the v3.16 🪄 ✅)");
    ok(D.X.favN === 1, "v3.17: the favorite is still there");
    var back = JSON.parse(await B.ev("(function(){var h=UGDaw.xmas.host; UGDaw.state().view='xmas'; UGXmas.ui.tab='band'; UGBand.ui().view='arr'; h.render(); var r=UGArr.favUse(h," + J(favId) + "); UGArr.act(h,'cmp:rich'); UGArr.act(h,'cmpApply'); UGArr.cmpStop(h); UGDaw.markDirty(); UGDaw.saveNow(); return JSON.stringify({ok:r.ok});})()"));
    var z2 = JSON.parse(await B.ev(STATE));
    ok(back.ok && z2.arrMx === 1 && z2.clipMx > 0 && z2.over === 0 && z2.mel === V.Z.mel && z2.editedClips === 1, "v3.17: ⭐ the favorite + ✅ brings 🎶 back on Z (melody and hand edit kept)", { arrMx: z2.arrMx, clipMx: z2.clipMx });
    var ck = JSON.parse(await B.ev("JSON.stringify(UGDaw.handoff.check())"));
    ok(ck.ok, "A72 check on Z: OK", ck.items && ck.items.filter(function (x) { return !x.ok; }));
  });
  try { fs.rmSync(PROF, { recursive: true, force: true }); } catch (e) {}
  var f = RES.filter(function (r) { return !r.pass; });
  console.log(J({ pass: RES.length - f.length, fail: f.length }));
  process.exit(f.length || !RES.length ? 1 : 0);
})();
