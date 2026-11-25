// §349 A65〜A67 のテストで使う曲（C → Am → F → G・BPM 120・16 小節・Aメロ 4・Bメロ 4・サビ 8）。テストのスイートではない（run.js には入れない）
"use strict";
var H = require("./harness");
function J(o) { return JSON.stringify(o); }
// o: { meter: [12, 8] | [4, 4] …, bars, secs: [[名前, 小節]…], melody: true, chords: [...] }
function boot(o) {
  o = o || {};
  var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
  A.start("daw", R, {}); X.needLoad = function () { return false; };
  var host = D.xmas.host, mt = o.meter || [12, 8], bars = o.bars || 16, prog = o.chords || ["I", "vi", "IV", "V"], i;
  var p = M.newProject({ name: "A65", bpm: 120, now: 65 });
  p.tempo.meters = [{ tick: 0, num: mt[0], den: mt[1] }];
  if (o.melody !== false) {
    var mel = M.newTrack(p, "メロディ", M.synthInstrument("pad")), tpb = M.ticksPerBar({ num: mt[0], den: mt[1] });
    M.newMidiClip(p, mel, 0, tpb * 4, [[0, 960, 72, 0.7], [960, 960, 74, 0.7], [tpb, 960, 76, 0.7], [tpb * 2, 1920, 72, 0.7]], "メロディ");
  }
  p.ext = { xmKey: 0, xmMode: "maj", xmChords: {} };
  for (i = 0; i < bars; i++) { p.ext.xmChords[String(i)] = prog[i % prog.length]; }
  var secs = o.secs || [["Aメロ", 4], ["Bメロ", 4], ["サビ", 8]], b = 1;
  secs.forEach(function (s) { M.addSection(p, { name: s[0], bar: b, bars: s[1] }); b += s[1]; });
  host.newSong(p); host.back();
  var S = { env: env, W: W, D: D, M: M, X: X, Y: Y, B: B, R: R, host: host, U: W.UGArr };
  S.p = function () { return D.project(); };
  S.json = function () { return J(D.project()); };
  S.tracks = function () { return J(D.project().tracks); };
  S.bandTracks = function () { return D.project().tracks.filter(function (t) { return t.ext && t.ext.band; }); };
  S.part = function (pid) { return D.project().tracks.filter(function (t) { return t.ext && t.ext.band === pid; })[0] || null; };
  S.notesOf = function (pid) { var t = S.part(pid), out = []; if (!t) { return out; } t.clips.forEach(function (c) { c.notes.forEach(function (n) { out.push([c.start + n[0], n[1], n[2], n[3]]); }); }); return out.sort(function (x, y) { return x[0] - y[0] || x[2] - y[2]; }); };
  // 確定（A41 の画面の確定と同じ: snapAll → apply → commit）
  S.apply = function (set) { var sn = host.snapAll(), r = S.U.apply(D.project(), set); if (r.ok) { host.commit(sn, "arr"); } return r; };
  S.chord = function (edits) { var sn = host.snapAll(), pl = X.chordPlan(D.project(), edits, "keep"); if (!pl.ok) { return pl; } var r = X.chordApply(D.project(), pl); host.commit(sn, "chord"); return { ok: r.ok, plan: pl }; };
  return S;
}
module.exports = { boot: boot, J: J };
