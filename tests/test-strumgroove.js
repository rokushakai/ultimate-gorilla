// §347 A57: 🎸 バンドのギター・ウクレレ（ストローク）にも 🌊 自分のノリ（A54）・コードを変えてもノリのまま（A56）・A49 のスイングと二重にしない
// 期待する音符は「はじめから変えたあとのコードで作って、同じノリを 1 回入れた曲」（答えの曲）とくらべる
"use strict";
var H = require("./harness"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("a57");
  var ok = H.ok;
  function J(o) { return JSON.stringify(o); }
  var PROG = { "0": "I", "1": "vi", "2": "IV", "3": "V" }; // C → Am → F → G

  // 曲: 弾いたウクレレ（ノリの元・裏が 60 tick 遅い・表が強い）＋ 🎸 バンドのギターとウクレレ（swing ＝ 🥁 グルーヴの量 ＝ A49）
  function song(chords, swing) {
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, xh = D.xmas.host, PPQ = M.PPQ, BAR = PPQ * 4, E = PPQ / 2; host.autoLat = function () { return 0; };
    var p = M.newProject({ name: "A57", bpm: 120, now: 57 }), uk = M.newTrack(p, "ウクレレ（弾いた）", M.synthInstrument("pluck")), un = [], b, k, s;
    for (b = 0; b < 2; b++) { for (k = 0; k < 8; k++) { var t0 = b * BAR + k * E + (k % 2 ? 60 : 0); for (s = 0; s < 4; s++) { un.push([t0 + s * 6, 200, [67, 60, 64, 69][s], k % 2 ? 0.45 : (k % 4 === 0 ? 0.95 : 0.75)]); } } }
    M.newMidiClip(p, uk, 0, BAR * 2, un, "弾いた");
    p.ext = { xmKey: 0, xmMode: "maj", xmChords: JSON.parse(J(chords)) }; if (swing) { p.ext.xmGroove = swing; }
    xh.newSong(p); xh.back(); p = D.project();
    var u0 = p.tracks[0].clips[0]; u0.notes = M.cleanNotes(u0.notes); u0.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: u0.notes.map(function (n) { return [67, 60, 64, 69].indexOf(n[2]); }), raw: [], comp: 0, auto: 0, sig: Y.sigOf(u0.notes) };
    var cfg = B.defCfg(); cfg.parts.drums.on = false; cfg.parts.bass.on = false; cfg.parts.piano.on = false; cfg.parts.gtr.on = true; cfg.parts.uke.on = true;
    var sn = xh.snapAll(); B.apply(D.project(), cfg, { kind: "all" }, {}); xh.commit(sn, "band");
    var S = { env: env, W: W, D: D, M: M, X: X, Y: Y, B: B, R: R, host: host, xh: xh, PPQ: PPQ, BAR: BAR, E: E, src: u0.id, cfg: cfg };
    S.clip = function (part) { return B.bandTrack(D.project(), part).clips[0]; };
    S.ui = function (part, amt, grid, o) { D.playp.open(D.project().tracks[0].id, { cid: S.src, mode: "dub" }); var ui = Y.ui(); ui.gvSrc = o && o.src ? o.src : "c:" + S.src; ui.gvBar = 1; ui.gvBars = 2; ui.gvGrid = grid || "16"; ui.gvAmt = amt; ui.gvT = !(o && o.t === false); ui.gvA = !(o && o.a === false); ui.gvCid = S.clip(part).id; return ui; };
    S.groove = function (part, amt, grid, o) { S.ui(part, amt, grid, o); return Y.gvApply(host); };
    S.chord = function (edits) { var pl = X.chordPlan(D.project(), edits, "keep"), sn2 = xh.snapAll(); X.chordApply(D.project(), pl, 0, "maj"); xh.commit(sn2, "chord"); return pl; };
    S.pcs = function (c, bar) { var o = {}; c.notes.filter(function (n) { return c.start + n[0] >= bar * BAR && c.start + n[0] < (bar + 1) * BAR; }).forEach(function (n) { o[n[2] % 12] = 1; }); return Object.keys(o).map(Number).sort(function (x, y) { return x - y; }).join(","); };
    // ストローク（60 tick より離れたら次のストローク）
    S.strokes = function (c) { var out = [], cur = null, st = c.ext.perf && c.ext.perf.str; c.notes.forEach(function (n, i) { if (!cur || n[0] - cur.last > 60) { cur = { a: n[0], last: n[0], ns: [] }; out.push(cur); } cur.ns.push({ n: n, s: st ? st[i] : -1 }); cur.last = n[0]; }); return out; };
    return S;
  }
  function answer(chords, amt, parts, swing, grid, o) { var S = song(chords, swing), r = {}; parts.forEach(function (pt) { if (amt) { S.groove(pt, amt, grid, o); } r[pt] = J(S.clip(pt).notes); }); return r; }
  // 運指: どの音も、そのコードの押さえ方のその弦の音
  function fingerOk(S, part) {
    var c = S.clip(part), st = c.ext.perf && c.ext.perf.str, inst = S.B.bandTrack(S.D.project(), part).ext.band === "gtr" ? "gtr" : "uke", bad = 0;
    if (!st || S.Y.perfState(c) !== "ok") { return false; }
    var ch = S.X.songChords(S.D.project());
    c.notes.forEach(function (n, i) {
      var bar = Math.floor((c.start + n[0]) / S.BAR), id = ch[String(bar)] || ch[String(Math.min(3, bar))], nm = S.X.chordName(S.D.project(), id);
      var m = inst === "gtr" ? S.Y.gtrMidi(S.Y.gtrShapeOf(nm, 0).shape, st[i]) : S.Y.midiOf(S.Y.shapeOf(nm).shape, st[i], false);
      if (m !== n[2]) { bad++; }
    });
    return bad === 0;
  }

  var S = song(PROG), X = S.X, B = S.B, Y = S.Y, M = S.M, D = S.D, BAR = S.BAR, E = S.E;
  var base0 = { gtr: J(S.clip("gtr").notes), uke: J(S.clip("uke").notes) }, strk0 = { gtr: S.strokes(S.clip("gtr")), uke: S.strokes(S.clip("uke")) };
  ok(B.clipState(S.clip("gtr")) === "gen" && B.clipState(S.clip("uke")) === "gen" && fingerOk(S, "gtr") && fingerOk(S, "uke"), "C→Am→F→G band guitar and ukulele: 'gen', fingering correct");

  // ---------- 1. 🌊 の先にギター・ウクレレ ----------
  var tg = Y.gvTargets(S.host, S.src).map(function (x) { return x.c.id; });
  ok(tg.indexOf(S.clip("gtr").id) >= 0 && tg.indexOf(S.clip("uke").id) >= 0, "🌊 targets include the band guitar and ukulele", tg.length);
  // 試聴は曲を変えない
  S.ui("gtr", 50); var jH = J(D.project()), hv = Y.gvHear(S.host, "gn");
  ok(hv.ok && J(D.project()) === jH && S.host.playing(), "▶ ノリのあと on the guitar: plays a shadow, song unchanged", hv.why); Y.stopHear(S.host);

  // ---------- 2. 50% → ノリつき・ストロークの中はそのまま・音程も同じ ----------
  var g1 = S.groove("gtr", 50), g2 = S.groove("uke", 50), gc = S.clip("gtr"), uc = S.clip("uke");
  ok(g1.ok && g2.ok && J(gc.notes) !== base0.gtr && J(uc.notes) !== base0.uke, "🌊 50% applied to the band guitar and ukulele", [g1.why, g2.why]);
  ok(B.clipState(gc) === "groove" && B.clipState(uc) === "groove" && Y.perfState(gc) === "ok" && Y.perfState(uc) === "ok", "state 'groove', string data still valid", [B.clipState(gc), Y.perfState(gc)]);
  ok(gc.ext.band.gvx && gc.ext.band.gvx.amt === 50 && gc.ext.band.gvx.gh === X.notesHash(gc.notes) && Y.qzOf(gc) && Y.qzOf(gc).gv, "groove layer on the clip (band.gvx) + the A48 record with the groove");
  ["gtr", "uke"].forEach(function (pt) {
    var s1 = S.strokes(S.clip(pt)), s0 = strk0[pt], same = s1.length === s0.length, ratioOk = true, i;
    for (i = 0; same && i < s1.length; i++) {
      var a = s1[i], o = s0[i];
      if (a.ns.length !== o.ns.length) { same = false; break; }
      a.ns.forEach(function (x, j) { var y = o.ns[j]; if (x.n[0] - a.a !== y.n[0] - o.a || x.n[2] !== y.n[2] || x.s !== y.s) { same = false; } });
      var r0 = a.ns[0].n[3] / o.ns[0].n[3]; a.ns.forEach(function (x, j) { var y = o.ns[j]; if (x.n[3] < 1 && Math.abs(x.n[3] / y.n[3] - r0) > 0.02) { ratioOk = false; } });
    }
    ok(same, pt + ": inside each stroke, the string order, time gaps, pitches and strings are unchanged (the stroke moves as one)");
    ok(ratioOk, pt + ": inside each stroke, velocities scale together (the accent moves the whole stroke)");
    ok(J(S.clip(pt).notes.map(function (n) { return n[2]; }).sort()) === J(JSON.parse(base0[pt]).map(function (n) { return n[2]; }).sort()), pt + ": same pitches (chords unchanged)");
  });
  var A1 = answer(PROG, 50, ["gtr", "uke"]);
  ok(J(S.clip("gtr").notes) === A1.gtr && J(S.clip("uke").notes) === A1.uke, "grooved notes = the answer song");
  var grooved0 = { gtr: J(S.clip("gtr").notes), uke: J(S.clip("uke").notes) };

  // ---------- 3. Am → Dm: Dm の押さえ方・ノリはそのまま ----------
  var cp = S.chord({ "1": "ii" }), acts = cp.items.filter(function (x) { return x.clip.id === gc.id || x.clip.id === uc.id; }).map(function (x) { return x.act; });
  ok(J(acts) === J(["regen", "regen"]), "chord plan: the grooved guitar and ukulele are regenerated", acts);
  var CH2 = { "0": "I", "1": "ii", "2": "IV", "3": "V" }, A2 = answer(CH2, 50, ["gtr", "uke"]);
  ok(S.pcs(S.clip("gtr"), 1) === "2,5,9" && S.pcs(S.clip("uke"), 1) === "2,5,9" && S.pcs(S.clip("gtr"), 0) === "0,4,7", "bar 2 = D F A on both (Dm), bar 1 still C", [S.pcs(S.clip("gtr"), 1), S.pcs(S.clip("uke"), 1)]);
  ok(J(S.clip("gtr").notes) === A2.gtr && J(S.clip("uke").notes) === A2.uke, "after Am→Dm: = the answer song (C Dm F G, groove 50% once)");
  ok(fingerOk(S, "gtr") && fingerOk(S, "uke") && B.clipState(S.clip("gtr")) === "groove", "after Am→Dm: every note is that chord's fingering on its string, still 'groove'");
  S.chord({ "2": "V" }); var A3 = answer({ "0": "I", "1": "ii", "2": "V", "3": "V" }, 50, ["gtr", "uke"]);
  ok(J(S.clip("gtr").notes) === A3.gtr && J(S.clip("uke").notes) === A3.uke, "second change (F→G): = the answer song (not stacked)");
  S.chord({ "1": "vi", "2": "IV" });
  ok(J(S.clip("gtr").notes) === grooved0.gtr && J(S.clip("uke").notes) === grooved0.uke, "back to C Am F G: exactly the first grooved notes");
  // A19 その場のコード編集も同じ
  var qq = X.chordQuickPlan(D.project(), 1, "ii", "keep"); X.chordQuickApply(D.project(), qq);
  ok(J(S.clip("uke").notes) === A2.uke, "A19 in-place chord edit: the grooved ukulele follows (= answer)");
  S.chord({ "1": "vi" });

  // ---------- 4. ↶ ↷ ----------
  var jNow = J(D.project()); S.xh.undo(); var jU = J(D.project());
  ok(J(S.clip("uke").notes) === A2.uke && B.clipState(S.clip("uke")) === "groove", "↶: back to C Dm F G (grooved)");
  S.xh.redo(); ok(J(D.project()) === jNow, "↷: byte-identical"); S.xh.undo(); ok(J(D.project()) === jU, "↶ again: byte-identical"); S.xh.redo();

  // ---------- 5. 量 25・75・100%・タイミングだけ・アクセントだけ（いつも作ったままから・重ねない）----------
  [25, 75, 100].forEach(function (a) { S.groove("uke", a); ok(J(S.clip("uke").notes) === answer(PROG, a, ["uke"]).uke && (S.clip("uke").ext.band.gvx || {}).amt === a, "ukulele " + a + "%: = the answer at " + a + "% (computed from the generated strokes)"); });
  S.groove("uke", 100, "16", { a: false }); var bU = JSON.parse(base0.uke), cu = S.clip("uke");
  ok(J(cu.notes.map(function (n) { return n[3]; }).sort()) === J(bU.map(function (n) { return n[3]; }).sort()) && J(cu.notes) !== base0.uke && B.clipState(cu) === "groove", "timing only: velocities as generated, positions moved, 'groove'");
  S.groove("uke", 100, "16", { t: false }); cu = S.clip("uke");
  ok(J(cu.notes.map(function (n) { return [n[0], n[1], n[2]]; })) === J(bU.map(function (n) { return [n[0], n[1], n[2]]; })) && J(cu.notes) !== base0.uke, "accent only: positions and lengths as generated, velocities changed");
  S.groove("uke", 50);

  // ---------- 6. 外す → 作ったまま・入れなおす ----------
  var rm = Y.qzRemove(S.host, S.clip("gtr").id, { sel: null });
  ok(rm.ok && J(S.clip("gtr").notes) === base0.gtr && B.clipState(S.clip("gtr")) === "gen" && !S.clip("gtr").ext.band.gvx && Y.perfState(S.clip("gtr")) === "ok", "remove: generated strokes exactly, 'gen', string data valid, no groove layer", [rm.why, B.clipState(S.clip("gtr"))]);
  S.groove("gtr", 50); ok(J(S.clip("gtr").notes) === grooved0.gtr && B.clipState(S.clip("gtr")) === "groove", "apply again: the same grooved notes");

  // ---------- 7. 手で直す → 手直しを優先・外しても手直しは残る ----------
  var hc = S.clip("gtr"); hc.notes[2][3] = 0.21; var handN = J(hc.notes), hk = hc.notes[2].slice();
  ok(B.clipState(hc) === "edited", "hand edit (one velocity) on the grooved guitar: 'edited'");
  var cpk = S.chord({ "1": "ii" }), itk = cpk.items.filter(function (x) { return x.clip.id === hc.id; })[0];
  ok(itk && itk.act === "keep" && J(S.clip("gtr").notes) === handN && J(S.clip("uke").notes) === A2.uke, "chord change: the hand-edited guitar is kept exactly, the grooved ukulele follows", itk && itk.act);
  var rm2 = Y.qzRemove(S.host, hc.id, { sel: null }), hc2 = S.clip("gtr");
  ok(rm2.ok && hc2.notes.some(function (n) { return n[2] === hk[2] && n[3] === 0.21; }) && B.clipState(hc2) === "edited" && !hc2.ext.band.gvx, "remove after the hand edit: the edited velocity stays, 'edited'", rm2.undo);
  S.chord({ "1": "vi" }); ok(J(S.clip("gtr").notes) === J(hc2.notes), "and a later chord change does not touch it");

  // ---------- 8. A49 のスイングとの共存（16 分の格子・スイング 75）----------
  var SW = song(PROG, 75), sw0 = J(SW.clip("uke").notes), swT = SW.X.swingTicks(75);
  var offs0 = SW.strokes(SW.clip("uke")).filter(function (z) { return z.a % SW.PPQ === SW.E + swT; }).length;
  ok(offs0 > 0 && SW.clip("uke").ext.band.gv === 75, "swing 75 (A49): offbeat strokes are " + swT + " ticks late", offs0);
  SW.groove("uke", 100); var s100 = SW.strokes(SW.clip("uke"));
  ok(s100.filter(function (z) { return z.a % SW.PPQ === SW.E + 60; }).length === offs0 && !s100.some(function (z) { return z.a % SW.PPQ === SW.E + swT; }) && !s100.some(function (z) { return z.a % SW.PPQ === SW.E + 240; }), "groove 100% over the swing: offbeats go to the played groove (+60), not swing + groove, not a wrong 16th slot", s100.map(function (z) { return z.a % SW.PPQ; }).slice(0, 8));
  SW.groove("uke", 50); var s50 = SW.strokes(SW.clip("uke"));
  ok(s50.filter(function (z) { return z.a % SW.PPQ === SW.E + Math.round((60 + swT) / 2); }).length === offs0, "groove 50% over the swing: offbeats halfway between the swing and the groove (" + Math.round((60 + swT) / 2) + ")", s50.map(function (z) { return z.a % SW.PPQ; }).slice(0, 8));
  SW.chord({ "1": "ii" }); ok(J(SW.clip("uke").notes) === answer(CH2, 50, ["uke"], 75).uke, "swing + groove: Am→Dm = the answer song (same swing, groove once)");
  var gpw = SW.X.groovePlan(SW.D.project(), { amt: 40 }), gpi = gpw.items.filter(function (z) { return z.clip.id === SW.clip("uke").id; })[0];
  ok(gpi && gpi.act === "regen" && gpi.band && gpi.band.gvx && gpi.band.gv === 40, "🥁 swing change: A57 kept the 'groove' ukulele; since A60 it is regenerated with swing 40 and the same groove once (no double timing — see test-swinggroove)", gpi && [gpi.act, gpi.why]);
  var rmw = SW.Y.qzRemove(SW.host, SW.clip("uke").id, { sel: null });
  ok(rmw.ok && J(SW.clip("uke").notes) === answer(CH2, 0, ["uke"], 75).uke && SW.B.clipState(SW.clip("uke")) === "gen", "remove over the swing: back to the swung generated strokes (the A49 swing stays), 'gen'");
  void sw0;

  // ---------- 9. ⭐ 自分のパターン（A43）を元に ----------
  var P9 = song(PROG), mp = P9.Y.myPatExtract(P9.D.project(), P9.M.findClip(P9.D.project(), P9.src).clip, { bar: 1, bars: 1, name: "my" }); P9.Y.myPatSave(mp.pat);
  var g9 = P9.groove("gtr", 50, "16", { src: "my:" + mp.pat.id });
  ok(mp.ok && g9.ok && P9.B.clipState(P9.clip("gtr")) === "groove" && /⭐/.test(((P9.clip("gtr").ext.band.gvx || {}).gv || {}).name), "⭐ my pattern as the source: guitar 'groove'", g9.why);
  P9.chord({ "1": "ii" }); ok(P9.B.clipState(P9.clip("gtr")) === "groove" && P9.pcs(P9.clip("gtr"), 1) === "2,5,9", "…and it follows Am→Dm with that groove");

  // ---------- 10. JSON・ZIP の記録・MIDI ----------
  var U = song(PROG); U.groove("gtr", 50); U.groove("uke", 50);
  var js = U.M.clean(JSON.parse(J(U.D.project()))), rt = U.M.parseRecordText(J(U.M.toRecord(U.D.project(), 5)));
  ["gtr", "uke"].forEach(function (pt) {
    var c = U.clip(pt), fj = U.M.findClip(js, c.id), fr = rt.ok ? U.M.findClip(rt.project, c.id) : null;
    ok(fj && fr && J(fj.clip) === J(c) && J(fr.clip) === J(c) && U.B.clipState(fj.clip) === "groove" && U.B.clipState(fr.clip) === "groove", pt + ": JSON and ZIP record round trips keep the groove layer ('groove')");
  });
  U.xh.newSong(js); U.xh.back(); U.chord({ "1": "ii" });
  ok(J(U.clip("gtr").notes) === A2.gtr && J(U.clip("uke").notes) === A2.uke, "after loading the saved JSON: Am→Dm follows with the groove (= answer)");
  var mr = U.M.midiExport(U.D.project()), rf = REF.parse(mr.bytes), got = [], want = [], sc = rf.division / U.PPQ;
  rf.tracks.forEach(function (tr) { REF.pairNotes(tr).notes.forEach(function (n) { got.push(n.key + ":" + n.vel + ":" + n.on); }); });
  U.D.project().tracks.forEach(function (t) { t.clips.forEach(function (c) { c.notes.forEach(function (n) { want.push(n[2] + ":" + Math.max(1, Math.min(127, Math.round(n[3] * 127))) + ":" + Math.round((c.start + n[0]) * sc)); }); }); });
  ok(mr.ok && rf.errors.length === 0 && J(got.sort()) === J(want.sort()), "MIDI export: the grooved strokes (pitch, velocity, position)", [got.length, want.length]);

  // ---------- 10b. 再発防止（A45／A48 からの問題）: 同じ高さを 2 本の弦で鳴らす和音（ウクレレの Am ＝ A4 が 2 本）のストロークが、🎯 で 2 つに割れて弦の時間差がくずれた ----------
  var Z = song(PROG), zc = Z.clip("uke"), zs0 = Z.strokes(zc), zam = zs0.filter(function (x) { return x.ns.filter(function (y) { return y.n[2] === 69; }).length === 2; });
  ok(zam.length > 0, "the ukulele Am / F strokes have A4 on two strings (the case that split)", zam.length);
  zc.notes = zc.notes.map(function (n) { return [n[0] + 37, n[1], n[2], n[3]]; }); zc.ext.perf.sig = Z.Y.sigOf(zc.notes); // 少し遅れて弾いたことにする（弦の時間差はそのまま）
  var zq = Z.Y.qzApply(Z.host, zc.id, { grid: "8", amt: 100, sel: null, any: true }), zs1 = Z.strokes(Z.clip("uke"));
  ok(zq.ok && zs1.length === zs0.length && zs1.every(function (x, i) { return J(x.ns.map(function (y) { return [y.n[0] - x.a, y.n[2], y.s]; })) === J(zs0[i].ns.map(function (y) { return [y.n[0] - zs0[i].a, y.n[2], y.s]; })) && x.a % (Z.PPQ / 2) === 0; }), "🎯 8th 100% on ukulele strokes with a doubled A4: every stroke moves as one onto the grid, string gaps kept", [zs0.length, zs1.length]);

  // 同じ問題の A51（🧩 組み合わせ）: 小節の線の 20 tick 前から始まる Am のストローク（A4 が 2 本）は、まるごと前の列のテイクに入る（割れない）
  var C5 = song(PROG), CM = C5.M, CY = C5.Y, ct = CM.newTrack(C5.D.project(), "ウクレレ（弾いた2）", CM.synthInstrument("pluck")), sh = CY.shapeOf("Am").shape, an = [], ast = [], bn = [], bst = [], kk;
  for (kk = 0; kk < 4; kk++) { an.push([BAR - 20 + kk * 23, 400, CY.midiOf(sh, kk, false), 0.7]); ast.push(kk); bn.push([BAR + 480 + kk * 23, 300, CY.midiOf(CY.shapeOf("F").shape, kk, false), 0.6]); bst.push(kk); }
  var o5 = an.map(function (n, i) { return { n: n, s: ast[i] }; }).sort(function (x, y) { return x.n[0] - y.n[0] || x.n[2] - y.n[2]; }), cc5 = CM.newMidiClip(C5.D.project(), ct, 0, BAR * 2, o5.map(function (x) { return x.n; }), "弾いた");
  cc5.ext.perf = { v: 2, inst: "uke", tun: "high", src: "live", str: o5.map(function (x) { return x.s; }), passes: [], comp: 0, auto: 0, sig: CY.sigOf(cc5.notes) };
  var o6 = bn.map(function (n, i) { return { n: n, s: bst[i] }; }).sort(function (x, y) { return x.n[0] - y.n[0] || x.n[2] - y.n[2]; });
  CY.addTake(cc5, o6.map(function (x) { return x.n; }), { v: 2, inst: "uke", tun: "high", src: "live", str: o6.map(function (x) { return x.s; }), passes: [], comp: 0, auto: 0, sig: "" }, "テイク B", 1); CY.selectTake(cc5, "A");
  var cb5 = CY.compBuild(C5.D.project(), ct, cc5, ["A", "B"], "bar"), amN = cb5.ok ? cb5.notes.filter(function (n) { return n[0] >= BAR - 20 && n[0] < BAR + 100; }) : [];
  ok(cb5.ok && amN.length === 4 && amN.filter(function (n) { return n[2] === 69; }).length === 2, "🧩 comp: the Am stroke (doubled A4) starting 20 ticks before bar 2 stays whole in column 1 (take A)", amN);

  // ---------- 11. 前の版のデータ ----------
  var V = song(PROG), vj = J(V.D.project()), vc = V.M.clean(JSON.parse(vj));
  ok(J(vc) === J(V.M.clean(JSON.parse(vj))) && J(V.M.findClip(vc, V.clip("uke").id).clip) === J(V.clip("uke")), "old data (band strums without a groove layer): opening adds or changes nothing");
  ok(V.B.clipState(V.clip("uke")) === "gen", "old data: band ukulele still 'gen'");
  // 🎯（ピアノロール）で補正したバンドのストローク: 補正を手直しとして守る（前はコードを変えると黙って作りなおして補正が消えた）
  var Q = song(PROG), qz = Q.Y.qzApply(Q.host, Q.clip("uke").id, { grid: "8t", amt: 100, sel: null, any: true }), qn = J(Q.clip("uke").notes);
  ok(qz.ok && Q.B.clipState(Q.clip("uke")) === "edited", "band ukulele corrected with 🎯 (piano roll): 'edited' (the correction is protected)", Q.B.clipState(Q.clip("uke")));
  var cpq = Q.X.chordPlan(Q.D.project(), { "1": "ii" }, "keep"), itq = cpq.items.filter(function (x) { return x.clip.id === Q.clip("uke").id; })[0];
  ok(itq && itq.act === "keep", "…a chord change keeps it (does not throw the correction away)", itq && itq.act);
  void qn;

  // ---------- 12. キーを変える（マイテンプレートから・myProject）----------
  var K = song(PROG); K.groove("uke", 50); var item = { proj: JSON.parse(J(K.D.project())), meta: { name: "t" } }, mk = K.X.myProject(item, 2);
  var kq = mk.ok ? (mk.project || mk.p) : null, ku = kq ? kq.tracks.filter(function (t) { return t.ext && t.ext.band === "uke"; })[0] : null;
  ok(mk.ok && ku && K.B.clipState(ku.clips[0]) === "groove" && K.X.songKey(kq).key === 2, "key change (C → D) from my template: the grooved ukulele is regenerated in D and keeps the groove", mk.why || (ku && K.B.clipState(ku.clips[0])));
  ok(ku && (function () { var o = {}; ku.clips[0].notes.filter(function (n) { return n[0] < BAR; }).forEach(function (n) { o[n[2] % 12] = 1; }); return Object.keys(o).map(Number).sort(function (x, y) { return x - y; }).join(","); })() === "2,6,9", "key change: bar 1 = D F# A (D major)");
};
