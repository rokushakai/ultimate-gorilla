// S19: §347 A56 の最小の起動確認（390px／PC）: 🎸 バンド → 🌊 をタップで入れる（ノリつき）→ コードを変える（Am→Dm）→ ノリのまま Dm・注意書き・はみ出し・コンソールのエラー 0
"use strict";
var L = require("../lib/lib"), ok = L.ok;
(async function () {
  var B;
  try {
    B = await L.start({ mobile: process.env.PC ? false : true, http: 8789, cdp: 9498 });
    console.log("S19 A56 (" + (process.env.PC ? "pc" : "mobile") + ")");
    await B.ev("__qa.song({ name: 'S19', bpm: 100, bars: 4, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    // 弾いたウクレレ（ノリの元）＋ 🎸 バンド（ドラム・ベース・ピアノ）
    var setup = await B.ev("(function(){var p=UGDaw.project(), M=UGDawModel, Y=UGDawPlay, Bd=UGBand, t=M.newTrack(p,'ウクレレ',M.synthInstrument('pluck')), n=[], b,k,s; for(b=0;b<2;b++){for(k=0;k<8;k++){var t0=b*3840+k*480+(k%2?60:0); for(s=0;s<4;s++){n.push([t0+s*6,200,[67,60,64,69][s],k%2?0.45:0.95]);}}} var c=M.newMidiClip(p,t,0,7680,n,'弾いた'); c.notes=M.cleanNotes(c.notes); c.ext.perf={v:1,inst:'uke',tun:'high',src:'live',str:c.notes.map(function(x){return [67,60,64,69].indexOf(x[2]);}),raw:[],comp:0,auto:0,sig:Y.sigOf(c.notes)}; var cfg=Bd.defCfg(); cfg.parts.gtr.on=false; var h=UGDaw.xmas.host, sn=h.snapAll(); var r=Bd.apply(p,cfg,{kind:'all'},{}); h.commit(sn,'band'); window.__s19={src:c.id, pia:Bd.bandTrack(UGDaw.project(),'piano').clips[0].id}; return r.ok;})()");
    ok(setup, "band made (drums / bass / piano) + a played ukulele clip");
    await B.ev("UGDaw.state().cue = 0; UGDaw.flowGo('play')"); await B.sleep(300);
    await B.ev("(function(){var u=UGDawPlay.ui(); u.gvOpen=true; u.gvSrc='c:'+__s19.src; u.gvBar=1; u.gvBars=2; u.gvGrid='8'; u.gvAmt=50; u.gvT=true; u.gvA=true; u.gvCid=__s19.pia; UGDaw.playp.host.render();})()"); await B.sleep(200);
    var hint = await B.ev("(document.querySelector('.dpl-gv')||{}).textContent||''");
    ok(/コードを変えると作りなおして同じノリを入れなおします/.test(hint), "🌊 panel: says the groove follows chord changes");
    await B.ev("document.querySelector('[data-pl=\"gvapply\"]').scrollIntoView({block:'center'})"); await B.tap('[data-pl="gvapply"]'); await B.sleep(200);
    var st = await B.ev("(function(){var f=UGDawModel.findClip(UGDaw.project(), __s19.pia); return UGXmas.clipState(f.clip);})()");
    ok(st === "groove", "🌊 by tap → the band piano is 'groove' (not 'edited')", st);
    var ch = JSON.parse(await B.ev("(function(){var p=UGDaw.project(), h=UGDaw.xmas.host, q=UGXmas.chordQuickPlan(p,1,'ii','keep'), sn=h.snapAll(); var r=UGXmas.chordQuickApply(p,q); h.commit(sn,'chord'); var c=UGDawModel.findClip(UGDaw.project(), __s19.pia).clip, o={}; c.notes.filter(function(n){return c.start+n[0]>=3840&&c.start+n[0]<7680;}).forEach(function(n){o[n[2]%12]=1;}); return JSON.stringify({ok:r.ok, st:UGXmas.clipState(c), pcs:Object.keys(o).sort(function(a,b){return a-b;}).join(','), late:c.notes.some(function(n){return n[0]%480===30;})});})()"));
    ok(ch.ok && ch.st === "groove" && ch.pcs === "2,5,9" && ch.late, "Am→Dm: bar 2 = D F A, still 'groove', offbeats still late", ch);
    await B.ev("UGDaw.xmas.host.undo()"); await B.sleep(100);
    var un = await B.ev("(function(){var c=UGDawModel.findClip(UGDaw.project(), __s19.pia).clip, o={}; c.notes.filter(function(n){return n[0]>=3840&&n[0]<7680;}).forEach(function(n){o[n[2]%12]=1;}); return Object.keys(o).sort(function(a,b){return a-b;}).join(',')+':'+UGXmas.clipState(c);})()");
    ok(un === "0,4,9:groove", "↶: back to Am, still 'groove'", un);
    var ovf = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth"); ok(!ovf, "no page overflow (🌊 open)");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(L.exitCode());
})();
