// S22: §347 A59 の最小の起動確認（390px／PC）: 12 小節 → 1〜4・5〜8・9〜12 を別々に作る → ノリ A・B・C → 🎸 のタブで新しいパターン → 見本（ちがうノリ 2 つ…分けたまま）→ 🎸 作る（タップ）→ 5 小節目で分かれたまま・それぞれのノリ → ↶・はみ出し・コンソールのエラー 0
"use strict";
var L = require("../lib/lib"), ok = L.ok;
(async function () {
  var B;
  try {
    B = await L.start({ mobile: process.env.PC ? false : true, http: 8792, cdp: 9501 });
    console.log("S22 A59 (" + (process.env.PC ? "pc" : "mobile") + ")");
    await B.ev("__qa.song({ name: 'S22', bpm: 100, bars: 12, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V', '4': 'I', '5': 'vi', '6': 'IV', '7': 'V', '8': 'I', '9': 'vi', '10': 'IV', '11': 'V' } })");
    var setup = await B.ev("(function(){var p=UGDaw.project(), M=UGDawModel, Y=UGDawPlay, Bd=UGBand, t=M.newTrack(p,'ウクレレ',M.synthInstrument('pluck')), n=[], b,k,s; for(b=0;b<2;b++){for(k=0;k<8;k++){var t0=b*3840+k*480+(k%2?(b?30:60):0); for(s=0;s<4;s++){n.push([t0+s*6,200,[67,60,64,69][s],k%2?0.45:0.95]);}}} var c=M.newMidiClip(p,t,0,7680,n,'弾いた'); c.notes=M.cleanNotes(c.notes); c.ext.perf={v:1,inst:'uke',tun:'high',src:'live',str:c.notes.map(function(x){return [67,60,64,69].indexOf(x[2]);}),raw:[],comp:0,auto:0,sig:Y.sigOf(c.notes)}; var cfg=Bd.defCfg(); cfg.fill=false; ['drums','bass','piano','gtr','uke'].forEach(function(k){cfg.parts[k].on=true;}); var h=UGDaw.xmas.host; [{kind:'all'},{kind:'bars',bar:1,bars:4},{kind:'bars',bar:5,bars:4}].forEach(function(r){var sn=h.snapAll(); Bd.apply(UGDaw.project(),cfg,r,{}); h.commit(sn,'band');}); window.__s22={src:c.id, cfg:cfg}; return Bd.bandTrack(UGDaw.project(),'piano').clips.length===3;})()");
    ok(setup, "band made in 3 clips per part (bars 1-4, 5-8, 9-12) + a played ukulele clip");
    await B.ev("UGDaw.state().cue = 0; UGDaw.flowGo('play')"); await B.sleep(300);
    var gv = JSON.parse(await B.ev("(function(){var Y=UGDawPlay, Bd=UGBand, G=[[0,1,2,50,true,true],[15360,2,1,100,true,true],[30720,1,1,25,false,true]], n=0; ['drums','bass','piano','gtr','uke'].forEach(function(pt){Bd.bandTrack(UGDaw.project(),pt).clips.forEach(function(c){G.forEach(function(g){ if(c.start===g[0]){var u=Y.ui(); u.gvSrc='c:'+__s22.src; u.gvBar=g[1]; u.gvBars=g[2]; u.gvGrid='16'; u.gvAmt=g[3]; u.gvT=g[4]; u.gvA=g[5]; u.gvCid=c.id; if(Y.gvApply(UGDaw.playp.host).ok){n++;}}});});}); return JSON.stringify({n:n});})()"));
    ok(gv.n === 15, "grooves A / B / C on the 15 clips", gv);
    // 🎸 のタブ: 新しいパターン → 見本
    await B.ev("(function(){var c=JSON.parse(JSON.stringify(__s22.cfg)); c.parts.bass.pat='walking'; c.parts.drums.pat='shuffleDrum'; c.parts.gtr.dens=2; var u=UGBand.ui(); u.cfg=c; u.cfgP=UGDaw.project().id; u.rng={kind:'all',secs:[],bar:1,bars:8}; u.plan=null; UGDaw.state().view='xmas'; UGXmas.ui.tab='band'; UGDaw.xmas.host.render();})()"); await B.sleep(200);
    var j0 = await B.ev("(function(){var q=JSON.parse(JSON.stringify(UGDaw.project())); delete q.saved; return JSON.stringify(q);})()");
    await B.ev("document.querySelector('[data-xb=\"plan\"]').scrollIntoView({block:'center'})"); await B.tap('[data-xb="plan"]'); await B.sleep(300);
    var ptx = await B.ev("(document.querySelector('.dxb-plan')||document.body).textContent");
    ok(/ちがうノリ 2 つ/.test(ptx) && (await B.ev("(function(){var q=JSON.parse(JSON.stringify(UGDaw.project())); delete q.saved; return JSON.stringify(q);})()")) === j0, "band plan shows 'ちがうノリ 2 つ…分けたまま' and does not change the song (contents; the autosave time aside)");
    await B.ev("document.querySelector('[data-xb=\"apply\"]').scrollIntoView({block:'center'})"); await B.tap('[data-xb="apply"]'); await B.sleep(400);
    var r = JSON.parse(await B.ev("(function(){var Bd=UGBand, out={}; ['drums','bass','piano','gtr','uke'].forEach(function(pt){out[pt]=Bd.bandTrack(UGDaw.project(),pt).clips.slice().sort(function(a,b){return a.start-b.start;}).map(function(c){var g=(c.ext.band.kind==='strum'?c.ext.band.gvx:c.ext.xgen&&c.ext.xgen.gvx)||{}; return [c.start/3840, Bd.clipState(c), g.amt, g.an];});}); return JSON.stringify(out);})()"));
    ok(Object.keys(r).every(function (pt) { return JSON.stringify(r[pt]) === JSON.stringify([[0, "groove", 50, 0], [4, "groove", 100, 4], [8, "groove", 25, 8]]); }), "🎸 apply (tap): still split at bars 5 / 9, each clip keeps its own groove (50% / 100% / 25%, anchors 0 / 4 / 8)", r.bass);
    await B.ev("UGDaw.xmas.host.undo()"); await B.sleep(100);
    ok((await B.ev("(function(){var q=JSON.parse(JSON.stringify(UGDaw.project())); delete q.saved; return JSON.stringify(q);})()")) === j0, "↶: the whole song is back exactly");
    var ovf = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth"); ok(!ovf, "no page overflow (🎸 tab)");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(L.exitCode());
})();
