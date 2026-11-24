// §347 A60: 🥁 スイングの量を変えても 🌊 自分のノリを保つ（①作る → ②新しいスイング → ③ノリを 1 回 → ④手直しは守る）
// 期待する音符は「変更後のスイング量ではじめから作って、同じノリを 1 回だけ入れた曲」（答えの曲）と完全に同じか
"use strict";
var H = require("./harness"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("a60");
  var ok = H.ok;
  function J(o) { return JSON.stringify(o); }
  var PARTS = ["drums", "bass", "piano", "gtr", "uke"], PROG = { "0": "I", "1": "vi", "2": "IV", "3": "V" };
  var CH12 = { "0": "I", "1": "vi", "2": "IV", "3": "V", "4": "I", "5": "vi", "6": "IV", "7": "V", "8": "I", "9": "vi", "10": "IV", "11": "V" };

  // 曲: 弾いたウクレレ（ノリの元: 1 小節目の裏 +60・2 小節目の裏 +30）＋ 🎸 バンド 5 パート（フィルなし）・o.swing ＝ はじめのスイング（🥁 の量）
  function song(o) {
    o = o || {};
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, xh = D.xmas.host, PPQ = M.PPQ, BAR = PPQ * 4, E = PPQ / 2; host.autoLat = function () { return 0; };
    var p = M.newProject({ name: "A60", bpm: 120, now: 60 }), uk = M.newTrack(p, "ウクレレ（弾いた）", M.synthInstrument("pluck")), un = [], b, k, s;
    for (b = 0; b < 2; b++) { for (k = 0; k < 8; k++) { var t0 = b * BAR + k * E + (k % 2 ? (b ? 30 : 60) : 0); for (s = 0; s < 4; s++) { un.push([t0 + s * 6, 200, [67, 60, 64, 69][s], k % 2 ? 0.45 : (k % 4 === 0 ? 0.95 : 0.75)]); } } }
    M.newMidiClip(p, uk, 0, BAR * 2, un, "弾いた");
    p.ext = { xmKey: 0, xmMode: "maj", xmChords: JSON.parse(J(o.chords || (o.bars12 ? CH12 : PROG))) }; if (o.swing) { p.ext.xmGroove = o.swing; }
    (o.secs || []).forEach(function (z) { M.addSection(p, { name: z[0], bar: z[1], bars: z[2] }); });
    xh.newSong(p); xh.back(); p = D.project();
    var u0 = p.tracks[0].clips[0]; u0.notes = M.cleanNotes(u0.notes); u0.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: u0.notes.map(function (n) { return [67, 60, 64, 69].indexOf(n[2]); }), raw: [], comp: 0, auto: 0, sig: Y.sigOf(u0.notes) };
    var S = { env: env, W: W, D: D, M: M, X: X, Y: Y, B: B, R: R, host: host, xh: xh, PPQ: PPQ, BAR: BAR, E: E, src: u0.id };
    S.tick = function (bar) { return M.barToTick(D.project(), bar - 1); };
    S.secId = function (nm) { return M.sectionsOf(D.project()).filter(function (z) { return z.name === nm; })[0].id; };
    S.cfg = function () { var c = B.defCfg(); c.fill = false; PARTS.forEach(function (pt) { c.parts[pt].on = true; }); return c; };
    S.band = function (rng) { var sn = xh.snapAll(), r = B.apply(D.project(), S.cfg(), rng || { kind: "all" }, {}); xh.commit(sn, "band"); return r; };
    S.clips = function (pt) { var t = B.bandTrack(D.project(), pt); return t ? t.clips.slice().sort(function (x, y) { return x.start - y.start; }) : []; };
    S.clipAt = function (pt, bar) { return S.clips(pt).filter(function (c) { return c.start === S.tick(bar); })[0]; };
    S.notes = function () { var r = {}; PARTS.forEach(function (pt) { r[pt] = S.clips(pt).map(function (c) { return [c.start / BAR, J(c.notes)]; }); }); return r; };
    S.groove = function (cid, g) { D.playp.open(D.project().tracks[0].id, { cid: S.src, mode: "dub" }); var ui = Y.ui(); ui.gvSrc = "c:" + S.src; ui.gvBar = g.bar || 1; ui.gvBars = g.bars || 2; ui.gvGrid = "16"; ui.gvAmt = g.amt; ui.gvT = g.t !== false; ui.gvA = g.a !== false; ui.gvCid = cid; return Y.gvApply(host); };
    S.grooveAll = function (g, parts) { (parts || PARTS).forEach(function (pt) { S.clips(pt).forEach(function (c) { S.groove(c.id, g); }); }); };
    S.grooveAt = function (bar, g) { PARTS.forEach(function (pt) { var c = S.clipAt(pt, bar); if (c) { S.groove(c.id, g); } }); };
    S.swing = function (amt) { var pl = X.groovePlan(D.project(), { amt: amt }), sn = xh.snapAll(); if (pl.ok) { X.grooveApply(D.project(), pl); } xh.commit(sn, "swing"); return pl; };
    S.chord = function (edits) { var pl = X.chordPlan(D.project(), edits, "keep"), sn = xh.snapAll(); X.chordApply(D.project(), pl, 0, "maj"); xh.commit(sn, "chord"); return pl; };
    S.energy = function (nm, lvl) { var pl = X.energyPlan(D.project(), S.secId(nm), lvl), sn = xh.snapAll(); X.energyApply(D.project(), pl); xh.commit(sn, "energy"); return pl; };
    S.band(); if (o.bars12) { S.band({ kind: "bars", bar: 1, bars: 4 }); S.band({ kind: "bars", bar: 5, bars: 4 }); }
    return S;
  }
  // 答えの曲: はじめから変更後のスイング（ほかの設定も）→ 同じノリを 1 回
  function answer(o, g, after) { var S = song(o); if (after) { after(S); } if (g) { S.grooveAll(g); } return S.notes(); }
  function diffParts(got, ans) { return PARTS.filter(function (pt) { return J(got[pt]) !== J(ans[pt]); }); }
  var G50 = { amt: 50 };

  // ---------- 1. スイング 0 → 75 → 100 → 40 → 0（ノリ 50%）----------
  var S = song(), X = S.X, B = S.B, Y = S.Y, M = S.M, D = S.D, E = S.E, PPQ = S.PPQ;
  S.grooveAll(G50); var G0 = S.notes(), j0 = J(D.project());
  ok(PARTS.every(function (pt) { return B.clipState(S.clips(pt)[0]) === "groove"; }), "C→Am→F→G band, 🌊 50% on all 5 parts: 'groove'");
  var pl = X.groovePlan(D.project(), { amt: 75 }), gi = pl.items.filter(function (z) { return z.clip && PARTS.some(function (pt) { return S.clips(pt)[0] === z.clip; }); });
  ok(pl.ok && gi.length === 5 && gi.every(function (z) { return z.act === "regen"; }), "swing plan (0 → 75): the 5 grooved clips are regenerated (not kept)", gi.map(function (z) { return z.act + ":" + (z.why || ""); }));
  ok(J(D.project()) === j0, "swing plan does not change the song");
  [75, 100, 40].forEach(function (sw) {
    S.swing(sw); var A = answer({ swing: sw }, G50);
    ok(diffParts(S.notes(), A).length === 0, "swing → " + sw + ": every part = the answer (made with swing " + sw + ", groove 50% once)", diffParts(S.notes(), A));
  });
  ok(PARTS.every(function (pt) { return B.clipState(S.clips(pt)[0]) === "groove"; }), "after 3 swing changes: still 'groove'");
  S.swing(0); ok(J(S.notes()) === J(G0), "swing back to 0: exactly the first grooved notes (no drift, no double correction)");
  S.xh.undo(); ok(diffParts(S.notes(), answer({ swing: 40 }, G50)).length === 0, "↶: back to swing 40 (grooved)"); S.xh.redo(); ok(J(S.notes()) === J(G0), "↷: swing 0 again");
  var u = 0; while (J(D.project()) !== j0 && u < 8) { S.xh.undo(); u++; } ok(J(D.project()) === j0, "↶ to the start: byte-identical", u);
  // スイング 50 相当（はじめから 50 の曲 → 75 に）
  var S50 = song({ swing: 50 }); S50.grooveAll(G50); S50.swing(75);
  ok(diffParts(S50.notes(), answer({ swing: 75 }, G50)).length === 0, "swing 50 → 75: = the answer");

  // ---------- 2. ノリの量 25・75・100％ ----------
  [25, 75, 100].forEach(function (a) {
    var T = song(); T.grooveAll({ amt: a }); T.swing(75);
    ok(diffParts(T.notes(), answer({ swing: 75 }, { amt: a })).length === 0, "groove " + a + "%, swing 0 → 75: = the answer", diffParts(T.notes(), answer({ swing: 75 }, { amt: a })));
  });
  // タイミングだけ・アクセントだけ
  var Tt = song(); Tt.grooveAll({ amt: 75, a: false }); Tt.swing(100);
  ok(diffParts(Tt.notes(), answer({ swing: 100 }, { amt: 75, a: false })).length === 0, "timing-only groove, swing → 100: = the answer");

  // ---------- 3. 計算の順序（スイングに足さない）: 100% ＝ 自分のノリの位置・50% ＝ まんなか ----------
  var P3 = song({ swing: 75 }); P3.grooveAll({ amt: 100 });
  var off = function (c) { return c.notes.map(function (n) { return n[0] % (2 * E); }).filter(function (x) { return x >= E && x < E + 200; }); };
  ok(["piano", "drums"].every(function (pt) { var o = off(P3.clips(pt)[0]); return o.length > 0 && o.every(function (x) { return x === E + 60 || x === E + 30; }); }), "swing 75 + groove 100%: piano AND drums offbeats on the played groove (+60 / +30), not swing + groove (drums swing to 3:1 = 720)", ["piano", "drums"].map(function (pt) { return off(P3.clips(pt)[0]).slice(0, 6); }));
  var P4 = song({ swing: 75 }); P4.grooveAll({ amt: 50 });
  ok(off(P4.clips("piano")[0]).length > 0 && off(P4.clips("piano")[0]).every(function (x) { return x === E + 90 || x === E + 75; }), "swing 75 + groove 50%: piano offbeats halfway between the swing (+120) and the groove (+60 / +30)", off(P4.clips("piano")[0]).slice(0, 6));
  ok(off(P4.clips("drums")[0]).length > 0 && off(P4.clips("drums")[0]).every(function (x) { return x === E + 150 || x === E + 135; }), "swing 75 + groove 50%: drums offbeats halfway between the 3:1 swing (+240) and the groove (+60 / +30)", off(P4.clips("drums")[0]).slice(0, 6));

  // ---------- 4. ストロークの中（ギター・ウクレレ）----------
  ok(["gtr", "uke"].every(function (pt) { var c = S.clips(pt)[0]; return S.Y.perfState(c) === "ok"; }), "strokes: string data valid after the swing changes");
  var T4 = song(); T4.grooveAll(G50); T4.swing(100);
  ok(["gtr", "uke"].every(function (pt) { var c = T4.clips(pt)[0], st = c.ext.perf.str, cur = null, good = true; c.notes.forEach(function (n, i) { if (!cur || n[0] - cur.l > 60) { cur = { a: n[0], l: n[0], s: [] }; } cur.s.push(st[i]); cur.l = n[0]; if (cur.s.length > 1 && cur.s[cur.s.length - 1] === cur.s[cur.s.length - 2]) { good = false; } }); return good; }), "strokes after swing 100: every stroke keeps its strings in order (no string twice in a stroke)");

  // ---------- 5. 3 つのノリ（A59）＋ スイングの変更 ----------
  var GA = { bar: 1, bars: 2, amt: 50 }, GB = { bar: 2, bars: 1, amt: 100 }, GC = { bar: 1, bars: 1, amt: 25, t: false };
  var T5 = song({ bars12: true }); T5.grooveAt(1, GA); T5.grooveAt(5, GB); PARTS.forEach(function (pt) { if (pt !== "piano") { var c = T5.clipAt(pt, 9); T5.groove(c.id, GC); } });
  T5.swing(75); var A5 = (function () { var Q = song({ bars12: true, swing: 75 }); Q.grooveAt(1, GA); Q.grooveAt(5, GB); PARTS.forEach(function (pt) { if (pt !== "piano") { Q.groove(Q.clipAt(pt, 9).id, GC); } }); return Q.notes(); })();
  ok(diffParts(T5.notes(), A5).length === 0, "grooves A / B / C (bars 1-4 / 5-8 / 9-12) + swing 0 → 75: = the answer (each keeps its own)", diffParts(T5.notes(), A5));
  var gk = function (c) { var g = (c.ext.band.kind === "strum" ? c.ext.band.gvx : c.ext.xgen.gvx) || {}; return [g.amt, g.an]; };
  ok(J(T5.clips("bass").map(gk)) === J([[50, 0], [100, 4], [25, 8]]) && B.clipState(T5.clipAt("piano", 9)) === "gen", "each piece keeps its groove and anchor (50/0, 100/4, 25/8); the ungrooved piano bars 9-12 stays without a groove ('gen')");

  // ---------- 6. コード・起伏との組み合わせ ----------
  var CH2 = { "0": "I", "1": "ii", "2": "IV", "3": "V" };
  var T6 = song(); T6.grooveAll(G50); T6.swing(75); T6.chord({ "1": "ii" });
  ok(diffParts(T6.notes(), answer({ swing: 75, chords: CH2 }, G50)).length === 0, "swing 75 then Am→Dm: = the answer");
  var T7 = song(); T7.grooveAll(G50); T7.chord({ "1": "ii" }); T7.swing(75);
  ok(diffParts(T7.notes(), answer({ swing: 75, chords: CH2 }, G50)).length === 0, "Am→Dm then swing 75: = the answer (order does not matter)");
  var SEC = [["Aメロ", 1, 2], ["サビ", 3, 2]];
  var T8 = song({ secs: SEC }); T8.grooveAll(G50); T8.energy("サビ", 1); T8.swing(75);
  ok(diffParts(T8.notes(), answer({ secs: SEC, swing: 75 }, G50, function (Q) { Q.energy("サビ", 1); })).length === 0, "🏁 サビ → 1 then swing 75: = the answer");
  var T9 = song({ secs: SEC }); T9.grooveAll(G50); T9.swing(75); T9.energy("サビ", 1);
  ok(diffParts(T9.notes(), answer({ secs: SEC, swing: 75 }, G50, function (Q) { Q.energy("サビ", 1); })).length === 0, "swing 75 then 🏁 サビ → 1: = the answer");
  // 何度も変えても同じ
  var T10 = song(); T10.grooveAll(G50); T10.swing(75); T10.swing(40); T10.swing(100); T10.swing(75);
  ok(diffParts(T10.notes(), answer({ swing: 75 }, G50)).length === 0, "0 → 75 → 40 → 100 → 75: = the answer at 75 (reproducible)");

  // ---------- 7. 手で直したクリップ・ノリを外す ----------
  var T11 = song(); T11.grooveAll(G50); var hp = T11.clips("piano")[0]; hp.notes[0][3] = 0.2; var hN = J(hp.notes);
  var p11 = T11.swing(75), i11 = p11.items.filter(function (z) { return z.clip === T11.clips("piano")[0]; })[0];
  ok(i11 && i11.act === "keep" && J(T11.clips("piano")[0].notes) === hN, "swing change: the hand-edited piano is kept exactly (reason)", i11 && [i11.act, i11.why]);
  ok(diffParts(T11.notes(), answer({ swing: 75 }, G50)).filter(function (pt) { return pt !== "piano"; }).length === 0, "…the other parts follow (= the answer)");
  var rm = Y.qzRemove ? T11.Y.qzRemove(T11.host, T11.clips("piano")[0].id, { sel: null }) : null, pc = T11.clips("piano")[0];
  ok(rm && rm.ok && pc.notes.some(function (n) { return n[3] === 0.2; }) && B.clipState(pc) === "edited", "remove the groove after the hand edit: the edit stays, 'edited'");
  var T12 = song(); T12.grooveAll(G50); T12.swing(75); var rb = T12.Y.qzRemove(T12.host, T12.clips("bass")[0].id, { sel: null });
  ok(rb.ok && J(T12.clips("bass")[0].notes) === J(JSON.parse(answer({ swing: 75 }).bass[0][1])) && B.clipState(T12.clips("bass")[0]) === "gen", "remove the groove after the swing change: the bass = generated with swing 75 (no groove), 'gen'");

  // ---------- 8. JSON・ZIP の記録・MIDI ----------
  var U = song(); U.grooveAll(G50); U.swing(75);
  var js = U.M.clean(JSON.parse(J(U.D.project()))), rt = U.M.parseRecordText(J(U.M.toRecord(U.D.project(), 5)));
  ok(PARTS.every(function (pt) { return U.clips(pt).every(function (c) { var fj = U.M.findClip(js, c.id), fr = rt.ok ? U.M.findClip(rt.project, c.id) : null; return fj && fr && J(fj.clip) === J(c) && J(fr.clip) === J(c) && U.B.clipState(fr.clip) === "groove"; }); }), "after the swing change: JSON and ZIP record round trips keep every clip ('groove')");
  U.xh.newSong(js); U.xh.back(); U.swing(40); ok(diffParts(U.notes(), answer({ swing: 40 }, G50)).length === 0, "after loading the saved JSON: swing → 40 = the answer");
  var mr = U.M.midiExport(U.D.project()), rf = REF.parse(mr.bytes), got = [], want = [], sc = rf.division / U.PPQ;
  rf.tracks.forEach(function (tr) { REF.pairNotes(tr).notes.forEach(function (n) { got.push(n.key + ":" + n.vel + ":" + n.on); }); });
  U.D.project().tracks.forEach(function (t) { t.clips.forEach(function (c) { c.notes.forEach(function (n) { want.push(n[2] + ":" + Math.max(1, Math.min(127, Math.round(n[3] * 127))) + ":" + Math.round((c.start + n[0]) * sc)); }); }); });
  ok(mr.ok && rf.errors.length === 0 && J(got.sort()) === J(want.sort()), "MIDI export after the swing change: every note (pitch, velocity, position)", [got.length, want.length]);

  // ---------- 9. 前の版のデータ・こわれたノリの層 ----------
  var O = song(); O.grooveAll(G50); O.D.project().tracks.forEach(function (t) { t.clips.forEach(function (c) { var g = c.ext.xgen && c.ext.xgen.gvx || c.ext.band && c.ext.band.gvx; if (g) { delete g.an; } }); });
  var oj = J(O.D.project()), oc = O.M.clean(JSON.parse(oj));
  ok(O.D.project().tracks.every(function (t) { return t.clips.every(function (c) { var f = O.M.findClip(oc, c.id); return f && J(f.clip) === J(c); }); }), "old groove layers (no anchor): opening changes nothing");
  O.swing(75); ok(diffParts(O.notes(), answer({ swing: 75 }, G50)).length === 0, "old groove layers: swing → 75 = the answer");
  var Q = song(); Q.grooveAll(G50); var qb = Q.clips("bass")[0]; qb.ext.xgen.gvx.gv = null; var qbn = J(qb.notes);
  var pq = Q.swing(75), iq = pq.items.filter(function (z) { return z.clip === Q.clips("bass")[0]; })[0];
  ok(iq && iq.act !== "regen" && typeof iq.why === "string" && iq.why.length > 0 && J(Q.clips("bass")[0].notes) === qbn, "broken groove layer (no template): the bass is not regenerated, a reason, notes unchanged", iq && [iq.act, iq.why]);
  ok(diffParts(Q.notes(), answer({ swing: 75 }, G50)).filter(function (pt) { return pt !== "bass"; }).length === 0, "…the other parts follow the new swing");
};
