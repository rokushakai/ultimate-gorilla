// A69 公開の確かめ: 同じブラウザー（同じプロフィール・同じオリジン）で v3.15 → A69 → v3.15（戻したとき）
// 保存した曲・RPG のセーブが消えない・書きかわらない・開ける
"use strict";
var path = require("path"), fs = require("fs");
var Q22 = path.join(__dirname, "..", "lib");
var C = require(path.join(Q22, "cdp")), boot = require(path.join(Q22, "boot"));
var E = require(path.join(__dirname, "..", "lib", "env")), REPO = E.REPO, V312 = E.old("v315arc"); // v3.15（0ce0bb9）の git archive
var PORT = 8877, CDP = 9577, PROF = E.profile("store-a69"), BASE = "http://127.0.0.1:" + PORT + "/";
var RES = [];
function ok(c, name, d) { RES.push({ pass: !!c, name: name, detail: d }); console.log((c ? "  ok   " : "  FAIL ") + name + (d !== undefined ? "  " + JSON.stringify(d).slice(0, 500) : "")); return !!c; }
function J(o) { return JSON.stringify(o); }
async function phase(root, fn) {
  var srv = await C.serve(root, PORT), B = await C.launch({ port: CDP, profile: PROF });
  try { await boot.openDaw(B, BASE, true); var r = await boot.toDaw(B); if (r !== "ok") { throw new Error("DAW did not open: " + r); } await fn(B); }
  catch (e) { ok(false, "phase stopped (" + path.basename(root) + ")", e.message); }
  var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors (" + path.basename(root) + ")", errs);
  // 静かに閉じる（保存をディスクに書かせる）→ SingletonLock が消えるのを待つ
  try { await Promise.race([B.send("Browser.close"), C.sleep(3000)]); } catch (e) {}
  var k; for (k = 0; k < 40 && fs.existsSync(path.join(PROF, "SingletonLock")); k++) { await C.sleep(250); }
  try { await B.close(); } catch (e) {} await new Promise(function (r) { srv.close(r); }); await C.sleep(500);
}
function lsDump() { return "JSON.stringify((function(){var o={},i,k; for(i=0;i<localStorage.length;i++){k=localStorage.key(i); o[k]=localStorage.getItem(k);} return o;})())"; }
(async function () {
  var S1 = {}, S2 = {};
  console.log("s-store: v3.15 → A69 → v3.15 on one origin and one profile");
  // ---------- 1. v3.15: 曲を 2 つ保存（見本から・手で作った）＋ RPG のセーブ ----------
  await phase(V312, async function (B) {
    ok(/v=3\.15$/.test(await B.ev("document.querySelector('script[src*=\"arcade-daw.js\"]').getAttribute('src')")) && (await B.ev("String(!!(window.UGArr && UGArr.cmpState) + '/' + !!(window.UGArr && UGArr.melodyMap))")) === "true/false", "phase 1 is v3.15 (published, no A69)");
    S1.demo = await B.ev("UGDaw.proj.create('demo').id");
    S1.hand = await B.ev("(function(){var p=UGDaw.proj.create('empty'),M=UGDawModel; p=UGDaw.project(); p.name='v312の曲'; var t=M.newTrack(p,'ピアノ',M.synthInstrument('epiano')); M.newMidiClip(p,t,0,3840*2,[[0,480,60,0.8],[480,480,64,0.7],[960,480,67,0.7]],'メロ'); var d=M.newTrack(p,'ドラム',M.drumInstrument()); M.newMidiClip(p,d,0,3840,[[0,0,36,0.9],[960,0,38,0.8]],'ドラム'); UGDaw.markDirty(); UGDaw.saveNow(); return p.id;})()");
    S1.tracks = { }; S1.tracks[S1.hand] = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    var bd = JSON.parse(await B.ev("(function(){var p=UGDaw.proj.create('empty',{num:12,den:8,bpm:120}); p=UGDaw.project(); p.name='v313のバンド'; var M=UGDawModel,h=UGDaw.xmas.host,i; var mt=M.newTrack(p,'メロディ',M.synthInstrument('pad')); M.newMidiClip(p,mt,0,5760*4,[[0,960,72,0.7],[960,960,74,0.7],[5760,960,76,0.7]],'メロディ'); p.ext=p.ext||{}; p.ext.xmKey=0; p.ext.xmMode='maj'; p.ext.xmChords={}; for(i=0;i<16;i++){p.ext.xmChords[String(i)]=['I','vi','IV','V'][i%4];} M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:8}); var sn=h.snapAll(), r; var c=UGBand.defCfg(); UGBand.recApply(p,c); r=UGBand.apply(p,c,{kind:'all'},{}); h.commit(sn,'qa'); UGDaw.markDirty(); UGDaw.saveNow(); return JSON.stringify({id:p.id, ok:r.ok, why:r.why||''});})()")); S1.band = bd.id; S1.tracks[S1.band] = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    ok(bd.ok && /"band"/.test(S1.tracks[S1.band]), "v3.15: a 12/8 song with the A41 band arrangement saved", bd);
    await B.ev("UGDaw.proj.open(" + J(S1.demo) + ")"); S1.tracks[S1.demo] = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    await B.ev("UGDaw.proj.open(" + J(S1.hand) + ")");
    // RPG のセーブ（ゲームの保存ボタンがあれば押す・無ければ今あるキーを控える）
    await B.ev("(function(){var b=document.getElementById('btn-save'); if(b){b.click();}})()"); await B.sleep(300);
    S1.ls = JSON.parse(await B.ev(lsDump()));
    var keys = Object.keys(S1.ls);
    ok(S1.ls["ultimateGorillaDawV1:p:" + S1.demo] && S1.ls["ultimateGorillaDawV1:p:" + S1.hand], "v3.15 saved two songs", keys.filter(function (k) { return /DawV1/.test(k); }));
    console.log("  keys after v3.15: " + keys.join(", "));
  });
  // ---------- 2. A69: 前の曲がそのまま・開ける・新しい曲（12/8・テイク）を保存 ----------
  await phase(REPO, async function (B) {
    ok((await B.ev("String(!!(window.UGArr && UGArr.melodyMap))")) === "true", "phase 2 is the A69 branch");
    var ls = JSON.parse(await B.ev(lsDump()));
    var lost = Object.keys(S1.ls).filter(function (k) { return !(k in ls); });
    ok(lost.length === 0, "A69 boot: no localStorage key from v3.15 is gone", lost);
    var changed = Object.keys(S1.ls).filter(function (k) { return k in ls && ls[k] !== S1.ls[k]; });
    var songChanged = changed.filter(function (k) { return /:p:/.test(k); });
    ok(songChanged.length === 0, "A69 boot: the saved songs are byte-identical", songChanged);
    console.log("  keys rewritten by A69 boot (not songs): " + J(changed));
    if (S1.ls.ultimateGorillaSaveV2) { var a = JSON.parse(S1.ls.ultimateGorillaSaveV2), b = JSON.parse(ls.ultimateGorillaSaveV2 || "null"); ok(b && J(a.player) === J(b.player), "RPG save: player data kept", b ? Object.keys(b).length : null); }
    var lst = JSON.parse(await B.ev("JSON.stringify(UGDaw.proj.list())"));
    ok(lst.ok && [S1.demo, S1.hand].every(function (id) { return lst.list.some(function (e) { return e.id === id && e.ok; }); }), "A69 song list shows both v3.15 songs", lst.list.map(function (e) { return e.name; }));
    var same = [S1.demo, S1.hand].map(function (id) { return null; }), i, ids = [S1.demo, S1.hand]; // （バンドの曲は下で）
    for (i = 0; i < 2; i++) { var r = JSON.parse(await B.ev("JSON.stringify(UGDaw.proj.open(" + J(ids[i]) + "))")); same[i] = r.ok && (await B.ev("JSON.stringify(UGDaw.project().tracks)")) === S1.tracks[ids[i]]; }
    ok(same[0] && same[1], "A69 opens both v3.15 songs with identical tracks", same);
    var ls2 = JSON.parse(await B.ev(lsDump()));
    ok(ids.every(function (id) { var k = "ultimateGorillaDawV1:p:" + id; return ls2[k] === S1.ls[k]; }), "opening them in A69 does not rewrite them");
    // 新しい曲（A62 12/8・BPM 90）＋ 弾いたクリップ（perf v2）と テイク B
    S2.id = await B.ev("(function(){var p=UGDaw.proj.create('empty',{num:12,den:8,bpm:90}); p=UGDaw.project(); p.name='v313の曲'; var M=UGDawModel,Y=UGDawPlay,t=M.newTrack(p,'ウクレレ（弾いた）',M.synthInstrument('pluck')),c=M.newMidiClip(p,t,0,M.barLen ? M.barLen(p,0)*2 : 5760,[[0,900,67,0.8],[6,900,60,0.8],[12,900,64,0.8],[18,900,72,0.8]],'弾いた'); c.notes=M.cleanNotes(c.notes); c.ext.perf={v:2,inst:'uke',tun:'high',src:'live',str:[0,1,2,3],passes:[],comp:0,auto:0,sig:Y.sigOf(c.notes)}; Y.addTake(c, c.notes.map(function(n){var m=n.slice(); m[0]+=2; return m;}), JSON.parse(JSON.stringify(c.ext.perf)), 'B', 2); UGDaw.markDirty(); UGDaw.saveNow(); return p.id;})()");
    S2.meter = await B.ev("JSON.stringify(UGDawModel.meterAt(UGDaw.project(), 0))");
    var ar = JSON.parse(await B.ev("(function(){var p=UGDaw.proj.create('empty',{num:12,den:8,bpm:120}); p=UGDaw.project(); p.name='A69の聴き比べ'; var M=UGDawModel,h=UGDaw.xmas.host,i; var mt=M.newTrack(p,'メロディ',M.synthInstrument('pad')); M.newMidiClip(p,mt,0,5760*4,[[0,960,72,0.7],[960,960,74,0.7],[5760,960,76,0.7]],'メロディ'); p.ext=p.ext||{}; p.ext.xmKey=0; p.ext.xmMode='maj'; p.ext.xmChords={}; for(i=0;i<16;i++){p.ext.xmChords[String(i)]=['I','vi','IV','V'][i%4];} M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:8}); UGDaw.state().view='xmas'; UGXmas.ui.tab='band'; UGBand.ui().view='arr'; h.render(); UGArr.act(h,'ml:nat'); UGArr.act(h,'cmp:simple'); UGArr.act(h,'cmp:rich'); UGArr.act(h,'cmpApply'); UGArr.cmpStop(h); p=UGDaw.project(); var r={ok: p.tracks.some(function(t){return t.ext&&t.ext.band;}) && UGDaw.state().undo.length>0, why: UGArr.ui().cmp ? UGArr.ui().cmp.msg : ''}; UGDaw.markDirty(); UGDaw.saveNow(); return JSON.stringify({id:p.id, ok:r.ok, why:r.why||''});})()")); S2.arr = ar.id; S2.arrTracks = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    ok(ar.ok && /"str"|"bell"/.test(S2.arrTracks) && /"ml":1/.test(S2.arrTracks) && (await B.ev("UGDaw.project().ext.band.arr.ml")) === "nat", "A69: a 🪄 rich arrangement with 歌メロ連動 自然 saved (rules ml on the clips, choice ml:nat)", ar);
    var rb = JSON.parse(await B.ev("JSON.stringify(UGDaw.proj.open(" + J(S1.band) + "))")); ok(rb.ok && (await B.ev("JSON.stringify(UGDaw.project().tracks)")) === S1.tracks[S1.band], "A69 opens the v3.15 band song with identical tracks");
    await B.ev("UGDaw.proj.open(" + J(S2.id) + ")");
    S2.tracks = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    S2.ls = JSON.parse(await B.ev(lsDump()));
    ok(!!S2.ls["ultimateGorillaDawV1:p:" + S2.id] && /12/.test(S2.meter) && /mtakes/.test(S2.tracks), "A69 saved a new 12/8 song with takes", S2.meter);
  });
  // ---------- 3. v3.15 に戻したとき: どの曲も一覧にある・前の曲は同じ・A69 の曲も開ける ----------
  await phase(V312, async function (B) {
    ok((await B.ev("String(!!(window.UGArr && UGArr.melodyMap))")) === "false", "phase 3 is v3.15 again");
    var ls = JSON.parse(await B.ev(lsDump()));
    var lost = Object.keys(S2.ls).filter(function (k) { return !(k in ls); });
    ok(lost.length === 0, "back on v3.15: no key is gone", lost);
    var lst = JSON.parse(await B.ev("JSON.stringify(UGDaw.proj.list())"));
    ok(lst.ok && [S1.demo, S1.hand, S1.band, S2.id, S2.arr].every(function (id) { return lst.list.some(function (e) { return e.id === id && e.ok; }); }), "v3.15 song list shows all three songs", lst.list.map(function (e) { return e.name; }));
    var r1 = JSON.parse(await B.ev("JSON.stringify(UGDaw.proj.open(" + J(S1.hand) + "))")), t1 = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    ok(r1.ok && t1 === S1.tracks[S1.hand], "v3.15 opens its own old song unchanged");
    var r2 = JSON.parse(await B.ev("JSON.stringify(UGDaw.proj.open(" + J(S2.id) + "))")), t2 = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    ok(r2.ok && t2 === S2.tracks, "v3.15 opens the A69 song (12/8, takes) and keeps every field", { ok: r2.ok, why: r2.why, same: t2 === S2.tracks });
    var ls3 = JSON.parse(await B.ev(lsDump()));
    var r3 = JSON.parse(await B.ev("JSON.stringify(UGDaw.proj.open(" + J(S2.arr) + "))")), t3 = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    ok(r3.ok && t3 === S2.arrTracks, "v3.15 opens the A69 🪄 song (strings/bell tracks) with every note", { ok: r3.ok, why: r3.why, same: t3 === S2.arrTracks });
    var bt = await B.ev("(function(){try{UGDaw.state().view='xmas'; UGXmas.ui.tab='band'; UGDaw.xmas.host.render(); return String(document.querySelectorAll('.dxb-part').length);}catch(e){return 'throw '+e.message;}})()");
    ok(bt === "9", "v3.15 band tab on the A69 song: opens (9 rows), no error", bt);
    var arv = await B.ev("(function(){try{UGBand.ui().view='arr'; UGDaw.xmas.host.render(); return document.querySelectorAll('[data-xa^=\"cmp:\"]').length + '/' + (UGArr.ui().set ? UGArr.ui().set.ml === undefined : 'noset');}catch(e){return 'throw '+e.message;}})()");
    ok(arv === "3/true", "v3.15 🪄 on the A69 song: opens with A/B/C, the unknown ml is ignored (= OFF)", arv);
    var ls4 = JSON.parse(await B.ev(lsDump()));
    ok(["ultimateGorillaDawV1:p:" + S2.id, "ultimateGorillaDawV1:p:" + S1.demo, "ultimateGorillaDawV1:p:" + S2.arr, "ultimateGorillaDawV1:p:" + S1.band].every(function (k) { return ls4[k] === S2.ls[k]; }), "opening in v3.15 does not rewrite the saved songs (incl. band and 🪄)");
  });
  await C.sleep(500); try { fs.rmSync(PROF, { recursive: true, force: true }); } catch (e) {}
  var f = RES.filter(function (r) { return !r.pass; }); console.log(J({ pass: RES.length - f.length, fail: f.length }));
  process.exit(f.length ? 1 : 0);
})();
