// §347 A62: 🆕 新しい曲で拍子（4/4・3/4・6/8・12/8）と BPM を選ぶ（いまの「からっぽの曲」の作りを使う・初めは 120・4/4 ＝ いままでと同じ）
"use strict";
var H = require("./harness");

module.exports = async function () {
  H.suite("a62");
  var ok = H.ok;
  function J(o) { return JSON.stringify(o); }
  function strip(p) { var q = JSON.parse(J(p)); delete q.id; delete q.created; delete q.saved; delete q.name; return q; }
  function boot() { var env = H.load(), W = env.window, R = H.makeEl("div"); W.UGArcade.start("daw", R, {}); W.UGXmas.needLoad = function () { return false; }; return { env: env, W: W, D: W.UGDaw, M: W.UGDawModel, X: W.UGXmas, Y: W.UGDawPlay, B: W.UGBand, R: R }; }

  // ---------- 1. 初め（何も選ばない）＝ いままでと同じ 4/4・120 ----------
  var A = boot(), pA = A.D.proj.create("empty"), base = A.M.emptyProject(1);
  ok(J(strip(pA)) === J(strip(base)) && A.M.meterAt(pA, 0).num === 4 && A.M.bpmAt(pA, 0) === 120, "🆕 with nothing chosen: the same empty song as before (4/4, BPM 120, 2 tracks × 2 clips)");

  // ---------- 2. 12/8・BPM 96 ----------
  var S = boot(), pPrev = S.D.proj.create("empty"), prevId = pPrev.id, KEY = "ultimateGorillaDawV1:p:" + prevId, prev = S.W.localStorage.getItem(KEY), n0 = S.D.proj.list().list.length;
  var p = S.D.proj.create("empty", { num: 12, den: 8, bpm: 96 }), M = S.M, BAR = M.ticksPerBar(M.meterAt(p, 0));
  ok(J(p.tempo.meters) === J([{ tick: 0, num: 12, den: 8 }]) && J(p.tempo.points) === J([{ tick: 0, bpm: 96 }]), "12/8, BPM 96: tempo map and meter set at bar 1", p.tempo);
  ok(BAR === 5760 && p.tracks.length === 2 && p.tracks.every(function (t) { return t.clips.length === 2 && t.clips[0].start === 0 && t.clips[0].len === 4 * BAR && t.clips[1].start === 4 * BAR; }) && p.practice.loopA === 0 && p.practice.loopB === 8 * BAR, "the same 2 tracks × 2 clips, 4 bars each in 12/8, loop bars 1-8", p.tracks.map(function (t) { return t.clips.map(function (c) { return [c.start, c.len]; }); }));
  ok(S.D.project() === p || S.D.project().id === p.id, "the new song is the current song");
  var list = S.D.proj.list().list, rec0 = list.filter(function (x) { return x.id === prevId; })[0];
  ok(list.length === n0 + 1 && rec0 && prev && S.W.localStorage.getItem(KEY) === prev, "the previous song is still in the list and its saved data is byte-identical (one song added)", [n0, list.length, !!prev]);
  // 3/4・6/8
  ["3/4", "6/8"].forEach(function (mk) { var mm = mk.split("/"), q = boot().D.proj.create("empty", { num: Number(mm[0]), den: Number(mm[1]), bpm: 100 }); ok(q.tempo.meters[0].num === Number(mm[0]) && q.tempo.meters[0].den === Number(mm[1]) && q.tempo.points[0].bpm === 100, mk + ", BPM 100: set", q.tempo.meters[0]); });
  // おかしな値 → 初めの値（4/4・120）
  var bad = boot().D.proj.create("empty", { num: 5, den: 4, bpm: 999 });
  ok(bad.tempo.meters[0].num === 4 && bad.tempo.points[0].bpm === 400, "unknown meter 5/4 → 4/4, BPM 999 → 400 (limit)", [bad.tempo.meters[0], bad.tempo.points[0]]);
  void prev;

  // ---------- 3. いままでの「拍子を変える」で作った曲と同じ結果 ----------
  function withBand(E, q) { q.ext = q.ext || {}; q.ext.xmKey = 0; q.ext.xmMode = "maj"; q.ext.xmChords = { "0": "I", "1": "vi", "2": "IV", "3": "V" }; E.D.xmas.host.newSong(q); E.D.xmas.host.back(); var cfg = E.B.defCfg(); cfg.fill = false; var sn = E.D.xmas.host.snapAll(); E.B.apply(E.D.project(), cfg, { kind: "all" }, {}); E.D.xmas.host.commit(sn, "band"); return ["drums", "bass", "piano", "gtr"].map(function (k) { var t = E.B.bandTrack(E.D.project(), k); return t ? J(t.clips.map(function (c) { return [c.start, c.len, c.notes]; })) : ""; }); }
  var E1 = boot(), qNew = E1.D.proj.create("empty", { num: 12, den: 8, bpm: 120 });
  var E2 = boot(), q44 = E2.D.proj.create("empty"), mpl = E2.X.meterPlan(q44, { num: 12, den: 8 }), qConv = mpl.ok ? E2.X.meterProject(q44, mpl).project : null;
  ok(qConv && J(qConv.tempo) === J(qNew.tempo), "the same tempo map and meter as the old way (🎄 → 🥁 → change the meter → 12/8)", qConv && qConv.tempo);
  var bNew = withBand(E1, qNew), bConv = withBand(E2, qConv);
  ok(J(bNew) === J(bConv) && bNew[0].length > 2, "the same band accompaniment (C Am F G) is generated in both (every note)");
  // カウントイン・小節の長さ（録る）
  function recInfo(E) { var host = E.D.playp.host; host.autoLat = function () { return 0; }; E.D.state().cue = 0; E.D.playp.open("", { inst: "uke" }); E.Y.ui().manual = 0; E.Y.act(host, "rec"); E.Y.tick(); var r = E.Y.rec(); var o = r ? { lead: r.lead, beat: r.beat, beats: r.beats, L: r.L, a: r.a, b: r.b } : null; return { o: o, r: r, host: host }; }
  var i1 = recInfo(E1), i2 = recInfo(E2);
  ok(i1.o && J(i1.o) === J(i2.o) && i1.o.beats === 12 && Math.abs(i1.o.lead - 3) < 1e-9, "count-in and the bar to record are the same (12/8 at 120: 12 eighths, 3 s count-in)", [i1.o, i2.o]);
  // 12/8 で録れる（4 小節）
  function adv(E, to) { var P = E.D.player(), ac = P ? P.ac : E.D.playp.host.ac(), g = 0; while (ac.currentTime < to && g++ < 1200) { ac.currentTime += 0.025; E.D.pump(); E.Y.tick(); } }
  var r1 = i1.r, kk; E1.Y.setChord("C");
  if (r1 && i1.o.beats === 12) { for (kk = 0; kk < 4; kk++) { adv(E1, r1.t0 + kk * 0.75 - 0.01); E1.Y.strumAt(i1.host, "down", r1.t0 + kk * 0.75, 0.8); } adv(E1, r1.tEnd + 0.3); } else if (r1) { E1.Y.act(i1.host, "cancel"); }
  if (i2.r) { E2.Y.act(i2.host, "cancel"); }
  var lc = E1.Y.ui().last, cl = lc ? E1.M.findClip(E1.D.project(), lc.cid).clip : null;
  ok(cl && cl.start === 0 && cl.notes.length === 16 && cl.notes.filter(function (n) { return n[2] === 67; }).map(function (n) { return n[0]; }).join(",") === "0,1440,2880,4320", "recording in the new 12/8 song: strums on the dotted quarters land at 0 / 1440 / 2880 / 4320", cl && cl.notes.filter(function (n) { return n[2] === 67; }).map(function (n) { return n[0]; }));

  // ---------- 4. 画面: 選ぶだけでは曲は変わらない（やめる ＝ 押さない）----------
  var U = boot(), j0 = J(U.D.project()), n1 = U.D.proj.list().list.length;
  U.D.state().view = "proj"; U.D.showProj ? U.D.showProj() : null; var sv = U.D.saveState();
  sv.newMeter = "12/8"; sv.newBpm = 90; U.D.state().view = "proj"; U.W.UGArcade && U.D.xmas.host.render();
  ok(J(U.D.project()) === j0 && U.D.proj.list().list.length === n1, "choosing 12/8 / BPM 90 on the 📁 screen changes nothing until 🆕 is tapped");
  ok(/data-pj="nm:12\/8"/.test(U.R.innerHTML) && /data-pj="nb:\+5"/.test(U.R.innerHTML) && /12\/8・BPM 90/.test(U.R.innerHTML), "the 📁 screen shows the meter chips, BPM ± and the chosen '12/8・BPM 90' on the 🆕 button");
};
