// §347 A56: グルーヴを保ったコードの自動追従（🌊 のノリを入れた 🎸 バンドの伴奏が、コードを変えてもノリを保ってついてくる）
// 期待する音符は「はじめから変えたあとのコードで作って、同じノリを 1 回入れた曲」（答えの曲）とくらべる ＝ コードに追従し、ノリは 1 回だけ
"use strict";
var H = require("./harness"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("a56");
  var ok = H.ok;
  function J(o) { return JSON.stringify(o); }
  var PROG = { "0": "I", "1": "vi", "2": "IV", "3": "V" }; // C → Am → F → G

  // 曲を作る: 弾いたウクレレ（ノリの元・裏が 60 tick 遅い・表が強い）＋ 🎸 バンド（ドラム・ベース・ピアノ）
  function song(chords) {
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, xh = D.xmas.host, PPQ = M.PPQ, BAR = PPQ * 4, E = PPQ / 2; host.autoLat = function () { return 0; };
    var p = M.newProject({ name: "A56", bpm: 120, now: 56 }), uk = M.newTrack(p, "ウクレレ", M.synthInstrument("pluck")), un = [], b, k, s;
    for (b = 0; b < 2; b++) { for (k = 0; k < 8; k++) { var t0 = b * BAR + k * E + (k % 2 ? 60 : 0); for (s = 0; s < 4; s++) { un.push([t0 + s * 6, 200, [67, 60, 64, 69][s], k % 2 ? 0.45 : (k % 4 === 0 ? 0.95 : 0.75)]); } } }
    M.newMidiClip(p, uk, 0, BAR * 2, un, "弾いた");
    p.ext = { xmKey: 0, xmMode: "maj", xmChords: JSON.parse(J(chords)) };
    xh.newSong(p); xh.back(); p = D.project();
    var u0 = p.tracks[0].clips[0]; u0.notes = M.cleanNotes(u0.notes); u0.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: u0.notes.map(function (n) { return [67, 60, 64, 69].indexOf(n[2]); }), raw: [], comp: 0, auto: 0, sig: Y.sigOf(u0.notes) };
    var cfg = B.defCfg(); cfg.parts.gtr.on = false; var sn = xh.snapAll(); B.apply(D.project(), cfg, { kind: "all" }, {}); xh.commit(sn, "band");
    var S = { env: env, W: W, D: D, M: M, X: X, Y: Y, B: B, R: R, host: host, xh: xh, PPQ: PPQ, BAR: BAR, E: E, src: u0.id };
    S.clip = function (part) { return B.bandTrack(D.project(), part).clips[0]; };
    S.groove = function (part, amt) { D.playp.open(D.project().tracks[0].id, { cid: S.src, mode: "dub" }); var ui = Y.ui(); ui.gvSrc = "c:" + S.src; ui.gvBar = 1; ui.gvBars = 2; ui.gvGrid = "8"; ui.gvAmt = amt; ui.gvT = true; ui.gvA = true; ui.gvCid = S.clip(part).id; return Y.gvApply(host); };
    S.chord = function (edits) { var pl = X.chordPlan(D.project(), edits, "keep"), sn2 = xh.snapAll(); X.chordApply(D.project(), pl, 0, "maj"); xh.commit(sn2, "chord"); return pl; };
    S.pcs = function (c, bar) { var o = {}; c.notes.filter(function (n) { return c.start + n[0] >= bar * BAR && c.start + n[0] < (bar + 1) * BAR; }).forEach(function (n) { o[n[2] % 12] = 1; }); return Object.keys(o).map(Number).sort(function (x, y) { return x - y; }).join(","); };
    return S;
  }
  // 答えの曲: はじめからそのコードで作って、ノリを（amt で）1 回入れた音符
  function answer(chords, amt, parts) { var S = song(chords), o = {}; parts.forEach(function (pt) { if (amt) { S.groove(pt, amt); } o[pt] = J(S.clip(pt).notes); }); return o; }

  var S = song(PROG), X = S.X, B = S.B, Y = S.Y, M = S.M, D = S.D, BAR = S.BAR, E = S.E;
  var base0 = { piano: J(S.clip("piano").notes), bass: J(S.clip("bass").notes) };
  ok(X.clipState(S.clip("piano")) === "gen" && X.clipState(S.clip("bass")) === "gen", "C→Am→F→G band: piano and bass are 'gen'");

  // ---------- 1. 🌊 50% → ノリつき（作ったまま）----------
  var g1 = S.groove("piano", 50), g2 = S.groove("bass", 50);
  var pia = S.clip("piano"), bas = S.clip("bass");
  ok(g1.ok && g2.ok && J(pia.notes) !== base0.piano && J(bas.notes) !== base0.bass, "🌊 50% applied to the band piano and bass (notes moved)", [g1.why, g2.why]);
  ok(X.clipState(pia) === "groove" && B.clipState(pia) === "groove" && X.clipState(bas) === "groove", "after 🌊: state is 'groove' (made + groove), not 'edited'", [X.clipState(pia), B.clipState(pia)]);
  ok(!!(pia.ext.xgen.gvx && pia.ext.xgen.gvx.amt === 50 && pia.ext.xgen.gvx.gv && pia.ext.xgen.gvx.gv.n > 0 && pia.ext.xgen.gvx.gh === X.notesHash(pia.notes)), "the groove layer is stored with the clip (template + amount + fingerprint after the groove)", pia.ext.xgen.gvx && Object.keys(pia.ext.xgen.gvx));
  ok(X.notesHash(JSON.parse(base0.piano)) === pia.ext.xgen.h, "the source fingerprint (h) stays the one of the generated notes before the groove");
  var A1 = answer(PROG, 50, ["piano", "bass"]);
  ok(J(pia.notes) === A1.piano && J(bas.notes) === A1.bass, "grooved notes = the answer song (same chords, groove 50% once)");
  var grooved0 = { piano: J(pia.notes), bass: J(bas.notes) };

  // ---------- 2. Am → Dm: Dm の音になり、ノリはそのまま ----------
  var cp = S.chord({ "1": "ii" }), acts = cp.items.filter(function (x) { return x.clip.id === pia.id || x.clip.id === bas.id; }).map(function (x) { return x.act; });
  ok(J(acts) === J(["regen", "regen"]), "chord plan: the grooved piano and bass are regenerated (not kept as hand-edited)", acts);
  pia = S.clip("piano"); bas = S.clip("bass");
  var CH2 = { "0": "I", "1": "ii", "2": "IV", "3": "V" }, A2 = answer(CH2, 50, ["piano", "bass"]);
  ok(S.pcs(pia, 1) === "2,5,9" && S.pcs(pia, 0) === "0,4,7" && S.pcs(pia, 2) === "0,5,9", "bar 2 piano = D F A (Dm), bars 1 and 3 unchanged chords", [S.pcs(pia, 0), S.pcs(pia, 1), S.pcs(pia, 2)]);
  ok(J(pia.notes) === A2.piano && J(bas.notes) === A2.bass, "after Am→Dm: notes = the answer song (C Dm F G, groove 50% once) — chords followed, groove kept", [pia.notes.length, JSON.parse(A2.piano).length]);
  ok(X.clipState(pia) === "groove" && X.clipState(bas) === "groove", "still 'groove' after the chord change");
  ok(pia.notes.some(function (n) { return (n[0] % E) === 30; }), "offbeats are still 30 ticks late (50% of the +60 groove)");
  var q2 = Y.qzOf(pia); ok(q2 && q2.gv && q2.moves.length > 0, "the A48 record (with the groove) was rebuilt for the new notes");

  // ---------- 3. もう一度変える（F → G）→ 二重にならない。元のコードに戻す → 最初のノリの音符にぴったり ----------
  S.chord({ "2": "V" }); var CH3 = { "0": "I", "1": "ii", "2": "V", "3": "V" }, A3 = answer(CH3, 50, ["piano", "bass"]);
  ok(J(S.clip("piano").notes) === A3.piano && J(S.clip("bass").notes) === A3.bass, "second change (F→G): = the answer song (groove still once, not stacked)");
  S.chord({ "1": "vi", "2": "IV" });
  ok(J(S.clip("piano").notes) === grooved0.piano && J(S.clip("bass").notes) === grooved0.bass, "back to C Am F G: exactly the first grooved notes (no drift after 3 regenerations)");

  // ---------- 4. ↶ ↷ ----------
  var jNow = J(D.project()); S.xh.undo(); var jU = J(D.project());
  ok(J(S.clip("piano").notes) === A3.piano && X.clipState(S.clip("piano")) === "groove", "↶: back to C Dm G G (grooved), still 'groove'");
  S.xh.redo(); ok(J(D.project()) === jNow, "↷: byte-identical");
  S.xh.undo(); ok(J(D.project()) === jU, "↶ again: byte-identical"); S.xh.redo();

  // ---------- 5. 外す → 作ったまま（gen）に戻り、ふつうについてくる。入れなおす → ノリつき ----------
  var rm = Y.qzRemove(S.host, S.clip("piano").id, { sel: null });
  ok(rm.ok && J(S.clip("piano").notes) === base0.piano && X.clipState(S.clip("piano")) === "gen" && !S.clip("piano").ext.xgen.gvx, "remove the groove: generated notes exactly, 'gen', no groove layer", [rm.why, X.clipState(S.clip("piano"))]);
  S.groove("piano", 50);
  ok(J(S.clip("piano").notes) === grooved0.piano && X.clipState(S.clip("piano")) === "groove", "apply again: the same grooved notes, 'groove'");
  S.groove("piano", 100); var A100 = answer(PROG, 100, ["piano"]);
  ok(J(S.clip("piano").notes) === A100.piano && (S.clip("piano").ext.xgen.gvx || {}).amt === 100, "change to 100%: computed from the generated notes (= answer at 100%, not 50% + 100%)");
  S.groove("piano", 50);

  // ---------- 6. 手で直す → 手直しを優先（コードを変えても変えない）。外しても手直しは残る ----------
  var pc = S.clip("piano"), hi = 3; pc.notes[hi][3] = 0.22; var handN = J(pc.notes), handNote = pc.notes[hi].slice();
  ok(X.clipState(pc) === "edited", "hand edit (one velocity): 'edited'");
  var cpk = S.chord({ "1": "ii" }), itk = cpk.items.filter(function (x) { return x.clip.id === pc.id; })[0];
  ok(itk && itk.act === "keep" && J(S.clip("piano").notes) === handN, "chord change: the hand-edited piano is kept exactly", itk && itk.act);
  ok(J(S.clip("bass").notes) === answer({ "0": "I", "1": "ii", "2": "IV", "3": "V" }, 50, ["bass"]).bass, "…while the grooved bass (not edited) still follows with its groove");
  var rm2 = Y.qzRemove(S.host, pc.id, { sel: null }), pc2 = S.clip("piano");
  ok(rm2.ok && pc2.notes.some(function (n) { return n[2] === handNote[2] && n[3] === 0.22; }) && X.clipState(pc2) === "edited" && !pc2.ext.xgen.gvx, "remove after the hand edit: the hand-edited note keeps its velocity, the clip stays 'edited' (not overwritten later)", rm2.undo);
  S.chord({ "1": "vi" }); ok(J(S.clip("piano").notes) === J(pc2.notes), "and a later chord change still does not touch it");

  // ---------- 7. 🎯 ふつうの補正で置きかえ → ノリの層は消える（音符が作ったままと同じなら gen・ちがえば edited）----------
  var T = song(PROG), tb0 = J(T.clip("bass").notes); T.groove("bass", 50); var qb = T.Y.qzApply(T.host, T.clip("bass").id, { grid: "8", amt: 100, sel: null, any: true });
  ok(qb.ok && !T.clip("bass").ext.xgen.gvx && J(T.clip("bass").notes) === tb0 && T.X.clipState(T.clip("bass")) === "gen", "🎯 8th 100% on the grooved bass: computed from the generated notes (already on the 8th grid) → exactly the generated notes, groove layer dropped, 'gen'", T.X.clipState(T.clip("bass")));
  T.groove("piano", 50); var qp = T.Y.qzApply(T.host, T.clip("piano").id, { grid: "8t", amt: 100, sel: null, any: true });
  ok(qp.ok && !T.clip("piano").ext.xgen.gvx && T.X.clipState(T.clip("piano")) === "edited", "🎯 triplet 100% on the grooved piano: groove replaced by the quantize, groove layer dropped, 'edited'", [qp.why, T.X.clipState(T.clip("piano"))]);
  // 🥁 グルーヴの量（A9）はノリつきのクリップを変えない（ノリを捨てない）
  T.groove("bass", 50); var gp = T.X.groovePlan(T.D.project(), { amt: 75 }), gi = gp.items.filter(function (z) { return z.clip.id === T.clip("bass").id; })[0];
  ok(gi && gi.act === "regen" && gi.rg && gi.rg.gvx && T.X.clipState(T.clip("bass")) === "groove", "🥁 swing amount: A56 kept the 'groove' clip; since A60 it is regenerated with the new swing and the same groove once (plan only — the song is unchanged)", gi && [gi.act, gi.why]);

  // 🎸 もう一度（同じ設定）→ A56 では理由つきで残した。§347 A58 から作りなおして同じノリを 1 回だけ入れなおす（同じ音符になる）
  var bj = J(T.clip("bass").notes), rb = T.B.apply(T.D.project(), (function () { var c0 = T.B.defCfg(); c0.parts.gtr.on = false; return c0; })(), { kind: "all" }, {});
  ok(rb.ok && rb.items.some(function (x) { return x.part === "bass" && x.act === "regen" && /ノリを入れなおしました/.test(x.why); }) && J(T.clip("bass").notes) === bj && T.X.clipState(T.clip("bass")) === "groove", "🎸 band again (same settings): A56 kept the 'groove' bass; since A58 it is regenerated with the same groove once → identical notes, still 'groove'", rb.items && rb.items.filter(function (x) { return x.part === "bass"; }).map(function (x) { return x.act + ":" + x.why; }));

  // A19 その場のコード編集（chordQuickPlan → chordQuickApply）も同じ: ノリのままついてくる。🌊 の画面はそう書く
  var Q = song(PROG); Q.groove("piano", 50); var qq = Q.X.chordQuickPlan(Q.D.project(), 1, "ii", "keep");
  ok(qq.ok && Q.X.chordQuickApply(Q.D.project(), qq).ok && J(Q.clip("piano").notes) === answer({ "0": "I", "1": "ii", "2": "IV", "3": "V" }, 50, ["piano"]).piano && Q.X.clipState(Q.clip("piano")) === "groove", "A19 in-place chord edit (Am→Dm): the grooved piano follows with its groove (= answer)", qq.why);
  Q.D.playp.open(Q.D.project().tracks[0].id, { cid: Q.src, mode: "dub" }); Q.Y.ui().gvSrc = "c:" + Q.src; Q.Y.ui().gvCid = Q.clip("bass").id; Q.Y.ui().gvOpen = true; Q.host.render();
  ok(/コードを変えると作りなおして同じノリを入れなおします/.test(Q.R.innerHTML) && !/コードを変えてもついてきません/.test(Q.R.innerHTML), "🌊 panel on a made band clip says the groove follows chord changes (the A54 warning is gone)");

  // ---------- 8. JSON の保存・読み戻し・ZIP の記録・MIDI ----------
  var U = song(PROG); U.groove("piano", 50); U.groove("bass", 50);
  var js = U.M.clean(JSON.parse(J(U.D.project()))), rt = U.M.parseRecordText(J(U.M.toRecord(U.D.project(), 5)));
  ["piano", "bass"].forEach(function (pt) {
    var c = U.clip(pt), fj = U.M.findClip(js, c.id), fr = rt.ok ? U.M.findClip(rt.project, c.id) : null;
    ok(fj && fr && J(fj.clip) === J(c) && J(fr.clip) === J(c) && U.X.clipState(fj.clip) === "groove" && U.X.clipState(fr.clip) === "groove", pt + ": JSON and ZIP record round trips keep the groove layer ('groove')");
  });
  U.xh.newSong(js); U.xh.back(); U.chord({ "1": "ii" });
  ok(J(U.clip("piano").notes) === A2.piano, "after loading the saved JSON: Am→Dm still follows with the groove (= answer)");
  var mr = U.M.midiExport(U.D.project()), rf = REF.parse(mr.bytes), got = [], want = [];
  rf.tracks.forEach(function (tr) { REF.pairNotes(tr).notes.forEach(function (n) { got.push(n.key + ":" + n.vel + ":" + n.on); }); });
  var sc = rf.division / U.PPQ; U.D.project().tracks.forEach(function (t) { t.clips.forEach(function (c) { c.notes.forEach(function (n) { want.push(n[2] + ":" + Math.max(1, Math.min(127, Math.round(n[3] * 127))) + ":" + Math.round((c.start + n[0]) * sc)); }); }); });
  ok(mr.ok && rf.errors.length === 0 && J(got.sort()) === J(want.sort()), "MIDI export: the grooved notes (pitch, velocity, position)", [got.length, want.length]);

  // ---------- 9. 前の版のデータ（A54〜A55 で入れたノリ ＝ 記録だけ）: 開くだけでは書きかえない・いままでどおり ----------
  var V = song(PROG); V.groove("piano", 50); var old = JSON.parse(J(V.D.project())), oc = V.M.findClip(old, V.clip("piano").id).clip;
  delete oc.ext.xgen.gvx; oc.ext.xgen.h = V.X.notesHash(JSON.parse(base0.piano)); // A55 までの形（記録 ext.qz だけ・h は作ったままの音符）
  var oldJ = J(old), cl = V.M.clean(JSON.parse(oldJ));
  ok(J(cl) === J(V.M.clean(JSON.parse(oldJ))) && V.M.findClip(cl, oc.id) && J(V.M.findClip(cl, oc.id).clip) === J(oc), "old data: cleaning (opening) does not add or change anything on the clip");
  V.xh.newSong(cl); V.xh.back(); var oc2 = V.clip("piano");
  ok(V.X.clipState(oc2) === "edited" && !oc2.ext.xgen.gvx && J(oc2) === J(oc), "old data: still 'edited' as before (record only), nothing written on open");
  var cpo = V.X.chordPlan(V.D.project(), { "1": "ii" }, "keep"), ito = cpo.items.filter(function (x) { return x.clip.id === oc.id; })[0];
  ok(ito && ito.act === "keep", "old data: a chord change keeps it (as in A54/A55)");
  var vr = V.Y.qzRemove(V.host, oc2.id, { sel: null });
  ok(vr.ok && J(V.clip("piano").notes) === base0.piano && V.X.clipState(V.clip("piano")) === "gen", "old data: removing the old groove gives the generated notes, 'gen'");
};
