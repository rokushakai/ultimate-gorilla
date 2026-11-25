// §347 A64: アレンジのクリップから「🎞️ もう 1 テイク（すぐ録る）」＝ そのクリップの楽器・トラック・範囲（クリップ）で 別テイク をすぐ録る（A36 の録音・テイク・A55 のすぐ録る と同じ）
"use strict";
var H = require("./harness");

module.exports = async function () {
  H.suite("a64");
  var ok = H.ok;
  function J(o) { return JSON.stringify(o); }
  function boot() {
    var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, Y = W.UGDawPlay, B = W.UGBand, R = H.makeEl("div");
    A.start("daw", R, {}); X.needLoad = function () { return false; };
    var host = D.playp.host; host.autoLat = function () { return 0; };
    var p = M.newProject({ name: "A64", bpm: 120, now: 64 }), BAR = 3840, bk = M.newTrack(p, "伴奏", M.synthInstrument("pad"));
    M.newMidiClip(p, bk, 0, BAR * 8, [[0, 100, 48, 0.5]], "伴奏");
    p.ext = { xmKey: 0, xmMode: "maj", xmChords: { "0": "I", "1": "vi", "2": "IV", "3": "V" } };
    D.xmas.host.newSong(p); D.xmas.host.back();
    var S = { env: env, W: W, D: D, M: M, X: X, Y: Y, B: B, R: R, host: host, BAR: BAR };
    S.clip = function (id) { var f = M.findClip(D.project(), id); return f ? f.clip : null; };
    S.adv = function (to) { var P = D.player(), ac = P ? P.ac : host.ac(), g = 0; while (ac.currentTime < to && g++ < 1500) { ac.currentTime += 0.025; D.pump(); Y.tick(); } };
    // 弾いたクリップ（perf つき）を置く: inst ＝ uke／gtr（capo）／piano／drum
    S.played = function (inst, o) {
      o = o || {}; var q = D.project(), snd = inst === "drum" ? null : M.synthInstrument(inst === "piano" ? "epiano" : "pluck"), t = inst === "drum" ? M.newTrack(q, "ドラム（叩いた）", M.drumInstrument()) : M.newTrack(q, inst + "（弾いた）", snd);
      var ns = inst === "drum" ? [[0, 0, 36, 0.9], [960, 0, 38, 0.8]] : (inst === "piano" ? [[0, 900, 60, 0.7], [0, 900, 64, 0.7]] : [[0, 900, 67, 0.8], [6, 900, 60, 0.8], [12, 900, 64, 0.8], [18, 900, 72, 0.8]]);
      var c = M.newMidiClip(q, t, o.start || 0, BAR * (o.bars || 2), ns, "弾いた"); c.notes = M.cleanNotes(c.notes);
      var str = inst === "uke" || inst === "gtr" ? c.notes.map(function (n) { return [67, 60, 64, 72].indexOf(n[2]); }) : c.notes.map(function () { return -1; });
      c.ext.perf = { v: 2, inst: inst, tun: inst === "uke" ? (o.low ? "low" : "high") : (inst === "gtr" ? "std" : ""), src: "live", str: str, passes: [], comp: 0, auto: 0, sig: Y.sigOf(c.notes) };
      if (inst === "gtr") { c.ext.perf.capo = o.capo || 0; }
      return { t: t, c: c };
    };
    S.take = function (cid) { return D.clipTake ? D.clipTake(cid) : { ok: false, why: "no clipTake" }; };
    return S;
  }

  // ---------- 1. ウクレレ（low G）のクリップ: クリップを選んで 🎞️ → すぐカウントイン → 録ると テイク B ----------
  var S = boot(), Y = S.Y, D = S.D, M = S.M, u = S.played("uke", { low: true, start: S.BAR, bars: 2 });
  u.c.notes[0][3] = 0.33; u.c.ext.perf.sig = ""; var handA = J(u.c.notes); // 手で直した（弦の情報は合わなくなる）
  D.state().view = "arr"; D.state().sel = { kind: "clip", id: u.c.id }; D.xmas.host.render();
  ok(/data-cl="take1"/.test(S.R.innerHTML) && /もう 1 テイク/.test(S.R.innerHTML), "the selected clip's panel shows 🎞️ もう 1 テイク（すぐ録る）");
  ok(Y.takeWhy && Y.takeWhy(S.host, u.c.id) === "", "takeWhy: OK for a played ukulele clip");
  var j0 = J(D.project()), undo0 = D.state().undo.length, r = S.take(u.c.id), rc = Y.rec();
  ok(r.ok && D.state().view === "play" && rc && (rc.state === "wait" || rc.state === "count") && rc.mode === "take" && rc.cid === u.c.id, "one tap: the play panel opens and the count-in starts (take mode on that clip)", [r.why, D.state().view, rc && rc.state, rc && rc.mode]);
  ok(Y.ui().inst === "uke" && Y.ui().lowG === true && Y.ui().tid === u.t.id && rc && rc.a === S.BAR && rc.b === 3 * S.BAR, "instrument (ukulele, low G as recorded), track and range (the clip: bars 2-3) chosen automatically", [Y.ui().inst, Y.ui().lowG, rc && rc.a, rc && rc.b]);
  ok(J(D.project()) === j0, "starting does not change the song");
  Y.tick(); rc = Y.rec(); Y.setChord("Am"); S.adv(rc.t0 - 0.01); Y.strumAt(S.host, "down", rc.t0, 0.9); S.adv(rc.tEnd + 0.3);
  var c1 = S.clip(u.c.id), tk = Y.takesOf(c1);
  ok(!Y.rec() && tk.ok && tk.list.length === 2 && tk.cur === "B" && J(c1.ext.mtakes.list[0].notes) === handA, "after the take: take B is used, take A keeps the hand-edited notes exactly", tk.list && tk.list.map(function (x) { return x.id; }));
  ok(D.state().undo.length === undo0 + 1, "one undo step");
  var j1 = J(D.project()); D.xmas.host.undo(); ok(J(D.project()) === j0, "↶: byte-identical to before (no take B)"); D.xmas.host.redo(); ok(J(D.project()) === j1, "↷: take B again");

  // ---------- 2. やめる → 曲は変わらない ----------
  var j2 = J(D.project()); D.state().view = "arr"; var r2 = S.take(u.c.id); ok(r2.ok && !!Y.rec(), "again from the clip: recording");
  Y.act(S.host, "cancel"); ok(!Y.rec() && J(D.project()) === j2, "cancel during the count-in: song byte-identical");

  // ---------- 3. 楽器を自動で選ぶ（ギター capo 2・ピアノ・ドラム・手で書いた MIDI）----------
  var G = boot(), g = G.played("gtr", { capo: 2 }); G.D.state().view = "arr"; var rg = G.take(g.c.id);
  ok(rg.ok && G.Y.ui().inst === "gtr" && G.Y.ui().capo === 2 && G.Y.rec() && G.Y.rec().mode === "take", "guitar clip (capo 2): guitar, capo 2, take mode", [G.Y.ui().inst, G.Y.ui().capo]); G.Y.act(G.host, "cancel");
  var Pn = boot(), pc = Pn.played("piano"); var rp = Pn.take(pc.c.id); ok(rp.ok && Pn.Y.ui().inst === "piano", "piano clip: piano", Pn.Y.ui().inst); Pn.Y.act(Pn.host, "cancel");
  var Dr = boot(), dc = Dr.played("drum"); var rd = Dr.take(dc.c.id); ok(rd.ok && Dr.Y.ui().inst === "drum", "drum clip: drums", Dr.Y.ui().inst); Dr.Y.act(Dr.host, "cancel");
  var Hw = boot(), ht = Hw.M.newTrack(Hw.D.project(), "ピアノ（手で書いた）", { type: "sample", prog: 0 }), hc = Hw.M.newMidiClip(Hw.D.project(), ht, 0, Hw.BAR, [[0, 900, 60, 0.6]], "手書き");
  var rh = Hw.take(hc.id); ok(rh.ok && Hw.Y.ui().inst === "piano" && Hw.Y.rec() && Hw.Y.rec().mode === "take", "hand-written MIDI clip on a piano track: piano (from the track), take mode", [rh.why, Hw.Y.ui().inst]); Hw.Y.act(Hw.host, "cancel");

  // ---------- 4. 録れないとき: 理由・録らない・曲は変わらない ----------
  var F = boot(), fu = F.played("uke"), jf = J(F.D.project()); F.host.frozen = function () { return true; };
  var wf = F.Y.takeWhy(F.host, fu.c.id), rf = F.take(fu.c.id);
  ok(/フリーズ/.test(wf) && !rf.ok && !F.Y.rec() && J(F.D.project()) === jf && F.D.state().view !== "play", "frozen track: refused with the freeze reason, no recording, song unchanged, stays on the arrangement", [wf, F.D.state().view]);
  var Fl = boot(), fl = Fl.played("uke"), k; for (k = 0; k < 7; k++) { Fl.Y.addTake(fl.c, fl.c.notes.map(function (n) { return n.slice(); }), JSON.parse(J(fl.c.ext.perf)), "x" + k, k + 2); }
  var jl = J(Fl.D.project()), rl = Fl.take(fl.c.id); ok(!rl.ok && /テイク/.test(rl.why) && !Fl.Y.rec() && J(Fl.D.project()) === jl, "8 takes already: refused (reason), nothing changed", rl.why);
  var Bd = boot(), cfg = Bd.B.defCfg(); cfg.fill = false; var sn = Bd.D.xmas.host.snapAll(); Bd.B.apply(Bd.D.project(), cfg, { kind: "all" }, {}); Bd.D.xmas.host.commit(sn, "band");
  var bc = Bd.B.bandTrack(Bd.D.project(), "bass").clips[0], jb = J(Bd.D.project()), rb = Bd.take(bc.id);
  ok(!rb.ok && /バンド|伴奏/.test(rb.why) && J(Bd.D.project()) === jb, "band clip: refused (re-make it with 🎸 — a take would stop the band from following chords), song unchanged", rb.why);
  var Rc = boot(), ru = Rc.played("uke"), rv = Rc.played("uke", { start: 4 * Rc.BAR }); Rc.take(ru.c.id); var rr = Rc.take(rv.c.id);
  ok(!rr.ok && Rc.Y.rec() && Rc.Y.rec().cid === ru.c.id, "while recording: a second 🎞️ is refused (the first recording goes on)", rr.why); Rc.Y.act(Rc.host, "cancel");
  ok(Rc.Y.takeWhy(Rc.host, "nope") !== "", "unknown clip: a reason");
};
