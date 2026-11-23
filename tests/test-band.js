// §347 A41〜A43: 🎸 バンド伴奏・セクション別の伴奏・⭐ 自分のストロークのパターン
// 前半はリポジトリの外のスモーク（smoke-a41〜a43）をそのまま移したもの。後半（focus）は重点の確かめ
"use strict";
var H = require("./harness");

module.exports = async function () {
  H.suite("band");
  // ---------- A41: 最小スモーク（リポジトリの外・Node の harness）（リポジトリの外のスモークから移した）----------
  function a41() {
    var ok = function (c, m, d) { H.ok(c, "A41: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {});
    X.needLoad = function () { return false; };
    var host = D.xmas.host;
    ok(!!B && !!B.run, "UGBand loaded");
    function song() {
      var p = M.newProject({ name: "band", bpm: 110, now: 41 }), mel = M.newTrack(p, "メロディ", M.synthInstrument("pad"));
      M.newMidiClip(p, mel, 0, 1920 * 4, [[0, 960, 72, 0.7], [1920, 960, 74, 0.7]], "メロディ");
      p.ext = { xmKey: 0, xmMode: "maj", xmChords: {} };
      var prog = ["I", "vi", "IV", "V"], i; for (i = 0; i < 16; i++) { p.ext.xmChords[String(i)] = prog[i % 4]; }
      M.addSection(p, { name: "Aメロ", bar: 1, bars: 8 }); M.addSection(p, { name: "サビ", bar: 9, bars: 8 });
      host.newSong(p); host.back(); return D.project();
    }
    var p = song(), before = JSON.stringify(p);
    var cfg = B.defCfg(), pl = B.plan(p, cfg, { kind: "all" }, {});
    ok(pl.ok, "plan ok", pl.why);
    ok(JSON.stringify(p) === before, "plan does not change the song");
    var snap = host.snapAll(), r = B.apply(p, cfg, { kind: "all" }, {}); host.commit(snap, "band");
    ok(r.ok && r.count("new") === 8, "apply: 2 sections × 4 parts = 8 clips", r.ok ? r.count("new") : r.why);
    var bt = p.tracks.filter(function (t) { return t.ext && t.ext.band; });
    ok(bt.length === 4, "4 band tracks", bt.map(function (t) { return t.name; }));
    var mel2 = p.tracks[0]; ok(JSON.stringify(mel2) === JSON.stringify(JSON.parse(before).tracks[0]), "melody track unchanged");
    bt.forEach(function (t) { t.clips.forEach(function (c) { ok(B.clipState(c) === "gen", t.name + " " + c.ext.name + " state gen", B.clipState(c)); }); });
    // ギターの音: 小節 1 は C のコードの音だけ
    var g = B.bandTrack(p, "gtr"), c0 = g.clips[0], pcs = {}; c0.notes.filter(function (n) { return n[0] < M.PPQ * 4; }).forEach(function (n) { pcs[n[2] % 12] = 1; });
    ok(Object.keys(pcs).sort().join(",") === "0,4,7", "guitar bar 1 = C chord tones", Object.keys(pcs));
    // もう一度（同じ設定）→ 作りなおす・同じ音符
    var j1 = JSON.stringify(p.tracks), r2 = B.apply(p, cfg, { kind: "all" }, {});
    ok(r2.ok && r2.count("regen") === 8 && JSON.stringify(p.tracks) === j1, "re-run with same settings: regen 8, identical tracks", r2.ok ? [r2.count("regen")] : r2.why);
    // 手で直す → 残す
    var bc = B.bandTrack(p, "bass").clips[0]; bc.notes[0][2] += 1; var keepN = JSON.stringify(bc.notes);
    var r3 = B.apply(p, cfg, { kind: "all" }, {});
    ok(r3.items.some(function (x) { return x.part === "bass" && x.act === "keep"; }) && JSON.stringify(B.bandTrack(p, "bass").clips[0].notes) === keepN, "hand-edited bass clip is kept");
    // コードを変える（A6）→ ギターも追従
    var cp = X.chordPlan(p, { "1": "ii" }, "keep");
    var gi = cp.items.filter(function (x) { return x.track === g; });
    ok(gi.length === 1 && gi[0].act === "regen", "chordPlan regenerates the band guitar clip", gi.map(function (x) { return x.act + ":" + x.why; }));
    X.chordApply(p, cp, 0, "maj");
    var pc2 = {}; g.clips[0].notes.filter(function (n) { return n[0] >= M.PPQ * 4 && n[0] < M.PPQ * 8; }).forEach(function (n) { pc2[n[2] % 12] = 1; });
    ok(Object.keys(pc2).sort(function (a, b) { return a - b; }).join(",") === "2,5,9", "guitar bar 2 follows Dm", Object.keys(pc2));
    ok(B.clipState(g.clips[0]) === "gen", "guitar clip still 'gen' after chord follow", B.clipState(g.clips[0]));
    // ↶
    D.undo && D.undo();
    // 画面
    D.state().view = "xmas"; X.ui.tab = "band"; host.render();
    ok(/data-xb="plan"/.test(R.innerHTML) && /dxb-part/.test(R.innerHTML), "band tab renders", R.innerHTML.length);
    B.act(host, "view:secs"); ok(/dxb-grid/.test(R.innerHTML), "section grid renders");
    B.act(host, "plan"); ok(/dxb-plan/.test(R.innerHTML), "plan renders");
  }

  // ---------- A42: 最小スモーク（セクション別・範囲だけ・フィル・↶↷）（リポジトリの外のスモークから移した）----------
  function a42() {
    var ok = function (c, m, d) { H.ok(c, "A42: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.xmas.host, BAR = M.PPQ * 4;
    function song(meter) {
      var p = M.newProject({ name: "band42", bpm: 100, now: 42 });
      p.ext = { xmKey: 7, xmMode: "maj", xmChords: {} };
      var prog = ["I", "IV", "V", "vi"], i; for (i = 0; i < 24; i++) { p.ext.xmChords[String(i)] = prog[i % 4]; }
      M.addSection(p, { name: "Aメロ", bar: 1, bars: 8 }); M.addSection(p, { name: "Bメロ", bar: 9, bars: 8 }); M.addSection(p, { name: "サビ", bar: 17, bars: 8 });
      host.newSong(p); host.back(); return D.project();
    }
    var p = song(), cfg = B.defCfg(); B.recApply(p, cfg);
    var snap = host.snapAll(), r = B.apply(p, cfg, { kind: "all" }, {}); host.commit(snap, "band");
    ok(r.ok, "apply with recommended energy", r.why);
    function clipsIn(pid, secName) { var t = B.bandTrack(p, pid); if (!t) { return []; } var s = M.sectionsOf(p).filter(function (x) { return x.name === secName; })[0]; return t.clips.filter(function (c) { return c.start >= s.tick && c.start < s.tick + s.len; }); }
    ok(clipsIn("piano", "Aメロ").length === 0 && clipsIn("gtr", "Aメロ").length === 0, "Aメロ: no piano / guitar");
    ok(clipsIn("piano", "Bメロ").length === 1 && clipsIn("piano", "Bメロ")[0].ext.xgen.pat === "arpPiano", "Bメロ: piano arpeggio", clipsIn("piano", "Bメロ").map(function (c) { return c.ext.xgen.pat; }));
    ok(clipsIn("gtr", "サビ").length === 1, "サビ: guitar strokes");
    var dA = clipsIn("drums", "Aメロ")[0], dS = clipsIn("drums", "サビ")[0];
    ok(dA && dS && dS.notes.length > dA.notes.length, "サビ drums denser than Aメロ", [dA && dA.notes.length, dS && dS.notes.length]);
    ok(r.links === 2, "fills at the 2 section ends", r.links);
    // 範囲だけ（3〜4 小節）を別のシードで → ベースのクリップが 3 つに分かれ、外は同じ音符
    var bass = B.bandTrack(p, "bass"), old = JSON.parse(JSON.stringify(bass.clips[0])), all0 = JSON.stringify(p.tracks.filter(function (t) { return t !== bass; }).map(function (t) { return t.clips.filter(function (c) { return c.start >= 4 * BAR || c.start + c.len <= 2 * BAR; }); }));
    var cfg2 = JSON.parse(JSON.stringify(cfg)); cfg2.seed = 5; cfg2.parts.bass.pat = "walking";
    snap = host.snapAll(); var r2 = B.apply(p, cfg2, { kind: "bars", bar: 3, bars: 2 }, {}); host.commit(snap, "bars");
    var parts = bass.clips.filter(function (c) { return c.start < 8 * BAR; });
    ok(parts.length === 3 && parts[0].len === 2 * BAR && parts[1].start === 2 * BAR && parts[1].len === 2 * BAR && parts[2].start === 4 * BAR, "bass Aメロ split into 1-2 / 3-4 / 5-8", parts.map(function (c) { return [c.start / BAR, c.len / BAR]; }));
    var oldL = old.notes.filter(function (n) { return n[0] < 2 * BAR; }), oldR = old.notes.filter(function (n) { return n[0] >= 4 * BAR; }).map(function (n) { return [n[0] - 4 * BAR, n[1], n[2], n[3]]; });
    ok(JSON.stringify(parts[0].notes) === JSON.stringify(oldL.map(function (n) { return [n[0], Math.min(n[1], 2 * BAR - n[0]), n[2], n[3]]; })) && JSON.stringify(parts[2].notes) === JSON.stringify(oldR), "notes outside the bars are unchanged");
    ok(B.clipState(parts[0]) === "gen" && B.clipState(parts[2]) === "gen" && parts[1].ext.xgen.pat === "walking", "outside parts still 'gen', middle is walking", [B.clipState(parts[0]), B.clipState(parts[2]), parts[1].ext.xgen.pat]);
    // ギターを範囲で切る（サビ 19〜20 小節だけ）→ 外側の弦の印も合う
    var gt = B.bandTrack(p, "gtr"), g0 = JSON.parse(JSON.stringify(gt.clips[0]));
    snap = host.snapAll(); var r3 = B.apply(p, cfg2, { kind: "bars", bar: 19, bars: 2 }, {}); host.commit(snap, "gbars");
    var gp = gt.clips.slice().sort(function (a, b) { return a.start - b.start; });
    ok(gp.length === 3 && gp.every(function (c) { return B.clipState(c) === "gen"; }), "guitar サビ split into 3, all 'gen' (perf sig ok)", gp.map(function (c) { return [c.start / BAR, c.len / BAR, B.clipState(c)]; }));
    // ↶ ↶ ↶ で apply の前、↷
    var u0 = D.state().undo.length; host.undo(); host.undo(); host.undo();
    ok(!B.bandTrack(p = D.project(), "bass"), "undo ×3 → no band tracks", p.tracks.map(function (t) { return t.name; }));
    host.redo(); p = D.project();
    ok(!!B.bandTrack(p, "bass") && B.bandTrack(p, "bass").clips.length === 3, "redo → first apply back", B.bandTrack(p, "bass") && B.bandTrack(p, "bass").clips.length);
    // セクションだけ・パターンの差しかえ（サビのドラム → シャッフル）
    var cfg3 = JSON.parse(JSON.stringify(cfg)), sS = M.sectionsOf(p).filter(function (x) { return x.name === "サビ"; })[0];
    cfg3.secs[sS.id].p.drums.pat = "shuffleDrum";
    var dr = B.bandTrack(p, "drums"), keepOther = JSON.stringify(dr.clips.filter(function (c) { return c.start < sS.tick; }));
    snap = host.snapAll(); var r4 = B.apply(p, cfg3, { kind: "secs", secs: [sS.id] }, {}); host.commit(snap, "sec");
    ok(r4.ok && clipsIn("drums", "サビ")[0].ext.xgen.pat === "shuffleDrum" && JSON.stringify(dr.clips.filter(function (c) { return c.start < sS.tick; })) === keepOther, "サビ only: drums swapped to shuffle, other sections same");
    // 6/8 の曲（拍子に合わせて替える）
    var q = M.newProject({ name: "68", bpm: 90, now: 43, meter: 6 }); q.tempo.meters[0].den = 8; q.ext = { xmKey: 0, xmChords: { "0": "I", "1": "V", "2": "vi", "3": "IV" } }; host.newSong(q); host.back(); q = D.project();
    var c68 = B.defCfg(); c68.parts.uke.on = true; c68.parts.drums.pat = "pop8";
    var r5 = B.plan(q, c68, { kind: "all" }, {});
    ok(r5.ok && r5.items.filter(function (x) { return x.act === "new"; }).length === 5 && r5.items.some(function (x) { return x.part === "drums" && x.sub && x.pat === "drums68"; }), "6/8: 5 parts, pop8 drums substituted by drums68", r5.ok ? r5.items.map(function (x) { return x.part + ":" + x.act + ":" + x.pat; }) : r5.why);
  }

  // ---------- A43: 最小スモーク（自分のストローク → パターン → ほかのコード）（リポジトリの外のスモークから移した）----------
  function a43() {
    var ok = function (c, m, d) { H.ok(c, "A43: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var xh = D.xmas.host, ph = D.playp.host, BAR = M.PPQ * 4, BEAT = M.PPQ;
    try { W.localStorage.removeItem(Y.MYPAT_KEY); } catch (e) {}
    var p = M.newProject({ name: "my43", bpm: 96, now: 43 }); p.ext = { xmKey: 0, xmMode: "maj", xmChords: { "0": "I", "1": "vi", "2": "IV", "3": "V" } }; xh.newSong(p); xh.back(); p = D.project();
    // 自分の演奏（ギター・C・1 小節）: 1 拍目 強いダウン（全部・速い）・1.5 拍 弱いアップ（上 3 本）・2 拍 ダウン・3 拍 低い弦 1 本・3.5 アップ（上 2 本・遅い）・4 拍 ダウン（下 4 本）
    var sh = Y.gtrShapeOf("C", 0).shape, raw = [], base = M.tickToSec(p, 0);
    function sec(t) { return M.tickToSec(p, t) - base; }
    function stroke(t, strs, v, gapMs) { strs.forEach(function (s, i) { raw.push([+(sec(t) + i * gapMs / 1000).toFixed(4), s, Y.gtrMidi(sh, s), v]); }); }
    var play = [0, 1, 2, 3, 4, 5].filter(function (s) { return Y.gtrMidi(sh, s) !== null; }); // C は 5 弦から（6 弦は鳴らさない）
    stroke(0, play, 0.95, 8); stroke(BEAT / 2 + 15, play.slice(-3).reverse(), 0.55, 10); stroke(BEAT, play, 0.8, 12); stroke(2 * BEAT, [play[0]], 0.7, 0); stroke(2.5 * BEAT, play.slice(-2).reverse(), 0.5, 20); stroke(3 * BEAT, play.slice(0, 4), 0.85, 12);
    var res = Y.build(p, raw, 0, BAR, 0, 2), perf = Y.perfMake(false, res, raw, 0, 0, { inst: "gtr", capo: 0, lowG: false });
    var pr = ph.place({ tid: "", a: 0, len: BAR, notes: res.notes, perf: perf, name: "弾いた", preset: "xm-steel", tname: "ギター（弾いた）" });
    ok(pr.ok, "placed a recorded guitar clip", pr.why);
    var c = M.findClip(D.project(), pr.cid).clip;
    ok(Y.perfState(c) === "ok", "recorded clip has a valid perf");
    var ex = Y.myPatExtract(D.project(), c, { bar: 1, bars: 1, name: "テスト" });
    ok(ex.ok && ex.pat.st.length === 6, "extract 6 strokes", ex.ok ? ex.pat.st : ex.why);
    if (ex.ok) {
      var st = ex.pat.st;
      ok(st.map(function (s) { return s[1]; }).join("") === "DUDBUD", "directions D U D B U D", st.map(function (s) { return s[1]; }));
      ok(st[1][0] === BEAT / 2 + 15, "timing kept (not quantized: +15 ticks)", st[1][0]);
      ok(st[0][2] === 0.95 && st[1][2] === 0.55, "velocities kept", [st[0][2], st[1][2]]);
      ok(st[0][4] === "a" && st[1][4] === "h3" && st[4][4] === "h2" && st[5][4] === "l4", "string choice a / h3 / h2 / l4", st.map(function (s) { return s[4]; }));
      ok(Math.abs(st[0][3] - 8) <= 1 && Math.abs(st[4][3] - 20) <= 1, "strum speed kept (8ms / 20ms)", [st[0][3], st[4][3]]);
      var sv = Y.myPatSave(ex.pat); ok(sv.ok && Y.myPats().length === 1, "saved on the device");
      // Am・F・G に当てはめる（1 小節ずつ）
      var segs = [{ a: BAR, b: 2 * BAR, name: "Am" }, { a: 2 * BAR, b: 3 * BAR, name: "F" }, { a: 3 * BAR, b: 4 * BAR, name: "G" }];
      var g = Y.strumMake(D.project(), { segs: segs, a: BAR, b: 4 * BAR, pat: "my:" + ex.pat.id, inst: "gtr", anchor: 1 });
      ok(g.ok, "strumMake with my pattern", g.why);
      segs.forEach(function (sg, k) {
        var shp = Y.gtrShapeOf(sg.name, 0).shape, okP = {}, s0; for (s0 = 0; s0 < 6; s0++) { var mm = Y.gtrMidi(shp, s0); if (mm !== null) { okP[mm] = s0; } }
        var ns = g.notes.map(function (n, i) { return { n: n, s: g.str[i] }; }).filter(function (x) { return x.n[0] + BAR >= sg.a && x.n[0] + BAR < sg.b; });
        ok(ns.every(function (x) { return okP[x.n[2]] === x.s; }), sg.name + ": every note is that chord's fingering on its string", ns.slice(0, 3).map(function (x) { return [x.n[2], x.s]; }));
        var onsets = {}; ns.forEach(function (x) { var rel = x.n[0] + BAR - sg.a; var key = st.filter(function (q) { return Math.abs(q[0] - rel) <= 80; })[0]; if (key) { onsets[key[0]] = (onsets[key[0]] || 0) + 1; } });
        ok(Object.keys(onsets).length === 6, sg.name + ": 6 strokes at the same timing", onsets);
        var up = ns.filter(function (x) { return Math.abs(x.n[0] + BAR - sg.a - (BEAT / 2 + 15)) <= 40; }), playN = Object.keys(okP).length;
        ok(up.map(function (x) { return x.s; }).join(",") === "5,4,3", sg.name + ": up-stroke = top 3 strings, high → low", up.map(function (x) { return x.s; }));
      });
      // 🎸 バンドのギターに自分のパターン → 作りなおし（端末から消しても、クリップの中身で作りなおせる）
      var cfg = B.defCfg(); cfg.parts.drums.on = false; cfg.parts.bass.on = false; cfg.parts.piano.on = false; cfg.parts.gtr.pat = "my:" + ex.pat.id;
      var snap = xh.snapAll(), rb = B.apply(D.project(), cfg, { kind: "all" }, {}); xh.commit(snap, "band my");
      var bt = B.bandTrack(D.project(), "gtr"), bc = bt && bt.clips[0];
      ok(rb.ok && bc && bc.ext.perf.gen.my && bc.ext.perf.gen.my.id === ex.pat.id, "band guitar uses my pattern (copied into the clip)", rb.why);
      Y.myPatDel(ex.pat.id); ok(Y.myPats().length === 0, "deleted from the device");
      var cp = X.chordPlan(D.project(), { "2": "ii" }, "keep"), gi = cp.items.filter(function (x) { return x.clip === bc; });
      ok(gi.length === 1 && gi[0].act === "regen" && gi[0].perf.gen.my, "chord change still regenerates from the embedded pattern", gi.map(function (x) { return x.act + ":" + x.why; }));
      // 画面
      D.playp.open("", { inst: "gtr" }); ph.render();
      ok(/dpl-my/.test(R.innerHTML) && /data-pl="mypat"/.test(R.innerHTML), "📐 panel renders");
    }
  }

  // ---------- 重点: ↶ ↷ がぴったり・コードを変えると伴奏がついてくる・手で直した所は残る・失敗しても曲は変わらない・JSON／ZIP の記録／MIDI ----------
  function focus() {
    var ok = function (c, m, d) { H.ok(c, "A41-43 focus: " + m, d); };
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, B = W.UGBand, Y = W.UGDawPlay, R = H.makeEl("div"), REF = require("./smf-ref");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.xmas.host, BAR = M.PPQ * 4;
    function J(o) { return JSON.stringify(o); }
    function pcsIn(c, bar) { var o = {}; c.notes.filter(function (n) { return c.start + n[0] >= bar * BAR && c.start + n[0] < (bar + 1) * BAR; }).forEach(function (n) { o[n[2] % 12] = 1; }); return Object.keys(o).map(Number).sort(function (a, b) { return a - b; }).join(","); }
    var p = M.newProject({ name: "bandF", bpm: 120, now: 141 }); M.newTrack(p, "メロディ", M.synthInstrument("pad"));
    M.newMidiClip(p, p.tracks[0], 0, BAR * 4, [[0, 960, 72, 0.7], [BAR, 960, 69, 0.7]], "メロディ");
    host.newSong(p); host.back(); p = D.project();
    // 失敗: キーもコードもない → ことわる・曲は 1 バイトも変わらない
    var j0 = J(D.project()), cfg = B.defCfg(), r0 = B.plan(p, cfg, { kind: "all" }, {});
    ok(!r0.ok && /キーがありません/.test(r0.why) && J(D.project()) === j0, "no key / chords: plan refused with a reason, song unchanged", r0.why);
    var a0 = B.apply(p, cfg, { kind: "all" }, {});
    ok(!a0.ok && J(D.project()) === j0, "no key / chords: apply refused too, song unchanged", a0.why);
    p.ext = { xmKey: 0, xmMode: "maj", xmChords: { "0": "I", "1": "vi", "2": "IV", "3": "V" } };
    j0 = J(D.project());
    var r1 = B.plan(p, cfg, { kind: "bars", bar: 256, bars: 2 }, {});
    ok(!r1.ok && /1〜256/.test(r1.why) && J(D.project()) === j0, "bars past the 256-bar limit: refused, song unchanged", r1.why);
    // ↶ ↷ は曲全体が 1 バイトもちがわない
    var snap = host.snapAll(), ra = B.apply(p, cfg, { kind: "all" }, {}); host.commit(snap, "band");
    var j1 = J(D.project());
    ok(ra.ok && ra.count("new") === 4, "apply on bars 1-4: drums / bass / piano / guitar = 4 new clips", ra.ok ? ra.count("new") : ra.why);
    host.undo(); ok(J(D.project()) === j0, "↶ after the band: the whole song is byte-identical to before");
    host.redo(); ok(J(D.project()) === j1, "↷: the whole song is byte-identical to the band result");
    p = D.project();
    // コードを変える → ベース・ピアノ・ギターがついてくる（ドラムはコードに関係ない）・メロディは変えない
    var mel0 = J(p.tracks[0]), bass = B.bandTrack(p, "bass").clips[0], pia = B.bandTrack(p, "piano").clips[0], gtr = B.bandTrack(p, "gtr").clips[0], drm0 = J(B.bandTrack(p, "drums").clips[0].notes);
    ok(pcsIn(bass, 1) === "9" || pcsIn(bass, 1).split(",").indexOf("9") >= 0, "before: bass bar 2 has A (vi = Am)", pcsIn(bass, 1));
    var cp = X.chordPlan(p, { "1": "ii" }, "keep"), acts = {};
    cp.items.forEach(function (x) { acts[B.bandTrack(p, "drums") === x.track ? "drums" : B.bandTrack(p, "bass") === x.track ? "bass" : B.bandTrack(p, "piano") === x.track ? "piano" : B.bandTrack(p, "gtr") === x.track ? "gtr" : x.track.name] = x.act; });
    ok(acts.bass === "regen" && acts.piano === "regen" && acts.gtr === "regen" && acts.drums !== "regen", "chord change plan: bass / piano / guitar regenerate, drums do not", acts);
    snap = host.snapAll(); X.chordApply(p, cp, 0, "maj"); host.commit(snap, "chord");
    p = D.project(); bass = B.bandTrack(p, "bass").clips[0]; pia = B.bandTrack(p, "piano").clips[0]; gtr = B.bandTrack(p, "gtr").clips[0];
    ok(pcsIn(bass, 1).split(",").every(function (x) { return [2, 5, 9].indexOf(Number(x)) >= 0; }) && pcsIn(bass, 1).split(",").indexOf("2") >= 0, "after: bass bar 2 uses Dm tones (root D)", pcsIn(bass, 1));
    ok(pcsIn(pia, 1) === "2,5,9" && pcsIn(gtr, 1) === "2,5,9", "after: piano and guitar bar 2 = D F A only", [pcsIn(pia, 1), pcsIn(gtr, 1)]);
    ok(pcsIn(pia, 0) === "0,4,7" && pcsIn(pia, 2) === "0,5,9", "after: piano bars 1 and 3 still C and F", [pcsIn(pia, 0), pcsIn(pia, 2)]);
    ok(J(p.tracks[0]) === mel0 && J(B.bandTrack(p, "drums").clips[0].notes) === drm0, "after: melody track and drums unchanged");
    ok(["bass", "piano", "gtr"].every(function (k) { return B.clipState(B.bandTrack(p, k).clips[0]) === "gen"; }), "after: the 3 parts are still 'gen' (made by the band, not hand-edited)");
    // 手で直したピアノは、コードを変えても残る
    pia.notes[0][3] = 0.21; var handP = J(pia.notes);
    ok(B.clipState(pia) === "edited", "hand edit (one velocity) → piano is 'edited'", B.clipState(pia));
    cp = X.chordPlan(p, { "2": "ii" }, "keep");
    var pit = cp.items.filter(function (x) { return x.clip === pia; })[0];
    ok(pit && pit.act === "keep", "chord change plan keeps the hand-edited piano", pit && pit.act);
    snap = host.snapAll(); X.chordApply(p, cp, 0, "maj"); host.commit(snap, "chord2");
    p = D.project();
    ok(J(B.bandTrack(p, "piano").clips[0].notes) === handP && pcsIn(B.bandTrack(p, "gtr").clips[0], 2) === "2,5,9", "after: the hand-edited piano is exactly as it was, the guitar followed (bar 3 = Dm)", pcsIn(B.bandTrack(p, "gtr").clips[0], 2));
    // 同じ設定でもう一度 🎸 → 手で直したピアノは残す（消さない）
    var rr = B.apply(p, cfg, { kind: "all" }, {});
    ok(rr.ok && rr.items.some(function (x) { return x.part === "piano" && x.act === "keep"; }) && J(B.bandTrack(p, "piano").clips[0].notes) === handP, "band again: the hand-edited piano is kept as is");
    // JSON の往復（M.clean）・ZIP の記録（toRecord → parseRecordText）で、バンドの印とギターの弦が残る
    var js = M.clean(JSON.parse(J(D.project()))), rt = M.parseRecordText(J(M.toRecord(D.project(), 5)));
    ["drums", "bass", "piano", "gtr"].forEach(function (k) {
      var c = B.bandTrack(D.project(), k).clips[0], cj = M.findClip(js, c.id), cr = rt.ok ? M.findClip(rt.project, c.id) : null;
      ok(cj && cr && J(cj.clip.notes) === J(c.notes) && J(cj.clip.ext) === J(c.ext) && J(cr.clip.notes) === J(c.notes) && J(cr.clip.ext) === J(c.ext) && B.clipState(cr.clip) === B.clipState(c), k + ": JSON and ZIP record round trips keep the notes, ext (band / xgen / perf) and state", k);
    });
    // MIDI: 音符の数・高さ・強さが曲と同じ（同じ高さの重なりなし）
    var mr = M.midiExport(D.project()), rf = REF.parse(mr.bytes), got = [], want = [];
    rf.tracks.forEach(function (tr) { REF.pairNotes(tr).notes.forEach(function (n) { got.push(n.key + ":" + n.vel); }); });
    D.project().tracks.forEach(function (t) { t.clips.forEach(function (c) { c.notes.forEach(function (n) { want.push(n[2] + ":" + Math.max(1, Math.min(127, Math.round(n[3] * 127)))); }); }); });
    ok(mr.ok && J(got.sort()) === J(want.sort()), "MIDI export: every note (pitch + velocity) of the song, nothing more, nothing less", [got.length, want.length]);
    // ⭐ 自分のパターン: 端末の保存が使えなくても落ちない（保存できないと言う）
    var ls = W.localStorage, setI = ls.setItem; ls.setItem = function () { throw new Error("QuotaExceeded"); };
    var bad = Y.myPatSave({ v: 1, id: "x1", name: "x", num: 4, den: 4, tpb: BAR, bars: 1, st: [[0, "D", 0.8, 10, "a"]] });
    ls.setItem = setI;
    ok(bad && !bad.ok && typeof bad.why === "string" && Y.myPats().every(function (m) { return m.id !== "x1"; }), "my pattern: storage full → not saved, a reason, no half-saved pattern", bad);
    var good = Y.myPatSave({ v: 1, id: "x1", name: "x", num: 4, den: 4, tpb: BAR, bars: 1, st: [[0, "D", 0.8, 10, "a"]] });
    ok(good.ok && Y.myPats().some(function (m) { return m.id === "x1"; }), "my pattern: the same pattern saves once the storage works (so the refusal above was the storage)", good);
  }

  a41(); a42(); a43(); focus();
};
