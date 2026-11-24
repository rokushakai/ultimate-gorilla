// 制作シナリオ（2026-11-25・12/8・16 小節・いまある機能だけ）で見つけた問題の再発防止
"use strict";
var H = require("./harness");

module.exports = async function () {
  H.suite("production");
  var ok = H.ok;

  // ---------- 1. 先に曲の構成（セクション）を決めると、🎼 コードのタブがセクションの終わりまで出る ----------
  // 前: 曲の長さはクリップだけで決まり（からっぽの曲 ＝ 8 小節）、サビ（9〜16 小節）の欄が空 → 9 小節目からのコードを入れる方法が無かった
  var env = H.load(), W = env.window, D = W.UGDaw, A = W.UGArcade, M = W.UGDawModel, X = W.UGXmas, R = H.makeEl("div");
  A.start("daw", R, {}); X.needLoad = function () { return false; };
  var xh = D.xmas.host, p = M.newProject({ name: "12/8", bpm: 120, now: 1 });
  p.tempo.meters = [{ tick: 0, num: 12, den: 8 }]; M.newTrack(p, "メロディ", M.synthInstrument("pad"));
  M.addSection(p, { name: "Aメロ", bar: 1, bars: 4 }); M.addSection(p, { name: "Bメロ", bar: 5, bars: 4 }); M.addSection(p, { name: "サビ", bar: 9, bars: 8 });
  xh.newSong(p); xh.back(); p = D.project();
  D.state().view = "xmas"; X.ui.tab = "chord"; xh.render();
  var bars = (R.innerHTML.match(/data-xcbar="/g) || []).length;
  ok(bars === 16 && /data-xcbar="15"/.test(R.innerHTML), "12/8 song without clips, sections to bar 16: the chord tab shows 16 bars (サビ 9-16 is not empty)", bars);
  // セクションが無い曲は、いままでどおり（からっぽ ＝ 8 小節）
  var e2 = H.load(), D2 = e2.window.UGDaw, M2 = e2.window.UGDawModel, X2 = e2.window.UGXmas, R2 = H.makeEl("div"); e2.window.UGArcade.start("daw", R2, {}); X2.needLoad = function () { return false; };
  var q = M2.newProject({ name: "4/4", bpm: 120, now: 2 }); M2.newTrack(q, "メロディ", M2.synthInstrument("pad")); D2.xmas.host.newSong(q); D2.xmas.host.back();
  D2.state().view = "xmas"; X2.ui.tab = "chord"; D2.xmas.host.render();
  ok((R2.innerHTML.match(/data-xcbar="/g) || []).length === 8, "song without sections or clips: the chord tab still shows 8 bars (unchanged)");
  // 「進行で埋める」→「確定」は画面のボタン（Chrome の制作シナリオ s24 で確かめる）
};
