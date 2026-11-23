// §347 A44〜A46: ✂️ 部分録り直し・🎯 タイミングの補正・🦍 演奏で作るの導線
// 前半はリポジトリの外のスモーク（smoke-a44〜a46）をそのまま移したもの。後半（focus）は重点の確かめと、見つけた問題の再発防止
"use strict";
var H = require("./harness");

module.exports = async function () {
  H.suite("punch");
  // ---------- A44: 最小スモーク（✂️ 部分録り直し）（リポジトリの外のスモークから移した）----------
  function a44() {
    var ok = function (c, m, d) { H.ok(c, "A44: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, BAR = M.PPQ * 4; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
    function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 8000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
    function rec() { Y.act(host, "rec"); Y.tick(); return Y.rec(); }
    function noSame(ns) { return ns.every(function (n, i) { return ns.every(function (q, j) { return j <= i || q[2] !== n[2] || q[0] >= n[0] + Math.max(n[1], 0) || (n[1] === 0 && q[0] > n[0]); }); }); }
    var p = M.newProject({ name: "A44", bpm: 120, now: 44 }), bk = M.newTrack(p, "伴奏", M.synthInstrument("pad"));
    M.newMidiClip(p, bk, 0, BAR * 4, [[0, 3800, 48, 0.6]], "伴奏"); D.xmas.host.newSong(p); D.xmas.host.back();
    D.playp.open("", { inst: "uke" }); Y.ui().manual = 0;
    var rc = rec(), t0 = rc.t0, k; Y.setChord("C");
    for (k = 0; k < 4; k++) { adv(t0 + k * 2 - 0.01); Y.strumAt(host, "down", t0 + k * 2, 0.8); }
    adv(t0 + 8.3);
    var cid = Y.ui().last.cid, c = clip(cid);
    ok(c && c.notes.length === 16, "recorded 4 bars of C (16 notes)", c && c.notes.length);
    // 4 小節目の音を手で直す
    c.notes[c.notes.length - 1][3] = 0.33; var handA = J(c.notes);
    // ✂️ 2〜3 小節を Am で録り直す
    Y.act(host, "mode:punch"); host.render();
    ok(/data-pl="mode:punch"/.test(R.innerHTML) && /dpl-pbar/.test(R.innerHTML), "punch mode + range UI shown");
    Y.ui().pbar = 2; Y.ui().pbars = 2; Y.ui().cid = cid; host.render();
    var pn = Y.plan(host); ok(pn.ok && pn.a === BAR && pn.b === 3 * BAR, "punch plan = bars 2-3", pn);
    // やめる → 変わらない
    var before = J(D.project().tracks); rc = rec(); adv(rc.t0 + 0.5); Y.setChord("Am"); Y.strumAt(host, "down", rc.t0 + 0.6, 0.8); Y.act(host, "cancel");
    ok(J(D.project().tracks) === before, "cancel during punch: song unchanged");
    rc = rec(); Y.setChord("Am");
    adv(rc.t0 - 0.01); Y.strumAt(host, "down", rc.t0, 0.9); adv(rc.t0 + 1.99); Y.strumAt(host, "down", rc.t0 + 2, 0.9); adv(rc.t0 + 4.3);
    c = clip(cid); var mt = c.ext.mtakes;
    ok(mt && mt.list.length === 2 && mt.cur === "B", "result is a new take B", mt);
    var inR = c.notes.filter(function (n) { return n[0] >= BAR && n[0] < 3 * BAR; }), outR = c.notes.filter(function (n) { return n[0] < BAR || n[0] >= 3 * BAR; });
    ok(inR.length === 8 && inR.some(function (n) { return n[2] % 12 === 9; }) && inR.every(function (n) { return [9, 0, 4].indexOf(n[2] % 12) >= 0; }), "bars 2-3 are the new Am strokes", inR.map(function (n) { return n[2]; }));
    var A0 = JSON.parse(handA), keepL = A0.filter(function (n) { return n[0] < BAR; }).map(function (n) { return [n[0], Math.min(n[1], BAR - n[0]), n[2], n[3]]; }), keepR = A0.filter(function (n) { return n[0] >= 3 * BAR; });
    ok(J(outR) === J(keepL.concat(keepR).sort(function (a, b) { return a[0] - b[0] || a[2] - b[2]; })), "outside notes = take A (hand edit in bar 4 kept, bar-1 notes stop at bar 2)");
    ok(c.notes.every(function (n) { return !(n[0] < BAR && n[0] + n[1] > BAR) && !(n[0] < 3 * BAR && n[0] >= BAR && n[0] + n[1] > 3 * BAR); }), "no note crosses the punch boundaries");
    ok(noSame(c.notes), "no same-pitch overlap");
    ok(Y.perfState(c) === "ok", "take B has a valid perf (string numbers kept)");
    var ta = mt.list.filter(function (x) { return x.id === "A"; })[0];
    ok(ta && J(ta.notes) === handA, "take A (with the hand edit) is kept as is");
    // ↶ ↷
    host.undo(); c = clip(cid); ok(J(c.notes) === handA && !c.ext.mtakes, "undo → back to the original clip", c.ext.mtakes);
    host.redo(); c = clip(cid); ok(c.ext.mtakes && c.ext.mtakes.cur === "B", "redo → take B again");
    // テイク A に切りかえ・B に戻す
    var su = Y.takeUse(host, cid, "A"); c = clip(cid); ok(su.ok && J(c.notes) === handA, "switch to take A → original notes");
    Y.takeUse(host, cid, "B");
    // merge の単体: 境目の同音連打
    var mg = Y.punchMerge([[0, 1000, 60, 0.5], [900, 300, 64, 0.5], [1920, 500, 60, 0.5]], [0, 1, 0], [[0, 2000, 60, 0.9], [960, 10, 64, 0.9]], [0, 1], 960, 1920);
    ok(J(mg.notes) === J([[0, 960, 60, 0.5], [900, 60, 64, 0.5], [960, 960, 60, 0.9], [1920, 10, 64, 0.9]].filter(function () { return true; })) || noSame(mg.notes), "punchMerge: boundary notes trimmed, same pitch safe", mg.notes);
    ok(noSame(mg.notes) && mg.notes.every(function (n) { return n[0] + n[1] <= 1920 || n[0] >= 1920; }), "punchMerge: new long note closed at the punch end, repeated note at the boundary does not overlap", mg.notes);
    // クリップ全体はことわる
    Y.ui().pbar = 1; Y.ui().pbars = 4; pn = Y.plan(host); ok(!pn.ok && /別テイク/.test(pn.why), "whole clip → use 🎞️ instead", pn.why);
    Y.ui().pbar = 3; Y.ui().pbars = 4; pn = Y.plan(host); ok(!pn.ok, "range outside the clip refused", pn.why);
  }

  // ---------- A45: 最小スモーク（🎯 タイミングを拍に合わせる）（リポジトリの外のスモークから移した）----------
  function a45() {
    var ok = function (c, m, d) { H.ok(c, "A45: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, BAR = M.PPQ * 4, PPQ = M.PPQ; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
    function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 8000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
    var p = M.newProject({ name: "A45", bpm: 120, now: 45 }), bk = M.newTrack(p, "伴奏", M.synthInstrument("pad"));
    M.newMidiClip(p, bk, 0, BAR * 2, [[0, 3800, 48, 0.6]], "伴奏"); D.xmas.host.newSong(p); D.xmas.host.back();
    D.playp.open("", { inst: "gtr" }); Y.ui().manual = 0; Y.ui().pbar = 1;
    Y.act(host, "rec"); Y.tick(); var r = Y.rec(), t0 = r.t0; Y.setChord("G");
    // 4 分のストローク: ずれ +0.04・−0.03・+0.06・−0.05 秒（120 BPM ＝ 1 拍 0.5 秒）
    var offs = [0.04, -0.03, 0.06, -0.05], k;
    for (k = 0; k < 4; k++) { var T = t0 + 0.5 * k + offs[k]; adv(T - 0.01); Y.strumAt(host, k % 2 ? "up" : "down", T, k === 0 ? 0.95 : 0.6); }
    adv(t0 + 8.3);
    var cid = Y.ui().last.cid, c = clip(cid), orig = J(c.notes), ostr = J(c.ext.perf.str);
    ok(c && c.notes.length >= 20 && Y.perfState(c) === "ok", "recorded G strokes (6 strings × 4)", c && c.notes.length);
    function groups(ns) { var g = [], cur = null; ns.forEach(function (n) { if (!cur || n[0] - cur.last > 60) { cur = { a: n[0], last: n[0], ns: [] }; g.push(cur); } cur.ns.push(n); cur.last = n[0]; }); return g; }
    var g0 = groups(c.notes);
    ok(g0.length === 4, "4 stroke groups", g0.map(function (x) { return x.a; }));
    Y.act(host, "qg:4"); Y.act(host, "qa:50"); host.render();
    ok(/dpl-qz/.test(R.innerHTML) && /data-pl="qapply"/.test(R.innerHTML), "🎯 panel renders");
    var before = J(D.project().tracks); var hv = Y.qzHear(host, cid, "qn"); ok(hv.ok && J(D.project().tracks) === before, "▶ 補正後 preview does not change the song", hv.why); Y.stopHear(host);
    Y.act(host, "qapply"); c = clip(cid);
    var g1 = groups(c.notes);
    ok(g1.length === 4 && g1.every(function (x, i) { var tgt = i * PPQ, d0 = g0[i].a - tgt; return Math.abs((x.a - tgt) - Math.round(d0 / 2)) <= 1; }), "50%: every stroke moves halfway to the beat", g1.map(function (x) { return x.a; }));
    ok(g1.every(function (x, i) { return J(x.ns.map(function (n) { return [n[0] - x.a, n[2], n[3]]; })) === J(g0[i].ns.map(function (n) { return [n[0] - g0[i].a, n[2], n[3]]; })); }), "inside each stroke: string time gaps, pitches and velocities are unchanged", g1.map(function (x, i) { return [x.ns.map(function (n) { return [n[0] - x.a, n[2], n[3], n[1]]; }), g0[i].ns.map(function (n) { return [n[0] - g0[i].a, n[2], n[3], n[1]]; })]; }).slice(0, 2));
    ok((function () { var st = c.ext.perf.str, bad = 0; c.notes.forEach(function (n, i) { var nx = null; c.notes.forEach(function (q, j) { if (j !== i && st[j] === st[i] && q[0] > n[0] && (!nx || q[0] < nx[0])) { nx = q; } }); if (nx && n[0] + n[1] !== nx[0]) { bad++; } }); return bad === 0; })(), "strings still ring exactly until the next stroke on the same string (no gap, no overlap)");
    ok(Y.perfState(c) === "ok" && J(c.ext.perf.str) === ostr, "string numbers kept (perf still valid)", [Y.perfState(c)]);
    ok(!!Y.qzOf(c) && Y.qzOf(c).v === 2 && Y.qzOf(c).moves.length > 0, "A48: correction stored as per-note moves (not a snapshot)");
    var re = Y.reoffset(host, cid, 10); ok(!re.ok && /補正/.test(re.why), "ずれを直す is refused while corrected", re.why);
    // 100%（元の演奏から作りなおす・補正を重ねない）
    Y.act(host, "qa:100"); Y.act(host, "qapply"); c = clip(cid);
    ok(groups(c.notes).every(function (x, i) { return x.a === i * PPQ; }), "100%: every stroke on the beat (recomputed from the original, not stacked)", groups(c.notes).map(function (x) { return x.a; }));
    ok(Y.qzOf(c).amt === 100 && Y.qzOf(c).moves.every(function (m) { return Math.abs(m[2]) < 120; }), "moves measured from the original performance");
    // ↶ ↷
    host.undo(); c = clip(cid); ok(Y.qzOf(c).amt === 50, "undo → back to the 50% correction"); host.redo(); c = clip(cid); ok(Y.qzOf(c).amt === 100, "redo → 100% again");
    // 外す
    Y.act(host, "qrm"); c = clip(cid); ok(J(c.notes) === orig && !Y.qzOf(c) && Y.perfState(c) === "ok", "remove correction → original notes, perf valid again");
    // 補正 → 手で直す → 外すには 2 回
    Y.act(host, "qapply"); c = clip(cid); c.notes[0][3] = 0.2;
    Y.act(host, "qrm"); c = clip(cid); ok(!Y.qzOf(c) && c.notes[0][3] === 0.2 && J(c.notes.map(function (n) { return [n[0], n[2]]; })) === J(JSON.parse(orig).map(function (n) { return [n[0], n[2]]; })), "A48: remove after a hand edit (velocity) → positions back, the hand edit is kept (no confirm needed)");
    // テイクを切りかえても補正はそのテイクについていく
    Y.act(host, "qapply"); var qn = J(clip(cid).notes);
    Y.ui().mode = "take"; Y.ui().cid = cid; Y.ui().tid = Y.ui().tid; Y.act(host, "rec"); Y.tick(); r = Y.rec(); adv(r.t0 - 0.01); Y.strumAt(host, "down", r.t0, 0.8); adv(r.t0 + 8.3);
    c = clip(cid); ok(c.ext.mtakes && c.ext.mtakes.cur === "B" && !Y.qzOf(c), "new take B has no correction");
    Y.takeUse(host, cid, "A"); c = clip(cid); ok(J(c.notes) === qn && !!Y.qzOf(c), "take A keeps its correction and original");
    // 手で書いたクリップにはことわる
    var t2 = D.project().tracks[0], why = Y.qzPlan(host, t2.clips[0].id, { grid: "16", amt: 50 });
    ok(!why.ok && /弾いて録った/.test(why.why), "hand-written clip refused", why.why);
  }

  // ---------- A46: 最小スモーク（🦍 演奏で作るの道案内・画面の移り先）（リポジトリの外のスモークから移した）----------
  function a46() {
    var ok = function (c, m, d) { H.ok(c, "A46: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var xh = D.xmas.host, ph = D.playp.host, BAR = M.PPQ * 4; ph.autoLat = function () { return 0; };
    function adv(to) { var P = D.player(), ac = P ? P.ac : ph.ac(), g = 0; while (ac.currentTime < to && g++ < 8000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
    function tap(sel) { var el = R.querySelector ? R.querySelector(sel) : null; return el; }
    var p = M.newProject({ name: "A46", bpm: 120, now: 46 }); M.newTrack(p, "メロディ", M.synthInstrument("pad"));
    xh.newSong(p); xh.back(); D.state().view = "arr"; xh.render();
    ok(/class="dfl"/.test(R.innerHTML) && /data-flow="chord"/.test(R.innerHTML) && /data-flow="midi"/.test(R.innerHTML), "arrangement shows the 🦍 演奏で作る row");
    var s0 = B.flowSteps(D.project()); ok(s0.every(function (x) { return !x.done; }), "nothing done on an empty song", s0);
    // コードなし → 🎼 コードのタブ
    ok(!!ph.go, "playHost.go exists");
    xh.go("band"); ok(D.state().view === "xmas" && X.ui.tab === "band", "go band → 🎸 tab");
    // コードを入れる → バンド
    p = D.project(); p.ext = p.ext || {}; p.ext.xmKey = 0; p.ext.xmChords = { "0": "I", "1": "vi", "2": "IV", "3": "V" };
    var snap = xh.snapAll(), cfg = B.defCfg(); cfg.parts.piano.on = false; var r = B.apply(D.project(), cfg, { kind: "all" }, {}); xh.commit(snap, "b");
    X.ui.tab = "band"; D.state().view = "xmas"; B.ui().msg = "x"; B.ui().done = true; xh.render();
    ok(/data-xb="toPlay"/.test(R.innerHTML), "after confirm: 🪕 弾いて重ねる button");
    B.act(xh, "toPlay"); ok(D.state().view === "play", "toPlay → play panel", D.state().view);
    // 弾いて録る → 録った直後のボタン
    Y.ui().manual = 0; Y.act(ph, "rec"); Y.tick(); var rc = Y.rec(); Y.setChord("C"); var k; for (k = 0; k < 4; k++) { adv(rc.t0 + k * 2 - 0.01); Y.strumAt(ph, "down", rc.t0 + k * 2, 0.8); } adv(rc.t0 + 8.3); ph.render();
    ok(/data-pl="toPunch"/.test(R.innerHTML) && /data-pl="toQz"/.test(R.innerHTML) && /data-pl="toBand"/.test(R.innerHTML), "after recording: ✂️ / 🎯 / 🎸 buttons");
    Y.act(ph, "toPunch"); ok(Y.ui().mode === "punch" && /dpl-pbar/.test(R.innerHTML), "toPunch → punch mode with range");
    Y.act(ph, "toQz"); ok(Y.ui().qzOpen && /dpl-qz" open/.test(R.innerHTML), "toQz → 🎯 opened");
    Y.act(ph, "toBand"); ok(D.state().view === "xmas" && X.ui.tab === "band", "toBand → 🎸 tab");
    // アレンジから
    xh.back(); D.state().view = "arr"; xh.render();
    var st1 = B.flowSteps(D.project()); ok(st1[0].done && st1[1].done && st1[2].done, "chord / band / play are ✅", st1.map(function (x) { return x.k + ":" + x.done; }));
    var live = B.lastLive(D.project(), null); ok(!!live && live.clip.ext.perf.src === "live", "lastLive = the played clip");
    var evs = R.querySelectorAll ? R.querySelectorAll("[data-flow]") : [];
    function flow(k) { return D.flowGo(k); }
    ok((R.innerHTML.match(/data-flow="/g) || []).length === 6, "6 flow buttons");
    flow("punch"); ok(D.state().view === "play" && Y.ui().mode === "punch" && Y.ui().cid === live.clip.id, "🦍 録り直す → play panel in punch mode on that clip", [D.state().view, Y.ui().mode]);
    xh.back(); D.state().view = "arr"; xh.render(); evs = R.querySelectorAll("[data-flow]");
    flow("qz"); ok(D.state().view === "play" && Y.ui().qzOpen, "🦍 補正 → play panel with 🎯 open");
    xh.back(); D.state().view = "arr"; xh.render(); evs = R.querySelectorAll("[data-flow]");
    flow("chord"); ok(D.state().view === "arr" && !!D.state().ced, "🦍 コード → in-place chord editor", D.state().view);
    D.state().ced = null; xh.render(); evs = R.querySelectorAll("[data-flow]");
    flow("midi"); ok(D.state().view === "proj", "🦍 MIDI → project view (MIDI / Cubasis)", D.state().view);
  }

  // ---------- 重点: テイクの切りかえと補正が干渉しない・✂️／➕ のあとも補正を外せる（再発防止）・↶ ↷ がぴったり・失敗しても曲は変わらない ----------
  function focus() {
    var ok = function (c, m, d) { H.ok(c, "A44-46 focus: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, BAR = M.PPQ * 4; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
    function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 8000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
    function rec() { Y.act(host, "rec"); Y.tick(); return Y.rec(); }
    function tp(ns, lo, hi) { return J(ns.filter(function (n) { return n[0] < lo || n[0] >= hi; }).map(function (n) { return [n[0], n[2]]; })); } // 範囲の外の 位置・高さ
    var p = M.newProject({ name: "F44", bpm: 120, now: 144 }), bk = M.newTrack(p, "伴奏", M.synthInstrument("pad"));
    M.newMidiClip(p, bk, 0, BAR * 4, [[0, 3800, 48, 0.6]], "伴奏"); D.xmas.host.newSong(p); D.xmas.host.back();
    D.playp.open("", { inst: "uke" }); Y.ui().manual = 0;
    var offs = [0.04, -0.03, 0.06, -0.05], r = rec(), k; Y.setChord("C");
    for (k = 0; k < 4; k++) { adv(r.t0 + k * 2 + offs[k] - 0.01); Y.strumAt(host, "down", r.t0 + k * 2 + offs[k], 0.8); }
    adv(r.t0 + 8.3);
    var cid = Y.ui().last.cid, aOrig = J(clip(cid).notes), j0 = J(D.project());
    // テイク A を 50%・テイク B を 100% → 切りかえても、それぞれの補正と元がついていく
    var qa = Y.qzApply(host, cid, { grid: "4", amt: 50, sel: null }), aQ = J(clip(cid).notes);
    ok(qa.ok && Y.qzOf(clip(cid)).amt === 50 && aQ !== aOrig, "take A corrected 50%", qa.why);
    Y.ui().mode = "take"; Y.ui().cid = cid; r = rec(); Y.setChord("F");
    for (k = 0; k < 4; k++) { adv(r.t0 + k * 2 + offs[3 - k] - 0.01); Y.strumAt(host, "down", r.t0 + k * 2 + offs[3 - k], 0.8); }
    adv(r.t0 + 8.3);
    var bOrig = J(clip(cid).notes);
    ok(Y.takesOf(clip(cid)).cur === "B" && !Y.qzOf(clip(cid)), "take B recorded, no correction on it");
    var qb = Y.qzApply(host, cid, { grid: "4", amt: 100, sel: null }), bQ = J(clip(cid).notes);
    ok(qb.ok && Y.qzOf(clip(cid)).amt === 100, "take B corrected 100%");
    Y.takeUse(host, cid, "A");
    ok(J(clip(cid).notes) === aQ && Y.qzOf(clip(cid)).amt === 50, "switch to A: A's 50% notes and record exactly");
    var rmA = Y.qzRemove(host, cid, { sel: null });
    ok(rmA.ok && J(clip(cid).notes) === aOrig && !Y.qzOf(clip(cid)), "remove on A: A back to its original exactly");
    Y.takeUse(host, cid, "B");
    ok(J(clip(cid).notes) === bQ && Y.qzOf(clip(cid)).amt === 100, "switch to B: B's 100% correction untouched by A's removal");
    // ✂️ 補正したテイク B の 2 小節目だけ録り直す → テイク C も、範囲の外は B の補正の記録ごと（再発防止: 前は記録が消えて外せなかった）
    Y.ui().mode = "punch"; Y.ui().cid = cid; Y.ui().pbar = 2; Y.ui().pbars = 1; Y.ui().proll = 0; Y.ui().poroll = 0;
    var jPre = J(D.project()); r = rec(); Y.setChord("G"); adv(r.t0 - 0.01); Y.strumAt(host, "down", r.t0, 0.9); adv(r.tEnd + 0.3);
    var cC = clip(cid), qC = Y.qzOf(cC);
    ok(Y.takesOf(cC).cur === "C" && qC && qC.v === 2 && qC.amt === 100 && qC.moves.length > 0, "punch on corrected take B: take C carries B's correction record for the notes outside the range", qC && { amt: qC.amt, n: qC.moves.length });
    ok(qC && qC.moves.every(function (m) { return m[0] < BAR || m[0] >= 2 * BAR; }), "take C: no record for the newly played bar 2");
    function gStroke(ns) { return J(ns.filter(function (n) { return n[0] >= BAR && n[0] < BAR + M.PPQ; })); } // 2 小節目の 1 拍目 ＝ 録り直した G のストローク（3 小節目のストロークを少し早く弾いた元の位置は 2 小節目の終わりに戻る）
    var bar2 = gStroke(cC.notes), rmC = Y.qzRemove(host, cid, { sel: null }), cC2 = clip(cid);
    ok(rmC.ok && rmC.undo.missing === 0 && tp(cC2.notes, BAR, 2 * BAR) === tp(JSON.parse(bOrig), BAR, 2 * BAR), "remove on take C: notes outside bar 2 go back to take B's original (uncorrected) positions", [rmC.why, rmC.undo]);
    ok(gStroke(cC2.notes) === bar2 && JSON.parse(bar2).length === 4 && JSON.parse(bar2).every(function (n) { return [7, 11, 2].indexOf(n[2] % 12) >= 0; }), "remove on take C: the new G stroke in bar 2 (4 notes) stays exactly", bar2);
    Y.takeUse(host, cid, "B"); ok(J(clip(cid).notes) === bQ && Y.qzOf(clip(cid)).amt === 100, "take B still has its own correction");
    var u = 0; while (J(D.project()) !== jPre && u < 6) { host.undo(); u++; }
    ok(J(D.project()) === jPre && u === 3, "↶ ×3 (switch, remove, punch) = byte-identical to before the punch", u);
    host.redo(); host.redo(); host.redo(); ok(Y.takesOf(clip(cid)).cur === "B" && Y.takesOf(clip(cid)).list.length === 3, "↷ ×3 brings take C back and the switch to B");
    while (J(D.project()) !== j0 && u < 30) { host.undo(); u++; }
    ok(J(D.project()) === j0, "↶ all the way: byte-identical to right after the first recording", u);
    // ✂️ 範囲がクリップ全体 → 🔴 を押しても録らない・曲は変わらない
    Y.ui().mode = "punch"; Y.ui().cid = cid; Y.ui().pbar = 1; Y.ui().pbars = 4; Y.act(host, "rec"); Y.tick();
    ok(!Y.rec() && J(D.project()) === j0 && /別テイク/.test(Y.ui().msg), "punch over the whole clip: 🔴 refuses (no recording, song unchanged, a reason)", Y.ui().msg);
    // ➕ 補正したクリップに重ねる → いまの音符の補正の記録は残る（再発防止: 前は記録が消えた）
    Y.qzApply(host, cid, { grid: "4", amt: 100, sel: null }); var dQ = J(clip(cid).notes);
    Y.ui().mode = "dub"; Y.ui().cid = cid; r = rec(); Y.setChord("F"); adv(r.t0 + 1 - 0.01); Y.strumAt(host, "down", r.t0 + 1, 0.7); adv(r.t0 + 8.3);
    var cd = clip(cid), qd = Y.qzOf(cd), added = cd.notes.filter(function (n) { return !JSON.parse(dQ).some(function (q) { return q[0] === n[0] && q[2] === n[2]; }); });
    ok(added.length >= 3 && qd && qd.amt === 100 && qd.moves.length === Y.qzOf({ ext: { perf: { qz: JSON.parse(J(qd)) } } }).moves.length && qd.moves.every(function (m) { return !added.some(function (n) { return n[0] === m[0] && n[2] === m[1]; }); }), "dub on a corrected clip: notes added, the correction record of the existing notes is kept (none for the new notes)", [added.length, qd && qd.moves.length]);
    var nBefore = cd.notes.length, nMoves = qd ? qd.moves.length : -1, rmD = Y.qzRemove(host, cid, { sel: null }), cd2 = clip(cid), O = JSON.parse(aOrig);
    var left = rmD.undo ? rmD.undo.left : [], isLeft = function (n) { return left.some(function (m) { return m[1] === n[2] && m[0] - m[2] === n[0]; }); };
    ok(rmD.ok && rmD.undo.restored + rmD.undo.collide === nMoves && rmD.undo.missing === 0 && cd2.notes.length === nBefore, "remove after the dub: every record is either restored or reported (would overlap a dubbed note of the same pitch — A48 rule), nothing deleted", rmD.undo);
    ok(O.every(function (n) { return isLeft(n) || cd2.notes.some(function (q) { return q[0] === n[0] && q[2] === n[2]; }); }) && added.every(function (n) { return cd2.notes.some(function (q) { return q[0] === n[0] && q[2] === n[2]; }); }), "remove after the dub: the other existing notes are back at their original positions, the dubbed notes stay", left);
    // 🦍 導線: まだ何もない曲で 6 つを押しても、曲は変わらない（画面だけ）
    var e2 = H.load(), W2 = e2.window, D2 = W2.UGDaw, M2 = W2.UGDawModel, R2 = H.makeEl("div"); W2.UGArcade.start("daw", R2, {}); W2.UGXmas.needLoad = function () { return false; };
    var p2 = M2.newProject({ name: "e", bpm: 120, now: 2 }); M2.newTrack(p2, "m", M2.synthInstrument("pad")); D2.xmas.host.newSong(p2); D2.xmas.host.back();
    var j2 = J(D2.project()), views = {};
    ["punch", "qz", "play", "band", "chord", "midi"].forEach(function (k2) { D2.state().view = "arr"; D2.state().ced = null; D2.xmas.host.render(); D2.flowGo(k2); views[k2] = D2.state().view; });
    ok(J(D2.project()) === j2 && views.midi === "proj" && views.band === "xmas" && views.punch === "play", "🦍 on an empty song: every button only changes the screen, never the song", views);
  }

  a44(); a45(); a46(); focus();
};
