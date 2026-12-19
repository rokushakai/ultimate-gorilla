// S8: v3.13 で曲を作る（ウクレレ: A を手で直す → B → A に重ねる＝perf v2、ピアノ、ドラム）→ JSON・ZIP・MIDI を書き出す → 読み戻す
//   書き出したファイルは qa/out/ に残す（S9 の v3.12 の互換で使う）
"use strict";
var L = require("../lib/lib"), ok = L.ok, fs = require("fs"), path = require("path");
var SMF = require(path.join(L.REPO, "tests", "smf-ref"));
// 書き出したファイルは out/s8-files に残す（S9 の v3.12 の互換で使う）
var OUT = require("../lib/env").out("s8-files");
function J(o) { return JSON.stringify(o); }
async function waitFile(dir, re, ms) { var t = Date.now(); for (;;) { var l = fs.readdirSync(dir).filter(function (f) { return re.test(f) && !/\.crdownload$/.test(f); }); if (l.length) { return path.join(dir, l[0]); } if (Date.now() - t > (ms || 15000)) { return null; } await L.C.sleep(150); } }
async function setFile(B, sel, file) {
  var doc = await B.send("DOM.getDocument", { depth: -1, pierce: true }), q = await B.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: sel });
  if (!q.result || !q.result.nodeId) { throw new Error("no input " + sel); }
  return B.send("DOM.setFileInputFiles", { nodeId: q.result.nodeId, files: [file] });
}
module.exports = { waitFile: waitFile, setFile: setFile };
if (require.main !== module) { return; }
(async function () {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  var B = await L.start({ mobile: true, http: 8774, cdp: 9481, dl: OUT });
  var tap = B.tap;
  try {
    console.log("S8 export / import (v3.13)");
    await B.ev("__qa.song({ name: 'S8互換', bpm: 120, bars: 8, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    await B.ev("UGDaw.state().cue = 0; UGDaw.playp.open('', {inst: 'uke'})"); await B.sleep(300);
    // ウクレレ A（弾く）
    async function rec(acts) { await B.ev("UGDawPlay.act(UGDaw.playp.host, 'rec')"); var r = await L.waitRec(B, "count"), k; for (k = 0; k < acts.length; k++) { await L.until(B, r.t0 + acts[k][0], 0.005); await B.ev(acts[k][1].replace(/T/g, String(r.t0 + acts[k][0]))); } await L.waitRec(B, null, 20000); return r; }
    var H = "UGDaw.playp.host";
    await rec([[0.5, "UGDawPlay.setChord('C'); UGDawPlay.strumAt(" + H + ", 'down', T, 0.8)"], [2.5, "UGDawPlay.setChord('Am'); UGDawPlay.strumAt(" + H + ", 'down', T, 0.8)"], [4.5, "UGDawPlay.setChord('F'); UGDawPlay.strumAt(" + H + ", 'up', T, 0.8)"]]);
    var cid = await B.ev("UGDawPlay.ui().last.cid"), tid = await B.ev("UGDawPlay.ui().tid");
    await B.ev("UGDaw.openRoll(" + J(cid) + "); UGDaw.edit.add(3840 * 2 + 480, 76); UGDaw.closeRoll()");
    await B.ev("UGDaw.playp.open(" + J(tid) + ", {cid: " + J(cid) + ", mode: 'take'})"); await B.sleep(200);
    await rec([[1, "UGDawPlay.setChord('G'); UGDawPlay.strumAt(" + H + ", 'down', T, 0.8)"]]);
    await B.ev("UGDawPlay.act(" + H + ", 'tu:A'); UGDawPlay.act(" + H + ", 'mode:dub')");
    await rec([[6.5, "UGDawPlay.setChord('G'); UGDawPlay.strumAt(" + H + ", 'down', T, 0.8)"]]);
    // ピアノ・ドラム
    await B.ev("UGDaw.stop(); UGDaw.state().cue = 0; UGDawPlay.leave(); UGDaw.playp.open('', {inst: 'piano'})"); await B.sleep(200);
    await rec([[0, "UGDawPlay.keyOn(" + H + ", 'f1', 60, 0.9, T)"], [0.5, "UGDawPlay.keyOff(" + H + ", 'f1', T)"], [2, "UGDawPlay.chordOn(" + H + ", 'c1', 'Am', 0.7, T)"], [3.5, "UGDawPlay.chordOff(" + H + ", 'c1', T)"]]);
    await B.ev("UGDaw.stop(); UGDaw.state().cue = 0; UGDawPlay.leave(); UGDaw.playp.open('', {inst: 'drum'})"); await B.sleep(200);
    await rec([[0, "UGDawPlay.drumHit(" + H + ", 36, 0.9, T)"], [0.5, "UGDawPlay.drumHit(" + H + ", 42, 0.7, T)"], [1.03, "UGDawPlay.drumHit(" + H + ", 38, 0.8, T)"]]);
    await B.ev("UGDawPlay.leave(); UGDaw.state().view = 'arr'; UGDaw.view.set(UGDaw.view.mode())");
    var song = JSON.parse(await B.fn(function (cid) {
      var Y = UGDawPlay, p = UGDaw.project(), f = UGDawModel.findClip(p, cid), c = f.clip;
      return JSON.stringify({ tracks: p.tracks.map(function (t) { return { name: t.name, prog: t.instrument && t.instrument.prog, clips: t.clips.map(function (x) { return { id: x.id, n: x.notes.length, perf: x.ext && x.ext.perf ? x.ext.perf.v + "/" + x.ext.perf.inst : "", takes: x.ext && x.ext.mtakes ? x.ext.mtakes.cur + "/" + x.ext.mtakes.list.length : "" }; }) }; }), uke: { notes: c.notes, st: Y.perfState(c), v: c.ext.perf.v, takes: Y.takesOf(c).list.map(function (e) { return e.id + ":" + e.n + ":" + e.state; }) } });
    }, cid));
    console.log("   song:", J(song.tracks));
    ok(song.uke.v === 2 && song.uke.takes.length === 2 && song.uke.notes.some(function (n) { return n[2] === 76; }), "ukulele clip: take A (edited + overdub, perf v2) and take B", song.uke.takes);
    fs.writeFileSync(path.join(OUT, "song-v313.json"), J({ cid: cid, tid: tid, tracks: await B.ev("JSON.stringify(UGDaw.project().tracks)") }));
    var tracks0 = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    // 📁 曲 → JSON・ZIP・MIDI を書き出す（ボタン）
    await tap("[data-go-proj]"); await B.sleep(400);
    var shareWas = await B.ev("typeof navigator.share"); await B.ev("Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })");
    console.log("   navigator.share in headless Chrome: " + shareWas + " (turned off → the download path)");
    await tap('[data-pj="export"]');
    var fJson = await waitFile(OUT, /^S8.*\.json$/);
    ok(!!fJson, "JSON written", fJson && path.basename(fJson));
    await tap('[data-pj="midiOut"]'); await B.sleep(300);
    await tap('.dp-dl[href][download$=".mid"]');
    var fMid = await waitFile(OUT, /\.mid$/);
    ok(!!fMid, "MIDI written", fMid && path.basename(fMid));
    await tap('[data-pj="pack"]');
    for (var w = 0; w < 60 && !(await B.ev("!!document.querySelector('.dp-dl[download$=\".zip\"]')")); w++) { await B.sleep(200); }
    await tap('.dp-dl[download$=".zip"]');
    var fZip = await waitFile(OUT, /\.zip$/);
    ok(!!fZip, "ZIP written", fZip && path.basename(fZip));
    // JSON の中身
    var jrec = JSON.parse(fs.readFileSync(fJson, "utf8")), jt = J(jrec.tracks || (jrec.project && jrec.project.tracks));
    ok(jt === tracks0, "the JSON holds exactly the song's tracks (takes, perf v2, edited notes)", jt ? jt.length : 0);
    // MIDI の中身（独立したパーサー）: ウクレレ ＝ いまのテイクの音符、テイクは入らない
    var smf = SMF.parse(Array.prototype.slice.call(fs.readFileSync(fMid))), div = smf.division || smf.ppq || (smf.header && smf.header.division);
    var trk = smf.tracks.map(function (t) { var pn = SMF.pairNotes(t); return { name: t.name || "", n: pn.notes.length, overlap: pn.overlap, unclosed: pn.unclosed, notes: pn.notes }; }).filter(function (t) { return t.n > 0; });
    console.log("   MIDI division " + div + ", tracks with notes: " + J(trk.map(function (t) { return [t.name, t.n, t.overlap]; })));
    var sc = 960 / (div || 960), uk = trk.filter(function (t) { return t.n === song.uke.notes.length; })[0];
    var same = uk && uk.notes.every(function (n, i) { return song.uke.notes.some(function (q) { return Math.abs(q[0] - n.on * sc) <= sc && q[2] === n.key; }); });
    ok(uk && same && trk.every(function (t) { return t.overlap === 0 && t.unclosed === 0; }), "MIDI: the ukulele track = the current take's notes (incl. the hand-added 76), no same-pitch overlaps, every note closed", { uke: uk && uk.n, same: same });
    // 読み戻す: JSON → 新しい曲として、ZIP → 復元、MIDI → 取りこみ
    await B.ev("__qa.clear()");
    await setFile(B, ".dp-file", fJson); await B.sleep(1200);
    var back1 = await B.ev("JSON.stringify(UGDaw.project().tracks)"), nm1 = await B.ev("UGDaw.project().name"), id1 = await B.ev("UGDaw.project().id");
    ok(back1 === tracks0, "JSON read back: tracks identical (" + nm1 + ")", { same: back1 === tracks0 });
    await B.ev("UGDaw.state().view = 'proj'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(300);
    await setFile(B, ".dp-zipfile", fZip);
    for (w = 0; w < 50 && /busy/.test(await B.ev("document.body.innerText.indexOf('ZIP を確かめて') >= 0 ? 'busy' : 'x'")); w++) { await B.sleep(200); }
    await B.sleep(800);
    var zmsg = await B.ev("(document.querySelector('.dp-pack .daw-info, .dp-pack .daw-msg')||{}).textContent||''");
    var restored = JSON.parse(await B.fn(function () { var L0 = UGDaw.state && window.UGDaw ? null : null; return JSON.stringify({ name: UGDaw.project().name, id: UGDaw.project().id }); }));
    console.log("   ZIP:", zmsg.slice(0, 120), J(restored));
    // ZIP は保存した曲の一覧に入るので、その曲を開いて比べる
    var opened = JSON.parse(await B.fn(function (t0) { var keys = Object.keys(localStorage), out = []; keys.forEach(function (k) { if (/daw/i.test(k)) { out.push(k + ":" + (localStorage.getItem(k) || "").length); } }); return JSON.stringify({ keys: out }); }, null));
    console.log("   storage keys:", J(opened.keys).slice(0, 400));
    var zr = JSON.parse(await B.fn(function () { var k, out = null; for (k in localStorage) { if (/^ultimateGorillaDawV1:p:/.test(k)) { var o = JSON.parse(localStorage.getItem(k)), pr = o.project || o; if (/復元/.test(pr.name || "")) { out = { name: pr.name, tracks: JSON.stringify(pr.tracks) }; } } } return JSON.stringify(out); }));
    ok(zr && zr.tracks === tracks0, "ZIP restored as a saved song: tracks identical (" + (zr && zr.name) + ")", zr && zr.tracks.length);
    // MIDI を取りこむ
    await B.ev("UGDaw.state().view = 'proj'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(300);
    await setFile(B, ".dp-midifile", fMid); await B.sleep(1500);
    var mi = JSON.parse(await B.ev("JSON.stringify({name: UGDaw.project().name, tr: UGDaw.project().tracks.map(function(t){return [t.name, t.clips.reduce(function(a,c){return a + (c.notes ? c.notes.length : 0);}, 0)];}), msg: (document.querySelector('.dp-midi .daw-info, .dp-midi .daw-msg, .daw-info')||{}).textContent || ''})"));
    console.log("   MIDI import:", J(mi).slice(0, 300));
    ok(/トラック 5 本・音符 25 個/.test(mi.msg), "MIDI read back (import preview): 5 tracks, 25 notes = 1 + 17 (ukulele, current take) + 4 + 3", mi.msg.slice(0, 80));
  } catch (e) { ok(false, "scenario crashed", e.message); }
  var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
  ok(errs.length === 0, "no console errors", errs);
  console.log(J(L.summary()));
  await L.stop(B); process.exit(L.exitCode());
})();
