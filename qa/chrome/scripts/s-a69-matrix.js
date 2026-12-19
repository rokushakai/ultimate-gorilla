// v3.16 公開前: 歌メロ連動の場合わけ（Chrome・ページの中で 🪄 の操作を呼ぶ）
//   拍子 4/4・3/4・6/8・12/8 × OFF／自然／積極的: C リッチの見本 ＝ ✅ の結果・OFF ＝ ml なしの旧版の設定と同じ・飾りが歌に重ならない・↶ で元どおり
//   主旋律なし・候補 2 つ（選ぶ）・主旋律を直す（見本をすてる → 新しい歌に合わせる）・MIDI／JSON／ZIP・コンソールのエラー 0
// 使い方: node s-a69-matrix.js [mobile|pc]
"use strict";
var path = require("path");
var Q22 = path.join(__dirname, "..", "lib"), L = require(path.join(Q22, "lib")), ok = L.ok;
var S0 = require(path.join(require(path.join(__dirname, "..", "lib", "env")).REPO, "tests/arr-song.js"));
var MOB = (process.argv[2] || "mobile") === "mobile", tag = MOB ? "390px" : "PC";
function J(o) { return JSON.stringify(o); }
// 3/4・6/8 の歌: Aメロ・サビ ＝ 1 小節に 8 分 × (拍 − 1) 拍ぶん ＋ 1 拍の休符／Bメロ ＝ 1 拍の音 ＋ 休符
function simpleMel(tpb, U, beats) {
  var out = [], b, k, run = [67, 69, 71, 72, 74, 72];
  for (b = 0; b < 16; b++) {
    if (b >= 4 && b < 8) { out.push([b * tpb, U, 72, 0.72]); continue; }
    for (k = 0; k < (beats - 1) * (U / 480); k++) { out.push([b * tpb + k * 480, 480, run[(b + k) % run.length], 0.72]); }
  }
  return out;
}
var METERS = [[4, 4, 3840, 960, 4], [3, 4, 2880, 960, 3], [6, 8, 2880, 1440, 2], [12, 8, 5760, 1440, 4]];
var HELP = "window.__m={" +
  "song:function(num,den,notes,name){var p=UGDaw.proj.create('empty',{num:num,den:den,bpm:120}); p=UGDaw.project(); p.name=name; var M=UGDawModel,i,tpb=M.ticksPerBar({num:num,den:den}); if(notes){var t=M.newTrack(p,'歌メロ',M.synthInstrument('pad')); M.newMidiClip(p,t,0,tpb*16,notes,'歌メロ');} p.ext=p.ext||{}; p.ext.xmKey=0; p.ext.xmMode='maj'; p.ext.xmChords={}; for(i=0;i<16;i++){p.ext.xmChords[String(i)]=['I','vi','IV','V'][i%4];} M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:8}); UGDaw.state().view='xmas'; UGXmas.ui.tab='band'; UGBand.ui().view='arr'; UGDaw.xmas.host.render(); return p.id;}," +
  "h:function(){return UGDaw.xmas.host;}," +
  "act:function(v){var h=UGDaw.xmas.host; UGArr.act(h,v); h.render(); return document.getElementById('daw-root')?1:1;}," +
  "sig:function(pr){return JSON.stringify(pr.tracks.filter(function(t){return t.ext&&t.ext.band;}).map(function(t){return [t.ext.band,t.clips.map(function(c){return [c.start,c.len,c.notes];})];}));}," +
  "over:function(pr){var pk=UGArr.melodyPick(pr,''); if(!pk){return -1;} var mm=UGArr.melodyMap(pr,pk.id),o=0; pr.tracks.forEach(function(t){if(!t.ext||(t.ext.band!=='bell'&&t.ext.band!=='harp')){return;} t.clips.forEach(function(c){c.notes.forEach(function(q){var a=c.start+q[0],b=a+Math.max(1,q[1]),ov=0; mm.busy.forEach(function(z){ov+=Math.max(0,Math.min(b,z[1])-Math.max(a,z[0]));}); if(ov>30){o++;}});});}); return o;}," +
  "deco:function(pr){var n=0; pr.tracks.forEach(function(t){if(t.ext&&(t.ext.band==='bell'||t.ext.band==='harp')){t.clips.forEach(function(c){n+=c.notes.length;});}}); return n;}" +
  "}; 1";
