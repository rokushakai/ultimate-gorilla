// §349 A67: 曲全体の展開（セクションの表・楽器の出入り・サビの音域・境目のつなぎ・ブレイク・アウトロの終わり）。数値の確かめ（耳は別）
"use strict";
var H = require("./harness"), S0 = require("./arr-song"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("a67");
  var ok = H.ok, J = S0.J;
  function setOf(S, o) { var s = S.U.defSet(), k; for (k in o || {}) { if (o.hasOwnProperty(k)) { s[k] = o[k]; } } return s; }
  var FULL = [["イントロ", 4], ["Aメロ", 4], ["Bメロ", 4], ["サビ", 8], ["間奏", 4], ["ブリッジ", 4], ["ラストサビ", 8], ["アウトロ", 4]];
  function make(o, setO) { var S = S0.boot(o), st = setOf(S, setO), r = S.apply(st); S.r = r; S.set = st; return S; }
  // セクションごと: 音のある楽器・1 小節の発音・平均の強さ
  function secStats(S) {
    var M = S.M, p = S.p();
    return M.sectionsOf(p).map(function (sec) {
      var a = sec.tick, b = sec.tick + sec.len, bars = M.tickToBar(p, b).bar - M.tickToBar(p, a).bar, parts = [], on = 0, vs = 0, vn = 0;
      S.bandTracks().forEach(function (t) { var n = 0; t.clips.forEach(function (c) { c.notes.forEach(function (q) { var at = c.start + q[0]; if (at >= a && at < b) { n++; vs += q[3]; vn++; } }); }); if (n) { parts.push(t.ext.band); var g = {}; S.notesOf(t.ext.band).forEach(function (q) { if (q[0] >= a && q[0] < b) { g[Math.floor(q[0] / 60)] = 1; } }); on += Object.keys(g).length; } }); // ストロークの弦の時間差は 1 回と数える（60 tick）
      return { name: sec.name, a: a, b: b, parts: parts, npb: on / Math.max(1, bars), vel: vn ? vs / vn : 0 };
    });
  }
  function sec(st, name) { return st.filter(function (x) { return x.name === name; })[0]; }
  function within(S, pid, a, b) { return S.notesOf(pid).filter(function (q) { return q[0] >= a && q[0] < b; }); }

  // ---------- 1. フルの構成（4/4・ポップス・リッチ・標準の盛り上がり）----------
  var F = make({ meter: [4, 4], bars: 40, secs: FULL }, { style: "pop", plan: "rich", mood: "bright", arc: "std" }), st = secStats(F);
  ok(F.r.ok && st.length === 8, "full form: made (8 sections)", F.r.ok ? st.map(function (x) { return x.name + ":" + x.parts.length; }) : F.r.why);
  var I = sec(st, "イントロ"), A = sec(st, "Aメロ"), Bm = sec(st, "Bメロ"), C = sec(st, "サビ"), Lc = sec(st, "ラストサビ"), Br = sec(st, "ブリッジ"), O = sec(st, "アウトロ");
  ok(I.parts.length >= 1 && I.parts.length <= 2 && I.parts.indexOf("drums") < 0, "intro: only one or two instruments, no drums", I.parts);
  ok(A.parts.length > I.parts.length && A.npb < Bm.npb && Bm.npb < C.npb, "density builds: intro < A < B < chorus (attacks per bar)", [I.npb, A.npb, Bm.npb, C.npb]);
  ok(C.vel > A.vel + 0.03 && C.parts.length > A.parts.length, "chorus: louder and more instruments than A", [A.vel, C.vel, A.parts, C.parts]);
  ok(Lc.parts.length >= C.parts.length && (Lc.vel > C.vel || Lc.npb > C.npb), "last chorus: at least as many instruments and louder or busier than the chorus", [C, Lc].map(function (x) { return [x.parts.length, Math.round(x.vel * 100) / 100, x.npb]; }));
  ok(A.parts.indexOf("bell") < 0 && C.parts.indexOf("bell") >= 0, "bell enters at the chorus (not in A)", [A.parts, C.parts]);
  var sB = within(F, "str", Bm.a, Bm.b), sC = within(F, "str", C.a, C.b);
  ok(sB.length && sC.length && S0.meanPitch(sC) >= S0.meanPitch(sB) + 6, "strings go up in the chorus (register)", [S0.meanPitch(sB), S0.meanPitch(sC)]);
  ok(within(F, "drums", Br.a, Br.b).length < within(F, "drums", C.a, C.b).length / 2 * (Br.b - Br.a) / (C.b - C.a) * 2 && Br.parts.indexOf("gtr") < 0, "bridge: lighter drums, no guitar (contrast)", Br.parts);
  // ブレイク（サビの前の 1 拍: ドラム以外は鳴らさない・つなぎのフィルとベースは鳴る）
  var cut = Bm.b - 960, held = [];
  F.bandTracks().forEach(function (t) { if (t.ext.band === "drums") { return; } F.notesOf(t.ext.band).forEach(function (q) { if (q[0] < Bm.b && q[0] + q[1] > cut) { held.push(t.ext.band + "@" + q[0]); } }); });
  ok(held.length === 0, "break before the chorus: the last beat of B is silent except drums", held.slice(0, 6));
  var lk = F.p().ext.xmLinks || {}, lB = lk[F.M.sectionsOf(F.p())[2].id];
  ok(lB && lB.clips.length >= 2 && lB.o.kinds.drum && lB.o.kinds.bass, "B → chorus: an A29 fill with a bass pickup", lB && lB.o);
  var heldA = []; F.bandTracks().forEach(function (t) { if (t.ext.band !== "drums") { F.notesOf(t.ext.band).forEach(function (q) { if (q[0] < A.b && q[0] + q[1] > A.b - 960) { heldA.push(q); } }); } });
  ok(heldA.length > 0, "no break before B (A → B keeps playing)");
  // つなぎ: 境目ごとに 1 つ（フィルを二重にしない ＝ 元のドラムはつなぎの所でマスク）
  var nL = Object.keys(lk).length, masks = 0; Object.keys(lk).forEach(function (k) { masks += (lk[k].mask || []).filter(function (m) { return m[0] === F.part("drums").id; }).length; });
  ok(nL >= 5 && nL <= 7 && masks === Object.keys(lk).filter(function (k) { return lk[k].o.kinds.drum; }).length, "one link per boundary at most; each drum fill masks the band drums in its window (no double fill)", [nL, masks]);
  // アウトロの終わり
  var last = O.b - 3840, tail = [];
  F.bandTracks().forEach(function (t) { F.notesOf(t.ext.band).forEach(function (q) { if (q[0] > last + (t.ext.band === "gtr" || t.ext.band === "uke" ? 120 : 0) && q[0] < O.b) { tail.push(t.ext.band + "@" + (q[0] - last)); } }); });
  ok(tail.length === 0, "outro: the last bar is one held chord (no attacks after its downbeat)", tail.slice(0, 6));

  // ---------- 2. 共通の曲（12/8・Aメロ 4・Bメロ 4・サビ 8）----------
  var T = make({ meter: [12, 8] }, { style: "pop", arc: "std" }), s2 = secStats(T);
  ok(T.r.ok && sec(s2, "Aメロ").parts.length < sec(s2, "サビ").parts.length + 1 && sec(s2, "Aメロ").npb < sec(s2, "サビ").npb, "12/8 common song: chorus busier than A", s2.map(function (x) { return [x.name, x.parts.length, x.npb]; }));
  var b12 = T.M.sectionsOf(T.p())[1], cut12 = b12.tick + b12.len - 1440, held12 = [];
  T.bandTracks().forEach(function (t) { if (t.ext.band !== "drums") { T.notesOf(t.ext.band).forEach(function (q) { if (q[0] < b12.tick + b12.len && q[0] + q[1] > cut12) { held12.push(t.ext.band); } }); } });
  ok(held12.length === 0, "12/8: the break before the chorus is one dotted quarter", held12);
  var bd = make({ meter: [12, 8] }, { style: "b68", arc: "std" });
  ok(bd.r.ok && !Object.keys(bd.p().ext.band.secs).some(function (k) { var p = bd.p().ext.band.secs[k].p; return Object.keys(p).some(function (id) { return p[id].x && p[id].x.br; }); }), "6/8・12/8 ballad: no break (style rule)");

  // ---------- 3. 盛り上がりの曲線・展開なし ----------
  var Fl = make({ meter: [4, 4], bars: 40, secs: FULL }, { style: "pop", arc: "flat" }), sf = secStats(Fl);
  ok(Math.abs(sec(sf, "Aメロ").parts.length - sec(sf, "サビ").parts.length) <= 1, "arc flat: A and chorus have about the same instruments", [sec(sf, "Aメロ").parts, sec(sf, "サビ").parts]);
  var Nd = S0.boot({ meter: [4, 4] }), dn = Nd.U.design(Nd.p(), setOf(Nd, { dev: false }));
  ok(dn.ok && Object.keys(dn.cfg.secs).length === 0 && !dn.cfg.links, "section development off: no section table, no link settings");
  var Ns = S0.boot({ meter: [4, 4], secs: [] }), ds = Ns.U.design(Ns.p(), setOf(Ns, {}));
  ok(ds.ok && Object.keys(ds.cfg.secs).length === 0, "no sections: the whole song as one (no table)");
  var outl = F.p().ext.band.arr && F.U.design(F.p(), F.set).outline;
  ok(outl && outl.length === 8 && outl[3].parts.length > outl[1].parts.length, "design returns a section outline for the screen", outl && outl.map(function (x) { return x.name + ":" + x.parts.join("/"); }));

  // ---------- 4. 見本 ＝ 確定・↶ ↷・同じシード・コードの追従・手直し ----------
  var P = S0.boot({ meter: [4, 4], bars: 40, secs: FULL }), sp = setOf(P, { style: "pop", plan: "rich", mood: "bright" }), j0 = P.json(), pl = P.U.plan(P.p(), sp);
  P.apply(sp); var j1 = P.json();
  ok(pl.ok && J(pl.shadow.tracks) === P.tracks(), "preview = result (full form)");
  P.host.undo(); ok(P.json() === j0, "↶ once: byte-identical"); P.host.redo(); ok(P.json() === j1, "↷");
  ok(P.tracks() === F.tracks(), "same settings and seed: same arrangement");
  ok(P.p().tracks.length <= 16, "within 16 tracks (band + links + melody)", P.p().tracks.length);
  // B の中のコードを変える → ブレイクのまま
  var bB = P.M.sectionsOf(P.p())[2], barB = P.M.tickToBar(P.p(), bB.tick).bar - 1; P.chord((function () { var o = {}; o[String(barB + 3)] = "ii"; return o; })());
  var held2 = []; P.bandTracks().forEach(function (t) { if (t.ext.band !== "drums") { P.notesOf(t.ext.band).forEach(function (q) { if (q[0] < bB.tick + bB.len && q[0] + q[1] > bB.tick + bB.len - 960) { held2.push(t.ext.band); } }); } });
  ok(held2.length === 0 && P.part("piano").clips.some(function (c) { return c.ext.xgen && c.ext.xgen.ar && c.ext.xgen.ar.br; }), "chord change in B: made again and the break stays", held2);
  // 手で直したサビのピアノは、もう一度おまかせ編曲しても残す
  var cP = P.part("piano").clips.filter(function (c) { return c.start === P.M.sectionsOf(P.p())[3].tick; })[0]; cP.notes[0][3] = 0.2; var keep = J(cP.notes);
  var r2 = P.apply(setOf(P, { style: "pop", plan: "rich", mood: "bright", seed: 3 }));
  ok(r2.ok && J(P.M.findClip(P.p(), cP.id).clip.notes) === keep && r2.items.some(function (it) { return it.act === "keep"; }), "re-arranging keeps a hand-edited chorus clip (reason in the plan)");
  // 保存・MIDI
  var rec = P.M.parseRecordText(J(P.M.toRecord(P.p(), 5)));
  ok(rec.ok && J(rec.project.tracks) === P.tracks() && J(rec.project.ext.band) === J(P.p().ext.band), "JSON/ZIP record keeps the arrangement, section table and links");
  var mr = P.M.midiExport(P.p()), rf = mr.ok ? REF.parse(mr.bytes) : { errors: ["x"], tracks: [] };
  ok(mr.ok && rf.errors.length === 0 && rf.tracks.length >= 8, "MIDI export: standard MIDI, one track per instrument", rf.tracks.length);
};
