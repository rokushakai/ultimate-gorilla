// v3.13 公開の確かめ: 読みこみ（?v=3.13・200）・RPG の起動・デバッグセンター → DAW・A61〜A64 の画面・コンソール
// 使い方: node s-ui.js <base URL（/ で終わる）| local> [mobile|pc]
"use strict";
var path = require("path"), fs = require("fs");
var Q22 = path.join(__dirname, "..", "lib");
var C = require(path.join(Q22, "cdp")), boot = require(path.join(Q22, "boot"));
var REPO = require(path.join(__dirname, "..", "lib", "env")).REPO;
var MODE = process.argv[3] || "mobile", MOB = MODE === "mobile", VER = process.env.UG_VER || "3.13";
var RES = [];
function ok(c, name, d) { RES.push({ pass: !!c, name: name, detail: d }); console.log((c ? "  ok   " : "  FAIL ") + name + (d !== undefined ? "  " + JSON.stringify(d).slice(0, 500) : "")); return !!c; }
(async function () {
  var arg = process.argv[2] || "local", srv = null, base = arg, port = MOB ? 8861 : 8862;
  if (arg === "local") { srv = await C.serve(REPO, port); base = "http://127.0.0.1:" + port + "/"; }
  var prof = require(path.join(__dirname, "..", "lib", "env")).profile("ui-" + MODE);
  var B = await C.launch({ port: MOB ? 9561 : 9562, profile: prof }), resp = {}, failed = [];
  var origOn = null;
  try {
    console.log("s-ui " + base + " (" + MODE + ")");
    await B.send("Network.enable"); await B.send("Network.setCacheDisabled", { cacheDisabled: false });
    // ネットワークの結果を集める（cdp.js の onmessage を包む）
    var ws = null; // cdp.js は ws を出していないので、Network は Performance の代わりにページの resource timing と fetch で確かめる
    var st = await boot.openDaw(B, base, MOB);
    var boot0 = await B.ev("JSON.stringify({settings: !!document.getElementById('btn-settings'), title: document.title, errs: 0})");
    ok(JSON.parse(boot0).settings, "RPG started (settings button present)", JSON.parse(boot0).title);
    // 読みこんだ JS・CSS の版と、サーバーの答え（同じ URL をもう一度取りにいく・no-store ではなくふつうに）
    var refs = JSON.parse(await B.ev("JSON.stringify([].slice.call(document.querySelectorAll('script[src],link[rel=stylesheet][href]')).map(function(e){return e.getAttribute('src')||e.getAttribute('href');}))"));
    var local = refs.filter(function (u) { return !/^https?:/.test(u); });
    ok(local.length >= 24 && local.every(function (u) { return new RegExp("\\?v=" + VER.replace(".", "\\.") + "$").test(u); }), "every local script/style has ?v=" + VER + " (" + local.length + ")", local.filter(function (u) { return !/\?v=/.test(u) || u.indexOf("v=" + VER) < 0; }));
    var rt = JSON.parse(await B.ev("JSON.stringify(performance.getEntriesByType('resource').filter(function(e){return /\\.(js|css)(\\?|$)/.test(e.name);}).map(function(e){return {u:e.name, s:e.responseStatus, t:e.transferSize};}))"));
    var bad = rt.filter(function (e) { return e.s && e.s !== 200 && e.s !== 304; });
    ok(rt.length >= local.length && bad.length === 0, "all JS/CSS answered 200 (" + rt.length + " resources)", bad);
    var chk = JSON.parse(await B.ev("Promise.all(['arcade-daw-play.js','arcade-daw.js','arcade-daw-model.js','arcade-daw-band.js'].map(function(f){return fetch(f+'?v=" + VER + "').then(function(r){return r.text().then(function(t){return {f:f, s:r.status, n:t.length, a64:/takeFromClip/.test(t), a61:/gvBulkApply/.test(t), a62:/NEW_METERS/.test(t), a63:/SECTION_TEMPLATES|secTplHtml/.test(t)};});});})).then(JSON.stringify)"));
    ok(chk.every(function (x) { return x.s === 200; }) && chk[0].a64 && chk[0].a61 && chk[2].a62 && chk[1].a63, "served files are the new code (A61 gvBulkApply, A62 NEW_METERS, A63 templates, A64 takeFromClip)", chk);
    // デバッグセンター → DAW
    var r = await boot.toDaw(B); ok(r === "ok", "debug center → Gorilla DAW opens", r);
    await B.ev(fs.readFileSync(path.join(Q22, "page.js"), "utf8"));
    ok(await B.ev("!!(window.UGDaw && window.UGDawPlay && window.UGBand && window.UGDawModel && window.UGSynth)"), "UGDaw, UGDawPlay, UGBand, UGDawModel, UGSynth present");
    if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    // A62: 📁 新しい曲の拍子・BPM
    await B.ev("UGDaw.state().view = 'proj'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(400);
    var a62 = JSON.parse(await B.ev("JSON.stringify({m: [].slice.call(document.querySelectorAll('[data-pj^=\"nm:\"]')).map(function(e){return e.textContent.trim();}), bpm: !!document.querySelector('.dp-nbpm')})"));
    ok(a62.m.length >= 4 && a62.bpm, "A62: new-song meter chips and BPM shown", a62);
    // A63: 曲の構成のひな形
    await B.ev("__qa.song({ name: 'REL', bpm: 120, bars: 8, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    await B.ev("UGDaw.state().view = 'sec'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(400);
    var a63 = JSON.parse(await B.ev("JSON.stringify([].slice.call(document.querySelectorAll('[data-sx^=\"tpl:\"]')).map(function(e){return e.textContent.trim();}))"));
    ok(a63.length >= 3, "A63: section templates shown", a63);
    // 弾いたウクレレのクリップ ＋ 🎸 バンド（ベース・ドラム）
    var mk = await B.ev("(function(){var p=UGDaw.project(),M=UGDawModel,Y=UGDawPlay,t=M.newTrack(p,'ウクレレ（弾いた）',M.synthInstrument('pluck')),n=[[0,900,67,0.8],[6,900,60,0.8],[12,900,64,0.8],[18,900,72,0.8],[1920,900,67,0.7],[1926,900,60,0.7],[1932,900,64,0.7],[1938,900,72,0.7]],c=M.newMidiClip(p,t,0,3840*2,n,'弾いた'); c.notes=M.cleanNotes(c.notes); c.ext.perf={v:2,inst:'uke',tun:'high',src:'live',str:c.notes.map(function(x){return [67,60,64,72].indexOf(x[2]);}),passes:[],comp:0,auto:0,sig:Y.sigOf(c.notes)}; var cfg=UGBand.defCfg(); cfg.fill=false; var sn=UGDaw.xmas.host.snapAll(); UGBand.apply(UGDaw.project(),cfg,{kind:'all'},{}); UGDaw.xmas.host.commit(sn,'band'); window.__rel={uke:c.id, tid:t.id}; return JSON.stringify(window.__rel);})()");
    ok(!!JSON.parse(mk).uke, "made a played ukulele clip and a band", mk);
    // A61: 🌊 の入れる先「曲の伴奏全部」
    await B.ev("(function(){var h=UGDaw.playp.host,Y=UGDawPlay; Y.open(h, __rel.tid, {cid: __rel.uke, mode: 'dub', inst: 'uke'}); Y.ui().last={cid: __rel.uke, moved:false, mode:'new', text:''}; Y.ui().gvOpen=true; UGDaw.state().view='play'; h.render();})()"); await B.sleep(400);
    var a61a = await B.ev("!!document.querySelector('[data-pl=\"gvsc:all\"]')");
    if (a61a) { if (MOB) { await B.tap('[data-pl="gvsc:all"]'); } else { await B.click('[data-pl="gvsc:all"]'); } await B.sleep(400); }
    var a61 = JSON.parse(await B.ev("JSON.stringify({on: !!document.querySelector('[data-pl=\"gvsc:all\"].daw-on'), bulk: !!document.querySelector('[data-pl=\"gvbulk\"]'), scope: UGDawPlay.ui().gvScope})"));
    ok(a61a && a61.on && a61.bulk, "A61: 🌊 bulk groove target 'all accompaniment' shown and selectable (apply button present)", a61);
    // A64: アレンジのクリップ → 🎞️ もう 1 テイク → カウントイン → やめる
    await B.ev("(function(){var h=UGDaw.playp.host; UGDaw.state().view='arr'; UGDaw.state().sel={kind:'clip', id:__rel.uke}; UGDaw.view.set(UGDaw.view.mode());})()"); await B.sleep(500);
    var vis = await B.ev("(function(){var e=document.querySelector('[data-cl=\"take1\"]'); if(!e) return false; var r=e.getBoundingClientRect(); return r.width>0;})()");
    ok(vis, "A64: 🎞️ もう 1 テイク（すぐ録る） shown on the selected clip");
    var j0 = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    if (vis) { if (MOB) { await B.tap('[data-cl="take1"]'); } else { await B.click('[data-cl="take1"]'); } }
    var rs = null, k; for (k = 0; k < 40; k++) { rs = await B.ev("JSON.stringify(UGDawPlay.rec() ? {s: UGDawPlay.rec().state, m: UGDawPlay.rec().mode, cid: UGDawPlay.rec().cid, inst: UGDawPlay.ui().inst} : null)"); rs = JSON.parse(rs); if (rs && (rs.s === "count" || rs.s === "wait")) { break; } await B.sleep(100); }
    ok(rs && rs.m === "take" && rs.inst === "uke", "A64: one tap → count-in (take mode, ukulele)", rs);
    if (rs) { if (MOB) { await B.tap('[data-pl="cancel"]'); } else { await B.click('[data-pl="cancel"]'); } await B.sleep(400); }
    ok((await B.ev("JSON.stringify(UGDaw.project().tracks)")) === j0 && !(await B.ev("!!UGDawPlay.rec()")), "A64: cancel → song unchanged");
    var ovf = await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth"); ok(!ovf, "no page overflow");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors", errs);
    var warns = B.log.filter(function (e) { return e.k !== "EXC" && e.k !== "error" && e.k !== "LOG-error"; }); console.log("  (warnings: " + warns.length + ") " + JSON.stringify(warns.slice(0, 5)).slice(0, 600));
  } catch (e) { ok(false, "scenario stopped", e.message); }
  try { await B.close(); } catch (e) {} if (srv) { srv.close(); }
  await C.sleep(800); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {}
  var f = RES.filter(function (r) { return !r.pass; }); console.log(JSON.stringify({ pass: RES.length - f.length, fail: f.length }));
  process.exit(f.length ? 1 : 0);
})();