(async function () {
  var port = 8990 + Math.floor(Math.random() * 9), B;
  console.log("s-a69-matrix (" + tag + ")");
  try {
    B = await L.start({ mobile: MOB, http: port, cdp: port + 1000 });
    if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    await B.ev(HELP);
    var VER = process.env.UG_VER || "3.16"; ok(new RegExp("v=" + VER.replace(/\./g, "\\.") + "$").test(await B.ev("document.querySelector('script[src*=\"arcade-daw-arrange.js\"]').getAttribute('src')")), tag + " page loads ?v=" + VER);
    var mi, ml, MLS = ["off", "nat", "act"];
    for (mi = 0; mi < METERS.length; mi++) {
      var m = METERS[mi], notes = m[0] === 4 || m[0] === 12 ? S0.a69Notes(m[2], m[3]) : simpleMel(m[2], m[3], m[4]), mk = m[0] + "/" + m[1];
      await B.ev("__m.song(" + m[0] + "," + m[1] + "," + J(notes) + ",'A69 " + mk + "')");
      var row = {}, j0 = await B.ev("JSON.stringify(UGDaw.project().tracks)");
      for (var k = 0; k < 3; k++) {
        ml = MLS[k];
        var r = JSON.parse(await B.ev("(function(){var h=__m.h(); UGArr.act(h,'ml:" + ml + "'); UGArr.act(h,'cmp:rich'); var c=UGArr.ui().cmp, sh=c&&c.cache&&c.cache.rich&&c.cache.rich.shadow; var pv=sh?__m.sig(sh):null; var set=JSON.parse(JSON.stringify(UGArr.ui().set)); set.plan='rich'; var old=JSON.parse(JSON.stringify(set)); delete old.ml; delete old.mt; var po=UGArr.plan(UGDaw.project(),old); var oldSig=po.ok?__m.sig(po.shadow):null; UGArr.act(h,'cmpApply'); UGArr.cmpStop(h); var pr=UGDaw.project(), ap=__m.sig(pr), ov=__m.over(pr), dn=__m.deco(pr); var u=UGDaw.state().undo.length; h.undo(); var back=JSON.stringify(UGDaw.project().tracks); return JSON.stringify({pv:!!pv, same:pv===ap, oldSame:oldSig===ap, over:ov, deco:dn, back:back, u:u});})()"));
        row[ml] = { same: r.same, old: r.oldSame, over: r.over, deco: r.deco };
        ok(r.pv && r.same, tag + " " + mk + " " + ml + ": the C preview equals the ✅ result (MIDI)");
        if (ml === "off") { ok(r.oldSame, tag + " " + mk + " OFF: same MIDI as a v3.15 choice without ml"); }
        else { ok(r.over === 0, tag + " " + mk + " " + ml + ": no bell/harp note over the singing", { over: r.over, deco: r.deco }); }
        ok(r.back === j0, tag + " " + mk + " " + ml + ": ↶ once gives the song back byte-for-byte");
      }
      console.log("  " + mk + " " + J(row));
      await B.ev("(function(){var h=__m.h(); UGArr.act(h,'ml:off'); return 1;})()");
    }
    // 主旋律なし
    await B.ev("__m.song(12,8,null,'A69 なし')");
    var nm = JSON.parse(await B.ev("(function(){var h=__m.h(); UGArr.act(h,'ml:nat'); h.render(); var x=document.body.innerHTML; var s=JSON.parse(JSON.stringify(UGArr.ui().set)); s.plan='rich'; var a=UGArr.plan(UGDaw.project(),s), o=JSON.parse(JSON.stringify(s)); o.ml='off'; var b=UGArr.plan(UGDaw.project(),o); return JSON.stringify({msg:/主旋律の MIDI がない/.test(x), same:a.ok&&b.ok&&__m.sig(a.shadow)===__m.sig(b.shadow)});})()"));
    ok(nm.msg && nm.same, tag + " no melody MIDI: the screen says so and 自然 makes the OFF arrangement", nm);
    // 候補 2 つ・選ぶ
    await B.ev("__m.song(12,8," + J(S0.a69Notes(5760, 1440)) + ",'A69 候補')");
    var two = JSON.parse(await B.ev("(function(){var p=UGDaw.project(),M=UGDawModel,h=__m.h(),t=M.newTrack(p,'ハモリ候補',M.synthInstrument('pad')); M.newMidiClip(p,t,0,5760*16,[[0,2880,60,0.6],[11520,2880,64,0.6]],'下'); UGArr.act(h,'ml:nat'); h.render(); var x=document.body.innerHTML, auto=/自動: 歌メロ/.test(x)&&/候補 2/.test(x), chip=!!document.querySelector('[data-xa=\"mt:'+t.id+'\"]'); var s=JSON.parse(JSON.stringify(UGArr.ui().set)); var d1=UGArr.design(p,s); UGArr.act(h,'mt:'+t.id); var d2=UGArr.design(p,UGArr.ui().set); return JSON.stringify({auto:auto, chip:chip, m1:d1.mel&&d1.mel.name, m2:d2.mel&&d2.mel.name, mt:UGArr.ui().set.mt===t.id});})()"));
    ok(two.auto && two.chip && two.m1 === "歌メロ" && two.m2 === "ハモリ候補" && two.mt, tag + " two candidates: 自動 picks 歌メロ (one track), choosing ハモリ候補 uses that one", two);
    // 主旋律を直す → 見本をすてる → 新しい歌に合わせる
    await B.ev("__m.song(12,8," + J(S0.a69Notes(5760, 1440)) + ",'A69 直す')");
    var ed = JSON.parse(await B.ev("(function(){var h=__m.h(),p=UGDaw.project(); UGArr.act(h,'ml:nat'); UGArr.act(h,'cmp:rich'); UGArr.cmpStop(h); var had=!!UGArr.ui().cmp.cache.rich; var t=p.tracks.filter(function(t){return t.name==='歌メロ';})[0], sn=h.snapAll(); t.clips[0].notes=t.clips[0].notes.filter(function(n){return !(n[0]>=46080&&n[0]<51840);}); h.commit(sn,'歌メロ'); h.render(); var drop=!UGArr.ui().cmp.cache.rich&&/曲が変わった/.test(document.body.innerHTML); UGArr.act(h,'cmp:rich'); UGArr.act(h,'cmpApply'); UGArr.cmpStop(h); var pr=UGDaw.project(); return JSON.stringify({had:had, drop:drop, over:__m.over(pr), deco:__m.deco(pr)});})()"));
    ok(ed.had && ed.drop && ed.over === 0, tag + " editing the melody drops the old preview; the new ✅ follows the new melody (no decoration over the singing)", ed);
    // 書き出し
    var ex = JSON.parse(await B.ev("(function(){var M=UGDawModel,p=UGDaw.project(),mx=M.midiExport(p),mr=mx&&mx.bytes?M.midiRead(mx.bytes,'a.mid'):null,rec=M.toRecord(p,1); return JSON.stringify({midi:!!(mr&&mr.ok), json:JSON.stringify((rec.project||rec).tracks)===JSON.stringify(p.tracks)});})()"));
    var zx = await B.ev("new Promise(function(res){UGDaw.pack.exportZip(function(r){res(JSON.stringify({ok:!!(r&&r.ok), size:r&&r.blob?r.blob.size:0}));});})", true);
    zx = JSON.parse(zx);
    ok(ex.midi && ex.json && zx.ok && zx.size > 0, tag + " MIDI / JSON / ZIP export of the A69 song", { ex: ex, zip: zx });
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, tag + " no console errors", errs.slice(0, 3));
  } catch (e) { ok(false, tag + " stopped", e.message); }
  if (B) { await L.stop(B); }
  var s = L.summary(); console.log(J({ pass: s.pass, fail: s.fail }));
  process.exit(s.fail ? 1 : 0);
})();
