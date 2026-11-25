// §347 A63: 🎼 曲の構成のひな形（Aメロ 4・Bメロ 4・サビ 8／イントロ 4・Aメロ 8・サビ 8／Aメロ 8・Bメロ 8・サビ 8）・見本 → 確定・↶ 1 回
"use strict";
var H = require("./harness"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("a63");
  var ok = H.ok;
  function J(o) { return JSON.stringify(o); }
  function boot(o) { var env = H.load(), W = env.window, R = H.makeEl("div"); W.UGArcade.start("daw", R, {}); W.UGXmas.needLoad = function () { return false; }; var D = W.UGDaw; D.proj.create("empty", o || null); return { env: env, W: W, D: D, M: W.UGDawModel, X: W.UGXmas, Y: W.UGDawPlay, B: W.UGBand, R: R }; }
  function secs(S) { var p = S.D.project(), M = S.M; return M.sectionsOf(p).map(function (s) { return s.name + ":" + M.tickToBar(p, s.tick).bar + "+" + Math.round(s.len / M.ticksPerBar(M.meterAt(p, s.tick))); }); }
  function T(S) { return S.D.sections || {}; }

  // ---------- 1. からっぽの 4/4 の曲に「Aメロ 4・Bメロ 4・サビ 8」----------
  var S = boot(), p = S.D.project(), tr0 = J(p.tracks), j0 = J(p);
  var pl = T(S).tplPlan ? T(S).tplPlan("a4b4s8", "rep") : { ok: false };
  ok(pl.ok && J(pl.list.map(function (z) { return z.name + ":" + z.bar + "+" + z.bars; })) === J(["Aメロ:1+4", "Bメロ:5+4", "サビ:9+8"]) && J(S.D.project()) === j0, "preview (A4・B4・サビ8): 3 sections listed, the song unchanged", pl.ok ? pl.list : pl.why);
  var undo0 = S.D.state().undo.length, r = T(S).tpl ? T(S).tpl("a4b4s8", "rep") : { ok: false };
  ok(r.ok && J(secs(S)) === J(["Aメロ:1+4", "Bメロ:5+4", "サビ:9+8"]), "apply: Aメロ 1-4 / Bメロ 5-8 / サビ 9-16", secs(S));
  ok(J(S.D.project().tracks) === tr0, "clips and tracks untouched (nothing deleted)");
  ok(S.M.songEndTick(S.D.project()) === S.M.barToTick(S.D.project(), 16), "the song length now runs to the end of the sections (16 bars)", S.M.songEndTick(S.D.project()));
  S.D.state().view = "xmas"; S.X.ui.tab = "chord"; S.D.xmas.host.render();
  ok((S.R.innerHTML.match(/data-xcbar="/g) || []).length === 16, "the chord tab shows 16 bars (A60-after fix kept)");
  ok(S.D.state().undo.length === undo0 + 1, "one undo step");
  var j1 = J(S.D.project()); S.D.redo && void 0; S.D.xmas.host.undo(); ok(J(S.D.project()) === j0, "↶ once: byte-identical to before (no sections)"); S.D.xmas.host.redo(); ok(J(S.D.project()) === j1, "↷: the 3 sections again");

  // ---------- 2. いまのセクションがある: うしろに足す／置きかえる ----------
  var A = boot(); A.M.addSection(A.D.project(), { name: "イントロ", bar: 1, bars: 2 }); var trA = J(A.D.project().tracks);
  var pa = T(A).tplPlan("a4b4s8", "add");
  ok(pa.ok && pa.mode === "add" && J(pa.list.map(function (z) { return z.bar; })) === "[3,7,11]" && pa.removed === 0, "existing intro (1-2) + 'add after': sections start at bar 3 / 7 / 11", pa.list && pa.list.map(function (z) { return z.bar; }));
  T(A).tpl("a4b4s8", "add"); ok(J(secs(A)) === J(["イントロ:1+2", "Aメロ:3+4", "Bメロ:7+4", "サビ:11+8"]) && J(A.D.project().tracks) === trA, "added after the intro, clips untouched", secs(A));
  var pr = T(A).tplPlan("a8b8s8", "rep");
  ok(pr.ok && pr.removed === 4 && /置きかえ/.test(pr.note || ""), "'replace': says the 4 current sections are replaced (clips are not deleted)", pr.note);
  T(A).tpl("a8b8s8", "rep"); ok(J(secs(A)) === J(["Aメロ:1+8", "Bメロ:9+8", "サビ:17+8"]) && J(A.D.project().tracks) === trA, "replaced with A8・B8・サビ8, clips untouched", secs(A));
  A.D.xmas.host.undo(); ok(J(secs(A)) === J(["イントロ:1+2", "Aメロ:3+4", "Bメロ:7+4", "サビ:11+8"]), "↶: the previous 4 sections back");

  // ---------- 3. ひな形の 3 つ・拍子 3/4・6/8・12/8 ----------
  var I = boot(); T(I).tpl("i4a8s8", "rep"); ok(J(secs(I)) === J(["イントロ:1+4", "Aメロ:5+8", "サビ:13+8"]), "イントロ 4・Aメロ 8・サビ 8", secs(I));
  [[3, 4], [6, 8], [12, 8]].forEach(function (m) {
    var Q = boot({ num: m[0], den: m[1], bpm: 100 }), q = Q.D.project(); T(Q).tpl("a4b4s8", "rep"); q = Q.D.project();
    var L = Q.M.sectionsOf(q), bt = Q.M.ticksPerBar(Q.M.meterAt(q, 0));
    ok(L.length === 3 && L[1].tick === 4 * bt && L[2].tick === 8 * bt && L[2].len === 8 * bt && Q.M.songEndTick(q) === 16 * bt, m[0] + "/" + m[1] + ": bars in that meter (サビ at bar 9 = tick " + 8 * bt + "), song 16 bars", [L.map(function (z) { return z.tick; }), bt]);
  });
  // 256 小節をこえる → ことわる・曲は変わらない
  var O = boot(); O.M.addSection(O.D.project(), { name: "長い", bar: 1, bars: 250 }); var jo = J(O.D.project()), po = T(O).tplPlan("a8b8s8", "add");
  ok(!po.ok && J(O.D.project()) === jo, "past bar 256: refused, song unchanged", po.why);

  // ---------- 4. 3 つの機能をいっしょに（A62 12/8 → A63 構成 → コード 16 小節 → バンド → A61 まとめて 🌊）→ 何も失わない ----------
  var C = boot({ num: 12, den: 8, bpm: 120 }); T(C).tpl("a4b4s8", "rep");
  var ed = {}, k; for (k = 0; k < 16; k++) { ed[String(k)] = ["I", "vi", "IV", "V"][k % 4]; }
  var cp = C.X.chordPlan(C.D.project(), ed, "keep"); var sn = C.D.xmas.host.snapAll(); C.X.chordApply(C.D.project(), cp, 0, "maj"); C.D.xmas.host.commit(sn, "chords");
  var cfg = C.B.defCfg(); cfg.fill = false; sn = C.D.xmas.host.snapAll(); C.B.apply(C.D.project(), cfg, { kind: "all" }, {}); C.D.xmas.host.commit(sn, "band");
  var bandN = ["drums", "bass", "piano", "gtr"].map(function (x) { var t = C.B.bandTrack(C.D.project(), x); return t ? t.clips.length : 0; });
  ok(Object.keys(C.X.songChords(C.D.project())).length === 16 && J(bandN) === "[3,3,3,3]", "12/8 song + A4・B4・サビ8 + 16 bars of chords + band = 4 parts × 3 sections", bandN);
  var M = C.M, p2 = C.D.project(), uk = M.newTrack(p2, "ウクレレ（弾いた）", M.synthInstrument("pluck")), un = [], b, kk, s, BAR = M.ticksPerBar(M.meterAt(p2, 0));
  for (b = 0; b < 2; b++) { for (kk = 0; kk < 12; kk++) { var t0 = b * BAR + kk * 480 + (kk % 3 === 1 ? 60 : 0); for (s = 0; s < 4; s++) { un.push([t0 + s * 6, 200, [67, 60, 64, 69][s], kk % 3 ? 0.5 : 0.9]); } } }
  var uc = M.newMidiClip(p2, uk, 0, BAR * 2, un, "弾いた"); uc.notes = M.cleanNotes(uc.notes); uc.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: uc.notes.map(function (n) { return [67, 60, 64, 69].indexOf(n[2]); }), raw: [], comp: 0, auto: 0, sig: C.Y.sigOf(uc.notes) };
  C.D.playp.open(uk.id, { cid: uc.id, mode: "dub" }); var ui = C.Y.ui(); ui.gvSrc = "c:" + uc.id; ui.gvBar = 1; ui.gvBars = 2; ui.gvGrid = "16"; ui.gvAmt = 50; ui.gvT = true; ui.gvA = true; ui.gvScope = "all";
  var gb = C.Y.gvBulkApply ? C.Y.gvBulkApply(C.D.playp.host) : { ok: false };
  ok(gb.ok && gb.n === 12, "A61 bulk groove on the 12 band clips", gb.why || gb.n);
  var pj = C.D.project(), allN = pj.tracks.reduce(function (a, t) { return a + t.clips.reduce(function (z, c) { return z + c.notes.length; }, 0); }, 0);
  var js = M.clean(JSON.parse(J(pj))), rt = M.parseRecordText(J(M.toRecord(pj, 5)));
  ok(js && rt.ok && J(js.tracks) === J(pj.tracks) && J(rt.project.tracks) === J(pj.tracks) && J(M.sectionsOf(rt.project)) === J(M.sectionsOf(pj)) && J(rt.project.tempo) === J(pj.tempo), "JSON / ZIP record round trip: tracks, sections, tempo map identical (" + allN + " notes)");
  var mr = M.midiExport(pj), rf = REF.parse(mr.bytes); ok(mr.ok && rf.errors.length === 0, "MIDI export OK");
};
