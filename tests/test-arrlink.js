// §349 A66: 楽器どうしの連携（キックとベース・役割分担・ボイシング・コードの色・ベルの隙間・12/8 のまとまり）。数値の確かめ（耳は別）
"use strict";
var H = require("./harness"), S0 = require("./arr-song");

module.exports = async function () {
  H.suite("a66");
  var ok = H.ok, J = S0.J;
  function setOf(S, o) { var s = S.U.defSet(), k; for (k in o || {}) { if (o.hasOwnProperty(k)) { s[k] = o[k]; } } return s; }
  // 同じ案から A66 の規則だけを外したもの（改善の前）
  function strip(cfg) { var c = JSON.parse(J(cfg)); Object.keys(c.ar || {}).forEach(function (k) { c.ar[k] = { st: c.ar[k].st, cx: c.ar[k].cx }; }); return c; }
  function make(o, setO, mode) {
    var S = S0.boot(o), d = S.U.design(S.p(), setOf(S, setO)), cfg = mode === "raw" ? strip(d.cfg) : (mode === "a41" ? S.B.defCfg() : d.cfg);
    var sn = S.host.snapAll(), r = S.B.apply(S.p(), cfg, { kind: "all" }, {}); if (r.ok) { S.host.commit(sn, "arr"); }
    S.d = d; S.r = r; return S;
  }
  var M4 = { meter: [4, 4] }, M12 = { meter: [12, 8] };

  // ---------- 1. 規則を組む ----------
  var D0 = S0.boot(M4), dd = D0.U.design(D0.p(), setOf(D0, { style: "pop", plan: "rich", mood: "bright" }));
  ok(dd.ok && dd.cfg.ar.bass && dd.cfg.ar.bass.kb === 1 && dd.cfg.ar.bass.ap && dd.cfg.ar.bell && dd.cfg.ar.bell.gap === 1 && J(dd.cfg.ar.bell.mr) === J([72, 76]), "design: bass locks to the kick (kb, ap), bell plays in gaps above the melody (gap, mr)", dd.ok ? dd.cfg.ar : dd.why);
  var gs = D0.U.design(D0.p(), setOf(D0, { style: "gospel" })), rk = D0.U.design(D0.p(), setOf(D0, { style: "rock" }));
  ok(gs.cfg.ar.piano.col >= 1 && !rk.cfg.ar.gtr.col && !(rk.cfg.ar.piano && rk.cfg.ar.piano.col), "colour: gospel piano 7ths; rock none", [gs.cfg.ar.piano.col, rk.cfg.ar.piano && rk.cfg.ar.piano.col]);

  // ---------- 2. キックとベース ----------
  [["4/4 pop", M4, { style: "pop" }], ["12/8 b68", M12, { style: "b68" }]].forEach(function (cs) {
    var A = make(cs[1], cs[2]), Bf = make(cs[1], cs[2], "raw"), ka = S0.kickBass(A), kb = S0.kickBass(Bf);
    ok(ka.on + ka.apShare >= 0.95 && ka.cover >= 0.9 && ka.ap >= 1, cs[0] + ": every bass note is on a kick or an approach note; kicks are covered", ka);
    ok(ka.on > kb.on + 0.2, cs[0] + ": more bass notes on the kick than without the rule", [kb.on, ka.on]);
  });
  var C0 = make(M4, { style: "pop", cx: 0 }), kc = S0.kickBass(C0);
  ok(kc.ap === 0 && kc.cover >= 0.9, "complexity simple: no approach notes (still on the kick)", kc);

  // ---------- 3. ピアノとギターの役割 ----------
  var PG = make(M4, { style: "pop", lead: "gtr" }), PG0 = make(M4, {}, "a41");
  var tA = S0.together(PG, "piano", "gtr"), t0 = S0.together(PG0, "piano", "gtr");
  ok(tA < t0, "guitar strums: piano and guitar attack together less often than the A41 default", [t0, tA]);
  ok(S0.density(PG, "piano") < S0.density(PG0, "piano"), "guitar strums: the piano plays fewer attacks (long chords)", [S0.density(PG0, "piano"), S0.density(PG, "piano")]);
  ok(S0.meanPitch(PG.notesOf("piano"), 55) - S0.meanPitch(PG.notesOf("gtr")) >= 5, "piano chords sit above the guitar (register)", [S0.meanPitch(PG.notesOf("piano"), 55), S0.meanPitch(PG.notesOf("gtr"))]);
  // v3.14 の公開前の確かめで見つけた: 6/8・12/8 の「長い和音」（sixEightPiano の密度 0）は付点 4 分ごとに鳴り、ギターの刻みと毎回重なっていた → 小節の頭（とコードの変わり目）だけ・次までのばす
  [[6, 8], [12, 8], [3, 4]].forEach(function (m) {
    var A = make({ meter: m }, { style: "pop", lead: "gtr", dev: false }), bars = 16, pb = S0.density(A, "piano"), tg = S0.together(A, "piano", "gtr");
    var hole = 0, ns = A.notesOf("piano"), bt = A.M.ticksPerBar({ num: m[0], den: m[1] }), b;
    for (b = 0; b < bars; b++) { if (!ns.some(function (n) { return n[0] <= b * bt + bt - 480 && n[0] + n[1] >= b * bt + bt - 480; })) { hole++; } }
    ok(A.d.cfg.ar.piano && A.d.cfg.ar.piano.lg === 1 && pb <= 1.01 && tg <= 1.01 && hole === 0, m.join("/") + " lead guitar: the piano holds one chord per bar (no gap), together with the guitar ≤ 1 per bar", { lg: A.d.cfg.ar.piano && A.d.cfg.ar.piano.lg, perBar: pb, together: tg, holes: hole });
  });
  var BR = make({ meter: [12, 8], bars: 16, secs: [["Aメロ", 4], ["ブリッジ", 4], ["サビ", 8]] }, { style: "pop", lead: "gtr" }), brs = BR.M.sectionsOf(BR.p())[1], brn = BR.notesOf("piano").filter(function (n) { return n[0] >= brs.tick && n[0] < brs.tick + brs.len; });
  ok(brn.length > 4 * 4, "the long-chord rule leaves other piano patterns alone (bridge arpeggio keeps its notes)", brn.length);

  // ---------- 4. ボイシング（既存の voice() ＝ 前の和音に近い転回。計測の結果、新しい規則は入れない ＝ GAME_DESIGN §349 A66 の結果）----------
  [["ballad", M4, "piano"], ["ballad", M4, "str"], ["gospel", M4, "piano"], ["b68", M12, "piano"]].forEach(function (cs) {
    var A = make(cs[1], { style: cs[0], plan: "rich", dev: false }), va = S0.voiceMove(A, cs[2], 55) /* セクションの音域の変化（A67 のサビ）は別 ＝ 展開なしで */, mx = S0.maxLeap(A, cs[2], 55);
    ok(va.n > 0 && va.move <= 2 && mx <= 7 && va.common >= 0.3, cs[0] + " " + cs[2] + ": chord changes move each voice ≤ 2 semitones on average, no voice leaps > 7, common tones kept", [va, mx]);
  });

  // ---------- 5. コードの色・オンコード ----------
  function pcsAt(S, pid, bar) { var t = S.M.barToTick(S.p(), bar), t1 = S.M.barToTick(S.p(), bar + 1), o = []; S.notesOf(pid).forEach(function (n) { if (n[0] >= t && n[0] < t1 && o.indexOf(n[2] % 12) < 0) { o.push(n[2] % 12); } }); return o.sort(function (a, b) { return a - b; }); }
  var G = make(M4, { style: "gospel" }), R = make(M4, { style: "rock" });
  ok(pcsAt(G, "piano", 0).indexOf(11) >= 0 && pcsAt(G, "piano", 3).indexOf(5) >= 0, "gospel: C → Cmaj7 (B), G → G7 (F) in the piano", [pcsAt(G, "piano", 0), pcsAt(G, "piano", 3)]);
  ok(pcsAt(R, "piano", 0).indexOf(11) < 0 && pcsAt(R, "piano", 3).indexOf(5) < 0, "rock: triads (no B on C, no F on G)", [pcsAt(R, "piano", 0), pcsAt(R, "piano", 3)]);
  ok(J(G.p().ext.xmChords) === J(S0.boot(M4).p().ext.xmChords), "colour does not change the song's chords");
  var G2 = make(M4, { style: "gospel", cx: 2 });
  ok(pcsAt(G2, "piano", 0).indexOf(2) >= 0, "gospel, detailed: a 9th (D on C)", pcsAt(G2, "piano", 0));
  var SL = make({ meter: [4, 4], chords: ["I_3", "vi", "IV", "V"] }, { style: "pop" }), b0 = SL.notesOf("bass").filter(function (n) { return n[0] === 0; })[0];
  ok(b0 && b0[2] % 12 === 4, "slash chord C/E: the bass plays E on the downbeat", b0);

  // ---------- 6. 12/8 のまとまり ----------
  var T12 = make(M12, { style: "b68" }), T6 = make(M12, { style: "b68" }, "raw"), ma = S0.m12(T12), mb = S0.m12(T6);
  ok(ma.acc >= 1.1 && mb.acc < 1.05, "12/8: the 1st dotted-quarter group is stronger than the 3rd (6/8 × 2 makes them equal)", [mb, ma]);
  ok(ma.rep <= 0.5 && mb.rep >= 0.9, "12/8: the bass does not repeat the same note on the 3rd group", [mb.rep, ma.rep]);

  // ---------- 7. ベル ----------
  var BL = make(M4, { style: "pop", plan: "rich", mood: "bright" }), bn = BL.notesOf("bell"), bar = 3840;
  ok(bn.length > 0 && bn.every(function (n) { return n[0] % bar !== 0; }), "bell: no attack on the downbeats (gaps)", bn.filter(function (n) { return n[0] % bar === 0; }).length);
  ok(bn.every(function (n) { return n[2] >= 79; }), "bell: above the melody (melody up to 76)", S0.range(BL, "bell"));

  // ---------- 8. 拍子 ----------
  [[4, 4], [3, 4], [6, 8], [12, 8]].forEach(function (m) {
    var A = make({ meter: m }, { style: "pop" }), k = S0.kickBass(A);
    ok(A.r.ok && k.nb > 0 && k.cover >= 0.9, m.join("/") + ": made, the bass follows the kick", A.r.ok ? k : A.r.why);
  });

  // ---------- 9. コードの追従・再現・見本 ----------
  var F = make(M12, { style: "gospel" }), j1 = F.tracks(); F.chord({ "1": "ii" });
  var bc = F.part("bass").clips[0];
  ok(bc.ext.xgen.ar && bc.ext.xgen.ar.kb && bc.ext.xgen.ar.kb.pat && S0.kickBass(F).cover >= 0.9, "Am → Dm: the bass is made again and still follows the kick (rule kept)", S0.kickBass(F));
  ok(pcsAt(F, "piano", 1).indexOf(0) >= 0, "Am → Dm: the gospel piano plays Dm7 (C)", pcsAt(F, "piano", 1));
  var F2 = make(M12, { style: "gospel" }); ok(F2.tracks() === j1, "same settings: same notes");
  var P = S0.boot(M12), pl = P.U.plan(P.p(), setOf(P, { style: "b68", plan: "rich" })); P.apply(setOf(P, { style: "b68", plan: "rich" }));
  ok(pl.ok && J(pl.shadow.tracks) === P.tracks(), "preview = result with the A66 rules");
  // 音域
  var RG = make(M4, { style: "pop", plan: "rich", mood: "bright" }), rb = S0.range(RG, "bass"), rp = S0.range(RG, "piano");
  ok(rb && rb[0] >= 28 && rb[1] <= 60 && rp && rp[0] >= 36 && rp[1] <= 96, "ranges: bass 28-60, piano 36-96", [rb, rp]);
};
