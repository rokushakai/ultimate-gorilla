// S23: §347 A60 の最小の起動確認（390px／PC）: 🎸 バンド → 🌊 50% 全部 → 🥁 グルーヴのタブで強いスイング（75）→ 見本（ノリつきも作りなおす）→ タップで変える → ノリつきのまま・裏はスイングと演奏のまんなか → 0 に戻す → 最初の音符 → ↶・はみ出し・コンソールのエラー 0
"use strict";
var L = require("../lib/lib"), ok = L.ok;
(async function () {
  var B;
  try {
    B = await L.start({ mobile: process.env.PC ? false : true, http: 8803, cdp: 9512 });
    console.log("S23 A60 (" + (process.env.PC ? "pc" : "mobile") + ")");
    await B.ev("__qa.song({ name: 'S23', bpm: 100, bars: 4, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    var setup = await B.ev("(function(){var p=UGDaw.project(), M=UGDawModel, Y=UGDawPlay, Bd=UGBand, t=M.newTrack(p,'ウクレレ',M.synthInstrument('pluck')), n=[], b,k,s; for(b=0;b<2;b++){for(k=0;k<8;k++){var t0=b*3840+k*480+(k%2?(b?30:60):0); for(s=0;s<4;s++){n.push([t0+s*6,200,[67,60,64,69][s],k%2?0.45:0.95]);}}} var c=M.newMidiClip(p,t,0,7680,n,'弾いた'); c.notes=M.cleanNotes(c.notes); c.ext.perf={v:1,inst:'uke',tun:'high',src:'live',str:c.notes.map(function(x){return [67,60,64,69].indexOf(x[2]);}),raw:[],comp:0,auto:0,sig:Y.sigOf(c.notes)}; var cfg=Bd.defCfg(); cfg.fill=false; ['drums','bass','piano','gtr','uke'].forEach(function(k){cfg.parts[k].on=true;}); var h=UGDaw.xmas.host, sn=h.snapAll(); var r=Bd.apply(p,cfg,{kind:'all'},{}); h.commit(sn,'band'); window.__s23={src:c.id}; return r.ok;})()");
    ok(setup, "band made (5 parts) + a played ukulele clip");
    await B.ev("UGDaw.state().cue = 0; UGDaw.flowGo('play')"); await B.sleep(300);
    var gv = await B.ev("(function(){var Y=UGDawPlay, Bd=UGBand, n=0; ['drums','bass','piano','gtr','uke'].forEach(function(pt){Bd.bandTrack(UGDaw.project(),pt).clips.forEach(function(c){var u=Y.ui(); u.gvSrc='c:'+__s23.src; u.gvBar=1; u.gvBars=2; u.gvGrid='16'; u.gvAmt=50; u.gvT=true; u.gvA=true; u.gvCid=c.id; if(Y.gvApply(UGDaw.playp.host).ok){n++;}});}); window.__s23.n0=(function(){var o={}; ['drums','bass','piano','gtr','uke'].forEach(function(pt){o[pt]=JSON.stringify(Bd.bandTrack(UGDaw.project(),pt).clips[0].notes);}); return JSON.stringify(o);})(); return n;})()");
    ok(gv === 5, "🌊 50% on the 5 band clips", gv);
    // 🥁 のタブ: 強いスイング → 見本
    await B.ev("(function(){UGDaw.state().view='xmas'; UGXmas.ui.tab='groove'; UGXmas.ui.gamt=75; UGXmas.ui.gbpm=null; UGDaw.xmas.host.render();})()"); await B.sleep(300);
    var tx = await B.ev("(document.querySelector('.dxm-groove')||document.body).textContent");
    ok(/作りなおす: 5 クリップ/.test(tx) && !/手で直した・確かめられない（変えない）/.test(tx), "🥁 tab plan: the 5 grooved clips are in 're-make' (none kept)", String(tx).slice(0, 160));
    await B.ev("document.querySelector('[data-xm=\"gApply\"]').scrollIntoView({block:'center'})"); await B.tap('[data-xm="gApply"]'); await B.sleep(400);
    var r = JSON.parse(await B.ev("(function(){var Bd=UGBand, p=UGDaw.project(), st=[], off=[]; ['drums','bass','piano','gtr','uke'].forEach(function(pt){var c=Bd.bandTrack(p,pt).clips[0]; st.push(Bd.clipState(c));}); var pc=Bd.bandTrack(p,'piano').clips[0]; pc.notes.forEach(function(n){var x=n[0]%960; if(x>=480&&x<680&&off.indexOf(x)<0){off.push(x);}}); return JSON.stringify({st:st, off:off.sort(), sw:p.ext.xmGroove});})()"));
    ok(r.sw === 75 && r.st.every(function (s) { return s === "groove"; }) && r.off.length > 0 && r.off.every(function (x) { return x === 570 || x === 555; }), "tap 変える: swing 75, all still 'groove', piano offbeats halfway between the swing (+120) and the groove (+60/+30)", r);
    await B.ev("(function(){UGXmas.ui.gamt=0; UGDaw.xmas.host.render();})()"); await B.sleep(200);
    await B.ev("document.querySelector('[data-xm=\"gApply\"]').scrollIntoView({block:'center'})"); await B.tap('[data-xm="gApply"]'); await B.sleep(400);
    var back = await B.ev("(function(){var o={}; ['drums','bass','piano','gtr','uke'].forEach(function(pt){o[pt]=JSON.stringify(UGBand.bandTrack(UGDaw.project(),pt).clips[0].notes);}); return JSON.stringify(o)===__s23.n0;})()");
    ok(back, "swing back to 0 (tap): exactly the first grooved notes");
    await B.ev("UGDaw.xmas.host.undo()"); await B.sleep(100);
    var un = await B.ev("UGDaw.project().ext.xmGroove");
    ok(un === 75, "↶: swing 75 again", un);
    var ovf = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth"); ok(!ovf, "no page overflow (🥁 tab)");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(L.exitCode());
})();
