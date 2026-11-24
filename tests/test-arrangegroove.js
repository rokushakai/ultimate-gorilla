// §347 A58: ノリを保ったアレンジの変更（🏁 起伏・🔁 セクションの差しかえ・🎸 バンドの作りなおし）
// 期待する音符は「はじめから変更後の設定で作って、ノリを 1 回だけ入れた曲」（答えの曲）とくらべる
"use strict";
var H = require("./harness"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("a58");
  var ok = H.ok;
  function J(o) { return JSON.stringify(o); }
  var PROG = { "0": "I", "1": "vi", "2": "IV", "3": "V" }, PARTS = ["drums", "bass", "piano", "gtr", "uke"];

  // 曲: Aメロ（1〜2 小節）・サビ（3〜4 小節）・弾いたウクレレ（ノリの元: 1 小節目の裏 +60・2 小節目の裏 +30 ＝ 型の位相がわかる）＋ 🎸 バンド 5 パート（フィルなし）
  function song(o) {
    o = o || {};
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, xh = D.xmas.host, PPQ = M.PPQ, BAR = PPQ * 4, E = PPQ / 2; host.autoLat = function () { return 0; };
    var p = M.newProject({ name: "A58", bpm: 120, now: 58 }), uk = M.newTrack(p, "ウクレレ（弾いた）", M.synthInstrument("pluck")), un = [], b, k, s;
    for (b = 0; b < 2; b++) { for (k = 0; k < 8; k++) { var t0 = b * BAR + k * E + (k % 2 ? (b ? 30 : 60) : 0); for (s = 0; s < 4; s++) { un.push([t0 + s * 6, 200, [67, 60, 64, 69][s], k % 2 ? 0.45 : (k % 4 === 0 ? 0.95 : 0.75)]); } } }
    M.newMidiClip(p, uk, 0, BAR * 2, un, "弾いた");
    p.ext = { xmKey: 0, xmMode: "maj", xmChords: JSON.parse(J(o.chords || PROG)) }; if (o.swing) { p.ext.xmGroove = o.swing; }
    M.addSection(p, { name: "Aメロ", bar: 1, bars: 2 }); M.addSection(p, { name: "サビ", bar: 3, bars: 2 });
    xh.newSong(p); xh.back(); p = D.project();
    var u0 = p.tracks[0].clips[0]; u0.notes = M.cleanNotes(u0.notes); u0.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: u0.notes.map(function (n) { return [67, 60, 64, 69].indexOf(n[2]); }), raw: [], comp: 0, auto: 0, sig: Y.sigOf(u0.notes) };
    var S = { env: env, W: W, D: D, M: M, X: X, Y: Y, B: B, R: R, host: host, xh: xh, PPQ: PPQ, BAR: BAR, E: E, src: u0.id };
    S.secId = function (nm) { return M.sectionsOf(D.project()).filter(function (z) { return z.name === nm; })[0].id; };
    S.cfg = function (mod) { var c = B.defCfg(); c.fill = false; PARTS.forEach(function (pt) { c.parts[pt].on = true; }); if (mod) { mod(c, S); } return c; };
    S.band = function (cfg, rng) { var sn = xh.snapAll(), r = B.apply(D.project(), cfg, rng || { kind: "all" }, {}); xh.commit(sn, "band"); return r; };
    S.clips = function (pt) { var t = B.bandTrack(D.project(), pt); return t ? t.clips.slice().sort(function (x, y) { return x.start - y.start; }) : []; };
    S.notes = function () { var r = {}; PARTS.forEach(function (pt) { r[pt] = S.clips(pt).map(function (c) { return J(c.notes); }); }); return r; };
    S.state = function (pt, i) { return B.clipState(S.clips(pt)[i]); };
    S.strokes = function (c) { var out = [], cur = null; c.notes.forEach(function (n) { if (!cur || n[0] - cur.l > 60) { cur = { a: n[0], l: n[0] }; out.push(cur); } cur.l = n[0]; }); return out; };
    S.grooveClip = function (cid, amt) { D.playp.open(D.project().tracks[0].id, { cid: S.src, mode: "dub" }); var ui = Y.ui(); ui.gvSrc = "c:" + S.src; ui.gvBar = 1; ui.gvBars = 2; ui.gvGrid = "16"; ui.gvAmt = amt; ui.gvT = true; ui.gvA = true; ui.gvCid = cid; return Y.gvApply(host); };
    S.grooveAll = function (amt) { PARTS.forEach(function (pt) { S.clips(pt).forEach(function (c) { S.grooveClip(c.id, amt); }); }); };
    S.energy = function (nm, lvl) { var pl = X.energyPlan(D.project(), S.secId(nm), lvl), sn = xh.snapAll(); X.energyApply(D.project(), pl); xh.commit(sn, "energy"); return pl; };
    S.swap = function (nm, tpl) { var sp = X.sectionSwapPlan(D.project(), S.secId(nm), tpl, 7), sn = xh.snapAll(); if (sp.ok) { X.sectionSwapApply(D.project(), sp); } xh.commit(sn, "swap"); return sp; };
    S.chord = function (edits) { var pl = X.chordPlan(D.project(), edits, "keep"), sn = xh.snapAll(); X.chordApply(D.project(), pl, 0, "maj"); xh.commit(sn, "chord"); return pl; };
    S.band(S.cfg(o.cfg));
    return S;
  }
  // 答えの曲: はじめから変更後の設定 → ノリを 1 回
  function answer(o, after) { var S = song(o); if (after) { after(S); } S.grooveAll(50); return S.notes(); }
  function sameAs(got, ans, parts) { return (parts || PARTS).every(function (pt) { return J(got[pt]) === J(ans[pt]); }); }
  function diffParts(got, ans) { return PARTS.filter(function (pt) { return J(got[pt]) !== J(ans[pt]); }); }
  function bassSabi(c) { c.secs[arguments[1].secId("サビ")] = { sv: 1, p: { bass: { pat: "walking", d: null, sv: null }, drums: { pat: "shuffleDrum", d: null, sv: null }, gtr: { pat: "", d: 2, sv: null }, uke: { pat: "", d: 0, sv: null } } }; }

  var S = song(), X = S.X, B = S.B, Y = S.Y, M = S.M, D = S.D, BAR = S.BAR, PPQ = S.PPQ, E = S.E;
  ok(PARTS.every(function (pt) { return S.clips(pt).length === 2; }), "band: 5 parts × 2 sections (Aメロ / サビ)", PARTS.map(function (pt) { return S.clips(pt).length; }));
  S.grooveAll(50);
  ok(PARTS.every(function (pt) { return S.state(pt, 0) === "groove" && S.state(pt, 1) === "groove"; }), "🌊 50% on every band clip: all 'groove'", PARTS.map(function (pt) { return S.state(pt, 0) + "/" + S.state(pt, 1); }));
  var G0 = S.notes(), j0 = J(D.project());

  // ---------- 1. 🏁 起伏: サビを 1（静か）→ 答え（はじめから サビ 1 → ノリ）と同じ・Aメロは変えない ----------
  var ep = S.energy("サビ", 1), G1 = S.notes(), A1 = answer({}, function (T) { T.energy("サビ", 1); });
  ok(ep.ok && ep.keep.length === 0 && ep.n === 5, "energy plan on サビ: all 5 grooved clips are regenerated (none kept as 'groove')", [ep.n, ep.keep]);
  ok(sameAs(G1, A1), "🏁 サビ → 1: every part = the answer song (energy first, then the groove once)", diffParts(G1, A1));
  ok(PARTS.every(function (pt) { return G1[pt][0] === G0[pt][0]; }), "🏁: Aメロ clips unchanged (byte)");
  ok(PARTS.every(function (pt) { return S.state(pt, 1) === "groove"; }), "🏁: サビ clips are still 'groove'");
  S.energy("サビ", 1); ok(sameAs(S.notes(), A1), "🏁 the same level again: identical (no double groove)");
  S.energy("サビ", 3); var A3 = answer({}, function (T) { T.energy("サビ", 3); });
  ok(sameAs(S.notes(), A3), "🏁 サビ → 3 (normal): = the answer at level 3", diffParts(S.notes(), A3));
  S.xh.undo(); ok(sameAs(S.notes(), A1), "↶: back to level 1 (grooved)"); S.xh.redo(); ok(sameAs(S.notes(), A3), "↷: level 3 again");
  var u = 0; while (J(D.project()) !== j0 && u < 6) { S.xh.undo(); u++; } ok(J(D.project()) === j0, "↶ to the start: byte-identical to the grooved song", u);

  // ---------- 2. 🔁 セクションの差しかえ（ほかのテンプレート）: サビだけ・ノリは 1 回 ----------
  var sw = S.swap("サビ", "jazz"), G2 = S.notes(), A2 = answer({}, function (T) { T.swap("サビ", "jazz"); });
  ok(sw.ok && sw.items.filter(function (z) { return z.plan; }).length >= 3 && !sw.items.some(function (z) { return /ノリ/.test(z.skip || ""); }), "section swap (jazz) on サビ: the grooved drums / bass / piano are swapped (not skipped)", sw.items.map(function (z) { return z.track.name + ":" + (z.plan ? "swap" : z.skip); }));
  ok(sameAs(G2, A2), "🔁 サビ → jazz: = the answer (swap first, then the groove once)", diffParts(G2, A2));
  ok(PARTS.every(function (pt) { return G2[pt][0] === G0[pt][0]; }) && ["drums", "bass", "piano"].every(function (pt) { return S.state(pt, 1) === "groove"; }), "🔁: Aメロ unchanged, swapped サビ clips 'groove'");
  S.xh.undo(); ok(J(D.project()) === j0, "↶: byte-identical to before the swap");

  // ---------- 3. 🎸 バンドの作りなおし（サビだけ・パターンと密度を変える）----------
  var cfg2 = S.cfg(bassSabi), pl3 = B.plan(D.project(), cfg2, { kind: "secs", secs: [S.secId("サビ")] }, {});
  ok(pl3.ok && pl3.items.filter(function (z) { return z.act === "regen"; }).length === 5 && !pl3.items.some(function (z) { return z.act === "keep"; }), "band plan (サビ only): the 5 grooved clips are regenerated, none kept", pl3.items.map(function (z) { return z.part + ":" + z.act; }));
  ok(J(D.project()) === j0, "band plan does not change the song");
  S.band(cfg2, { kind: "secs", secs: [S.secId("サビ")] }); var G3 = S.notes(), A3b = answer({ cfg: bassSabi });
  ok(sameAs(G3, A3b), "🎸 サビ regenerated with new patterns / density: = the answer (made with those settings, groove once)", diffParts(G3, A3b));
  ok(PARTS.every(function (pt) { return G3[pt][0] === G0[pt][0] && S.state(pt, 1) === "groove"; }), "🎸: Aメロ unchanged, サビ 'groove'");
  S.chord({ "2": "ii" }); var A3c = answer({ cfg: bassSabi, chords: { "0": "I", "1": "vi", "2": "ii", "3": "V" } });
  ok(sameAs(S.notes(), A3c), "after the band regeneration, F→Dm in サビ: = the answer (chords follow, groove once)", diffParts(S.notes(), A3c));
  S.xh.undo(); S.xh.undo(); ok(J(D.project()) === j0, "↶ ×2: byte-identical to the grooved song");
  // 部品を OFF → ノリも消えると、先に理由を出す
  var cfgOff = S.cfg(function (c, T) { c.secs[T.secId("サビ")] = { sv: 1, p: { piano: { pat: "", d: -1, sv: null } } }; }), pl4 = B.plan(D.project(), cfgOff, { kind: "secs", secs: [S.secId("サビ")] }, {});
  var pz = pl4.items.filter(function (z) { return z.part === "piano"; })[0];
  ok(pz && pz.act === "del" && /ノリ/.test(pz.why), "band plan with サビ piano OFF: says the groove goes too, before applying", pz && [pz.act, pz.why]);

  // ---------- 4. 位相: 小節だけ作りなおす（サビの 4 小節目だけ）→ 型の 1 小節目は前と同じ小節（サビの頭）----------
  var P4 = song(); P4.grooveAll(50); var sb0 = P4.clips("piano")[1], s3 = J(sb0.notes.filter(function (n) { return n[0] < P4.BAR; }).map(function (n) { return [n[0], n[2], n[3]]; }));
  P4.band(P4.cfg(), { kind: "bars", bar: 4, bars: 1 });
  var pcl = P4.clips("piano"), piece = pcl.filter(function (c) { return c.start === 2 * P4.BAR; })[0], nb = pcl.filter(function (c) { return c.start === 3 * P4.BAR; })[0];
  ok(piece && nb && piece.len === P4.BAR && P4.B.clipState(piece) === "groove" && P4.B.clipState(nb) === "groove", "bars 4 only: the サビ piano is split (bar 3 piece + new bar 4), both 'groove'", pcl.map(function (c) { return c.start / P4.BAR + ":" + P4.B.clipState(c); }));
  ok(piece && J(piece.notes.map(function (n) { return [n[0], n[2], n[3]]; })) === s3, "bar 3 piece: same grooved notes as before (positions, pitches, velocities)");
  var offs = nb ? nb.notes.map(function (n) { return n[0] % E; }).filter(function (x) { return x > 0 && x < 100; }) : [];
  ok(offs.length > 0 && offs.every(function (x) { return x === 15; }), "new bar 4 piano: offbeats +15 (= template bar 2 at 50%) — the template phase stays on the サビ head, not restarted at bar 4 (+30)", offs.slice(0, 6));
  ok(nb && nb.ext.xgen.gvx && nb.ext.xgen.gvx.an === 2, "the groove anchor (template bar 1) is stored as the song bar (サビ head = bar index 2)", nb && nb.ext.xgen.gvx && nb.ext.xgen.gvx.an);
  var unb = P4.clips("uke").filter(function (c) { return c.start === 3 * P4.BAR; })[0], ust = unb ? P4.strokes(unb) : [];
  ok(unb && P4.B.clipState(unb) === "groove" && ust.filter(function (z) { return z.a % E !== 0; }).every(function (z) { return z.a % E === 15; }) && ust.some(function (z) { return z.a % E === 15; }) && P4.Y.perfState(unb) === "ok", "new bar 4 ukulele: offbeat strokes +15 too (same phase), string data valid", ust.map(function (z) { return z.a % E; }).slice(0, 6));

  // ---------- 5. A49 のスイングと（スイング 75・起伏）----------
  var W5 = song({ swing: 75 }); W5.grooveAll(50); W5.energy("サビ", 5); var A5 = answer({ swing: 75 }, function (T) { T.energy("サビ", 5); });
  ok(sameAs(W5.notes(), A5), "swing 75 + groove + 🏁 サビ → 5: = the answer (swing in the base, groove once)", diffParts(W5.notes(), A5));
  var uk5 = W5.clips("uke")[1], st5 = uk5.ext.perf.str, okS = true, cur = null; uk5.notes.forEach(function (n, i) { if (!cur || n[0] - cur.l > 60) { if (cur && cur.k.length && cur.k[0][0] !== 0) { okS = false; } cur = { a: n[0], l: n[0], k: [] }; } cur.k.push([n[0] - cur.a, st5[i]]); cur.l = n[0]; });
  ok(okS && W5.Y.perfState(uk5) === "ok", "swing + energy: ukulele strokes keep their string data (valid perf)");

  // 再発防止（A56・A57 の作りなおし）: スイングのある曲の 🎸 のピアノ・ベース・ドラムで、作りなおすときだけスイングの前の格子を使っていなかった（裏がまちがった格子に当たる）
  var W6 = song({ swing: 75 }); W6.grooveAll(50); W6.chord({ "1": "ii" }); var A6 = answer({ swing: 75, chords: { "0": "I", "1": "ii", "2": "IV", "3": "V" } });
  ok(sameAs(W6.notes(), A6), "swing 75 + groove + Am→Dm: every part = the answer (the regeneration uses the same pre-swing grid as 🌊)", diffParts(W6.notes(), A6));

  // ---------- 6. 手で直したクリップは守る（起伏・差しかえ・🎸）----------
  var Hd = song(); Hd.grooveAll(50); var hp = Hd.clips("piano")[1]; hp.notes[0][3] = 0.2; var hN = J(hp.notes);
  var eh = Hd.energy("サビ", 1);
  ok(eh.keep.indexOf(Hd.B.bandTrack(Hd.D.project(), "piano").name) >= 0 && J(Hd.clips("piano")[1].notes) === hN, "🏁: the hand-edited サビ piano is kept exactly (others follow)", eh.keep);
  var sh = Hd.swap("サビ", "jazz"), shp = sh.items.filter(function (z) { return z.clip.id === hp.id; })[0];
  ok(shp && !shp.plan && J(Hd.clips("piano")[1].notes) === hN, "🔁: the hand-edited piano is skipped", shp && shp.skip);
  var ph = Hd.B.plan(Hd.D.project(), Hd.cfg(bassSabi), { kind: "secs", secs: [Hd.secId("サビ")] }, {}), php = ph.items.filter(function (z) { return z.part === "piano"; })[0];
  ok(php && php.act === "keep", "🎸: the hand-edited piano is kept (with a reason)", php && [php.act, php.why]);

  // ---------- 7. JSON・ZIP の記録・MIDI（起伏のあと）----------
  var U = song(); U.grooveAll(50); U.energy("サビ", 1);
  var js = U.M.clean(JSON.parse(J(U.D.project()))), rt = U.M.parseRecordText(J(U.M.toRecord(U.D.project(), 5)));
  ok(PARTS.every(function (pt) { return U.clips(pt).every(function (c) { var fj = U.M.findClip(js, c.id), fr = rt.ok ? U.M.findClip(rt.project, c.id) : null; return fj && fr && J(fj.clip) === J(c) && J(fr.clip) === J(c) && U.B.clipState(fr.clip) === "groove"; }); }), "after 🏁: JSON and ZIP record round trips keep every clip and its groove ('groove')");
  var mr = U.M.midiExport(U.D.project()), rf = REF.parse(mr.bytes), got = [], want = [], sc = rf.division / U.PPQ;
  rf.tracks.forEach(function (tr) { REF.pairNotes(tr).notes.forEach(function (n) { got.push(n.key + ":" + n.vel + ":" + n.on); }); });
  U.D.project().tracks.forEach(function (t) { t.clips.forEach(function (c) { c.notes.forEach(function (n) { want.push(n[2] + ":" + Math.max(1, Math.min(127, Math.round(n[3] * 127))) + ":" + Math.round((c.start + n[0]) * sc)); }); }); });
  ok(mr.ok && rf.errors.length === 0 && J(got.sort()) === J(want.sort()), "MIDI export after 🏁: every note (pitch, velocity, position)", [got.length, want.length]);

  // ---------- 8. 前の版のデータ（A56・A57 のノリの層 ＝ 基準の小節 an が無い）----------
  var O = song(); O.grooveAll(50); O.D.project().tracks.forEach(function (t) { t.clips.forEach(function (c) { var g = c.ext.xgen && c.ext.xgen.gvx || c.ext.band && c.ext.band.gvx; if (g) { delete g.an; } }); });
  var oj = J(O.D.project()), oc = O.M.clean(JSON.parse(oj));
  ok(J(oc) === J(O.M.clean(JSON.parse(oj))) && O.D.project().tracks.every(function (t) { return t.clips.every(function (c) { var f = O.M.findClip(oc, c.id); return f && J(f.clip) === J(c); }); }), "old groove layers (no anchor): opening adds or changes nothing");
  ok(PARTS.every(function (pt) { return O.state(pt, 0) === "groove"; }), "old groove layers: still 'groove'");
  O.energy("サビ", 1); ok(sameAs(O.notes(), A1), "old groove layers: 🏁 サビ → 1 = the answer (the anchor falls back to the clip head, as before)", diffParts(O.notes(), A1));

  // ---------- 9. 再発防止: 手で直した伴奏を「上書きする」で差しかえると、前の補正の記録（ext.qz）が残って「補正を外す」が新しい音符をずらした ----------
  var Q = song(), qc = Q.clips("bass")[0]; qc.notes[0][3] = 0.3; Q.grooveClip(qc.id, 50);
  ok(Q.B.clipState(Q.clips("bass")[0]) === "edited" && !!Q.Y.qzOf(Q.clips("bass")[0]), "edited bass + 🌊 = record only (A54 rule), 'edited'");
  var qs = Q.X.swapPlan(Q.D.project(), { clip: qc.id, src: "pat", pat: "walking" }), qa = Q.X.swapApply(Q.D.project(), qs, "replace", true), qc2 = Q.clips("bass")[0];
  ok(qa.ok && !Q.Y.qzOf(qc2) && Q.B.clipState(qc2) === "gen", "force-overwrite with a new pattern: the old correction record is gone (nothing stale to 'remove'), 'gen'", Q.Y.qzOf(qc2));
};
