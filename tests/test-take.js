// §346 A36: ウクレレの重ね録り・MIDI のテイク（clip.ext.mtakes・ext.perf v2・🔁 くり返し）
"use strict";
var H = require("./harness"), REF = require("./smf-ref");
var ok = H.ok;

module.exports = async function () {
  H.suite("take");
  var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
  A.start("daw", R, {});
  var host = D.playp.host, PPQ = M.PPQ, BAR = PPQ * 4;
  var nl0 = X.needLoad; X.needLoad = function () { return false; };
  var lat0 = host.autoLat; host.autoLat = function () { return 0; };
  function J(o) { return JSON.stringify(o); }
  function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
  function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 8000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
  function rec() { Y.act(host, "rec"); Y.tick(); return Y.rec(); }
  function noSameOverlap(ns) { return ns.every(function (n, i) { return ns.every(function (q, j) { return j <= i || q[2] !== n[2] || q[0] >= n[0] + n[1]; }); }); }

  // ---------- 1. 画面なし: 重ねる（merge）----------
  var base = { notes: [[0, 960, 60, 0.5], [0, 1920, 67, 0.5], [960, 960, 64, 0.5]], str: [1, 0, 2] };
  var mg = Y.merge(base, { notes: [[0, 480, 60, 0.9], [480, 960, 67, 0.9], [1440, 960, 72, 0.9], [1800, 960, 64, 0.9]], str: [1, 0, 3, 2] });
  ok(mg.added === 3 && mg.dropped === 1 && mg.cut === 2, "merge: the same pitch at the same tick is not added (the existing note stays), a new note inside a ringing note of the same pitch cuts the existing one there (67 and 64)", [mg.added, mg.dropped, mg.cut]);
  ok(J(mg.notes) === J([[0, 960, 60, 0.5], [0, 480, 67, 0.5], [480, 960, 67, 0.9], [960, 840, 64, 0.5], [1440, 960, 72, 0.9], [1800, 960, 64, 0.9]]) && J(mg.str) === "[1,0,0,2,3,2]" && noSameOverlap(mg.notes), "merge: existing notes keep their place and strength; the result is in DAW order with the string list beside it, and no two notes of the same pitch overlap", mg.notes);
  var mg2 = Y.merge({ notes: [[960, 480, 62, 0.5]], str: [-1] }, { notes: [[480, 960, 62, 0.8]], str: [1] });
  ok(J(mg2.notes) === J([[480, 480, 62, 0.8], [960, 480, 62, 0.5]]), "merge: a new note that runs into a later existing note of the same pitch stops just before it", mg2.notes);
  var hand = { notes: [[0, 1920, 60, 0.5], [480, 960, 60, 0.6]], str: [-1, -1] }, mg3 = Y.merge(hand, { notes: [], str: [] });
  ok(J(mg3.notes) === J(hand.notes), "merge: overlaps that the user made by hand between existing notes are left as they are");
  ok(J(Y.passesOf([[-0.05, 0, 67, 0.8], [0.5, 1, 60, 0.8], [7.97, 2, 64, 0.8], [8.4, 3, 69, 0.8], [17, 0, 67, 0.8]], 8, 0.0625, 2)) === J([[[-0.05, 0, 67, 0.8], [0.5, 1, 60, 0.8]], [[-0.03, 2, 64, 0.8], [0.4, 3, 69, 0.8]]]), "passesOf: a loop take is split per pass (a slightly early hit goes to the head of the next pass, passes over the limit are dropped)");

  // ---------- 2. 1 回目: 新しく ----------
  var p = M.newProject({ name: "A36", bpm: 120, now: 1 }), bk = M.newTrack(p, "ピアノ", M.synthInstrument("pad"));
  M.newMidiClip(p, bk, 0, BAR * 4, [[0, 3800, 48, 0.6]], "伴奏");
  D.xmas.host.newSong(p); D.xmas.host.back(); p = D.project();
  ok(D.playp.open(""), "open the play panel");
  ok(/data-pl="mode:new"/.test(R.innerHTML) && /data-pl="mode:dub"/.test(R.innerHTML) && /data-pl="mode:take"/.test(R.innerHTML) && /新しいクリップを作ります（いまの音符は変えません/.test(R.innerHTML) && /くり返し録る OFF/.test(R.innerHTML), "the panel shows the 3 ways to record (🆕 新しく / ➕ 重ねる / 🎞️ 別テイク), what each does to the existing notes, and 🔁 くり返し");
  var rc = rec(), t0 = rc.t0, k;
  Y.setChord("C");
  for (k = 0; k < 4; k++) { adv(t0 + k * 2 - 0.01); Y.strumAt(host, "down", t0 + k * 2, 0.8); }
  adv(t0 + 8.3);
  var cid = Y.ui().last.cid, c1 = clip(cid), tid = Y.ui().tid;
  ok(c1 && c1.notes.length === 16 && Y.perfState(c1) === "ok" && c1.ext.perf.v === 1 && c1.ext.mtakes === undefined, "first recording: one new clip, perf v1 (same as A35), no takes yet", c1 && c1.notes.length);
  // ---------- 3. ピアノロールで直す（いちばん大事: あとで消さない）----------
  ok(D.openRoll(cid), "open the recorded clip in the piano roll");
  D.edit.add(BAR * 2 + 480, 76); D.closeRoll();
  var edited = J(clip(cid).notes);
  ok(clip(cid).notes.length === 17 && Y.perfState(clip(cid)) === "edited", "edit: one note added by hand (the clip is now 'edited')");

  // ---------- 4. 🎞️ 別テイク（B）→ A の直した音符はそのまま残る ----------
  D.stop(); D.state().cue = 0;
  D.playp.open(tid, { cid: cid, mode: "dub" }); Y.act(host, "mode:take");
  ok(Y.ui().mode === "take" && Y.ui().cid === cid && /別テイクを録る/.test(R.innerHTML), "🎞️ 別テイク targets the clip just recorded");
  var tracks0 = J(D.project().tracks), undoN0 = D.state().undo.length;
  rc = rec();
  ok(D.player().muteClip === cid, "while recording a take, the clip's current take is muted (MIDI too)");
  Y.setChord("Am"); adv(rc.t0 + 1); Y.strumAt(host, "down", rc.t0 + 1, 0.8); adv(rc.t0 + 5); Y.strumAt(host, "up", rc.t0 + 5, 0.8); adv(rc.t0 + 8.3);
  var c2 = clip(cid), tk = Y.takesOf(c2);
  ok(tk.ok && tk.list.length === 2 && tk.cur === "B" && c2.notes.length === 8 && Y.perfState(c2) === "ok", "take B is added and used (8 notes, played as recorded)", tk);
  var ea = c2.ext.mtakes.list[0];
  ok(ea.id === "A" && J(ea.notes) === edited && Y.perfState({ type: "midi", notes: ea.notes, ext: { perf: ea.perf } }) === "edited", "take A keeps the hand-edited notes exactly (17 notes, still 'edited' — not rebuilt from the raw take)");
  ok(D.state().undo.length === undoN0 + 1 && /テイク B を足して/.test(R.innerHTML) && /data-pl="tu:A"/.test(R.innerHTML), "one undo step; the panel lists the takes with ✔ 使う");
  // 切りかえ A → B → A
  var notesB = J(c2.notes);
  Y.act(host, "tu:A");
  ok(J(clip(cid).notes) === edited && Y.takesOf(clip(cid)).cur === "A" && Y.perfState(clip(cid)) === "edited", "switch to A: the hand-edited notes come back exactly");
  Y.act(host, "tu:B");
  ok(J(clip(cid).notes) === notesB && Y.perfState(clip(cid)) === "ok", "switch to B: B's notes (and its string data) come back");
  Y.act(host, "tu:A");
  ok(J(clip(cid).notes) === edited, "A → B → A: the edit is still complete");
  // 切りかえの ↶ ↷
  Y.act(host, "undo");
  ok(J(clip(cid).notes) === notesB && Y.takesOf(clip(cid)).cur === "B", "↶ undoes the switch (B again)");
  Y.act(host, "redo");
  ok(J(clip(cid).notes) === edited && Y.takesOf(clip(cid)).cur === "A", "↷ redoes it (A again)");
  // テイクを足したことの ↶
  var nu = 0; while (clip(cid).ext.mtakes !== undefined && nu < 6) { Y.act(host, "undo"); nu++; }
  ok(nu === 4 && J(D.project().tracks) === tracks0, "↶ ×4 (3 switches + the take): the clip is exactly as before (the edited notes, no takes)", nu);
  Y.act(host, "redo");
  ok(Y.takesOf(clip(cid)).cur === "B" && J(clip(cid).ext.mtakes.list[0].notes) === edited, "↷ brings the take back");

  // ---------- 5. 試聴（曲は変えない）----------
  D.clearLog(); var pj = J(D.project().tracks), th = Y.takeHear(host, cid, "A");
  ok(th.ok && D.isPlaying() && J(D.project().tracks) === pj && D.player().shadow, "▶ 試聴 of take A plays a shadow copy (the song is not changed)");
  adv(D.player().segs[0].t0 + 1.4);
  var heard = D.log().filter(function (x) { return x.track === tid; }).map(function (x) { return x.m; });
  ok(heard.length > 0 && heard.indexOf(69) >= 0 === false && heard.indexOf(67) >= 0, "the audition plays take A's notes (C chord), not the current take B (Am)", heard);
  Y.stopHear(host);
  ok(!D.isPlaying(), "stop the audition");

  // ---------- 6. ➕ 重ねる ----------
  Y.act(host, "tu:A"); var beforeDub = J(clip(cid).notes);
  Y.act(host, "mode:dub");
  rc = rec();
  ok(!D.player().muteClip, "while overdubbing, the existing notes of the clip are heard");
  Y.setChord("F"); adv(rc.t0 + 3); Y.strumAt(host, "down", rc.t0 + 3, 0.8); adv(rc.t0 + 8.3);
  var c3 = clip(cid), oldN = JSON.parse(beforeDub);
  ok(c3.notes.length === oldN.length + 4 && Y.perfState(c3) === "ok" && c3.ext.perf.v === 2 && c3.ext.perf.str.filter(function (s) { return s === -1; }).length === oldN.length, "overdub: 4 notes added to the 17 (perf v2; the old notes' strings are unknown = −1 because they were edited)", c3.notes.length);
  var kept = oldN.every(function (n) { return c3.notes.some(function (q) { return q[0] === n[0] && q[2] === n[2] && q[3] === n[3]; }); });
  ok(kept && noSameOverlap(c3.notes.filter(function (n) { return n[0] >= BAR; })), "overdub: every existing note is still there (same place, pitch, strength); new notes of the same pitch do not overlap", c3.notes.length);
  Y.act(host, "undo");
  ok(J(clip(cid).notes) === beforeDub, "↶ removes only the overdub (the edited take A is back exactly)");
  Y.act(host, "redo");
  ok(clip(cid).notes.length === oldN.length + 4, "↷ the overdub again");

  // ---------- 7. 🔁 くり返し（重ねる）: 前の回の音が次の回から聞こえる・止めたら 1 回で書く ----------
  var p7 = J(D.project().tracks), u7 = D.state().undo.length;
  Y.act(host, "loop");
  rc = rec();
  ok(rc.loop && D.player().loop && rc.maxPass === Y.MAX_PASS, "🔁 ON: the range loops");
  Y.setChord("G"); adv(rc.t0 + 0.5); Y.strumAt(host, "down", rc.t0 + 0.5, 0.8);
  adv(rc.t0 + 8 + 0.4);
  ok(J(D.project().tracks) === p7 && rc.monN >= 4, "pass 2: the song is not written yet, the panel plays what was strummed in pass 1", rc.monN);
  Y.setChord("Em"); Y.strumAt(host, "down", rc.t0 + 8 + 1.5, 0.8); adv(rc.t0 + 8 + 2);
  Y.act(host, "stop");
  var c7 = clip(cid);
  ok(Y.rec() === null && D.state().undo.length === u7 + 1 && c7.notes.length === oldN.length + 4 + 8 && c7.ext.perf.passes.length >= 2, "■ 止めて置く: both passes are merged in one undo step", c7.notes.length);
  Y.act(host, "undo");
  ok(J(D.project().tracks) === p7, "↶ removes both passes at once");
  Y.act(host, "loop");

  // ---------- 8. 🔁 くり返し（別テイク）: 回ごとに新しいテイク ----------
  Y.act(host, "mode:take"); Y.act(host, "loop");
  var n8 = Y.takesOf(clip(cid)).list.length;
  rc = rec();
  ok(rc.maxPass === Math.min(Y.MAX_PASS, Y.MAX_TAKES - n8), "takes in a loop: the number of passes is limited by the free take slots", rc.maxPass);
  Y.setChord("C"); adv(rc.t0 + 1); Y.strumAt(host, "down", rc.t0 + 1, 0.8);
  adv(rc.t0 + 8 + 1); Y.setChord("G"); Y.strumAt(host, "down", rc.t0 + 9, 0.8);
  adv(rc.t0 + 16 + 1); Y.setChord("F"); Y.strumAt(host, "down", rc.t0 + 17, 0.8); adv(rc.t0 + 18);
  Y.act(host, "stop");
  var tk8 = Y.takesOf(clip(cid));
  ok(tk8.list.length === n8 + 3 && tk8.cur === tk8.list[tk8.list.length - 1].id && /途中まで/.test(tk8.list[tk8.list.length - 1].name), "3 passes → 3 new takes (the last one, stopped in the middle, is kept and named 途中まで)", tk8.list.map(function (x) { return x.id + ":" + x.name; }));
  Y.act(host, "loop");

  // ---------- 9. やめる・ほかから止める・音なし ＝ 曲は変えない ----------
  var s9 = J(D.project().tracks);
  rc = rec(); adv(rc.t0 + 1); Y.strumAt(host, "down", rc.t0 + 1, 0.8); Y.act(host, "cancel");
  ok(J(D.project().tracks) === s9, "✖ やめる (take mode): unchanged");
  Y.act(host, "mode:dub"); rc = rec(); adv(rc.t0 + 1); Y.strumAt(host, "down", rc.t0 + 1, 0.8); D.stop(); Y.tick();
  ok(Y.rec() === null && J(D.project().tracks) === s9, "the backing stopped from elsewhere while overdubbing: unchanged");
  rc = rec(); adv(rc.t0 + 8.3);
  ok(J(D.project().tracks) === s9 && /音がなかった/.test(Y.ui().msg), "nothing played: unchanged");
  rc = rec(); adv(rc.t0 + 1); Y.strumAt(host, "down", rc.t0 + 1, 0.8); Y.leave();
  ok(Y.rec() === null && !D.isPlaying() && J(D.project().tracks) === s9, "leaving the screen while recording: the recording is dropped, unchanged");

  // ---------- 10. 保存 → 読みなおし・MIDI の書き出し ----------
  D.flushSave(); D.saveNow();
  var cj = J(clip(cid)), p10 = D.reload(), f10 = M.findClip(p10, cid);
  ok(f10 && J(f10.clip) === cj && Y.takesOf(f10.clip).ok, "save → reload: the clip with all its takes is identical");
  var mr = M.midiExport(p10), rf = REF.parse(mr.bytes), ti = -1;
  rf.tracks.forEach(function (t, i) { if (t.name === "ウクレレ（弾いた）") { ti = i; } });
  var pn = ti >= 0 ? REF.pairNotes(rf.tracks[ti]) : null;
  ok(mr.ok && pn && pn.notes.length === f10.clip.notes.length && pn.overlap === 0, "MIDI export: only the current take's notes, no overlapping same pitches", pn && [pn.notes.length, f10.clip.notes.length, pn.overlap]);
  // ZIP と同じ JSON（toRecord → parseRecordText）
  var rt = M.parseRecordText(J(M.toRecord(p10, 5))), f10b = rt.ok ? M.findClip(rt.project, cid) : null;
  ok(f10b && J(f10b.clip.ext.mtakes) === J(f10.clip.ext.mtakes) && J(f10b.clip.notes) === J(f10.clip.notes), "JSON export → import (the same record as in the ZIP): takes and the current notes are kept");

  // ---------- 11. 互換 ----------
  // v3.12 の曲を v3.13 で開く: 何も書きかえない
  var old = M.newProject({ name: "v312", bpm: 100, now: 2 }), ot = M.newTrack(old, "ウクレレ（弾いた）", M.synthInstrument("pluck")), oc = M.newMidiClip(old, ot, 0, BAR * 4, [[0, 480, 67, 0.8], [23, 457, 60, 0.8]], "🪕 弾いた");
  oc.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: [0, 1], raw: [[0, 0, 67, 0.8], [0.012, 1, 60, 0.8]], comp: 0, auto: 0, sig: Y.sigOf(oc.notes) };
  var oldText = J(M.toRecord(old, 3)), rOld = M.parseRecordText(oldText), ocl = M.findClip(rOld.project, oc.id).clip;
  ok(rOld.ok && J(M.toRecord(rOld.project, 3)) === oldText && Y.perfState(ocl) === "ok" && ocl.ext.mtakes === undefined && Y.takesOf(ocl).virtual, "a v3.12 song opens unchanged (no takes are added, the A35 string data is still valid)");
  // v3.13 の曲を v3.12 で開く: v3.12 の読み方（perf は v1 だけ・ext はそのまま写す）
  function perfOf312(c) { var x = c && c.ext && c.ext.perf; if (!x || x.v !== 1 || !Array.isArray(x.str) || !Array.isArray(x.raw) || !c.notes || x.str.length !== c.notes.length) { return null; } return x.sig === Y.sigOf(c.notes) ? x : null; }
  var c11 = M.findClip(rt.project, cid).clip;
  ok(perfOf312(c11) === null || c11.ext.perf.v === 1, "in v3.12 an overdubbed clip (perf v2) is not trusted = played as normal MIDI (v3.12's 'fix timing' cannot rebuild it and lose notes)");
  ok(c11.notes.length > 0 && J(M.cleanNotes(c11.notes)) === J(c11.notes) && c11.ext.mtakes && c11.ext.mtakes.v === 1, "in v3.12 the current take is the clip's normal notes; the takes stay in ext (v3.12's cleanClip copies ext as it is)");

  // ---------- 12. 上限・おかしいデータ ----------
  var cc = { type: "midi", start: 0, len: BAR, notes: [[0, 480, 60, 0.8]], ext: {} }, ids = [];
  for (k = 0; k < 9; k++) { var ra = Y.addTake(cc, [[k * 10, 480, 62 + k, 0.8]], null, "", 0); ids.push(ra.ok ? ra.id : "x"); }
  ok(ids.join("") === "BCDEFGHxx" && Y.takesOf(cc).list.length === 8 && /8 個まで/.test(Y.takeRoomWhy(cc)), "8 takes at most (A–H); the 9th is refused and the clip is unchanged", ids);
  var bad = { type: "midi", start: 0, len: BAR, notes: [[0, 480, 60, 0.8]], ext: { mtakes: { v: 1, cur: "Z", list: "oops" } } }, badJ = J(bad);
  ok(Y.takesOf(bad).bad && !Y.selectTake(bad, "A").ok && !Y.addTake(bad, [[0, 1, 60, 1]], null, "", 0).ok && J(bad) === badJ, "broken take data: not used, not changed, not deleted");
  var big = { type: "midi", start: 0, len: BAR, notes: [], ext: {} }, many = [];
  for (k = 0; k < 4000; k++) { many.push([k * 3, 2, 40 + (k % 40), 0.777]); }
  var r4 = { ok: true }, bigJ = "", nb = 0;
  while (r4.ok && nb < 8) { bigJ = J(big); r4 = Y.addTake(big, many, null, "", 0); nb++; }
  ok(!r4.ok && /大きすぎ/.test(r4.why) && J(big) === bigJ && nb < 8, "the total size of the takes is limited (256 KB); a refused take leaves the clip as it was", [nb, r4.why]);
  var rm = { type: "midi", start: 0, len: BAR, notes: [[0, 480, 60, 0.8]], ext: {} };
  Y.addTake(rm, [[0, 480, 64, 0.8]], null, "", 0);
  ok(!Y.removeTake(rm, "B").ok && Y.removeTake(rm, "A").ok && rm.ext.mtakes === undefined && J(rm.notes) === J([[0, 480, 64, 0.8]]), "the take in use cannot be removed; removing the last other take turns the clip back into a normal clip");
  // パネルの 🗑 は 2 回押す
  D.playp.open(tid, { cid: cid, mode: "take" }); var n12 = Y.takesOf(clip(cid)).list.length, other = Y.takesOf(clip(cid)).list.filter(function (x) { return !x.cur; })[0].id;
  Y.act(host, "tx:" + other);
  ok(Y.takesOf(clip(cid)).list.length === n12, "🗑 without the confirmation does nothing");
  Y.act(host, "tq:" + other); ok(/本当に外す/.test(R.innerHTML), "🗑 asks 本当に外す");
  Y.act(host, "tx:" + other);
  ok(Y.takesOf(clip(cid)).list.length === n12 - 1, "the second tap removes the take");
  Y.act(host, "undo");
  ok(Y.takesOf(clip(cid)).list.length === n12, "↶ brings the removed take back");

  // ---------- 13. 3/4 拍子・テンポが変わる曲に重ねる ----------
  var p13 = M.newProject({ name: "3/4", bpm: 90, now: 3 }); p13.tempo.meters = [{ tick: 0, num: 3, den: 4 }]; p13.tempo.points.push({ tick: PPQ * 6, bpm: 60 });
  var t13 = M.newTrack(p13, "ウクレレ", M.synthInstrument("pluck")), c13 = M.newMidiClip(p13, t13, 0, PPQ * 12, [[0, 480, 60, 0.7]], "3拍子");
  D.xmas.host.newSong(p13); D.xmas.host.back();
  D.playp.open("", { cid: c13.id, mode: "dub" });
  ok(Y.ui().mode === "dub" && Y.ui().cid === c13.id && /1〜4 小節（4 小節）/.test(R.innerHTML), "opened from the clip (🪕 重ねる・別テイク): dub mode on that clip, 4 bars of 3/4");
  rc = rec();
  ok(rc.beats === 3 && Math.abs(rc.lead - 2) < 1e-9, "3/4 at 90 BPM: the count-in is 3 clicks (2 s)");
  var s3 = M.tickToSec(D.project(), PPQ * 6);
  Y.setChord("C"); adv(rc.t0 + s3 - 0.01); Y.strumAt(host, "down", rc.t0 + s3, 0.8); adv(rc.t0 + M.tickToSec(D.project(), PPQ * 12) + 0.3);
  var c13b = clip(c13.id);
  ok(c13b.notes.length === 5 && c13b.notes[1][0] === PPQ * 6 && J(c13b.notes[0]) === J([0, 480, 60, 0.7]), "the overdub on bar 3 (after the tempo change) lands at tick " + PPQ * 6 + "; the existing note stays", c13b.notes.slice(0, 2));
  // クリップのボタン
  D.state().view = "arr"; D.state().sel = { kind: "clip", id: c13.id }; D.xmas.host.render();
  ok(R.innerHTML.indexOf('data-cl="playx"') >= 0, "a MIDI clip's panel has 🪕 重ねる・別テイク");

  // ---------- 14. §346 A37: ギター 6 弦 ----------
  function frets(n, c) { var g = Y.gtrShapeOf(n, c || 0); return g ? g.shape.map(function (f) { return f === null ? "x" : f; }).join("") : null; }
  ok(frets("C") === "x32010" && frets("G") === "320003" && frets("Am") === "x02210" && frets("D") === "xx0232" && frets("E7") === "020100" && frets("F") === "133211" && frets("Bm") === "x24432", "guitar fingerings from the guitar game (open shapes, E/A barre): C x32010, G 320003, Am x02210, D xx0232, E7 020100, F 133211, Bm x24432", ["C", "G", "Am", "D", "E7", "F", "Bm"].map(function (n) { return frets(n); }));
  ok(frets("C", 2) === "x35553", "capo 2: C is played with the B♭ shape (A-shape barre) two frets up = x35553 (the same as the guitar game)", frets("C", 2));
  var gC = Y.gtrShapeOf("C", 0), gd = Y.gtrStrum(gC.shape, "down", 0.8), gu = Y.gtrStrum(gC.shape, "up", 0.8);
  ok(J(gd.map(function (x) { return x.m; })) === "[48,52,55,60,64]" && J(gd.map(function (x) { return x.s; })) === "[1,2,3,4,5]" && gd[1].dt === 0.012, "guitar C down stroke: 5th string → 1st (48, 52, 55, 60, 64), the muted 6th string is skipped, 12 ms apart", gd);
  ok(J(gu.map(function (x) { return x.m; })) === "[64,60,55,52,48]" && gu[0].v < gd[0].v, "up stroke: 1st string → 5th, a little softer");
  var cap = Y.gtrShapeOf("C", 2), capM = cap.shape.map(function (f, s0) { return Y.gtrMidi(cap.shape, s0); }).filter(function (m) { return m !== null; }).map(function (m) { return m % 12; });
  ok(capM.every(function (pc) { return [0, 4, 7].indexOf(pc) >= 0; }), "with the capo the pitches are still C E G", capM);
  ok(Y.gtrQ(["dim", "7"]) === "m7b5" && Y.gtrQ(["7", "sus4"]) === "7sus4" && Y.gtrQ(["m", "7"]) === "m7" && Y.gtrQ(["M7"]) === "M7" && Y.gtrQ([]) === "maj", "chord names map to the guitar game's chord types");
  // 録る（新しいギターのトラック）
  D.stop(); var p14 = M.newProject({ name: "gtr", bpm: 120, now: 4 }); M.newTrack(p14, "ピアノ", M.synthInstrument("pad")); D.xmas.host.newSong(p14); D.xmas.host.back(); D.state().view = "arr"; D.state().cue = 0;
  var nT14 = D.project().tracks.length;
  ok(D.playp.open("", { inst: "gtr" }) && Y.ui().inst === "gtr" && /6弦 E/.test(R.innerHTML) && /1弦 E/.test(R.innerHTML) && /data-pl="inst:gtr"/.test(R.innerHTML) && (R.innerHTML.match(/dpl-str dpl-s/g) || []).length === 6, "the panel opens for guitar: 6 strings (6th E on the left … 1st E on the right) and the instrument switch");
  rc = rec(); ok(!!rc, "● starts recording on the guitar", Y.ui().msg); Y.setChord("G"); adv(rc.t0 + 0.5); Y.strumAt(host, "down", rc.t0 + 0.5, 0.8); adv(rc.t0 + 2.5); Y.setChord("C"); Y.strumAt(host, "up", rc.t0 + 2.5, 0.8); adv(rc.t0 + 8.3);
  var gl = Y.ui().last, gcl = gl ? clip(gl.cid) : null, gtr = gcl ? M.findClip(D.project(), gl.cid).track : null;
  ok(gcl && D.project().tracks.length === nT14 + 1 && gtr.name === "ギター（弾いた）" && gtr.instrument.type === "sample" && gtr.instrument.prog === 25, "a new track 'ギター（弾いた）' with the steel guitar sound (sample 25)", gtr && [gtr.name, gtr.instrument.prog]);
  var gp = gcl ? Y.perfOf(gcl) : null;
  ok(gcl && gcl.notes.length === 11 && gp && gp.inst === "gtr" && gp.tun === "std" && gp.capo === 0 && Math.max.apply(null, gp.str) === 5 && gcl.ext.perf.raw.every(function (e) { return e[1] >= 0 && e[1] <= 5; }), "11 notes (G down 6 strings + C up 5 strings), perf records the guitar and every string 0–5", gcl && [gcl.notes.length, gp && gp.str]);
  ok(noSameOverlap(gcl.notes), "guitar: no two notes of the same pitch overlap (G has G3 and G4… the same pitch on two strings is cut)");
  ok(gcl.notes[0][2] === 43 && gcl.notes[0][0] === 960, "G down stroke starts on the 6th string (G2 = 43) at beat 2", gcl.notes[0]);
  // ギターのトラックの「弾いて録る」はギターで開く
  D.state().view = "arr"; Y.leave();
  ok(D.playp.open(gtr.id) && Y.ui().inst === "gtr", "'🪕 弾いて録る' on a guitar-sound track opens the guitar");
  Y.act(host, "inst:uke");
  ok(Y.ui().inst === "uke" && (R.innerHTML.match(/dpl-str dpl-s/g) || []).length === 4, "switch to ukulele: 4 strings");
  Y.act(host, "back");

  // ---------- 15. §346 A38: 白玉のコード → 弦ごとのストローク ----------
  D.stop(); D.state().view = "arr";
  var p15 = M.newProject({ name: "白玉", bpm: 60, now: 5 }), pad = M.newTrack(p15, "パッド", M.synthInstrument("pad"));
  var cW = M.newMidiClip(p15, pad, 0, BAR * 4, [[0, BAR, 48, 0.6], [0, BAR, 52, 0.6], [0, BAR, 55, 0.6], [BAR, BAR, 45, 0.6], [BAR + 20, BAR, 48, 0.6], [BAR, BAR, 52, 0.6], [BAR * 2, BAR, 41, 0.6], [BAR * 2, BAR, 45, 0.6], [BAR * 2, BAR, 48, 0.6], [BAR * 3, BAR, 43, 0.6], [BAR * 3, BAR, 47, 0.6], [BAR * 3, BAR, 50, 0.6], [BAR * 3, BAR, 53, 0.6], [BAR * 3 + 480, 480, 79, 0.9]], "白玉");
  D.xmas.host.newSong(p15); D.xmas.host.back();
  var sgs = Y.chordSegs(D.project(), clip(cW.id));
  ok(J(sgs.map(function (x) { return x.name; })) === J(["C", "Am", "F", "G7"]) && J(sgs.map(function (x) { return [x.a, x.b]; })) === J([[0, BAR], [BAR, BAR * 2], [BAR * 2, BAR * 3], [BAR * 3, BAR * 4]]), "white-note chords in a clip: C → Am → F → G7, each until the next (notes starting within 60 ticks are one chord; a melody note alone is not a chord)", sgs);
  var fk = Y.strokesIn(D.project(), { a: 0, b: BAR, name: "C" }, "folk");
  ok(J(fk.map(function (x) { return [x.t / 480, x.dir.charAt(0)]; })) === J([[0, "d"], [2, "d"], [3, "u"], [5, "u"], [6, "d"], [7, "u"]]) && fk[0].acc > fk[1].acc, "folk pattern in 4/4: D-DU-UDU on eighths, the downbeat a little stronger", fk);
  var pm = M.newProject({ bpm: 120 }); pm.tempo.meters = [{ tick: 0, num: 6, den: 8 }];
  ok(Y.strokesIn(pm, { a: 0, b: PPQ * 3, name: "C" }, "beat").length === 2 && Y.strokesIn(pm, { a: 0, b: PPQ * 3, name: "C" }, "du8").length === 6, "6/8: 2 beats (dotted quarters) and 6 eighths per bar");
  var mid = Y.strokesIn(D.project(), { a: BAR + 720, b: BAR * 2, name: "Am" }, "beat");
  ok(mid[0].t === BAR + 720 && mid[0].dir === "down", "a chord that changes between beats still gets a down stroke where it starts", mid[0]);
  var src15 = J(clip(cW.id)), nT15 = D.project().tracks.length;
  ok(D.playp.open("", { gen: cW.id }) && Y.ui().gsrc === "clip" && Y.ui().genOpen && /C → Am → F → G7/.test(R.innerHTML), "opened from the clip (🪄 白玉 → ストローク): the panel shows the chords found in it");
  Y.act(host, "inst:gtr"); Y.act(host, "gpat:whole"); Y.act(host, "gen");
  var gl15 = Y.ui().last, gc15 = gl15 ? clip(gl15.cid) : null, gt15 = gc15 ? M.findClip(D.project(), gl15.cid).track : null;
  ok(gc15 && D.project().tracks.length === nT15 + 1 && gt15.name === "ギター（コードから）" && gt15.instrument.prog === 25 && J(clip(cW.id)) === src15, "🪄 makes a NEW track 'ギター（コードから）' with a new clip; the white-note clip is unchanged", gt15 && gt15.name);
  var gp15 = Y.perfOf(gc15);
  ok(gp15 && gp15.src === "gen" && gp15.inst === "gtr" && gp15.gen.from === "clip" && gp15.gen.pat === "whole", "perf: src gen, guitar, from the clip, pattern whole");
  var bar1 = gc15.notes.filter(function (n) { return n[0] < BAR; });
  ok(J(bar1.map(function (n) { return n[2]; })) === "[48,52,55,60,64]" && bar1[1][0] - bar1[0][0] === 12, "C on the guitar: 5 strings in string order (48 52 55 60 64), 12 ms apart (12 ticks at 60 BPM)", bar1);
  ok(bar1.every(function (n) { return n[0] + n[1] === BAR; }), "白玉: every string rings until the chord changes (4 s at 60 BPM — not cut at 2 s)", bar1.map(function (n) { return n[1]; }));
  ok(noSameOverlap(gc15.notes) && R.innerHTML.indexOf('data-pl="re:') < 0, "no overlapping same pitches; no 'fix timing' for generated clips");
  var fNotes = gc15.notes.filter(function (n) { return n[0] >= BAR * 2 && n[0] < BAR * 3; });
  ok(fNotes.length === 6 && fNotes[0][2] === 41, "F: the barre shape, all 6 strings from the low F (41)", fNotes.map(function (n) { return n[2]; }));
  Y.act(host, "undo");
  ok(D.project().tracks.length === nT15 && J(clip(cW.id)) === src15, "↶ removes the generated track; the source is as before");
  // 曲のコード（🎼）・ウクレレ・フォーク
  D.project().ext.xmKey = 0; D.project().ext.xmMode = "maj"; D.project().ext.xmChords = { "0": "I", "1": "vi", "2": "IV", "3": "V" };
  Y.act(host, "inst:uke"); Y.act(host, "gsrc:song"); Y.act(host, "gpat:folk");
  ok(/C → Am → F → G/.test(R.innerHTML), "from the song chords (🎼): C → Am → F → G");
  Y.act(host, "gen");
  var gc16 = clip(Y.ui().last.cid);
  ok(gc16 && gc16.notes.length === 4 * 6 * 4 && gc16.ext.perf.gen.from === "song" && gc16.ext.perf.inst === "uke", "ukulele folk from the song chords: 4 bars × 6 strokes × 4 strings = 96 notes", gc16 && gc16.notes.length);
  ok(noSameOverlap(gc16.notes) && J(gc16.notes.slice(0, 4).map(function (n) { return n[2]; })) === "[67,60,64,72]" && J(gc16.notes.slice(0, 4).map(function (n) { return n[0]; })) === "[0,12,23,35]", "ukulele C down stroke in string order (G4 C4 E4 C5 = 67 60 64 72, not pitch order), 12 ms apart (0, 12, 23, 35 ticks at 60 BPM); no overlapping same pitches", gc16.notes.slice(0, 4));
  var up16 = gc16.notes.filter(function (n) { return n[0] >= 3 * 480 - 5 && n[0] < 3 * 480 + 200; });
  ok(up16.length === 4 && up16[0][2] === 72 && up16[0][3] < gc16.notes[0][3], "the up stroke (4th eighth) starts on the 1st string (A string, C5 = 72) and is softer", up16.map(function (n) { return n[2]; }));
  Y.act(host, "back");

  // ---------- 16. §346 A39: パターン（6/8・12/8・アルペジオ・パターンで弾く）----------
  function mtp(num, den, bpm) { var q = M.newProject({ bpm: bpm || 120 }); q.tempo.meters = [{ tick: 0, num: num, den: den }]; return q; }
  var ids44 = Y.patsFor({ num: 4, den: 4 }).map(function (x) { return x[0]; }), ids68 = Y.patsFor({ num: 6, den: 8 }).map(function (x) { return x[0]; }), ids34 = Y.patsFor({ num: 3, den: 4 }).map(function (x) { return x[0]; });
  ok(ids44.indexOf("pop8") >= 0 && ids44.indexOf("cfolk") < 0 && ids68.indexOf("cfolk") >= 0 && ids68.indexOf("pop8") < 0 && ids68.indexOf("carp") >= 0 && ids34.indexOf("waltz") >= 0 && ids34.indexOf("pop8") < 0, "patterns are offered by meter: 4/4 patterns are not stretched onto 6/8 (6/8 gets its own compound patterns)", [ids44.length, ids68.length, ids34.length]);
  var p68 = mtp(6, 8), s68 = Y.strokesIn(p68, { a: 0, b: PPQ * 3, name: "C" }, "cfolk");
  ok(J(s68.map(function (x) { return [x.t, x.dir.charAt(0), x.acc]; })) === J([[0, "d", 1], [960, "u", 0.72], [1440, "d", 0.86], [2400, "u", 0.72]]), "6/8 down-up: two dotted-quarter beats (D . U | D . U), the bar head strongest, the second beat accented", s68);
  var s128 = Y.strokesIn(mtp(12, 8), { a: 0, b: PPQ * 6, name: "C" }, "cshuf");
  ok(s128.length === 8 && s128[2].t === 1440 && s128[2].acc === 0.92 && s128[4].acc === 0.86 && s128[6].acc === 0.92, "12/8 shuffle: 4 dotted beats, beats 2 and 4 get the back-beat accent", s128.map(function (x) { return [x.t, x.acc]; }));
  var sR = Y.strokesIn(mtp(12, 8), { a: 0, b: PPQ * 6, name: "C" }, "crock");
  ok(sR.filter(function (x) { return x.acc < 0.6; }).length === 3 && sR.length === 9, "rocka-ballad (12/8): soft ghost downs (d) between the beats", sR.length);
  var sSh = Y.strokesIn(M.newProject({ bpm: 120 }), { a: 0, b: BAR, name: "C" }, "shuf");
  ok(J(sSh.slice(0, 4).map(function (x) { return [x.t, x.dir.charAt(0)]; })) === J([[0, "d"], [640, "u"], [960, "d"], [1600, "u"]]), "4/4 shuffle: 12 cells = triplet eighths (D . U on each beat)", sSh.slice(0, 4));
  var sW = Y.strokesIn(mtp(3, 4), { a: 0, b: PPQ * 3, name: "C" }, "waltzB");
  ok(J(sW.map(function (x) { return [x.t, x.arp || x.dir]; })) === J([[0, "B"], [960, "down"], [1920, "down"]]), "3/4 ズン・チャッ・チャッ: bass string on 1, strums on 2 and 3", sW);
  var sF = Y.strokesIn(mtp(6, 8), { a: 0, b: PPQ * 3, name: "C" }, "pop8");
  ok(J(sF.map(function (x) { return x.t; })) === J(s68.map(function (x) { return x.t; })), "a 4/4 pattern used in a 6/8 bar falls back to the 6/8 stroke (not stretched)");
  var gCs = Y.gtrShapeOf("C", 0).shape;
  ok(J(Y.arpStrings("B", 6, gCs, Y.gtrMidi)) === "[1]" && J(Y.arpStrings("1", 6, gCs, Y.gtrMidi)) === "[5]" && J(Y.arpStrings("3", 6, gCs, Y.gtrMidi)) === "[3]" && J(Y.arpStrings("P", 6, gCs, Y.gtrMidi)) === "[1,5]" && J(Y.arpStrings("6", 6, gCs, Y.gtrMidi)) === "[]", "arpeggio letters on guitar C: B = the lowest sounding string (5th), 1 = 1st string, 3 = 3rd, P = B + 1st, a muted string is skipped");
  // 6/8 のアルペジオを曲のコードから・テンポが変わる
  D.stop(); D.state().view = "arr";
  var p16 = mtp(6, 8, 90); p16.tempo.points.push({ tick: PPQ * 3 * 2, bpm: 60 }); M.newTrack(p16, "ピアノ", M.synthInstrument("pad"));
  p16.ext.xmKey = 0; p16.ext.xmMode = "maj"; p16.ext.xmChords = { "0": "I", "1": "vi", "2": "IV", "3": "V" };
  D.xmas.host.newSong(p16); D.xmas.host.back();
  D.playp.open("", { inst: "gtr" }); Y.act(host, "gsrc:song");
  ok(/6\/8（付点 4 分が 1 拍）/.test(R.innerHTML) && /6\/8 アルペジオ/.test(R.innerHTML) && !/>ポップス</.test(R.innerHTML), "the pattern list in a 6/8 song shows the 6/8 patterns only");
  Y.act(host, "gpat:carp"); Y.act(host, "gen");
  var c16 = clip(Y.ui().last.cid), b2 = c16 ? c16.notes.filter(function (n) { return n[0] >= PPQ * 3 && n[0] < PPQ * 6; }) : [];
  ok(c16 && J(b2.map(function (n) { return n[0] - PPQ * 3; })) === J([0, 480, 960, 1440, 1920, 2400]) && b2.every(function (n, i) { return i === 0 || n[0] > b2[i - 1][0]; }), "6/8 arpeggio from the song chords: one string per eighth (B 3 2 1 2 3) in bar 2", b2);
  var b3 = c16.notes.filter(function (n) { return n[0] >= PPQ * 6 && n[0] < PPQ * 9; });
  ok(b3.length === 6 && b3[0][0] === PPQ * 6 && b3[3][0] === PPQ * 6 + 1440 && c16.ext.perf.gen.pat === "carp", "after the tempo change (90 → 60 at bar 3) the cells stay on the bar's ticks (the DAW tempo map, not a stretched 4/4)", b3.map(function (n) { return n[0]; }));
  // 🎵 パターンで弾く（録る・コードは曲に合わせる）
  D.stop(); var p17 = M.newProject({ name: "pat", bpm: 120, now: 6 }); M.newTrack(p17, "ピアノ", M.synthInstrument("pad"));
  p17.ext.xmKey = 0; p17.ext.xmMode = "maj"; p17.ext.xmChords = { "0": "I", "1": "vi", "2": "IV", "3": "V" };
  D.xmas.host.newSong(p17); D.xmas.host.back(); D.state().cue = 0;
  D.playp.open("", { inst: "uke" }); Y.act(host, "pplay"); Y.ui().gpat = "folk";
  ok(Y.ui().pplay && /パターンで弾く ON/.test(R.innerHTML), "🎵 パターンで弾く ON");
  rc = rec(); adv(rc.t0 + 8.3);
  var c17 = Y.ui().last ? clip(Y.ui().last.cid) : null;
  ok(c17 && c17.notes.length === 4 * 6 * 4 && J(c17.notes.slice(0, 4).map(function (n) { return n[2]; })) === "[67,60,64,72]" && c17.notes.filter(function (n) { return n[0] >= BAR && n[0] < BAR + 30; }).map(function (n) { return n[2]; }).indexOf(69) >= 0, "pattern play: the folk pattern is strummed by itself for 4 bars (96 notes) on the song's chords (C, then Am in bar 2)", c17 && c17.notes.length);
  ok(Y.perfState(c17) === "ok" && c17.ext.perf.src === "live" && noSameOverlap(c17.notes), "the pattern-played take is an ordinary recorded take (string data, editable)");

  // ---------- 17. §346 A40: ピアノ・ドラム・ベース ----------
  D.stop(); var p18 = M.newProject({ name: "keys", bpm: 120, now: 7 }); M.newTrack(p18, "パッド", M.synthInstrument("pad"));
  p18.ext.xmKey = 0; p18.ext.xmMode = "maj"; p18.ext.xmChords = { "0": "I", "1": "vi", "2": "IV", "3": "V" };
  D.xmas.host.newSong(p18); D.xmas.host.back(); D.state().cue = 0;
  // ピアノ
  ok(D.playp.open("", { inst: "piano" }) && /data-k="m:60"/.test(R.innerHTML) && /サステイン/.test(R.innerHTML) && R.innerHTML.indexOf("dpl-pad") < 0, "piano: a keyboard (C4…C5), sustain, no string pad");
  ok(J(Y.pianoVoice("C")) === "[60,64,67]" && J(Y.pianoVoice("Am")) === "[57,60,64]" && J(Y.pianoVoice("G7")) === "[67,71,74,77]", "piano chord buttons voice the chord from the keyboard's octave (A, B roots from below)");
  rc = rec(); var T0 = rc.t0;
  adv(T0); Y.keyOn(host, "f1", 60, 0.9, T0); adv(T0 + 0.5); Y.keyOff(host, "f1", T0 + 0.5);
  Y.chordOn(host, "c1", "Am", 0.7, T0 + 2); adv(T0 + 3.5); Y.chordOff(host, "c1", T0 + 3.5);
  Y.susSet(host, true, T0 + 4); Y.keyOn(host, "f2", 72, 0.6, T0 + 4); Y.keyOff(host, "f2", T0 + 4.25); adv(T0 + 5); Y.susSet(host, false, T0 + 5);
  Y.keyOn(host, "f3", 65, 0.8, T0 + 7.5); adv(T0 + 8.3);
  var c18 = Y.ui().last ? clip(Y.ui().last.cid) : null, t18 = c18 ? M.findClip(D.project(), Y.ui().last.cid).track : null;
  ok(c18 && t18.name === "ピアノ（弾いた）" && t18.instrument.prog === 1 && c18.ext.perf.inst === "piano", "a new track 'ピアノ（弾いた）' (warm piano, sample 1)", t18 && t18.name);
  ok(c18 && J(c18.notes[0]) === J([0, 960, 60, 0.9]), "a key held for 0.5 s = a quarter note (960 ticks) with the touch strength", c18 && c18.notes[0]);
  var am = c18.notes.filter(function (n) { return n[0] >= BAR && n[0] < BAR + 40; });
  ok(am.length === 3 && J(am.map(function (n) { return n[2]; })) === "[57,60,64]" && am.every(function (n) { return n[1] > 2800 && n[1] <= 2880; }), "the Am chord button held for 1.5 s: three notes A C E, each 1.5 s long", am);
  var su = c18.notes.filter(function (n) { return n[2] === 72; })[0];
  ok(su && su.length && su[1] === 1920, "sustain: a key released after 0.25 s keeps sounding until the pedal is off (1 s)", su);
  var hl = c18.notes.filter(function (n) { return n[2] === 65; })[0];
  ok(hl && hl[0] + hl[1] === BAR * 4, "a key still held when the range ends is closed at the end", hl);
  // ドラム
  D.state().cue = 0;
  ok(D.playp.open("", { inst: "drum" }) && (R.innerHTML.match(/data-dr="/g) || []).length === 8 && /16 分にそろえる ON/.test(R.innerHTML) && R.innerHTML.indexOf("dpl-chords") < 0, "drums: the game's 8 pads, quantize ON, no chord buttons");
  rc = rec(); T0 = rc.t0;
  adv(T0); Y.drumHit(host, 36, 1, T0); adv(T0 + 0.53); Y.drumHit(host, 38, 0.8, T0 + 0.53); Y.drumHit(host, 42, 0.5, T0 + 0.53); adv(T0 + 8.3);
  var cd = clip(Y.ui().last.cid), td = M.findClip(D.project(), Y.ui().last.cid).track;
  ok(cd && M.isDrum(td) && td.name === "ドラム（叩いた）" && J(cd.notes) === J([[0, 0, 36, 1], [960, 0, 38, 0.8], [960, 0, 42, 0.5]]), "a new drum track; hits are drum notes (length 0) snapped to 16ths (0.53 s → beat 2), with the touch strength", cd && cd.notes);
  ok(cd.ext.perf.inst === "drum" && cd.ext.perf.q === Y.QGRID && cd.ext.perf.raw[1][0] === 0.53, "the raw hit time is kept (0.53 s) — the quantize is applied when building");
  Y.act(host, "mode:dub"); Y.act(host, "quant");
  rc = rec(); adv(rc.t0 + 1.01); Y.drumHit(host, 46, 0.7, rc.t0 + 1.01); adv(rc.t0 + 8.3);
  var cd2 = clip(cd.id);
  ok(cd2.notes.length === 4 && cd2.notes.some(function (n) { return n[2] === 46 && n[0] === Math.round(1.01 * 1920); }), "overdub on the drum clip with quantize OFF: the open hi-hat lands where it was hit; the other hits stay", cd2.notes);
  // ベース
  D.state().cue = 0;
  ok(D.playp.open("", { inst: "bass" }) && /data-k="tone:R"/.test(R.innerHTML) && /次の根音へ/.test(R.innerHTML), "bass: chord-tone buttons (R 3 5 7 8 ↗) and a one-octave strip");
  ok(Y.bassTone(host, "R") === 36 && Y.bassTone(host, "3") === 40 && Y.bassTone(host, "5") === 43 && Y.bassTone(host, "8") === 48 && Y.bassTone(host, "A") === 32, "bass tones on C (bar 1): R C2, 3 E2, 5 G2, 8 C3, ↗ = a half step under the next chord's root (Am → A1 − 1 = 32)");
  rc = rec(); T0 = rc.t0;
  adv(T0); Y.keyOn(host, "b1", Y.bassTone(host, "R"), 0.9, T0); adv(T0 + 0.25); Y.keyOff(host, "b1", T0 + 0.25);
  adv(T0 + 0.5); Y.keyOn(host, "b2", Y.bassTone(host, "5"), 0.8, T0 + 0.5); adv(T0 + 0.75); Y.keyOff(host, "b2", T0 + 0.75); adv(T0 + 8.3);
  var cb = clip(Y.ui().last.cid), tb = M.findClip(D.project(), Y.ui().last.cid).track;
  ok(cb && tb.name === "ベース（弾いた）" && tb.instrument.prog === 33 && J(cb.notes) === J([[0, 480, 36, 0.9], [960, 480, 43, 0.8]]), "bass: R and 5 as eighth notes on beats 1 and 2 (finger bass, sample 33)", cb && cb.notes);
  // ピアノのクリップに別テイク（A36 の流れを使う）
  D.playp.open(t18.id, { cid: c18.id, mode: "take" });
  ok(Y.ui().inst === "piano" && Y.ui().mode === "take", "a piano clip opens with the piano, take mode");
  rc = rec(); adv(rc.t0 + 1); Y.keyOn(host, "f9", 62, 0.7, rc.t0 + 1); adv(rc.t0 + 2); Y.keyOff(host, "f9", rc.t0 + 2); adv(rc.t0 + 8.3);
  var tk18 = Y.takesOf(clip(c18.id));
  ok(tk18.ok && tk18.list.length === 2 && tk18.cur === "B" && J(clip(c18.id).notes) === J([[1920, 1920, 62, 0.7]]), "piano take B (one D held 1 s); take A is kept");
  Y.act(host, "back");

  // ---------- 18. A36〜A40 一括検証で直した所 ----------
  D.stop(); var p19 = M.newProject({ name: "qa", bpm: 120, now: 8 }); M.newTrack(p19, "パッド", M.synthInstrument("pad"));
  p19.ext.xmKey = 0; p19.ext.xmMode = "maj"; p19.ext.xmChords = { "0": "I", "1": "vi", "2": "IV", "3": "V" };
  D.xmas.host.newSong(p19); D.xmas.host.back(); D.state().cue = 0;
  // B-1: パターンで弾くは、ずれの補正があっても格子の上（以前は補正の分だけ早く置かれた）
  host.autoLat = function () { return 40; };
  D.playp.open("", { inst: "uke" }); Y.ui().pplay = true; Y.ui().gpat = "beat"; Y.ui().manual = 0;
  rc = rec(); adv(rc.t0 + 8.3);
  var c19 = clip(Y.ui().last.cid), h19 = []; c19.notes.forEach(function (n) { if (!h19.length || n[0] - h19[h19.length - 1] > 100) { h19.push(n[0]); } });
  ok(c19.ext.perf.comp === 40 && J(h19) === J([0, 960, 1920, 2880, 3840, 4800, 5760, 6720, 7680, 8640, 9600, 10560, 11520, 12480, 13440, 14400]), "pattern play with a 40 ms latency correction: every stroke still starts exactly on its beat", h19);
  host.autoLat = function () { return 0; };
  // B-2: コードを拍の 0.2 秒前に押す（曲のコードに合わせる OFF）→ その拍から新しいコード・音符は重ならない
  D.stop(); D.state().cue = 0; Y.act(host, "mode:new"); Y.ui().auto = false; Y.ui().chord = "C";
  rc = rec(); adv(rc.t0 + 2 - 0.2); Y.act(host, "ch:Am"); adv(rc.t0 + 4 - 0.2); Y.act(host, "ch:F"); adv(rc.t0 + 8.3);
  var c20 = clip(Y.ui().last.cid);
  function headAt(c, t) { return c.notes.filter(function (n) { return n[0] >= t && n[0] < t + 100; }).map(function (n) { return n[2]; }).sort(function (a, b) { return a - b; }); }
  ok(J(headAt(c20, 0)) === "[60,64,67,72]" && J(headAt(c20, 3840)) === "[60,64,69,69]" && J(headAt(c20, 7680)) === "[60,65,69,69]" && c20.notes.length === 64, "pattern play: a chord tapped 0.2 s before the bar (inside the look-ahead) is used from that bar (C → Am → F), 16 strokes × 4, the canceled strokes are gone", [headAt(c20, 3840), headAt(c20, 7680), c20.notes.length]);
  ok(Y.patRetake(host, 0) === 0, "patRetake outside a recording does nothing");
  // A: くり返しの聞き返し ＝ 先読み 1 秒・メインスレッドが 0.6 秒止まっても前の回の音が抜けない
  D.stop(); D.state().cue = 0; Y.ui().pplay = false; Y.act(host, "mode:new"); Y.ui().loop = false; Y.act(host, "loop");
  var lp = D.project(); lp.practice = lp.practice || {}; lp.practice.loopOn = true; lp.practice.loopA = 0; lp.practice.loopB = BAR * 2;
  var nt0 = host.noteTo, monLog = []; host.noteTo = function (ins, m, when) { if (Y.rec()) { monLog.push([m, when]); } return nt0.apply(host, arguments); };
  rc = rec(); Y.setChord("C"); adv(rc.t0 + 0.5); Y.strumAt(host, "down", rc.t0 + 0.5, 0.8); adv(rc.t0 + 1.5); Y.strumAt(host, "down", rc.t0 + 1.5, 0.8);
  adv(rc.t0 + 4 - 0.05); var acL = D.player().ac; acL.currentTime += 0.6; /* 0.6 秒止まった（タイマーが来ない）*/ D.pump(); Y.tick();
  adv(rc.t0 + 4 + 2.2);
  var pass2 = monLog.filter(function (x) { return x[1] >= rc.t0 + 4 - 0.1 && x[1] < rc.t0 + 8 - 0.1; });
  ok(Y.MON_LOOK === 1 && pass2.length === 8 && (Y.rec().monMiss || 0) === 0, "loop overdub: after a 0.6 s stall, pass 2 still plays all 8 notes of pass 1 (look-ahead 1 s, nothing dropped)", { n: pass2.length, miss: Y.rec().monMiss, late: Y.rec().monLate });
  Y.act(host, "cancel"); host.noteTo = nt0; Y.act(host, "loop"); lp.practice.loopOn = false;
  // C: 押したまま楽器を切りかえる → はなす（音も記録も残らない）
  D.stop(); D.state().cue = 0; Y.act(host, "inst:piano");
  var ac19 = host.ac(); Y.keyOn(host, "kx", 60, 0.8, ac19.currentTime);
  ok(Object.keys(Y.ui().held).length === 1, "a piano key is held");
  Y.act(host, "inst:bass");
  ok(Object.keys(Y.ui().held).length === 0 && Y.ui().inst === "bass", "switching the instrument releases the held key (it used to keep ringing up to 6 s)");
  Y.act(host, "inst:piano"); Y.keyOn(host, "ky", 62, 0.8, ac19.currentTime); Y.releaseHeld(host, ac19.currentTime);
  ok(Object.keys(Y.ui().held).length === 0, "releaseHeld (used when the page is hidden) releases every held key");
  Y.keyOn(host, "kz", 64, 0.8, ac19.currentTime); A.stop(); A.start("daw", R, {});
  ok(Object.keys(Y.ui().held).length === 0, "closing the game center (stop hook) also releases held keys (leave)");
  host = D.playp.host;
  Y.act(host, "back");

  // ---------- 19. A37 実機 QA: カポの 2 つのモード（🔊 鳴る音で ＝ 初期・従来／✋ 形で ＝ 実物のギター）----------
  //   期待値はモードごとに別に決める。鳴る音で: カポ 2 で C → C（押さえ方だけ B♭ の形）。形で: カポ 2 で C の形 → D
  host.autoLat = function () { return 0; };
  var LS = env.window.localStorage, snd19 = [], nt19 = host.noteTo;
  host.noteTo = function (ins, m19) { snd19.push(m19); return nt19.apply(host, arguments); };
  function song19() { D.stop(); var p19 = M.newProject({ name: "capo", bpm: 120, now: 19 }), b19 = M.newTrack(p19, "伴奏", M.synthInstrument("pad")); M.newMidiClip(p19, b19, 0, BAR * 2, [[0, 1900, 48, 0.6], [0, 1900, 52, 0.6], [0, 1900, 55, 0.6], [1920, 1900, 45, 0.6], [1920, 1900, 48, 0.6], [1920, 1900, 52, 0.6]], "白玉"); p19.ext = p19.ext || {}; p19.ext.xmKey = 0; p19.ext.xmMode = "maj"; p19.ext.xmChords = { "0": "I", "1": "vi" }; D.xmas.host.newSong(p19); D.xmas.host.back(); D.state().view = "arr"; D.state().cue = 0; }
  function open19(capo, cmode) { D.stop(); D.playp.open("", { inst: "gtr" }); Y.ui().capo = capo; if (cmode) { Y.act(host, "cmode:" + cmode); } Y.ui().pplay = false; Y.ui().loop = false; Y.ui().mode = "new"; Y.ui().quant = true; host.render(); }
  // 1 回ダウンして録る → { s: 鳴った高さ, r: 録った高さ, perf }
  function down19(pick) { snd19 = []; var r19 = rec(); pick(); adv(r19.t0 - 0.01); snd19 = []; Y.strumAt(host, "down", r19.t0, 0.8); var s = snd19.slice(); adv(r19.t0 + 8.3); var c19 = clip(Y.ui().last.cid); return { s: s, r: c19.notes.map(function (n) { return n[2]; }), perf: c19.ext.perf, cid: c19.id }; }
  // ボタンの並び: [[ラベル（形 or 鳴る音）, data-pl の鳴る音]]
  function btns19() { var out = [], re = /<button class="modal-btn dpl-ch[^"]*" data-pl="ch:([^"]+)"[^>]*>(.*?)<\/button>/g, mm; while ((mm = re.exec(R.innerHTML))) { out.push([mm[2].replace(/<small[^>]*>.*<\/small>/, ""), mm[1], /dpl-chs/.test(mm[2])]); } return out; }
  function press19(form) { var b = btns19().filter(function (x) { return x[0] === form; })[0]; if (b) { Y.act(host, "ch:" + b[1]); } return b ? b[1] : null; }
  function cinfo19() { var mm = /<div class="small dpl-cinfo"[^>]*>(.*?)<\/div>/.exec(R.innerHTML); return mm ? mm[1].replace(/<[^>]+>/g, "").replace(/&#x2192;/g, "→").replace(/&#x[0-9A-F]+;/g, "").replace(/\s+/g, " ").trim() : ""; }
  song19();
  // 古い端末の設定（cmode なし）→ 鳴る音で
  LS.setItem(Y.PREF_KEY, JSON.stringify({ inst: "gtr", capo: 2 }));
  D.playp.open("", { inst: "gtr" });
  ok(Y.ui().cmode === "snd" && Y.ui().capo === 2, "an old device setting without the mode opens in 🔊 鳴る音で (the default, same as before)", [Y.ui().cmode, Y.ui().capo]);
  ok(/data-pl="cmode:snd"[^>]*>&#x1F50A; 鳴る音で/.test(R.innerHTML) && /data-pl="cmode:form"[^>]*>&#x270B; 形で/.test(R.innerHTML) && /カポ（2・鳴る音で）/.test(R.innerHTML), "the guitar settings have 🔊 鳴る音で / ✋ 形で and the summary shows the capo and the mode");
  // --- 🔊 鳴る音で ---
  open19(0, "snd"); var s0 = down19(function () { Y.setChord("C"); });
  ok(J(s0.s) === "[48,52,55,60,64]" && J(s0.r) === "[48,52,55,60,64]", "🔊 鳴る音で・capo 0・C: sounds and records 48 52 55 60 64 (x32010)", s0);
  open19(2, "snd"); var s2 = down19(function () { Y.setChord("C"); });
  ok(J(s2.s) === "[48,55,60,64,67]" && J(s2.r) === "[48,55,60,64,67]" && s2.perf.capo === 2 && s2.perf.cmode === undefined, "🔊 鳴る音で・capo 2・C: still C (48 55 60 64 67 = the B♭ shape two frets up); sound = recording; perf has no cmode (same as before)", s2);
  Y.setChord("C"); host.render();
  ok(btns19().some(function (b) { return b[0] === "C" && b[1] === "C" && !b[2]; }) && /押さえる形 B♭ → 鳴る音 C（カポ 2・ボタンは鳴る音）/.test(cinfo19()), "🔊 鳴る音で: the button says C (the sounding chord) and the line under it separates the shape (B♭) from the sound (C)", cinfo19());
  // --- ✋ 形で ---
  open19(0, "form"); var f0 = down19(function () { press19("C"); });
  ok(J(f0.s) === "[48,52,55,60,64]" && J(f0.r) === "[48,52,55,60,64]", "✋ 形で・capo 0・C shape: same as 🔊 (48 52 55 60 64)", f0);
  open19(2, "form"); Y.ui().auto = false; host.render();
  var bf = btns19();
  ok(bf.some(function (b) { return b[0] === "C" && b[1] === "D" && b[2]; }) && bf.some(function (b) { return b[0] === "B♭" && b[1] === "C"; }), "✋ 形で・capo 2: the C shape button plays D (C → D); the song chord C appears as the B♭ shape (→ C)", bf);
  var f2 = down19(function () { press19("C"); });
  ok(J(f2.s) === "[50,54,57,62,66]" && J(f2.r) === "[50,54,57,62,66]" && f2.perf.capo === 2 && f2.perf.cmode === "form", "✋ 形で・capo 2・C shape: sounds and records D two semitones up (50 54 57 62 66 = x32010 two frets up); perf records cmode form", f2);
  ok(f2.r.every(function (m, i) { return m === s0.r[i] + 2; }), "✋ 形で: every string is exactly 2 semitones above capo 0 (same shape, same strings)");
  ok(/押さえる形 C → 鳴る音 D（カポ 2・ボタンは形）/.test(cinfo19()), "✋ 形で: the line shows shape C → sound D", cinfo19());
  // カポを変える: 形で ＝ 形はそのまま（鳴る音が動く）・鳴る音で ＝ 鳴る音はそのまま
  Y.act(host, "capo:1");
  ok(Y.ui().capo === 3 && Y.formOf(Y.ui().chord) === "C" && Y.ui().chord === "E♭", "✋ 形で: capo 2 → 3 keeps the C shape, the sound moves to E♭", [Y.ui().capo, Y.ui().chord]);
  for (var q19 = 0; q19 < 10; q19++) { Y.act(host, "capo:1"); }
  ok(Y.ui().capo === 7 && Y.formOf(Y.ui().chord) === "C" && Y.ui().chord === "G", "capo stops at 7; C shape at capo 7 = G", [Y.ui().capo, Y.ui().chord]);
  var f7 = down19(function () {});
  ok(J(f7.r) === J(s0.r.map(function (m) { return m + 7; })), "✋ 形で・capo 7・C shape: 7 semitones above capo 0 (55 59 62 67 71)", f7.r);
  for (q19 = 0; q19 < 10; q19++) { Y.act(host, "capo:-1"); }
  ok(Y.ui().capo === 0 && Y.ui().chord === "C", "capo stops at 0; the C shape sounds C again", [Y.ui().capo, Y.ui().chord]);
  open19(2, "snd"); Y.setChord("C"); Y.act(host, "capo:1");
  ok(Y.ui().capo === 3 && Y.ui().chord === "C", "🔊 鳴る音で: changing the capo keeps the sound (C), only the shape changes", [Y.ui().capo, Y.ui().chord]);
  // 切りかえても 鳴る音 と 録った音符は変えない
  var before19 = J(clip(f2.cid).notes), perf19 = J(clip(f2.cid).ext.perf);
  open19(2, "form"); Y.setChord("D"); Y.act(host, "cmode:snd");
  ok(Y.ui().chord === "D" && Y.ui().cmode === "snd" && J(clip(f2.cid).notes) === before19 && J(clip(f2.cid).ext.perf) === perf19 && Y.perfState(clip(f2.cid)) === "ok", "switching the mode keeps the sounding chord (D) and does not touch recorded notes or perf", Y.ui().chord);
  Y.act(host, "cmode:form");
  ok(JSON.parse(LS.getItem(Y.PREF_KEY)).cmode === "form", "the mode is saved with the capo on the device");
  D.playp.open("", { inst: "gtr" });
  ok(Y.ui().cmode === "form" && Y.ui().capo === 2, "reopening keeps ✋ 形で and capo 2", [Y.ui().cmode, Y.ui().capo]);
  // 曲のコードに合わせる（パターンで弾く）: どちらのモードでも伴奏と同じ音（二重に移調しない）
  function pat19(cmode) { open19(2, cmode); Y.ui().auto = true; Y.ui().pplay = true; Y.ui().gpat = "folk"; var r19 = rec(); adv(r19.t0 + 4.5); var g19 = 0; while (Y.rec() && g19++ < 50) { adv(host.ac().currentTime + 1); } Y.ui().pplay = false; return clip(Y.ui().last.cid).notes; }
  var pS = pat19("snd"), pF = pat19("form");
  var bar0 = pF.filter(function (n) { return n[0] < BAR; }).map(function (n) { return n[2] % 12; }), bar1 = pF.filter(function (n) { return n[0] >= BAR && n[0] < BAR * 2; }).map(function (n) { return n[2] % 12; });
  ok(pS.length > 10 && J(pS) === J(pF), "🎵 パターンで弾く + 曲のコードに合わせる (capo 2): ✋ 形で records exactly the same notes as 🔊 鳴る音で (no double transposition)", [pS.length, pF.length]);
  ok(bar0.every(function (pc) { return [0, 4, 7].indexOf(pc) >= 0; }) && bar1.every(function (pc) { return [9, 0, 4].indexOf(pc) >= 0; }), "…and they match the accompaniment: bar 1 = C E G, bar 2 = A C E", [bar0.slice(0, 6), bar1.slice(0, 6)]);
  // 白玉 → ストローク: どちらのモードでも元のコードの音（二重に移調しない）
  function gen19(cmode) { open19(2, cmode); Y.ui().gsrc = "song"; Y.ui().gpat = "folk"; var g = Y.genPlace(host); return g.ok ? clip(g.cid) : null; }
  var gS = gen19("snd"), gF = gen19("form");
  ok(gS && gF && gS.notes.length > 10 && J(gS.notes) === J(gF.notes) && gF.ext.perf.cmode === "form" && gS.ext.perf.cmode === undefined, "🪄 白玉 → ストローク (capo 2): ✋ 形で makes exactly the same notes as 🔊 鳴る音で (the chords of the song are sounding chords)", [gS && gS.notes.length, gF && gF.notes.length]);
  // ウクレレには出さない
  D.playp.open("", { inst: "uke" });
  ok(R.innerHTML.indexOf("cmode:") < 0 && R.innerHTML.indexOf("dpl-cinfo") < 0, "the ukulele panel has no capo mode and no shape/sound line");
  host.noteTo = nt19; LS.removeItem(Y.PREF_KEY); Y.act(host, "back");

  host.autoLat = lat0;
  X.needLoad = nl0;
  A.stop();
};
