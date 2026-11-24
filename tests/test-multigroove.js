// §347 A59: ちがうノリのクリップがいくつもかかる所の 🎸 バンドの作りなおし（ノリを 1 つにまとめない・境目でクリップを分けたまま・位相 an を引きつぐ）
// 期待する音符は「はじめから変更後の設定で作り、同じ境目で分け、それぞれにノリを 1 回だけ入れた曲」（答えの曲）とくらべる
"use strict";
var H = require("./harness"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("a59");
  var ok = H.ok;
  function J(o) { return JSON.stringify(o); }
  var PARTS = ["drums", "bass", "piano", "gtr", "uke"];
  var CH12 = { "0": "I", "1": "vi", "2": "IV", "3": "V", "4": "I", "5": "vi", "6": "IV", "7": "V", "8": "I", "9": "vi", "10": "IV", "11": "V" };
  // ノリ A・B・C（型・量・タイミング／アクセントがちがう）
  var GA = { bar: 1, bars: 2, amt: 50, t: true, a: true }, GB = { bar: 2, bars: 1, amt: 100, t: true, a: true }, GC = { bar: 1, bars: 1, amt: 25, t: false, a: true };

  // 曲（12 小節）: 弾いたウクレレ（ノリの元: 1 小節目の裏 +60・2 小節目の裏 +30）＋ 🎸 バンド 5 パート（フィルなし）
  //   o.secs ＝ セクション [[名前, 小節, 小節数]]・o.split ＝ 最初に小節の範囲ごとに作る（[[小節, 小節数]]）・o.tempo ＝ [小節, BPM]・o.meter ＝ [小節, 拍子]・o.swing
  function song(o) {
    o = o || {};
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, xh = D.xmas.host, PPQ = M.PPQ, BAR = PPQ * 4, E = PPQ / 2; host.autoLat = function () { return 0; };
    var p = M.newProject({ name: "A59", bpm: 120, now: 59 }), uk = M.newTrack(p, "ウクレレ（弾いた）", M.synthInstrument("pluck")), un = [], b, k, s;
    for (b = 0; b < 2; b++) { for (k = 0; k < 8; k++) { var t0 = b * BAR + k * E + (k % 2 ? (b ? 30 : 60) : 0); for (s = 0; s < 4; s++) { un.push([t0 + s * 6, 200, [67, 60, 64, 69][s], k % 2 ? 0.45 : (k % 4 === 0 ? 0.95 : 0.75)]); } } }
    M.newMidiClip(p, uk, 0, BAR * 2, un, "弾いた");
    if (o.tempo) { p.tempo.points.push({ tick: BAR * (o.tempo[0] - 1), bpm: o.tempo[1] }); }
    if (o.meter) { p.tempo.meters.push({ tick: M.barToTick(p, o.meter[0] - 1), num: o.meter[1], den: 4 }); }
    p.ext = { xmKey: 0, xmMode: "maj", xmChords: JSON.parse(J(o.chords || CH12)) }; if (o.swing) { p.ext.xmGroove = o.swing; }
    (o.secs || []).forEach(function (z) { M.addSection(p, { name: z[0], bar: z[1], bars: z[2] }); });
    xh.newSong(p); xh.back(); p = D.project();
    var u0 = p.tracks[0].clips[0]; u0.notes = M.cleanNotes(u0.notes); u0.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: u0.notes.map(function (n) { return [67, 60, 64, 69].indexOf(n[2]); }), raw: [], comp: 0, auto: 0, sig: Y.sigOf(u0.notes) };
    var S = { env: env, W: W, D: D, M: M, X: X, Y: Y, B: B, R: R, host: host, xh: xh, PPQ: PPQ, BAR: BAR, E: E, src: u0.id };
    S.tick = function (bar) { return M.barToTick(D.project(), bar - 1); };
    S.secId = function (nm) { return M.sectionsOf(D.project()).filter(function (z) { return z.name === nm; })[0].id; };
    S.cfg = function (mod) { var c = B.defCfg(); c.fill = false; PARTS.forEach(function (pt) { c.parts[pt].on = true; }); if (mod) { mod(c, S); } return c; };
    S.band = function (cfg, rng) { var sn = xh.snapAll(), r = B.apply(D.project(), cfg, rng || { kind: "all" }, {}); xh.commit(sn, "band"); return r; };
    S.clips = function (pt) { var t = B.bandTrack(D.project(), pt); return t ? t.clips.slice().sort(function (x, y) { return x.start - y.start; }) : []; };
    S.clipAt = function (pt, bar) { return S.clips(pt).filter(function (c) { return c.start === S.tick(bar); })[0]; };
    S.notes = function () { var r = {}; PARTS.forEach(function (pt) { r[pt] = S.clips(pt).map(function (c) { return [c.start / BAR, c.len / BAR, J(c.notes)]; }); }); return r; };
    S.groove = function (cid, g) { D.playp.open(D.project().tracks[0].id, { cid: S.src, mode: "dub" }); var ui = Y.ui(); ui.gvSrc = "c:" + S.src; ui.gvBar = g.bar; ui.gvBars = g.bars; ui.gvGrid = "16"; ui.gvAmt = g.amt; ui.gvT = g.t; ui.gvA = g.a; ui.gvCid = cid; return Y.gvApply(host); };
    S.grooveAt = function (bar, g) { PARTS.forEach(function (pt) { var c = S.clipAt(pt, bar); if (c) { S.groove(c.id, g); } }); };
    S.split = function (bar) { PARTS.forEach(function (pt) { var t = B.bandTrack(D.project(), pt), c = S.clips(pt).filter(function (z) { return z.start < S.tick(bar) && z.start + z.len > S.tick(bar); })[0]; if (c && B.splitClip) { B.splitClip(D.project(), t, c, S.tick(bar)); } }); };
    S.pcs = function (c, bar) { var o = {}; c.notes.filter(function (n) { return c.start + n[0] >= S.tick(bar) && c.start + n[0] < S.tick(bar + 1); }).forEach(function (n) { o[n[2] % 12] = 1; }); return Object.keys(o).map(Number).sort(function (x, y) { return x - y; }).join(","); };
    S.chord = function (edits) { var pl = X.chordPlan(D.project(), edits, "keep"), sn = xh.snapAll(); X.chordApply(D.project(), pl, 0, "maj"); xh.commit(sn, "chord"); return pl; };
    S.band(S.cfg(o.cfg), null);
    return S;
  }
  // 区切ってある曲: はじめに 1〜4・5〜8・9〜12 を別々に作る（ブロックは 1〜8・9〜12 なので、作りなおすと 1〜8 に A と B の 2 つのノリがかかる）
  function split3(o) { o = o || {}; var S = song(o); S.band(S.cfg(o.cfg), { kind: "bars", bar: 1, bars: 4 }); S.band(S.cfg(o.cfg), { kind: "bars", bar: 5, bars: 4 }); return S; }
  function newPat(c) { c.parts.bass.pat = "walking"; c.parts.drums.pat = "shuffleDrum"; c.parts.gtr.dens = 2; c.parts.uke.dens = 0; c.parts.piano.dens = 2; }
  // 答え: 変更後の設定ではじめから作る → 同じ境目で分ける → それぞれにノリを 1 回
  function answer(o, cuts, gs) { var S = song(o); (cuts || []).forEach(function (bar) { S.split(bar); }); Object.keys(gs).forEach(function (bar) { S.grooveAt(Number(bar), gs[bar]); }); return S.notes(); }
  function diffParts(got, ans) { return PARTS.filter(function (pt) { return J(got[pt]) !== J(ans[pt]); }); }

  // ---------- 1. 1 つのブロックに ノリ A・B（ちがう型・量・タイミング／アクセント）→ 全体を作りなおす ----------
  var S = split3(), B = S.B, M = S.M, D = S.D, BAR = S.BAR;
  ok(PARTS.every(function (pt) { return S.clips(pt).length === 3; }), "setup: each part has 3 clips (bars 1-4, 5-8, 9-12)", PARTS.map(function (pt) { return S.clips(pt).length; }));
  S.grooveAt(1, GA); S.grooveAt(5, GB); S.grooveAt(9, GC);
  ok(PARTS.every(function (pt) { return S.clips(pt).every(function (c) { return B.clipState(c) === "groove"; }); }), "grooves A / B / C on bars 1-4 / 5-8 / 9-12: all 'groove'");
  var j0 = J(D.project()), cfg2 = S.cfg(newPat), pl = B.plan(D.project(), cfg2, { kind: "all" }, {});
  ok(J(D.project()) === j0, "plan (all, new patterns) does not change the song");
  var it18 = pl.items.filter(function (z) { return z.blk.b0 === 0; });
  ok(it18.length === 5 && it18.every(function (z) { return z.act === "regen" && /ノリ.*2/.test(z.why); }), "plan: block bars 1-8 regenerated with the 2 grooves kept separately (reason)", it18.map(function (z) { return z.part + ":" + z.act + ":" + z.why; }));
  S.band(cfg2); var G1 = S.notes(), A1 = answer({ cfg: newPat }, [5], { 1: GA, 5: GB, 9: GC });
  ok(PARTS.every(function (pt) { return J(S.clips(pt).map(function (c) { return [c.start / BAR, c.len / BAR]; })) === "[[0,4],[4,4],[8,4]]"; }), "after: clips stay split at the groove boundary (1-4 / 5-8 / 9-12)", PARTS.map(function (pt) { return J(S.clips(pt).map(function (c) { return c.start / BAR; })); }));
  ok(diffParts(G1, A1).length === 0, "after: every part = the answer (new settings, split at bar 5, A / B / C once each)", diffParts(G1, A1));
  ok(PARTS.every(function (pt) { return S.clips(pt).every(function (c) { return B.clipState(c) === "groove"; }); }), "after: every piece is 'groove' (no groove dropped, none merged)");
  var gk = function (c) { var g = (c.ext.band.kind === "strum" ? c.ext.band.gvx : c.ext.xgen.gvx) || {}; return [g.amt, g.t, g.a, g.an, g.gv && g.gv.bars]; };
  ok(PARTS.every(function (pt) { var cs = S.clips(pt); return J(gk(cs[0])) === J([50, 1, 1, 0, 2]) && J(gk(cs[1])) === J([100, 1, 1, 4, 1]) && J(gk(cs[2])) === J([25, 0, 1, 8, 1]); }), "each piece keeps its own groove (amount, timing / accent, template, anchor bar 0 / 4 / 8)", S.clips("bass").map(gk));
  ok(PARTS.every(function (pt) { return S.clips(pt).every(function (c) { return c.notes.every(function (n) { return n[0] >= 0 && n[0] + Math.max(0, n[1]) <= c.len; }); }); }), "no note crosses a clip edge (notes over the boundary end at it)");
  // ストロークの中（ウクレレ・ギター）: 弦の時間差・順は、作ったままのストロークと同じ
  var Sb = song({ cfg: newPat }), base = {}; ["gtr", "uke"].forEach(function (pt) { base[pt] = Sb.clips(pt).map(function (c) { return c.notes; }); });
  function shapes(cs) { var out = []; cs.forEach(function (c) { var st = c.ext.perf.str, cur = null; c.notes.forEach(function (n, i) { if (!cur || n[0] - cur.l > 60) { cur = { a: n[0], l: n[0], k: [] }; out.push(cur); } cur.k.push((n[0] - cur.a) + "/" + st[i]); cur.l = n[0]; }); }); return out.map(function (z) { return z.k.join(","); }); }
  ok(["gtr", "uke"].every(function (pt) { var sh = shapes(S.clips(pt)); return sh.length > 0 && sh.every(function (x) { return /^0\//.test(x); }) && S.clips(pt).every(function (c) { return S.Y.perfState(c) === "ok"; }); }), "strokes: every stroke starts with its first string at 0 and keeps its string data (valid perf)");
  // ↶ ↷
  var j1 = J(D.project()); S.xh.undo(); ok(J(D.project()) === j0, "↶: byte-identical to before the regeneration"); S.xh.redo(); ok(J(D.project()) === j1, "↷: byte-identical to the result");
  // コードを変える → それぞれのノリのままついてくる
  S.chord({ "5": "ii" }); var AC = song({ cfg: newPat }); AC.split(5); AC.chord({ "5": "ii" }); AC.grooveAt(1, GA); AC.grooveAt(5, GB); AC.grooveAt(9, GC);
  ok(diffParts(S.notes(), AC.notes()).length === 0 && S.pcs(S.clipAt("piano", 5), 6) === "2,5,9", "then Am→Dm in bar 6: each piece regenerates on its own (A6) with its own groove once (= split → chord change → grooves) and bar 6 is D F A", diffParts(S.notes(), AC.notes()));
  S.xh.undo();

  // ---------- 2. セクションごとにちがうノリ・ちがう量（Aメロ 25% ／ Bメロ 75% ／ サビ 50%）----------
  var SEC = [["Aメロ", 1, 4], ["Bメロ", 5, 4], ["サビ", 9, 4]], GA2 = { bar: 1, bars: 2, amt: 25, t: true, a: true }, GB2 = { bar: 1, bars: 2, amt: 75, t: true, a: true };
  var T2 = song({ secs: SEC }); T2.grooveAt(1, GA2); T2.grooveAt(5, GB2); T2.grooveAt(9, GC); var g20 = T2.notes();
  T2.band(T2.cfg(newPat)); ok(diffParts(T2.notes(), answer({ secs: SEC, cfg: newPat }, [], { 1: GA2, 5: GB2, 9: GC })).length === 0, "3 sections with different grooves / amounts, regenerate all: = the answer (each section keeps its groove)");
  T2.xh.undo();
  T2.band(T2.cfg(function (c, Q) { c.secs[Q.secId("Bメロ")] = { sv: 1, p: { bass: { pat: "walking", d: null, sv: null }, gtr: { pat: "", d: 2, sv: null } } }; }), { kind: "secs", secs: [T2.secId("Bメロ")] });
  var g21 = T2.notes(), ansB = answer({ secs: SEC, cfg: function (c, Q) { c.secs[Q.secId("Bメロ")] = { sv: 1, p: { bass: { pat: "walking", d: null, sv: null }, gtr: { pat: "", d: 2, sv: null } } }; } }, [], { 1: GA2, 5: GB2, 9: GC });
  ok(diffParts(g21, ansB).length === 0 && PARTS.every(function (pt) { return J(g21[pt][0]) === J(g20[pt][0]) && J(g21[pt][2]) === J(g20[pt][2]); }), "only the middle section (Bメロ) regenerated: = the answer, Aメロ and サビ byte-identical");

  // ---------- 3. 1 つのセクションの中にノリが 2 つ（小節だけ作りなおして分けた・別のノリを入れた）----------
  var T3 = song({ secs: [["A", 1, 8], ["B", 9, 4]] }); T3.split(5); T3.grooveAt(1, GA); T3.grooveAt(5, GB); var t3b = J(PARTS.map(function (pt) { return T3.clipAt(pt, 9).notes; }));
  T3.band(T3.cfg(newPat), { kind: "secs", secs: [T3.secId("A")] });
  var a3 = answer({ secs: [["A", 1, 8], ["B", 9, 4]], cfg: newPat }, [5], { 1: GA, 5: GB }), g3 = T3.notes();
  ok(PARTS.every(function (pt) { return J(g3[pt].slice(0, 2)) === J(a3[pt].slice(0, 2)); }) && J(PARTS.map(function (pt) { return T3.clipAt(pt, 9).notes; })) === t3b, "section A (bars 1-8) with grooves A and B inside: regenerated, still split at bar 5, = the answer; section B untouched");

  // ---------- 4. ノリのある所と無い所 ----------
  var T4 = split3(); T4.grooveAt(1, GA); T4.band(T4.cfg(newPat));
  ok(diffParts(T4.notes(), answer({ cfg: newPat }, [5], { 1: GA })).length === 0 && PARTS.every(function (pt) { return B.clipState(T4.clipAt(pt, 5)) === "gen"; }), "groove only on bars 1-4: after regeneration bars 1-4 grooved, bars 5-8 stay without groove ('gen') — the groove is not spread");

  // ---------- 5. スイング 75 ・ テンポの変更 ----------
  var T5 = split3({ swing: 75 }); T5.grooveAt(1, GA); T5.grooveAt(5, GB); T5.band(T5.cfg(newPat));
  ok(diffParts(T5.notes(), answer({ swing: 75, cfg: newPat }, [5], { 1: GA, 5: GB })).length === 0, "swing 75 (A49 first, then each groove once): = the answer", diffParts(T5.notes(), answer({ swing: 75, cfg: newPat }, [5], { 1: GA, 5: GB })));
  var T6 = split3({ tempo: [5, 90] }); T6.grooveAt(1, GA); T6.grooveAt(5, GB); T6.band(T6.cfg(newPat));
  ok(diffParts(T6.notes(), answer({ tempo: [5, 90], cfg: newPat }, [5], { 1: GA, 5: GB })).length === 0, "tempo change at bar 5 (120 → 90): = the answer");
  // 拍子の変更（9 小節目から 3/4）: 4/4 のノリは 3/4 には入らない・ほかはそのまま
  var T7 = split3({ meter: [9, 3] }); T7.grooveAt(1, GA); T7.grooveAt(5, GB); var c7 = T7.clipAt("bass", 9);
  T7.band(T7.cfg(newPat));
  ok(diffParts(T7.notes(), answer({ meter: [9, 3], cfg: newPat }, [5], { 1: GA, 5: GB })).length === 0, "meter change at bar 9 (3/4): bars 1-8 keep A / B, = the answer", c7 && B.clipState(c7));

  // ---------- 6. 手で直したクリップ ----------
  var T8 = split3(); T8.grooveAt(1, GA); T8.grooveAt(5, GB); var hp = T8.clipAt("piano", 5); hp.notes[0][3] = 0.2; var hpn = J(T8.clips("piano").map(function (c) { return c.notes; }));
  var p8 = T8.B.plan(T8.D.project(), T8.cfg(newPat), { kind: "all" }, {}), i8 = p8.items.filter(function (z) { return z.part === "piano" && z.blk.b0 === 0; })[0];
  T8.band(T8.cfg(newPat));
  ok(i8 && i8.act === "keep" && J(T8.clips("piano").slice(0, 2).map(function (c) { return c.notes; })) === J(JSON.parse(hpn).slice(0, 2)), "a hand-edited piano clip in the block: the piano bars 1-8 are kept (with a reason), others regenerate", i8 && [i8.act, i8.why]);

  // ---------- 7. 対応が決められない（ノリの境目が小節の途中）→ 元のまま・理由 ----------
  var T9 = split3(); T9.grooveAt(1, GA); var mid = T9.tick(5) + T9.PPQ * 2; PARTS.forEach(function (pt) { var t = B.bandTrack(T9.D.project(), pt), c = T9.clipAt(pt, 5); if (c && B.splitClip) { B.splitClip(T9.D.project(), t, c, mid); } var c2 = T9.clips(pt).filter(function (z) { return z.start === mid; })[0]; if (c2) { T9.groove(c2.id, GB); } });
  var j9 = J(T9.D.project()), p9 = T9.B.plan(T9.D.project(), T9.cfg(newPat), { kind: "all" }, {}), i9 = p9.items.filter(function (z) { return z.blk.b0 === 0; });
  T9.band(T9.cfg(newPat)); var after9 = J(T9.D.project().tracks.filter(function (t) { return t.ext && t.ext.band; }).map(function (t) { return t.clips.filter(function (c) { return c.start < T9.tick(9); }); }));
  ok(i9.length === 5 && i9.every(function (z) { return z.act === "keep" && /小節の途中/.test(z.why); }) && after9 === J(JSON.parse(j9).tracks.filter(function (t) { return t.ext && t.ext.band; }).map(function (t) { return t.clips.filter(function (c) { return c.start < T9.tick(9); }); })), "groove boundary in the middle of a bar: bars 1-8 kept as they are (not the first groove for everything), with a reason", i9.map(function (z) { return z.act + ":" + z.why; }));

  // ---------- 8. クリップの上限（1 トラック 256 個）→ 分けられないので元のまま・理由 ----------
  var T10 = split3(); T10.grooveAt(1, GA); T10.grooveAt(5, GB); var bt = B.bandTrack(T10.D.project(), "bass"), q; T10.M.deleteClip(T10.D.project(), T10.clipAt("bass", 5).id); // 5〜8 小節のベースは無い → 1〜8 を作りなおすと「ノリ A」と「ノリなし」の 2 つに分ける ＝ クリップが 1 つ増える
  for (q = 0; bt.clips.length < T10.M.MAX_CLIPS_PER_TRACK; q++) { T10.M.newMidiClip(T10.D.project(), bt, T10.tick(20) + q * 240, 120, [], "x" + q); }
  var bj = J(T10.clips("bass").filter(function (c) { return c.start < T10.tick(9); })), p10 = T10.B.plan(T10.D.project(), T10.cfg(newPat), { kind: "all" }, {}), i10 = p10.items.filter(function (z) { return z.part === "bass" && z.blk.b0 === 0; })[0];
  T10.band(T10.cfg(newPat));
  ok(i10 && i10.act === "keep" && /クリップ/.test(i10.why) && J(T10.clips("bass").filter(function (c) { return c.start < T10.tick(9); })) === bj && bt.clips.length <= T10.M.MAX_CLIPS_PER_TRACK, "bass track at the clip limit (256) and the split would add a clip: bars 1-8 kept, with a reason, never over the limit", i10 && [i10.act, i10.why]);
  ok(B.clipState(T10.clipAt("piano", 1)) === "groove" && B.clipState(T10.clipAt("piano", 5)) === "groove", "…while the other parts are regenerated with their grooves");

  // ---------- 9. JSON・ZIP の記録・MIDI ----------
  var U = split3(); U.grooveAt(1, GA); U.grooveAt(5, GB); U.band(U.cfg(newPat));
  var js = U.M.clean(JSON.parse(J(U.D.project()))), rt = U.M.parseRecordText(J(U.M.toRecord(U.D.project(), 5)));
  ok(PARTS.every(function (pt) { return U.clips(pt).every(function (c) { var fj = U.M.findClip(js, c.id), fr = rt.ok ? U.M.findClip(rt.project, c.id) : null; return fj && fr && J(fj.clip) === J(c) && J(fr.clip) === J(c) && U.B.clipState(fr.clip) === U.B.clipState(c); }); }), "JSON and ZIP record round trips keep every piece and its groove");
  var mr = U.M.midiExport(U.D.project()), rf = REF.parse(mr.bytes), got = [], want = [], sc = rf.division / U.PPQ;
  rf.tracks.forEach(function (tr) { REF.pairNotes(tr).notes.forEach(function (n) { got.push(n.key + ":" + n.vel + ":" + n.on); }); });
  U.D.project().tracks.forEach(function (t) { t.clips.forEach(function (c) { c.notes.forEach(function (n) { want.push(n[2] + ":" + Math.max(1, Math.min(127, Math.round(n[3] * 127))) + ":" + Math.round((c.start + n[0]) * sc)); }); }); });
  ok(mr.ok && rf.errors.length === 0 && J(got.sort()) === J(want.sort()), "MIDI export: every note (pitch, velocity, position)", [got.length, want.length]);

  // ---------- 10. 前の版のデータ（基準の小節 an が無いノリの層）----------
  var O = split3(); O.grooveAt(1, GA); O.grooveAt(5, GB); O.D.project().tracks.forEach(function (t) { t.clips.forEach(function (c) { var g = c.ext.xgen && c.ext.xgen.gvx || c.ext.band && c.ext.band.gvx; if (g) { delete g.an; } }); });
  var oj = J(O.D.project()), oc = O.M.clean(JSON.parse(oj));
  ok(O.D.project().tracks.every(function (t) { return t.clips.every(function (c) { var f = O.M.findClip(oc, c.id); return f && J(f.clip) === J(c); }); }), "old groove layers (no anchor): opening changes nothing");
  O.band(O.cfg(newPat)); ok(diffParts(O.notes(), answer({ cfg: newPat }, [5], { 1: GA, 5: GB })).length === 0, "old groove layers: regenerated = the answer (anchor = the old clip head)");
};
