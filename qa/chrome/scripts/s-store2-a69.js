// v3.16 公開前: 保存の往復（同じプロフィール・同じオリジン・隔離した一時プロフィール）
//   X: v3.15 で作る・保存 → A69 で 自然 ＋ 手直し・保存 → v3.15 で開く・別の所を直して保存 → A69 で開く
//   Y: …→ v3.15 でコードを変える → A69 で開く（→ 🪄 をもう一度 ✅ で戻せるか）
//   Z: …→ v3.15 で 🎸 の ✅ 確定 → A69 で開く（→ 同じ）
"use strict";
var path = require("path"), fs = require("fs");
var Q22 = path.join(__dirname, "..", "lib");
var C = require(path.join(Q22, "cdp")), boot = require(path.join(Q22, "boot"));
var E = require(path.join(__dirname, "..", "lib", "env")), REPO = E.REPO, V315 = E.old("v315arc");
var MEL = JSON.stringify(require(path.join(REPO, "tests/arr-song.js")).a69Notes(5760, 1440));
var PORT = 8878, CDP = 9578, PROF = E.profile("store2-a69"), BASE = "http://127.0.0.1:" + PORT + "/";
var RES = [];
function ok(c, name, d) { RES.push({ pass: !!c, name: name, detail: d }); console.log((c ? "  ok   " : "  FAIL ") + name + (d !== undefined ? "  " + JSON.stringify(d).slice(0, 600) : "")); return !!c; }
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
// ページの中: いまの曲の状態（主旋律・バンドの音符・A69 の設定・飾りの重なり・手直しの音）
var STATE = "(function(){var p=UGDaw.project(),mel=null,band={},n=0,ml=0,mt=0,rp=0,secRp=0,over=0,busy=[],ed=null;" +
  "p.tracks.forEach(function(t){if(t.name==='歌メロ'){mel=JSON.stringify(t.clips.map(function(c){return c.notes;}));t.clips.forEach(function(c){c.notes.forEach(function(q){var a=c.start+q[0],b=a+q[1],l=busy[busy.length-1];if(l&&a<=l[1]){l[1]=Math.max(l[1],b);}else{busy.push([a,b]);}});});}});" +
  "busy.sort(function(a,b){return a[0]-b[0];});" +
  "p.tracks.forEach(function(t){if(!t.ext||!t.ext.band){return;}band[t.ext.band]=JSON.stringify(t.clips.map(function(c){return [c.start,c.len,c.notes];}));t.clips.forEach(function(c){n+=c.notes.length;var ar=(c.ext.xgen&&c.ext.xgen.ar)||(c.ext.band&&c.ext.band.ar)||{};if(ar.ml){ml++;}if(ar.mt){mt++;}if(ar.rp){rp++;}if(c.name&&/手直し/.test(c.name)){ed=JSON.stringify(c.notes[0]);}" +
  "if(t.ext.band==='bell'||t.ext.band==='harp'){c.notes.forEach(function(q){var a=c.start+q[0],b=a+Math.max(1,q[1]),ov=0;busy.forEach(function(z){ov+=Math.max(0,Math.min(b,z[1])-Math.max(a,z[0]));});if(ov>30){over++;}});}});});" +
  "var bx=p.ext&&p.ext.band,arr=bx&&bx.arr?bx.arr:{};if(bx&&bx.secs){Object.keys(bx.secs).forEach(function(k){var s=bx.secs[k];Object.keys(s.p||{}).forEach(function(i){if(s.p[i]&&s.p[i].x&&s.p[i].x.rp){secRp++;}});});}" +
  "var X=UGXmas,eds=0;p.tracks.forEach(function(t){t.clips.forEach(function(c){if(c.ext&&c.ext.xgen&&X.clipState(c)==='edited'){eds++;}});});" +
  "return JSON.stringify({mel:mel,band:band,notes:n,clipMl:ml,clipMt:mt,clipRp:rp,secRp:secRp,arrMl:arr.ml===undefined?null:arr.ml,arrMt:arr.mt===undefined?null:arr.mt,cfgArMl:!!(bx&&bx.ar&&bx.ar.bell&&bx.ar.bell.ml),over:over,edited:ed,editedClips:eds,chord1:p.ext.xmChords['1'],name:p.name,tracks:p.tracks.length,all:JSON.stringify(p.tracks),ext:JSON.stringify(p.ext)});})()";
