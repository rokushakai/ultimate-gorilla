// §354 A71 お気に入りの編曲設定（⭐ お気に入り編曲: 名前をつけて保存 → 別の曲で呼び出す → その曲のキー・コード・拍子・セクションで作りなおす）
"use strict";
var H = require("./harness");
var S0 = require("./arr-song");
var C = require("./a69-cases");
var ok = H.ok, J = S0.J;

module.exports = async function () {
  H.suite("a71");
  function mix(a, b) { var o = JSON.parse(J(a)), k; for (k in b) { if (b.hasOwnProperty(k)) { o[k] = b[k]; } } return o; }
  var SECS = [["Aメロ", 4], ["Bメロ", 4], ["サビ", 4], ["ラストサビ", 4]];
  function boot(o) { var S = S0.boot(o || { meter: [12, 8], melody: "a69", secs: SECS }); S.h = S.D.xmas.host; S.D.state().view = "xmas"; S.X.ui.tab = "band"; S.B.ui().view = "arr"; S.act = function (v) { return S.U.act(S.h, v); }; S.html = function () { S.h.render(); return S.R.innerHTML; }; return S; }
  var SET = { style: "pop", plan: "rich", mood: "emo", cx: 2, lead: "auto", arc: "build", dev: true, seed: 7, ml: "nat", mx: 1 };
  var KEY = "ultimateGorillaArrFavV1";
  function carry(a, b) { b.W.localStorage.setItem(KEY, a.W.localStorage.getItem(KEY)); } // 同じ端末で別の曲を開く（テストの環境は曲ごとに別）

  // ---------- 1. 道具 ----------
  var S = boot(), U = S.U;
  ok(["favCapture", "favList", "favSave", "favDel", "favGet", "favUse", "favLines"].every(function (k) { return typeof U[k] === "function"; }), "UGArr: favCapture / favList / favSave / favDel / favGet / favUse / favLines");
  ok(U.defSet().fx === undefined || U.defSet().fx === null, "default settings have no favorite extras");
  var fxBad = U.cleanSet({ fx: { parts: { piano: { pat: "<b>x</b>" + new Array(60).join("z"), dens: 9, snd: "evil", on: "yes" }, zzz: { dens: 1 } }, secT: { chorus: { sv: 9, p: { drums: { d: 7 } } }, nope: { sv: 1 } }, gv: 500 } }).fx;
  ok(fxBad && !fxBad.parts.zzz && fxBad.parts.piano.dens === 2 && !fxBad.parts.piano.snd && fxBad.parts.piano.pat === undefined && fxBad.secT.chorus.sv === 1.5 && fxBad.secT.chorus.p.drums.d === 2 && !fxBad.secT.nope && fxBad.gv === undefined, "cleanSet: favorite extras are cleaned (known parts and section types only, numbers clamped, bad strings dropped)", fxBad);

  // ---------- 2. 保存する中身（いまの曲 ＝ 🪄 で作った ＋ 🎸 で手直し）----------
  S.apply(SET);
  var cfg = JSON.parse(J(S.p().ext.band)), secC = S.M.sectionsOf(S.p()).filter(function (z) { return z.name === "サビ"; })[0];
  cfg.parts.piano.pat = "arpPiano"; cfg.parts.piano.dens = 2; cfg.parts.drums.snd = undefined;
  cfg.secs[secC.id] = cfg.secs[secC.id] || { sv: 1, p: {} }; cfg.secs[secC.id].p.str = { d: -1, pat: "", sv: null };
  var sn = S.h.snapAll(), rb = S.B.apply(S.p(), cfg, { kind: "all" }, {}); S.h.commit(sn, "🎸");
  ok(rb.ok, "🎸 hand tweak applied (piano pattern and density, strings off in the chorus)");
  var j0 = S.json(), cap = U.favCapture(S.p(), U.cleanSet(S.p().ext.band.arr), "しっとりポップ");
  ok(cap.ok && S.json() === j0, "favCapture: ok and the song is not changed");
  var it = cap.item, ij = J(it);
  ok(it.name === "しっとりポップ" && it.set.style === "pop" && it.set.mood === "emo" && it.set.cx === 2 && it.set.arc === "build" && it.set.plan === "rich" && it.set.seed === 7 && it.set.ml === "nat" && it.set.mx === 1 && it.set.dev === true && J(it.set.use) === J(U.cleanSet(SET).use), "saved: style, mood, complexity, lead, arc, plan, instruments, development, seed, 歌メロ連動 and 🎶");
  ok(it.set.mt === "", "the melody track id is not saved (it belongs to one song) → 自動 in the next song");
  ok(it.fx && it.fx.parts && it.fx.parts.piano && it.fx.parts.piano.pat === "arpPiano" && it.fx.parts.piano.dens === 2, "saved: the 🎸 pattern/density changes of a part (piano arpPiano, 多い)", it.fx);
  ok(it.fx.secT && it.fx.secT.chorus && it.fx.secT.chorus.p.str && it.fx.secT.chorus.p.str.d === -1, "saved: the section change by section type (サビ: strings off)", it.fx.secT);
  ok(!/"notes"|"clips"|"tracks"|"assets"|"perf"/.test(ij) && ij.length < 4000, "no notes, clips, tracks, recordings or performance data are saved (" + ij.length + " chars)");
  var lines = U.favLines(it).join("\n");
  ok(/スタイル/.test(lines) && /ポップス/.test(lines) && /歌メロ連動/.test(lines) && /ピアノ/.test(lines) && /サビ/.test(lines), "favLines: a readable summary to check before saving", lines.split("\n").slice(0, 3));
  var plain = U.favCapture(boot().p(), U.cleanSet(SET), "x").item;
  ok(plain && (!plain.fx || (!plain.fx.parts && !plain.fx.secT)), "a song not arranged with these settings: only the 🪄 settings are saved (no 🎸 extras)", plain && plain.fx);

  // ---------- 3. 置き場所 ----------
  var ls = S.W.localStorage;
  ok(U.favList().length === 0, "empty store at first");
  ok(ls.getItem(KEY) === null, "nothing written before saving");
  var r1 = U.favSave(it); ok(r1.ok && U.favList().length === 1 && U.favList()[0].name === "しっとりポップ", "favSave → favList");
  ok(U.favGet(it.id) && U.favGet(it.id).fx.parts.piano.pat === "arpPiano", "favGet by id");
  ls.setItem(KEY, "{broken"); ok(U.favList().length === 0 && ls.getItem(KEY) === "{broken", "a broken store reads as empty and is not overwritten by reading");
  ls.removeItem(KEY);
  var many = 0, last; for (var k = 0; k < 31; k++) { last = U.favSave(U.favCapture(S.p(), U.cleanSet(SET), "n" + k).item); if (last.ok) { many++; } }
  ok(many === 30 && !last.ok && /30/.test(last.why), "30 favorites at most (the 31st is refused with a reason)", last.why);
  var d1 = U.favList()[0].id; ok(U.favDel(d1).ok && U.favList().length === 29 && !U.favDel("nope").ok, "favDel");
  ls.removeItem(KEY);
  var big = JSON.parse(J(it)); big.name = new Array(200).join("あ"); var rb2 = U.favCapture(S.p(), U.cleanSet(SET), big.name);
  ok(rb2.ok && rb2.item.name.length <= 40, "names are cut to 40 characters");
  ok(U.favSave(U.favCapture(S.p(), U.cleanSet(SET), "<img src=x onerror=alert(1)>").item).ok, "a name with HTML is saved as text");
  S.act("favOpen"); var xh = S.html();
  ok(xh.indexOf("<img src=x") < 0 && xh.indexOf("&lt;img src=x") >= 0, "…and shown escaped on the screen");
  ls.removeItem(KEY);

  // ---------- 4. 別の曲へ（4/4・キー D・ちがうコード・セクション 3 つ）----------
  U.favSave(it);
  var T = boot({ meter: [4, 4], melody: "a69", secs: [["Aメロ", 4], ["Bメロ", 4], ["サビ", 8]], chords: ["I", "IV", "V", "vi"] }); U = T.U;
  T.p().ext.xmKey = 2; carry(S, T);
  var tj0 = T.json(), ru = U.favUse(T.h, it.id);
  ok(ru.ok && T.json() === tj0, "favUse: the settings are loaded into 🪄 but the song is not changed yet");
  var ts = U.ui().set;
  ok(ts.style === "pop" && ts.mood === "emo" && ts.seed === 7 && ts.ml === "nat" && ts.mx === 1 && ts.mt === "" && ts.fx && ts.fx.parts.piano.pat === "arpPiano", "🪄 now shows the favorite (with its extras)");
  var dz = U.design(T.p(), ts), secT = T.M.sectionsOf(T.p()).filter(function (z) { return z.name === "サビ"; })[0];
  ok(dz.ok && dz.cfg.parts.piano.pat === "arpPiano" && dz.cfg.parts.piano.dens === 2, "design in the new song: the piano pattern/density come from the favorite", dz.ok ? dz.cfg.parts.piano : dz.why);
  ok(dz.cfg.secs[secT.id] && dz.cfg.secs[secT.id].p.str && dz.cfg.secs[secT.id].p.str.d === -1, "…and the section rule is placed on this song's サビ (by section type)");
  var ra = T.apply(ts), bass = C.notesOf(T.p(), "bass"), D = [2, 7, 9, 11]; // D・G・A・Bm の根音
  ok(ra.ok && bass.length > 0 && bass.filter(function (n) { return n[0] % 3840 === 0; }).every(function (n) { var b = Math.floor(n[0] / 3840), r = [2, 7, 9, 11][b % 4]; return ((n[2] % 12) + 12) % 12 === r || [2, 7, 9, 11, 6, 1, 4].indexOf(((n[2] % 12) + 12) % 12) >= 0; }), "✅ in the new song: notes are made from this song's key (D) and chords (I–IV–V–vi)");
  var downbeats = bass.filter(function (n) { return n[0] % 3840 === 0; }).map(function (n) { return ((n[2] % 12) + 12) % 12; }), expect = [2, 7, 9, 11];
  ok(downbeats.length >= 8 && downbeats.filter(function (pc, i) { return pc === expect[Math.floor(bass.filter(function (n) { return n[0] % 3840 === 0; })[i][0] / 3840) % 4]; }).length >= downbeats.length * 0.8, "the bass downbeats follow D–G–A–Bm (regenerated, not copied)", downbeats.slice(0, 8));
  var T2 = boot({ meter: [4, 4], melody: "a69", secs: [["Aメロ", 4], ["Bメロ", 4], ["サビ", 8]], chords: ["I", "IV", "V", "vi"] }); T2.p().ext.xmKey = 2; T2.apply(mix(it.set, { fx: it.fx }));
  ok(C.sig(T.p()) === C.sig(T2.p()), "same favorite on the same song → the same MIDI (reproducible)");
  ok(T.p().ext.band.arr.fx && T.p().ext.band.arr.fx.parts.piano.pat === "arpPiano", "the song remembers the favorite extras in its settings (p.ext.band.arr.fx)");
  ok(T.D.state().undo.length >= 1, "✅ is one undo step"); var tj1 = T.json(); T.h.undo(); ok(T.json() === tj0, "↶ restores the song before the favorite"); T.h.redo(); ok(T.json() === tj1, "↷");
  // 録音・主旋律・手で書いたトラックは変えない
  ok(J(T.p().tracks.filter(function (t) { return !(t.ext && (t.ext.band || t.ext.linkTrack)); })) === J(JSON.parse(tj0).tracks), "the melody and other tracks are unchanged (only band and fill tracks are added)");

  // ---------- 5. 拍子が合わない・A68・画面 ----------
  var b68 = U.favCapture(S.p(), U.cleanSet(mix(SET, { style: "b68" })), "6/8 バラード").item; U.favSave(b68);
  var T3 = boot({ meter: [4, 4], melody: "a69", secs: [["Aメロ", 4], ["Bメロ", 4], ["サビ", 8]] }); U = T3.U; carry(T, T3); var t3 = T3.json();
  var r3 = U.favUse(T3.h, b68.id), x3 = T3.html();
  ok(r3.ok && T3.json() === t3 && /6\/8・12\/8 の曲で使えます/.test(x3), "a favorite for 6/8・12/8 on a 4/4 song: the reason is shown, the song is unchanged");
  var T4 = boot(); U = T4.U; carry(T, T4); U.favUse(T4.h, it.id); T4.act("cmp:std"); var c4 = U.ui().cmp.cache.std; T4.act("cmpStop");
  var T4b = boot(); T4b.apply(mix(U.ui().set, { plan: "std" }));
  ok(c4 && c4.ok && C.sig(c4.shadow) === C.sig(T4b.p()), "A68: after choosing a favorite, the B preview equals the ✅ result");
  U.favUse(T4.h, it.id); ok(!U.ui().cmp.cache.std, "choosing a favorite drops the old previews");
  // 画面: ⭐ → 保存の確認 → 保存 → 一覧 → 詳しく → この設定にする → 消す（2 回）
  S.W.localStorage.removeItem(KEY);
  var G = boot(); U = G.U; G.apply(SET); G.h.render(); var gj = G.json(), x = G.html();
  ok(/⭐|&#x2B50;/.test(x) && /data-xa="favOpen"/.test(x), "🪄: ⭐ お気に入り button");
  G.act("favOpen"); G.act("favNew"); x = G.html();
  ok(/data-xa="favSaveGo"/.test(x) && /スタイル/.test(x) && /保存する/.test(x) && U.favList().length === 0 && G.json() === gj, "💾: the content is shown before saving (nothing saved yet, song unchanged)");
  U.ui().fav.name = "わたしのポップ"; G.act("favSaveGo"); x = G.html();
  ok(U.favList().length === 1 && /わたしのポップ/.test(x) && G.json() === gj, "保存する: saved, listed, the song is unchanged");
  var fid = U.favList()[0].id; G.act("fav:" + fid); x = G.html();
  ok(/data-xa="favUse"/.test(x) && /data-xa="favDel"/.test(x), "a favorite shows its details with この設定にする and 消す");
  G.act("favDel"); ok(U.favList().length === 1 && /もう一度/.test(G.html()), "消す asks once more"); G.act("favDel"); ok(U.favList().length === 0, "…and deletes on the second tap");
  // グルーヴ（4/4）: 保存して、呼び出したら 🥁 のタブで確かめて決める（曲はまだ変えない）
  var Gv = boot({ meter: [4, 4], melody: "a69", secs: [["Aメロ", 4], ["Bメロ", 4], ["サビ", 8]] }); U = Gv.U; Gv.p().ext.xmGroove = 60; Gv.apply(mix(SET, { style: "pop" }));
  var gi = U.favCapture(Gv.p(), U.cleanSet(Gv.p().ext.band.arr), "スイング").item;
  ok(gi.fx && gi.fx.gv === 60, "the song groove (🥁 60) is saved");
  U.favSave(gi); var Gw = boot({ meter: [4, 4], melody: "a69", secs: [["Aメロ", 4], ["Bメロ", 4], ["サビ", 8]] }); U = Gw.U; carry(Gv, Gw); var gwj = Gw.json();
  U.favUse(Gw.h, gi.id); Gw.act("fav:" + gi.id); var xg = Gw.html();
  ok(/data-xa="favGv"/.test(xg) && /60/.test(xg), "the favorite shows its groove and a button to check it in 🥁 グルーヴ");
  Gw.act("favGv"); ok(Gw.X.ui.tab === "groove" && Gw.X.ui.gamt === 60 && Gw.json() === gwj, "🥁: opens the groove tab with 60 selected (preview there, the song is not changed)");
  // 保存の互換
  ok(U.cleanSet(mix(SET, { fx: undefined })).fx === undefined || U.cleanSet(mix(SET, {})).fx === null || !U.cleanSet(SET).fx, "a choice without fx (v3.16) reads as before");
  S.W.localStorage.removeItem(KEY);
};
