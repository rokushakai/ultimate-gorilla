// §354 A70 歌メロ連動の自然さ（休符の応答の再配置・余白・セクションの役割・サビの勢い）。🎶 応答と勢い（mx）を ON にしたときだけ
"use strict";
var H = require("./harness");
var S0 = require("./arr-song");
var C = require("./a69-cases");
var GOLD = require("./fixtures/a69-off-golden.json");
var GOLD69 = require("./fixtures/a70-a69-golden.json");
var ok = H.ok, J = S0.J;

module.exports = async function () {
  H.suite("a70");
  function mix(a, b) { var o = JSON.parse(J(a)), k; for (k in b) { if (b.hasOwnProperty(k)) { o[k] = b[k]; } } return o; }
  var SECS = [["Aメロ", 4], ["Bメロ", 4], ["サビ", 4], ["ラストサビ", 4]];
  var BASE = { style: "b68", plan: "rich", mood: "bright", cx: 1, lead: "auto", arc: "std", dev: true, seed: 1 };
  function song(meter) { return S0.boot({ meter: meter || [12, 8], melody: "a69", secs: SECS }); }
  function boot(o) { var S = S0.boot(o || { meter: [12, 8], melody: "a69", secs: SECS }); S.h = S.D.xmas.host; S.D.state().view = "xmas"; S.X.ui.tab = "band"; S.B.ui().view = "arr"; S.act = function (v) { return S.U.act(S.h, v); }; S.html = function () { S.h.render(); return S.R.innerHTML; }; return S; }
  function nonBand(proj) { return J(proj.tracks.filter(function (t) { return !(t.ext && t.ext.band); })); }
  // 応答の音だけを取り出す（post を包んで rp なしと比べる・テストだけ）
  function answersOf(Sx, set) {
    var A = Sx.W.UGArr, orig = A.post, out = [];
    A.post = function (r, o) {
      var ar = o && o.ar;
      if (!ar || !ar.rp || r.drum) { return orig(r, o); }
      var o2 = {}, k; for (k in o) { if (o.hasOwnProperty(k)) { o2[k] = o[k]; } } o2.ar = JSON.parse(J(ar)); delete o2.ar.rp;
      var r2 = JSON.parse(J(r)); orig(r2, o2); var res = orig(r, o), have = {};
      r2.notes.forEach(function (n) { var q = n[0] + ":" + n[1] + ":" + n[2]; have[q] = (have[q] || 0) + 1; });
      r.notes.forEach(function (n) { var q = n[0] + ":" + n[1] + ":" + n[2]; if (have[q]) { have[q]--; } else { out.push([o.at + n[0], n[1], n[2], n[3], o.snd, o.type]); } });
      return res;
    };
    var r = Sx.U.plan(Sx.p(), set); A.post = orig;
    return { ans: out, sh: r.ok ? r.shadow : null, why: r.why };
  }
  var CH = { I: [0, 4, 7], vi: [9, 0, 4], IV: [5, 9, 0], V: [7, 11, 2] };
  // セクションの強さ（バンドのトラックごとの発音の時刻 × 強さの合計 / 小節）
  function energy(proj, M) {
    var out = {};
    M.sectionsOf(proj).forEach(function (z) {
      var a = z.tick, b = z.tick + z.len, bars = z.len / M.ticksPerBar(M.meterAt(proj, a)), en = 0;
      proj.tracks.forEach(function (t) { if (!t.ext || !t.ext.band) { return; } var ts = {}; t.clips.forEach(function (c) { c.notes.forEach(function (n) { var at = c.start + n[0]; if (at >= a && at < b) { ts[at] = Math.max(ts[at] || 0, n[3]); } }); }); Object.keys(ts).forEach(function (q) { en += ts[q]; }); });
      out[z.name] = en / bars;
    });
    return out;
  }
  function measure(meter, style, ml, mx) {
    var Sx = song(meter), M = Sx.M, set = mix(BASE, { style: style, ml: ml, mx: mx ? 1 : 0 }), R = answersOf(Sx, set), p = R.sh;
    if (!p) { return { err: R.why }; }
    var mel = C.melNotes(p), busy = C.busyOf(mel), end = M.barToTick(p, 16), tpb = M.ticksPerBar({ num: meter[0], den: meter[1] }), beat = meter[1] === 8 ? 1440 : 960;
    var gaps = C.gapsOf(busy, end), first = busy[0][1], big = gaps.filter(function (g) { return g[0] >= first && g[1] < end && g[1] - g[0] >= beat; });
    var dec = C.notesOf(p, "bell").concat(C.notesOf(p, "harp"));
    function over(n) { var a = n[0], b = n[0] + Math.max(1, n[1]), ov = 0; busy.forEach(function (z) { ov += Math.max(0, Math.min(b, z[1]) - Math.max(a, z[0])); }); return ov > 30; }
    var fitBad = [], late = [], fill = [];
    R.ans.forEach(function (n) {
      var b0 = Math.floor(n[0] / tpb), b1 = Math.floor((n[0] + n[1] - 1) / tpb), b, pc = ((n[2] % 12) + 12) % 12;
      for (b = b0; b <= b1; b++) { if (CH[p.ext.xmChords[String(b)]].indexOf(pc) < 0) { fitBad.push(n); break; } }
      var nx = mel.filter(function (q) { return q[0] > n[0]; })[0]; if (nx && nx[0] - (n[0] + n[1]) < 240) { late.push(n); }
    });
    gaps.filter(function (g) { return g[0] >= first && g[1] < end && g[1] - g[0] >= 2 * beat; }).forEach(function (g) { var a = R.ans.filter(function (n) { return n[0] >= g[0] && n[0] < g[1]; }); if (a.length) { fill.push((Math.max.apply(null, a.map(function (n) { return n[0] + n[1]; })) - g[0]) / (g[1] - g[0])); } });
    var perRest = big.map(function (g) { return R.ans.filter(function (n) { return n[0] >= g[0] && n[0] < g[1]; }); });
    return { p: p, M: M, ans: R.ans, dec: dec, decOver: dec.filter(over).length, ansOver: R.ans.filter(over).length, fitBad: fitBad, late: late, fill: fill, used: perRest.filter(function (a) { return a.length; }).length, big: big.length, perRest: perRest, en: energy(p, M), mel: mel, busy: busy };
  }

  var S = boot(), U = S.U;
  ok(U.defSet().mx === 0, "default: 🎶 応答と勢い (mx) is off — existing songs and A69 settings keep their sound", U.defSet().mx);
  ok(U.cleanSet({ mx: 1 }).mx === 1 && U.cleanSet({ mx: "1" }).mx === 0 && U.cleanSet({ mx: 2 }).mx === 0 && U.cleanSet({}).mx === 0, "cleanSet: mx is 0 or 1 only");
  ok(Array.isArray(U.ROLES) || (U.ROLES && typeof U.ROLES === "object"), "UGArr.ROLES: the section-role table (A・B・サビ・ラストサビ) is exposed for the screen and tests");

  // ---------- 1. 互換: OFF は旧版と同じ・mx を入れても OFF は同じ・mx なしの 自然・積極的 は v3.16 と同じ ----------
  var cs = C.list(), badOff = [], bad69 = [], i;
  for (i = 0; i < cs.length; i++) {
    var c = cs[i], Sx = S0.boot(c.boot), rOff = Sx.U.plan(Sx.p(), mix(c.set, { ml: "off", mx: 1 }));
    if (!rOff.ok || C.sig(rOff.shadow) !== GOLD.cases[c.id]) { badOff.push(c.id); }
    ["nat", "act"].forEach(function (ml) { var r = Sx.U.plan(Sx.p(), mix(c.set, { ml: ml })); if (!r.ok || C.sig(r.shadow) !== GOLD69.cases[c.id + "|" + ml]) { bad69.push(c.id + "|" + ml); } });
  }
  ok(cs.length === 72 && badOff.length === 0, "OFF (even with mx:1): the MIDI of all 72 cases equals v3.15", badOff.slice(0, 4));
  ok(bad69.length === 0, "自然・積極的 without 🎶 応答と勢い: the MIDI of all 144 cases equals v3.16 (A69 is not replaced)", bad69.slice(0, 4));

  // ---------- 2. 歌を邪魔しない（12/8 と 4/4・スタイルごと・自然と積極的）----------
  var CASES = [[[12, 8], ["pop", "acoustic", "ballad", "rock", "b68", "gospel"]], [[4, 4], ["pop", "acoustic", "ballad", "rock", "gospel"]]];
  var R = {}, nAns = 0, decOv = 0, ansOv = 0, fitB = [], lateB = [], fillMax = 0, weakC = [], weakL = [], gainC = [], errs = [];
  CASES.forEach(function (cc) {
    cc[1].forEach(function (st) {
      ["nat", "act"].forEach(function (ml) {
        var k = cc[0].join("/") + " " + st + " " + ml, a = measure(cc[0], st, ml, true), b = measure(cc[0], st, ml, false), o = measure(cc[0], st, "off", false);
        if (a.err || b.err || o.err) { errs.push(k); return; }
        R[k] = a; nAns += a.ans.length; decOv += a.decOver; ansOv += a.ansOver;
        fitB = fitB.concat(a.fitBad.map(function (n) { return k + "@" + n[0]; })); lateB = lateB.concat(a.late.map(function (n) { return k + "@" + n[0]; }));
        a.fill.forEach(function (f) { fillMax = Math.max(fillMax, f); });
        var cb = a.en["サビ"] / a.en["Bメロ"], lb = a.en["ラストサビ"] / a.en["Bメロ"], cb69 = b.en["サビ"] / b.en["Bメロ"];
        if (cb < 1.1) { weakC.push([k, +cb.toFixed(2)]); }
        if (lb < cb) { weakL.push([k, +cb.toFixed(2), +lb.toFixed(2)]); }
        if (a.en["サビ"] < b.en["サビ"] - 0.001 || a.en["ラストサビ"] < b.en["ラストサビ"] - 0.001) { gainC.push([k, +b.en["サビ"].toFixed(1), +a.en["サビ"].toFixed(1)]); }
        a.offEn = o.en; a.a69 = b;
      });
    });
  });
  ok(errs.length === 0, "every case can be arranged", errs);
  ok(nAns > 0 && decOv === 0 && ansOv === 0, "🎶: no bell/harp note and no answer note overlaps the singing (0 %)", [nAns, decOv, ansOv]);
  ok(lateB.length === 0, "🎶: every answer ends at least 240 ticks before the next sung note", lateB.slice(0, 4));
  ok(fitB.length === 0, "🎶: every answer note is a chord tone of each bar it sounds in (chord fit 100 %)", fitB.slice(0, 4));
  ok(fillMax > 0 && fillMax <= 0.55, "🎶: in a rest of 2 beats or more, the answer uses at most about half of it (space is left)", +fillMax.toFixed(2));
  ok(weakC.length === 0, "🎶: the chorus is at least 1.1 × as strong as Bメロ in every style (A69 can drop below 1.0)", weakC.slice(0, 6));
  ok(weakL.length === 0, "🎶: the last chorus is at least as strong as the chorus", weakL.slice(0, 4));
  ok(gainC.length === 0, "🎶: the chorus and the last chorus are never weaker than with A69", gainC.slice(0, 4));
  // 休符の使用: 自然でも、応答する楽器があれば休符を使う（A69 の自然で 0 だったスタイル）
  var zeroNat = Object.keys(R).filter(function (k) { return / nat$/.test(k) && !/ rock /.test(k) && R[k].used === 0; });
  ok(zeroNat.length === 0, "🎶 自然: every style with a bell, harp or piano answers in at least one rest", zeroNat);
  var actMore = Object.keys(R).filter(function (k) { return / act$/.test(k); }).filter(function (k) { var kn = k.replace(/ act$/, " nat"); return R[k].used < R[kn].used; });
  ok(actMore.length === 0, "🎶 積極的 uses at least as many rests as 自然", actMore);

  // ---------- 3. セクションの役割（Aメロ 控えめ・Bメロ 上がる・サビ 短く・ラストサビ いちばん多い）----------
  var ROLE = U.ROLES, roleBad = [], velBad = [];
  Object.keys(R).forEach(function (k) {
    var a = R[k], act = / act$/.test(k), u = /^12\/8/.test(k) ? 1440 : 960;
    a.perRest.forEach(function (ns) {
      if (!ns.length) { return; }
      var ty = ns[0][5], ro = ROLE[ty] || ROLE.other, lim = act ? ro.act[1] : ro.nat[1];
      if (ns.length > lim) { roleBad.push([k, ty, ns.length, lim]); }
    });
    var vA = a.ans.filter(function (n) { return n[5] === "A"; }).map(function (n) { return n[3]; }), vC = a.ans.filter(function (n) { return n[5] === "chorus" || n[5] === "last"; }).map(function (n) { return n[3]; });
    if (vA.length && vC.length && Math.max.apply(null, vA) >= Math.min.apply(null, vC)) { velBad.push([k, Math.max.apply(null, vA), Math.min.apply(null, vC)]); }
  });
  ok(roleBad.length === 0, "🎶: answer notes per rest never exceed the section role's limit", roleBad.slice(0, 4));
  ok(velBad.length === 0, "🎶: Aメロ answers are softer than chorus answers", velBad.slice(0, 4));
  ok(ROLE.A.nat[1] <= ROLE.B.nat[1] && ROLE.B.act[1] <= ROLE.last.act[1] && ROLE.chorus.act[1] <= ROLE.last.act[1], "role table: Aメロ ≤ Bメロ, chorus ≤ last chorus (the last chorus answers the most)");
  var noIntro = Object.keys(R).filter(function (k) { return R[k].ans.some(function (n) { return n[0] < R[k].busy[0][1] || n[0] >= R[k].busy[R[k].busy.length - 1][1]; }); });
  ok(noIntro.length === 0, "🎶: no answer before the first sung phrase or after the last one", noIntro);
  // 再配置: 歌に重なって消えたベルの音の高さの並びを、休符の応答に使う（ベルのサビ）
  var reuse = Object.keys(R).filter(function (k) { return R[k].ans.some(function (n) { return n[4] === "xm-glock"; }); });
  ok(reuse.length >= 3, "🎶: the bell answers in some styles (the removed bell line moves into the rests)", reuse);

  // ---------- 4. グルーヴと主旋律を守る ----------
  var grooveBad = [], keepBad = [];
  Object.keys(R).forEach(function (k) {
    var a = R[k], b = a.a69;
    ["drums", "bass"].forEach(function (pid) { var x = C.notesOf(a.p, pid).map(function (n) { return [n[0], n[1], n[2]]; }), y = C.notesOf(b.p, pid).map(function (n) { return [n[0], n[1], n[2]]; }); if (J(x) !== J(y)) { grooveBad.push(k + " " + pid); } });
    if (nonBand(a.p) !== nonBand(b.p)) { keepBad.push(k); }
  });
  ok(grooveBad.length === 0, "🎶: drums and bass keep A69's rhythm and pitches (only the strength changes)", grooveBad.slice(0, 4));
  ok(keepBad.length === 0, "🎶: the melody and every non-band track are unchanged", keepBad.slice(0, 4));
  var Sr = song(), r1 = Sr.U.plan(Sr.p(), mix(BASE, { ml: "act", mx: 1 })), r2 = Sr.U.plan(Sr.p(), mix(BASE, { ml: "act", mx: 1 }));
  ok(r1.ok && C.sig(r1.shadow) === C.sig(r2.shadow), "🎶: same settings and seed → the same MIDI");
  var r3 = Sr.U.plan(Sr.p(), mix(BASE, { ml: "act", mx: 1, seed: 2 }));
  ok(r3.ok && C.sig(r3.shadow) !== C.sig(r1.shadow), "🎶: another seed gives another arrangement");

  // ---------- 5. 確定・↶ ↷・コードを変えたとき・主旋律を変えたとき・手直しを守る ----------
  var S5 = boot(), set5 = mix(BASE, { ml: "nat", mx: 1, plan: "rich" }), pv = S5.U.plan(S5.p(), set5), before = S5.json();
  ok(pv.ok && S5.json() === before, "preview does not change the song");
  S5.apply(set5);
  ok(C.sig(S5.p()) === C.sig(pv.shadow), "✅ equals the preview (MIDI)");
  ok(S5.p().ext.band.arr.mx === 1, "the choice is saved in the song (p.ext.band.arr.mx)");
  var after = S5.json(); S5.h.undo(); ok(S5.json() === before, "↶ restores the song byte for byte"); S5.h.redo(); ok(S5.json() === after, "↷ redoes it byte for byte");
  var arKeep = []; S5.bandTracks().forEach(function (t) { t.clips.forEach(function (c) { var a = (c.ext.xgen && c.ext.xgen.ar) || (c.ext.band && c.ext.band.ar); if (a && a.rp && a.mx !== 1) { arKeep.push(t.name); } }); });
  ok(arKeep.length === 0 && S5.bandTracks().some(function (t) { return t.clips.some(function (c) { return c.ext.xgen && c.ext.xgen.ar && c.ext.xgen.ar.mx === 1; }); }), "the answering clips carry the small mark mx:1 (regeneration keeps 🎶)", arKeep);
  var Sa = boot(); Sa.apply(set5); Sa.chord({ "9": "ii", "13": "IV" });
  var Sb = boot(); Sb.chord({ "9": "ii", "13": "IV" }); Sb.apply(set5);
  ok(C.sig(Sa.p()) === C.sig(Sb.p()), "chord change after ✅ = arranging after the chord change (same 🎶 rules)");
  var Sm = boot(); Sm.apply(set5); var mt = Sm.p().tracks.filter(function (t) { return t.name === "歌メロ"; })[0], snm = Sm.h.snapAll();
  mt.clips[0].notes = mt.clips[0].notes.filter(function (n) { return !(n[0] >= Sm.M.barToTick(Sm.p(), 8) && n[0] < Sm.M.barToTick(Sm.p(), 9)); }); Sm.h.commit(snm, "歌メロ");
  var melBefore = J(mt.clips[0].notes); Sm.apply(set5);
  var Sn = boot(); var mt2 = Sn.p().tracks.filter(function (t) { return t.name === "歌メロ"; })[0]; mt2.clips[0].notes = JSON.parse(melBefore); Sn.apply(set5);
  ok(J(mt.clips[0].notes) === melBefore && C.sig(Sm.p()) === C.sig(Sn.p()), "after editing the melody, ✅ follows the new melody (and the melody is unchanged)");
  var Se = boot(); Se.apply(set5); var bt = Se.part("bell") || Se.part("harp"), ec = bt.clips[bt.clips.length - 1]; ec.notes.push([0, 120, 96, 0.5]); var eJ = J(ec.notes);
  Se.apply(mix(set5, { ml: "act" }));
  ok(Se.p().tracks.some(function (t) { return t.clips.some(function (c) { return J(c.notes) === eJ; }); }), "a hand-edited bell/harp clip is kept when arranging again");

  // ---------- 6. 画面・A68 の聴き比べ ----------
  var S6 = boot(); U = S6.U; var x6 = S6.html();
  ok(!/data-xa="mx:1"/.test(x6), "🎶 row is hidden while 歌メロ連動 is OFF");
  S6.act("ml:nat"); x6 = S6.html();
  ok(/data-xa="mx:0"/.test(x6) && /data-xa="mx:1"/.test(x6) && /応答と勢い/.test(x6), "with 自然: the 🎶 応答と勢い row (A69 のまま / 再配置とサビの勢い) is shown", (x6.match(/応答と勢い[^<]*/) || [""])[0]);
  ok(/dxm-chip on" data-xa="mx:0"/.test(x6), "A69 のまま is selected by default");
  S6.act("cmp:std"); ok(!!U.ui().cmp.cache.std, "A68: B preview made"); S6.act("cmpStop");
  S6.act("mx:1"); ok(U.ui().set.mx === 1 && !U.ui().cmp.cache.std, "turning 🎶 on drops the old previews");
  S6.act("cmp:std"); var c6 = U.ui().cmp.cache.std; S6.act("cmpStop");
  var S6b = boot(); S6b.apply(mix(U.ui().set, { plan: "std" }));
  ok(c6 && c6.ok && C.sig(c6.shadow) === C.sig(S6b.p()), "A68: the B preview with 🎶 equals the ✅ result");
  var html6 = S6.html(); ok(/ラストサビ|サビの勢い/.test(html6), "the screen explains what 🎶 changes");

  // ---------- 7. 保存の互換 ----------
  var rec = JSON.parse(J(S5.M.toRecord(S5.p(), 1)));
  ok(J((rec.project || rec).ext.band.arr.mx) === "1", "JSON record keeps mx");
  var cfgOld = JSON.parse(J(S5.p().ext.band)); delete cfgOld.arr.mx; Object.keys(cfgOld.secs).forEach(function (k) { Object.keys(cfgOld.secs[k].p).forEach(function (pid) { var q = cfgOld.secs[k].p[pid]; if (q.x) { delete q.x.mx; } }); });
  var Sold = boot(), rOld = Sold.B.plan(Sold.p(), cfgOld, { kind: "all" }, {}), Sa69 = boot(); Sa69.apply(mix(set5, { mx: 0 }));
  var oldOv = C.decor(rOld.shadow, C.melNotes(rOld.shadow), 1440, Sold.M.barToTick(rOld.shadow, 16)).over;
  ok(rOld.ok && oldOv === 0, "a v3.16 reader (no mx marks) still makes a safe arrangement from the saved settings (A69 answers, 0 % over the singing)", oldOv);
  var setOld = JSON.parse(J(S5.p().ext.band.arr)); delete setOld.mx; var rOld2 = Sold.U.plan(Sold.p(), setOld);
  ok(rOld2.ok && C.sig(rOld2.shadow) === C.sig(Sa69.p()), "🪄 ✅ again in a v3.16 reader (the choice without mx) = the A69 自然 arrangement");
  ok(S5.B.cleanCfg(S5.p().ext.band).secs && J(S5.B.cleanCfg(S5.p().ext.band)) === J(S5.p().ext.band), "cleanCfg keeps the 🎶 marks (AR_KEYS has mx)");
  var mx5 = S5.M.midiExport(S5.p()), mr5 = mx5 && mx5.bytes ? S5.M.midiRead(mx5.bytes, "a70.mid") : null;
  ok(mx5 && mr5 && mr5.ok, "MIDI export of a 🎶 song is readable");
  ok(!/"gone"|"removed"|melodyMap|"ans":\{/.test(S5.json()), "no analysis data (removed notes, answer counts) is saved in the song");
};
