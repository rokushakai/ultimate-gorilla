// S9（F）: v3.13 の曲を本物の v3.12（pages-v3.12）で開く → 再生の互換・編集して保存したときのデータ保持 → v3.13 で開きなおす
"use strict";
var L = require("../lib/lib"), ok = L.ok, fs = require("fs"), path = require("path"), S8 = require("./s8-files");
var E = require("../lib/env"), OUT = E.out("s8-files"), V312 = E.old("v312"), OUT2 = E.out("s9-compat-v312");
function J(o) { return JSON.stringify(o); }
(async function () {
  fs.rmSync(OUT2, { recursive: true, force: true }); fs.mkdirSync(OUT2, { recursive: true });
  var fJson = fs.readdirSync(OUT).filter(function (f) { return /\.json$/.test(f) && /^S8/.test(f); })[0], fZip = fs.readdirSync(OUT).filter(function (f) { return /\.zip$/.test(f); })[0];
  var ref = JSON.parse(fs.readFileSync(path.join(OUT, "song-v313.json"), "utf8")), refTracks = JSON.parse(ref.tracks), cid = ref.cid;
  var ukRef = refTracks.filter(function (t) { return t.clips.some(function (c) { return c.id === cid; }); })[0].clips.filter(function (c) { return c.id === cid; })[0];
  // ---------- v3.12 ----------
  var B = await L.start({ mobile: true, http: 8775, cdp: 9482, root: V312, dl: OUT2 });
  try {
    console.log("S9 compatibility with the real v3.12 (" + V312 + ")");
    var ver = await B.ev("(document.querySelector('script[src*=\"arcade-daw-play.js\"]')||{}).src + ' VERSION=' + UGDawPlay.VERSION + ' takesOf=' + typeof UGDawPlay.takesOf");
    ok(/v=3\.12/.test(ver) && /takesOf=undefined/.test(ver), "this is v3.12 (no take functions)", ver);
    await B.ev("UGDaw.state().view = 'proj'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(300);
    await S8.setFile(B, ".dp-file", path.join(OUT, fJson)); await B.sleep(1200);
    var t312 = await B.ev("JSON.stringify(UGDaw.project().tracks)"), nm = await B.ev("UGDaw.project().name");
    ok(t312 === ref.tracks, "v3.12 opens the v3.13 JSON (" + nm + ") and keeps every field as it is (takes, perf v2)", { same: t312 === ref.tracks });
    // 再生の互換: 1〜4 小節を鳴らし、予約した音符をくらべる
    await B.ev("UGDaw.clearLog(); UGDaw.playp.host.startPlay({ from: 0, a: 0, b: 3840 * 4, loop: false })");
    await B.sleep(9000);
    var lg = JSON.parse(await B.ev("JSON.stringify(UGDaw.log().map(function(e){return [e.track, e.tick, e.m];}))"));
    var ukTid = refTracks.filter(function (t) { return t.clips.some(function (c) { return c.id === cid; }); })[0].id;
    var played = lg.filter(function (e) { return e[0] === ukTid; }).map(function (e) { return e[1] + ":" + e[2]; }).sort(), want = ukRef.notes.map(function (n) { return (ukRef.start + n[0]) + ":" + n[2]; }).sort();
    var perTrack = {}; lg.forEach(function (e) { perTrack[e[0]] = (perTrack[e[0]] || 0) + 1; });
    ok(J(played) === J(want), "playback in v3.12: the ukulele plays exactly the current take (" + want.length + " notes incl. the edit), not the other take", { played: played.length, want: want.length });
    ok(refTracks.every(function (t) { var n = t.clips.reduce(function (a, c) { return a + c.notes.filter(function (x) { return c.start + x[0] < 3840 * 4; }).length; }, 0); return (perTrack[t.id] || 0) === n; }), "playback in v3.12: piano, drum and accompaniment play all their notes", perTrack);
    // ZIP も v3.12 で読める
    await B.ev("UGDaw.stop(); UGDaw.state().view = 'proj'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(300);
    await S8.setFile(B, ".dp-zipfile", path.join(OUT, fZip)); await B.sleep(2500);
    var zmsg = await B.ev("(document.querySelector('.dp-pack .daw-info, .dp-pack .daw-msg')||{}).textContent||''");
    ok(/復元しました/.test(zmsg), "v3.12 restores the v3.13 ZIP", zmsg.slice(0, 80));
    // v3.12 で編集して保存: ウクレレに音符を足す・クリップを複製（ボタン）・音量を変える
    await B.ev("UGDaw.state().view = 'arr'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(300);
    await B.ev("UGDaw.openRoll(" + J(cid) + "); UGDaw.edit.add(3840 * 3 + 960, 79); UGDaw.closeRoll()"); await B.sleep(300);
    var fx = await B.fn(function (id) { var e = document.querySelector('[data-clip="' + id + '"]'); e.scrollIntoView({ block: "center" }); var r = e.getBoundingClientRect(), x0 = Math.max(r.left, 0), x1 = Math.min(r.right, innerWidth), y = r.top + r.height / 2, i; for (i = 0; i <= 10; i++) { var x = x0 + (x1 - x0) * (0.5 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.08); var h = document.elementFromPoint(x, y); if (h && h.closest && h.closest('[data-clip="' + id + '"]')) { return (x - r.left) / r.width; } } return 0.5; }, cid);
    if (!(await B.ev("!!document.querySelector('[data-cl=\"dup\"]')"))) { await B.tap('[data-clip="' + cid + '"]', fx); await B.sleep(300); }
    await B.tap('[data-cl="dup"]'); await B.sleep(400);
    var after = JSON.parse(await B.fn(function (cid) { var p = UGDaw.project(), f = UGDawModel.findClip(p, cid), cl = f.track.clips; return JSON.stringify({ n: f.clip.notes.length, has79: f.clip.notes.some(function (n) { return n[2] === 79; }), clips: cl.map(function (c) { return { id: c.id, start: c.start, mt: !!(c.ext && c.ext.mtakes), n: c.notes.length }; }) }); }, cid));
    ok(after.has79 && after.clips.length === 2 && after.clips.every(function (c) { return c.mt; }), "v3.12 edits: a note added (79) and the clip duplicated (the copy carries the takes too)", after);
    await B.ev("Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })");
    await B.tap("[data-go-proj]"); await B.sleep(300); await B.tap('[data-pj="export"]');
    var f312 = await S8.waitFile(OUT2, /\.json$/);
    ok(!!f312, "v3.12 re-saves the song as JSON", f312 && path.basename(f312));
    var e1 = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(e1.length === 0, "v3.12: no console errors", e1);
  } catch (e) { ok(false, "v3.12 part crashed", e.message); }
  await L.stop(B);
  // ---------- v3.13 で開きなおす ----------
  B = await L.start({ mobile: true, http: 8776, cdp: 9483 });
  try {
    var f312b = fs.readdirSync(OUT2).filter(function (f) { return /\.json$/.test(f); })[0];
    var rec312 = JSON.parse(fs.readFileSync(path.join(OUT2, f312b), "utf8")), t312s = J(rec312.tracks || rec312.project.tracks);
    await B.ev("UGDaw.state().view = 'proj'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(300);
    await S8.setFile(B, ".dp-file", path.join(OUT2, f312b)); await B.sleep(1200);
    var t313 = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    ok(t313 === t312s, "v3.13 opens the song saved by v3.12 without rewriting it", { same: t313 === t312s });
    var chk = JSON.parse(await B.fn(function (cid) {
      var Y = UGDawPlay, p = UGDaw.project(), f = UGDawModel.findClip(p, cid), c = f.clip, tk = Y.takesOf(c), out = { cur: tk.cur, list: tk.list.map(function (e) { return e.id + ":" + e.n + ":" + e.state; }), st: Y.perfState(c), has79: c.notes.some(function (n) { return n[2] === 79; }), has76: c.notes.some(function (n) { return n[2] === 76; }) };
      var h = UGDaw.playp.host;
      UGDaw.playp.open(f.track.id, { cid: cid, mode: "take" });
      var a0 = JSON.stringify(c.notes);
      Y.act(h, "tu:B"); out.b = UGDawModel.findClip(p, cid).clip.notes.length;
      Y.act(h, "tu:A"); out.backA = JSON.stringify(UGDawModel.findClip(p, cid).clip.notes) === a0;
      var dup = f.track.clips.filter(function (x) { return x.id !== cid; })[0];
      if (dup) { UGDaw.playp.open(f.track.id, { cid: dup.id, mode: "take" }); Y.act(h, "tu:B"); out.dupB = UGDawModel.findClip(p, dup.id).clip.notes.length; out.origStill = JSON.stringify(UGDawModel.findClip(p, cid).clip.notes) === a0; out.dupStart = dup.start; out.dupHidden = UGDawModel.hiddenNotes ? UGDawModel.hiddenNotes(UGDawModel.findClip(p, dup.id).clip) : null; }
      return JSON.stringify(out);
    }, cid));
    console.log("   v3.13 after v3.12:", J(chk));
    ok(chk.cur === "A" && chk.list.length === 2 && chk.has79 && chk.has76 && chk.st === "edited", "the v3.12 edit is in the current take A (79 added, the earlier hand edit 76 kept), A is now 'edited', take B still there", chk);
    ok(chk.backA && chk.b > 0, "switch to B and back to A: the v3.12 edit comes back exactly", { b: chk.b, backA: chk.backA });
    ok(chk.dupB > 0 && chk.origStill, "the copy made in v3.12 switches its takes on its own (the original is not touched)", { dupB: chk.dupB, origStill: chk.origStill });
    var e2 = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(e2.length === 0, "v3.13: no console errors", e2);
  } catch (e) { ok(false, "v3.13 part crashed", e.message); }
  console.log(J(L.summary()));
  await L.stop(B); process.exit(L.exitCode());
})();
