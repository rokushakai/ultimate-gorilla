// §347 A53〜A55: ⏪ あとから録る・🌊 自分のノリをベース・ドラム・ピアノへ・➡️ 録ったあとの「次にすること」
// 前半はリポジトリの外のスモーク（smoke-a53〜a55）をそのまま移したもの。後半（focus）は重点の確かめ
"use strict";
var H = require("./harness"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("retro");
  // ---------- A53: 最小スモーク（あとから録る: 控え → 直前の演奏を残す）（リポジトリの外のスモークから移した）----------
  function a53() {
    var ok = function (c, m, d) { H.ok(c, "A53: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, PPQ = M.PPQ; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 40000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
    function T(tick) { var P = host.player(), p = D.project(); return P.t0 + M.tickToSec(p, tick) - M.tickToSec(p, P.tick0); }
    var p = M.newProject({ name: "A53", bpm: 120, now: 53 }), T4 = M.barToTick(p, 4); p.tempo.points.push({ tick: T4, bpm: 90 }); p.tempo.meters.push({ tick: T4, num: 3, den: 4 });
    var bk = M.newTrack(p, "伴奏", M.synthInstrument("pad")); M.newMidiClip(p, bk, 0, M.barToTick(p, 8), [[0, 100, 48, 0.5]], "伴奏");
    D.xmas.host.newSong(p); D.xmas.host.back(); p = D.project();
    var before = J(p.tracks);
    D.playp.open("", null); Y.ui().manual = 0; Y.ui().inst = "uke"; Y.setChord("C"); host.render();
    ok(/data-pl="rplay"/.test(R.innerHTML) && /data-pl="rkeep"[^>]*disabled/.test(R.innerHTML), "panel: ▶ 伴奏を鳴らす・⏪ 残す (disabled while empty)");
    Y.act(host, "rplay"); ok(host.playing() && host.player().tag === Y.ui().retTok, "▶ plays the backing with its own tag (not recording)");
    var b2 = M.barToTick(p, 1), b3 = M.barToTick(p, 2);
    adv(T(b2) - 0.05); Y.strumAt(host, "down", T(b2), 0.9); adv(T(b2 + PPQ * 2) - 0.02); Y.strumAt(host, "up", T(b2 + PPQ * 2), 0.6);
    ok(Y.retCount(host) === 8 && !Y.rec(), "8 string hits in the buffer, no recording", Y.retCount(host));
    ok(J(D.project().tracks) === before, "song unchanged while playing");
    var pl = Y.retPlan(host);
    ok(pl.ok && pl.a === b2 && pl.b === b3 && pl.res.notes.length === 8, "plan: bar 2 only, 8 notes", pl.ok ? [pl.a, pl.b, pl.res.notes.length] : pl);
    ok(pl.ok && pl.res.notes[0][0] === 0 && Math.abs(pl.res.notes[4][0] - PPQ * 2) <= 2 && pl.res.notes[4][3] < pl.res.notes[0][3], "positions (beat 1 / beat 3) and velocity kept", pl.res && pl.res.notes.map(function (n) { return n[0] + ":" + n[3]; }));
    Y.act(host, "rkeep"); var p1 = D.project(), nt = p1.tracks.length, lc = Y.ui().last, f = M.findClip(p1, lc.cid);
    ok(f && f.clip.start === b2 && f.clip.notes.length === 8 && f.clip.ext.perf && f.clip.ext.perf.ret === 1 && Y.perfState(f.clip) === "ok", "⏪ kept: new clip at bar 2 with perf (strings)", f && [f.clip.start, f.clip.notes.length]);
    ok(J(p1.tracks.filter(function (t) { return t.id !== f.track.id; })) === before, "other tracks/clips unchanged");
    Y.act(host, "rkeep"); ok(D.project().tracks.length === nt && /もう残しました/.test(Y.ui().msg), "second ⏪ = nothing new (already kept)", Y.ui().msg);
    host.undo(); ok(!M.findClip(D.project(), lc.cid), "undo removes the kept clip");
    Y.act(host, "rkeep"); var lc2 = Y.ui().last; ok(lc2 && M.findClip(D.project(), lc2.cid), "after undo, ⏪ can keep it again");
    host.undo(); host.redo(); ok(M.findClip(D.project(), lc2.cid), "redo");
    // 長い休み（4 秒より長い）で区切る → いちばん新しいひとつながりだけ
    var b6 = M.barToTick(p, 5); adv(T(b6) - 0.02); Y.strumAt(host, "down", T(b6), 0.8);
    pl = Y.retPlan(host); ok(pl.ok && pl.a === b6 && pl.res.notes.length === 4, "a rest > 4 s splits: only the newest phrase (bar 6, 90 BPM 3/4 part)", pl.ok ? [pl.a, b6, pl.res.notes.length] : pl);
    ok(pl.ok && pl.b === M.barToTick(p, 6) && pl.b - pl.a === PPQ * 3, "bar length follows the 3/4 meter (tempo map)", pl.ok && pl.b - pl.a);
    // 画面が隠れた所で区切る
    var b7 = M.barToTick(p, 6); adv(T(b7) - 0.3); Y.retBreak(host); adv(T(b7) - 0.02); Y.strumAt(host, "down", T(b7), 0.8);
    pl = Y.retPlan(host); ok(pl.ok && pl.a === b7 && pl.res.notes.length === 4, "a page hide (screen lock) splits the phrase", pl.ok ? pl.a : pl);
    host.stopPlay();
    // ループ: 頭に戻ったら区切る（いちばん新しい回だけ）
    var p2 = D.project(); p2.practice = p2.practice || {}; p2.practice.loopOn = true; M.setLoop ? M.setLoop(p2, 0, M.barToTick(p2, 1)) : (p2.practice.loopA = 0, p2.practice.loopB = M.barToTick(p2, 1));
    Y.retReset(host); Y.act(host, "rplay"); var P0 = host.player(), L = M.tickToSec(p2, M.loopRange(p2).b) - M.tickToSec(p2, M.loopRange(p2).a);
    adv(P0.t0 + 0.5); Y.strumAt(host, "down", P0.t0 + 0.5, 0.9); adv(P0.t0 + L + 0.5); Y.setChord("F"); Y.strumAt(host, "down", P0.t0 + L + 0.5, 0.9);
    pl = Y.retPlan(host); ok(pl.ok && pl.res.notes.length === 4 && pl.res.notes.some(function (n) { return n[2] % 12 === 5; }), "loop: only the newest pass (F)", pl.ok ? pl.res.notes.map(function (n) { return n[2]; }) : [pl, M.loopRange(p2)]);
    host.stopPlay(); p2.practice.loopOn = false;
    // ピアノ: 押す・はなすで長さ。楽器を変えたら控えは空
    Y.act(host, "inst:piano"); ok(Y.retCount(host) === 0, "instrument change empties the buffer");
    Y.act(host, "rplay"); var P1 = host.player(), k0 = M.barToTick(D.project(), 0) + 0; adv(P1.t0 + 0.1);
    Y.keyOn(host, "a", 60, 0.9, P1.t0 + 0.5); Y.keyOn(host, "b", 64, 0.5, P1.t0 + 0.5); adv(P1.t0 + 1.0); Y.keyOff(host, "a", P1.t0 + 1.0); Y.keyOff(host, "b", P1.t0 + 1.5);
    pl = Y.retPlan(host); var lenA = pl.ok ? pl.res.notes.filter(function (n) { return n[2] === 60; })[0] : null, lenB = pl.ok ? pl.res.notes.filter(function (n) { return n[2] === 64; })[0] : null;
    ok(lenA && Math.abs(lenA[1] - PPQ) <= 3 && lenB && Math.abs(lenB[1] - PPQ * 2) <= 3 && lenA[3] === 0.9 && lenB[3] === 0.5, "piano: lengths (0.5 s / 1 s at 120) and velocities kept", [lenA, lenB]);
    Y.act(host, "rkeep"); var fp = M.findClip(D.project(), Y.ui().last.cid); ok(fp && fp.clip.ext.perf.inst === "piano", "piano clip kept");
    host.stopPlay();
    // 録っているあいだ・試聴のあいだは控えない
    Y.act(host, "inst:uke"); Y.retReset(host); Y.ui().mode = "new"; Y.act(host, "rec"); Y.tick(); var r = Y.rec(); adv(r.t0 + 0.1); Y.strumAt(host, "down", r.t0 + 0.2, 0.9); Y.act(host, "cancel");
    ok(Y.retCount(host) === 0, "not buffered while 🔴 recording");
    var shadow = JSON.parse(J(D.project())); host.hear(shadow, 0, M.barToTick(p, 2), {}); adv(host.player().t0 + 0.2); Y.strumAt(host, "down", host.player().t0 + 0.3, 0.9);
    ok(Y.retCount(host) === 0, "not buffered during a preview (shadow song)"); host.stopPlay();
    // 止まっているときは控えない
    Y.strumAt(host, "down", host.ac().currentTime, 0.9); ok(Y.retCount(host) === 0, "not buffered when the DAW is stopped");
    // 上限: 6000 音・5 分
    Y.retReset(host); Y.act(host, "rplay"); var P2 = host.player(), q;
    for (q = 0; q < 6100; q++) { Y.retPush(host, 0, 60, 0.8, P2.t0 + 0.001 * q, null); }
    ok(Y.ui().ret.ev.length === Y.RET_EV, "cap at 6000 events", Y.ui().ret.ev.length);
    Y.retPush(host, 0, 60, 0.8, P2.t0 + 400, null); ok(Y.ui().ret.ev.length === 1, "events older than 5 min are dropped", Y.ui().ret.ev.length);
    host.stopPlay();
  }

  // ---------- A54: 最小スモーク（演奏のノリをベース・ドラム・ピアノへ）（リポジトリの外のスモークから移した）----------
  function a54() {
    var ok = function (c, m, d) { H.ok(c, "A54: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, PPQ = M.PPQ, E = PPQ / 2; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
    var p = M.newProject({ name: "A54", bpm: 120, now: 54 }); p.tempo.meters.push({ tick: M.barToTick(p, 4), num: 3, den: 4 });
    // 弾いた ウクレレ（8 分・裏が 60 tick 遅い・表が強い）
    var uk = M.newTrack(p, "ウクレレ", M.synthInstrument("pluck")), un = [], ustr = [], b, k, s;
    for (b = 0; b < 2; b++) { for (k = 0; k < 8; k++) { var t0 = b * PPQ * 4 + k * E + (k % 2 ? 60 : 0); for (s = 0; s < 4; s++) { un.push([t0 + s * 6, 200, [67, 60, 64, 69][s], k % 2 ? 0.45 : (k % 4 === 0 ? 0.95 : 0.75)]); ustr.push(s); } } }
    var uc = M.newMidiClip(p, uk, 0, PPQ * 8, un, "弾いた");
    // ドラム（8 分・キック＋ハイハットが同時）・ベース（8 分の同じ高さの連打）・ピアノ（和音）・4 小節目から 3/4
    var dt = M.newTrack(p, "ドラム", M.drumInstrument()), dn = [], bn = [], pn = [];
    for (k = 0; k < 32; k++) { var tt = k * E; if (tt >= M.barToTick(p, 4)) { break; } dn.push([tt, 0, 42, 0.7]); if (k % 4 === 0) { dn.push([tt, 0, 36, 0.8]); } bn.push([tt, E - 20, 40, 0.7]); if (k % 2 === 0) { pn.push([tt, PPQ - 10, 60, 0.6], [tt, PPQ - 10, 64, 0.6], [tt, PPQ - 10, 67, 0.6]); } }
    dn.push([M.barToTick(p, 4) + E, 0, 42, 0.7]); // 3/4 の小節の 1 打
    var dc = M.newMidiClip(p, dt, 0, M.barToTick(p, 5), dn, "ドラム");
    var bt = M.newTrack(p, "ベース", M.synthInstrument("bass")), bc = M.newMidiClip(p, bt, 0, M.barToTick(p, 4), bn, "ベース");
    var pt = M.newTrack(p, "ピアノ", M.synthInstrument("epiano")), pc = M.newMidiClip(p, pt, 0, M.barToTick(p, 4), pn, "ピアノ");
    D.xmas.host.newSong(p); D.xmas.host.back(); p = D.project();
    function tr(nm) { return p.tracks.filter(function (t) { return t.name === nm; })[0]; }
    var ucid = tr("ウクレレ").clips[0].id, dcid = tr("ドラム").clips[0].id, bcid = tr("ベース").clips[0].id, pcid = tr("ピアノ").clips[0].id;
    var u0 = clip(ucid); u0.notes = M.cleanNotes(u0.notes); u0.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: u0.notes.map(function (n) { return [67, 60, 64, 69].indexOf(n[2]); }), raw: [], comp: 0, auto: 0, sig: Y.sigOf(u0.notes) };
    var D0 = J(clip(dcid).notes), B0 = J(clip(bcid).notes), P0 = J(clip(pcid).notes);
    // 型
    var g = Y.gvFromClip(p, u0, { bar: 1, bars: 2, grid: "8", name: "t" });
    ok(g.ok && g.gv.n === 16 && Math.abs(g.gv.off[1] - 0.125) < 0.01 && g.gv.off[0] === 0 && g.gv.acc[0] > 1 && g.gv.acc[1] < 1, "template: 8th grid, offbeat +1/8 of a step, accents", g.ok ? [g.gv.n, g.gv.off.slice(0, 4), g.gv.acc.slice(0, 4)] : g);
    D.playp.open(tr("ウクレレ").id, { cid: ucid, mode: "dub" }); var ui = Y.ui();
    ui.gvSrc = "c:" + ucid; ui.gvBars = 2; ui.gvGrid = "8"; ui.gvAmt = 100; ui.gvT = true; ui.gvA = true; ui.gvCid = dcid; host.render();
    ok(/dpl-gv/.test(R.innerHTML) && /data-pl="gvapply"/.test(R.innerHTML) && /data-pl="gvh:gn"/.test(R.innerHTML), "🌊 panel shown");
    var tgs = Y.gvTargets(host, ucid).map(function (x) { return x.kind; }).sort(); ok(J(tgs) === J(["bass", "drum", "keys"]), "targets = drums / bass / piano (not the source)", tgs);
    // 試聴は曲を変えない
    var snapAll = J(D.project().tracks); Y.act(host, "gvh:gn"); ok(J(D.project().tracks) === snapAll && host.playing(), "▶ ノリのあと plays a shadow (song unchanged)"); Y.stopHear(host);
    // ドラム 100%
    Y.act(host, "gvapply"); var d1 = clip(dcid).notes;
    var off = d1.filter(function (n) { return n[0] < M.barToTick(p, 4) && (n[0] - 60) % E === 0 && n[0] % E !== 0; }).length, onb = d1.filter(function (n) { return n[0] % E === 0 && n[0] < M.barToTick(p, 4); }).length;
    ok(off === 16 && onb === 24, "drums: offbeats +60 (16 hits), downbeats stay (kick+hat together)", [off, onb]);
    ok(J(d1.map(function (n) { return n[2]; }).sort()) === J(JSON.parse(D0).map(function (n) { return n[2]; }).sort()) && d1.length === JSON.parse(D0).length, "drums: same pitches / count");
    var hatOff = d1.filter(function (n) { return n[2] === 42 && n[0] === E + 60; })[0], hatOn = d1.filter(function (n) { return n[2] === 42 && n[0] === 0; })[0];
    ok(hatOff && hatOn && hatOff[3] < 0.7 && hatOn[3] > 0.7, "drums: accents (offbeat softer, beat 1 louder)", [hatOff, hatOn]);
    ok(d1.some(function (n) { return n[0] === M.barToTick(p, 4) + E; }), "3/4 bar (meter differs from the template): not moved");
    var rq = Y.qzOf(clip(dcid)); ok(rq && rq.gv && rq.moves.some(function (m) { return m.length === 7; }), "record = A48 v2 with gv and velocity before/after", rq && rq.gv);
    // もう一度（同じ）→ 二重にならない
    var once = J(clip(dcid).notes); Y.act(host, "gvapply"); ok(J(clip(dcid).notes) === once, "applying again = same result (no double correction)");
    ui.gvAmt = 50; Y.act(host, "gvapply"); ok(clip(dcid).notes.filter(function (n) { return (n[0] - 30) % E === 0 && n[0] % E !== 0 && n[0] < M.barToTick(p, 4); }).length === 16, "50% = +30 (computed from the original, not stacked)");
    // 🎯 補正をかけると、ノリを外した元から（二重にならない）
    var rqz = Y.qzApply(host, dcid, { grid: "8", amt: 100, sel: null, any: true }); var d2 = clip(dcid).notes;
    ok(rqz.ok && d2.every(function (n) { return n[0] % E === 0; }) && !Y.qzOf(clip(dcid)), "🎯 100% afterwards: on the grid, groove replaced (not doubled)", rqz.ok ? d2.slice(0, 6) : rqz);
    ui.gvAmt = 100; Y.act(host, "gvapply");
    // 外す → 元どおり（位置・強さ）
    Y.act(host, "gvrm"); ok(J(clip(dcid).notes) === D0 && !Y.qzOf(clip(dcid)), "remove: original positions and velocities");
    host.undo(); ok(J(clip(dcid).notes) === once, "undo (back to grooved)"); host.redo(); ok(J(clip(dcid).notes) === D0, "redo");
    // 手で直した音は外しても消さない
    Y.act(host, "gvapply"); var c3 = clip(dcid), hi = c3.notes.findIndex(function (n) { return n[2] === 42 && n[0] === E + 60; }); c3.notes[hi] = [E + 100, 0, 42, 0.3]; c3.notes = M.cleanNotes(c3.notes);
    var rm = Y.qzRemove(host, dcid, { sel: null }); var c4 = clip(dcid);
    ok(rm.ok && rm.undo.missing >= 1 && c4.notes.some(function (n) { return n[0] === E + 100 && n[3] === 0.3; }) && c4.notes.length === JSON.parse(D0).length, "hand-edited note kept when removing", rm.undo);
    // ベース（同じ高さの連打）・タイミングだけ
    ui.gvCid = bcid; ui.gvA = false; Y.act(host, "gvapply"); var b1 = clip(bcid).notes;
    ok(b1.length === 32 && b1.every(function (n) { return n[3] === 0.7 && n[2] === 40; }) && b1.filter(function (n) { return n[0] % E === 60; }).length === 16, "bass: timing only (velocity same), repeated same notes kept", b1.slice(0, 4));
    ok(b1.every(function (n, i) { return i === 0 || b1[i - 1][0] + b1[i - 1][1] <= n[0]; }), "bass: no overlapping same notes");
    // ピアノ（和音は一緒）・アクセントだけ
    ui.gvCid = pcid; ui.gvA = true; ui.gvT = false; Y.act(host, "gvapply"); var p1 = clip(pcid).notes, P0a = JSON.parse(P0);
    ok(J(p1.map(function (n) { return [n[0], n[1], n[2]]; })) === J(P0a.map(function (n) { return [n[0], n[1], n[2]]; })) && p1.some(function (n) { return n[3] !== 0.6; }), "piano: accent only (positions/pitches same, chord notes same velocity)", p1.slice(0, 6));
    ok(p1.filter(function (n) { return n[0] === 0; }).every(function (n, i, a) { return n[3] === a[0][3]; }), "piano: a chord keeps one velocity");
    // ⭐ 自分のパターンから
    ui.gvT = true; var mp = Y.myPatExtract(D.project(), clip(ucid), { bar: 1, bars: 1, name: "my" }); var sv = Y.myPatSave(mp.pat);
    var g2 = Y.gvFromPat(Y.myPatGet(mp.pat.id), "8"); ok(sv.ok && g2.ok && Math.abs(g2.gv.off[1] - 0.125) < 0.02, "template from ⭐ my pattern", g2.ok ? g2.gv.off.slice(0, 2) : g2);
    ui.gvSrc = "my:" + mp.pat.id; ui.gvCid = bcid; var pl2 = Y.gvPlan(host); ok(pl2.ok && pl2.moved >= 8, "plan from ⭐ my pattern on the bass", pl2.ok ? pl2.moved : pl2);
    // 曲の保存の記録（ZIP と同じ）
    var rt = M.parseRecordText(JSON.stringify(M.toRecord(D.project()))); var rp = rt && (rt.project || rt.data || rt); var f9 = rp && rp.tracks ? M.findClip(rp, bcid) : null;
    ok(f9 && J(f9.clip.notes) === J(clip(bcid).notes), "record round trip keeps the grooved notes", rt && Object.keys(rt));
  }

  // ---------- A55: 最小スモーク（録ったあとの「次にすること」）（リポジトリの外のスモークから移した）----------
  function a55() {
    var ok = function (c, m, d) { H.ok(c, "A55: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host; host.autoLat = function () { return 0; };
    function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 40000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
    var p = M.newProject({ name: "A55", bpm: 120, now: 55 }), bk = M.newTrack(p, "伴奏", M.synthInstrument("pad")); M.newMidiClip(p, bk, 0, M.barToTick(p, 8), [[0, 100, 48, 0.5]], "伴奏");
    D.xmas.host.newSong(p); D.xmas.host.back(); D.playp.open("", null); Y.ui().manual = 0;
    host.render(); ok(!/dpl-next/.test(R.innerHTML), "no next block before recording");
    Y.act(host, "rec"); Y.tick(); var r = Y.rec(); host.render(); ok(!/data-pl="nTake"/.test(R.innerHTML), "no next block while recording");
    adv(r.t0 + 0.01); Y.strumAt(host, "down", r.t0 + 0.02, 0.8); adv(r.t0 + 2.1); Y.strumAt(host, "down", r.t0 + 2.1, 0.8); adv(r.tEnd + 0.3);
    var cid = Y.ui().last.cid; host.render(); var h = R.innerHTML;
    ok(/dpl-next/.test(h) && /data-pl="nTake"/.test(h) && /data-pl="nPunch:1"/.test(h) && /data-pl="nPunch:4"/.test(h) && /data-pl="nQz:50"/.test(h) && /data-pl="nMidi"/.test(h), "next block: もう 1 テイク・小節 1〜4・すぐ補正・MIDI");
    ok(/data-pl="toPunch"/.test(h) && /data-pl="toQz"/.test(h) && /data-pl="toBand"/.test(h), "A46 buttons kept (✂️ 一部・細かく・🎸)");
    ok(!/data-pl="nInst:uke"/.test(h) && /data-pl="nInst:gtr"/.test(h) && /data-pl="nInst:drum"/.test(h), "next instrument: the others only");
    Y.act(host, "nQz:100"); var c = M.findClip(D.project(), cid).clip; ok(Y.qzOf(c) && /100% で拍に合わせました/.test(Y.ui().msg), "nQz:100 applies at once", Y.ui().msg);
    host.undo(); ok(!Y.qzOf(M.findClip(D.project(), cid).clip), "undo the quick correction");
    var savedCalled = 0; host.midiSave = function (cb) { savedCalled++; cb("<div>saved</div>"); return true; };
    Y.act(host, "nMidi"); host.render(); ok(Y.ui().mo && Y.ui().mo.ok && /書き出しました/.test(R.innerHTML) && /data-pl="nMidiSave"/.test(R.innerHTML) && D.state().view === "play", "MIDI made in the panel (no screen change)");
    Y.act(host, "nMidiSave"); host.render(); ok(savedCalled === 1 && /saved/.test(R.innerHTML), "💾 save goes through the DAW's save");
    Y.act(host, "nTake"); ok(Y.rec() && Y.rec().mode === "take" && Y.rec().cid === cid, "nTake starts a take on the same clip at once"); Y.act(host, "cancel");
    Y.act(host, "nInst:drum"); ok(Y.ui().inst === "drum" && Y.ui().mode === "new" && !Y.ui().tid && !Y.ui().last, "nInst: drum, 🆕, new track");
    var css = require("fs").readFileSync(require("path").join(__dirname, "..", "style.css"), "utf8"); ok(/\.dpl-next \.modal-btn \{ min-height: 44px; min-width: 44px; \}/.test(css), "44px buttons (CSS)");
  }

  // ---------- 重点 A53: 長さの上限（32 小節）・空のときは何もしない・押したまま画面が隠れた・残したクリップの JSON／ZIP／MIDI ----------
  function focus53() {
    var ok = function (c, m, d) { H.ok(c, "A53 focus: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, PPQ = M.PPQ, BAR = PPQ * 4; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 40000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
    function T(tick) { var P = host.player(), p0 = D.project(); return P.t0 + M.tickToSec(p0, tick) - M.tickToSec(p0, P.tick0); }
    var p = M.newProject({ name: "F53", bpm: 240, now: 153 }), bk = M.newTrack(p, "伴奏", M.synthInstrument("pad")); M.newMidiClip(p, bk, 0, BAR * 48, [[0, 100, 48, 0.5]], "伴奏");
    D.xmas.host.newSong(p); D.xmas.host.back(); p = D.project();
    D.playp.open("", null); Y.ui().manual = 0; Y.ui().inst = "uke"; Y.setChord("C");
    // 空 → ⏪ は何もしない
    var j0 = J(D.project()), e0 = Y.retKeep(host);
    ok(!e0.ok && /控えがありません/.test(e0.why) && J(D.project()) === j0, "⏪ with an empty buffer: refused with a reason, song unchanged", e0.why);
    // 40 小節つづけて弾く（240 BPM ＝ 1 小節 1 秒・休みなし）→ 残すのは最後の 32 小節だけ
    Y.act(host, "rplay"); var b;
    for (b = 0; b < 40; b++) { adv(T(b * BAR) - 0.02); Y.strumAt(host, "down", T(b * BAR), 0.8); }
    adv(T(40 * BAR) - 0.3);
    var pl = Y.retPlan(host);
    ok(pl.ok && pl.cut && pl.a === 8 * BAR && pl.b === 40 * BAR && pl.res.notes.length === 32 * 4, "40 bars played without a rest: only the last 32 bars (9〜40) are kept", pl.ok ? [pl.cut, pl.a / BAR, pl.b / BAR, pl.res.notes.length] : pl);
    ok(J(D.project()) === j0, "planning does not change the song");
    var kp = Y.retKeep(host), kc = M.findClip(D.project(), kp.cid);
    ok(kp.ok && kc && kc.clip.start === 8 * BAR && kc.clip.len === 32 * BAR && /最後の 32 小節/.test(Y.ui().last.text), "⏪ keeps bars 9〜40 and says it was cut to the last 32 bars", Y.ui().last && Y.ui().last.text);
    host.stopPlay();
    // 残したクリップ: JSON の往復・ZIP の記録・MIDI
    var js = M.clean(JSON.parse(J(D.project()))), rt = M.parseRecordText(J(M.toRecord(D.project(), 5))), fj = M.findClip(js, kp.cid), fr = rt.ok ? M.findClip(rt.project, kp.cid) : null;
    ok(fj && fr && J(fj.clip) === J(kc.clip) && J(fr.clip) === J(kc.clip) && fr.clip.ext.perf.ret === 1 && Y.perfState(fr.clip) === "ok", "the kept clip survives JSON and ZIP record round trips (perf.ret, strings valid)");
    var mr = M.midiExport(D.project()), rf = REF.parse(mr.bytes), nOn = 0; rf.tracks.forEach(function (tr) { nOn += REF.pairNotes(tr).notes.length; });
    ok(mr.ok && rf.errors.length === 0 && nOn === 1 + 32 * 4, "MIDI export: backing note + the 128 kept notes", nOn);
    // ピアノ: 押したまま画面が隠れた（pagehide）→ そこではなす・そこで区切る
    Y.act(host, "inst:piano"); Y.act(host, "rplay"); var P1 = host.player();
    adv(P1.t0 + 0.2); Y.keyOn(host, "k1", 60, 0.8, P1.t0 + 0.25); adv(P1.t0 + 1.0);
    env.key("pagehide"); var tHide = host.ac().currentTime;
    var held = Y.ui().ret.ev.filter(function (e) { return e.m === 60; })[0];
    ok(held && Math.abs(held.d - (tHide - (P1.t0 + 0.25))) < 0.03, "page hidden while a key is held: the note is released at that moment (length up to the hide)", held && [held.d, tHide - P1.t0 - 0.25]);
    ok(Y.ui().ret.brk.length >= 1, "page hidden: a break is recorded");
    adv(tHide + 0.5); Y.keyOn(host, "k2", 64, 0.7, tHide + 0.5); adv(tHide + 0.8); Y.keyOff(host, "k2", tHide + 0.8);
    pl = Y.retPlan(host);
    ok(pl.ok && pl.res.notes.length === 1 && pl.res.notes[0][2] === 64, "after the hide, ⏪ keeps only the phrase played after it", pl.ok ? pl.res.notes : pl);
    host.stopPlay();
    // 別の曲にしたら控えは空（前の曲の演奏を混ぜない）
    var q = M.newProject({ name: "other", bpm: 120, now: 154 }); M.newTrack(q, "伴奏", M.synthInstrument("pad")); D.xmas.host.newSong(q); D.xmas.host.back();
    ok(Y.retCount(host) === 0 && !Y.retPlan(host).ok, "another song: the buffer of the previous song is not used");
  }

  // ---------- 重点 A54: 🎯 のあとに 🌊（二重にならない）・コードを変えると「手で直した」→ 外すと作ったままに戻る・MIDI の強さ・失敗で曲は変わらない ----------
  function focus54() {
    var ok = function (c, m, d) { H.ok(c, "A54 focus: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, xh = D.xmas.host, PPQ = M.PPQ, BAR = PPQ * 4, E = PPQ / 2; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
    var p = M.newProject({ name: "F54", bpm: 120, now: 154 }); p.ext = { xmKey: 0, xmMode: "maj", xmChords: { "0": "I", "1": "vi", "2": "IV", "3": "V" } };
    var uk = M.newTrack(p, "ウクレレ", M.synthInstrument("pluck")), un = [], b, k, s;
    for (b = 0; b < 2; b++) { for (k = 0; k < 8; k++) { var t0 = b * BAR + k * E + (k % 2 ? 60 : 0); for (s = 0; s < 4; s++) { un.push([t0 + s * 6, 200, [67, 60, 64, 69][s], k % 2 ? 0.45 : 0.95]); } } }
    M.newMidiClip(p, uk, 0, BAR * 2, un, "弾いた");
    xh.newSong(p); xh.back(); p = D.project();
    var u0 = p.tracks[0].clips[0]; u0.notes = M.cleanNotes(u0.notes); u0.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: u0.notes.map(function (n) { return [67, 60, 64, 69].indexOf(n[2]); }), raw: [], comp: 0, auto: 0, sig: Y.sigOf(u0.notes) };
    var cfg = B.defCfg(); cfg.parts.gtr.on = false; cfg.parts.piano.on = false; var sn = xh.snapAll(); B.apply(D.project(), cfg, { kind: "all" }, {}); xh.commit(sn, "band");
    p = D.project(); var bass = B.bandTrack(p, "bass").clips[0], drum = B.bandTrack(p, "drums").clips[0], bcid = bass.id, dcid = drum.id, B0 = J(bass.notes), D0 = J(drum.notes);
    ok(B.clipState(bass) === "gen" && B.clipState(drum) === "gen", "band bass and drums made ('gen')");
    D.playp.open(p.tracks[0].id, { cid: u0.id, mode: "dub" }); var ui = Y.ui();
    ui.gvSrc = "c:" + u0.id; ui.gvBars = 2; ui.gvGrid = "8"; ui.gvAmt = 100; ui.gvT = true; ui.gvA = true;
    // 失敗: 元を選んでいない・どちらも OFF → ことわる・曲は変わらない
    var j0 = J(D.project()); ui.gvSrc = ""; ui.gvCid = dcid; var f1 = Y.gvApply(host); ui.gvSrc = "c:" + u0.id;
    ok(!f1.ok && J(D.project()) === j0, "no source: refused, song unchanged", f1.why);
    ui.gvT = false; ui.gvA = false; var f2 = Y.gvApply(host); ui.gvT = true; ui.gvA = true;
    ok(!f2.ok && /どちらか/.test(f2.why) && J(D.project()) === j0, "timing and accent both OFF: refused, song unchanged", f2.why);
    // 🌊 をドラムへ（元から）の結果
    ui.gvCid = dcid; Y.gvApply(host); var gOnly = J(clip(dcid).notes); host.undo();
    ok(J(D.project()) === j0, "↶ after 🌊: byte-identical to before");
    // 🎯 50% のあとに 🌊 → 🌊 を元から入れたのと同じ（二重にならない）
    var qz = Y.qzApply(host, dcid, { grid: "8", amt: 50, sel: null, any: true }); Y.gvApply(host);
    ok(J(clip(dcid).notes) === gOnly && !!Y.qzOf(clip(dcid)).gv, "🎯 50% then 🌊 = 🌊 from the original (the 🎯 correction is replaced, not stacked)", qz.why);
    // MIDI の強さ ＝ 🌊 のあとの強さ
    var mr = M.midiExport(D.project()), rf = REF.parse(mr.bytes), got = [], want = [];
    rf.tracks.forEach(function (tr) { REF.pairNotes(tr).notes.forEach(function (n) { got.push(n.key + ":" + n.vel); }); });
    D.project().tracks.forEach(function (t) { t.clips.forEach(function (c) { c.notes.forEach(function (n) { want.push(n[2] + ":" + Math.max(1, Math.min(127, Math.round(n[3] * 127)))); }); }); });
    ok(mr.ok && J(got.sort()) === J(want.sort()) && clip(dcid).notes.some(function (n) { return n[3] !== JSON.parse(D0).filter(function (o) { return o[2] === n[2]; })[0][3]; }), "MIDI export: velocities after 🌊 (every note)", [got.length, want.length]);
    // コードを変える: A54〜A55 では 🌊 を入れたベースは「手で直した」扱いでついてこなかった → §347 A56 から「ノリつき」でついてくる（ノリを入れなおす）。外すと「作ったまま」に戻り、ついてくる
    ui.gvCid = bcid; Y.gvApply(host); var bG = J(clip(bcid).notes);
    ok(B.clipState(clip(bcid)) === "groove", "🌊 on the band bass → 'groove' (A56: made + groove, no longer treated as hand-edited)", B.clipState(clip(bcid)));
    var cp = X.chordPlan(D.project(), { "1": "ii" }, "keep"), it = cp.items.filter(function (x) { return x.clip.id === bcid; })[0];
    ok(it && it.act === "regen" && it.rg && it.rg.gvx, "chord change plan regenerates the grooved bass with its groove (A56)", it && it.act);
    Y.qzRemove(host, bcid, { sel: null });
    ok(J(clip(bcid).notes) === B0 && B.clipState(clip(bcid)) === "gen", "remove 🌊: bass exactly as made, 'gen' again", B.clipState(clip(bcid)));
    cp = X.chordPlan(D.project(), { "1": "ii" }, "keep"); it = cp.items.filter(function (x) { return x.clip.id === bcid; })[0];
    ok(it && it.act === "regen", "now the chord change regenerates the bass again", it && it.act);
    // テイクのあるクリップ（弾いたピアノ）: 🌊 はいまのテイクだけ
    var pt = M.newTrack(D.project(), "ピアノ（弾いた）", M.synthInstrument("epiano")), pn = []; for (k = 0; k < 16; k++) { pn.push([k * E, E - 20, 60, 0.6]); }
    var pc = M.newMidiClip(D.project(), pt, 0, BAR * 2, pn, "ピアノ"); pc.ext.perf = { v: 2, inst: "piano", tun: "", src: "live", str: pc.notes.map(function () { return -1; }), passes: [], comp: 0, auto: 0, sig: Y.sigOf(pc.notes) };
    Y.addTake(pc, pc.notes.map(function (n) { return n.slice(); }), JSON.parse(J(pc.ext.perf)), "テイク B", 1);
    var tA = J(pc.ext.mtakes.list[0]);
    ui.gvCid = pc.id; var gp = Y.gvApply(host);
    ok(gp.ok && J(clip(pc.id).ext.mtakes.list[0]) === tA && Y.takesOf(clip(pc.id)).cur === "B" && !!Y.qzOf(clip(pc.id)), "🌊 on a clip with takes: only the current take (B) changes, take A is byte-identical", gp.why);
  }

  // ---------- 重点 A55: すぐ録るの安全（やめる・2 回押す・テイクが満杯・コードを録っている・消えたクリップ・範囲の外の小節）----------
  function focus55() {
    var ok = function (c, m, d) { H.ok(c, "A55 focus: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 40000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
    var p = M.newProject({ name: "F55", bpm: 120, now: 155 }), bk = M.newTrack(p, "伴奏", M.synthInstrument("pad")); M.newMidiClip(p, bk, 0, M.barToTick(p, 8), [[0, 100, 48, 0.5]], "伴奏");
    D.xmas.host.newSong(p); D.xmas.host.back(); D.playp.open("", null); Y.ui().manual = 0; Y.ui().inst = "uke"; Y.setChord("C");
    Y.act(host, "rec"); Y.tick(); var r = Y.rec(); adv(r.t0 + 0.01); Y.strumAt(host, "down", r.t0 + 0.02, 0.8); adv(r.tEnd + 0.3);
    var cid = Y.ui().last.cid, j0 = J(D.project());
    // もう 1 テイク → やめる: 曲は 1 バイトも変わらない
    Y.act(host, "nTake"); var r1 = Y.rec(); Y.act(host, "cancel");
    ok(r1 && J(D.project()) === j0 && !Y.rec(), "nTake then cancel: song byte-identical");
    // 2 回すばやく押す → 録音は 1 つだけ・テイクも 1 つだけ増える
    Y.act(host, "nTake"); var ra = Y.rec(); Y.act(host, "nTake"); var rb = Y.rec();
    ok(ra && rb === ra, "nTake twice: the second tap does not start another recording");
    adv(ra.t0 + 0.01); Y.strumAt(host, "down", ra.t0 + 0.02, 0.7); adv(ra.tEnd + 0.3);
    var c = M.findClip(D.project(), cid).clip;
    ok(Y.takesOf(c).list.length === 2 && D.state().undo.length >= 1, "…and exactly one take is added (A, B)", Y.takesOf(c).list.map(function (x) { return x.id; }));
    // 小節の範囲の外（99 小節目）→ 録らない・曲は変わらない
    var j1 = J(D.project()); Y.act(host, "nPunch:99");
    ok(!Y.rec() && J(D.project()) === j1 && /&#x26A0;/.test(Y.ui().msg + ""), "nPunch:99 (outside the clip): no recording, song unchanged, a warning", Y.ui().msg);
    // テイクが満杯（8 つ）→ すぐ録るボタンは出ない・押しても録らない
    var f = M.findClip(D.project(), cid), i; for (i = 0; i < 6; i++) { Y.addTake(f.clip, f.clip.notes.map(function (n) { return n.slice(); }), JSON.parse(J(f.clip.ext.perf)), "x" + i, i + 3); }
    host.render(); var j2 = J(D.project());
    ok(Y.takesOf(f.clip).list.length === 8 && !/data-pl="nTake"/.test(R.innerHTML) && !/data-pl="nPunch:/.test(R.innerHTML), "8 takes: the instant take / bar buttons are hidden", Y.takesOf(f.clip).list.length);
    Y.act(host, "nTake"); ok(!Y.rec() && J(D.project()) === j2 && Y.ui().msg.length > 0, "8 takes: nTake refuses with a reason, no recording, song unchanged", Y.ui().msg);
    // コードを録っているあいだ → すぐ録るは動かない
    Y.ui().ckbar = 1; Y.ui().ckbars = 2; Y.act(host, "ckrec"); Y.crecTick();
    ok(!!Y.ui().crec, "chord recording started");
    Y.ui().last = { cid: cid }; Y.act(host, "nPunch:1"); Y.act(host, "nTake");
    ok(!Y.rec() && !!Y.ui().crec, "during chord recording: nTake / nPunch do not start a second recording");
    Y.act(host, "ckcancel"); ok(J(D.project()) === j2, "chord recording cancelled: song unchanged");
    // 録ったクリップを ↶ で消したあと → すぐ録るは何もしない（落ちない）
    var e2 = H.load(), W2 = e2.window, D2 = W2.UGDaw, M2 = W2.UGDawModel, Y2 = W2.UGDawPlay, R2 = H.makeEl("div"); W2.UGArcade.start("daw", R2, {}); W2.UGXmas.needLoad = function () { return false; };
    var h2 = D2.playp.host; h2.autoLat = function () { return 0; };
    function adv2(to) { var P = D2.player(), ac = P ? P.ac : h2.ac(), g = 0; while (ac.currentTime < to && g++ < 40000) { ac.currentTime += 0.025; D2.pump(); Y2.tick(); } }
    var q = M2.newProject({ name: "F55b", bpm: 120, now: 156 }); M2.newMidiClip(q, M2.newTrack(q, "伴奏", M2.synthInstrument("pad")), 0, M2.barToTick(q, 4), [[0, 100, 48, 0.5]], "伴奏");
    D2.xmas.host.newSong(q); D2.xmas.host.back(); D2.playp.open("", null); Y2.ui().manual = 0; Y2.ui().inst = "uke"; Y2.setChord("C");
    Y2.act(h2, "rec"); Y2.tick(); r = Y2.rec(); adv2(r.t0 + 0.01); Y2.strumAt(h2, "down", r.t0 + 0.02, 0.8); adv2(r.tEnd + 0.3);
    h2.undo(); var j3 = J(D2.project()), thrown = null;
    try { Y2.act(h2, "nTake"); Y2.act(h2, "nPunch:1"); Y2.act(h2, "nQz:100"); h2.render(); } catch (ex) { thrown = ex; }
    ok(!thrown && !Y2.rec() && J(D2.project()) === j3 && !/data-pl="nTake"/.test(R2.innerHTML), "the recorded clip was undone: nTake / nPunch / nQz do nothing (no crash, no recording, song unchanged, no next block)", thrown && String(thrown));
    // MIDI 書き出し: 💾 は書き出したあとだけ
    var mo0 = 0; h2.midiSave = function () { mo0++; return true; }; Y2.ui().mo = null; Y2.act(h2, "nMidiSave");
    ok(mo0 === 0, "💾 before 📤: nothing is saved");
  }

  a53(); a54(); a55(); focus53(); focus54(); focus55();
};
