// S21: §347 A58 の最小の起動確認（390px／PC）: セクションつき 🎸 バンド → 🌊 全部 → 🏁 サビの起伏 → ノリつきのまま・Aメロは同じ → 🔁 差しかえの画面（ノリの注意）→ タップで差しかえ → 🎸 の見本（ノリを入れなおす）→ ↶・はみ出し・コンソールのエラー 0
"use strict";
var L = require("../lib/lib"), ok = L.ok;
(async function () {
  var B;
  try {
    B = await L.start({ mobile: process.env.PC ? false : true, http: 8791, cdp: 9500 });
    console.log("S21 A58 (" + (process.env.PC ? "pc" : "mobile") + ")");
    await B.ev("__qa.song({ name: 'S21', bpm: 100, bars: 4, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    var setup = await B.ev("(function(){var p=UGDaw.project(), M=UGDawModel, Y=UGDawPlay, Bd=UGBand; M.addSection(p,{name:'Aメロ',bar:1,bars:2}); M.addSection(p,{name:'サビ',bar:3,bars:2}); var t=M.newTrack(p,'ウクレレ',M.synthInstrument('pluck')), n=[], b,k,s; for(b=0;b<2;b++){for(k=0;k<8;k++){var t0=b*3840+k*480+(k%2?(b?30:60):0); for(s=0;s<4;s++){n.push([t0+s*6,200,[67,60,64,69][s],k%2?0.45:0.95]);}}} var c=M.newMidiClip(p,t,0,7680,n,'弾いた'); c.notes=M.cleanNotes(c.notes); c.ext.perf={v:1,inst:'uke',tun:'high',src:'live',str:c.notes.map(function(x){return [67,60,64,69].indexOf(x[2]);}),raw:[],comp:0,auto:0,sig:Y.sigOf(c.notes)}; var cfg=Bd.defCfg(); cfg.fill=false; ['drums','bass','piano','gtr','uke'].forEach(function(k){cfg.parts[k].on=true;}); var h=UGDaw.xmas.host, sn=h.snapAll(); var r=Bd.apply(p,cfg,{kind:'all'},{}); h.commit(sn,'band'); window.__s21={src:c.id, cfg:cfg}; return r.ok;})()");
    ok(setup, "band made (5 parts × Aメロ / サビ) + a played ukulele clip");
    await B.ev("UGDaw.state().cue = 0; UGDaw.flowGo('play')"); await B.sleep(300);
    var gv = JSON.parse(await B.ev("(function(){var Y=UGDawPlay, Bd=UGBand, p=UGDaw.project(), n=0; ['drums','bass','piano','gtr','uke'].forEach(function(pt){Bd.bandTrack(UGDaw.project(),pt).clips.forEach(function(c){var u=Y.ui(); u.gvSrc='c:'+__s21.src; u.gvBar=1; u.gvBars=2; u.gvGrid='16'; u.gvAmt=50; u.gvT=true; u.gvA=true; u.gvCid=c.id; if(Y.gvApply(UGDaw.playp.host).ok){n++;}});}); var st=[]; ['drums','bass','piano','gtr','uke'].forEach(function(pt){Bd.bandTrack(UGDaw.project(),pt).clips.forEach(function(c){st.push(Bd.clipState(c));});}); return JSON.stringify({n:n, st:st});})()"));
    ok(gv.n === 10 && gv.st.every(function (s) { return s === "groove"; }), "🌊 on all 10 band clips: all 'groove'", gv);
    var en = JSON.parse(await B.ev("(function(){var p=UGDaw.project(), M=UGDawModel, X=UGXmas, Bd=UGBand, h=UGDaw.xmas.host, sab=M.sectionsOf(p).filter(function(s){return s.name==='サビ';})[0], a0={}; ['drums','bass','piano','gtr','uke'].forEach(function(pt){a0[pt]=JSON.stringify(Bd.bandTrack(p,pt).clips.filter(function(c){return c.start<7680;})[0].notes);}); var pl=X.energyPlan(p,sab.id,1), sn=h.snapAll(); X.energyApply(p,pl); h.commit(sn,'energy'); p=UGDaw.project(); var same=true, st=[]; ['drums','bass','piano','gtr','uke'].forEach(function(pt){var cs=Bd.bandTrack(p,pt).clips; if(JSON.stringify(cs.filter(function(c){return c.start<7680;})[0].notes)!==a0[pt]){same=false;} st.push(Bd.clipState(cs.filter(function(c){return c.start>=7680;})[0]));}); window.__s21.sab=sab.id; return JSON.stringify({n:pl.n, keep:pl.keep, same:same, st:st});})()"));
    ok(en.n === 5 && en.keep.length === 0 && en.same && en.st.every(function (s) { return s === "groove"; }), "🏁 サビ → 1: 5 grooved clips regenerated, Aメロ unchanged, サビ still 'groove'", en);
    // 🔁 差しかえの画面（サビのピアノ）
    await B.ev("(function(){var p=UGDaw.project(), c=UGBand.bandTrack(p,'piano').clips.filter(function(c){return c.start>=7680;})[0]; UGDaw.state().view='xmas'; UGXmas.ui.tab='arr'; UGXmas.ui.asec=__s21.sab; UGXmas.ui.aclip=c.id; UGDaw.xmas.host.render(); window.__s21.pc=c.id;})()"); await B.sleep(300);
    var sc = await B.ev("(document.querySelector('.dxm-part')||document.body).textContent");
    ok(/ノリつきです。新しいパターンの音符に、同じノリを入れなおします/.test(sc) && !!(await B.ev("!!document.querySelector('[data-xm=\"aApply\"]')")), "🔁 swap screen on the grooved piano: says the groove is re-applied, the normal 差しかえる button (no overwrite warning)");
    await B.ev("document.querySelector('[data-xm=\"aApply\"]').scrollIntoView({block:'center'})"); await B.tap('[data-xm="aApply"]'); await B.sleep(300);
    var sw = await B.ev("(function(){var f=UGDawModel.findClip(UGDaw.project(), __s21.pc); return f?UGBand.clipState(f.clip):'gone';})()");
    ok(sw === "groove", "🔁 tap 差しかえる: the piano is still 'groove'", sw);
    var bp = JSON.parse(await B.ev("(function(){var c=JSON.parse(JSON.stringify(__s21.cfg)); c.secs[__s21.sab]={sv:1,p:{bass:{pat:'walking',d:null,sv:null}}}; var r=UGBand.plan(UGDaw.project(), c, {kind:'secs', secs:[__s21.sab]}, {}); return JSON.stringify(r.items.map(function(z){return z.part+':'+z.act+':'+z.why;}));})()"));
    ok(bp.length === 5 && bp.every(function (z) { return /:regen:.*ノリを入れなおしました/.test(z); }), "🎸 plan (サビ, new bass pattern): every grooved clip 'regen' with 'ノリを入れなおしました'", bp);
    await B.ev("UGDaw.xmas.host.undo()"); await B.sleep(100);
    var un = await B.ev("(function(){var f=UGDawModel.findClip(UGDaw.project(), __s21.pc); return f?UGBand.clipState(f.clip):'gone';})()");
    ok(un === "groove", "↶ the swap: still 'groove'", un);
    var ovf = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth"); ok(!ovf, "no page overflow (🔁 screen)");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  if (B) { await L.stop(B); }
  process.exit(L.exitCode());
})();
