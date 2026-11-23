// §347 A47〜A49: ✂️ のプリロール・🎯 非破壊の補正（楽器ごと・範囲・手直しを消さない）・🎸 バンドのストロークのグルーヴ
// 前半はリポジトリの外のスモーク（smoke-a47〜a49）をそのまま移したもの。後半（focus）は重点の確かめ
"use strict";
var H = require("./harness");

module.exports = async function () {
  H.suite("qz2");
  // ---------- A47: 最小スモーク（プリロールつきの ✂️・テンポと拍子が途中で変わる曲）（リポジトリの外のスモークから移した）----------
  function a47() {
    var ok = function (c, m, d) { H.ok(c, "A47: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, PPQ = M.PPQ; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
    function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 20000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
    // 1〜2 小節 4/4・120 → 3 小節から 3/4・90
    var p = M.newProject({ name: "A47", bpm: 120, now: 47 }), T2 = PPQ * 4 * 2; p.tempo.points.push({ tick: T2, bpm: 90 }); p.tempo.meters.push({ tick: T2, num: 3, den: 4 });
    var bk = M.newTrack(p, "伴奏", M.synthInstrument("pad")); M.newMidiClip(p, bk, 0, M.barToTick(p, 6), [[0, 100, 48, 0.5]], "伴奏");
    // 弾いたクリップ（6 小節・小節ごとに C の和音 4 音・perf つき）を置く
    var gt = M.newTrack(p, "ウクレレ", M.synthInstrument("pluck")), ns = [], i, k;
    for (i = 0; i < 6; i++) { var t = M.barToTick(p, i); for (k = 0; k < 4; k++) { ns.push([t + k * 5, M.barToTick(p, i + 1) - t - k * 5, [67, 60, 64, 72][k], 0.7]); } }
    var c0 = M.newMidiClip(p, gt, 0, M.barToTick(p, 6), ns, "弾いた"); c0.ext.perf = { v: 2, inst: "uke", tun: "high", src: "live", str: ns.map(function (n, j) { return j % 4; }), passes: [], comp: 0, auto: 0, sig: "" };
    D.xmas.host.newSong(p); D.xmas.host.back(); p = D.project(); var cid = p.tracks[1].clips[0].id; c0 = clip(cid); c0.notes.sort(function (a, b) { return a[0] - b[0] || a[2] - b[2]; }); c0.ext.perf.sig = Y.sigOf(c0.notes);
    var origN = J(c0.notes);
    D.playp.open(p.tracks[1].id, { cid: cid, mode: "punch" }); Y.ui().manual = 0;
    Y.ui().pbar = 4; Y.ui().pbars = 1; Y.ui().proll = 2; host.render();
    ok(/data-pl="proll:2"/.test(R.innerHTML) && /プリロール 2 小節/.test(R.innerHTML), "preroll chips + 'プリロール 2 小節' shown");
    var pn = Y.plan(host), a = M.barToTick(p, 3), b = M.barToTick(p, 4);
    ok(pn.ok && pn.a === a && pn.b === b, "punch = bar 4 (3/4 after the change)", pn);
    D.clearLog(); Y.act(host, "rec"); Y.tick(); var r = Y.rec(), P = host.player();
    ok(P && P.tick0 === M.barToTick(p, 1), "playback starts 2 bars before (bar 2)", P && P.tick0);
    ok(Math.abs((r.t0 - P.t0) - (M.tickToSec(p, a) - M.tickToSec(p, M.barToTick(p, 1)))) < 1e-6, "t0 = the audio time of the punch start (tempo map: 120 → 90)", [r.t0 - P.t0, M.tickToSec(p, a) - M.tickToSec(p, M.barToTick(p, 1))]);
    // プリロール中に弾く（録らない）→ 範囲の中で 2 回（1 拍目・2 拍目）
    Y.setChord("F"); adv(r.t0 - 1.0); Y.strumAt(host, "down", r.t0 - 1.0, 0.8);
    adv(r.t0 - 0.01); Y.strumAt(host, "down", r.t0, 0.9); var beat2 = r.t0 + 60 / 90; adv(beat2 - 0.01); Y.strumAt(host, "up", beat2, 0.7);
    adv(r.tEnd + 0.3);
    var lg = D.log().filter(function (e) { return e.track === p.tracks[1].id; });
    ok(lg.some(function (e) { return e.tick >= M.barToTick(p, 1) && e.tick < a; }) && !lg.some(function (e) { return e.tick >= a && e.tick < b; }), "during preroll the old take plays; inside the range it is silent", lg.map(function (e) { return e.tick; }).slice(0, 12));
    var c = clip(cid), mt = c.ext.mtakes;
    ok(mt && mt.cur === "B" && mt.list.length === 2, "new take B", mt && mt.list.map(function (x) { return x.id; }));
    var inR = c.notes.filter(function (n) { return n[0] >= a && n[0] < b; });
    ok(inR.length === 8 && inR.every(function (n) { return [5, 9, 0].indexOf(n[2] % 12) >= 0; }), "inside: only the 2 strokes in the range (F), the preroll strum is not recorded", inR.map(function (n) { return [n[0] - a, n[2]]; }));
    ok(inR.filter(function (n) { return Math.abs(n[0] - a - PPQ) <= 60; }).length === 4 && inR.filter(function (n) { return n[0] - a < 60; }).length === 4, "strokes land on beat 1 and beat 2 of the 3/4 bar (90 BPM)", inR.map(function (n) { return n[0] - a; }));
    var O = JSON.parse(origN), outE = J(c.notes.filter(function (n) { return n[0] < a || n[0] >= b; })), outO = J(O.filter(function (n) { return n[0] < a || n[0] >= b; }).map(function (n) { return n[0] < a && n[0] + n[1] > a ? [n[0], a - n[0], n[2], n[3]] : n; }));
    ok(outE === outO, "outside the range = take A (notes ringing into the range stop at its head)");
    ok(c.notes.every(function (n) { return !(n[0] < a && n[0] + n[1] > a) && !(n[0] >= a && n[0] < b && n[0] + n[1] > b); }), "no note crosses the range edges");
    host.undo(); ok(J(clip(cid).notes) === origN && !clip(cid).ext.mtakes, "undo → original"); host.redo(); ok(clip(cid).ext.mtakes.cur === "B", "redo → take B");
    // キャンセル
    Y.takeUse(host, cid, "A"); var before = J(D.project().tracks); Y.act(host, "rec"); Y.tick(); r = Y.rec(); adv(r.t0 + 0.2); Y.strumAt(host, "down", r.t0 + 0.2, 0.8); Y.act(host, "cancel");
    ok(J(D.project().tracks) === before, "cancel during preroll punch: song unchanged");
    // 曲の頭に近い所: 2 小節目・プリロール 4 → 1 小節だけ
    Y.ui().pbar = 2; Y.ui().proll = 4; var pr = Y.prerollOf(D.project(), M.barToTick(p, 1));
    ok(pr.bars === 1 && pr.from === 0, "preroll is clamped at the song start", pr);
    // プリロールなし ＝ 前と同じ（カウントイン・muteClip）
    Y.ui().proll = 0; Y.ui().pbar = 4; D.clearLog(); Y.act(host, "rec"); Y.tick(); r = Y.rec(); P = host.player();
    ok(P && P.tick0 === a && !r.pre, "preroll 0 = count-in from the range head (as A44)"); Y.act(host, "cancel");
  }

  // ---------- A48: 最小スモーク（非破壊のクオンタイズ: ふつうの MIDI・楽器ごと・範囲・手直しを消さない）（リポジトリの外のスモークから移した）----------
  function a48() {
    var ok = function (c, m, d) { H.ok(c, "A48: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var PPQ = M.PPQ, BAR = PPQ * 4; function J(o) { return JSON.stringify(o); }
    var p = M.newProject({ name: "A48", bpm: 120, now: 48 });
    var pt = M.newTrack(p, "ピアノ", M.synthInstrument("pad")), dt = M.newTrack(p, "ドラム", M.drumInstrument()), bt = M.newTrack(p, "ベース", { type: "sample", prog: 33 });
    // ピアノ: 4 分の和音（3 音・少しばらけて・ずれ +50 / −40 / +70 / −30 tick）
    var pn = [], offs = [50, -40, 70, -30], i, k; for (i = 0; i < 4; i++) { for (k = 0; k < 3; k++) { pn.push([i * PPQ + 100 + offs[i] - 100 + k * 8, PPQ - 60, [60, 64, 67][k], 0.6 + k * 0.05]); } }
    pn[0][0] = 50; pn[1][0] = 58; pn[2][0] = 66; // 1 拍目を少しずらす
    var pc = M.newMidiClip(p, pt, 0, BAR * 2, pn, "ピアノ");
    var dc = M.newMidiClip(p, dt, 0, BAR, [[30, 0, 36, 0.9], [32, 0, 42, 0.6], [PPQ * 2 - 25, 0, 38, 0.8], [PPQ - 10, 0, 42, 0.5]], "ドラム");
    var bc = M.newMidiClip(p, bt, 0, BAR, [[20, PPQ - 40, 36, 0.8], [PPQ + 35, PPQ - 40, 43, 0.8], [PPQ * 2 - 15, PPQ, 36, 0.8]], "ベース");
    D.xmas.host.newSong(p); D.xmas.host.back(); p = D.project(); pt = p.tracks[0]; pc = pt.clips[0]; dt = p.tracks[1]; dc = dt.clips[0]; bt = p.tracks[2]; bc = bt.clips[0];
    ok(Y.qzKind(p, pt, pc) === "keys" && Y.qzKind(p, dt, dc) === "drum" && Y.qzKind(p, bt, bc) === "bass", "kinds: piano keys / drum / bass", [Y.qzKind(p, pt, pc), Y.qzKind(p, dt, dc), Y.qzKind(p, bt, bc)]);
    ok(!Y.qzWhy(p, pc, true) && !!Y.qzWhy(p, pc, false), "plain MIDI clip allowed from the piano roll (any), not from the play panel");
    var orig = J(pc.notes);
    var r = Y.qzCompute(p, pt, pc, { grid: "4", amt: 100, any: true });
    ok(r.ok && r.groups === 4 && r.moved === 4, "piano: 4 chord groups move", [r.groups, r.moved]);
    var g1 = r.items.filter(function (it) { return it.n[0] < PPQ / 2; }).map(function (it) { return it.n[0]; });
    ok(J(g1) === J([0, 8, 16]), "chord shape (8-tick roll) kept while moving to the beat", g1);
    ok(J(pc.notes) === orig, "compute does not change the clip");
    Y.qzWrite(pc, r);
    // 手で直す: 補正後の音を 1 つ動かす・1 つ足す・1 つ消す
    var moved = pc.notes.filter(function (n) { return n[0] === PPQ + 8 && n[2] === 64; })[0]; moved[0] += 120;
    pc.notes.push([PPQ * 3 + 240, 200, 72, 0.9]); var delN = pc.notes.filter(function (n) { return n[0] === PPQ * 2 + 16 && n[2] === 67; })[0]; pc.notes.splice(pc.notes.indexOf(delN), 1);
    pc.notes.sort(function (a, b) { return a[0] - b[0] || a[2] - b[2]; });
    var u = Y.qzUndoCompute(p, pt, pc, {}); Y.qzWrite(pc, u);
    var O = JSON.parse(orig);
    ok(u.ok && u.undo.missing === 2 && pc.notes.some(function (n) { return n[0] === PPQ + 128 && n[2] === 64; }) && pc.notes.some(function (n) { return n[2] === 72; }) && pc.notes.length === O.length, "remove: hand-moved note and added note stay, deleted note stays deleted", [u.undo, pc.notes.length, O.length]);
    ok(O.filter(function (n) { return !(n[2] === 64 && n[0] < PPQ + 60 && n[0] > PPQ - 60) && !(n[2] === 67 && n[0] > PPQ * 2 - 100 && n[0] < PPQ * 2 + 100); }).every(function (n) { return pc.notes.some(function (q) { return J(q) === J(n); }); }), "all other notes are back exactly at their original positions");
    ok(!Y.qzOf(pc), "record cleared after removing everything");
    // 範囲（小節）・選んだ音
    pc.notes = JSON.parse(orig); var rb = Y.qzCompute(p, pt, pc, { grid: "4", amt: 100, sel: { a: 0, b: PPQ * 2 - 100 }, any: true });
    ok(rb.ok && rb.moved === 2, "range: only the first 2 beats move", rb.moved);
    var rs = Y.qzCompute(p, pt, pc, { grid: "4", amt: 100, sel: { set: [0, 1, 2] }, any: true });
    ok(rs.ok && rs.moved === 1 && rs.items.filter(function (it) { return it.n[0] !== JSON.parse(orig)[it.i][0]; }).length === 3, "note selection: only the selected chord moves", rs.moved);
    // 50% → 100%（重ねない）
    Y.qzWrite(pc, Y.qzCompute(p, pt, pc, { grid: "4", amt: 50, any: true })); Y.qzWrite(pc, Y.qzCompute(p, pt, pc, { grid: "4", amt: 100, any: true }));
    ok(pc.notes.filter(function (n) { return n[2] === 60; }).every(function (n, j) { return n[0] === j * PPQ; }), "50% then 100% = 100% from the original (not stacked)", pc.notes.filter(function (n) { return n[2] === 60; }).map(function (n) { return n[0]; }));
    Y.qzWrite(pc, Y.qzUndoCompute(p, pt, pc, {})); ok(J(pc.notes) === orig, "remove → original exactly");
    // 戻すと重なる音は戻さない
    Y.qzWrite(pc, Y.qzCompute(p, pt, pc, { grid: "4", amt: 100, any: true })); pc.notes.push([JSON.parse(orig)[3][0], 100, 60, 0.5]); pc.notes.sort(function (a, b) { return a[0] - b[0] || a[2] - b[2]; });
    var u2 = Y.qzUndoCompute(p, pt, pc, {}); ok(u2.ok && u2.undo.collide >= 1 && u2.items.length === pc.notes.length, "restoring onto a same-pitch note is skipped (nothing deleted)", u2.undo);
    // ドラム: 打点ごと・長さ 0 のまま・同時の 2 打はいっしょに
    var rd = Y.qzCompute(p, dt, dc, { grid: "16", amt: 100, any: true });
    ok(rd.ok && rd.items.every(function (it) { return it.n[1] === 0 && it.n[0] % (PPQ / 4) === 0; }) && rd.items.filter(function (it) { return it.n[0] === 0; }).length === 2, "drums: hits on the 16th grid, length 0, kick+hat together", rd.items.map(function (it) { return it.n; }));
    // ベース: 1 音ずつ・長さはそのまま
    var rbs = Y.qzCompute(p, bt, bc, { grid: "4", amt: 100, any: true });
    ok(rbs.ok && rbs.items.every(function (it, j) { return it.n[1] === bc.notes[it.i][1] || it.n[1] < bc.notes[it.i][1]; }) && rbs.items.map(function (it) { return it.n[0]; }).join(",") === [0, PPQ, PPQ * 2].join(","), "bass: each note on the beat, lengths kept (or trimmed only to avoid overlap)", rbs.items.map(function (it) { return it.n; }));
    // 同じ高さの連打が同じ所に寄る → 消さない
    var q2 = M.newMidiClip(p, pt, BAR * 4, BAR, [[100, 30, 62, 0.7], [150, 30, 62, 0.7]], "連打"), rq = Y.qzCompute(p, pt, q2, { grid: "4", amt: 100, any: true });
    ok(rq.ok && rq.items.length === 2 && rq.skipped === 1, "two same-pitch notes snapping to the same beat: one stays (nothing deleted)", [rq.items.map(function (it) { return it.n; }), rq.skipped]);
    // A45 の記録（v1）: 直していたら外せない（理由）
    var lc = M.newMidiClip(p, pt, BAR * 6, BAR, [[10, 100, 60, 0.5]], "旧"); lc.ext.qz = { v: 1, grid: "16", amt: 100, orig: [[10, 100, 60, 0.5]], ostr: null, osig: "", h: "x" }; lc.notes = [[0, 100, 60, 0.5]];
    var ul = Y.qzUndoCompute(p, pt, lc, {}); ok(!ul.ok && /消さない/.test(ul.why), "legacy A45 record edited → refuse to remove, with reason", ul.why);
    // ピアノロールの 🎯 が出る
    D.state().view = "arr"; D.openEditor && D.openEditor(pc.id); 
  }

  // ---------- A49: 最小スモーク（バンドのギター・ウクレレのグルーヴ・起伏・差しかえ・フィルの付ける先）（リポジトリの外のスモークから移した）----------
  function a49() {
    var ok = function (c, m, d) { H.ok(c, "A49: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var xh = D.xmas.host, PPQ = M.PPQ, BAR = PPQ * 4; function J(o) { return JSON.stringify(o); }
    var p = M.newProject({ name: "A49", bpm: 110, now: 49 }); p.ext = { xmKey: 0, xmChords: {} }; var i;
    for (i = 0; i < 16; i++) { p.ext.xmChords[String(i)] = ["I", "vi", "IV", "V"][i % 4]; }
    M.addSection(p, { name: "Aメロ", bar: 1, bars: 8 }); M.addSection(p, { name: "サビ", bar: 9, bars: 8 });
    xh.newSong(p); xh.back(); p = D.project();
    // テンプレート由来のドラム（いちばん上のトラック・伴奏ジェネレーターの印つき）
    var tt = X.makeTrack(p, "@drum", "テンプレのドラム"); p.tracks.splice(p.tracks.indexOf(tt), 1); p.tracks.unshift(tt);
    var gr = X.genPart({ pat: "pop8", dens: 1, range: "mid", key: 0, kmode: "maj", chords: ["I", "vi", "IV", "V", "I", "vi", "IV", "V", "I", "vi", "IV", "V", "I", "vi", "IV", "V"], bars: 16, meter: { num: 4, den: 4 }, type: "A", seed: 3, snd: "@drum" });
    var tc = M.newMidiClip(p, tt, 0, BAR * 16, gr.notes, "テンプレ"); tc.ext.xgen = X.xgenOf(gr.r ? gr.r.set : gr.set); X.stampClip(tc, { t: "A" });
    var cfg = B.defCfg(); cfg.parts.piano.on = false; var snap = xh.snapAll(), r = B.apply(p, cfg, { kind: "all" }, {}); xh.commit(snap, "band");
    ok(r.ok && r.links === 1 && r.fillTo === "ドラム（バンド）", "fill goes to the band drums (not the template drums at the top)", [r.links, r.fillTo, r.linkSkip]);
    var lk = p.ext.xmLinks && p.ext.xmLinks[M.sectionsOf(p)[0].id]; ok(lk && lk.o.dt === B.bandTrack(p, "drums").id && lk.mask.every(function (q) { return q[0] !== tt.id; }), "link record keeps the band drum as target; template drums are not masked", lk);
    ok(/テンプレート・伴奏で作ったトラック 1 本/.test(B.tab(xh)), "band tab tells the template tracks apart");
    // グルーヴ 75（🥁）
    var g = B.bandTrack(p, "gtr"), before = J(g.clips.map(function (c) { return c.notes; }));
    function strokes(ns) { var out = [], cur = null; ns.forEach(function (n) { if (!cur || n[0] - cur.last > 60) { cur = { a: n[0], last: n[0], ns: [] }; out.push(cur); } cur.ns.push(n); cur.last = n[0]; }); return out; }
    var s0 = strokes(g.clips[0].notes);
    var gp = X.groovePlan(p, { amt: 75 }), gi = gp.items.filter(function (z) { return z.track === g; });
    ok(gp.ok && gi.length === 2 && gi.every(function (z) { return z.act === "regen" && !!z.perf; }), "groove plan includes the band guitar clips", gi.map(function (z) { return z.act + ":" + z.why; }));
    snap = xh.snapAll(); X.grooveApply(p, gp); xh.commit(snap, "groove");
    var s1 = strokes(g.clips[0].notes), sw = X.swingTicks(75);
    var offA = s0.filter(function (s) { return (s.a % PPQ) === PPQ / 2; }), offB = s1.filter(function (s) { return (s.a % PPQ) === PPQ / 2 + sw; });
    ok(offA.length > 0 && offA.length === offB.length, "8th off-beat strokes moved back by the swing amount", [offA.length, offB.length, sw]);
    ok(s1.every(function (s, k) { return s.ns.length === s0[k].ns.length && s.ns.every(function (n, j) { var o = s0[k].ns[j]; return Math.abs((n[0] - s.a) - (o[0] - s0[k].a)) <= 1 && n[2] === o[2] && n[3] === o[3]; }); }), "inside each stroke: string gaps (±1 tick rounding of 12ms), pitches and velocities unchanged", (function () { for (var k = 0; k < s1.length; k++) { var x1 = J(s1[k].ns.map(function (n) { return [n[0] - s1[k].a, n[2], n[3]]; })), x0 = s0[k] ? J(s0[k].ns.map(function (n) { return [n[0] - s0[k].a, n[2], n[3]]; })) : "none"; if (x1 !== x0) { return [k, s0.length, s1.length, x0, x1, s0[k] && s0[k].a, s1[k].a]; } } return null; })());
    ok(B.clipState(g.clips[0]) === "gen" && g.clips[0].ext.band.gv === 75, "still 'gen', groove remembered (band.gv 75)", [B.clipState(g.clips[0]), g.clips[0].ext.band.gv]);
    // コードを変えても同じノリ
    var cp = X.chordPlan(p, { "1": "ii" }, "keep"); X.chordApply(p, cp, 0, "maj"); s1 = strokes(g.clips[0].notes);
    ok(s1.filter(function (s) { return (s.a % PPQ) === PPQ / 2 + sw; }).length === offB.length, "after a chord change the swing stays");
    // 起伏（🏁 サビを 1 ＝ 静か）
    var sS = M.sectionsOf(p)[1], gS = g.clips.filter(function (c) { return c.start >= sS.tick; })[0], gA = g.clips.filter(function (c) { return c.start < sS.tick; })[0], nS = gS.notes.length, aJ = J(gA.notes);
    var ep = X.energyPlan(p, sS.id, 1); ok(ep.ok && ep.items.some(function (z) { return z.clip === gS && z.plan.strum; }), "energy plan includes the band guitar");
    snap = xh.snapAll(); X.energyApply(p, ep); xh.commit(snap, "energy");
    ok(gS.notes.length < nS && J(gA.notes) === aJ && gS.ext.band.dens === 0, "サビ guitar thinner (dens 0), Aメロ unchanged", [nS, gS.notes.length, gS.ext.band.dens]);
    // 手で直したギターは グルーヴで変えない
    gA.notes[0][3] = 0.31; var gp2 = X.groovePlan(p, { amt: 0 }), k2 = gp2.items.filter(function (z) { return z.clip === gA; })[0];
    ok(k2 && k2.act === "keep", "hand-edited band guitar is kept by the groove change", k2 && k2.act);
    // ↶
    var u0 = J(p.tracks); xh.undo(); ok(J(D.project().tracks) !== u0, "undo works"); xh.redo();
    // 🔁 差しかえの一覧 → 🎸
    X.ui.tab = "arr"; X.ui.asec = sS.id; X.ui.aclip = null; D.state().view = "xmas"; xh.render();
    ok(/data-xbsec="/.test(R.innerHTML) && /バンドで差しかえ/.test(R.innerHTML), "🔁 lists the band guitar with 🎸 バンドで差しかえ");
    B.openSec(sS.id); ok(B.ui().view === "secs" && B.ui().ssel === sS.id && B.ui().rng.kind === "secs", "openSec → band tab, section view, range = that section");
    // 選んだドラムだけ（テンプレのドラムを選ぶ → そこに付く）
    var lp = X.linkPlan(D.project(), M.sectionsOf(D.project())[0].id, { kinds: { drum: true }, dens: 1, str: 2, dt: tt.id });
    ok(lp.ok && lp.target.drum === "テンプレのドラム", "A29 with a chosen drum track uses exactly that track", lp.target);
    var lp2 = X.linkPlan(D.project(), M.sectionsOf(D.project())[0].id, { kinds: { drum: true }, dens: 1, str: 2, dt: "none" });
    ok(!lp2.ok, "dt none → no fill (no fallback to another drum)", lp2.why);
  }

  // ---------- 重点: 補正の ↶ ↷ がぴったり・JSON／ZIP の記録を通っても外せる・MIDI は補正後の位置・グルーヴの ↶ がぴったり ----------
  function focus() {
    var ok = function (c, m, d) { H.ok(c, "A47-49 focus: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div"), REF = require("./smf-ref");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, xh = D.xmas.host, PPQ = M.PPQ, BAR = PPQ * 4;
    function J(o) { return JSON.stringify(o); }
    function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
    var p = M.newProject({ name: "F48", bpm: 120, now: 148 }), pt = M.newTrack(p, "ピアノ", M.synthInstrument("pad")), pn = [], offs = [50, -40, 70, -30], i, k;
    for (i = 0; i < 4; i++) { for (k = 0; k < 3; k++) { pn.push([Math.max(0, i * PPQ + offs[i]) + k * 8, PPQ - 120, [60, 64, 67][k], 0.6]); } }
    M.newMidiClip(p, pt, BAR, BAR, pn, "ピアノ");
    D.xmas.host.newSong(p); D.xmas.host.back(); p = D.project();
    var cid = p.tracks[0].clips[0].id, orig = J(clip(cid).notes), j0 = J(D.project());
    // ↶ ↷ は曲全体で 1 バイトもちがわない
    var q = Y.qzApply(host, cid, { grid: "4", amt: 100, sel: null, any: true }), j1 = J(D.project());
    ok(q.ok && clip(cid).notes.filter(function (n) { return n[2] === 60; }).every(function (n, j) { return n[0] === j * PPQ; }), "piano roll 🎯 100%: chord roots on the beats", q.why);
    host.undo(); ok(J(D.project()) === j0, "↶: byte-identical to before the correction");
    host.redo(); ok(J(D.project()) === j1, "↷: byte-identical to the corrected song");
    // JSON の往復・ZIP の記録を通しても、記録が同じで、外すと元にぴったり戻る
    var js = M.clean(JSON.parse(J(D.project()))), rt = M.parseRecordText(J(M.toRecord(D.project(), 5)));
    [["JSON", js], ["ZIP record", rt.ok ? rt.project : null]].forEach(function (pair) {
      var f = pair[1] ? M.findClip(pair[1], cid) : null;
      ok(f && J(Y.qzOf(f.clip)) === J(Y.qzOf(clip(cid))) && J(f.clip.notes) === J(clip(cid).notes), pair[0] + " round trip: corrected notes and the record are the same", pair[0]);
      if (f) { var u = Y.qzUndoCompute(pair[1], f.track, f.clip, {}); Y.qzWrite(f.clip, u); ok(u.ok && J(f.clip.notes) === orig && !Y.qzOf(f.clip), pair[0] + " round trip: removing the correction there gives the original exactly", u.why); }
    });
    // MIDI は補正後の位置（音符の数も同じ）
    var mr = M.midiExport(D.project()), rf = REF.parse(mr.bytes), sc = rf.division / PPQ, got = [];
    rf.tracks.forEach(function (tr) { REF.pairNotes(tr).notes.forEach(function (n) { got.push([n.on, n.key]); }); });
    var want = clip(cid).notes.map(function (n) { return [Math.round((BAR + n[0]) * sc), n[2]]; });
    got.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); want.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    ok(mr.ok && rf.errors.length === 0 && J(got) === J(want), "MIDI export: the corrected positions, same note count", [got.length, want.length, rf.errors]);
    // 補正 50% を 3 回 → 100% → 50%: いつも元から計算（重ならない）
    Y.qzApply(host, cid, { grid: "4", amt: 50, sel: null, any: true }); var h50 = J(clip(cid).notes);
    Y.qzApply(host, cid, { grid: "4", amt: 50, sel: null, any: true }); Y.qzApply(host, cid, { grid: "4", amt: 50, sel: null, any: true });
    ok(J(clip(cid).notes) === h50, "50% applied 3 times = 50% once (never stacked)");
    // 🎸 バンドのグルーヴ（A49）: ↶ で曲全体がぴったり戻る・↷ でぴったり
    var e2 = H.load(), W2 = e2.window, D2 = W2.UGDaw, M2 = W2.UGDawModel, X2 = W2.UGXmas, B2 = W2.UGBand, R2 = H.makeEl("div"); W2.UGArcade.start("daw", R2, {}); X2.needLoad = function () { return false; };
    var xh2 = D2.xmas.host, p2 = M2.newProject({ name: "F49", bpm: 110, now: 149 }); M2.newTrack(p2, "メロディ", M2.synthInstrument("pad"));
    p2.ext = { xmKey: 0, xmChords: { "0": "I", "1": "vi", "2": "IV", "3": "V" } }; xh2.newSong(p2); xh2.back(); p2 = D2.project();
    var cfg = B2.defCfg(), sn = xh2.snapAll(); B2.apply(p2, cfg, { kind: "all" }, {}); xh2.commit(sn, "band");
    var g0 = J(D2.project()), gp = X2.groovePlan(D2.project(), { amt: 75 }); sn = xh2.snapAll(); X2.grooveApply(D2.project(), gp); xh2.commit(sn, "groove");
    var g1 = J(D2.project());
    ok(g1 !== g0 && B2.clipState(B2.bandTrack(D2.project(), "gtr").clips[0]) === "gen", "groove 75 applied, band guitar still 'gen'");
    xh2.undo(); ok(J(D2.project()) === g0, "groove ↶: byte-identical to before");
    xh2.redo(); ok(J(D2.project()) === g1, "groove ↷: byte-identical to the groove result");
    // グルーヴのあとの JSON の往復: ギターの弦（perf）が正しいまま
    var js2 = M2.clean(JSON.parse(J(D2.project()))), gc = B2.bandTrack(D2.project(), "gtr").clips[0], gj = M2.findClip(js2, gc.id);
    ok(gj && J(gj.clip.ext) === J(gc.ext) && W2.UGDawPlay.perfState(gj.clip) === "ok", "groove + JSON round trip: the guitar's string data is still valid");
  }

  a47(); a48(); a49(); focus();
};
