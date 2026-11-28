// §353 A69 歌メロ連動の自動編曲（主旋律の MIDI のリズム・休符・音域 → 伴奏の調整）
"use strict";
var H = require("./harness");
var S0 = require("./arr-song");
var C = require("./a69-cases");
var GOLD = require("./fixtures/a69-off-golden.json");
var ok = H.ok, J = S0.J;

module.exports = async function () {
  H.suite("a69");
  function mix(a, b) { var o = JSON.parse(J(a)), k; for (k in b) { if (b.hasOwnProperty(k)) { o[k] = b[k]; } } return o; }
  var BASE = { style: "b68", plan: "rich", mood: "bright", cx: 1, lead: "auto", arc: "std", dev: true, seed: 1 };
  var BASE4 = { style: "pop", plan: "rich", mood: "bright", cx: 1, lead: "auto", arc: "std", dev: true, seed: 1 };
  function boot(o) { var S = S0.boot(o || { meter: [12, 8], melody: "a69" }); S.h = S.D.xmas.host; S.D.state().view = "xmas"; S.X.ui.tab = "band"; S.B.ui().view = "arr"; S.act = function (v) { return S.U.act(S.h, v); }; S.html = function () { S.h.render(); return S.R.innerHTML; }; return S; }
  function plan(S, set) { var r = S.U.plan(S.p(), set); return r.ok ? r.shadow : null; }
  function melTrack(S) { return S.p().tracks.filter(function (t) { return t.name === "歌メロ"; })[0]; }
  function nonBand(proj) { return J(proj.tracks.filter(function (t) { return !(t.ext && t.ext.band); })); }

  var S = boot(), U = S.U;
  ok(typeof U.melodyTracks === "function" && typeof U.melodyMap === "function" && typeof U.melodyPick === "function", "UGArr.melodyTracks / melodyPick / melodyMap exist");
  ok(U.defSet().ml === "off" && U.defSet().mt === "", "default: 歌メロ連動 OFF, melody track 自動 (existing songs keep their behaviour)", [U.defSet().ml, U.defSet().mt]);
  ok(U.cleanSet({ ml: "act", mt: "t9" }).ml === "act" && U.cleanSet({ ml: "zzz" }).ml === "off" && U.cleanSet({}).ml === "off" && U.cleanSet({ mt: 5 }).mt === "", "cleanSet: ml off/nat/act only (old sets → off), mt is a string");

  // ---------- 1. OFF ＝ 旧版（v3.15）と同じ MIDI（72 通り）----------
  var bad = [], cs = C.list(), i;
  for (i = 0; i < cs.length; i++) {
    var c = cs[i], Sx = S0.boot(c.boot), r1 = Sx.U.plan(Sx.p(), c.set), r2 = Sx.U.plan(Sx.p(), mix(c.set, { ml: "off" }));
    var g = r1.ok ? C.sig(r1.shadow) : "ERR " + r1.why, g2 = r2.ok ? C.sig(r2.shadow) : "ERR " + r2.why;
    if (g !== GOLD.cases[c.id] || g2 !== g) { bad.push(c.id); }
  }
  ok(cs.length === 72 && bad.length === 0, "OFF: the MIDI of all 72 songs × styles × proposals equals v3.15 (no setting and ml:\"off\")", bad.slice(0, 5));

  // ---------- 2. 主旋律のトラック: 候補・自動・選ぶ・フォールバック ----------
  var S2 = boot(), p2 = S2.p();
  S2.apply(mix(BASE, { plan: "std" })); // 🎸 のバンドのトラック（候補でない）
  var dr = S2.M.newTrack(S2.p(), "ドラム", S2.M.drumInstrument ? S2.M.drumInstrument() : { type: "drum" }); if (dr.instrument) { dr.instrument.type = "drum"; } S2.M.newMidiClip(S2.p(), dr, 0, 5760, [[0, 120, 36, 0.8]], "ドラム");
  var hm = S2.M.newTrack(S2.p(), "ハモリ候補", S2.M.synthInstrument("pad")); S2.M.newMidiClip(S2.p(), hm, 0, 5760 * 4, [[0, 960, 60, 0.6], [1440, 960, 62, 0.6], [2880, 960, 64, 0.6]], "下の声");
  var cands = U.melodyTracks(S2.p()), names = cands.map(function (z) { return z.name; });
  ok(cands.length === 2 && names.indexOf("歌メロ") >= 0 && names.indexOf("ハモリ候補") >= 0, "candidates: only the two plain MIDI tracks (no drums, no 🎸 band tracks, no generated clips)", names);
  var pk = U.melodyPick(S2.p(), "");
  ok(pk && pk.name === "歌メロ" && pk.auto && pk.n === 2, "自動 with 2 candidates: one track only (the one named 歌メロ), not a mix", pk);
  var pk2 = U.melodyPick(S2.p(), hm.id);
  ok(pk2 && pk2.id === hm.id && !pk2.auto, "a chosen track is used", pk2 && pk2.name);
  ok(U.melodyPick(S2.p(), "nope").name === "歌メロ", "a missing chosen track falls back to 自動");
  var mapH = U.melodyMap(S2.p(), hm.id);
  ok(mapH && mapH.lo === 60 && mapH.hi === 64 && mapH.notes.length === 3, "the map uses that one track only (not mixed)", mapH && [mapH.lo, mapH.hi, mapH.notes.length]);
  // 主旋律の MIDI が無い → OFF と同じ（A68 のまま）
  var S2b = S0.boot({ meter: [12, 8], melody: false });
  ok(U.melodyPick(S2b.p(), "") === null, "no melody MIDI: no pick");
  var off2 = plan(S2b, BASE), nat2 = plan(S2b, mix(BASE, { ml: "nat" })), act2 = plan(S2b, mix(BASE, { ml: "act" }));
  ok(off2 && C.sig(off2) === C.sig(nat2) && C.sig(off2) === C.sig(act2), "no melody MIDI: 自然 and 積極的 fall back to the OFF arrangement (same MIDI)");

  // ---------- 3. メロディの時間の解析（12/8）----------
  var mp = U.melodyMap(S.p(), melTrack(S).id), mel = C.melNotes(S.p()), busy = C.busyOf(mel), end = S.M.barToTick(S.p(), 16);
  ok(mp && mp.notes.length === 121 && mp.lo === 64 && mp.hi === 79, "12/8: all 121 notes (with the double stops), range 64–79", mp && [mp.notes.length, mp.lo, mp.hi]);
  ok(J(mp.busy) === J(busy), "busy spans: overlapping notes (legato, double stops, notes over a bar or a chord change) are merged", [mp.busy.length, busy.length]);
  ok(J(mp.gaps) === J(C.gapsOf(busy, end)), "rests (gaps) = the song minus the busy spans");
  ok(mp.busy.some(function (z) { return z[0] < 11520 && z[1] > 11520; }), "the note from bar 2 over the bar line and the Am→F change is one busy span across tick 11520");
  ok(mp.gaps.some(function (g) { return g[0] === 12960 && g[1] === 14400; }) && mp.gaps.some(function (g) { return g[0] === 21600 && g[1] === 23040; }), "1-beat rests after the crossing note and after the long note (1 beat = dotted quarter in 12/8)");
  ok(mp.busy.some(function (z) { return z[0] === 34560 && z[1] === 37440; }), "legato (the first note overlaps the next by an eighth) is one span");
  ok(mp.beat === 1440 && mp.long >= 6, "12/8 beat = 1440; long notes (≥ 1 beat) counted", [mp.beat, mp.long]);
  var sec = {}; mp.secs.forEach(function (z) { sec[z.name] = z; });
  ok(sec["Aメロ"] && sec["Aメロ"].busy && sec["サビ"].busy && !sec["Bメロ"].busy, "sections: Aメロ and サビ are dense, Bメロ is not", mp.secs.map(function (z) { return [z.name, z.dens, z.cover, z.busy]; }));
  ok(sec["Bメロ"].dens < 0.5 && sec["Aメロ"].dens >= 1, "section density per beat (Aメロ ≥ 1, Bメロ < 0.5)", [sec["Aメロ"].dens, sec["Bメロ"].dens]);
  // 4/4・3/4・6/8
  var S4 = boot({ meter: [4, 4], melody: "a69" }), mp4 = U.melodyMap(S4.p(), melTrack(S4).id), s4 = {};
  mp4.secs.forEach(function (z) { s4[z.name] = z; });
  ok(mp4.beat === 960 && s4["Aメロ"].busy && s4["サビ"].busy && !s4["Bメロ"].busy && mp4.gaps.some(function (g) { return g[1] - g[0] >= 960; }), "4/4: beat 960, the same dense/sparse sections, 1-beat rests", mp4.secs.map(function (z) { return [z.name, z.dens, z.cover]; }));
  function tiny(meter, notes) { var Sx = S0.boot({ meter: meter, melody: false, bars: 4, secs: [["Aメロ", 4]] }), t = Sx.M.newTrack(Sx.p(), "歌", Sx.M.synthInstrument("pad")); Sx.M.newMidiClip(Sx.p(), t, 0, Sx.M.ticksPerBar({ num: meter[0], den: meter[1] }) * 4, notes, "歌"); return U.melodyMap(Sx.p(), t.id); }
  var m3 = tiny([3, 4], [[0, 960, 67, 0.7], [960, 960, 69, 0.7], [1920, 960, 71, 0.7], [2880, 2880, 72, 0.7]]);
  ok(m3.beat === 960 && m3.secs[0].dens === Math.round(4 / 12 * 100) / 100 && m3.long === 4, "3/4: beat 960, density per beat over 12 beats", [m3.beat, m3.secs[0].dens, m3.long]);
  var m68 = tiny([6, 8], [[0, 480, 67, 0.7], [480, 480, 69, 0.7], [960, 480, 71, 0.7], [1440, 2880, 72, 0.7]]);
  ok(m68.beat === 1440 && m68.secs[0].dens === Math.round(4 / 8 * 100) / 100 && m68.long === 1 && m68.busy.length === 1 && m68.busy[0][1] === 4320, "6/8: beat = dotted quarter (1440), note over the bar line kept in one span", [m68.beat, m68.secs[0].dens, m68.busy]);
  // クリップのずらし（offset）とクリップの終わりで切れる音
  var So = S0.boot({ meter: [4, 4], melody: false, bars: 4, secs: [["Aメロ", 4]] }), to = So.M.newTrack(So.p(), "歌", So.M.synthInstrument("pad")), co = So.M.newMidiClip(So.p(), to, 3840, 3840, [[0, 480, 60, 0.7], [960, 480, 62, 0.7], [3840, 480, 64, 0.7], [4800, 480, 65, 0.7]], "歌");
  co.offset = 960;
  var mo = U.melodyMap(So.p(), to.id);
  ok(mo.notes.length === 2 && mo.notes[0][0] === 3840 && mo.notes[1][0] === 3840 + 2880 && mo.lo === 62 && mo.hi === 64, "clip offset: notes before the offset and past the clip end are not heard, so not counted", mo.notes);

  // ---------- 4. 伴奏の調整（12/8・b68 リッチ ＝ ドラム・ベース・ピアノ・ギター ＋ ベル・ハープ）----------
  var pOff = plan(S, BASE), pNat = plan(S, mix(BASE, { ml: "nat" })), pAct = plan(S, mix(BASE, { ml: "act" }));
  var dOff = C.decor(pOff, mel, 1440, end), dNat = C.decor(pNat, mel, 1440, end), dAct = C.decor(pAct, mel, 1440, end);
  console.log("    12/8 decor  off " + J(dOff) + "\n                nat " + J(dNat) + "\n                act " + J(dAct));
  ok(dOff.n > 0 && dOff.over >= 0.3, "baseline (OFF): bell/harp notes often sound while the melody sings", dOff);
  ok(dNat.over <= 0.05 && dAct.over <= 0.05, "自然・積極的: almost no bell/harp note sounds while the melody sings (≤ 5 %)", [dNat.over, dAct.over]);
  ok(dNat.inGap >= 0.95 && dAct.inGap >= 0.95 && dNat.late === 0 && dAct.late === 0, "…they sit in the rests and end before the next sung note (120 ticks before)", [dNat.inGap, dAct.inGap, dNat.late, dAct.late]);
  ok(dAct.gapsResp > dOff.gapsResp && dAct.gapsResp >= dNat.gapsResp && dAct.gapsResp >= Math.ceil(dAct.gapsBig * 0.5), "積極的: answers in at least half of the ≥ 1-beat rests (more than OFF)", [dOff.gapsResp, dNat.gapsResp, dAct.gapsResp, dAct.gapsBig]);
  ok(dAct.n <= dOff.n, "積極的 does not pile up decorations (no more bell/harp notes than OFF)", [dOff.n, dAct.n]);
  ok(C.sigOf(pNat, "drums") === C.sigOf(pOff, "drums") && C.sigOf(pAct, "drums") === C.sigOf(pOff, "drums") && C.sigOf(pNat, "bass") === C.sigOf(pOff, "bass") && C.sigOf(pAct, "bass") === C.sigOf(pOff, "bass"), "drums and bass keep the original groove (identical MIDI)");
  var BP = mix(BASE, { style: "pop" }), pPo = plan(S, BP), pPn = plan(S, mix(BP, { ml: "nat" })); // ギター ＝ ポップス（ギターが主役で刻む）・ピアノ ＝ b68（ピアノが主役）
  var gOff = C.secDens(pPo, S.M, "gtr"), gNat = C.secDens(pPn, S.M, "gtr"), kOff = C.secDens(pOff, S.M, "piano"), kNat = C.secDens(pNat, S.M, "piano");
  console.log("    gtr/bar " + J(gOff) + " → " + J(gNat) + "  piano/bar " + J(kOff) + " → " + J(kNat));
  ok(gNat["Aメロ"] <= gOff["Aメロ"] && gNat["サビ"] < gOff["サビ"] && gNat["Bメロ"] === gOff["Bメロ"], "guitar (pop 12/8): fewer strokes where the melody is dense (サビ), unchanged in the sparse Bメロ", [gOff, gNat]);
  ok(C.sigOf(pPn, "drums") === C.sigOf(pPo, "drums") && C.sigOf(pPn, "bass") === C.sigOf(pPo, "bass"), "pop 12/8: drums and bass unchanged too");
  ok(kNat["サビ"] < kOff["サビ"] && kNat["Bメロ"] === kOff["Bメロ"], "piano: long chords where the melody is dense, unchanged in Bメロ", [kOff, kNat]);
  var ab0 = C.above(pOff, mel, ["piano", "str", "pad"]), ab1 = C.above(pNat, mel, ["piano", "str", "pad"]);
  console.log("    harmony at/above the sung note: off " + J(ab0) + " nat " + J(ab1));
  ok(ab1.share <= ab0.share, "harmony instruments do not climb over the melody more than before", [ab0.share, ab1.share]);
  var st0 = C.above(pPo, mel, ["str"]), st1 = C.above(pPn, mel, ["str"]);
  console.log("    strings at/above the sung note (pop 12/8): off " + J(st0) + " nat " + J(st1));
  ok(st0.k > 0 && st1.share <= 0.25 && st1.share < st0.share / 2, "strings: no longer moved up over the singer in the dense chorus (share at/above the sung note at least halved)", [st0.share, st1.share]);
  ok(J(C.melNotes(pNat)) === J(mel) && J(melTrack(S)) === J(pNat.tracks.filter(function (t) { return t.name === "歌メロ"; })[0]) && nonBand(pNat) === nonBand(pOff) && nonBand(pAct) === nonBand(pOff), "the melody MIDI and every non-band track are unchanged (the same as OFF)");
  ok(C.sig(plan(S, mix(BASE, { ml: "act" }))) === C.sig(pAct) && C.sig(plan(S, mix(BASE, { ml: "nat" }))) === C.sig(pNat), "same settings + same seed → the same MIDI");
  ok(C.sig(pNat) !== C.sig(pOff) && C.sig(pAct) !== C.sig(pNat), "OFF, 自然 and 積極的 give different arrangements");
  ok(C.sig(plan(S, mix(BASE, { ml: "nat", seed: 2 }))) === C.sig(plan(S, mix(BASE, { ml: "nat", seed: 2 }))), "another seed is reproducible too");
  // 4/4・ポップス・リッチ（ベル・ストリングス）
  var mel4 = C.melNotes(S4.p()), end4 = S4.M.barToTick(S4.p(), 16), q0 = plan(S4, BASE4), q2 = plan(S4, mix(BASE4, { ml: "act" }));
  var e0 = C.decor(q0, mel4, 960, end4), e2 = C.decor(q2, mel4, 960, end4);
  console.log("    4/4 decor off " + J(e0) + " act " + J(e2));
  // 4/4 のポップス: ベルは A・B メロで休む・ハープは無い → 積極的は A・B メロでピアノが応答（休符に始まるピアノの音）
  var big4 = C.gapsOf(C.busyOf(mel4), end4).filter(function (g) { return g[1] - g[0] >= 960 && g[1] < end4 && g[0] > 0; });
  function pianoIn(proj) { return big4.filter(function (g) { return C.notesOf(proj, "piano").some(function (n) { return n[0] >= g[0] && n[0] < g[1]; }); }).length; }
  var e2p = C.decor(q2, mel4, 960, end4, ["bell", "harp", "piano"]);
  console.log("    4/4 rests answered by piano: off " + pianoIn(q0) + " act " + pianoIn(q2) + " / " + big4.length);
  ok(e2.over <= 0.05 && e2.late === 0, "4/4 積極的: no bell over the melody, bell notes end before the next sung note", [e0, e2]);
  ok(pianoIn(q2) > pianoIn(q0) && e2.gapsResp + pianoIn(q2) >= Math.ceil(big4.length * 0.5), "4/4 積極的: answers (bell in the chorus, piano where the bell rests) in at least half of the ≥ 1-beat rests", [pianoIn(q0), pianoIn(q2), e2.gapsResp, big4.length]);
  ok(C.sigOf(q2, "drums") === C.sigOf(q0, "drums") && C.sigOf(q2, "bass") === C.sigOf(q0, "bass"), "4/4: drums and bass unchanged (groove kept)");
  // 応答の音 ＝ その小節のコードの構成音
  var Xc = S.X, chordBad = 0;
  ["bell", "harp"].forEach(function (pid) { C.notesOf(pAct, pid).forEach(function (n) { var g = C.gapsOf(busy, end).filter(function (z) { return n[0] >= z[0] && n[0] < z[1]; })[0]; if (!g) { return; } var b = S.M.tickToBar(pAct, n[0]).bar - 1, ch = Xc.chordOf(0, pAct.ext.xmChords[String(b)]); if (ch.pcs.indexOf(n[2] % 12) < 0 && !C.notesOf(pOff, pid).some(function (o) { return o[0] === n[0] && o[2] === n[2]; })) { chordBad++; } }); });
  ok(chordBad === 0, "added answer notes are chord tones of their bar", chordBad);

  // ---------- 5. 確定・↶ ↷・作りなおし・手直し・トラック数 ----------
  var S5 = boot(), j5 = S5.json(), u5 = S5.D.state().undo.length;
  var ra = S5.apply(mix(BASE, { ml: "nat" }));
  ok(ra.ok && C.sig(S5.p()) === C.sig(pNat) && S5.D.state().undo.length === u5 + 1, "✅ (自然) = the preview MIDI, one undo step");
  ok(S5.p().ext.band.arr.ml === "nat", "the choice is remembered with the song (p.ext.band.arr.ml)");
  var j5b = S5.json(); S5.h.undo(); ok(S5.json() === j5, "↶: byte-identical to before"); S5.h.redo(); ok(S5.json() === j5b, "↷: 自然 again");
  // コードを変える → バンドのクリップをそのときの歌メロで作りなおす ＝ コードを変えてから作ったときと同じ
  S5.chord({ 2: "ii" });
  var S5c = boot(); S5c.chord({ 2: "ii" }); var fresh = plan(S5c, mix(BASE, { ml: "nat" }));
  ok(["bell", "harp", "piano"].every(function (pid) { return C.sigOf(S5.p(), pid) === C.sigOf(fresh, pid); }), "chord change: bell/harp/piano are regenerated with the melody rules = the same as arranging after the change", ["bell", "harp", "piano"].map(function (pid) { return C.sigOf(S5.p(), pid) === C.sigOf(fresh, pid); }));
  ok(C.decor(S5.p(), mel, 1440, end).over <= 0.05, "…still no decoration over the melody after the chord change");
  // 主旋律を変える → もう一度 ✅ ＝ 新しい歌メロに合わせる（作ったままのクリップは作りなおせる）
  var mt5 = melTrack(S5), cl5 = mt5.clips[0], sn5 = S5.h.snapAll();
  cl5.notes = cl5.notes.filter(function (n) { return n[0] < 46080 || n[0] >= 46080 + 5760 * 2; }); S5.h.commit(sn5, "歌メロ");
  var mel5 = C.melNotes(S5.p()), ra5 = S5.apply(mix(BASE, { ml: "act" })), d5 = C.decor(S5.p(), mel5, 1440, end);
  ok(ra5.ok && d5.over <= 0.05 && d5.late === 0 && C.decor(S5.p(), mel5, 1440, end).gapsResp >= 1, "melody edited (2 chorus bars removed) → ✅ again follows the new melody", d5);
  ok(ra5.items ? !ra5.items.some(function (it) { return it.act === "keep"; }) : true, "…the generated clips are regenerated (not treated as hand-edited)");
  // 手で直したベルのクリップは残す
  var bellT = S5.p().tracks.filter(function (t) { return t.ext && t.ext.band === "bell"; })[0], bc = bellT && bellT.clips.filter(function (z) { return z.notes.length; })[0];
  if (bc) { var sn6 = S5.h.snapAll(); bc.notes[0][2] += 1; S5.h.commit(sn6, "手で直した"); }
  var handN = bc ? J(bc.notes) : "", rk = S5.apply(mix(BASE, { ml: "nat" }));
  ok(bc && rk.ok && S5.p().tracks.filter(function (t) { return t.ext && t.ext.band === "bell"; })[0].clips.some(function (z) { return J(z.notes) === handN; }), "a hand-edited bell clip is kept by ✅ (自然)");
  // トラック 16 本: 歌メロ連動はトラックを足さない
  var d0 = U.design(S.p(), BASE), d1 = U.design(S.p(), mix(BASE, { ml: "act" }));
  ok(d0.ok && d1.ok && d0.tracks === d1.tracks && d1.tracks <= 16, "積極的 adds no track (same track count as OFF, ≤ 16)", [d0.tracks, d1.tracks]);
  var S16 = boot(), k16; for (k16 = S16.p().tracks.length; k16 < 14; k16++) { S16.M.newTrack(S16.p(), "空き" + k16, S16.M.synthInstrument("pad")); }
  var w0 = U.design(S16.p(), BASE), w1 = U.design(S16.p(), mix(BASE, { ml: "act" }));
  ok(w0.ok === w1.ok && (w0.why || "") === (w1.why || ""), "near 16 tracks: the same answer as OFF (A68's limit unchanged)", [w0.why, w1.why]);

  // ---------- 6. 書き出し・保存の互換 ----------
  var mx = S5.M.midiExport(S5.p()), mr = mx && mx.bytes ? S5.M.midiRead(mx.bytes, "a69.mid") : null;
  ok(mx && mx.bytes && mr && mr.ok, "MIDI export: ok and readable", mr && mr.why);
  var rec = JSON.parse(J(S5.M.toRecord(S5.p(), 1)));
  ok(J(rec.project ? rec.project.tracks : rec.tracks) === J(S5.p().tracks), "JSON record keeps every track");
  var zx = await new Promise(function (res) { S5.D.pack.exportZip(res); });
  ok(zx && zx.ok && zx.blob, "ZIP export: ok", zx && zx.why);
  var old = { v: 1, style: "b68", mood: "bright", cx: 1, lead: "auto", arc: "std", use: U.defSet().use, plan: "rich", dev: true, seed: 1 };
  ok(U.cleanSet(old).ml === "off" && C.sig(plan(S, old)) === C.sig(pOff), "a v3.15 saved choice (no ml) opens as OFF and makes the same MIDI");
  ok(!/melodyMap|"busy"|"gaps"/.test(S5.json()), "no analysis data is saved in the song");

  // ---------- 7. 画面・A68 の聴き比べ ----------
  var S7 = boot(), x7 = S7.html(); U = S7.U;
  ok(/data-xa="ml:off"/.test(x7) && /data-xa="ml:nat"/.test(x7) && /data-xa="ml:act"/.test(x7) && /歌メロ連動/.test(x7), "🪄: row 歌メロ連動 with OFF・自然・積極的");
  ok(/data-xa="ml:off"[^>]*aria-pressed="true"/.test(x7) || /dxm-chip on" data-xa="ml:off"/.test(x7), "OFF is selected by default");
  S7.act("ml:nat"); x7 = S7.html();
  ok(U.ui().set.ml === "nat" && /data-xa="mt:auto"/.test(x7) && /自動: 歌メロ/.test(x7), "自然: the melody track row shows 自動: 歌メロ", (x7.match(/自動:[^<]*/) || [""])[0]);
  S7.act("cmp:std"); var c7 = U.ui().cmp.cache.std;
  var S7b = boot(); S7b.apply(mix(U.ui().set, { plan: "std" }));
  ok(c7 && c7.ok && C.sig(c7.shadow) === C.sig(S7b.p()), "A68: the B preview uses 自然 and equals the ✅ result");
  S7.act("cmpStop"); S7.act("ml:act");
  ok(!U.ui().cmp.cache.std, "changing 歌メロ連動 drops the old previews");
  S7.act("cmp:std"); var sn7 = S7.h.snapAll(), mt7 = melTrack(S7); mt7.clips[0].notes[0][2] += 2; S7.h.commit(sn7, "歌メロ"); x7 = S7.html();
  ok(!U.ui().cmp.cache.std && /曲が変わった/.test(x7), "editing the melody drops the old previews (song fingerprint)");
  S7.act("cmpStop");
  var S7c = boot({ meter: [12, 8], melody: false }); U = S7c.U; S7c.act("ml:act"); var x7c = S7c.html();
  ok(/主旋律の MIDI がない/.test(x7c), "no melody MIDI: the screen says the usual arrangement is used");
  var S7d = boot(); var hm7 = S7d.M.newTrack(S7d.p(), "ハモリ候補", S7d.M.synthInstrument("pad")); S7d.M.newMidiClip(S7d.p(), hm7, 0, 5760, [[0, 960, 60, 0.6]], "下");
  U = S7d.U; S7d.act("ml:nat"); var x7d = S7d.html();
  ok(/data-xa="mt:auto"/.test(x7d) && x7d.indexOf('data-xa="mt:' + hm7.id + '"') >= 0 && /候補 2/.test(x7d), "two candidates: 自動 and each track can be chosen");
  S7d.act("mt:" + hm7.id); ok(U.ui().set.mt === hm7.id, "choosing a track sets mt");

  // ---------- 8. 音楽の安全（v3.16 の監査）: 応答の音だけを取り出す（post を包んで、rp なしと比べる・テストだけ）----------
  function answersOf(Sx, set) {
    var A = Sx.W.UGArr, orig = A.post, out = [];
    A.post = function (r, o) {
      var ar = o && o.ar;
      if (!ar || !ar.rp || r.drum) { return orig(r, o); }
      var o2 = {}, k; for (k in o) { if (o.hasOwnProperty(k)) { o2[k] = o[k]; } } o2.ar = JSON.parse(J(ar)); delete o2.ar.rp;
      var r2 = JSON.parse(J(r)); orig(r2, o2); var res = orig(r, o), have = {};
      r2.notes.forEach(function (n) { var q = n[0] + ":" + n[1] + ":" + n[2]; have[q] = (have[q] || 0) + 1; });
      r.notes.forEach(function (n) { var q = n[0] + ":" + n[1] + ":" + n[2]; if (have[q]) { have[q]--; } else { out.push([o.at + n[0], n[1], n[2], o.snd]); } });
      return res;
    };
    var r = Sx.U.plan(Sx.p(), set); A.post = orig;
    return { ans: out, shadow: r.ok ? r.shadow : null };
  }
  var CH8 = { I: [0, 4, 7], vi: [9, 0, 4], IV: [5, 9, 0], V: [7, 11, 2] };
  // 歌が小節の途中から戻る（休符が小節線 ＝ コードの変わり目をまたぐ）: 2 小節ごとに「頭から off 拍歌う → 休符 → 次の小節の res 拍目から歌う」
  function crossSong(meter, off, res) {
    var Sx = S0.boot({ meter: meter, melody: false }), tpb = Sx.M.ticksPerBar({ num: meter[0], den: meter[1] }), u = meter[0] % 3 === 0 && meter[1] === 8 ? 1440 : 960, ns = [], b, k;
    for (b = 0; b < 16; b += 2) {
      for (k = 0; k < off * (u / 480); k++) { ns.push([b * tpb + k * 480, 480, [72, 74, 76, 77][k % 4], 0.72]); }
      for (k = 0; k < 2 * (u / 480); k++) { ns.push([(b + 1) * tpb + res * u + k * 480, 480, [76, 74, 72, 71][k % 4], 0.72]); }
    }
    var t = Sx.M.newTrack(Sx.p(), "歌メロ", Sx.M.synthInstrument("pad")); Sx.M.newMidiClip(Sx.p(), t, 0, tpb * 16, ns, "歌メロ");
    Sx.tpb = tpb; return Sx;
  }
  var badX = [], nX = 0, lateX = [];
  [[[4, 4], 3, 1], [[4, 4], 3.5, 1], [[4, 4], 2.5, 0.5], [[3, 4], 2, 1], [[12, 8], 3, 1]].forEach(function (c) {
    ["nat", "act"].forEach(function (ml) {
      var Sx = crossSong(c[0], c[1], c[2]), r8 = answersOf(Sx, mix(BASE, { style: "ballad", ml: ml })), mel8 = C.melNotes(r8.shadow);
      r8.ans.forEach(function (n) {
        nX++; var b0 = Math.floor(n[0] / Sx.tpb), b1 = Math.floor((n[0] + n[1] - 1) / Sx.tpb), b, pc = ((n[2] % 12) + 12) % 12;
        for (b = b0; b <= b1; b++) { if (CH8[r8.shadow.ext.xmChords[String(b)]].indexOf(pc) < 0) { badX.push([c[0].join("/"), ml, n[0], n[2], r8.shadow.ext.xmChords[String(b)]]); } }
        var nx = mel8.filter(function (q) { return q[0] > n[0]; })[0]; if (nx && nx[0] - (n[0] + n[1]) < 240) { lateX.push([n[0], n[1], nx[0]]); }
      });
    });
  });
  ok(nX > 0 && badX.length === 0, "a rest over a chord change (the melody comes back inside the next bar): every answer note is a chord tone of each bar it sounds in", [nX, badX.slice(0, 4)]);
  ok(lateX.length === 0, "…and every answer ends at least 240 ticks before the next sung note", lateX.slice(0, 4));
  var S8 = boot({ meter: [4, 4], melody: "a69" }), r84 = answersOf(S8, mix(BASE, { style: "ballad", ml: "act" })), mel84 = C.melNotes(r84.shadow), end84 = S8.M.barToTick(r84.shadow, 16);
  var short84 = C.gapsOf(C.busyOf(mel84), end84).filter(function (g) { return g[0] > 0 && g[1] - g[0] >= 960 && g[1] - g[0] < 1920; }), crowd = [];
  short84.forEach(function (g) { var a = r84.ans.filter(function (n) { return n[0] >= g[0] && n[0] < g[1]; }); if (a.length > 2) { crowd.push([g, a.length]); } });
  ok(short84.length >= 3 && r84.ans.some(function (n) { return short84.some(function (g) { return n[0] >= g[0] && n[0] < g[1]; }); }) && crowd.length === 0, "4/4 積極的: a 1-beat rest gets at most 2 answer notes (16ths do not fill the whole rest)", [short84.length, crowd]);
  var longs = mel84.filter(function (n) { return n[1] - n[0] >= 960; }), allDec = r84.ans.concat(C.notesOf(r84.shadow, "bell")).concat(C.notesOf(r84.shadow, "harp"));
  ok(longs.length >= 3 && !allDec.some(function (n) { return longs.some(function (q) { return n[0] >= q[0] - 30 && n[0] < q[1]; }); }), "no answer or bell/harp note starts while a long sung note is held", longs.length);
  var bellA = r84.ans.filter(function (n) { return n[3] === "xm-glock"; }), mhi = Math.max.apply(null, mel84.map(function (n) { return n[2]; }));
  ok(bellA.length > 0 && bellA.every(function (n) { return n[2] > mhi && n[2] <= mhi + 15; }), "bell answers sit above the melody's top note, within about an octave of it", [mhi, bellA.map(function (n) { return n[2]; })]);
  var S8c = boot(), r8c = answersOf(S8c, mix(BASE, { ml: "act" })), harpA = r8c.ans.filter(function (n) { return n[3] === "xm-harp"; });
  ok(harpA.length > 0 && harpA.every(function (n) { return n[2] >= 55 && n[2] <= 84; }), "harp answers stay in the harp's middle range (55–84)", harpA.map(function (n) { return n[2]; }));
  var dOf = function (ml) { var d = U.design(S8c.p(), mix(BASE, { ml: ml })), o = {}; Object.keys(d.cfg.secs).forEach(function (id) { o[id] = d.cfg.secs[id].sv; }); return J(o); };
  ok(dOf("nat") === dOf("off") && dOf("act") === dOf("off"), "the section strength (A67 level: the chorus is louder) is the same as OFF");
};
