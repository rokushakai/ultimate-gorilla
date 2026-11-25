// §349 A65: 自動編曲ディレクター（スタイル・雰囲気・複雑さ・主役・盛り上がり・参加する楽器 → 楽器の役割を決めた 🎸 バンドの設定 → A41 の見本・確定）
"use strict";
var H = require("./harness"), S0 = require("./arr-song"), REF = require("./smf-ref");

module.exports = async function () {
  H.suite("a65");
  var ok = H.ok, J = S0.J;
  function set(S, o) { var s = S.U.defSet(), k; for (k in o || {}) { if (o.hasOwnProperty(k)) { s[k] = o[k]; } } return s; }
  function sig(cfg) { var o = {}, k; for (k in cfg.parts) { if (cfg.parts.hasOwnProperty(k)) { var q = cfg.parts[k]; o[k] = q.on ? q.pat + ":" + q.dens : "-"; } } return J(o); }

  // ---------- 1. 読みこみ・スタイルの表 ----------
  var S = S0.boot({ meter: [4, 4] }), U = S.U;
  ok(!!U && !!U.design && !!U.proposals && !!U.apply && !!U.plan, "UGArr loaded (design, proposals, plan, apply)");
  if (!U) { return; }
  ok(J(U.STYLES.map(function (s) { return s.id; })) === J(["pop", "acoustic", "ballad", "rock", "b68", "gospel"]), "six styles: pop, acoustic, ballad, rock, 6/8・12/8 ballad, gospel/soul", U.STYLES.map(function (s) { return s.id; }));
  ok(["str", "harp", "bell", "pad"].every(function (id) { return S.B.PARTS.some(function (P) { return P.id === id; }); }) && S.B.defCfg().parts.str && S.B.defCfg().parts.str.on === false, "band has the extra parts (strings, harp, bell, pad), OFF by default");

  // ---------- 2. スタイルは表示名だけでない（楽器・パターン・密度が変わる）----------
  var sigs = {};
  ["pop", "acoustic", "ballad", "rock", "gospel"].forEach(function (st) { var d = U.design(S.p(), set(S, { style: st })); ok(d.ok, "4/4: " + st + " designs", d.why); if (d.ok) { sigs[st] = sig(d.cfg); } });
  var ids = Object.keys(sigs), dup = [];
  ids.forEach(function (a, i) { ids.slice(i + 1).forEach(function (b) { if (sigs[a] === sigs[b]) { dup.push(a + "=" + b); } }); });
  ok(ids.length === 5 && dup.length === 0, "the five 4/4 styles give different instruments/patterns/densities", dup);
  var d68 = U.design(S.p(), set(S, { style: "b68" }));
  ok(!d68.ok && /6\/8|12\/8/.test(d68.why), "6/8・12/8 ballad on a 4/4 song: a reason (no change)", d68.why);
  var T12 = S0.boot({ meter: [12, 8] }), e68 = T12.U.design(T12.p(), set(T12, { style: "b68" }));
  ok(e68.ok && e68.cfg.parts.drums.pat && /68|six/i.test(e68.cfg.parts.drums.pat + e68.cfg.parts.piano.pat), "6/8・12/8 ballad on the 12/8 song: 6/8 patterns", e68.ok ? sig(e68.cfg) : e68.why);
  var rk = U.design(S.p(), set(S, { style: "rock" })), bl = U.design(S.p(), set(S, { style: "ballad" }));
  ok(rk.cfg.parts.drums.dens > bl.cfg.parts.drums.dens, "rock drums are denser than ballad drums", [rk.cfg.parts.drums.dens, bl.cfg.parts.drums.dens]);

  // ---------- 3. 案 3 つ（シンプル・スタンダード・リッチ）----------
  var pr = U.proposals(S.p(), set(S, { style: "pop", mood: "bright" }));
  ok(pr.ok && J(pr.list.map(function (x) { return x.plan; })) === J(["simple", "std", "rich"]), "three proposals: simple, standard, rich", pr.why);
  if (pr.ok) {
    var n = pr.list.map(function (x) { return x.parts.length; }), ex = pr.list.map(function (x) { return x.extras.length; });
    ok(n[0] < n[1] && n[1] < n[2], "simple < standard < rich in instruments", n);
    ok(ex[0] === 0 && ex[2] >= 1 && ex[2] <= 3, "simple has no extras; rich adds 1-3 (strings/harp/bell/pad)", ex);
    ok(pr.list.every(function (x) { return x.tracks <= 16 && typeof x.desc === "string" && x.desc.length > 0; }), "each proposal: track count within 16 and a description");
    ok(J(S.p().tracks) === J(S.p().tracks) && pr.list.every(function (x) { return !x.notes; }), "proposals are settings only (no notes made)");
  }
  // 雰囲気で足す楽器が変わる
  var calm = U.design(S.p(), set(S, { style: "pop", mood: "calm", plan: "rich" })), bright = U.design(S.p(), set(S, { style: "pop", mood: "bright", plan: "rich" }));
  ok(calm.cfg.parts.pad.on && !calm.cfg.parts.bell.on, "rich + calm: a pad, no bell", calm.extras);
  ok(bright.cfg.parts.bell.on, "rich + bright: a bell", bright.extras);
  // 参加する楽器
  var noP = U.design(S.p(), set(S, { use: (function () { var u = U.defSet().use; u.piano = false; return u; })() }));
  ok(noP.ok && !noP.cfg.parts.piano.on, "piano not participating: piano OFF");
  // 主役
  var lg = U.design(S.p(), set(S, { style: "pop", lead: "gtr" })), lp = U.design(S.p(), set(S, { style: "pop", lead: "piano" }));
  ok(lg.ok && U.LONG.indexOf(lg.cfg.parts.piano.pat) >= 0 && lg.cfg.parts.gtr.dens >= 1, "lead guitar: guitar strums, piano plays long chords", [lg.cfg.parts.piano.pat, lg.cfg.parts.gtr.dens]);
  ok(lp.ok && lp.cfg.parts.gtr.dens === 0 && lp.cfg.parts.piano.dens >= 1, "lead piano: guitar only on the beats", [lp.cfg.parts.gtr.dens, lp.cfg.parts.piano.pat]);

  // ---------- 4. 見本 → 確定（同じ結果）・↶ ↷・同じシード ----------
  var P = S0.boot({ meter: [12, 8] }), st = set(P, { style: "b68", plan: "rich" }), j0 = P.json(), pl = P.U.plan(P.p(), st);
  ok(pl.ok && P.json() === j0, "plan: ok and the song is unchanged", pl.why);
  var r = P.apply(st), j1 = P.json();
  ok(r.ok && J(pl.shadow.tracks) === P.tracks(), "apply = the plan's result (byte-identical tracks)");
  var bt = P.bandTracks();
  ok(bt.length >= 5 && bt.length <= 9 && P.p().tracks.length <= 16 && bt.some(function (t) { return ["str", "harp", "bell", "pad"].indexOf(t.ext.band) >= 0; }), "rich: band tracks incl. an extra, within 16 tracks", bt.map(function (t) { return t.ext.band; }));
  ok(P.p().ext.band && P.p().ext.band.arr && P.p().ext.band.arr.style === "b68", "the choice is remembered in p.ext.band.arr");
  P.host.undo(); ok(P.json() === j0, "↶ once: byte-identical to before"); P.host.redo(); ok(P.json() === j1, "↷: the arrangement again");
  var Q = S0.boot({ meter: [12, 8] }); Q.apply(st);
  ok(Q.tracks() === P.tracks(), "same settings and seed: same notes");
  var Q2 = S0.boot({ meter: [12, 8] }), st2 = set(Q2, { style: "b68", plan: "rich", seed: 2 }); Q2.apply(st2);
  ok(Q2.tracks() !== P.tracks(), "another seed: different notes");

  // ---------- 5. 作れないとき: 理由・曲は変えない ----------
  var F = S0.boot({ meter: [4, 4] }), k; for (k = 0; k < 12; k++) { F.M.newTrack(F.p(), "空き" + k, F.M.synthInstrument("pad")); }
  var jf = F.json(), rf = F.U.plan(F.p(), set(F, { plan: "rich" }));
  ok(!rf.ok && /16/.test(rf.why) && F.json() === jf, "too many tracks: a reason (16), song unchanged", rf.why);
  var N = S0.boot({ meter: [4, 4] }); N.p().ext.xmChords = {}; var jn = N.json(), rn = N.U.plan(N.p(), set(N, {}));
  ok(!rn.ok && /コード/.test(rn.why) && N.json() === jn, "no chords: a reason, song unchanged", rn.why);

  // ---------- 6. 開くだけでは変えない・JSON・ZIP・MIDI ----------
  var js = JSON.parse(P.json()), rec = P.M.parseRecordText(J(P.M.toRecord(P.p(), 5)));
  ok(rec.ok && J(rec.project.tracks) === P.tracks(), "ZIP/JSON record round trip keeps every clip (xgen.ar, band.ar)");
  var O = S0.boot({ meter: [12, 8] }); O.host.newSong(JSON.parse(J(js))); O.host.back();
  ok(O.tracks() === J(js.tracks), "opening the saved song changes nothing");
  var mr = P.M.midiExport(P.p()), rf2 = mr.ok ? REF.parse(mr.bytes) : { errors: ["x"] }, got = 0, want = 0, masks = [];
  var lk = P.p().ext.xmLinks || {}; Object.keys(lk).forEach(function (id) { (lk[id].mask || []).forEach(function (m) { masks.push(m); }); });
  function masked(tid, at) { return masks.some(function (m) { return m[0] === tid && at >= m[1] && at < m[2]; }); }
  if (mr.ok) { rf2.tracks.forEach(function (tr) { got += REF.pairNotes(tr).notes.length; }); }
  P.p().tracks.forEach(function (t) { if (t.mute) { return; } t.clips.forEach(function (c) { c.notes.forEach(function (n) { if (!masked(t.id, c.start + n[0])) { want++; } }); }); });
  ok(mr.ok && rf2.errors.length === 0 && got === want, "MIDI export: standard MIDI with every (unmasked) note", [got, want]);

  // ---------- 7. コードの追従・手直しの保護 ----------
  var C = S0.boot({ meter: [12, 8] }); C.apply(set(C, { style: "b68" }));
  var pc0 = C.part("piano").clips[0], pn0 = J(pc0.notes), ed = C.part("bass").clips[0]; ed.notes[0][2] += 1; // ベースを手で直す
  var edJ = J(ed.notes), rc = C.chord({ "1": "ii" }), pc1 = C.M.findClip(C.p(), pc0.id).clip;
  ok(rc.ok && C.X.clipState(pc1) === "gen" && pc1.ext.xgen.ar && J(pc1.notes) !== pn0, "Am → Dm: the arranged piano follows (made again, rules kept in xgen.ar)");
  ok(J(C.M.findClip(C.p(), ed.id).clip.notes) === edJ, "a hand-edited arranged clip is kept as it is");

  // ---------- 8. 画面: 🪄 おまかせ編曲 → 案 → 見本 → 確定 ----------
  var G = S0.boot({ meter: [12, 8] }), xh = G.D.xmas.host;
  G.D.state().view = "xmas"; G.X.ui.tab = "band"; G.B.ui().view = "arr"; xh.render();
  var html = G.R.innerHTML;
  ok(/data-xb="view:arr"/.test(html) && (html.match(/data-xa="style:/g) || []).length === 6, "band tab: 🪄 view with six style chips", (html.match(/data-xa="style:/g) || []).length);
  G.U.act(xh, "style:b68"); G.U.act(xh, "pick:std"); html = G.R.innerHTML;
  ok(G.B.ui().plan && G.B.ui().plan.ok && /data-xb="apply"/.test(html) && /data-xa="pick:simple"/.test(html) && /data-xa="pick:rich"/.test(html), "pick a proposal: the A41 preview with ✅ (the three cards stay)");
  var u0 = G.D.state().undo.length, jg = G.json(); G.B.act(xh, "apply");
  ok(G.D.state().undo.length === u0 + 1 && G.json() !== jg && G.p().ext.band.arr && G.p().ext.band.arr.style === "b68", "✅: one undo step, arrangement made");
};
