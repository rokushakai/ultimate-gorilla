// §347 A61: 🌊 ノリをまとめて入れる（えらんだクリップ／セクションのバンド伴奏全部／曲のバンド伴奏全部）
// 期待する音符は「1 つずつ 🌊 を入れた曲（A54〜A60 のいまの道）」と完全に同じか
"use strict";
var H = require("./harness"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("a61");
  var ok = H.ok;
  function J(o) { return JSON.stringify(o); }
  var PARTS = ["drums", "bass", "piano", "gtr"];
  var CH16 = {}, k; for (k = 0; k < 16; k++) { CH16[String(k)] = ["I", "vi", "IV", "V"][k % 4]; }

  // 12/8・16 小節・Aメロ 4／Bメロ 4／サビ 8（制作の検証と同じ形）・弾いたウクレレ（ノリの元）・🎸 バンド 4 パート × 3 セクション
  function song(o) {
    o = o || {};
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, xh = D.xmas.host, PPQ = M.PPQ; host.autoLat = function () { return 0; };
    var p = M.newProject({ name: "A61", bpm: 120, now: 61 }); p.tempo.meters = [{ tick: 0, num: 12, den: 8 }];
    var BAR = M.ticksPerBar(M.meterAt(p, 0)), E = PPQ / 2, uk = M.newTrack(p, "ウクレレ（弾いた）", M.synthInstrument("pluck")), un = [], b, kk, s;
    for (b = 0; b < 2; b++) { for (kk = 0; kk < 12; kk++) { var t0 = b * BAR + kk * E + (kk % 3 === 1 ? (b ? 30 : 60) : 0); for (s = 0; s < 4; s++) { un.push([t0 + s * 6, 200, [67, 60, 64, 69][s], kk % 3 ? 0.5 : (kk % 6 === 0 ? 0.95 : 0.75)]); } } }
    M.newMidiClip(p, uk, 0, BAR * 2, un, "弾いた");
    p.ext = { xmKey: 0, xmMode: "maj", xmChords: JSON.parse(J(CH16)) };
    M.addSection(p, { name: "Aメロ", bar: 1, bars: 4 }); M.addSection(p, { name: "Bメロ", bar: 5, bars: 4 }); M.addSection(p, { name: "サビ", bar: 9, bars: 8 });
    xh.newSong(p); xh.back(); p = D.project();
    var u0 = p.tracks[0].clips[0]; u0.notes = M.cleanNotes(u0.notes); u0.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: u0.notes.map(function (n) { return [67, 60, 64, 69].indexOf(n[2]); }), raw: [], comp: 0, auto: 0, sig: Y.sigOf(u0.notes) };
    var cfg = B.defCfg(); cfg.fill = false; var sn = xh.snapAll(); B.apply(D.project(), cfg, { kind: "all" }, {}); xh.commit(sn, "band");
    var S = { env: env, W: W, D: D, M: M, X: X, Y: Y, B: B, R: R, host: host, xh: xh, BAR: BAR, src: u0.id };
    S.clips = function (pt) { var t = B.bandTrack(D.project(), pt); return t ? t.clips.slice().sort(function (x, y) { return x.start - y.start; }) : []; };
    S.all = function () { var out = []; PARTS.forEach(function (pt) { S.clips(pt).forEach(function (c) { out.push(c); }); }); return out; };
    S.notes = function () { var r = {}; PARTS.forEach(function (pt) { r[pt] = S.clips(pt).map(function (c) { return J(c.notes); }); }); return r; };
    S.secId = function (nm) { return M.sectionsOf(D.project()).filter(function (z) { return z.name === nm; })[0].id; };
    S.ui = function (g) { D.playp.open(D.project().tracks[0].id, { cid: S.src, mode: "dub" }); var ui = Y.ui(); ui.gvSrc = "c:" + S.src; ui.gvBar = g.bar || 1; ui.gvBars = g.bars || 2; ui.gvGrid = "16"; ui.gvAmt = g.amt; ui.gvT = g.t !== false; ui.gvA = g.a !== false; ui.gvScope = g.scope || "clip"; ui.gvSec = g.sec || ""; ui.gvRep = !!g.rep; return ui; };
    S.one = function (cid, g) { var ui = S.ui(g); ui.gvScope = "clip"; ui.gvCid = cid; return Y.gvApply(host); };
    S.bulk = function (g) { S.ui(g); return Y.gvBulkApply ? Y.gvBulkApply(host) : { ok: false, why: "no gvBulkApply" }; };
    S.plan = function (g) { S.ui(g); return Y.gvBulkPlan ? Y.gvBulkPlan(host) : { ok: false, why: "no gvBulkPlan", items: [] }; };
    return S;
  }
  var G50 = { bar: 1, bars: 2, amt: 50 }, GB = { bar: 2, bars: 1, amt: 100 };
  function cnt(pl, act) { return (pl.items || []).filter(function (z) { return z.act === act; }).length; }

  // ---------- 1. 曲のバンド伴奏全部（12 クリップ）＝ 1 つずつ入れたのと完全に同じ ----------
  var I = song(); I.all().forEach(function (c) { I.one(c.id, G50); }); var ONE = I.notes(), ONEg = J(I.all().map(function (c) { var g = c.ext.band.kind === "strum" ? c.ext.band.gvx : c.ext.xgen.gvx; var o = JSON.parse(J(g || {})); return o; }));
  var S = song(), Y = S.Y, D = S.D, B = S.B, j0 = J(D.project());
  var pl = S.plan({ bar: 1, bars: 2, amt: 50, scope: "all" });
  ok(pl.ok && pl.items.length === 12 && cnt(pl, "apply") === 12, "plan (scope: the song's band accompaniment): 12 target clips, all to apply", pl.ok ? [pl.items.length, cnt(pl, "apply")] : pl.why);
  ok(J(D.project()) === j0, "plan does not change the song");
  var hv = Y.gvBulkHear ? Y.gvBulkHear(S.host, "bn") : { ok: false };
  ok(hv.ok && J(D.project()) === j0 && S.host.playing(), "▶ preview of the whole result plays a shadow song (song unchanged)", hv.why); if (Y.stopHear) { Y.stopHear(S.host); }
  var undo0 = D.state().undo.length, r = S.bulk({ bar: 1, bars: 2, amt: 50, scope: "all" });
  ok(r.ok && r.n === 12, "bulk apply: 12 clips", r.ok ? r.n : r.why);
  ok(J(S.notes()) === J(ONE), "bulk result = applying 🌊 to the 12 clips one by one (every note, exactly)");
  ok(J(S.all().map(function (c) { var g = c.ext.band.kind === "strum" ? c.ext.band.gvx : c.ext.xgen.gvx; return JSON.parse(J(g || {})); })) === ONEg, "…and the same groove layers (template, amount, anchor an, fingerprint)");
  ok(S.all().every(function (c) { return B.clipState(c) === "groove"; }), "all 12 clips 'groove'");
  ok(D.state().undo.length === undo0 + 1, "one undo step for the whole bulk apply");
  var j1 = J(D.project()); S.xh.undo(); ok(J(D.project()) === j0, "↶ once: byte-identical to before (all 12 back)"); S.xh.redo(); ok(J(D.project()) === j1, "↷: byte-identical to the bulk result");

  // ---------- 2. セクション（サビ）だけ ----------
  var T = song(), t0 = T.notes(); var ps = T.plan({ bar: 1, bars: 2, amt: 50, scope: "sec", sec: T.secId("サビ") });
  ok(ps.ok && ps.items.length === 4 && cnt(ps, "apply") === 4, "plan (scope: サビ's band accompaniment): 4 clips", ps.ok ? ps.items.length : ps.why);
  T.bulk({ bar: 1, bars: 2, amt: 50, scope: "sec", sec: T.secId("サビ") }); var t1 = T.notes();
  ok(PARTS.every(function (pt) { return t1[pt][0] === t0[pt][0] && t1[pt][1] === t0[pt][1] && t1[pt][2] === ONE[pt][2]; }), "only サビ changed (= one-by-one result for サビ), Aメロ and Bメロ byte-identical");

  // ---------- 3. ちがうノリを守る（置きかえ OFF が初め）・置きかえ ON ----------
  var U = song(); U.clips("bass").concat(U.clips("drums")).forEach(function (c) { if (c.start === 0) { U.one(c.id, GB); } }); // Aメロのベース・ドラムに ノリ B
  var bA = J(U.clips("bass")[0].notes), dA = J(U.clips("drums")[0].notes);
  var pu = U.plan({ bar: 1, bars: 2, amt: 50, scope: "all" });
  ok(pu.ok && cnt(pu, "keep") === 2 && cnt(pu, "apply") === 10 && pu.items.filter(function (z) { return z.act === "keep"; }).every(function (z) { return /ちがうノリ/.test(z.why); }), "existing different groove B on 2 clips: plan keeps them (reason), applies to the other 10", [cnt(pu, "keep"), cnt(pu, "apply")]);
  U.bulk({ bar: 1, bars: 2, amt: 50, scope: "all" });
  ok(J(U.clips("bass")[0].notes) === bA && J(U.clips("drums")[0].notes) === dA && B.clipState(U.clips("bass")[0]) === "groove", "…groove B clips unchanged (not unified into one groove)");
  var pr2 = U.plan({ bar: 1, bars: 2, amt: 50, scope: "all", rep: true });
  ok(pr2.ok && cnt(pr2, "replace") === 2 && cnt(pr2, "same") === 10, "replace ON: the 2 groove-B clips 'replace', the 10 already-same 'same' (no change)", [cnt(pr2, "replace"), cnt(pr2, "same")]);
  U.bulk({ bar: 1, bars: 2, amt: 50, scope: "all", rep: true });
  ok(J(U.notes()) === J(ONE), "replace ON: = one-by-one with groove A everywhere (computed from the generated notes, not stacked)");

  // ---------- 4. 手で直したクリップは変えない・ノリの無い所（バンドでない）には入れない ----------
  var V = song(), hp = V.clips("piano")[1]; hp.notes[0][3] = 0.21; var hpn = J(hp.notes), uk0 = J(V.D.project().tracks[0].clips[0]);
  var pv = V.plan({ bar: 1, bars: 2, amt: 50, scope: "all" }), hv2 = pv.items.filter(function (z) { return z.c.id === hp.id; })[0];
  ok(hv2 && hv2.act === "skip" && /手で直した/.test(hv2.why) && cnt(pv, "apply") === 11, "hand-edited piano: skipped with a reason, 11 to apply", hv2 && [hv2.act, hv2.why]);
  V.bulk({ bar: 1, bars: 2, amt: 50, scope: "all" });
  ok(J(V.clips("piano")[1].notes) === hpn && J(V.D.project().tracks[0].clips[0]) === uk0, "the hand-edited piano and the played ukulele (not band) are untouched");

  // ---------- 5. 一部が失敗したら全体を変えない ----------
  var F = song(), jf = J(F.D.project()), bad = F.clips("bass")[2];
  Object.defineProperty(bad.ext, "qz", { configurable: true, get: function () { return undefined; }, set: function () { throw new Error("write failed (test)"); } });
  var rf = F.bulk({ bar: 1, bars: 2, amt: 50, scope: "all" });
  delete bad.ext.qz;
  ok(!rf.ok && /入れられ|失敗|write/.test(rf.why) && J(F.D.project()) === jf, "a write fails on 1 of 12: nothing is changed (all-or-nothing), a reason", rf.why);

  // ---------- 6. A59（ちがうノリが並ぶ）・A60（スイング）・JSON／ZIP／MIDI ----------
  var W6 = song(); W6.bulk({ bar: 1, bars: 2, amt: 50, scope: "sec", sec: W6.secId("Aメロ") }); W6.bulk({ bar: 2, bars: 1, amt: 100, scope: "sec", sec: W6.secId("サビ") });
  var gk = function (c) { var g = (c.ext.band.kind === "strum" ? c.ext.band.gvx : c.ext.xgen.gvx) || {}; return [g.amt, g.an]; };
  ok(J(W6.clips("bass").map(gk)) === J([[50, 0], [undefined, undefined], [100, 8]]) && B.clipState(W6.clips("bass")[1]) === "gen", "section by section: Aメロ 50% / Bメロ none / サビ 100% — each its own groove and anchor, Bメロ stays without", W6.clips("bass").map(gk));
  var js = W6.M.clean(JSON.parse(J(W6.D.project()))), rt = W6.M.parseRecordText(J(W6.M.toRecord(W6.D.project(), 5)));
  ok(W6.all().every(function (c) { var fj = W6.M.findClip(js, c.id), fr = rt.ok ? W6.M.findClip(rt.project, c.id) : null; return fj && fr && J(fj.clip) === J(c) && J(fr.clip) === J(c); }), "JSON and ZIP record round trips keep every clip");
  var mr = W6.M.midiExport(W6.D.project()), rf2 = REF.parse(mr.bytes); ok(mr.ok && rf2.errors.length === 0, "MIDI export OK");
};
