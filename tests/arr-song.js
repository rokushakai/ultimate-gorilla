// §349 A65〜A67 のテストで使う曲（C → Am → F → G・BPM 120・16 小節・Aメロ 4・Bメロ 4・サビ 8）。テストのスイートではない（run.js には入れない）
"use strict";
var H = require("./harness");
function J(o) { return JSON.stringify(o); }
// o: { meter: [12, 8] | [4, 4] …, bars, secs: [[名前, 小節]…], melody: true | "a69" | false, chords: [...] }
// §353 A69 の基準のメロディ（4 拍子・12/8 と 4/4 で同じ形）: [小節, 拍, 細かい位置（8 分）, 長さ（8 分）, 高さ]
//   Aメロ ＝ 8 分の連続（密集）・小節とコードをまたぐ音・1 拍以上の休符・長くのばす音／Bメロ ＝ 少ない音と長い休符・レガート（重なる 2 音）／サビ ＝ 密集・重音・コードをまたぐ長い音・2 小節ごとの 1 拍の休符
function a69Notes(tpb, U) {
  var E = 480, out = [], b, k, run = [67, 69, 71, 72, 74, 72, 71, 69, 67, 69, 71, 74];
  function at(bar, beat, sub) { return bar * tpb + beat * U + sub * E; }
  function put(bar, beat, sub, len, m) { out.push([at(bar, beat, sub), len, m, 0.72]); }
  var spb = U / E; // 1 拍の 8 分の数（12/8 ＝ 3・4/4 ＝ 2）
  for (k = 0; k < 4 * spb; k++) { put(0, 0, k, E, run[k % run.length]); } // 1 小節目: 8 分の連続
  for (k = 0; k < 3 * spb; k++) { put(1, 0, k, E, run[(k + 3) % run.length]); } // 2 小節目: 3 拍ぶん
  put(1, 3, 0, 2 * U, 76); // 2 小節目の 4 拍目から 2 拍 ＝ 3 小節目（コード F）へまたぐ
  for (k = 0; k < 2 * spb; k++) { put(2, 2, k, E, run[(k + 5) % run.length]); } // 3 小節目: 1〜2 拍目は休符・3〜4 拍目に 8 分
  put(3, 0, 0, 3 * U, 72); // 4 小節目: 3 拍のばす・4 拍目は休符
  put(4, 0, 0, U, 72); put(4, 1, 0, U, 74); // Bメロ: 2 拍・あと 2 拍の休符
  put(5, 0, 0, 2 * U, 76); // 2 拍のばす・あと 2 拍の休符
  put(6, 0, 0, U + E, 74); put(6, 1, 0, U, 72); // レガート（前の音が次の頭に 8 分重なる）
  put(7, 0, 0, U, 71); // 8 小節目: 1 拍・あと 3 拍の休符（サビの前）
  for (b = 8; b < 16; b++) { // サビ: 2 小節で 1 句（後ろの小節の 4 拍目は休符）
    var first = (b - 8) % 2 === 0, top = b >= 12 ? 79 : 77;
    if (first) { for (k = 0; k < 4 * spb; k++) { put(b, 0, k, E, [72, 74, 76, 77, top, 76][k % 6]); } put(b, 0, 0, U, 64); } // 頭は重音（下に 3 度・6 度）
    else if (b === 11) { for (k = 0; k < 2 * spb; k++) { put(b, 0, k, E, [76, 74, 72, 74][k % 4]); } put(b, 2, 0, 3 * U, 76); } // 12 小節目の 3 拍目から 3 拍 ＝ 13 小節目へまたぐ
    else if (b === 12) { for (k = 0; k < 2 * spb; k++) { put(b, 1, k, E, [77, 76, 74, 72][k % 4]); } } // 13 小節目: のびた音のあと
    else { for (k = 0; k < 3 * spb; k++) { put(b, 0, k, E, [74, 72, 71, 72, 74, 76][k % 6]); } } // 3 拍・4 拍目は休符
  }
  return out.sort(function (x, y) { return x[0] - y[0] || x[2] - y[2]; });
}
function boot(o) {
  o = o || {};
  var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
  A.start("daw", R, {}); X.needLoad = function () { return false; };
  var host = D.xmas.host, mt = o.meter || [12, 8], bars = o.bars || 16, prog = o.chords || ["I", "vi", "IV", "V"], i;
  var p = M.newProject({ name: "A65", bpm: 120, now: 65 });
  p.tempo.meters = [{ tick: 0, num: mt[0], den: mt[1] }];
  if (o.melody === "a69") { // §353 A69: 16 小節の歌メロ（クリップは 1 つ）
    var m69 = M.newTrack(p, "歌メロ", M.synthInstrument("pad")), tp69 = M.ticksPerBar({ num: mt[0], den: mt[1] }), U69 = mt[1] === 8 && mt[0] % 3 === 0 ? 1440 : Math.round(3840 / mt[1]);
    M.newMidiClip(p, m69, 0, tp69 * bars, a69Notes(tp69, U69), "歌メロ");
  } else if (o.melody !== false) {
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
// ---------- 計測（§349 A66・A67: 数値の確かめ。音楽の良し悪しは耳で別に確かめる）----------
// notes: [[abs tick, dur, pitch, vel]]（S.notesOf の形）
function near(list, t, tol) { var i; for (i = 0; i < list.length; i++) { if (Math.abs(list[i] - t) <= tol) { return true; } } return false; }
function onsets(ns, minP) { var o = [], i; for (i = 0; i < ns.length; i++) { if ((minP === undefined || ns[i][2] >= minP) && o.indexOf(ns[i][0]) < 0) { o.push(ns[i][0]); } } return o.sort(function (a, b) { return a - b; }); }
// キックとベース: on ＝ キックの上のベースの発音の割合・cover ＝ キックのうちベースもある割合・ap ＝ コードが変わる前（480 tick 以内）でキックの無い所の音の数
function kickBass(S) {
  var K = S.notesOf("drums").filter(function (n) { return n[2] === 36 || n[2] === 35; }).map(function (n) { return n[0]; }), bo = onsets(S.notesOf("bass")), M = S.M, p = S.p(), on = 0, ap = 0, cov = 0;
  var ch = p.ext.xmChords, cc = []; Object.keys(ch).map(Number).sort(function (a, b) { return a - b; }).forEach(function (b, i, a) { if (i === 0 || ch[b] !== ch[a[i - 1]]) { cc.push(M.barToTick(p, b)); } });
  bo.forEach(function (t) { if (near(K, t, 30)) { on++; } else if (cc.some(function (c) { return c > t && c - t <= 480; })) { ap++; } });
  K.forEach(function (t) { if (near(bo, t, 30)) { cov++; } });
  return { on: bo.length ? on / bo.length : 0, ap: ap, apShare: bo.length ? ap / bo.length : 0, cover: K.length ? cov / K.length : 0, nb: bo.length, nk: K.length };
}
// 2 つの楽器の同じ時刻の発音（1 小節あたり）
function together(S, a, b) {
  var A = onsets(S.notesOf(a)), Bo = onsets(S.notesOf(b)), n = 0, bars = Math.max(1, S.M.tickToBar(S.p(), S.M.songEndTick(S.p()) - 1).bar);
  A.forEach(function (t) { if (near(Bo, t, 30)) { n++; } });
  return n / bars;
}
function meanPitch(ns, minP) { var s = 0, k = 0; ns.forEach(function (n) { if (minP === undefined || n[2] >= minP) { s += n[2]; k++; } }); return k ? s / k : 0; }
// ボイシング: 小節の頭の和音（minP 以上）を前の小節とくらべる → { move（声部あたりの平均の移動）, common（共通音の割合）, n }
function voiceMove(S, pid, minP) {
  var ns = S.notesOf(pid), M = S.M, p = S.p(), byBar = {}, keys, mv = 0, cm = 0, cnt = 0, vs = 0;
  ns.forEach(function (n) { var b = M.tickToBar(p, n[0]).bar - 1; if (n[0] !== M.barToTick(p, b) || n[2] < (minP || 48)) { return; } (byBar[b] = byBar[b] || []).push(n[2]); });
  keys = Object.keys(byBar).map(Number).sort(function (a, b) { return a - b; });
  keys.forEach(function (b, i) {
    if (i === 0 || keys[i - 1] !== b - 1) { return; }
    var A = byBar[keys[i - 1]].slice().sort(function (x, y) { return x - y; }), B = byBar[b].slice().sort(function (x, y) { return x - y; }), k = Math.min(A.length, B.length), j;
    if (!k || p.ext.xmChords[String(b)] === p.ext.xmChords[String(b - 1)]) { return; }
    for (j = 0; j < k; j++) { mv += Math.abs(A[j] - B[j]); }
    B.forEach(function (x) { if (A.indexOf(x) >= 0) { cm++; } });
    vs += k; cnt++;
  });
  return { move: vs ? mv / vs : 0, common: vs ? cm / vs : 0, n: cnt };
}
// 和音が変わるときのいちばん大きい声部の跳躍
function maxLeap(S, pid, minP) {
  var ns = S.notesOf(pid), M = S.M, p = S.p(), byBar = {}, mx = 0;
  ns.forEach(function (n) { var b = M.tickToBar(p, n[0]).bar - 1; if (n[0] !== M.barToTick(p, b) || n[2] < (minP || 48)) { return; } (byBar[b] = byBar[b] || []).push(n[2]); });
  Object.keys(byBar).map(Number).sort(function (a, b) { return a - b; }).forEach(function (b, i, ks) { if (!i || ks[i - 1] !== b - 1) { return; } var A = byBar[b - 1].slice().sort(function (x, y) { return x - y; }), B = byBar[b].slice().sort(function (x, y) { return x - y; }), k = Math.min(A.length, B.length), j; if (A.length !== B.length) { return; } for (j = 0; j < k; j++) { mx = Math.max(mx, Math.abs(A[j] - B[j])); } });
  return mx;
}
// 12/8: 1 つ目のまとまり（小節の頭）と 3 つ目（後半の頭）の強さの比・ベースが後半の頭で同じ音をくり返す割合
function m12(S) {
  var bar = 5760, half = 2880, a = [], b = [], rep = 0, bars = 0, by = {};
  S.bandTracks().forEach(function (t) { t.clips.forEach(function (c) { c.notes.forEach(function (n) { var at = c.start + n[0]; if (at % bar === 0) { a.push(n[3]); } else if (at % bar === half) { b.push(n[3]); } }); }); });
  S.notesOf("bass").forEach(function (n) { if (n[0] % half === 0) { by[n[0]] = n[2]; } });
  Object.keys(by).map(Number).forEach(function (t) { if (t % bar === 0 && by[t + half] !== undefined) { bars++; if (by[t + half] === by[t]) { rep++; } } });
  function avg(x) { var s = 0; x.forEach(function (v) { s += v; }); return x.length ? s / x.length : 0; }
  return { acc: avg(b) ? avg(a) / avg(b) : 0, rep: bars ? rep / bars : 0 };
}
function density(S, pid) { var bars = Math.max(1, S.M.tickToBar(S.p(), S.M.songEndTick(S.p()) - 1).bar); return onsets(S.notesOf(pid)).length / bars; }
function range(S, pid) { var ns = S.notesOf(pid), lo = 127, hi = 0; ns.forEach(function (n) { lo = Math.min(lo, n[2]); hi = Math.max(hi, n[2]); }); return ns.length ? [lo, hi] : null; }
module.exports = { a69Notes: a69Notes, boot: boot, J: J, kickBass: kickBass, together: together, meanPitch: meanPitch, voiceMove: voiceMove, maxLeap: maxLeap, m12: m12, density: density, range: range, onsets: onsets };
