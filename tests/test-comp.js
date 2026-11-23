// §347 A50〜A52: ✂️ のポストロール・🧩 MIDI のテイクの組み合わせ・🎼 再生に合わせてコードを録る
// 前半はリポジトリの外のスモーク（smoke-a50〜a52）をそのまま移したもの。後半（focus）は重点の確かめと、見つけた問題の再発防止
"use strict";
var H = require("./harness"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("comp");
  // ---------- A50: 最小スモーク（ポストロール・テンポと拍子が途中で変わる曲）（リポジトリの外のスモークから移した）----------
  function a50() {
    var ok = function (c, m, d) { H.ok(c, "A50: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, PPQ = M.PPQ; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
    function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 20000) { ac.currentTime += 0.025; D.pump(); Y.tick(); } }
    var p = M.newProject({ name: "A50", bpm: 120, now: 50 }), T2 = PPQ * 4 * 2; p.tempo.points.push({ tick: T2, bpm: 90 }); p.tempo.meters.push({ tick: T2, num: 3, den: 4 });
    var bk = M.newTrack(p, "伴奏", M.synthInstrument("pad")); M.newMidiClip(p, bk, 0, M.barToTick(p, 8), [[0, 100, 48, 0.5]], "伴奏");
    var gt = M.newTrack(p, "ウクレレ", M.synthInstrument("pluck")), ns = [], i, k;
    for (i = 0; i < 8; i++) { var t = M.barToTick(p, i); for (k = 0; k < 4; k++) { ns.push([t + k * 5, M.barToTick(p, i + 1) - t - k * 5, [67, 60, 64, 72][k], 0.7]); } }
    var c0 = M.newMidiClip(p, gt, 0, M.barToTick(p, 8), ns, "弾いた"); c0.ext.perf = { v: 2, inst: "uke", tun: "high", src: "live", str: ns.map(function (n, j) { return j % 4; }), passes: [], comp: 0, auto: 0, sig: "" };
    D.xmas.host.newSong(p); D.xmas.host.back(); p = D.project(); var cid = p.tracks[1].clips[0].id; c0 = clip(cid); c0.notes.sort(function (a, b) { return a[0] - b[0] || a[2] - b[2]; }); c0.ext.perf.sig = Y.sigOf(c0.notes);
    var origN = J(c0.notes);
    D.playp.open(p.tracks[1].id, { cid: cid, mode: "punch" }); Y.ui().manual = 0;
    Y.ui().pbar = 4; Y.ui().pbars = 1; Y.ui().proll = 1; Y.ui().poroll = 2; host.render();
    ok(/data-pl="poroll:2"/.test(R.innerHTML) && /dpl-zones/.test(R.innerHTML) && /3 聞く/.test(R.innerHTML) && /4 録る/.test(R.innerHTML) && /5〜6 聞く/.test(R.innerHTML), "zones shown: ⏪ 3 聞く / 🔴 4 録る / ⏩ 5〜6 聞く");
    var a = M.barToTick(p, 3), b = M.barToTick(p, 4), post = M.barToTick(p, 6);
    D.clearLog(); Y.act(host, "rec"); Y.tick(); var r = Y.rec(), P = host.player();
    ok(P && P.tick0 === M.barToTick(p, 2) && D.player().opts.b === post, "playback = bar 3 (preroll) … end of bar 6 (postroll 2)", [P && P.tick0, D.player().opts.b, post]);
    ok(r.post && Math.abs((r.tPost - r.t0) - (M.tickToSec(p, post) - M.tickToSec(p, a))) < 1e-6, "postroll end time from the tempo map", [r.tPost - r.t0]);
    Y.setChord("F"); adv(r.t0 - 0.01); Y.strumAt(host, "down", r.t0, 0.9);
    adv(r.tEnd + 0.2); ok(Y.rec() && Y.rec().state === "post", "after the range: state = post (recording stopped, still playing)", Y.rec() && Y.rec().state);
    host.render(); ok(/ポストロール（録りません/.test(R.innerHTML), "panel says ポストロール（録りません）");
    Y.strumAt(host, "down", r.tEnd + 0.3, 0.9);
    var evN = Y.rec().take.ev.length;
    adv(r.tPost + 0.3);
    ok(!Y.rec(), "finished after the postroll");
    var lg = D.log().filter(function (e) { return e.track === p.tracks[1].id; });
    ok(lg.some(function (e) { return e.tick >= b && e.tick < post; }) && !lg.some(function (e) { return e.tick >= a && e.tick < b; }), "postroll plays the old take, the range is silent", lg.map(function (e) { return e.tick; }).slice(0, 16));
    ok(evN === 4, "the strum in the postroll is not kept in the raw record", evN);
    var c = clip(cid), inR = c.notes.filter(function (n) { return n[0] >= a && n[0] < b; });
    ok(c.ext.mtakes && c.ext.mtakes.cur === "B" && inR.length === 4 && inR.every(function (n) { return [5, 9, 0].indexOf(n[2] % 12) >= 0; }), "take B: only the stroke in the range (F)", inR.map(function (n) { return n[2]; }));
    var O = JSON.parse(origN), outE = J(c.notes.filter(function (n) { return n[0] < a || n[0] >= b; })), outO = J(O.filter(function (n) { return n[0] < a || n[0] >= b; }).map(function (n) { return n[0] < a && n[0] + n[1] > a ? [n[0], a - n[0], n[2], n[3]] : n; }));
    ok(outE === outO, "outside the range = take A (postroll bars unchanged)");
    host.undo(); ok(J(clip(cid).notes) === origN, "undo"); host.redo(); ok(clip(cid).ext.mtakes.cur === "B", "redo");
    Y.takeUse(host, cid, "A"); Y.act(host, "rec"); Y.tick(); r = Y.rec(); adv(r.t0 - 0.01); Y.strumAt(host, "down", r.t0, 0.9); adv(r.tEnd + 0.4); Y.act(host, "stop");
    ok(clip(cid).ext.mtakes.list.length === 3, "■ during the postroll keeps what was recorded in the range (take C)");
    var before = J(D.project().tracks); Y.act(host, "rec"); Y.tick(); r = Y.rec(); adv(r.t0 - 0.5); Y.act(host, "cancel"); ok(J(D.project().tracks) === before, "cancel: song unchanged");
    Y.ui().loop = true; ok(Y.postrollOf(D.project(), b).bars === 0, "postroll off while 🔁 looping"); Y.ui().loop = false;
    Y.ui().proll = 0; Y.ui().poroll = 1; Y.act(host, "rec"); Y.tick(); r = Y.rec(); P = host.player();
    ok(P && P.tick0 === a && D.player().opts.b === M.barToTick(p, 5) && !r.pre && !!r.post, "postroll only: count-in from the range head, plays 1 bar after"); Y.act(host, "cancel");
  }

  // ---------- A51: 最小スモーク（MIDI のテイクの組み合わせ）（リポジトリの外のスモークから移した）----------
  function a51() {
    var ok = function (c, m, d) { H.ok(c, "A51: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, PPQ = M.PPQ, BAR = PPQ * 4; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
    // ウクレレの弦の高さ（G4 C4 E4 A4）→ コードの押さえ方で 4 弦のストローク（12ms・弦 0→3）
    function take(chord, offs) { var sh = Y.shapeOf(chord).shape, ns = [], st = [], b, k; for (b = 0; b < 4; b++) { var t0 = b * BAR + (offs && offs[b] ? offs[b] : 0); for (k = 0; k < 4; k++) { ns.push([t0 + k * 23, BAR - k * 23 - (offs && offs[b + 1] ? -offs[b + 1] : 0), Y.midiOf(sh, k, false), 0.7]); st.push(k); } } var o = ns.map(function (n, i) { return { n: n, s: st[i] }; }).sort(function (x, y) { return x.n[0] - y.n[0] || x.n[2] - y.n[2]; }); return { notes: o.map(function (x) { return x.n; }), str: o.map(function (x) { return x.s; }) }; }
    var p = M.newProject({ name: "A51", bpm: 120, now: 51 }), t = M.newTrack(p, "ウクレレ", M.synthInstrument("pluck"));
    var tA = take("C", [0, -20]), tB = take("F"), tC = take("G");
    var c = M.newMidiClip(p, t, 0, BAR * 4, tA.notes, "弾いた"); c.ext.perf = { v: 2, inst: "uke", tun: "high", src: "live", str: tA.str, passes: [], comp: 0, auto: 0, sig: "" };
    D.xmas.host.newSong(p); D.xmas.host.back(); p = D.project(); t = p.tracks[0]; c = t.clips[0]; c.ext.perf.sig = Y.sigOf(c.notes);
    var pB = { v: 2, inst: "uke", tun: "high", src: "live", str: tB.str, passes: [], comp: 0, auto: 0, sig: "" }, pC = { v: 2, inst: "uke", tun: "high", src: "live", str: tC.str, passes: [], comp: 0, auto: 0, sig: "" };
    // テイク B に A48 の補正の記録（1 音）
    pB.qz = { v: 2, grid: "16", amt: 100, at: 1, moves: [[BAR, tB.notes.filter(function (n) { return n[0] === BAR; })[0][2], 15, tB.notes.filter(function (n) { return n[0] === BAR; })[0][1], tB.notes.filter(function (n) { return n[0] === BAR; })[0][1]]] };
    Y.addTake(c, tB.notes, pB, "テイク B", 1); Y.addTake(c, tC.notes, pC, "テイク C", 2); Y.selectTake(c, "A");
    var keepT = J(c.ext.mtakes.list.map(function (e) { return e.notes || null; })), keepA = J(c.notes);
    D.playp.open(t.id, { cid: c.id, mode: "take" }); host.render();
    ok(/dpl-comp/.test(R.innerHTML) && /data-pl="cc:0:B"/.test(R.innerHTML), "🧩 grid shown (takes × bars)");
    Y.ui().compOpen = true; var cs = Y.compSel(host, c); ok(cs.cols.length === 4 && cs.sel.join("") === "AAAA", "4 bar columns, all = current take A", cs.sel);
    Y.act(host, "cc:1:B"); Y.act(host, "cc:2:C");
    var r = Y.compBuild(D.project(), t, c, Y.ui().comp.sel, "bar");
    function pcs(ns, b) { var o = {}; ns.filter(function (n) { return n[0] >= b * BAR && n[0] < (b + 1) * BAR; }).forEach(function (n) { o[n[2] % 12] = 1; }); return Object.keys(o).map(Number).sort(function (x, y) { return x - y; }).join(","); }
    ok(r.ok && pcs(r.notes, 0) === "0,4,7" && pcs(r.notes, 1) === "0,4,5,9" && pcs(r.notes, 2) === "2,7,11" && pcs(r.notes, 3) === "0,4,7", "bars: A(C) B(F + the tail of A's early stroke) C(G) A(C)", [pcs(r.notes, 0), pcs(r.notes, 1), pcs(r.notes, 2), pcs(r.notes, 3)]);
    // A の 2 小節目のストロークは小節の線の 20 tick 前から → 1 小節目の列（A）に入って、まるごと残る（切れない）
    var early = r.notes.filter(function (n) { return n[0] >= BAR - 20 && n[0] < BAR + 80; });
    ok([[BAR - 20, 67], [BAR + 3, 60], [BAR + 26, 64], [BAR + 49, 72]].every(function (q) { return r.notes.some(function (n) { return n[0] === q[0] && n[2] === q[1]; }); }), "A's stroke starting 20 ticks before bar 2 is in column 1 (A) and kept whole across the bar line (not split)");
    ok(r.notes.every(function (n, i) { return r.notes.every(function (q, j) { return j <= i || q[2] !== n[2] || q[0] >= n[0] + n[1]; }); }), "no same-pitch overlap across take boundaries");
    var strOk = true; [0, 1, 2, 3].forEach(function (s) { var ns = r.notes.filter(function (n, i) { return r.str[i] === s; }); ns.forEach(function (n, i) { if (i + 1 < ns.length && n[0] + n[1] > ns[i + 1][0]) { strOk = false; } }); });
    ok(strOk, "each string stops at its next note (no two notes on one string at once)");
    ok(r.perf.qz && r.perf.qz.moves.length === 1, "A48 correction record of take B's note carried over", r.perf.qz);
    // 拍ごと
    Y.act(host, "cu:beat"); var cs2 = Y.compSel(host, c); ok(cs2.cols.length === 16, "beat columns = 16", cs2.cols.length);
    Y.act(host, "cu:bar"); Y.act(host, "cc:1:B"); Y.act(host, "cc:2:C");
    var before = J(D.project().tracks), hr = Y.compHear(host, c.id); ok(hr.ok && J(D.project().tracks) === before, "▶ preview does not change the song"); Y.stopHear(host);
    Y.act(host, "cok"); c = clip(c.id);
    ok(c.ext.mtakes.list.length === 4 && c.ext.mtakes.cur === "D" && /組み合わせ/.test(c.ext.mtakes.list[3].name), "new take D (組み合わせ)", c.ext.mtakes.list.map(function (e) { return e.id + ":" + e.name; }));
    ok(Y.perfState(c) === "ok", "take D perf valid (string numbers)");
    ok(J(c.ext.mtakes.list.slice(0, 3).map(function (e) { return e.id === "A" ? null : e.notes; }).slice(1)) === J(JSON.parse(keepT).slice(1)) && J(c.ext.mtakes.list[0].notes) === keepA, "takes A, B, C unchanged");
    var qr = Y.qzUndoCompute(D.project(), t, c, {}); ok(qr.ok && qr.undo.restored === 1, "removing the carried correction on take D works (1 note)", qr.undo);
    host.undo(); c = clip(c.id); ok(c.ext.mtakes.list.length === 3 && c.ext.mtakes.cur === "A", "undo → back to A/B/C"); host.redo(); c = clip(c.id); ok(c.ext.mtakes.cur === "D", "redo → D");
    // JSON の往復・MIDI
    var js = M.clean(JSON.parse(JSON.stringify(D.project()))), jc = js ? M.findClip(js, c.id) : null;
    ok(jc && J(jc.clip.ext.mtakes) === J(c.ext.mtakes) && J(jc.clip.notes) === J(c.notes), "JSON round trip keeps the takes and the comp take", !!jc);
    var mr = M.midiExport(D.project()), rf = REF.parse(mr.bytes), nOn = 0, ov = 0; rf.tracks.forEach(function (tr) { var pn = REF.pairNotes(tr); nOn += pn.notes.length; ov += pn.overlap; });
    ok(mr.ok && nOn === c.notes.length && ov === 0, "MIDI export = the comp take's notes only, no same-pitch overlap", [nOn, c.notes.length, ov]);
    var rt = M.parseRecordText(J(M.toRecord(D.project(), 5))), rc = rt.ok ? M.findClip(rt.project, c.id) : null;
    ok(rc && J(rc.clip.ext.mtakes) === J(c.ext.mtakes) && J(rc.clip.notes) === J(c.notes), "ZIP record (toRecord → parseRecordText) keeps the takes");
  }

  // ---------- A52: 最小スモーク（再生に合わせてコードを押す → 曲のコード）（リポジトリの外のスモークから移した）----------
  function a52() {
    var ok = function (c, m, d) { H.ok(c, "A52: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, xh = D.xmas.host, PPQ = M.PPQ, BAR = PPQ * 4; host.autoLat = function () { return 50; };
    function J(o) { return JSON.stringify(o); }
    function adv(to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 20000) { ac.currentTime += 0.025; D.pump(); Y.tick(); Y.crecTick(); } }
    function press(nm, t) { var ac = host.ac(); adv(t); Y.act(host, "ch:" + nm, { timeStamp: undefined }); }
    var p = M.newProject({ name: "A52", bpm: 120, now: 52 }); M.newTrack(p, "メロディ", M.synthInstrument("pad")); p.ext = { xmKey: 0, xmChords: { "0": "I", "1": "IV" } };
    xh.newSong(p); xh.back(); p = D.project();
    var cfg = B.defCfg(); cfg.parts.drums.on = false; cfg.parts.piano.on = false; var sn = xh.snapAll(); B.apply(p, cfg, { kind: "bars", bar: 1, bars: 4 }, {}); xh.commit(sn, "band"); // バンド（1〜4 小節）
    D.playp.open("", { inst: "gtr" }); Y.ui().manual = 0; Y.ui().ckbar = 1; Y.ui().ckbars = 4; Y.ui().ckOpen = true; host.render();
    ok(/data-pl="ckrec"/.test(R.innerHTML), "🎼 コード進行を録る panel shown");
    var before = J(D.project());
    Y.act(host, "ckrec"); Y.crecTick(); var r = Y.ui().crec;
    ok(r && r.state === "count", "count-in started", r && r.state);
    // 押す時刻 ＝ 置きたい所 ＋ 遅れ 50ms（自動の補正）＋ ゆらぎ
    press("Am", r.t0 - 0.06 + 0.05); press("F", r.t0 + 2 + 0.04 + 0.05); press("G", r.t0 + 4 + 1.0 + 0.05 + 0.03); press("C", r.t0 + 6 + 0.02 + 0.05);
    ok(r.presses.length === 4, "4 presses captured", r.presses.length);
    adv(r.tEnd + 0.2);
    var res = Y.ui().cres; ok(!Y.ui().crec && res && res.list.length === 3, "finished → 3 results (G pressed just after the middle of bar 3 snaps to bar 4, where C (pressed later) wins)", res && res.list);
    var names = res.list.map(function (x) { return x.name + "@" + (x.t / BAR); });
    ok(names[0] === "Am@0" && names[1] === "F@1" && names[names.length - 1] === "C@3", "bar unit: early Am → bar 1, F → bar 2, C → bar 4 (latency 50ms removed)", names);
    ok(J(D.project()) === before, "song unchanged before confirm");
    var ce = Y.crecEdits(D.project(), res);
    ok(ce.rows.some(function (x) { return x.bar === 0 && x.keep; }) && ce.rows.some(function (x) { return x.bar === 1 && x.same; }) && !ce.edits["0"] && !ce.edits["1"], "existing chords kept (bar 1 stays C, bar 2 already F)", ce.rows);
    // 位置の直し: G（3 小節目の半分 → 4 小節目に置かれたもの）を外す
    Y.act(host, "ckm:" + (Y.ui().cres.list.length - 1) + ":-1"); var cm = Y.ui().cres.list.map(function (x) { return x.name + "@" + x.t / BAR; });
    ok(cm[cm.length - 1] === "C@2", "◀ moves C one bar earlier (bar 3)", cm);
    Y.act(host, "ckm:" + (Y.ui().cres.list.length - 1) + ":1");
    var hv = Y.crecHear(host); ok(hv.ok && J(D.project()) === before, "▶ preview (shadow) does not change the song"); Y.stopHear(host);
    var g0 = J(B.bandTrack(D.project(), "gtr").clips[0].notes);
    Y.act(host, "ckok"); p = D.project();
    ok(p.ext.xmChords["0"] === "I" && p.ext.xmChords["1"] === "IV" && p.ext.xmChords["2"] === "IV" && p.ext.xmChords["3"] === "I", "confirm: bars 3-4 = F, C (bars 1-2 kept)", p.ext.xmChords);
    ok(J(B.bandTrack(p, "gtr").clips[0].notes) !== g0 && B.clipState(B.bandTrack(p, "gtr").clips[0]) === "gen", "band guitar followed the new chords (A41)");
    ok(/data-pl="toBand"/.test(R.innerHTML) && /data-pl="ckgen"/.test(R.innerHTML), "after confirm: 🎸 バンド / 🪄 ストローク buttons");
    host.undo(); ok(J(D.project().ext.xmChords) === J({ "0": "I", "1": "IV" }), "undo → chords back"); host.redo(); ok(D.project().ext.xmChords["3"] === "I", "redo");
    // 上書き・拍の頭・白玉
    Y.ui().cover = "all"; Y.ui().ckunit = "beat"; Y.act(host, "ckrec"); Y.crecTick(); r = Y.ui().crec;
    press("Am", r.t0 + 0.05); press("G", r.t0 + 1.0 + 0.05); press("Dm", r.t0 + 2 + 0.05); adv(r.tEnd + 0.2);
    res = Y.ui().cres; ce = Y.crecEdits(D.project(), res);
    ok(res.list.length === 3 && res.list[1].t === 2 * PPQ && ce.mid === 1 && ce.edits["0"] === "vi" && ce.edits["1"] === "ii", "beat unit: G on beat 3 of bar 1 (mid-bar), overwrite on → bar 1 Am, bar 2 Dm", [res.list.map(function (x) { return x.t; }), ce.edits, ce.mid]);
    var nT = D.project().tracks.length; Y.act(host, "ckok"); p = D.project();
    ok(p.tracks.length === nT + 1 && p.tracks[p.tracks.length - 1].name === "コード（録った）" && Y.chordSegs ? Y.chordSegs(p, p.tracks[p.tracks.length - 1].clips[0]).length >= 3 : false, "mid-bar change kept as a block-chord clip (usable by 🪄 白玉 → ストローク)", p.tracks.map(function (t) { return t.name; }));
    // やめる
    before = J(D.project()); Y.act(host, "ckrec"); Y.crecTick(); r = Y.ui().crec; press("C", r.t0 + 0.5); Y.act(host, "ckcancel"); ok(J(D.project()) === before && !Y.ui().crec, "cancel: song unchanged");
    // キーのない曲 → 最初のコードからキー
    var q = M.newProject({ name: "nokey", bpm: 100, now: 53 }); M.newTrack(q, "メロディ", M.synthInstrument("pad")); xh.newSong(q); xh.back();
    D.playp.open("", { inst: "uke" }); Y.ui().cover = "empty"; Y.ui().ckunit = "bar"; Y.act(host, "ckrec"); Y.crecTick(); r = Y.ui().crec; press("Em", r.t0 + 0.05); press("C", r.t0 + 2.4 + 0.05); adv(r.tEnd + 0.2);
    ce = Y.crecEdits(D.project(), Y.ui().cres); Y.act(host, "ckok"); q = D.project();
    ok(q.ext.xmKey === 4 && q.ext.xmMode === "min" && q.ext.xmChords["0"] === "i" && q.ext.xmChords["1"] === "VI", "no key: key from the first chord (E minor) → i, VI", [q.ext.xmKey, q.ext.xmMode, q.ext.xmChords]);
  }

  // ---------- 重点: 🧩 のやめる・失敗で曲は変わらない・🌊 を入れたテイクの組み合わせでも外すと強さまで戻る（再発防止）・🎼 の ↶ ↷ がぴったり ----------
  function focus() {
    var ok = function (c, m, d) { H.ok(c, "A50-52 focus: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host, xh = D.xmas.host, PPQ = M.PPQ, BAR = PPQ * 4, E = PPQ / 2; host.autoLat = function () { return 0; };
    function J(o) { return JSON.stringify(o); }
    function clip(id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; }
    var p = M.newProject({ name: "F51", bpm: 120, now: 151 }), uk = M.newTrack(p, "ウクレレ", M.synthInstrument("pluck")), un = [], b, k, s;
    for (b = 0; b < 2; b++) { for (k = 0; k < 8; k++) { var t0 = b * BAR + k * E + (k % 2 ? 60 : 0); for (s = 0; s < 4; s++) { un.push([t0 + s * 6, 200, [67, 60, 64, 69][s], k % 2 ? 0.45 : 0.95]); } } }
    M.newMidiClip(p, uk, 0, BAR * 2, un, "弾いた");
    var pt = M.newTrack(p, "ピアノ（弾いた）", M.synthInstrument("epiano")), pn = [];
    for (k = 0; k < 16; k++) { pn.push([k * E, E - 20, 60, 0.6]); }
    M.newMidiClip(p, pt, 0, BAR * 2, pn, "ピアノ");
    D.xmas.host.newSong(p); D.xmas.host.back(); p = D.project();
    var u0 = p.tracks[0].clips[0]; u0.notes = M.cleanNotes(u0.notes); u0.ext.perf = { v: 1, inst: "uke", tun: "high", src: "live", str: u0.notes.map(function (n) { return [67, 60, 64, 69].indexOf(n[2]); }), raw: [], comp: 0, auto: 0, sig: Y.sigOf(u0.notes) };
    var pc = p.tracks[1].clips[0]; pc.ext.perf = { v: 2, inst: "piano", tun: "", src: "live", str: pc.notes.map(function () { return -1; }), passes: [], comp: 0, auto: 0, sig: Y.sigOf(pc.notes) };
    Y.addTake(pc, pc.notes.map(function (n) { return n.slice(); }), JSON.parse(J(pc.ext.perf)), "テイク B", 1); Y.selectTake(pc, "A");
    var P0 = J(pc.notes), pcid = pc.id;
    // 🌊 弾いたウクレレのノリを、弾いたピアノのテイク A へ（位置＋強さ）
    D.playp.open(p.tracks[0].id, { cid: u0.id, mode: "dub" }); var ui = Y.ui();
    ui.gvSrc = "c:" + u0.id; ui.gvBars = 2; ui.gvGrid = "8"; ui.gvAmt = 100; ui.gvT = true; ui.gvA = true; ui.gvCid = pcid;
    var g = Y.gvApply(host), aG = J(clip(pcid).notes);
    ok(g.ok && clip(pcid).notes.some(function (n) { return n[3] !== 0.6; }) && clip(pcid).notes.some(function (n) { return n[0] % E === 60; }), "🌊 on the played piano take A: offbeats later, accents changed", g.why);
    // 🧩 1 小節目 A（ノリあり）・2 小節目 B → 新しいテイク → 補正を外すと、1 小節目は位置も強さも元へ（再発防止: 前は強さが戻らなかった）
    D.playp.open(p.tracks[1].id, { cid: pcid, mode: "take" }); Y.ui().compOpen = true; Y.compSel(host, clip(pcid)); Y.act(host, "cc:1:B");
    var jC = J(D.project()); Y.act(host, "cr"); ok(J(D.project()) === jC && (!Y.ui().comp || Y.ui().comp.sel.join("") === "AA"), "🧩 やり直し (cr): selection back to the current take, song unchanged", Y.ui().comp);
    Y.compSel(host, clip(pcid)); Y.act(host, "cc:1:B"); Y.act(host, "cok");
    var cD = clip(pcid), mv = Y.qzOf(cD);
    ok(Y.takesOf(cD).cur === "C" && mv && mv.moves.length > 0 && mv.moves.every(function (m) { return m.length === 7 && m[0] < BAR; }), "comp take C carries take A's groove record for bar 1, with velocity before/after", mv && mv.moves.slice(0, 2));
    var rm = Y.qzRemove(host, pcid, { sel: null }), cD2 = clip(pcid);
    ok(rm.ok && J(cD2.notes) === P0, "remove on the comp take: positions AND velocities back to the original exactly", cD2.notes.slice(0, 4));
    Y.takeUse(host, pcid, "A"); ok(J(clip(pcid).notes) === aG && !!Y.qzOf(clip(pcid)), "take A still has its groove");
    // 🧩 テイクが 1 つしかないクリップ → 組み合わせはことわる・曲は変わらない
    var jOne = J(D.project()), one = Y.compBuild(D.project(), p.tracks[0], clip(u0.id), ["A", "A"], "bar");
    ok(!one.ok && /2 つ以上/.test(one.why) && J(D.project()) === jOne, "comp on a clip without takes: refused with a reason, song unchanged", one.why);
    // 🎼 コードを録る: ↶ ↷ がぴったり・録っているあいだに 🔴 は押せない
    var e2 = H.load(), W2 = e2.window, D2 = W2.UGDaw, M2 = W2.UGDawModel, X2 = W2.UGXmas, Y2 = W2.UGDawPlay, B2 = W2.UGBand, R2 = H.makeEl("div"); W2.UGArcade.start("daw", R2, {}); X2.needLoad = function () { return false; };
    var h2 = D2.playp.host, x2 = D2.xmas.host; h2.autoLat = function () { return 0; };
    function adv(to) { var P = D2.player(), ac = P ? P.ac : h2.ac(), gg = 0; while (ac.currentTime < to && gg++ < 20000) { ac.currentTime += 0.025; D2.pump(); Y2.tick(); Y2.crecTick(); } }
    var q = M2.newProject({ name: "F52", bpm: 120, now: 152 }); M2.newTrack(q, "メロディ", M2.synthInstrument("pad")); q.ext = { xmKey: 0, xmChords: { "0": "I", "1": "IV" } };
    x2.newSong(q); x2.back(); q = D2.project();
    var cfg = B2.defCfg(); cfg.parts.drums.on = false; var sn = x2.snapAll(); B2.apply(q, cfg, { kind: "bars", bar: 1, bars: 4 }, {}); x2.commit(sn, "band");
    D2.playp.open("", { inst: "gtr" }); Y2.ui().manual = 0; Y2.ui().ckbar = 1; Y2.ui().ckbars = 4; Y2.ui().ckOpen = true; Y2.ui().cover = "all"; Y2.ui().ckunit = "bar";
    var k0 = J(D2.project()); Y2.act(h2, "ckrec"); Y2.crecTick(); var cr = Y2.ui().crec;
    Y2.act(h2, "rec"); Y2.tick();
    ok(!Y2.rec() && !!Y2.ui().crec, "while recording chords, 🔴 does not start a second recording");
    adv(cr.t0 + 2 + 0.02); Y2.act(h2, "ch:Am"); adv(cr.t0 + 4 + 0.02); Y2.act(h2, "ch:G"); adv(cr.tEnd + 0.2);
    Y2.act(h2, "ckok"); var k1 = J(D2.project()), qq = D2.project();
    ok(qq.ext.xmChords["1"] === "vi" && qq.ext.xmChords["2"] === "V" && k1 !== k0, "chords recorded (bar 2 Am, bar 3 G)", qq.ext.xmChords);
    var pia = B2.bandTrack(qq, "piano").clips[0], pcs = {}; pia.notes.filter(function (n) { return n[0] >= BAR && n[0] < 2 * BAR; }).forEach(function (n) { pcs[n[2] % 12] = 1; });
    ok(J(Object.keys(pcs).map(Number).sort(function (a, b2) { return a - b2; })) === "[0,4,9]", "band piano followed: bar 2 = A C E", Object.keys(pcs));
    x2.undo(); ok(J(D2.project()) === k0, "🎼 ↶: byte-identical to before (chords and band)");
    x2.redo(); ok(J(D2.project()) === k1, "🎼 ↷: byte-identical to the result");
    // 押したけれど確定しない → 曲は変わらない（結果を捨てる）
    Y2.act(h2, "ckrec"); Y2.crecTick(); cr = Y2.ui().crec; adv(cr.t0 + 0.02); Y2.act(h2, "ch:Dm"); adv(cr.tEnd + 0.2); Y2.act(h2, "ckdrop");
    ok(J(D2.project()) === k1 && !Y2.ui().cres, "result dropped (🗑) without confirming: song unchanged");
  }

  a50(); a51(); a52(); focus();
};