function mkSong(name) { return "(function(){var p=UGDaw.proj.create('empty',{num:12,den:8,bpm:120}); p=UGDaw.project(); p.name=" + J(name) + "; var M=UGDawModel,i; var mt=M.newTrack(p,'歌メロ',M.synthInstrument('pad')); M.newMidiClip(p,mt,0,5760*16," + MEL + ",'歌メロ'); p.ext=p.ext||{}; p.ext.xmKey=0; p.ext.xmMode='maj'; p.ext.xmChords={}; for(i=0;i<16;i++){p.ext.xmChords[String(i)]=['I','vi','IV','V'][i%4];} M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:8}); UGDaw.markDirty(); UGDaw.saveNow(); return p.id;})()"; }
// A69: 🪄 で 自然 → C リッチ → ✅ → ピアノのクリップを 1 つ手で直す（名前に「手直し」）
var A69NAT = "(function(){var h=UGDaw.xmas.host; UGDaw.state().view='xmas'; UGXmas.ui.tab='band'; UGBand.ui().view='arr'; h.render(); UGArr.act(h,'ml:nat'); UGArr.act(h,'cmp:rich'); UGArr.act(h,'cmpApply'); UGArr.cmpStop(h); var p=UGDaw.project(); var t=p.tracks.filter(function(t){return t.ext&&t.ext.band==='piano';})[0]; var sn=h.snapAll(); var c=t.clips[t.clips.length-1]; c.notes[0][3]=0.33; c.name=c.name+'（手直し）'; h.commit(sn,'手直し'); UGDaw.markDirty(); UGDaw.saveNow(); return JSON.stringify({ok:p.tracks.some(function(t){return t.ext&&t.ext.band;}), msg:(UGArr.ui().cmp&&UGArr.ui().cmp.msg||'').replace(/<[^>]*>/g,'').slice(0,80)});})()";
var REAPPLY = "(function(){var h=UGDaw.xmas.host; UGDaw.state().view='xmas'; UGXmas.ui.tab='band'; UGBand.ui().view='arr'; h.render(); var s=UGArr.ui().set; var was=s?s.ml:null; UGArr.act(h,'ml:nat'); UGArr.act(h,'cmp:rich'); UGArr.act(h,'cmpApply'); UGArr.cmpStop(h); UGDaw.markDirty(); UGDaw.saveNow(); return JSON.stringify({was:was, msg:(UGArr.ui().cmp&&UGArr.ui().cmp.msg||'').replace(/<[^>]*>/g,'').slice(0,90)});})()";
(async function () {
  var ID = {}, A = {}, V = {}, D = {};
  console.log("s-store2: v3.15 → A69(自然) → v3.15(edit / chord / 🎸 確定) → A69");
  // ---------- 1. v3.15 ----------
  await phase(V315, async function (B) {
    ok((await B.ev("String(!!(window.UGArr && UGArr.melodyMap))")) === "false" && /v=3\.15$/.test(await B.ev("document.querySelector('script[src*=\"arcade-daw.js\"]').getAttribute('src')")), "phase 1 is v3.15");
    ID.X = await B.ev(mkSong("往復X")); ID.Y = await B.ev(mkSong("コードY")); ID.Z = await B.ev(mkSong("確定Z"));
    ok(ID.X && ID.Y && ID.Z, "v3.15: three 12/8 songs with a 歌メロ track saved", ID);
  });
  // ---------- 2. A69: 自然 で ✅・ピアノを 1 つ手直し・保存 ----------
  await phase(REPO, async function (B) {
    ok((await B.ev("String(!!(window.UGArr && UGArr.melodyMap))")) === "true", "phase 2 is the A69 branch");
    var k, nm = ["X", "Y", "Z"];
    for (k = 0; k < 3; k++) {
      await B.ev("UGDaw.proj.open(" + J(ID[nm[k]]) + ")");
      var r = JSON.parse(await B.ev(A69NAT)); A[nm[k]] = JSON.parse(await B.ev(STATE));
      ok(r.ok && A[nm[k]].arrMl === "nat" && A[nm[k]].clipMl > 0 && A[nm[k]].secRp > 0 && A[nm[k]].over === 0 && A[nm[k]].edited && A[nm[k]].editedClips === 1, "A69 " + nm[k] + ": 自然 applied (choice ml:nat, " + A[nm[k]].clipMl + " clips with ml, bell/harp over the singing 0), one piano clip hand-edited", { msg: r.msg, clipMl: A[nm[k]].clipMl, clipRp: A[nm[k]].clipRp, secRp: A[nm[k]].secRp, over: A[nm[k]].over, edited: A[nm[k]].edited });
    }
  });
  // ---------- 3. v3.15: X は開いて別の所を直す・Y はコードを変える・Z は 🎸 の ✅ 確定 ----------
  await phase(V315, async function (B) {
    await B.ev("UGDaw.proj.open(" + J(ID.X) + ")"); var x0 = JSON.parse(await B.ev(STATE));
    ok(x0.all === A.X.all && x0.ext === A.X.ext, "v3.15 opens X: every track and the A69 choice are byte-identical", { arrMl: x0.arrMl });
    await B.ev("(function(){var p=UGDaw.project(),M=UGDawModel,h=UGDaw.xmas.host,sn=h.snapAll(); p.name='往復X（v3.15で直した）'; var t=M.newTrack(p,'メモ',M.synthInstrument('epiano')); M.newMidiClip(p,t,5760*15,5760,[[0,960,48,0.5]],'メモ'); h.commit(sn,'メモ'); UGDaw.markDirty(); UGDaw.saveNow(); return 1;})()");
    V.X = JSON.parse(await B.ev(STATE));
    await B.ev("UGDaw.proj.open(" + J(ID.Y) + ")");
    var cy = JSON.parse(await B.ev("(function(){var p=UGDaw.project(),X=UGXmas,h=UGDaw.xmas.host,sn=h.snapAll(),pl=X.chordPlan(p,{'1':'ii','9':'ii'},'keep'); if(!pl.ok){return JSON.stringify({ok:false,why:pl.why});} var r=X.chordApply(p,pl); h.commit(sn,'chord'); UGDaw.markDirty(); UGDaw.saveNow(); return JSON.stringify({ok:r.ok, items:pl.items.map(function(i){return i.act;}).join(',')});})()"));
    V.Y = JSON.parse(await B.ev(STATE));
    ok(cy.ok && V.Y.chord1 === "ii", "v3.15: chord of bar 2 changed vi → ii on Y", cy);
    await B.ev("UGDaw.proj.open(" + J(ID.Z) + ")");
    var cz = JSON.parse(await B.ev("(function(){var h=UGDaw.xmas.host; UGDaw.state().view='xmas'; UGXmas.ui.tab='band'; UGBand.ui().view='parts'; UGBand.ui().cfg=null; h.render(); UGBand.act(h,'plan'); UGBand.act(h,'apply'); UGDaw.markDirty(); UGDaw.saveNow(); return JSON.stringify({msg:(UGBand.ui().msg||'').replace(/<[^>]*>/g,'').slice(0,100)});})()"));
    V.Z = JSON.parse(await B.ev(STATE));
    ok(/作りました/.test(cz.msg), "v3.15: 🎸 ✅ 確定 on Z", cz);
  });
  // ---------- 4. A69 で開く ----------
  await phase(REPO, async function (B) {
    var k, nm = ["X", "Y", "Z"];
    for (k = 0; k < 3; k++) { await B.ev("UGDaw.proj.open(" + J(ID[nm[k]]) + ")"); D[nm[k]] = JSON.parse(await B.ev(STATE)); }
    // X
    ok(D.X.all === V.X.all && D.X.ext === V.X.ext, "A69 reopens X exactly as v3.15 saved it");
    ok(D.X.mel === A.X.mel, "X: melody track kept");
    ok(J(D.X.band) === J(A.X.band), "X: every band MIDI note kept (incl. the hand edit)", D.X.edited);
    ok(D.X.arrMl === "nat" && D.X.clipMl === A.X.clipMl && D.X.clipMt === A.X.clipMt && D.X.clipRp === A.X.clipRp && D.X.secRp === A.X.secRp && D.X.over === 0, "X: A69 settings kept through the v3.15 edit+save (choice ml:nat, clip rules ml/mt/rp, section rp)", { arrMl: D.X.arrMl, clipMl: D.X.clipMl, clipRp: D.X.clipRp, secRp: D.X.secRp });
    ok(D.X.name === "往復X（v3.15で直した）" && D.X.tracks === A.X.tracks + 1, "X: the v3.15 edit (name, new track) kept");
    // Y
    ok(D.Y.mel === A.Y.mel && D.Y.edited === A.Y.edited, "Y: melody track and the hand-edited clip kept after the v3.15 chord change");
    console.log("  Y after v3.15 chord change: clipMl " + A.Y.clipMl + "→" + D.Y.clipMl + ", clipRp " + A.Y.clipRp + "→" + D.Y.clipRp + ", secRp " + A.Y.secRp + "→" + D.Y.secRp + ", choice " + A.Y.arrMl + "→" + D.Y.arrMl + ", bell/harp over singing " + A.Y.over + "→" + D.Y.over + ", notes " + A.Y.notes + "→" + D.Y.notes);
    Y_OVER = D.Y.over; Z_OVER = D.Z.over;
    ok(true, "Y: chord change follow in v3.15 recorded", { clipMl: D.Y.clipMl, arrMl: D.Y.arrMl, over: D.Y.over });
    // Z
    console.log("  Z after v3.15 🎸 確定: clipMl " + A.Z.clipMl + "→" + D.Z.clipMl + ", clipRp " + A.Z.clipRp + "→" + D.Z.clipRp + ", secRp " + A.Z.secRp + "→" + D.Z.secRp + ", choice " + A.Z.arrMl + "→" + D.Z.arrMl + ", cfg.ar.bell.ml " + A.Z.cfgArMl + "→" + D.Z.cfgArMl + ", bell/harp over singing " + A.Z.over + "→" + D.Z.over);
    ok(D.Z.mel === A.Z.mel && D.Z.edited === A.Z.edited, "Z: melody track and the hand-edited clip kept after the v3.15 🎸 確定");
    // 戻し方: A69 で 🪄 → 自然 → ✅ をもう一度
    var k2, rec = {};
    for (k2 = 1; k2 < 3; k2++) {
      var n2 = nm[k2]; await B.ev("UGDaw.proj.open(" + J(ID[n2]) + ")");
      var rr = JSON.parse(await B.ev(REAPPLY)), st = JSON.parse(await B.ev(STATE)); rec[n2] = st;
      ok(st.over === 0 && st.clipMl > 0 && st.arrMl === "nat" && st.mel === A[n2].mel && st.edited === A[n2].edited, n2 + ": rollback = A69 🪄 自然 ✅ once more → no bell/harp over the singing, rules back, melody and hand edit kept", { was: rr.was, msg: rr.msg, over: st.over, clipMl: st.clipMl });
    }
    // Y を戻したもの ＝ A69 でコードを変えて作ったものと同じか（同じ曲を A69 だけで作る）
    var yid = await B.ev(mkSong("コードY2"));
    await B.ev("UGDaw.proj.open(" + J(yid) + ")");
    await B.ev("(function(){var p=UGDaw.project(),X=UGXmas,h=UGDaw.xmas.host,sn=h.snapAll(),pl=X.chordPlan(p,{'1':'ii','9':'ii'},'keep'); X.chordApply(p,pl); h.commit(sn,'chord'); return 1;})()");
    await B.ev(REAPPLY); var y2 = JSON.parse(await B.ev(STATE));
    var sameBut = Object.keys(y2.band).filter(function (pid) { return pid !== "piano" && y2.band[pid] !== rec.Y.band[pid]; });
    ok(sameBut.length === 0, "Y after rollback: every band part except the hand-edited piano equals arranging the ii song in A69 directly", sameBut);
    await B.ev("UGDaw.proj.remove ? UGDaw.proj.remove(" + J(yid) + ") : 0");
  });
  await C.sleep(500); try { fs.rmSync(PROF, { recursive: true, force: true }); } catch (e) {}
  var f = RES.filter(function (r) { return !r.pass; }); console.log(J({ pass: RES.length - f.length, fail: f.length }));
  process.exit(f.length ? 1 : 0);
})();
var Y_OVER, Z_OVER;
