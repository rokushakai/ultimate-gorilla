// =========================================================
// 究極ゴリラ — 🎄 Gorilla Christmas Production Pack（§343 v2.72・ゴリラDAW）
// クリスマスの音色（シンセのパッチ・ゲームの楽器の録音）・演奏パターン・MIDI 伴奏ジェネレーター・テンプレート・🎧 リファレンス解析 Lite
// arcade-daw.js の後に読みこむ。画面は DAW の st.view = "xmas"（DAW から host を受けとって描く）。ES5
// 音はいまのエンジンだけ（UGSynth.note・UGMelody のサンプル・UGMelody.drum）。固有の曲のメロディ・フレーズは入れない
// =========================================================
(function () {
  "use strict";

  var PPQ = 960, STEP = 240;
  var MAXB = 256; // 曲の上限（arcade-daw-model.js の MAX_BARS と同じ。モデルは公開していない → v2.74 で直す: 前は M.MAX_BARS が undefined で上限の確認が素通りした）
  function DM() { return window.UGDawModel; }
  function UGM() { return window.UGMelody; }
  function SY() { return window.UGSynth; }
  function BAND() { return window.UGBand || null; } // §347 A41: 🎸 バンド伴奏（arcade-daw-band.js）
  function esc(s) { return String(s === undefined || s === null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  // シードつきの疑似乱数（mulberry32）。同じシードなら同じ並び（Math.random は使わない）
  function rng(seed) {
    var a = (Number(seed) >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul ? Math.imul(t ^ (t >>> 15), t | 1) : mul(t ^ (t >>> 15), t | 1);
      t ^= t + (Math.imul ? Math.imul(t ^ (t >>> 7), t | 61) : mul(t ^ (t >>> 7), t | 61));
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mul(a, b) { var ah = (a >>> 16) & 0xffff, al = a & 0xffff, bh = (b >>> 16) & 0xffff, bl = b & 0xffff; return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0) | 0); }

  // ---------- 音楽の理論（メジャーのキー・ダイアトニックのコード）----------
  var KEYS = ["C", "C#", "D", "E♭", "E", "F", "F#", "G", "A♭", "A", "B♭", "B"];
  var SCALE = [0, 2, 4, 5, 7, 9, 11];
  var SCALES = { maj: SCALE, min: [0, 2, 3, 5, 7, 8, 10] }; // マイナーは自然的短音階（V・V7 は和声的短音階のコードで使う）
  var MODES = [["maj", "メジャー"], ["min", "マイナー"]];
  function modeName(m) { return m === "min" ? "マイナー" : "メジャー"; }
  // id: [キーの主音からの半音, 構成音（根音から）, 名前の後ろ]
  var CHORDS = {
    "I": [0, [0, 4, 7], ""], "ii": [2, [0, 3, 7], "m"], "iii": [4, [0, 3, 7], "m"], "IV": [5, [0, 4, 7], ""], "V": [7, [0, 4, 7], ""], "vi": [9, [0, 3, 7], "m"],
    "V7": [7, [0, 4, 7, 10], "7"], "ii7": [2, [0, 3, 7, 10], "m7"], "Imaj7": [0, [0, 4, 7, 11], "maj7"], "IVmaj7": [5, [0, 4, 7, 11], "maj7"], "vi7": [9, [0, 3, 7, 10], "m7"],
    // v2.74 §345 A2: 4 番目 ＝ オンコードのベースの音（根音からの半音）
    "iii7": [4, [0, 3, 7, 10], "m7"], "Isus4": [0, [0, 5, 7], "sus4"], "Vsus4": [7, [0, 5, 7], "sus4"], "V7sus4": [7, [0, 5, 7, 10], "7sus4"], "Iadd9": [0, [0, 4, 7, 14], "add9"], "IVadd9": [5, [0, 4, 7, 14], "add9"],
    "V/ii": [9, [0, 4, 7, 10], "7"], "V/iii": [11, [0, 4, 7, 10], "7"], "V/IV": [0, [0, 4, 7, 10], "7"], "V/V": [2, [0, 4, 7, 10], "7"], "V/vi": [4, [0, 4, 7, 10], "7"],
    "I_3": [0, [0, 4, 7], "", 4], "I_5": [0, [0, 4, 7], "", 7], "IV_1": [5, [0, 4, 7], "", 7], "V_4": [7, [0, 4, 7], "", 10], "ii_1": [2, [0, 3, 7], "m", 10], "vi_5": [9, [0, 3, 7], "m", 7],
    // マイナーキー（主音からの半音）
    "i": [0, [0, 3, 7], "m"], "ii°": [2, [0, 3, 6], "dim"], "III": [3, [0, 4, 7], ""], "iv": [5, [0, 3, 7], "m"], "v": [7, [0, 3, 7], "m"], "VI": [8, [0, 4, 7], ""], "VII": [10, [0, 4, 7], ""],
    "i7": [0, [0, 3, 7, 10], "m7"], "iiø7": [2, [0, 3, 6, 10], "m7♭5"], "iv7": [5, [0, 3, 7, 10], "m7"], "VImaj7": [8, [0, 4, 7, 11], "maj7"], "IIImaj7": [3, [0, 4, 7, 11], "maj7"], "i_3": [0, [0, 3, 7], "m", 3]
  };
  // キーの種類ごとの「小節ごとのコード」の一覧
  var CHORD_LISTS = {
    maj: ["I", "ii", "iii", "IV", "V", "vi", "V7", "ii7", "iii7", "Imaj7", "IVmaj7", "vi7", "Isus4", "Vsus4", "V7sus4", "Iadd9", "IVadd9", "V/ii", "V/iii", "V/IV", "V/V", "V/vi", "I_3", "I_5", "IV_1", "V_4", "ii_1", "vi_5"],
    min: ["i", "ii°", "III", "iv", "v", "V", "VI", "VII", "i7", "iiø7", "iv7", "V7", "VImaj7", "IIImaj7", "Vsus4", "V7sus4", "V/IV", "i_3"]
  };
  // メジャーの進行をマイナーで使うときの読みかえ
  var MINMAP = { "I": "i", "ii": "ii°", "iii": "III", "IV": "iv", "V": "V", "vi": "VI", "V7": "V7", "ii7": "iiø7", "Imaj7": "i7", "IVmaj7": "iv7", "vi7": "VImaj7", "iii7": "IIImaj7", "I_3": "i_3" };
  function chordLabel(id) { return String(id).replace("_", "/"); }
  var CHORD_ORDER = ["I", "ii", "iii", "IV", "V", "vi", "V7", "ii7", "Imaj7", "IVmaj7", "vi7"];
  // ジャズの 7th（三和音のときに足す 7 度）
  var SEVENTH = { "I": 11, "ii": 10, "iii": 10, "IV": 11, "V": 10, "vi": 10, "i": 10, "ii°": 10, "III": 11, "iv": 10, "v": 10, "VI": 11, "VII": 10 };
  var PROGS = [
    ["p1", "I–vi–IV–V", ["I", "vi", "IV", "V"]],
    ["p2", "I–V–vi–IV", ["I", "V", "vi", "IV"]],
    ["p3", "I–IV–V–I", ["I", "IV", "V", "I"]],
    ["p4", "ii–V–I", ["ii7", "V7", "Imaj7", "Imaj7"]],
    ["p5", "I–vi–ii–V", ["I", "vi", "ii", "V"]],
    ["p6", "IV–V–iii–vi", ["IV", "V", "iii", "vi"]],
    ["p7", "vi–IV–I–V", ["vi", "IV", "I", "V"]],
    ["p8", "Imaj7–vi7–ii7–V7", ["Imaj7", "vi7", "ii7", "V7"]],
    ["p9", "IV–V–I/3–vi", ["IV", "V", "I_3", "vi"]],
    ["m1", "i–VI–III–VII（マイナー）", ["i", "VI", "III", "VII"], "min"],
    ["m2", "i–iv–V–i（マイナー）", ["i", "iv", "V", "i"], "min"],
    ["m3", "i–VI–iv–V（マイナー）", ["i", "VI", "iv", "V"], "min"],
    ["m4", "iiø7–V7–i7（マイナー）", ["iiø7", "V7", "i7", "i7"], "min"]
  ];
  function progById(id) { for (var i = 0; i < PROGS.length; i++) { if (PROGS[i][0] === id) { return PROGS[i]; } } return PROGS[0]; }
  function chordOf(key, id) {
    var c = CHORDS[id] || CHORDS.I, k = ((Math.round(Number(key)) || 0) % 12 + 12) % 12, r = (k + c[0]) % 12, pcs = [], i;
    for (i = 0; i < c[1].length; i++) { pcs.push((r + c[1][i]) % 12); }
    var bs = c[3] !== undefined ? (r + c[3]) % 12 : r;
    return { id: CHORDS[id] ? id : "I", root: r, pcs: pcs, ivs: c[1].slice(), name: KEYS[r] + c[2] + (bs !== r ? "/" + KEYS[bs] : ""), key: k, bass: bs, fifth: (r + (c[1][2] !== undefined ? c[1][2] : 7)) % 12 };
  }
  // 小節ごとのコード（進行を小節の数だけくり返す）。custom: { 小節（0 から）: コードの id } で上書き。mode "min" ＝ メジャーの進行を読みかえる
  function chordsFor(progId, bars, custom, mode) {
    var P = progById(progId), pr = P[2], mp = mode === "min" && P[3] !== "min", out = [], b;
    for (b = 0; b < bars; b++) { var q = pr[b % pr.length], c = custom && CHORDS[custom[b]] ? custom[b] : (mp && MINMAP[q] ? MINMAP[q] : q); out.push(c); }
    return out;
  }
  function pcIn(pc, lo) { return lo + ((pc - lo) % 12 + 12) % 12; } // lo 以上でいちばん低い pc の音
  function avg(a) { var s = 0, i; for (i = 0; i < a.length; i++) { s += a[i]; } return a.length ? s / a.length : 0; }
  // 和音の形（center のあたり・前の和音に近い転回）
  function voice(pcs, center, prev) {
    var best = null, bestD = 1e9, lo, i, target = prev && prev.length ? avg(prev) : center;
    for (lo = center - 7; lo <= center + 4; lo++) {
      var ns = [];
      for (i = 0; i < pcs.length; i++) { ns.push(pcIn(pcs[i], lo)); }
      ns.sort(function (a, b) { return a - b; });
      var d = Math.abs(avg(ns) - target) + Math.abs(avg(ns) - center) * 0.35;
      if (d < bestD - 1e-9) { bestD = d; best = ns; }
    }
    return best;
  }
  function scaleTone(key, m, dir, mode) { // m から dir（＋1／−1）の方向にいちばん近いキーの音
    var k = ((key % 12) + 12) % 12, x = m + dir, g = 0, S = SCALES[mode] || SCALE;
    while (g++ < 13) { if (S.indexOf(((x - k) % 12 + 12) % 12) >= 0) { return x; } x += dir; }
    return m + dir;
  }

  // ---------- 音色（§343）----------
  // [id, カテゴリ, 名前, 作り方 "syn"|"smp"|"drum", 中身, そのほか]
  // syn: ゴリラシンセのパッチ（いまの形）。smp: { prog（UGMelody のサンプルの番号）, loop, att, rel, gain }。drum: ドラムのトラック（pat ＝ はじめのパターン）
  // そのほか: gm（MIDI の音色番号）・rev（残響の送り）・eq・lo／hi（試聴の高さ）・f（特徴の目安 [明るさ, 低音, 倍音, ノイズ, アタック, 減衰の速さ] 0〜1）・lic・fb（録音が使えないときのシンセ）
  var CATS = [["bells", "&#x1F514; Christmas Bells"], ["orch", "&#x1F3BB; Christmas Orchestra"], ["pop", "&#x2728; Christmas Pop"], ["jazz", "&#x1F3B7; Christmas Jazz"], ["more", "&#x1F3B8; More（ギター・木管・声・ベース）"]];
  var LIC = {
    cc0: "CC0（VSCO 2 CE）・表記なしで商用に使える",
    fluid: "CC BY 3.0（FluidR3_GM・Frank Wen）・クレジットの表記が要る",
    sal: "CC BY 3.0（Salamander Grand Piano・Alexander Holm）・クレジットの表記が要る",
    gs: "CC BY 3.0（GregSullivan E-Pianos）・クレジットの表記が要る",
    own: "ゴリラシンセで作った音（権利の表記は要らない）",
    fs: "CC0（freesound・Sadiquecat のウクレレ）・表記なしで商用に使える"
  };
  var SOUNDS = [
    ["xm-sleigh", "bells", "&#x1F6F7; Sleigh Bells（スレイベル）", "drum", { pat: "sleigh8" }, { gm: 83, f: [0.95, 0, 0.4, 0.85, 0.9, 0.7], lic: "own", how: "ドラム（83 Jingle Bell を合成）" }],
    ["xm-glock", "bells", "&#x1F514; Glockenspiel（グロッケン）", "smp", { prog: 9, rel: 0.6, gain: 2.7 }, { gm: 9, rev: 0.25, lo: 72, hi: 96, f: [0.85, 0, 0.25, 0.05, 0.9, 0.35], lic: "cc0", fb: "bell" }],
    ["xm-celesta", "bells", "&#x2728; Celesta（チェレスタ）", "smp", { prog: 8, rel: 0.5, gain: 1.1 }, { gm: 8, rev: 0.25, lo: 60, hi: 96, f: [0.7, 0.05, 0.3, 0.05, 0.75, 0.45], lic: "fluid", fb: "xm-musicbox" }],
    ["xm-musicbox", "bells", "&#x1F381; Music Box（オルゴール風）", "syn", { w1: "tri", w2: "sine", mix: 0.45, oct2: 1, det: 2, cut: 0.9, res: 0, env: 0, a: 0.002, d: 0.9, s: 0, r: 0.8, ldep: 0, vol: 0.75 }, { gm: 10, rev: 0.3, lo: 72, hi: 96, f: [0.75, 0, 0.3, 0.02, 0.85, 0.55], lic: "own" }],
    ["xm-chimes", "bells", "&#x1F390; Soft Chimes（やわらかいチャイム）", "syn", { w1: "sine", w2: "sine", mix: 0.55, oct2: 1, det: 9, cut: 1, env: 0, a: 0.004, d: 2, s: 0, r: 2.2, lrate: 0.4, ldep: 0.04, lto: "amp", vol: 0.7 }, { gm: 14, rev: 0.4, lo: 67, hi: 91, f: [0.6, 0.05, 0.25, 0.02, 0.6, 0.15], lic: "own" }],
    ["xm-brightbells", "bells", "&#x1F31F; Bright Christmas Bells（明るいベル）", "syn", { w1: "square", w2: "sine", mix: 0.6, oct2: 1, det: 4, cut: 0.75, res: 0.15, env: 0.45, fd: 0.25, fs: 0.3, a: 0.002, d: 1.1, s: 0, r: 1, vol: 0.55 }, { gm: 112, rev: 0.25, lo: 67, hi: 91, f: [0.85, 0.05, 0.6, 0.05, 0.9, 0.35], lic: "own" }],
    ["xm-8bitbells", "bells", "&#x1F47E; 8bit Bells（ピコピコのベル）", "syn", { w1: "square", w2: "square", mix: 0.35, oct2: 1, det: 0, cut: 1, res: 0, env: 0, a: 0.002, d: 0.35, s: 0, r: 0.2, ldep: 0, vol: 0.5 }, { gm: 80, lo: 67, hi: 91, f: [0.8, 0.05, 0.85, 0.05, 0.95, 0.7], lic: "own" }],
    ["xm-strings", "orch", "&#x1F3BB; Warm Strings（あたたかい弦の合奏）", "smp", { prog: 48, loop: true, att: 0.08, rel: 0.45, gain: 0.95 }, { gm: 48, rev: 0.3, lo: 48, hi: 84, f: [0.45, 0.25, 0.7, 0.1, 0.2, 0.1], lic: "cc0", fb: "spad" }],
    ["xm-pizz", "orch", "&#x1F3BB; Pizzicato Strings（ピチカート）", "smp", { prog: 45, rel: 0.2, gain: 0.85 }, { gm: 45, rev: 0.2, lo: 40, hi: 79, f: [0.45, 0.25, 0.5, 0.1, 0.85, 0.8], lic: "cc0", fb: "pluck" }],
    ["xm-horn", "orch", "&#x1F4EF; Christmas Horn（ホルン）", "smp", { prog: 60, loop: true, att: 0.04, rel: 0.3, gain: 0.75 }, { gm: 60, rev: 0.25, lo: 41, hi: 72, f: [0.35, 0.3, 0.55, 0.05, 0.3, 0.1], lic: "cc0", fb: "brass" }],
    ["xm-softbrass", "orch", "&#x1F3BA; Soft Brass（やわらかいブラス）", "smp", { prog: 1061, loop: true, att: 0.05, rel: 0.3, gain: 0.75 }, { gm: 61, rev: 0.2, lo: 48, hi: 76, f: [0.4, 0.3, 0.65, 0.05, 0.35, 0.1], lic: "cc0", fb: "brass" }],
    ["xm-church", "orch", "&#x26EA; Church Organ（教会のオルガン）", "smp", { prog: 19, loop: true, att: 0.015, rel: 0.25, gain: 1.0 }, { gm: 19, rev: 0.45, lo: 36, hi: 84, f: [0.5, 0.45, 0.75, 0.05, 0.25, 0.05], lic: "cc0", fb: "organ" }],
    ["xm-harp", "orch", "&#x1FA89; Orchestral Harp（ハープ）", "smp", { prog: 46, rel: 0.6, gain: 0.5 }, { gm: 46, rev: 0.3, lo: 36, hi: 91, f: [0.5, 0.2, 0.4, 0.05, 0.8, 0.5], lic: "cc0", fb: "pluck" }],
    ["xm-cinepad", "orch", "&#x1F3AC; Cinematic Pad（映画のようなパッド）", "syn", { w1: "saw", w2: "tri", mix: 0.6, det: 10, uni: 3, cut: 0.35, res: 0.1, env: 0.15, fd: 1.5, fs: 0.6, a: 1.2, d: 1.5, s: 0.85, r: 2, lrate: 0.2, ldep: 0.3, lto: "cut", vol: 0.55 }, { gm: 89, rev: 0.45, lo: 48, hi: 79, f: [0.35, 0.35, 0.7, 0.1, 0.05, 0.05], lic: "own" }],
    ["xm-warmpiano", "pop", "&#x1F3B9; Warm Piano（あたたかいピアノ）", "smp", { prog: 1, rel: 0.35, gain: 1.15 }, { gm: 0, rev: 0.15, eq: { high: -2 }, lo: 36, hi: 96, f: [0.45, 0.35, 0.55, 0.05, 0.75, 0.4], lic: "cc0", fb: "soft" }],
    ["xm-ep", "pop", "&#x1F3B9; Christmas Electric Piano（エレピ）", "smp", { prog: 4, rel: 0.35, gain: 0.9 }, { gm: 4, rev: 0.2, lo: 40, hi: 84, f: [0.4, 0.3, 0.45, 0.05, 0.65, 0.4], lic: "gs", fb: "soft" }],
    ["xm-synthbells", "pop", "&#x1F514; Synth Bells（シンセのベル）", "syn", { w1: "sine", w2: "saw", mix: 0.25, oct2: 1, det: 5, cut: 0.55, res: 0.2, env: 0.6, fd: 0.3, fs: 0.2, a: 0.002, d: 1.2, s: 0.05, r: 1, vol: 0.7 }, { gm: 98, rev: 0.25, lo: 60, hi: 91, f: [0.7, 0.1, 0.55, 0.05, 0.9, 0.4], lic: "own" }],
    ["xm-sparkpluck", "pop", "&#x2728; Sparkling Pluck（キラキラのプラック）", "syn", { w1: "saw", w2: "sine", mix: 0.5, oct2: 1, det: 8, uni: 2, cut: 0.35, res: 0.25, env: 0.75, fd: 0.12, fs: 0, a: 0.002, d: 0.4, s: 0, r: 0.35, vol: 0.7 }, { gm: 108, rev: 0.25, dly: 0.2, lo: 60, hi: 91, f: [0.65, 0.15, 0.7, 0.05, 0.95, 0.75], lic: "own" }],
    ["xm-winterpad", "pop", "&#x2744;&#xFE0F; Winter Pad（冬のパッド）", "syn", { w1: "tri", w2: "saw", mix: 0.35, det: 14, uni: 2, cut: 0.5, res: 0.05, env: 0.1, fd: 1.2, fs: 0.7, a: 0.6, d: 1, s: 0.85, r: 1.4, lrate: 4.5, ldep: 0.05, lto: "pitch", vol: 0.6 }, { gm: 88, rev: 0.35, lo: 52, hi: 84, f: [0.4, 0.3, 0.55, 0.05, 0.1, 0.05], lic: "own" }],
    ["xm-choirpad", "pop", "&#x1F56F;&#xFE0F; Soft Choir-like Pad（声のようなパッド）", "syn", { w1: "saw", w2: "tri", mix: 0.6, det: 6, uni: 3, cut: 0.28, res: 0.3, env: 0.12, fd: 0.8, fs: 0.8, a: 0.45, d: 0.8, s: 0.9, r: 1, lrate: 5.2, ldep: 0.07, lto: "pitch", vol: 0.6 }, { gm: 91, rev: 0.4, lo: 52, hi: 79, f: [0.3, 0.3, 0.6, 0.1, 0.15, 0.05], lic: "own" }],
    ["xm-retrolead", "pop", "&#x1F579;&#xFE0F; Retro Christmas Lead（レトロなリード）", "syn", { w1: "square", w2: "tri", mix: 0.4, det: 6, cut: 0.8, res: 0.1, env: 0.2, fd: 0.3, fs: 0.6, a: 0.01, d: 0.2, s: 0.85, r: 0.15, lrate: 5.5, ldep: 0.1, lto: "pitch", mono: true, glide: 0.04, vol: 0.55 }, { gm: 80, dly: 0.2, lo: 60, hi: 88, f: [0.65, 0.2, 0.85, 0.05, 0.7, 0.1], lic: "own" }],
    ["xm-jazzpiano", "jazz", "&#x1F3B9; Jazz Piano（グランドピアノ）", "smp", { prog: 0, rel: 0.35, gain: 1.25 }, { gm: 0, rev: 0.15, lo: 36, hi: 96, f: [0.55, 0.35, 0.6, 0.05, 0.8, 0.4], lic: "sal", fb: "soft" }],
    ["xm-vibes", "jazz", "&#x1F3B5; Vibraphone（ビブラフォン）", "smp", { prog: 11, rel: 0.6, gain: 1.4 }, { gm: 11, rev: 0.2, lo: 53, hi: 89, f: [0.55, 0.1, 0.25, 0.02, 0.75, 0.3], lic: "fluid", fb: "bell" }],
    ["xm-upbass", "jazz", "&#x1F3BB; Upright Bass 風（ウッドベース風）", "smp", { prog: 32, rel: 0.15, gain: 0.75 }, { gm: 32, lo: 28, hi: 55, f: [0.15, 0.95, 0.4, 0.05, 0.6, 0.5], lic: "fluid", fb: "bass" }],
    ["xm-softorgan", "jazz", "&#x1F3B9; Soft Organ（やわらかいオルガン）", "syn", { w1: "sine", w2: "tri", mix: 0.45, oct2: 1, det: 2, sub: 0.35, cut: 0.6, env: 0, a: 0.03, d: 0.1, s: 1, r: 0.15, lrate: 5.8, ldep: 0.12, lto: "amp", vol: 0.6 }, { gm: 16, rev: 0.2, lo: 48, hi: 84, f: [0.35, 0.35, 0.45, 0.02, 0.35, 0.05], lic: "own" }],
    ["xm-brush", "jazz", "&#x1F9F9; Brush-like Percussion（ブラシ風）", "drum", { pat: "brush" }, { f: [0.85, 0.05, 0.3, 0.95, 0.5, 0.6], lic: "own", how: "ドラム（シェイカー・クロススティック・弱いキック。本物のブラシの録音ではない）" }],
    // v2.77 §345 A3-2: 🎸 More（ゲームにある録音だけ）
    ["xm-nylon", "more", "&#x1F3B8; Nylon Guitar（ナイロンギター）", "smp", { prog: 24, rel: 0.4, gain: 1.2 }, { gm: 24, rev: 0.18, lo: 40, hi: 84, f: [0.45, 0.25, 0.45, 0.05, 0.8, 0.45], lic: "fluid", fb: "pluck" }],
    ["xm-steel", "more", "&#x1F3B8; Steel Guitar（アコースティックギター）", "smp", { prog: 25, rel: 0.4, gain: 1.2 }, { gm: 25, rev: 0.15, lo: 40, hi: 84, f: [0.6, 0.2, 0.55, 0.1, 0.85, 0.45], lic: "fluid", fb: "pluck" }],
    ["xm-cleangtr", "more", "&#x1F3B8; Clean Electric Guitar（クリーンのエレキ）", "smp", { prog: 27, rel: 0.3, gain: 1.5 }, { gm: 27, rev: 0.15, lo: 40, hi: 86, f: [0.55, 0.2, 0.5, 0.05, 0.8, 0.5], lic: "fluid", fb: "pluck" }],
    ["xm-marimba", "more", "&#x1FA98; Marimba（マリンバ）", "smp", { prog: 12, rel: 0.4, gain: 1.15 }, { gm: 12, rev: 0.2, lo: 48, hi: 96, f: [0.5, 0.2, 0.2, 0.02, 0.9, 0.6], lic: "cc0", fb: "bell" }],
    ["xm-flute", "more", "&#x1FA88; Flute（フルート）", "smp", { prog: 73, loop: true, att: 0.05, rel: 0.25, gain: 0.8 }, { gm: 73, rev: 0.22, lo: 60, hi: 96, f: [0.55, 0.05, 0.3, 0.2, 0.3, 0.1], lic: "cc0", fb: "soft" }],
    ["xm-clarinet", "more", "&#x1F3B6; Clarinet（クラリネット）", "smp", { prog: 71, loop: true, att: 0.04, rel: 0.25, gain: 0.8 }, { gm: 71, rev: 0.2, lo: 50, hi: 89, f: [0.4, 0.15, 0.55, 0.05, 0.3, 0.1], lic: "cc0", fb: "soft" }],
    ["xm-cello", "more", "&#x1F3BB; Cello（チェロ）", "smp", { prog: 42, loop: true, att: 0.07, rel: 0.35, gain: 0.8 }, { gm: 42, rev: 0.25, lo: 36, hi: 76, f: [0.3, 0.45, 0.65, 0.08, 0.25, 0.1], lic: "cc0", fb: "pad" }],
    ["xm-fingerbass", "more", "&#x1F3B8; Finger Bass（フィンガーベース）", "smp", { prog: 33, rel: 0.15, gain: 0.5 }, { gm: 33, lo: 28, hi: 55, f: [0.2, 0.9, 0.45, 0.05, 0.65, 0.45], lic: "fluid", fb: "bass" }],
    ["xm-synbass", "more", "&#x1F50A; Synth Bass（シンセベース）", "smp", { prog: 38, rel: 0.12, gain: 0.9 }, { gm: 38, lo: 28, hi: 55, f: [0.35, 0.9, 0.7, 0.05, 0.7, 0.4], lic: "fluid", fb: "bass" }],
    ["xm-choir", "more", "&#x1F3B5; Choir Aahs（コーラス）", "smp", { prog: 52, loop: true, att: 0.15, rel: 0.5, gain: 1.05 }, { gm: 52, rev: 0.35, lo: 48, hi: 79, f: [0.4, 0.2, 0.55, 0.15, 0.15, 0.05], lic: "fluid", fb: "xm-choirpad" }],
    // v2.82 §345 A8-1: 🎸 More（ゲームにある録音だけ）
    ["xm-uke", "more", "&#x1FA95; Ukulele（ウクレレ）", "smp", { prog: 140, rel: 0.35, gain: 1.4 }, { gm: 24, rev: 0.15, lo: 60, hi: 86, f: [0.65, 0.05, 0.45, 0.08, 0.85, 0.55], lic: "fs", fb: "pluck" }],
    ["xm-jazzgtr", "more", "&#x1F3B8; Jazz Guitar（ジャズギター）", "smp", { prog: 26, rel: 0.3, gain: 0.9 }, { gm: 26, rev: 0.15, lo: 40, hi: 84, f: [0.35, 0.3, 0.45, 0.04, 0.7, 0.5], lic: "fluid", fb: "pluck" }],
    ["xm-xylo", "more", "&#x1F3B5; Xylophone（木琴）", "smp", { prog: 13, rel: 0.25, gain: 2.0 }, { gm: 13, rev: 0.2, lo: 65, hi: 96, f: [0.8, 0, 0.2, 0.08, 0.95, 0.85], lic: "cc0", fb: "bell" }],
    ["xm-oboe", "more", "&#x1F3B6; Oboe（オーボエ）", "smp", { prog: 68, loop: true, att: 0.04, rel: 0.25, gain: 0.7 }, { gm: 68, rev: 0.2, lo: 58, hi: 91, f: [0.6, 0.05, 0.7, 0.05, 0.3, 0.1], lic: "cc0", fb: "soft" }],
    ["xm-trumpet", "more", "&#x1F3BA; Trumpet（トランペット）", "smp", { prog: 56, loop: true, att: 0.03, rel: 0.2, gain: 0.75 }, { gm: 56, rev: 0.2, lo: 54, hi: 82, f: [0.7, 0.1, 0.75, 0.05, 0.5, 0.1], lic: "cc0", fb: "brass" }],
    ["xm-violin", "more", "&#x1F3BB; Violin（バイオリン）", "smp", { prog: 40, loop: true, att: 0.06, rel: 0.3, gain: 0.8 }, { gm: 40, rev: 0.25, lo: 55, hi: 96, f: [0.6, 0.05, 0.7, 0.08, 0.3, 0.1], lic: "cc0", fb: "xm-strings" }],
    ["xm-tremstr", "more", "&#x1F3BB; Tremolo Strings（トレモロの弦）", "smp", { prog: 44, loop: true, att: 0.05, rel: 0.4, gain: 0.75 }, { gm: 44, rev: 0.3, lo: 40, hi: 88, f: [0.5, 0.25, 0.7, 0.25, 0.4, 0.1], lic: "cc0", fb: "xm-strings" }]
  ];
  // 見送った音色（いまのエンジンでは十分な音にならない）
  var SKIPPED = [["Tubular Bells", "いまのシンセは倍音を整数倍でしか作れず、チューブラーベルの金属の響きにならない。グロッケンの録音を下げると不自然になる"]];
  function sound(id) { for (var i = 0; i < SOUNDS.length; i++) { if (SOUNDS[i][0] === id) { return SOUNDS[i]; } } return null; }
  function plain(html) { return String(html).replace(/&#x[0-9A-F]+;/gi, "").replace(/^\s+/, ""); }
  function soundName(id) { var s = sound(id); if (s) { return s[2]; } var S = SY(), i; if (S && S.PRESETS) { for (i = 0; i < S.PRESETS.length; i++) { if (S.PRESETS[i][0] === id) { return S.PRESETS[i][1]; } } } return id === "@drum" ? "&#x1F941; ドラム" : esc(id); }
  // 録音の音色が使えないときのシンセのパッチ
  function synPatchOf(id) {
    var s = sound(id), S = SY();
    if (s && s[3] === "syn") { return S && S.patchClean ? S.patchClean(s[4]) : s[4]; }
    try { if (S && S.preset) { return S.preset(id).patch; } } catch (e) {}
    return null;
  }
  // トラックの楽器（§343）。シンセ ＝ いまと同じ形（古い版でも鳴る）・録音 ＝ type "sample"
  function instrument(id) {
    var s = sound(id), M = DM(), S = SY();
    if (!s) { return M && M.synthInstrument ? M.synthInstrument(id) : null; }
    var o = s[5], ext = { preset: s[0], presetName: plain(s[2]).substring(0, 80), gm: o.gm === undefined ? 0 : o.gm };
    if (s[3] === "drum") { return M.drumInstrument(); }
    if (s[3] === "syn") {
      var patch = S && S.patchClean ? S.patchClean(s[4]) : s[4];
      return { type: "synth", patch: { mode: "inline", patch: patch, hash: M.hash(JSON.stringify(patch)) }, ext: ext };
    }
    var d = s[4], ins = { type: "sample", prog: d.prog, loop: !!d.loop, att: d.att || 0.003, rel: d.rel || 0.3, gain: d.gain || 1, ext: ext };
    ext.fb = o.fb || "soft";
    return ins;
  }
  function isSample(ins) { return !!(ins && ins.type === "sample" && typeof ins.prog === "number"); }
  function label(ins) { if (!ins) { return "?"; } var s = sound(ins.ext && ins.ext.preset); return s ? s[2] : "&#x1F3BC; " + esc((ins.ext && ins.ext.presetName) || "録音の音色"); }
  // 音色に合う FX（残響の送り・EQ）をトラックに入れる（あとで変えられる）
  function trackFx(t, id) {
    var s = sound(id), M = DM();
    if (!s || !t || !M) { return; }
    var o = s[5];
    if (o.rev && M.sendSet) { M.sendSet(t, "rev", o.rev); }
    if (o.dly && M.sendSet) { M.sendSet(t, "dly", o.dly); }
    if (o.eq && M.fxSet) { M.fxSet(t, "eq", "on", true); for (var k in o.eq) { if (o.eq.hasOwnProperty(k)) { M.fxSet(t, "eq", k, o.eq[k]); } } }
  }
  // 新しいトラック（音色・名前・アイコン）。16 本をこえるなら null
  function makeTrack(p, id, name) {
    var M = DM(), s = sound(id), t;
    if (!p || p.tracks.length >= M.MAX_TRACKS) { return null; }
    if (id === "@drum" || (s && s[3] === "drum")) { t = M.newTrack(p, name || (s ? plain(s[2]).replace(/（.*$/, "") : "ドラム"), M.drumInstrument()); t.ext.icon = "&#x1F941;"; }
    else { t = M.newTrack(p, name || (s ? plain(s[2]).replace(/（.*$/, "") : "トラック"), instrument(id)); t.ext.icon = s ? (s[2].match(/^(&#x[0-9A-F]+;(&#xFE0F;)?)/i) || ["&#x1F3B5;"])[0] : "&#x1F3B5;"; }
    t.ext.xm = id;
    trackFx(t, id);
    return t;
  }

  // ---------- 演奏パターン（ふつうの MIDI ノート・ここで作る一般的な形だけ）----------
  // { id, cat, name, m（使える拍子）, snd（はじめの音色）, drum, gen(c) }
  // c: { bars, bt, num, den, bl（拍の長さ）, nb（1 小節の拍の数）, ch(b)（その小節のコード）, key, r（乱数）, dens（0〜2）, rs（音域の±半音）, v(強さ), add(t, d, m, v) }
  var PCATS = [["drum", "&#x1F941; リズム・ベル"], ["keys", "&#x1F3B9; ピアノ"], ["bass", "&#x1F3B8; ベース"], ["str", "&#x1F3BB; 弦・ハープ・管"], ["bell", "&#x1F514; ベル・シンセ"]];
  function stepsPer(c) { return Math.round(c.bt / STEP); }
  // ドラムの行: [[GM, [ステップ…], 強さ, 裏の強さ]]。拍の頭（4 ステップごと／6/8 は 6 ステップごと）でないステップは裏の強さ
  function drumRows(c, rows, b) {
    var t0 = b * c.bt, i, j, n = stepsPer(c), acc = c.den === 8 ? 6 : 4;
    for (i = 0; i < rows.length; i++) {
      for (j = 0; j < rows[i][1].length; j++) {
        var st = rows[i][1][j]; if (st >= n) { continue; }
        var v = rows[i][3] !== undefined && st % acc !== 0 ? rows[i][3] : rows[i][2];
        c.add(t0 + st * STEP, 0, rows[i][0], c.v(v));
      }
    }
  }
  function all16(n) { var a = [], i; for (i = 0; i < n; i++) { a.push(i); } return a; }
  function every(n, k, from) { var a = [], i; for (i = from || 0; i < n; i += k) { a.push(i); } return a; }
  function fill(c, b) { // 4 小節ごとのおわりのフィル（スネアの 16 分・だんだん強く）
    if (c.nofill || c.dens < 1 || b % 4 !== 3 || c.den === 8) { return; }
    var n = stepsPer(c), t0 = b * c.bt, k;
    for (k = 0; k < 4; k++) { c.add(t0 + (n - 4 + k) * STEP, 0, 38, c.v(0.45 + k * 0.12)); }
  }
  function crash(c, b, v) { if (b % 8 === 0) { c.add(b * c.bt, 0, 49, c.v(v)); } }
  function ctone(c, b, center, prev) { return c.vl && window.UGArr ? window.UGArr.vlVoice(c.ch(b).pcs, center + c.rs, prev) : voice(c.ch(b).pcs, center + c.rs, prev); }
  function bassOf(c, b, pc) { return pcIn(pc === undefined ? c.ch(b).bass : pc, 31 + c.rs); }
  var PATS = [
    // --- リズム・ベル（ドラムのトラック・ステップの画面で直せる）---
    { id: "sleigh8", cat: "drum", name: "8 分のスレイベル", m: ["4/4"], snd: "xm-sleigh", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) { drumRows(c, [[83, c.dens === 0 ? every(16, 4) : (c.dens === 2 ? all16(16) : every(16, 2)), 0.75, c.dens === 2 ? 0.38 : 0.5]], b); }
    } },
    { id: "sleigh16", cat: "drum", name: "軽い 16 分のベル", m: ["4/4"], snd: "xm-sleigh", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) { drumRows(c, [[83, c.dens === 0 ? every(16, 2) : all16(16), 0.5, 0.3]].concat(c.dens === 2 ? [[54, [4, 12], 0.6]] : []), b); }
    } },
    { id: "sleighShuffle", cat: "drum", name: "スレイベルのシャッフル", m: ["4/4"], snd: "xm-sleigh", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) { drumRows(c, [[83, [0, 3, 4, 7, 8, 11, 12, 15], 0.7, 0.45]].concat(c.dens === 2 ? [[83, [2, 6, 10, 14], 0.3]] : []), b); }
    } },
    { id: "bellAccent", cat: "drum", name: "鐘のアクセント（トライアングル・ベルツリー）", m: ["4/4", "3/4", "6/8"], snd: "xm-sleigh", drum: true, gen: function (c) {
      var n = stepsPer(c), half = c.den === 8 ? 6 : (c.num === 4 ? 8 : -1), b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt;
        if (c.dens > 0 || b % 2 === 0) { c.add(t0, 0, 81, c.v(0.6)); }
        if (half > 0 && c.dens >= 1) { c.add(t0 + half * STEP, 0, 53, c.v(0.42)); }
        if (c.dens === 2) { var k; for (k = c.den === 8 ? 3 : 4; k < n; k += c.den === 8 ? 3 : 4) { if (k !== half) { c.add(t0 + k * STEP, 0, 81, c.v(0.32)); } } }
        if (b % 4 === 3) { c.add(t0 + (n - (c.den === 8 ? 6 : 4)) * STEP, 0, 84, c.v(0.55)); }
      }
    } },
    { id: "tamb16", cat: "drum", name: "タンバリンの 16 分", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) { drumRows(c, [[54, c.dens === 0 ? every(16, 2) : all16(16), 0.55, 0.3], [54, [4, 12], 0.75]], b); }
    } },
    { id: "pop8", cat: "drum", name: "ポップスの 8 ビート", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        drumRows(c, [[36, c.dens === 0 ? [0, 8] : (c.dens === 2 ? [0, 7, 8, 10] : [0, 8, 10]), 0.9], [38, [4, 12], 0.85], [42, c.dens === 0 ? every(16, 4) : (c.dens === 2 ? all16(16) : every(16, 2)), 0.7, c.dens === 2 ? 0.35 : 0.45]], b);
        crash(c, b, 0.7); fill(c, b);
      }
    } },
    { id: "popSleigh", cat: "drum", name: "8 ビート ＋ スレイベル", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        drumRows(c, [[36, c.dens === 0 ? [0, 8] : [0, 8, 10], 0.9], [38, [4, 12], 0.85], [42, every(16, 2), 0.6, 0.4], [83, c.dens === 2 ? all16(16) : every(16, 2), 0.55, 0.35]], b);
        crash(c, b, 0.65); fill(c, b);
      }
    } },
    { id: "ballad", cat: "drum", name: "バラードのドラム", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        drumRows(c, [[36, [0, 10], 0.75], [37, [4, 12], 0.6], [42, c.dens === 0 ? every(16, 4) : every(16, 2), 0.45, 0.3]].concat(c.dens === 2 ? [[83, every(16, 4), 0.35]] : []), b);
        if (b === 0) { c.add(0, 0, 49, c.v(0.5)); }
      }
    } },
    { id: "swing", cat: "drum", name: "スイングのドラム（ライド・3:1）", m: ["4/4"], snd: "xm-brush", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        drumRows(c, [[51, [0, 4, 7, 8, 12, 15], 0.62, 0.45], [44, [4, 12], 0.5]].concat(c.dens >= 1 ? [[36, [0, 4, 8, 12], 0.25]] : []), b);
        if (c.dens === 2) { var gs = [6, 11, 14]; c.add(b * c.bt + gs[Math.floor(c.r() * 3)] * STEP, 0, 38, c.v(0.3)); }
      }
    } },
    { id: "brush", cat: "drum", name: "ブラシ風（シェイカー・クロススティック）", m: ["4/4", "3/4"], snd: "xm-brush", drum: true, gen: function (c) {
      var n = stepsPer(c), back = c.num === 4 ? [4, 12] : [4, 8], b;
      for (b = 0; b < c.bars; b++) {
        drumRows(c, [[70, c.dens === 0 ? every(n, 2) : all16(n), 0.5, 0.28], [37, back, 0.45], [36, c.num === 4 ? [0, 8] : [0], 0.45]].concat(c.dens === 2 ? [[69, every(n, 4, 2), 0.3]] : []), b);
      }
    } },
    { id: "waltzDrums", cat: "drum", name: "3 拍子のドラム", m: ["3/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) { drumRows(c, [[36, [0], 0.85], [37, c.dens === 0 ? [] : [4, 8], 0.45], [42, c.dens === 2 ? [2, 4, 6, 8, 10] : [4, 8], 0.55, 0.3]], b); if (b % 8 === 0) { c.add(b * c.bt, 0, 49, c.v(0.55)); } }
    } },
    { id: "sleighWaltz", cat: "drum", name: "3 拍子のスレイベル", m: ["3/4"], snd: "xm-sleigh", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) { drumRows(c, [[83, c.dens === 0 ? [0, 4, 8] : (c.dens === 2 ? all16(12) : every(12, 2)), 0.75, 0.42]], b); if (b % 4 === 0) { c.add(b * c.bt, 0, 81, c.v(0.5)); } }
    } },
    { id: "drums68", cat: "drum", name: "6/8 のドラム", m: ["6/8"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) { drumRows(c, [[36, c.dens === 2 ? [0, 10] : [0], 0.85], [37, [6], 0.65], [42, c.dens === 0 ? [0, 6] : every(12, 2), 0.55, 0.35]], b); if (b % 8 === 0) { c.add(b * c.bt, 0, 49, c.v(0.5)); } }
    } },
    { id: "sleigh68", cat: "drum", name: "6/8 のスレイベル", m: ["6/8"], snd: "xm-sleigh", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) { drumRows(c, [[83, c.dens === 0 ? [0, 6] : (c.dens === 2 ? all16(12) : every(12, 2)), 0.72, 0.42]], b); }
    } },
    { id: "chipDrums", cat: "drum", name: "8bit のドラム", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) { drumRows(c, [[36, [0, 6, 8, 11], 0.9], [38, c.dens === 2 ? [4, 12, 15] : [4, 12], 0.85, 0.5], [42, c.dens === 0 ? every(16, 2) : all16(16), 0.5, 0.3]], b); }
    } },
    // --- ピアノ（コードについていく・ピアノロールで直せる）---
    { id: "arpPiano", cat: "keys", name: "ピアノの分散和音", m: ["4/4", "3/4", "6/8"], snd: "xm-warmpiano", gen: function (c) {
      var prev = null, b, step = c.dens === 0 ? 960 : (c.dens === 2 ? 240 : 480), order = [0, 1, 2, 3, 2, 1];
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 62, prev), tones = [vc[0], vc[1], vc[2], vc[0] + 12], k = 0, t;
        prev = vc;
        c.add(t0, c.bt, bassOf(c, b) + 12, c.v(0.6));
        for (t = 0; t < c.bt; t += step) { c.add(t0 + t, Math.min(step * 1.6, c.bt - t), tones[order[k % order.length]], c.v(t % c.bl === 0 ? 0.55 : 0.45)); k++; }
      }
    } },
    { id: "balladPiano", cat: "keys", name: "バラードのピアノ伴奏", m: ["4/4"], snd: "xm-warmpiano", gen: function (c) {
      var prev = null, b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 64, prev), ch = c.ch(b), lo = bassOf(c, b) + 12, i; prev = vc;
        c.add(t0, c.dens === 0 ? c.bt : 1920, lo, c.v(0.6));
        if (c.dens >= 1) { c.add(t0 + 1920, 1920, pcIn(ch.fifth, lo), c.v(0.5)); }
        if (c.dens === 0) { for (i = 0; i < vc.length; i++) { c.add(t0, c.bt, vc[i], c.v(0.48)); } continue; }
        for (i = 0; i < vc.length; i++) { c.add(t0, 1900, vc[i], c.v(0.5)); c.add(t0 + 1920, c.dens === 2 ? 940 : 1900, vc[i], c.v(0.45)); }
        if (c.dens === 2) { c.add(t0 + 2880, 480, vc[1], c.v(0.42)); c.add(t0 + 3360, 480, vc[2], c.v(0.46)); }
      }
    } },
    { id: "popPiano8", cat: "keys", name: "ポップスの 8 分のピアノ", m: ["4/4"], snd: "xm-ep", gen: function (c) {
      var prev = null, b, pos = c.dens === 0 ? [0, 4] : (c.dens === 2 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 3, 6]);
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 64, prev), lo = bassOf(c, b) + 12, i, j; prev = vc;
        for (j = 0; j < pos.length; j++) { var len = (j + 1 < pos.length ? pos[j + 1] : 8) - pos[j]; for (i = 0; i < vc.length; i++) { c.add(t0 + pos[j] * 480, Math.max(200, len * 480 - 80), vc[i], c.v(pos[j] % 2 === 0 ? 0.55 : 0.45)); } }
        c.add(t0, 1800, lo, c.v(0.6)); c.add(t0 + 1920, 1800, lo, c.v(0.55));
      }
    } },
    { id: "waltzPiano", cat: "keys", name: "3 拍子の伴奏（ズン・チャッ・チャッ）", m: ["3/4"], snd: "xm-warmpiano", gen: function (c) {
      var prev = null, b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), vc = ctone(c, b, 62, prev), lo = bassOf(c, b, b % 2 && c.dens > 0 ? ch.fifth : ch.bass) + 12, i; prev = vc;
        c.add(t0, 900, lo, c.v(0.62));
        for (i = 0; i < vc.length; i++) { c.add(t0 + 960, c.dens === 0 ? 1800 : 700, vc[i], c.v(0.45)); if (c.dens > 0) { c.add(t0 + 1920, 700, vc[i], c.v(0.42)); } }
        if (c.dens === 2) { c.add(t0 + 2400, 400, vc[vc.length - 1] + 12 > 84 ? vc[vc.length - 1] : vc[vc.length - 1] + 12, c.v(0.35)); }
      }
    } },
    { id: "sixEightPiano", cat: "keys", name: "6/8 のゆったりした伴奏", m: ["6/8"], snd: "xm-warmpiano", gen: function (c) {
      var prev = null, b, ord = [0, 1, 2, 3, 2, 1];
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), vc = ctone(c, b, 62, prev), lo = bassOf(c, b) + 12, tones = [vc[0], vc[1], vc[2], vc[0] + 12], k; prev = vc;
        c.add(t0, 1400, lo, c.v(0.6)); c.add(t0 + 1440, 1400, pcIn(ch.fifth, lo), c.v(0.5));
        if (c.dens === 0) { for (k = 0; k < vc.length; k++) { c.add(t0, 1400, vc[k], c.v(0.45)); c.add(t0 + 1440, 1400, vc[k], c.v(0.42)); } continue; }
        for (k = 0; k < 6; k++) { c.add(t0 + k * 480, 560, tones[ord[k]] + (c.dens === 2 && k >= 3 ? 12 : 0), c.v(k % 3 === 0 ? 0.52 : 0.42)); }
      }
    } },
    { id: "jazzComp", cat: "keys", name: "ジャズのコンピング（チャールストン・3:1）", m: ["4/4"], snd: "xm-jazzpiano", gen: function (c) {
      var prev = null, b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), pcs = [(ch.root + ch.ivs[1]) % 12, (ch.root + (ch.ivs[3] !== undefined ? ch.ivs[3] : (SEVENTH[ch.id] || 10))) % 12], vc, i;
        if (c.dens === 2 && c.r() < 0.5) { pcs.push((ch.root + 2) % 12); } // 9th
        vc = voice(pcs, 60 + c.rs, prev); prev = vc;
        var hits = c.dens === 0 ? [[0, 1800]] : (c.dens === 2 ? [[0, 600], [1680, 400], [3600, 240]] : [[0, 600], [1680, 400]]);
        for (i = 0; i < hits.length; i++) { for (var k = 0; k < vc.length; k++) { c.add(t0 + hits[i][0], hits[i][1], vc[k], c.v(i === 0 ? 0.58 : 0.5)); } }
      }
    } },
    // --- ベース ---
    { id: "bassRoot5", cat: "bass", name: "ルートと 5 度（ウッドベース風）", m: ["4/4", "3/4", "6/8"], snd: "xm-upbass", gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), r = bassOf(c, b), f = pcIn(ch.fifth, r);
        if (c.dens === 0) { c.add(t0, c.bt - 60, r, c.v(0.7)); continue; }
        if (c.num === 3) { c.add(t0, c.dens === 2 ? 900 : 2700, r, c.v(0.7)); if (c.dens === 2) { c.add(t0 + 1920, 900, f, c.v(0.6)); } continue; }
        if (c.den === 8) { c.add(t0, 1400, r, c.v(0.7)); c.add(t0 + 1440, 1400, f, c.v(0.6)); continue; }
        if (c.dens === 2) { c.add(t0, 900, r, c.v(0.72)); c.add(t0 + 960, 900, f, c.v(0.6)); c.add(t0 + 1920, 900, r + 12 <= 52 ? r + 12 : r, c.v(0.65)); c.add(t0 + 2880, 900, f, c.v(0.6)); continue; }
        c.add(t0, 1800, r, c.v(0.72)); c.add(t0 + 1920, 1800, f, c.v(0.62));
      }
    } },
    { id: "walking", cat: "bass", name: "ウォーキングベース", m: ["4/4"], snd: "xm-upbass", gen: function (c) {
      var b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), r = bassOf(c, b), nx = b + 1 < c.bars ? bassOf(c, b + 1) : bassOf(c, 0);
        if (c.dens === 0) { c.add(t0, 1800, r, c.v(0.72)); c.add(t0 + 1920, 1800, pcIn(ch.fifth, r), c.v(0.62)); continue; }
        var n2 = pcIn(c.r() < 0.5 ? (ch.root + ch.ivs[1]) % 12 : ch.fifth, r), n3 = c.r() < 0.5 ? pcIn(ch.fifth, r) : scaleTone(c.key, n2, c.r() < 0.5 ? 1 : -1, c.mode);
        var app = c.r() < 0.6 ? nx + (c.r() < 0.5 ? -1 : 1) : scaleTone(c.key, nx, n3 > nx ? 1 : -1, c.mode);
        if (Math.abs(app - n3) > 7) { app += app > n3 ? -12 : 12; }
        var ns = [r, n2, n3, app], k;
        var gh = c.dens === 2 && c.r() < 0.5; // 4 拍目の裏の音（v2.77: 4 拍目を短くして同じ高さの重なりをなくす）
        for (k = 0; k < 4; k++) { c.add(t0 + k * 960, k === 3 && gh ? 640 : 880, clamp(ns[k], 28, 55), c.v(k === 0 ? 0.75 : 0.62)); }
        if (gh) { c.add(t0 + 3600, 200, clamp(app, 28, 55), c.v(0.4)); }
      }
    } },
    { id: "popBass8", cat: "bass", name: "8 分のベース", m: ["4/4"], snd: "bass", gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), r = bassOf(c, b), k, st = c.dens === 0 ? 960 : 480;
        for (k = 0; k < c.bt / st; k++) {
          var m = r;
          if (c.dens === 2 && k === 7) { m = r + 12; } else if (c.dens === 2 && k === 5) { m = pcIn(ch.fifth, r); }
          c.add(t0 + k * st, st - 80, m, c.v(k % 2 === 0 ? 0.72 : 0.58));
        }
      }
    } },
    { id: "balladBass", cat: "bass", name: "バラードのベース（のばす）", m: ["4/4", "3/4", "6/8"], snd: "xm-upbass", gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), r = bassOf(c, b), half = Math.round(c.bt / 2);
        if (c.dens === 0) { c.add(t0, c.bt - 40, r, c.v(0.68)); continue; }
        c.add(t0, half - 40, r, c.v(0.7)); c.add(t0 + half, half - 40, c.dens === 2 ? pcIn(ch.fifth, r) : r, c.v(0.58));
      }
    } },
    { id: "waltzBass", cat: "bass", name: "3 拍子のベース", m: ["3/4"], snd: "xm-upbass", gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), r = bassOf(c, b), m = c.dens > 0 && b % 2 ? pcIn(ch.fifth, r) : r;
        c.add(t0, c.dens === 0 ? 2700 : 900, m, c.v(0.72));
        if (c.dens === 2) { c.add(t0 + 1920, 900, pcIn((ch.root + ch.ivs[1]) % 12, r), c.v(0.5)); }
      }
    } },
    { id: "chipBass", cat: "bass", name: "8bit のベース（オクターブ）", m: ["4/4", "3/4"], snd: "chip", gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, r = bassOf(c, b) + 12, st = c.dens === 0 ? 960 : (c.dens === 2 ? 240 : 480), k;
        for (k = 0; k < c.bt / st; k++) { c.add(t0 + k * st, Math.max(100, st - 60), k % 2 ? r + 12 : r, c.v(k % 2 ? 0.55 : 0.7)); }
      }
    } },
    // --- 弦・ハープ・管 ---
    { id: "stringsLong", cat: "str", name: "ストリングスのロングトーン", m: ["4/4", "3/4", "6/8"], snd: "xm-strings", gen: function (c) {
      var prev = null, b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 64, prev), i, sw = b % 2 ? 0.5 : 0.56; prev = vc;
        for (i = 0; i < vc.length; i++) { c.add(t0, c.bt, vc[i], c.v(sw)); }
        if (c.dens >= 1) { c.add(t0, c.bt, pcIn(c.ch(b).bass, 46 + c.rs), c.v(sw - 0.04)); }
        if (c.dens === 2) { c.add(t0, c.bt, vc[1] + 12, c.v(sw - 0.08)); }
      }
    } },
    { id: "stringsHalf", cat: "str", name: "ストリングスの 2 分音符", m: ["4/4", "3/4", "6/8"], snd: "xm-strings", gen: function (c) {
      var prev = null, b, segs = c.num === 3 && c.den === 4 ? [[0, 1920], [1920, 960]] : [[0, Math.round(c.bt / 2)], [Math.round(c.bt / 2), Math.round(c.bt / 2)]];
      if (c.dens === 2 && c.num === 4) { segs = [[0, 1920], [1920, 960], [2880, 960]]; }
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, i, j;
        for (j = 0; j < segs.length; j++) { var vc = ctone(c, b, j === 0 ? 64 : 66, prev); prev = vc; for (i = 0; i < vc.length; i++) { c.add(t0 + segs[j][0], segs[j][1] - 30, vc[i], c.v(j === 0 ? 0.56 : 0.48)); } }
      }
    } },
    { id: "pizz", cat: "str", name: "ピチカートの刻み", m: ["4/4", "3/4", "6/8"], snd: "xm-pizz", gen: function (c) {
      var b, st = c.den === 8 ? 480 : (c.dens === 2 ? 480 : 960);
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 60, null), lo = bassOf(c, b) + 12, k = 0, t;
        for (t = 0; t < c.bt; t += st) {
          if (c.dens === 0 && t % (c.den === 8 ? 1440 : 1920) !== 0) { continue; }
          var m = t === 0 ? lo : (t % c.bl === 0 && c.den !== 8 ? vc[k % 3] : vc[(k + 1) % 3]); k++;
          c.add(t0 + t, 300, m, c.v(t % c.bl === 0 ? 0.62 : 0.5));
        }
      }
    } },
    { id: "harpArp", cat: "str", name: "ハープ風アルペジオ", m: ["4/4", "3/4", "6/8"], snd: "xm-harp", gen: function (c) {
      var b, st = c.dens === 0 ? 480 : 240;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 55, null), tones = vc.concat(vc.map(function (x) { return x + 12; }), vc.map(function (x) { return x + 24; })), n = Math.round(c.bt / st), k;
        var seq = []; for (k = 0; k < tones.length; k++) { seq.push(tones[k]); } if (c.dens === 2) { for (k = tones.length - 2; k > 0; k--) { seq.push(tones[k]); } }
        for (k = 0; k < n; k++) { c.add(t0 + k * st, 700, seq[k % seq.length], c.v(k * st % c.bl === 0 ? 0.55 : 0.45)); }
      }
    } },
    { id: "harpFlow", cat: "str", name: "ハープの流れ（小節の頭で上る）", m: ["4/4", "3/4", "6/8"], snd: "xm-harp", gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        if (c.dens === 0 && b % 2) { continue; }
        var t0 = b * c.bt, vc = ctone(c, b, 55, null), tones = vc.concat(vc.map(function (x) { return x + 12; }), [vc[0] + 24]), k;
        for (k = 0; k < tones.length; k++) { c.add(t0 + k * 120, 1600 - k * 100, tones[k], c.v(0.42 + k * 0.03)); }
        if (c.dens === 2) { var h = Math.round(c.bt / 2); for (k = 0; k < tones.length; k++) { c.add(t0 + h + k * 120, 900, tones[tones.length - 1 - k], c.v(0.45 - k * 0.02)); } }
      }
    } },
    { id: "hornPad", cat: "str", name: "ホルンのハーモニー", m: ["4/4", "3/4", "6/8"], snd: "xm-horn", gen: function (c) {
      var prev = null, b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), pcs = [(ch.root + ch.ivs[1]) % 12, ch.fifth], vc = voice(pcs, 58 + c.rs, prev), i; prev = vc;
        var segs = c.dens === 0 ? [[0, c.bt]] : (c.num === 3 && c.den === 4 ? [[0, 2880]] : [[0, Math.round(c.bt / 2)], [Math.round(c.bt / 2), Math.round(c.bt / 2)]]);
        if (c.dens === 2 && c.num === 4) { segs = [[0, 1920], [1920, 1440], [3360, 480]]; }
        for (var j = 0; j < segs.length; j++) { for (i = 0; i < vc.length; i++) { c.add(t0 + segs[j][0], segs[j][1] - 40, vc[i], c.v(j === 0 ? 0.55 : 0.48)); } }
      }
    } },
    { id: "organHold", cat: "str", name: "オルガンのコード（のばす）", m: ["4/4", "3/4", "6/8"], snd: "xm-church", gen: function (c) {
      var prev = null, b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 62, prev), lo = pcIn(c.ch(b).bass, 43 + c.rs), i; prev = vc;
        var segs = c.dens === 2 ? [[0, Math.round(c.bt / 2)], [Math.round(c.bt / 2), Math.round(c.bt / 2)]] : [[0, c.bt]];
        for (var j = 0; j < segs.length; j++) { for (i = 0; i < vc.length; i++) { c.add(t0 + segs[j][0], segs[j][1] - 20, vc[i], c.v(0.52)); } if (c.dens >= 1) { c.add(t0 + segs[j][0], segs[j][1] - 20, lo, c.v(0.5)); } }
      }
    } },
    // --- ベル・シンセ ---
    { id: "bellObb", cat: "bell", name: "ベルのオブリガート（すきまに鳴る短い飾り）", m: ["4/4", "3/4", "6/8"], snd: "xm-glock", gen: function (c) {
      var last = 79 + c.rs, b;
      var R4 = [[[2880, 480], [3360, 480]], [[1920, 960], [2880, 960]], [[3360, 240], [3600, 240]], [[2400, 480], [2880, 960]]], R3 = [[[1920, 480], [2400, 480]], [[960, 960], [1920, 960]]], R68 = [[[1920, 480], [2400, 480]], [[1440, 480], [2400, 480]]];
      for (b = 0; b < c.bars; b++) {
        if (c.dens === 0 && b % 2 === 0) { continue; }
        var t0 = b * c.bt, ch = c.ch(b), set = c.den === 8 ? R68 : (c.num === 3 ? R3 : R4), rh = set[Math.floor(c.r() * set.length)], k;
        if (c.dens === 2 && c.num === 4) { rh = rh.concat([[960, 480]]).sort(function (x, y) { return x[0] - y[0]; }); }
        for (k = 0; k < rh.length; k++) {
          var cands = [], o;
          for (o = 70 + c.rs; o <= 93 + c.rs; o++) { if (ch.pcs.indexOf(((o % 12) + 12) % 12) >= 0) { cands.push(o); } }
          cands.sort(function (x, y) { return Math.abs(x - last) - Math.abs(y - last); });
          var m = cands[Math.min(cands.length - 1, Math.floor(c.r() * 3))];
          if (m === last && cands.length > 1) { m = cands[1]; }
          last = m;
          c.add(t0 + rh[k][0], Math.max(240, rh[k][1]), m, c.v(0.5 + (k === rh.length - 1 ? 0.06 : 0)));
        }
      }
    } },
    { id: "bellPing", cat: "bell", name: "ベルのアクセント（小節の頭）", m: ["4/4", "3/4", "6/8"], snd: "xm-celesta", gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        if (c.dens === 0 && b % 2) { continue; }
        var t0 = b * c.bt, ch = c.ch(b), r = pcIn(ch.root, 79 + c.rs), f = pcIn(ch.fifth, r);
        c.add(t0, c.bt, r, c.v(0.55)); c.add(t0, c.bt, f, c.v(0.45));
        if (c.dens === 2) { var h = Math.round(c.bt / 2); c.add(t0 + h, h, pcIn((ch.root + ch.ivs[1]) % 12, r), c.v(0.45)); }
      }
    } },
    { id: "synthArp", cat: "bell", name: "シンセのアルペジオ", m: ["4/4", "3/4", "6/8"], snd: "xm-sparkpluck", gen: function (c) {
      var b, st = c.dens === 0 ? 480 : 240;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 64, null), tones = vc.concat(vc.map(function (x) { return x + 12; })), n = Math.round(c.bt / st), seq = tones.slice(), k;
        if (c.dens === 2) { seq = tones.concat([vc[0] + 24]).concat(tones.slice(1).reverse()); }
        for (k = 0; k < n; k++) { c.add(t0 + k * st, Math.round(st * 0.6), seq[k % seq.length], c.v(k * st % c.bl === 0 ? 0.62 : 0.48)); }
      }
    } },
    { id: "chipArp", cat: "bell", name: "8bit のアルペジオ（和音を細かく）", m: ["4/4", "3/4", "6/8"], snd: "xm-8bitbells", gen: function (c) {
      var b, st = c.dens === 0 ? 480 : (c.dens === 2 ? 120 : 240);
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 72, null), n = Math.round(c.bt / st), k;
        for (k = 0; k < n; k++) { c.add(t0 + k * st, Math.max(60, st - 30), vc[k % vc.length], c.v(k * st % c.bl === 0 ? 0.6 : 0.48)); }
      }
    } },
    { id: "padSwell", cat: "bell", name: "パッドのロングトーン", m: ["4/4", "3/4", "6/8"], snd: "xm-winterpad", gen: function (c) {
      var prev = null, b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 67, prev), i; prev = vc;
        for (i = 0; i < vc.length; i++) { c.add(t0, c.bt, vc[i], c.v(b % 2 ? 0.45 : 0.55)); }
        if (c.dens === 2) { c.add(t0, c.bt, vc[0] - 12, c.v(0.42)); }
      }
    } },
    // --- v2.77 §345 A3-2（一般的な奏法の形・ここで作る）---
    { id: "strum", cat: "keys", name: "ギターのストローク（ダウン・アップ）", m: ["4/4", "3/4", "6/8"], snd: "xm-steel", gen: function (c) {
      var prev = null, b, E = 480, n = Math.round(c.bt / E), i, k;
      var H = c.den === 8 ? [[0, 1], [2, 0], [3, 1], [5, 0]] : (c.num === 3 ? [[0, 1], [2, 1], [3, 0], [4, 1], [5, 0]] : [[0, 1], [2, 1], [3, 0], [5, 0], [6, 1], [7, 0]]);
      var H0 = c.den === 8 ? [[0, 1], [3, 1]] : (c.num === 3 ? [[0, 1], [2, 1], [4, 1]] : [[0, 1], [4, 1]]), H2 = [];
      for (i = 0; i < n; i++) { H2.push([i, i % 2 === 0 ? 1 : 0]); }
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 57, prev), lo = bassOf(c, b) + 12, hits = c.dens === 0 ? H0 : (c.dens === 2 ? H2 : H); prev = vc;
        for (i = 0; i < hits.length; i++) {
          var nx = i + 1 < hits.length ? hits[i + 1][0] : n, gap = (nx - hits[i][0]) * E - 40, down = hits[i][1] === 1, st = (down ? [lo] : []).concat(vc, [vc[0] + 12]), seen = {}, us = [];
          for (k = 0; k < st.length; k++) { if (!seen[st[k]]) { seen[st[k]] = 1; us.push(st[k]); } }
          if (!down) { us.reverse(); }
          for (k = 0; k < us.length; k++) { c.add(t0 + hits[i][0] * E + k * 12, Math.max(60, gap - k * 12), us[k], c.v((down ? 0.5 : 0.36) - k * 0.01)); }
        }
      }
    } },
    { id: "fingerpick", cat: "keys", name: "ギターのフィンガーピッキング", m: ["4/4", "3/4", "6/8"], snd: "xm-nylon", gen: function (c) {
      var prev = null, b, E = 480, k;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), vc = ctone(c, b, 62, prev), bs = bassOf(c, b) + 12, f5 = pcIn(ch.fifth, bs - 5); prev = vc;
        var seq = c.num === 4 ? [bs, vc[0], vc[1], vc[2], f5, vc[0], vc[1], vc[2]] : [bs, vc[0], vc[1], vc[2], vc[1], vc[0]];
        for (k = 0; k < seq.length; k++) {
          if (c.dens === 0 && k % 2 === 1) { continue; }
          var top = c.dens === 2 && k === seq.length - 1;
          c.add(t0 + k * E, E * 2 - 20, seq[k], c.v(k === 0 ? 0.55 : 0.42));
          if (top) { c.add(t0 + k * E + 10, E - 30, vc[0] + 12, c.v(0.38)); }
        }
      }
    } },
    { id: "organChop", cat: "keys", name: "オルガンの裏打ち（ゴスペル風）", m: ["4/4", "3/4"], snd: "xm-softorgan", gen: function (c) {
      var prev = null, b, j;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 64, prev), i; prev = vc;
        if (c.dens === 2) { c.add(t0, c.bt - 40, pcIn(c.ch(b).bass, 36 + c.rs), c.v(0.5)); }
        for (j = 0; j < c.nb; j++) {
          var at = c.dens === 0 ? t0 + j * c.bl : t0 + j * c.bl + c.bl / 2, d = c.dens === 0 ? c.bl - 60 : c.bl / 2 - 60;
          if (c.dens === 0 && j % 2 === 0 && c.num === 4) { continue; }
          for (i = 0; i < vc.length; i++) { c.add(at, d, vc[i], c.v(0.46)); }
        }
      }
    } },
    { id: "danceStab", cat: "keys", name: "ダンスのコードのスタブ（3-3-2）", m: ["4/4"], snd: "pluck", gen: function (c) {
      var prev = null, b, j;
      var S = c.dens === 0 ? [0, 6, 12] : (c.dens === 2 ? [0, 3, 6, 8, 10, 12, 14] : [0, 3, 6, 10, 12]);
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 64, prev), i; prev = vc;
        for (j = 0; j < S.length; j++) { for (i = 0; i < vc.length; i++) { c.add(t0 + S[j] * STEP, 190, vc[i], c.v(j === 0 ? 0.55 : 0.46)); } }
      }
    } },
    { id: "fourFloor", cat: "drum", name: "4 つ打ち（キック・クラップ・オープンハット）", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var rows = [[36, [0, 4, 8, 12], 0.9], [39, [4, 12], c.dens === 0 ? 0.6 : 0.75]];
        if (c.dens >= 1) { rows.push([46, [2, 6, 10, 14], 0.5]); }
        if (c.dens === 2) { rows.push([42, [1, 3, 5, 7, 9, 11, 13, 15], 0.3]); }
        drumRows(c, rows, b); crash(c, b, 0.6); fill(c, b);
      }
    } },
    { id: "halfTime", cat: "drum", name: "ハーフタイムのドラム（3 拍目のスネア）", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        drumRows(c, [[36, c.dens === 2 ? [0, 7, 10] : [0, 10], 0.85], [38, [8], 0.85], [42, c.dens === 0 ? every(16, 4) : every(16, 2), 0.45, 0.3]], b);
        crash(c, b, 0.55); fill(c, b);
      }
    } },
    { id: "orchPerc", cat: "drum", name: "オーケストラの打楽器（タム・ロール・シンバル）", m: ["4/4", "3/4", "6/8"], snd: "@drum", drum: true, gen: function (c) {
      var n = stepsPer(c), b, k;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt;
        c.add(t0, 0, 41, c.v(0.7));
        if (c.dens >= 1) { c.add(t0 + Math.round(n / 2) * STEP, 0, 43, c.v(0.5)); }
        if (c.dens >= 1 && b % 8 === 0) { c.add(t0, 0, 49, c.v(0.55)); }
        if (b % 4 === 3 && c.dens >= 1) { var st0 = n - (c.den === 8 ? 6 : 4); for (k = st0; k < n; k++) { c.add(t0 + k * STEP, 0, 41, c.v(0.35 + (k - st0) * 0.08)); } }
      }
    } },
    { id: "syncBass", cat: "bass", name: "シンコペーションのベース（シティポップ風）", m: ["4/4"], snd: "xm-fingerbass", gen: function (c) {
      var E = 480, b, k;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), r = bassOf(c, b), o = r + 12, f = pcIn(ch.fifth, r);
        var seq = c.dens === 0 ? [[0, r, 1800, 0.72], [4, r, 1800, 0.62]] : [[0, r, 400, 0.75], [3, o, 200, 0.55], [4, r, 400, 0.66], [6, f, 200, 0.55], [7, o, 200, 0.5]];
        for (k = 0; k < seq.length; k++) { c.add(t0 + seq[k][0] * E, seq[k][2], seq[k][1], c.v(seq[k][3])); }
        if (c.dens === 2) { c.add(t0 + 5 * E, 160, r, c.v(0.38)); }
      }
    } },
    { id: "pulseBass", cat: "bass", name: "パルスのベース（8 分・16 分）", m: ["4/4", "3/4"], snd: "xm-synbass", gen: function (c) {
      var b, k;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, r = bassOf(c, b), st = c.dens === 0 ? 960 : (c.dens === 2 ? 240 : 480), n = Math.round(c.bt / st);
        for (k = 0; k < n; k++) { var off = (k * st) % 960 !== 0; c.add(t0 + k * st, st - 50, r, c.v(off ? 0.62 : 0.5)); }
      }
    } },
    { id: "jazzWaltzComp", cat: "keys", name: "ジャズワルツのコンピング", m: ["3/4"], snd: "xm-jazzpiano", gen: function (c) {
      var prev = null, b, i, k;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), pcs = [(ch.root + ch.ivs[1]) % 12, (ch.root + (ch.ivs[3] !== undefined ? ch.ivs[3] : (SEVENTH[ch.id] || 10))) % 12], vc;
        if (c.dens === 2 && c.r() < 0.5) { pcs.push((ch.root + 2) % 12); }
        vc = voice(pcs, 60 + c.rs, prev); prev = vc;
        var hits = c.dens === 0 ? [[0, 1800]] : (c.dens === 2 ? [[0, 500], [1440, 400], [2400, 300]] : [[0, 500], [1440, 600]]);
        for (i = 0; i < hits.length; i++) { for (k = 0; k < vc.length; k++) { c.add(t0 + hits[i][0], hits[i][1], vc[k], c.v(i === 0 ? 0.56 : 0.48)); } }
      }
    } },
    { id: "waltzWalk", cat: "bass", name: "3 拍子のウォーキングベース", m: ["3/4"], snd: "xm-upbass", gen: function (c) {
      var b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), r = bassOf(c, b), nx = b + 1 < c.bars ? bassOf(c, b + 1) : bassOf(c, 0);
        if (c.dens === 0) { c.add(t0, 2700, r, c.v(0.72)); continue; }
        var n2 = pcIn(c.r() < 0.5 ? (ch.root + ch.ivs[1]) % 12 : ch.fifth, r), app = c.r() < 0.6 ? nx + (c.r() < 0.5 ? -1 : 1) : scaleTone(c.key, nx, n2 > nx ? 1 : -1, c.mode);
        if (Math.abs(app - n2) > 7) { app += app > n2 ? -12 : 12; }
        var ns = [r, n2, app], k;
        for (k = 0; k < 3; k++) { c.add(t0 + k * 960, 880, clamp(ns[k], 28, 55), c.v(k === 0 ? 0.74 : 0.6)); }
      }
    } },
    { id: "counterLine", cat: "str", name: "対旋律（コードの音を近くへ動く）", m: ["4/4", "3/4", "6/8"], snd: "xm-cello", gen: function (c) {
      var last = 67 + c.rs, b, j;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), segs = c.dens === 0 ? [[0, c.bt]] : (c.num === 3 && c.den === 4 ? [[0, 1920], [1920, 960]] : [[0, c.bt / 2], [c.bt / 2, c.bt / 2]]);
        if (c.dens === 2 && c.num === 4) { segs = [[0, 1920], [1920, 960], [2880, 960]]; }
        for (j = 0; j < segs.length; j++) {
          var cands = [], o;
          for (o = 60 + c.rs; o <= 76 + c.rs; o++) { if (ch.pcs.indexOf(((o % 12) + 12) % 12) >= 0 && o !== last) { cands.push(o); } }
          cands.sort(function (x, y) { return Math.abs(x - last) - Math.abs(y - last) || x - y; });
          var m = cands[j === 0 ? 0 : Math.min(cands.length - 1, Math.floor(c.r() * 2))];
          last = m;
          c.add(t0 + segs[j][0], segs[j][1] - 30, m, c.v(j === 0 ? 0.5 : 0.44));
        }
      }
    } },
    { id: "lullabyArp", cat: "bell", name: "子守歌のアルペジオ（ゆれる分散和音）", m: ["4/4", "3/4", "6/8"], snd: "xm-musicbox", gen: function (c) {
      var b, k;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 72, null), seq = [vc[0], vc[1], vc[2], vc[0] + 12, vc[2], vc[1]];
        var st = c.dens === 0 ? c.bl : (c.dens === 2 ? (c.den === 8 ? 240 : c.bl / 2) : (c.den === 8 ? 480 : c.bl)), n = Math.round(c.bt / st);
        for (k = 0; k < n; k++) { c.add(t0 + k * st, (k === n - 1 ? st : st * 2) - 10, seq[k % seq.length], c.v(k === 0 ? 0.5 : 0.4)); } // 小節の最後の音は次の小節へのばさない（同じ高さの重なりを作らない）
      }
    } },
    { id: "brassStabs", cat: "str", name: "ブラスのキメ（2 拍目の裏・4 拍目）", m: ["4/4"], snd: "xm-softbrass", gen: function (c) {
      var prev = null, b, j;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 64, prev), i, hits; prev = vc;
        if (c.dens === 0) { if (b % 2 === 1) { continue; } hits = [[2880, 600]]; }
        else { hits = c.dens === 2 ? [[960, 200], [1440, 260], [2400, 200], [2880, 500]] : [[1440, 260], [2880, 500]]; }
        for (j = 0; j < hits.length; j++) { for (i = 0; i < vc.length; i++) { c.add(t0 + hits[j][0], hits[j][1], vc[i], c.v(j === hits.length - 1 ? 0.58 : 0.5)); } }
      }
    } },
    // --- v2.82 §345 A8-1（一般的な奏法の形・ここで作る）---
    { id: "ukeStrum", cat: "keys", name: "ウクレレのストローク（ダウン・ダウンアップ・アップダウンアップ）", m: ["4/4", "3/4"], snd: "xm-uke", gen: function (c) {
      var E = 480, b, i, k, n = Math.round(c.bt / E);
      var H = c.num === 3 ? [[0, 1], [2, 1], [3, 0], [4, 1], [5, 0]] : [[0, 1], [2, 1], [3, 0], [5, 0], [6, 1], [7, 0]], H0 = c.num === 3 ? [[0, 1], [2, 1], [4, 1]] : [[0, 1], [2, 1], [4, 1], [6, 1]], H2 = [];
      for (i = 0; i < n; i++) { H2.push([i, i % 2 === 0 ? 1 : 0]); }
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), st = [], o, seen = {};
        for (o = 64 + c.rs; o <= 76 + c.rs && st.length < 4; o++) { var pc = ((o % 12) + 12) % 12; if (ch.pcs.indexOf(pc) >= 0 && !seen[pc]) { seen[pc] = 1; st.push(o); } }
        if (st.length < 3) { for (o = 60 + c.rs; o <= 79 + c.rs && st.length < 4; o++) { if (ch.pcs.indexOf(((o % 12) + 12) % 12) >= 0 && st.indexOf(o) < 0) { st.push(o); } } st.sort(function (x, y) { return x - y; }); }
        var hits = c.dens === 0 ? H0 : (c.dens === 2 ? H2 : H);
        for (i = 0; i < hits.length; i++) {
          var nx = i + 1 < hits.length ? hits[i + 1][0] : n, gap = (nx - hits[i][0]) * E - 40, down = hits[i][1] === 1, us = down ? st.slice() : st.slice().reverse();
          for (k = 0; k < us.length; k++) { c.add(t0 + hits[i][0] * E + k * 10, Math.max(60, gap - k * 10), us[k], c.v((down ? 0.5 : 0.38) - k * 0.01)); }
        }
      }
    } },
    { id: "travis", cat: "keys", name: "トラヴィス奏法（親指が根音と 5 度を交互に）", m: ["4/4", "3/4"], snd: "xm-steel", gen: function (c) {
      var prev = null, b, E = 480, k;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), vc = ctone(c, b, 64, prev), r0 = bassOf(c, b) + 12, f5 = pcIn(ch.fifth, r0 - 2); prev = vc;
        var th = c.num === 3 ? [r0, f5, r0] : [r0, f5, r0, f5], tp = c.num === 3 ? [vc[1], vc[2], vc[0]] : [vc[1], vc[2], vc[0], vc[2]];
        for (k = 0; k < th.length; k++) {
          c.add(t0 + k * 960, 900, th[k], c.v(k === 0 ? 0.55 : 0.46));
          if (c.dens > 0 || k % 2 === 1) { c.add(t0 + k * 960 + E, 440, tp[k], c.v(0.42)); }
          if (c.dens === 2 && k % 2 === 0) { c.add(t0 + k * 960, 440, vc[2] + 12 > 84 ? vc[2] : vc[2] + 12, c.v(0.36)); }
        }
      }
    } },
    { id: "bossaComp", cat: "keys", name: "ボサノヴァのギター（シンコペーションの和音・低音は 1・3 拍）", m: ["4/4"], snd: "xm-nylon", gen: function (c) {
      var prev = null, b, j, i;
      var S = c.dens === 0 ? [0, 6, 10] : (c.dens === 2 ? [0, 3, 6, 8, 10, 13] : [0, 3, 6, 10, 13]);
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), vc = ctone(c, b, 62, prev), lo = bassOf(c, b) + 12, f5 = pcIn(ch.fifth, lo - 5); prev = vc;
        c.add(t0, 900, lo, c.v(0.52)); c.add(t0 + 1920, 900, b % 2 ? lo : f5, c.v(0.46));
        for (j = 0; j < S.length; j++) { for (i = 0; i < vc.length; i++) { c.add(t0 + S[j] * STEP, 200, vc[i], c.v(0.4)); } }
      }
    } },
    { id: "bossaBass", cat: "bass", name: "ボサノヴァのベース（根音と 5 度・前のめり）", m: ["4/4"], snd: "xm-upbass", gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), r = bassOf(c, b), f = pcIn(ch.fifth, r - 7 < 28 ? r : r - 7);
        c.add(t0, 1400, r, c.v(0.72)); c.add(t0 + 1440, 440, f, c.v(0.5)); c.add(t0 + 1920, c.dens === 0 ? 1800 : 1400, f, c.v(0.62));
        if (c.dens >= 1) { c.add(t0 + 3360, 440, r, c.v(0.5)); }
      }
    } },
    { id: "bossaDrums", cat: "drum", name: "ボサノヴァのリズム（リムのクラーベ・シェイカー）", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var rows = [[36, [0, 6, 8, 14], 0.5], [37, b % 2 === 0 ? [0, 6, 12] : [4, 10], 0.55]];
        if (c.dens >= 1) { rows.push([70, all16(16), 0.32, 0.22]); }
        if (c.dens === 2) { rows.push([42, every(16, 4, 2), 0.3]); }
        drumRows(c, rows, b);
      }
    } },
    { id: "shuffleDrum", cat: "drum", name: "シャッフルのドラム（3:1 のハイハット・2・4 拍のスネア）", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      var b, k;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt;
        for (k = 0; k < 4; k++) {
          c.add(t0 + k * 960, 0, 42, c.v(0.5)); if (c.dens >= 1) { c.add(t0 + k * 960 + 720, 0, 42, c.v(0.34)); }
          if (k === 0 || k === 2 || (c.dens === 2 && k === 3)) { c.add(t0 + k * 960 + (k === 3 ? 720 : 0), 0, 36, c.v(0.85)); }
          if (k === 1 || k === 3) { c.add(t0 + k * 960, 0, 38, c.v(0.8)); }
        }
        crash(c, b, 0.55);
        if (!c.nofill && c.dens >= 1 && b % 4 === 3) { c.add(t0 + 3 * 960 + 480, 0, 38, c.v(0.45)); c.add(t0 + 3 * 960 + 720, 0, 38, c.v(0.6)); }
      }
    } },
    { id: "offbeatBass", cat: "bass", name: "裏打ちのベース（ハウス・EDM）", m: ["4/4"], snd: "xm-synbass", gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, r = bassOf(c, b), k;
        for (k = 0; k < 4; k++) { c.add(t0 + k * 960 + 480, 420, r, c.v(0.68)); if (c.dens === 2) { c.add(t0 + k * 960 + 720, 200, r + 12, c.v(0.42)); } }
        if (c.dens === 0) { c.add(t0, 400, r, c.v(0.55)); }
      }
    } },
    { id: "pumpPad", cat: "str", name: "ふくらむパッド（拍ごとに強弱）", m: ["4/4", "3/4"], snd: "xm-winterpad", gen: function (c) {
      var prev = null, b, k, i;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 64, prev); prev = vc;
        var st = c.dens === 2 ? 480 : 960, n = Math.round(c.bt / st);
        for (k = 0; k < n; k++) { for (i = 0; i < vc.length; i++) { c.add(t0 + k * st + 120, st - 160, vc[i], c.v(0.34 + (c.dens === 0 ? 0.04 : 0.02) * (k % 2))); } }
      }
    } },
    { id: "bellPeal", cat: "bell", name: "鐘の連打（スケールを下る・教会の鐘）", m: ["4/4", "3/4", "6/8"], snd: "xm-chimes", gen: function (c) {
      var b, k;
      for (b = 0; b < c.bars; b++) {
        if (c.dens === 0 && b % 2 === 1) { continue; }
        var t0 = b * c.bt, ch = c.ch(b), top = pcIn(ch.root, 72 + c.rs), st = c.dens === 2 ? c.bl / 2 : c.bl, n = Math.round(c.bt / st), m = top;
        for (k = 0; k < n; k++) { c.add(t0 + k * st, Math.min(st * 2, c.bt - k * st) - 10, m, c.v(k === 0 ? 0.55 : 0.42)); m = scaleTone(c.key, m, -1, c.mode); if (m < top - 9) { m = top; } }
      }
    } },
    { id: "pianoBlock", cat: "keys", name: "ピアノの和音（4 分の刻み・左手はオクターブ）", m: ["4/4", "3/4"], snd: "xm-warmpiano", gen: function (c) {
      var prev = null, b, k, i;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 66, prev), lo = bassOf(c, b) + 12; prev = vc;
        c.add(t0, c.bt - 40, lo - 12 >= 28 ? lo - 12 : lo, c.v(0.5)); c.add(t0, c.bt - 40, lo, c.v(0.45));
        var st = c.dens === 0 ? c.bt : (c.dens === 2 ? 480 : 960), n = Math.round(c.bt / st);
        for (k = 0; k < n; k++) { for (i = 0; i < vc.length; i++) { c.add(t0 + k * st, st - 30, vc[i], c.v(k === 0 ? 0.5 : 0.4)); } }
      }
    } },
    // --- v2.83 §345 A8-2（一般的な奏法の形・ここで作る）---
    { id: "reggaeSkank", cat: "keys", name: "レゲエの裏打ち（2・4 拍の裏を短く）", m: ["4/4"], snd: "xm-cleangtr", gen: function (c) {
      var prev = null, b, k, i;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 64, prev); prev = vc;
        var at = c.dens === 0 ? [960, 2880] : (c.dens === 2 ? [480, 1440, 2400, 3360] : [480, 1440, 2400, 3360]);
        for (k = 0; k < at.length; k++) { for (i = 0; i < vc.length; i++) { c.add(t0 + at[k], 160, vc[i], c.v(0.48)); } if (c.dens === 2) { for (i = 0; i < vc.length; i++) { c.add(t0 + at[k] + 240, 120, vc[i], c.v(0.32)); } } }
      }
    } },
    { id: "funkCut", cat: "keys", name: "ファンクのカッティング（16 分の短い和音）", m: ["4/4"], snd: "xm-cleangtr", gen: function (c) {
      var prev = null, b, j, i;
      var S = c.dens === 0 ? [0, 6, 10, 14] : (c.dens === 2 ? [0, 2, 3, 6, 8, 10, 11, 14, 15] : [0, 3, 6, 8, 11, 14]);
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, vc = ctone(c, b, 66, prev); prev = vc;
        for (j = 0; j < S.length; j++) { for (i = 0; i < vc.length; i++) { c.add(t0 + S[j] * STEP, 110, vc[i], c.v(S[j] % 4 === 0 ? 0.5 : 0.38)); } }
      }
    } },
    { id: "discoBass", cat: "bass", name: "ディスコのベース（8 分のオクターブ）", m: ["4/4"], snd: "xm-fingerbass", gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, r = bassOf(c, b), k, st = c.dens === 0 ? 960 : 480, n = Math.round(c.bt / st);
        for (k = 0; k < n; k++) { var up = c.dens > 0 && k % 2 === 1; c.add(t0 + k * st, st - 60, up ? r + 12 : r, c.v(up ? 0.55 : 0.72)); }
        if (c.dens === 2) { c.add(t0 + 3600, 200, pcIn(c.ch(b).fifth, r), c.v(0.45)); }
      }
    } },
    { id: "trapHat", cat: "drum", name: "トラップのリズム（細かいハイハット・3 拍目のクラップ）", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var hat = c.dens === 0 ? every(16, 2) : all16(16), rows = [[36, c.dens === 2 ? [0, 6, 10] : [0, 10], 0.85], [39, [8], 0.8], [42, hat, 0.45, 0.3]];
        drumRows(c, rows, b);
        if (c.dens >= 1 && b % 2 === 1) { var t0 = b * c.bt, k; for (k = 12; k < 16; k++) { c.add(t0 + k * STEP, 0, 44, c.v(0.3 + (k - 12) * 0.08)); } } // 小節のおわりのペダルハイハットのロール（16 分の格子の上）
        crash(c, b, 0.5);
      }
    } },
    { id: "jigDrum", cat: "drum", name: "ジグの太鼓（6/8・ケルト）", m: ["6/8"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var rows = [[41, [0, 6], 0.75], [45, c.dens === 0 ? [] : [2, 4, 8, 10], 0.4]];
        if (c.dens === 2) { rows.push([70, all16(12), 0.25]); }
        drumRows(c, rows, b);
      }
    } },
    { id: "drone", cat: "str", name: "ドローン（根音と 5 度をのばす）", m: ["4/4", "3/4", "6/8"], snd: "xm-violin", gen: function (c) {
      var b;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), r = pcIn(ch.bass, 50 + c.rs), f = pcIn(ch.fifth, r + 1);
        c.add(t0, c.bt - 30, r, c.v(0.42)); c.add(t0, c.bt - 30, f, c.v(0.36));
        if (c.dens === 2) { c.add(t0, c.bt - 30, r + 12, c.v(0.3)); }
      }
    } },
    { id: "marchSnare", cat: "drum", name: "マーチの小太鼓（刻みとロール）", m: ["4/4"], snd: "@drum", drum: true, gen: function (c) {
      for (var b = 0; b < c.bars; b++) {
        var sn = c.dens === 0 ? [4, 12] : (c.dens === 2 ? [0, 2, 3, 4, 6, 8, 10, 11, 12, 14] : [0, 4, 6, 8, 12, 14]);
        drumRows(c, [[38, sn, 0.6, 0.42], [36, [0, 8], 0.75], [49, b % 8 === 0 ? [0] : [], 0.5]], b);
        if (!c.nofill && c.dens >= 1 && b % 4 === 3) { var t0 = b * c.bt, k; for (k = 12; k < 16; k++) { c.add(t0 + k * STEP, 0, 38, c.v(0.4 + (k - 12) * 0.1)); } }
      }
    } },
    { id: "neoSoul", cat: "keys", name: "ネオソウルの鍵盤（9th をふくむ和音）", m: ["4/4"], snd: "xm-ep", gen: function (c) {
      var prev = null, b, i, k;
      for (b = 0; b < c.bars; b++) {
        var t0 = b * c.bt, ch = c.ch(b), pcs = [(ch.root + ch.ivs[1]) % 12, (ch.root + (ch.ivs[3] !== undefined ? ch.ivs[3] : (SEVENTH[ch.id] || 10))) % 12, (ch.root + 2) % 12], vc = voice(pcs, 62 + c.rs, prev); prev = vc;
        var hits = c.dens === 0 ? [[0, 3600]] : (c.dens === 2 ? [[0, 900], [1440, 400], [2400, 400], [2880, 900]] : [[0, 1400], [1440, 400], [2880, 900]]);
        for (k = 0; k < hits.length; k++) { for (i = 0; i < vc.length; i++) { c.add(t0 + hits[k][0], hits[k][1], vc[i], c.v(k === 0 ? 0.48 : 0.4)); } }
      }
    } }
  ];
  function pat(id) { for (var i = 0; i < PATS.length; i++) { if (PATS[i].id === id) { return PATS[i]; } } return null; }
  function meterKey(num, den) { return num + "/" + den; }
  function patsFor(num, den) { var k = meterKey(num, den), out = [], i; for (i = 0; i < PATS.length; i++) { if (PATS[i].m.indexOf(k) >= 0) { out.push(PATS[i]); } } return out; }

  // ---------- MIDI 伴奏ジェネレーター ----------
  var DENS = ["すくない", "ふつう", "多い"], VELS = ["なし", "少し", "大きい"], RANGES = [["low", "低い", -12], ["mid", "ふつう", 0], ["high", "高い", 12]], LENS = [4, 8, 16];
  var VEL_AMT = [0, 0.07, 0.16];
  // 設定を整える（知らない値ははじめの値）
  function genClean(o) {
    o = o || {};
    var x = {
      pat: pat(o.pat) ? o.pat : "arpPiano", key: clamp(Math.round(Number(o.key)) || 0, 0, 11), prog: progById(o.prog)[0],
      bars: Math.round(Number(o.bars)) >= 1 && Math.round(Number(o.bars)) <= 64 ? Math.round(Number(o.bars)) : 8, range: o.range === "low" || o.range === "high" ? o.range : "mid",
      vel: clamp(Math.round(Number(o.vel)) || 0, 0, 2), dens: o.dens === undefined ? 1 : clamp(Math.round(Number(o.dens)) || 0, 0, 2),
      seed: (Math.round(Number(o.seed)) >>> 0) % 100000 || 1, custom: {}
    };
    if (o.vel === undefined) { x.vel = 1; }
    if (o.nofill) { x.nofill = 1; }
    x.mode = o.mode === "min" ? "min" : "maj";
    if (o.custom && typeof o.custom === "object") { for (var k in o.custom) { if (o.custom.hasOwnProperty(k) && CHORDS[o.custom[k]] && Number(k) >= 0 && Number(k) < 64) { x.custom[Math.round(Number(k))] = o.custom[k]; } } }
    return x;
  }
  // 作る → { ok, why, notes, len, drum, pat }。meter: { num, den }。同じ設定・シードなら同じ音符
  function generate(o, meter) {
    var g = genClean(o), P = pat(g.pat), num = meter && meter.num || 4, den = meter && meter.den || 4;
    if (P.m.indexOf(meterKey(num, den)) < 0) { return { ok: false, why: "「" + P.name + "」は " + P.m.join("・") + " の曲で使えます（この曲は " + num + "/" + den + "）" }; }
    var bt = Math.round(num * PPQ * 4 / den), chords = chordsFor(g.prog, g.bars, g.custom, g.mode), r = rng(g.seed * 7919 + 13), notes = [], amt = VEL_AMT[g.vel], rs = 0, i;
    for (i = 0; i < RANGES.length; i++) { if (RANGES[i][0] === g.range) { rs = RANGES[i][2]; } }
    var c = {
      bars: g.bars, bt: bt, num: num, den: den, bl: den === 8 && num % 3 === 0 ? 1440 : Math.round(PPQ * 4 / den), nb: den === 8 && num % 3 === 0 ? num / 3 : num,
      key: g.key, mode: g.mode, r: r, dens: g.dens, rs: P.drum ? 0 : rs + clamp(Math.round(Number(o.rsx) || 0), -12, 12), nofill: !!g.nofill, vl: !!o.vl, // §349 A66: vl ＝ 声部の移動の少ない転回・rsx ＝ 音域を半音でずらす
      ch: function (b) { return chordOf(g.key, chords[b % chords.length]); },
      v: function (base) { var x = base * (1 + amt * (r() * 2 - 1)); return r3(clamp(x, 0.08, 1)); },
      add: function (t, d, m, v) { t = Math.round(t); if (t < 0 || t >= g.bars * bt) { return; } d = Math.round(d); if (d > 0 && t + d > g.bars * bt) { d = g.bars * bt - t; } notes.push([t, Math.max(P.drum ? 0 : 1, d), clamp(Math.round(m), 0, 127), v]); }
    };
    P.gen(c);
    // 同じ時刻・同じ高さは 1 つ（重なりを作らない）
    notes.sort(function (a, b) { return a[0] - b[0] || a[2] - b[2] || b[3] - a[3]; });
    var out = [], seen = {};
    for (i = 0; i < notes.length; i++) { var key = notes[i][0] + ":" + notes[i][2]; if (!seen[key]) { seen[key] = 1; out.push(notes[i]); } }
    if (!P.drum) { trimOverlaps(out); }
    return { ok: true, notes: out, len: g.bars * bt, drum: !!P.drum, pat: P, set: g, chords: chords };
  }
  // 同じ高さの音が重なるときは、前の音を次の音のはじまりで切る（v2.81: 重なりのない音符は何も変えない）
  function trimOverlaps(notes) {
    var idx = [], i;
    for (i = 0; i < notes.length; i++) { idx.push(i); }
    idx.sort(function (a, b) { return notes[a][2] - notes[b][2] || notes[a][0] - notes[b][0]; });
    for (i = 1; i < idx.length; i++) { var a0 = notes[idx[i - 1]], b0 = notes[idx[i]]; if (a0[2] === b0[2] && a0[1] > 0 && b0[0] < a0[0] + a0[1]) { a0[1] = Math.max(1, b0[0] - a0[0]); } }
    return notes;
  }
  // 音色の高さの範囲に入れる（オクターブで動かす）
  function fitRange(notes, id) {
    var s = sound(id), lo = s && s[5].lo, hi = s && s[5].hi, i;
    if (!lo || !hi) { return notes; }
    for (i = 0; i < notes.length; i++) { var m = notes[i][2]; while (m < lo && m + 12 <= 127) { m += 12; } while (m > hi && m - 12 >= 0) { m -= 12; } notes[i][2] = m; }
    // オクターブを動かして同じ時刻・同じ高さになった音は 1 つ（強いほう）にする（v2.74 §345・重なりの不具合）
    var best = {}, k;
    for (i = 0; i < notes.length; i++) { k = notes[i][0] + ":" + notes[i][2]; if (best[k] === undefined || notes[i][3] > notes[best[k]][3]) { best[k] = i; } }
    for (i = notes.length - 1; i >= 0; i--) { if (best[notes[i][0] + ":" + notes[i][2]] !== i) { notes.splice(i, 1); } }
    trimOverlaps(notes);
    return notes;
  }
  function xgenOf(g) { var o = { v: 1, pat: g.pat, key: g.key, prog: g.prog, bars: g.bars, range: g.range, vel: g.vel, dens: g.dens, seed: g.seed, custom: g.custom }; if (g.nofill) { o.nofill = 1; } if (g.mode === "min") { o.mode = "min"; } return o; }
  // 曲に置く（DAW の ↶ は呼ぶ側）→ { ok, why, track, clip, notes }。dest: { track: id | "" （新しいトラック）, bar（1 から）, sound }
  function place(p, o, dest) {
    var M = DM(), m0 = M.meterAt(p, 0), r = generate(o, m0), t, s, bt = M.barTicks(p), snd = dest && dest.sound;
    if (!r.ok) { return r; }
    var bar = Math.max(1, Math.round(Number(dest && dest.bar) || 1)), start = (bar - 1) * bt;
    if (start + r.len > MAXB * bt) { return { ok: false, why: "曲の長さ（" + MAXB + " 小節）をこえます" }; }
    if (dest && dest.track) {
      t = M.findTrack(p, dest.track);
      if (!t || t.kind !== "midi" || M.isAudio(t)) { return { ok: false, why: "そのトラックには置けません（MIDI のトラックを選んでください）" }; }
      if (M.isDrum(t) !== r.drum) { return { ok: false, why: r.drum ? "リズムのパターンは、ドラムのトラックに置きます（「新しいトラック」を選ぶか、ドラムのトラックを選んでください）" : "音の高さのあるパターンは、ドラムでないトラックに置きます" }; }
      if (M.overlapClip(t, start, r.len)) { return { ok: false, why: bar + " 小節目から " + Math.round(r.len / bt) + " 小節に、もうクリップがあります（上書きしません。ほかの小節か、新しいトラックを選んでください）" }; }
      snd = (t.ext && t.ext.xm) || (t.instrument && t.instrument.ext && t.instrument.ext.preset) || "";
    } else {
      if (p.tracks.length >= M.MAX_TRACKS) { return { ok: false, why: "トラックは " + M.MAX_TRACKS + " 本までです（いまのトラックを選んで置いてください）" }; }
      var isDr = snd === "@drum" || !!(sound(snd) && sound(snd)[3] === "drum");
      if (r.drum) { snd = isDr ? snd : (r.pat.snd || "@drum"); }
      else { snd = snd && !isDr && (sound(snd) || synPatchOf(snd)) ? snd : r.pat.snd; }
      t = makeTrack(p, snd, sound(snd) && sound(snd)[3] !== "drum" ? null : r.pat.name.replace(/（.*$/, "").substring(0, 30));
      if (!t) { return { ok: false, why: "トラックを足せませんでした" }; }
    }
    if (!r.drum) { fitRange(r.notes, snd); }
    var c = M.newMidiClip(p, t, start, r.len, r.notes, r.pat.name.replace(/（.*$/, "").substring(0, 30));
    c.ext.xgen = xgenOf(r.set); stampClip(c); // §345 A5: 音符の指紋
    t.clips.sort(function (a, b) { return a.start - b.start; });
    s = { ok: true, track: t, clip: c, notes: c.notes.length, set: r.set };
    return s;
  }
  // 作りなおす（同じクリップの中身だけ置きかえる。o は変えたい設定）
  function regen(p, clipId, o) {
    var M = DM(), f = M.findClip(p, clipId);
    if (!f || !f.clip.ext || !f.clip.ext.xgen) { return { ok: false, why: "このクリップは伴奏ジェネレーターで作ったものではありません" }; }
    var base = f.clip.ext.xgen, x = {}, k;
    for (k in base) { if (base.hasOwnProperty(k)) { x[k] = base[k]; } }
    for (k in o || {}) { if (o.hasOwnProperty(k)) { x[k] = o[k]; } }
    var r = generate(x, M.meterAt(p, 0));
    if (!r.ok) { return r; }
    if (r.len !== f.clip.len && M.overlapClip(f.track, f.clip.start, r.len, f.clip)) { return { ok: false, why: "長さを変えると、うしろのクリップと重なります" }; }
    if (!r.drum) { fitRange(r.notes, (f.track.ext && f.track.ext.xm) || (f.track.instrument && f.track.instrument.ext && f.track.instrument.ext.preset)); }
    var keepT = base.t, keepSv = base.sv;
    f.clip.len = r.len; f.clip.offset = 0; f.clip.notes = M.cleanNotes(r.notes); f.clip.ext.xgen = xgenOf(r.set); stampClip(f.clip, { t: keepT, sv: keepSv });
    return { ok: true, track: f.track, clip: f.clip, notes: f.clip.notes.length, set: r.set };
  }

  // ---------- クリスマス編曲テンプレート（v2: セクションの型・構成・セクションごとの設定 §345）----------
  // tracks: [音色, パターン, [A の密度, サビの密度]（null ＝ その所は作らない）, 音域, 名前, { セクションの型: 密度 | [パターン, 密度] | null }（なくてよい・上書き）]
  // prog: { セクションの型: コード進行 }（なくてよい）・sec: { セクションの型: セクションの設定 }（なくてよい）
  var TPLS = [
    { id: "pop", genre: "xmas", moods: ["bright", "party"], rec: 1, tags: "Christmas pop sparkle bells sleigh クリスマス ポップ キラキラ ベル スレイベル", aim: "8 分のエレピとベースで前へ進み、グロッケンのかざりとスレイベルでクリスマスらしさを足す。サビで弦が広がり、キラキラのシンセが入る", name: "&#x2728; キラキラ・クリスマスポップ", num: 4, den: 4, bpm: 120, key: 2, progs: ["p2", "p1"], desc: "8 分のピアノ・ベース・弦・ベルのかざり・8 ビートとスレイベル", tracks: [
      ["xm-ep", "popPiano8", [0, 1], "mid", "エレピ"], ["bass", "popBass8", [0, 1], "mid", "ベース"], ["xm-strings", "stringsLong", [0, 1], "mid", "ストリングス"],
      ["xm-glock", "bellObb", [0, 1], "mid", "グロッケン"], ["xm-sparkpluck", "synthArp", [null, 0], "mid", "キラキラ"], ["@drum", "pop8", [0, 1], "mid", "ドラム"], ["xm-sleigh", "sleigh8", [0, 1], "mid", "スレイベル"]] },
    { id: "ballad", genre: "xmas", moods: ["calm", "warm", "sad"], rec: 1, tags: "Christmas ballad silent night piano strings クリスマス バラード 聖夜 しっとり ピアノ 弦", aim: "ゆっくりしたピアノの伴奏と弦のロングトーンで、歌のための余白を大きくとる。サビだけドラムとパッドが入る", name: "&#x1F56F;&#xFE0F; 聖夜のバラード", num: 4, den: 4, bpm: 72, key: 3, progs: ["p1", "p2"], desc: "ゆったりしたピアノ・弦のロングトーン・チェレスタ・声のようなパッド", tracks: [
      ["xm-warmpiano", "balladPiano", [0, 1], "mid", "ピアノ"], ["xm-upbass", "balladBass", [0, 1], "mid", "ベース"], ["xm-strings", "stringsLong", [0, 1], "mid", "ストリングス"],
      ["xm-celesta", "bellPing", [0, 1], "mid", "チェレスタ"], ["xm-choirpad", "padSwell", [null, 1], "mid", "パッド"], ["@drum", "ballad", [null, 1], "mid", "ドラム"], ["xm-sleigh", "sleigh8", [null, 0], "mid", "スレイベル"]] },
    { id: "jazz", genre: "xmas", moods: ["cool", "warm"], rec: 1, tags: "Christmas jazz swing piano trio クリスマス ジャズ スイング おしゃれ", aim: "3 度と 7 度のピアノのコンピングとウォーキングベースのジャズトリオ。A はブラシ風・サビはライドのスイング", name: "&#x1F3B7; クリスマス・ジャズ", num: 4, den: 4, bpm: 132, key: 5, progs: ["p4", "p5"], prog: { B: "p6", bridge: "p4" }, desc: "ジャズピアノのコンピング・ウォーキングベース・ブラシ風・ビブラフォン（スイング 3:1）", tracks: [
      ["xm-jazzpiano", "jazzComp", [1, 2], "mid", "ジャズピアノ"], ["xm-upbass", "walking", [1, 1], "mid", "ウッドベース"], ["xm-brush", "brush", [1, null], "mid", "ブラシ", { intro: 0, outro: 0, bridge: 0 }],
      ["xm-brush", "swing", [null, 1], "mid", "スイング"], ["xm-vibes", "bellObb", [0, 1], "low", "ビブラフォン"], ["xm-sleigh", "sleighShuffle", [null, 0], "mid", "スレイベル"]] },
    { id: "orch", genre: "xmas", moods: ["grand", "warm"], rec: 1, tags: "Christmas orchestra waltz harp horn クリスマス オーケストラ ワルツ ハープ ホルン", aim: "3 拍子のワルツ。ピチカートの刻みとハープで軽く始め、サビでホルン・グロッケン・スレイベルが入って華やかに", name: "&#x1F3BB; オーケストラ・クリスマス", num: 3, den: 4, bpm: 138, key: 7, progs: ["p3", "p1"], desc: "3 拍子のワルツ。ピチカート・ハープ・弦・ホルン・グロッケン", tracks: [
      ["xm-pizz", "pizz", [1, 1], "mid", "ピチカート"], ["xm-upbass", "waltzBass", [0, 1], "mid", "コントラバス風"], ["xm-harp", "harpArp", [0, null], "mid", "ハープ", { intro: 0, bridge: 0, outro: 0 }],
      ["xm-harp", "harpFlow", [null, 1], "mid", "ハープ（流れ）", { intro: null, bridge: null, outro: null }], ["xm-strings", "stringsLong", [0, 1], "mid", "ストリングス"], ["xm-horn", "hornPad", [null, 1], "mid", "ホルン"],
      ["xm-glock", "bellObb", [null, 1], "mid", "グロッケン"], ["xm-sleigh", "sleighWaltz", [null, 1], "mid", "スレイベル"]] },
    { id: "chip", genre: "xmas", moods: ["retro", "bright"], rec: 1, tags: "Christmas 8bit chiptune retro game クリスマス レトロ ゲーム ピコピコ", aim: "四角い波の細かいアルペジオとオクターブのベースで、昔のゲーム機のようなクリスマス", name: "&#x1F47E; レトロ 8bit クリスマス", num: 4, den: 4, bpm: 140, key: 0, progs: ["p2", "p1"], desc: "四角い波のアルペジオ・オクターブのベース・8bit のドラム・ベル", tracks: [
      ["xm-8bitbells", "chipArp", [1, 2], "mid", "8bit アルペジオ", { bridge: 0 }], ["chip", "chipBass", [1, 1], "mid", "8bit ベース"], ["xm-brightbells", "bellObb", [null, 1], "mid", "ベル"],
      ["@drum", "chipDrums", [1, 1], "mid", "8bit ドラム"], ["xm-sleigh", "sleigh8", [0, 1], "mid", "スレイベル"]] },
    // ===== v2.77 §345 A3-2: 🎄 Christmas =====
    { id: "xacoustic", genre: "xmas", moods: ["warm", "calm"], rec: 1, tags: "Christmas acoustic guitar fingerpicking クリスマス アコースティック ギター 弾き語り", aim: "ナイロンギターのフィンガーピッキングが主役。ブラシとウッドベースは軽く、サビでスチールギターのストロークと弦・ベルが重なる。歌の余白が多い", name: "&#x1F3B8; アコースティック・クリスマス", num: 4, den: 4, bpm: 96, key: 7, progs: ["p1", "p2"], desc: "フィンガーピッキング・ストローク・ブラシ・ウッドベース・グロッケン", tracks: [
      ["xm-nylon", "fingerpick", [0, 1], "mid", "ナイロンギター"], ["xm-steel", "strum", [null, 0], "mid", "ストローク"], ["xm-upbass", "bassRoot5", [0, 1], "mid", "ウッドベース"],
      ["xm-strings", "stringsHalf", [null, 0], "mid", "ストリングス"], ["xm-glock", "bellObb", [null, 0], "mid", "グロッケン"], ["xm-brush", "brush", [0, 1], "mid", "ブラシ"], ["xm-sleigh", "sleigh8", [null, 0], "mid", "スレイベル"]] },
    { id: "xswing", genre: "xmas", moods: ["party", "cool"], rec: 1, tags: "Christmas swing big band brass クリスマス スイング ビッグバンド ブラス", aim: "速いスイング。ブラスのキメ（2 拍目の裏・4 拍目）がサビを押し上げ、ウォーキングベースとライドがずっと前へ進む。Imaj7–vi7–ii7–V7 の回る進行", name: "&#x1F3BA; クリスマス・スイング", num: 4, den: 4, bpm: 168, key: 10, progs: ["p8", "p5"], desc: "ジャズピアノ・ウォーキングベース・ブラスのキメ・ギターのきざみ・スイングのドラム・スレイベル", tracks: [
      ["xm-jazzpiano", "jazzComp", [1, 1], "mid", "ピアノ"], ["xm-upbass", "walking", [1, 2], "mid", "ウッドベース"], ["xm-softbrass", "brassStabs", [0, 1], "mid", "ブラス"],
      ["xm-brush", "swing", [1, 1], "mid", "スイング"], ["xm-sleigh", "sleighShuffle", [0, 1], "mid", "スレイベル"], ["xm-cleangtr", "strum", [0, 0], "mid", "ギター（4 ビートのきざみ）"]] },
    { id: "xwaltz", genre: "xmas", moods: ["warm", "bright"], rec: 1, tags: "Christmas waltz piano clarinet クリスマス ワルツ 3拍子 ピアノ クラリネット", aim: "小さな編成のワルツ。ピアノのズン・チャッ・チャッにウォーキングのベース、クラリネットの対旋律が歌の合間をつなぐ（🎻 オーケストラのワルツより軽く、近い音）", name: "&#x1F483; クリスマス・ワルツ", num: 3, den: 4, bpm: 152, key: 5, progs: ["p1", "p3"], desc: "ワルツのピアノ・ウォーキングベース・クラリネットの対旋律・チェレスタ", tracks: [
      ["xm-warmpiano", "waltzPiano", [0, 1], "mid", "ピアノ"], ["xm-upbass", "waltzWalk", [1, 1], "mid", "ウッドベース"], ["xm-clarinet", "counterLine", [0, 1], "mid", "クラリネット"],
      ["xm-celesta", "bellObb", [null, 1], "mid", "チェレスタ"], ["xm-strings", "stringsLong", [null, 0], "mid", "ストリングス"], ["xm-sleigh", "sleighWaltz", [null, 0], "mid", "スレイベル"]] },
    { id: "xgospel", genre: "xmas", moods: ["warm", "grand"], rec: 1, tags: "Christmas gospel organ choir クリスマス ゴスペル オルガン コーラス 合唱", aim: "オルガンの裏打ちとバラードのピアノ。オンコード（I/3）の進行で上へ進み、サビでコーラスの録音が重なる。手拍子のような 2・4 拍", name: "&#x26EA; ゴスペル風クリスマス", num: 4, den: 4, bpm: 92, key: 3, progs: ["p9", "p3"], desc: "オルガンの裏打ち・ピアノ・コーラス・フィンガーベース・ドラム", tracks: [
      ["xm-softorgan", "organChop", [1, 1], "mid", "オルガン"], ["xm-warmpiano", "balladPiano", [0, 1], "mid", "ピアノ"], ["xm-choir", "padSwell", [null, 1], "mid", "コーラス"],
      ["xm-fingerbass", "bassRoot5", [0, 1], "mid", "ベース"], ["@drum", "ballad", [0, 1], "mid", "ドラム"], ["xm-sleigh", "bellAccent", [null, 0], "mid", "ベル"]] },
    { id: "xcinema", genre: "xmas", moods: ["grand", "sad"], rec: 1, tags: "Christmas cinematic film orchestra choir クリスマス 映画 シネマティック 壮大", aim: "パッドとハープで静かに始まり、チェロの対旋律がつなぐ。サビでホルン・コーラス・オーケストラの打楽器が入り、大きく広がる", name: "&#x1F3AC; シネマティック・クリスマス", num: 4, den: 4, bpm: 84, key: 2, progs: ["p7", "p6"], desc: "映画のようなパッド・ハープ・チェロ・ホルン・コーラス・ティンパニ風", tracks: [
      ["xm-cinepad", "padSwell", [0, 1], "mid", "パッド"], ["xm-harp", "harpFlow", [0, 1], "mid", "ハープ"], ["xm-cello", "counterLine", [0, 1], "low", "チェロ"],
      ["xm-horn", "hornPad", [null, 1], "mid", "ホルン"], ["xm-choir", "padSwell", [null, 0], "high", "コーラス"], ["@drum", "orchPerc", [0, 1], "mid", "打楽器"], ["xm-celesta", "bellPing", [0, 0], "mid", "チェレスタ"]] },
    { id: "xlullaby", genre: "xmas", moods: ["calm", "warm"], rec: 1, tags: "Christmas lullaby music box harp 6/8 クリスマス 子守歌 オルゴール ハープ 静か", aim: "6/8 のゆれ。オルゴールの分散和音とハープだけで始め、サビでフルートと弦がやさしく入る。ドラムは使わない", name: "&#x1F319; クリスマス子守歌", num: 6, den: 8, bpm: 58, key: 5, progs: ["p3", "p1"], desc: "6/8・オルゴール・ハープ・フルート・弦・ウッドベース", tracks: [
      ["xm-musicbox", "lullabyArp", [0, 1], "mid", "オルゴール"], ["xm-harp", "harpArp", [0, 0], "low", "ハープ"], ["xm-flute", "counterLine", [null, 0], "high", "フルート"],
      ["xm-strings", "stringsLong", [null, 0], "mid", "ストリングス"], ["xm-upbass", "balladBass", [0, 0], "mid", "ベース"], ["xm-sleigh", "sleigh68", [null, 0], "mid", "スレイベル"]] },
    { id: "xdance", genre: "xmas", moods: ["party", "bright"], rec: 1, tags: "Christmas dance EDM four on the floor クリスマス ダンス 4つ打ち", aim: "マイナーの 4 つ打ち。シンセベースのパルスとプラックのスタブ、16 分のスレイベル。サビで明るいベルが入る", name: "&#x1F57A; クリスマス・ダンス", num: 4, den: 4, bpm: 124, key: 9, kmode: "min", progs: ["m3", "m1"], desc: "マイナー・4 つ打ち・シンセベース・スタブ・スレイベルの 16 分", tracks: [
      ["xm-synbass", "pulseBass", [1, 1], "mid", "シンセベース"], ["pluck", "danceStab", [0, 1], "mid", "スタブ"], ["@drum", "fourFloor", [1, 2], "mid", "ドラム"],
      ["xm-brightbells", "bellObb", [null, 1], "mid", "ベル"], ["xm-winterpad", "padSwell", [0, 0], "mid", "パッド"], ["xm-sleigh", "sleigh16", [0, 1], "mid", "スレイベル"]] },
    // ===== 🎤 J-POP・POP =====
    { id: "jpop", genre: "pop", moods: ["bright", "sad"], tags: "J-POP royal road progression piano guitar 王道 進行 ピアノ ギター", aim: "サビは IV–V–iii–vi（よく使われる流れ）。8 分のピアノとストロークのエレキ、ドラムはサビで密に。弦の 2 分音符とベルでサビを広げる", name: "&#x1F3A4; 王道 J-POP", num: 4, den: 4, bpm: 132, key: 0, progs: ["p2", "p6"], desc: "8 分のピアノ・エレキのストローク・ベース・弦・ドラム", tracks: [
      ["xm-warmpiano", "popPiano8", [0, 1], "mid", "ピアノ"], ["xm-cleangtr", "strum", [0, 1], "mid", "エレキ"], ["xm-fingerbass", "popBass8", [0, 1], "mid", "ベース"],
      ["xm-strings", "stringsHalf", [null, 1], "mid", "ストリングス"], ["@drum", "pop8", [1, 2], "mid", "ドラム"], ["xm-synthbells", "bellObb", [null, 0], "mid", "ベル"]] },
    { id: "pianopop", genre: "pop", moods: ["bright", "warm"], tags: "piano pop arpeggio ピアノポップ 分散和音", aim: "ピアノの分散和音が主役。オンコードの進行でベースが下へ歩く。サビで弦の対旋律が入る", name: "&#x1F3B9; ピアノポップ", num: 4, den: 4, bpm: 112, key: 3, progs: ["p9", "p2"], desc: "ピアノの分散和音・ベース・弦の対旋律・ドラム", tracks: [
      ["xm-warmpiano", "arpPiano", [1, 2], "mid", "ピアノ"], ["xm-fingerbass", "bassRoot5", [0, 1], "mid", "ベース"], ["xm-strings", "counterLine", [null, 1], "mid", "ストリングス"],
      ["@drum", "pop8", [0, 1], "mid", "ドラム"], ["xm-marimba", "bellPing", [null, 0], "mid", "マリンバ"]] },
    { id: "acoupop", genre: "pop", moods: ["bright", "warm"], tags: "acoustic pop guitar tambourine marimba アコースティックポップ ギター タンバリン", aim: "スチールギターの 8 分のストロークとタンバリンで明るく弾む。マリンバのかざりとベース。vi–IV–I–V で前向きに終わらない流れ", name: "&#x1F33B; アコースティックポップ", num: 4, den: 4, bpm: 116, key: 2, progs: ["p2", "p7"], desc: "ストローク・タンバリン・マリンバ・ベース", tracks: [
      ["xm-steel", "strum", [1, 2], "mid", "ギター"], ["xm-fingerbass", "bassRoot5", [1, 1], "mid", "ベース"], ["@drum", "tamb16", [0, 1], "mid", "タンバリン"],
      ["xm-marimba", "bellObb", [0, 1], "low", "マリンバ"], ["xm-nylon", "fingerpick", [null, 0], "mid", "ナイロンギター"]] },
    { id: "citypop", genre: "pop", moods: ["cool", "retro"], tags: "city pop 80s electric piano slap bass brass シティポップ 80年代 エレピ", aim: "Imaj7–vi7–ii7–V7 の回る進行。シンコペーションのベースとエレピ・エレキ、サビでブラスのキメ。都会的でおしゃれに", name: "&#x1F303; シティポップ", num: 4, den: 4, bpm: 108, key: 5, progs: ["p8", "p9"], desc: "エレピ・エレキ・シンコペーションのベース・ブラス・ドラム", tracks: [
      ["xm-ep", "popPiano8", [0, 1], "mid", "エレピ"], ["xm-cleangtr", "strum", [0, 0], "high", "エレキ"], ["xm-fingerbass", "syncBass", [1, 2], "mid", "ベース"],
      ["xm-softbrass", "brassStabs", [null, 1], "mid", "ブラス"], ["@drum", "pop8", [1, 2], "mid", "ドラム"], ["xm-winterpad", "padSwell", [0, 0], "mid", "パッド"]] },
    { id: "electropop", genre: "pop", moods: ["bright", "party"], tags: "electro pop synth arpeggio エレクトロポップ シンセ", aim: "シンセのアルペジオとパルスのベースで機械的に走る。A はハーフタイム、サビは 8 ビートで一気に開く", name: "&#x26A1; エレクトロポップ", num: 4, den: 4, bpm: 128, key: 7, progs: ["p2", "p7"], desc: "シンセのアルペジオ・パルスベース・パッド・ドラム", tracks: [
      ["xm-sparkpluck", "synthArp", [1, 2], "mid", "アルペジオ"], ["xm-synbass", "pulseBass", [1, 2], "mid", "シンセベース"], ["pad", "padSwell", [0, 1], "mid", "パッド"],
      ["@drum", "pop8", [1, 2], "mid", "ドラム", { intro: null, A: ["halfTime", 1], B: ["halfTime", 1], bridge: ["halfTime", 0] }], ["xm-synthbells", "bellPing", [null, 0], "mid", "ベル"]] },
    { id: "ssw", genre: "pop", moods: ["calm", "sad"], tags: "singer songwriter acoustic guitar solo シンガーソングライター 弾き語り ギター", aim: "ナイロンギターのフィンガーピッキングだけで歌を支える最小の編成。サビでチェロの対旋律とベースが少しだけ足される", name: "&#x1FA91; シンガーソングライター", num: 4, den: 4, bpm: 84, key: 0, progs: ["p1", "p9"], desc: "フィンガーピッキング・チェロ・ベース（最小の編成）", tracks: [
      ["xm-nylon", "fingerpick", [0, 1], "mid", "ギター"], ["xm-cello", "counterLine", [null, 0], "low", "チェロ"], ["xm-upbass", "balladBass", [null, 0], "mid", "ベース"]] },
    { id: "midballad", genre: "pop", moods: ["sad", "warm"], tags: "ballad mid tempo piano strings ミドルテンポ バラード ピアノ 弦", aim: "ピアノのバラード伴奏にハーフタイムのドラム。弦の対旋律が歌の合間を埋め、サビで弦のロングトーンとコーラスが重なる", name: "&#x1F4A7; ミドルテンポバラード", num: 4, den: 4, bpm: 80, key: 8, progs: ["p9", "p6"], desc: "ピアノ・ハーフタイムのドラム・弦の対旋律・コーラス", tracks: [
      ["xm-warmpiano", "balladPiano", [1, 2], "mid", "ピアノ"], ["xm-fingerbass", "balladBass", [0, 1], "mid", "ベース"], ["xm-strings", "counterLine", [0, 1], "mid", "対旋律"],
      ["xm-strings", "stringsLong", [null, 1], "low", "ストリングス"], ["@drum", "halfTime", [0, 1], "mid", "ドラム"], ["xm-choir", "padSwell", [null, 0], "mid", "コーラス"]] },
    { id: "uptempo", genre: "pop", moods: ["bright", "party"], tags: "up tempo fast pop rock brass アップテンポ 速い ブラス", aim: "速い 8 ビート。ピアノとベースは 8 分で走り、エレキのストロークは 8 分ぜんぶ。サビでブラスのキメが入る", name: "&#x1F3C3; アップテンポポップ", num: 4, den: 4, bpm: 152, key: 9, progs: ["p5", "p2"], desc: "8 分のピアノとベース・エレキのストローク・ブラス・ドラム", tracks: [
      ["xm-warmpiano", "popPiano8", [1, 2], "mid", "ピアノ"], ["xm-fingerbass", "popBass8", [1, 2], "mid", "ベース"], ["xm-cleangtr", "strum", [2, 2], "mid", "エレキ"],
      ["xm-softbrass", "brassStabs", [null, 1], "mid", "ブラス"], ["@drum", "pop8", [1, 2], "mid", "ドラム"]] },
    // ===== 🎷 Jazz・Orchestra =====
    { id: "jtrio", genre: "jazz", moods: ["cool"], tags: "jazz trio piano bass drums ジャズトリオ ピアノトリオ", aim: "ピアノ・ベース・ドラムの 3 つだけ。3 度と 7 度のコンピング、ウォーキングベース、ライドのスイング。メロディの余白がいちばん多いジャズ", name: "&#x1F3B9; ジャズトリオ", num: 4, den: 4, bpm: 140, key: 10, progs: ["p8", "p4"], desc: "ピアノ・ウォーキングベース・スイングのドラム（3 人）", tracks: [
      ["xm-jazzpiano", "jazzComp", [1, 2], "mid", "ピアノ"], ["xm-upbass", "walking", [1, 2], "mid", "ベース"], ["xm-brush", "swing", [1, 1], "mid", "ドラム"]] },
    { id: "slowjazz", genre: "jazz", moods: ["calm", "cool", "sad"], tags: "slow jazz ballad brush vibraphone スロージャズ バラード ブラシ", aim: "ゆっくりのジャズ。ベースは 2 分音符の 2 ビート、ピアノはのばす和音、ブラシ。サビだけ 4 ビートになり、クラリネットの対旋律が入る", name: "&#x1F319; スロージャズ", num: 4, den: 4, bpm: 72, key: 3, progs: ["p4", "p8"], desc: "のばすピアノ・2 ビートのベース・ブラシ・クラリネット", tracks: [
      ["xm-jazzpiano", "jazzComp", [0, 1], "mid", "ピアノ"], ["xm-upbass", "walking", [0, 1], "mid", "ベース"], ["xm-brush", "brush", [0, 1], "mid", "ブラシ"], ["xm-clarinet", "counterLine", [null, 0], "mid", "クラリネット"]] },
    { id: "jwaltz", genre: "jazz", moods: ["cool", "sad"], tags: "jazz waltz 3/4 minor ジャズワルツ 3拍子 マイナー", aim: "マイナーの 3 拍子のジャズ。1 拍目と 2 拍目の裏のコンピング、3 拍子のウォーキング、ブラシ。サビでビブラフォン", name: "&#x1F378; ジャズワルツ", num: 3, den: 4, bpm: 150, key: 2, kmode: "min", progs: ["m4", "m3"], desc: "3/4・マイナー・ジャズワルツのコンピング・ウォーキング・ブラシ", tracks: [
      ["xm-jazzpiano", "jazzWaltzComp", [1, 2], "mid", "ピアノ"], ["xm-upbass", "waltzWalk", [1, 1], "mid", "ベース"], ["xm-brush", "brush", [1, 1], "mid", "ブラシ"], ["xm-vibes", "bellObb", [null, 1], "low", "ビブラフォン"]] },
    { id: "orchballad", genre: "jazz", moods: ["grand", "sad", "warm"], tags: "orchestra ballad strings harp horn オーケストラ バラード 弦 ハープ", aim: "ハープの分散和音と弦のロングトーン、チェロの対旋律。サビでホルンとフルートが入り、ティンパニ風の打楽器で区切る", name: "&#x1F3BB; オーケストラバラード", num: 4, den: 4, bpm: 70, key: 2, progs: ["p1", "p9"], desc: "ハープ・弦・チェロ・ホルン・フルート・打楽器", tracks: [
      ["xm-harp", "harpArp", [0, 0], "mid", "ハープ"], ["xm-strings", "stringsLong", [0, 1], "mid", "ストリングス"], ["xm-cello", "counterLine", [0, 1], "low", "チェロ"],
      ["xm-horn", "hornPad", [null, 1], "mid", "ホルン"], ["xm-flute", "bellObb", [null, 0], "low", "フルート"], ["xm-upbass", "balladBass", [0, 1], "mid", "コントラバス風"], ["@drum", "orchPerc", [null, 0], "mid", "打楽器"]] },
    { id: "film", genre: "jazz", moods: ["grand"], tags: "film score cinematic epic minor ostinato 映画音楽 壮大 マイナー", aim: "マイナーのピチカートの刻み（オスティナート）とタム・ロールで緊張感を作る。サビでブラスとコーラスが大きく重なる", name: "&#x1F39E;&#xFE0F; 映画音楽風", num: 4, den: 4, bpm: 96, key: 0, kmode: "min", progs: ["m3", "m1"], desc: "マイナー・ピチカートの刻み・弦・ブラス・コーラス・打楽器", tracks: [
      ["xm-pizz", "pizz", [1, 2], "mid", "ピチカート"], ["xm-strings", "stringsHalf", [0, 1], "mid", "ストリングス"], ["xm-softbrass", "hornPad", [null, 1], "mid", "ブラス"],
      ["xm-choir", "padSwell", [null, 1], "mid", "コーラス"], ["@drum", "orchPerc", [1, 2], "mid", "打楽器"], ["xm-cello", "balladBass", [0, 0], "mid", "チェロ", { chorus: ["bassRoot5", 1], last: ["bassRoot5", 1] }]] },
    { id: "chamber", genre: "jazz", moods: ["calm", "warm"], tags: "chamber music classical woodwinds harp 室内楽 クラシック 木管", aim: "3 拍子の小さな室内楽。チェロが低音、クラリネットが対旋律、フルートがかざり、ハープが和音。ドラムは使わない", name: "&#x1F3BC; 室内楽風", num: 3, den: 4, bpm: 108, key: 7, progs: ["p3", "p1"], desc: "3/4・チェロ・クラリネット・フルート・ハープ・ピチカート", tracks: [
      ["xm-cello", "waltzBass", [0, 1], "mid", "チェロ"], ["xm-clarinet", "counterLine", [0, 1], "mid", "クラリネット"], ["xm-flute", "bellObb", [0, 1], "low", "フルート"],
      ["xm-harp", "harpArp", [0, 1], "mid", "ハープ"], ["xm-pizz", "pizz", [null, 0], "mid", "ピチカート"]] },
    // ===== 👾 Retro・Electronic =====
    { id: "bitpop", genre: "retro", moods: ["retro", "bright"], tags: "8bit chiptune pop game ピコピコ 8bit ゲーム", aim: "四角い波だけのポップ。和音は 3-3-2 のスタブ、ベースはオクターブ、ベルのアルペジオ。スレイベルは使わない（🎄 の 8bit より速く、リズムで押す・オンコードの進行）", name: "&#x1F579;&#xFE0F; 8bit ポップ", num: 4, den: 4, bpm: 156, key: 4, mel: "xm-retrolead", progs: ["p9", "p6"], desc: "8bit のスタブ・ベース・ベルのアルペジオ・ドラム", tracks: [
      ["chip", "danceStab", [0, 1], "mid", "スタブ"], ["chip", "chipBass", [1, 2], "mid", "ベース"], ["xm-8bitbells", "synthArp", [0, 1], "mid", "アルペジオ"], ["@drum", "chipDrums", [1, 2], "mid", "ドラム"]] },
    { id: "bit16", genre: "retro", moods: ["retro", "party"], tags: "16bit game music RPG battle synth brass 16bit ゲーム音楽", aim: "シンセのブラスのキメとアシッドのパルスベース、シンセの弦。マイナーで勇ましく、昔のゲームの戦いの曲のような編成", name: "&#x1F3AE; 16bit ゲーム音楽", num: 4, den: 4, bpm: 136, key: 2, kmode: "min", mel: "xm-retrolead", progs: ["m3", "m1"], desc: "マイナー・シンセブラス・パルスベース・アルペジオ・弦・ドラム", tracks: [
      ["brass", "brassStabs", [0, 1], "mid", "シンセブラス"], ["acid", "pulseBass", [1, 2], "mid", "ベース"], ["pluck", "synthArp", [1, 2], "mid", "アルペジオ"],
      ["xm-strings", "stringsHalf", [0, 1], "mid", "ストリングス"], ["@drum", "pop8", [1, 2], "mid", "ドラム"]] },
    { id: "synthwave", genre: "retro", moods: ["cool", "retro", "sad"], tags: "synthwave 80s retrowave night drive シンセウェーブ 80年代 夜", aim: "マイナーのゆっくりした 8 分のパルスベースと大きなパッド、ハーフタイムのドラム。夜のドライブのような音", name: "&#x1F306; シンセウェーブ", num: 4, den: 4, bpm: 96, key: 9, kmode: "min", progs: ["m1", "m3"], desc: "マイナー・パルスベース・パッド・アルペジオ・ハーフタイム", tracks: [
      ["xm-synbass", "pulseBass", [1, 1], "mid", "シンセベース"], ["xm-cinepad", "padSwell", [1, 1], "mid", "パッド"], ["xm-sparkpluck", "synthArp", [0, 1], "mid", "アルペジオ"],
      ["@drum", "halfTime", [1, 1], "mid", "ドラム"], ["lead", "bellPing", [null, 0], "mid", "リード"]] },
    { id: "edmpop", genre: "retro", moods: ["party", "bright"], tags: "EDM pop build up drop four on the floor EDM ダンス 4つ打ち", aim: "A・B はハーフタイムでためて、サビで 4 つ打ちになる（ビルドアップ）。プラックのスタブと明るいメジャーの進行", name: "&#x1F389; EDM ポップ", num: 4, den: 4, bpm: 126, key: 5, progs: ["p2", "p7"], desc: "ハーフタイム → 4 つ打ち・スタブ・ベース・パッド・ベル", tracks: [
      ["pluck", "danceStab", [0, 2], "mid", "スタブ"], ["bass", "popBass8", [1, 2], "mid", "ベース"], ["@drum", "fourFloor", [1, 2], "mid", "ドラム", { A: ["halfTime", 0], B: ["halfTime", 1], bridge: ["halfTime", 0] }],
      ["xm-synthbells", "synthArp", [null, 1], "mid", "ベル"], ["spad", "padSwell", [0, 0], "mid", "パッド"]] },
    { id: "ambient", genre: "retro", moods: ["calm"], tags: "ambient pad drone chill relax アンビエント 静か ヒーリング", aim: "ドラムとベースなし。パッドのロングトーンとチャイム・ハープの粒だけ。テンポ感を出さず、空間を残す", name: "&#x1F32B;&#xFE0F; アンビエント", num: 4, den: 4, bpm: 70, key: 4, progs: ["p3", "p9"], desc: "パッド・チャイム・ハープ（ドラム・ベースなし）", tracks: [
      ["xm-winterpad", "padSwell", [0, 1], "mid", "パッド"], ["xm-cinepad", "stringsLong", [0, 0], "low", "低いパッド"], ["xm-chimes", "bellPing", [0, 0], "mid", "チャイム"], ["xm-harp", "harpFlow", [null, 0], "mid", "ハープ"]] },
    { id: "retroballad", genre: "retro", moods: ["retro", "sad"], tags: "retro ballad 80s electric piano バラード レトロ エレピ 80年代", aim: "エレピのバラード伴奏とシンセのパッド、シンセのベース。オンコードの進行でゆっくり下る。サビでチャイム", name: "&#x1F4FC; レトロバラード", num: 4, den: 4, bpm: 74, key: 10, progs: ["p9", "p8"], desc: "エレピ・シンセパッド・シンセベース・ドラム・チャイム", tracks: [
      ["xm-ep", "balladPiano", [0, 1], "mid", "エレピ"], ["spad", "stringsLong", [0, 1], "mid", "パッド"], ["bass", "balladBass", [0, 1], "mid", "ベース"],
      ["@drum", "ballad", [0, 1], "mid", "ドラム"], ["xm-chimes", "bellPing", [null, 0], "mid", "チャイム"]] },
    // ===== v2.82 §345 A8-1 =====
    { id: "xuke", genre: "xmas", moods: ["warm", "bright"], rec: 1, tags: "Christmas ukulele strum クリスマス ウクレレ 弾き語り", aim: "ウクレレのストローク（ダウン・ダウンアップ・アップダウンアップ）が主役の軽いクリスマス。ウッドベースとスレイベル、サビでグロッケンが入る。弾き語りの伴奏に近い", name: "&#x1FA95; ウクレレ・クリスマス", num: 4, den: 4, bpm: 108, key: 0, progs: ["p1", "p2"], desc: "ウクレレのストローク・ウッドベース・スレイベル・グロッケン", tracks: [
      ["xm-uke", "ukeStrum", [0, 1], "mid", "ウクレレ"], ["xm-upbass", "bassRoot5", [0, 1], "mid", "ベース"], ["xm-sleigh", "sleigh8", [0, 1], "mid", "スレイベル"], ["xm-glock", "bellObb", [null, 0], "mid", "グロッケン"]] },
    { id: "xbossa", genre: "xmas", moods: ["cool", "warm"], rec: 1, tags: "Christmas bossa nova guitar クリスマス ボサノヴァ おしゃれ", aim: "ナイロンギターのシンコペーションの和音とボサノヴァのベース、リムのクラーベ。サビでフルートの対旋律。Imaj7–vi7–ii7–V7 の回る進行", name: "&#x1F379; ボサノヴァ・クリスマス", num: 4, den: 4, bpm: 128, key: 5, progs: ["p8", "p4"], desc: "ボサノヴァのギター・ベース・リズム・フルート・ビブラフォン", tracks: [
      ["xm-nylon", "bossaComp", [1, 1], "mid", "ギター"], ["xm-upbass", "bossaBass", [1, 1], "mid", "ベース"], ["@drum", "bossaDrums", [1, 2], "mid", "リズム"], ["xm-flute", "counterLine", [null, 0], "high", "フルート"], ["xm-vibes", "bellObb", [0, 0], "low", "ビブラフォン"]] },
    { id: "xchurch", genre: "xmas", moods: ["grand", "calm"], rec: 1, tags: "Christmas church bells organ choir クリスマス 教会 鐘 オルガン 聖歌", aim: "3 拍子。教会のオルガンののばす和音に、スケールを下る鐘の連打。サビでコーラスが重なる。トレモロの弦で厚みを出す", name: "&#x1F514; 鐘とオルガンのクリスマス", num: 3, den: 4, bpm: 96, key: 7, progs: ["p3", "p1"], desc: "3/4・オルガン・鐘の連打・コーラス・トレモロの弦・ベース", tracks: [
      ["xm-church", "organHold", [0, 1], "mid", "オルガン"], ["xm-chimes", "bellPeal", [0, 1], "mid", "鐘"], ["xm-choir", "padSwell", [null, 1], "mid", "コーラス"], ["xm-tremstr", "stringsLong", [0, 1], "low", "トレモロの弦"], ["xm-upbass", "waltzBass", [0, 0], "mid", "ベース"]] },
    { id: "xfolk", genre: "xmas", moods: ["warm", "calm"], rec: 1, tags: "Christmas folk travis picking fiddle クリスマス フォーク バイオリン", aim: "スチールギターのトラヴィス奏法（親指が根音と 5 度を交互に）とブラシ。サビでバイオリンの対旋律とスレイベル。素朴な弾き語り向け", name: "&#x1F9E3; フォーク・クリスマス", num: 4, den: 4, bpm: 100, key: 2, progs: ["p1", "p2"], desc: "トラヴィス奏法・バイオリン・ベース・ブラシ・スレイベル", tracks: [
      ["xm-steel", "travis", [1, 1], "mid", "ギター"], ["xm-violin", "counterLine", [null, 0], "high", "バイオリン"], ["xm-upbass", "bassRoot5", [0, 1], "mid", "ベース"], ["xm-brush", "brush", [0, 1], "mid", "ブラシ"], ["xm-sleigh", "sleigh8", [null, 0], "mid", "スレイベル"]] },
    { id: "xboogie", genre: "xmas", moods: ["party", "bright"], rec: 1, tags: "Christmas boogie shuffle swing クリスマス ブギ シャッフル ロックンロール", aim: "3 連のハイハットのシャッフルとウォーキングベースで跳ねる。ピアノの和音の刻み、サビでブラスのキメとスレイベルのシャッフル", name: "&#x1F385; ブギ・クリスマス", num: 4, den: 4, bpm: 140, key: 7, progs: ["p3", "p5"], desc: "シャッフルのドラム・ウォーキングベース・ピアノの刻み・ブラス・スレイベル", tracks: [
      ["xm-warmpiano", "pianoBlock", [1, 2], "mid", "ピアノ"], ["xm-upbass", "walking", [1, 1], "mid", "ベース"], ["@drum", "shuffleDrum", [1, 2], "mid", "ドラム"], ["xm-softbrass", "brassStabs", [null, 1], "mid", "ブラス"], ["xm-sleigh", "sleighShuffle", [null, 1], "mid", "スレイベル"]] },
    { id: "xmusicbox", genre: "xmas", moods: ["calm", "bright"], rec: 1, tags: "Christmas music box waltz pizzicato クリスマス オルゴール ワルツ ピチカート", aim: "3 拍子のオルゴールの分散和音とピチカート。サビでチェレスタの鐘の連打と弦が入る。🌙 子守歌（6/8）より軽く、🎻 オーケストラのワルツより小さな音", name: "&#x1F381; オルゴールのワルツ", num: 3, den: 4, bpm: 100, key: 3, progs: ["p1", "p3"], desc: "3/4・オルゴール・ピチカート・チェレスタ・弦", tracks: [
      ["xm-musicbox", "lullabyArp", [1, 2], "mid", "オルゴール"], ["xm-pizz", "pizz", [0, 1], "mid", "ピチカート"], ["xm-celesta", "bellPeal", [null, 0], "mid", "チェレスタ"], ["xm-strings", "stringsLong", [null, 0], "mid", "ストリングス"]] },
    { id: "ukepop", genre: "pop", moods: ["bright", "party"], tags: "ukulele pop happy ウクレレ ポップ 明るい", aim: "ウクレレの 8 分のストロークとフィンガーベース・8 ビート。サビで木琴のかざり。明るく弾む", name: "&#x1F33A; ウクレレ・ポップ", num: 4, den: 4, bpm: 120, key: 7, progs: ["p2", "p6"], desc: "ウクレレのストローク・ベース・ドラム・木琴", tracks: [
      ["xm-uke", "ukeStrum", [1, 2], "mid", "ウクレレ"], ["xm-fingerbass", "popBass8", [0, 1], "mid", "ベース"], ["@drum", "pop8", [0, 1], "mid", "ドラム"], ["xm-xylo", "bellObb", [null, 0], "mid", "木琴"]] },
    { id: "ukeballad", genre: "pop", moods: ["calm", "sad"], tags: "ukulele ballad slow ウクレレ バラード 弾き語り しっとり", aim: "ウクレレの 4 分の刻みだけで歌を支える。サビでチェロの対旋律とベース・チャイム。オンコードで下るコード", name: "&#x1F319; ウクレレ・バラード", num: 4, den: 4, bpm: 72, key: 5, progs: ["p9", "p6"], desc: "ウクレレ（4 分）・チェロ・ベース・チャイム", tracks: [
      ["xm-uke", "ukeStrum", [0, 0], "mid", "ウクレレ"], ["xm-cello", "counterLine", [null, 0], "low", "チェロ"], ["xm-upbass", "balladBass", [null, 0], "mid", "ベース"], ["xm-chimes", "bellPing", [null, 0], "mid", "チャイム"]] },
    { id: "folk", genre: "pop", moods: ["warm", "calm"], tags: "folk travis picking fiddle tambourine フォーク トラヴィス バイオリン", aim: "トラヴィス奏法のギターが休まず刻み、バイオリンの対旋律が歌の合間をつなぐ。サビでタンバリン", name: "&#x1F33E; フォーク", num: 4, den: 4, bpm: 104, key: 7, progs: ["p3", "p1"], desc: "トラヴィス奏法・バイオリン・ベース・タンバリン", tracks: [
      ["xm-steel", "travis", [1, 2], "mid", "ギター"], ["xm-violin", "counterLine", [0, 1], "high", "バイオリン"], ["xm-upbass", "bassRoot5", [0, 1], "mid", "ベース"], ["@drum", "tamb16", [null, 0], "mid", "タンバリン"]] },
    { id: "pianoballad", genre: "pop", moods: ["sad", "calm"], tags: "piano ballad block chords strings ピアノ バラード 弾き語り", aim: "ピアノの 4 分の和音（左手はオクターブ）が中心。チェロの対旋律と、サビで弦のロングトーン・ハーフタイムのドラム。🕯️ 聖夜のバラードより重く、ベルを使わない", name: "&#x1F3B9; ピアノバラード", num: 4, den: 4, bpm: 66, key: 4, progs: ["p9", "p6"], desc: "ピアノの和音・チェロ・弦・ベース・ドラム", tracks: [
      ["xm-warmpiano", "pianoBlock", [0, 1], "mid", "ピアノ"], ["xm-cello", "counterLine", [0, 1], "low", "チェロ"], ["xm-strings", "stringsLong", [null, 1], "mid", "ストリングス"], ["xm-upbass", "balladBass", [0, 1], "mid", "ベース"], ["@drum", "halfTime", [null, 0], "mid", "ドラム"]] },
    { id: "gospel", genre: "pop", moods: ["warm", "party"], tags: "gospel shuffle organ choir ゴスペル シャッフル オルガン", aim: "シャッフルのドラムとウォーキングのベース、オルガンの裏打ちとピアノの刻み。コーラスが全体を包む。⛪ ゴスペル風クリスマス（バラード）より速く跳ねる", name: "&#x1F64C; ゴスペル・シャッフル", num: 4, den: 4, bpm: 108, key: 8, progs: ["p9", "p3"], desc: "オルガン・コーラス・ピアノ・ウォーキングベース・シャッフル", tracks: [
      ["xm-softorgan", "organChop", [1, 2], "mid", "オルガン"], ["xm-choir", "padSwell", [0, 1], "mid", "コーラス"], ["xm-warmpiano", "pianoBlock", [0, 1], "mid", "ピアノ"], ["xm-fingerbass", "walking", [1, 1], "mid", "ベース"], ["@drum", "shuffleDrum", [1, 2], "mid", "ドラム"]] },
    { id: "kawaii", genre: "pop", moods: ["bright", "party"], tags: "kawaii J-POP xylophone glockenspiel かわいい カワイイ アイドル 木琴", aim: "木琴とグロッケンの細かいかざりが主役の明るい J-POP。エレピの 8 分・シンコペーションのベース・8 ビート", name: "&#x1F36C; カワイイ J-POP", num: 4, den: 4, bpm: 144, key: 5, progs: ["p2", "p6"], desc: "木琴・グロッケン・エレピ・ベース・ドラム", tracks: [
      ["xm-xylo", "bellObb", [1, 2], "mid", "木琴"], ["xm-glock", "synthArp", [null, 1], "mid", "グロッケン"], ["xm-ep", "popPiano8", [0, 1], "mid", "エレピ"], ["xm-fingerbass", "syncBass", [0, 1], "mid", "ベース"], ["@drum", "pop8", [1, 2], "mid", "ドラム"]] },
    { id: "bossa", genre: "jazz", moods: ["cool", "sad"], tags: "bossa nova minor guitar flute ボサノヴァ マイナー ギター", aim: "マイナーのボサノヴァ。ジャズギターの和音とフィンガーベース、クラーベ。サビでオーボエの対旋律。🍹 ボサノヴァ・クリスマス（ナイロンギター・フルート・ビブラフォン）より影のある響き", name: "&#x1F378; ボサノヴァ", num: 4, den: 4, bpm: 132, key: 2, kmode: "min", progs: ["m4", "m3"], desc: "マイナー・ジャズギター・ベース・リズム・オーボエ", tracks: [
      ["xm-jazzgtr", "bossaComp", [1, 2], "mid", "ジャズギター"], ["xm-fingerbass", "bossaBass", [1, 1], "mid", "ベース"], ["@drum", "bossaDrums", [1, 1], "mid", "リズム"], ["xm-oboe", "counterLine", [null, 0], "mid", "オーボエ"]] },
    { id: "bigband", genre: "jazz", moods: ["party", "cool"], tags: "big band swing trumpet brass ビッグバンド スイング トランペット", aim: "トランペットのキメとブラスのハーモニーが主役。ピアノは 4 分の和音、ウォーキングベース・ライドのスイング。ii–V–I の進行。サビでキメが増える（🎺 クリスマス・スイングはピアノのコンピング・ギター・スレイベル）", name: "&#x1F3BA; ビッグバンド・スイング", num: 4, den: 4, bpm: 176, key: 10, progs: ["p4", "p8"], desc: "トランペット・ブラス・ピアノ・ベース・ドラム", tracks: [
      ["xm-trumpet", "brassStabs", [1, 2], "mid", "トランペット"], ["xm-softbrass", "hornPad", [0, 1], "mid", "ブラス"], ["xm-jazzpiano", "pianoBlock", [0, 1], "mid", "ピアノ"], ["xm-upbass", "walking", [1, 2], "mid", "ベース"], ["xm-brush", "swing", [1, 2], "mid", "ドラム"]] },
    { id: "house", genre: "retro", moods: ["party", "cool"], tags: "house dance offbeat bass four on the floor ハウス ダンス クラブ", aim: "マイナーの 4 つ打ちに、裏打ちのシンセベースと拍ごとにふくらむパッド。サビでプラックのスタブとベル", name: "&#x1F3E0; ハウス", num: 4, den: 4, bpm: 124, key: 9, kmode: "min", progs: ["m3", "m1"], desc: "マイナー・裏打ちのベース・ふくらむパッド・4 つ打ち・スタブ", tracks: [
      ["xm-synbass", "offbeatBass", [1, 2], "mid", "ベース"], ["xm-winterpad", "pumpPad", [1, 1], "mid", "パッド"], ["pluck", "danceStab", [null, 1], "mid", "スタブ"], ["@drum", "fourFloor", [1, 2], "mid", "ドラム"], ["xm-synthbells", "bellObb", [null, 0], "mid", "ベル"]] },
    { id: "rpgtown", genre: "retro", moods: ["retro", "warm"], tags: "RPG town game music 16bit 3/4 ゲーム 町 RPG", aim: "3 拍子の昔の RPG の町の曲のような編成。マリンバのかざり・ピチカート・フルートの対旋律・ワルツのベース", name: "&#x1F3D8;&#xFE0F; RPG の町", num: 3, den: 4, bpm: 120, key: 0, progs: ["p3", "p1"], desc: "3/4・マリンバ・ピチカート・フルート・オーボエ・ベース", tracks: [
      ["xm-marimba", "bellObb", [1, 1], "low", "マリンバ"], ["xm-pizz", "pizz", [1, 1], "mid", "ピチカート"], ["xm-flute", "counterLine", [0, 1], "high", "フルート"], ["xm-oboe", "bellPing", [null, 0], "low", "オーボエ"], ["xm-upbass", "waltzBass", [0, 1], "mid", "ベース"]] },
    // ===== v2.83 §345 A8-2 =====
    { id: "xreggae", genre: "xmas", moods: ["warm", "party"], rec: 1, tags: "Christmas reggae offbeat クリスマス レゲエ 裏打ち", aim: "クリーンのエレキの裏打ち（2・4 拍の裏）と、3 拍目にスネアのハーフタイム。ベースは根音と 5 度でゆったり。サビでスレイベルとオルガンの裏打ち", name: "&#x1F334; レゲエ・クリスマス", num: 4, den: 4, bpm: 84, key: 7, progs: ["p2", "p1"], desc: "裏打ちのギター・オルガン・ベース・ハーフタイム・スレイベル", tracks: [
      ["xm-cleangtr", "reggaeSkank", [1, 1], "mid", "ギター"], ["xm-softorgan", "organChop", [null, 1], "mid", "オルガン"], ["xm-fingerbass", "bassRoot5", [0, 1], "mid", "ベース"], ["@drum", "halfTime", [0, 1], "mid", "ドラム"], ["xm-sleigh", "sleigh8", [null, 0], "mid", "スレイベル"]] },
    { id: "xcelt", genre: "xmas", moods: ["warm", "grand"], rec: 1, tags: "Christmas celtic jig 6/8 fiddle harp クリスマス ケルト アイリッシュ バイオリン ハープ", aim: "6/8 のジグ。バイオリンのドローン（根音と 5 度）と太鼓、ハープの分散和音。サビでフルートの対旋律とスレイベル", name: "&#x2618;&#xFE0F; ケルト・クリスマス", num: 6, den: 8, bpm: 112, key: 2, progs: ["p3", "p1"], desc: "6/8・バイオリンのドローン・太鼓・ハープ・フルート・スレイベル", tracks: [
      ["xm-violin", "drone", [0, 1], "mid", "バイオリン"], ["@drum", "jigDrum", [1, 2], "mid", "太鼓"], ["xm-harp", "harpArp", [1, 1], "mid", "ハープ"], ["xm-flute", "counterLine", [null, 0], "high", "フルート"], ["xm-upbass", "balladBass", [0, 0], "mid", "ベース"], ["xm-sleigh", "sleigh68", [null, 0], "mid", "スレイベル"]] },
    { id: "xmarch", genre: "xmas", moods: ["bright", "grand"], rec: 1, tags: "Christmas march parade snare brass クリスマス マーチ パレード 行進 ブラス", aim: "小太鼓の刻みとロールで行進する。ブラスのハーモニー・トランペットのキメ・グロッケン。サビでスレイベル", name: "&#x1F941; マーチ・クリスマス", num: 4, den: 4, bpm: 116, key: 10, progs: ["p3", "p1"], desc: "小太鼓・ブラス・トランペット・グロッケン・ベース・スレイベル", tracks: [
      ["@drum", "marchSnare", [1, 2], "mid", "小太鼓"], ["xm-softbrass", "hornPad", [0, 1], "mid", "ブラス"], ["xm-trumpet", "brassStabs", [null, 1], "mid", "トランペット"], ["xm-glock", "bellObb", [0, 1], "mid", "グロッケン"], ["xm-upbass", "bassRoot5", [0, 1], "mid", "ベース"], ["xm-sleigh", "sleigh8", [null, 1], "mid", "スレイベル"]] },
    { id: "xdisco", genre: "xmas", moods: ["party", "bright"], rec: 1, tags: "Christmas disco funk four on the floor クリスマス ディスコ ファンク", aim: "4 つ打ちとオクターブのディスコのベース、16 分のカッティング。サビで弦のスタブ（3-3-2）とスレイベル", name: "&#x1FAA9; ディスコ・クリスマス", num: 4, den: 4, bpm: 118, key: 5, progs: ["p8", "p2"], desc: "4 つ打ち・ディスコのベース・カッティング・弦のスタブ・スレイベル", tracks: [
      ["xm-fingerbass", "discoBass", [1, 2], "mid", "ベース"], ["xm-cleangtr", "funkCut", [1, 1], "mid", "ギター"], ["@drum", "fourFloor", [1, 2], "mid", "ドラム"], ["xm-strings", "danceStab", [null, 1], "mid", "弦のスタブ"], ["xm-sleigh", "sleigh16", [0, 1], "mid", "スレイベル"]] },
    { id: "xrnb", genre: "xmas", moods: ["cool", "warm"], rec: 1, tags: "Christmas R&B soul ballad electric piano クリスマス R&B ソウル エレピ", aim: "9th をふくむエレピの和音（ネオソウル）とハーフタイムのドラム、シンセベースののばし。サビでコーラスとチャイム", name: "&#x1F56F;&#xFE0F; R&B クリスマス", num: 4, den: 4, bpm: 76, key: 3, progs: ["p8", "p9"], desc: "ネオソウルのエレピ・シンセベース・ハーフタイム・コーラス・チャイム", tracks: [
      ["xm-ep", "neoSoul", [1, 1], "mid", "エレピ"], ["xm-synbass", "balladBass", [0, 1], "mid", "ベース"], ["@drum", "halfTime", [0, 1], "mid", "ドラム"], ["xm-choir", "padSwell", [null, 0], "mid", "コーラス"], ["xm-chimes", "bellPing", [null, 0], "mid", "チャイム"]] },
    { id: "xpianostr", genre: "xmas", moods: ["calm", "grand"], rec: 1, tags: "Christmas piano strings harp ballad クリスマス ピアノ 弦 ハープ バラード", aim: "ドラムなし。ピアノののばす和音とハープの流れ、弦のロングトーン、チェレスタの鐘。🕯️ 聖夜のバラード（ドラム・パッド）より静かでクラシカル", name: "&#x1F3B9; ピアノと弦のクリスマス", num: 4, den: 4, bpm: 68, key: 5, progs: ["p9", "p1"], desc: "ピアノ・ハープ・弦・チェレスタ・ベース（ドラムなし）", tracks: [
      ["xm-warmpiano", "pianoBlock", [0, 0], "mid", "ピアノ"], ["xm-harp", "harpFlow", [0, 1], "mid", "ハープ"], ["xm-strings", "stringsLong", [0, 1], "mid", "ストリングス"], ["xm-celesta", "bellPeal", [null, 0], "mid", "チェレスタ"], ["xm-upbass", "balladBass", [0, 0], "mid", "ベース"]] },
    { id: "funk", genre: "pop", moods: ["party", "cool"], tags: "funk cutting guitar brass ファンク カッティング ブラス", aim: "16 分のカッティングとシンコペーションのベースで跳ねる。サビでブラスのキメ。🌃 シティポップより硬く、エレピなし", name: "&#x1F57A; ファンク", num: 4, den: 4, bpm: 104, key: 4, kmode: "min", progs: ["m3", "m1"], desc: "マイナー・カッティング・シンコペーションのベース・ブラス・ドラム", tracks: [
      ["xm-cleangtr", "funkCut", [1, 2], "mid", "ギター"], ["xm-fingerbass", "syncBass", [1, 2], "mid", "ベース"], ["xm-trumpet", "brassStabs", [null, 1], "mid", "トランペット"], ["@drum", "pop8", [1, 2], "mid", "ドラム"]] },
    { id: "disco", genre: "pop", moods: ["party", "bright", "retro"], tags: "disco 70s 80s four on the floor strings ディスコ 70年代 4つ打ち", aim: "4 つ打ちとシンセベースのオクターブ、高い弦の 2 分音符の線とピアノの刻み。サビでカッティング（🪩 ディスコ・クリスマスは弦のスタブ・スレイベル）", name: "&#x1FA69; ディスコ", num: 4, den: 4, bpm: 120, key: 9, progs: ["p6", "p8"], desc: "4 つ打ち・シンセベース・高い弦・ピアノ・ギター", tracks: [
      ["xm-synbass", "discoBass", [1, 2], "mid", "ベース"], ["xm-strings", "stringsHalf", [0, 1], "high", "ストリングス"], ["xm-warmpiano", "pianoBlock", [1, 2], "mid", "ピアノ"], ["xm-cleangtr", "funkCut", [null, 1], "mid", "ギター"], ["@drum", "fourFloor", [1, 2], "mid", "ドラム"]] },
    { id: "rnb", genre: "pop", moods: ["cool", "sad"], tags: "R&B neo soul ballad electric piano R&B ネオソウル バラード エレピ", aim: "マイナーのネオソウル。9th をふくむエレピの和音・トラップのハイハット・シンセベースののばし", name: "&#x1F319; R&B バラード", num: 4, den: 4, bpm: 70, key: 1, kmode: "min", progs: ["m4", "m3"], desc: "マイナー・ネオソウルのエレピ・トラップのリズム・シンセベース", tracks: [
      ["xm-ep", "neoSoul", [1, 2], "mid", "エレピ"], ["@drum", "trapHat", [0, 1], "mid", "ドラム"], ["xm-synbass", "balladBass", [0, 1], "mid", "ベース"], ["xm-winterpad", "padSwell", [null, 0], "mid", "パッド"]] },
    { id: "reggae", genre: "pop", moods: ["warm", "cool"], tags: "reggae offbeat one drop レゲエ 裏打ち", aim: "ギターとオルガンの裏打ち・3 拍目のスネア（ハーフタイム）・ボサノヴァのような前のめりのベース。🌴 レゲエ・クリスマスよりベースが動き、ベルなし", name: "&#x1F334; レゲエ", num: 4, den: 4, bpm: 76, key: 0, progs: ["p7", "p6"], desc: "裏打ちのギター・オルガン・ベース・ハーフタイム", tracks: [
      ["xm-cleangtr", "reggaeSkank", [1, 2], "mid", "ギター"], ["xm-softorgan", "organChop", [1, 1], "mid", "オルガン"], ["xm-upbass", "bossaBass", [1, 1], "mid", "ベース"], ["@drum", "halfTime", [1, 1], "mid", "ドラム"]] },
    { id: "brassband", genre: "jazz", moods: ["bright", "grand"], tags: "brass band march wind ensemble 吹奏楽 マーチ ブラスバンド", aim: "吹奏楽のマーチ。小太鼓とバスドラム、ブラスのハーモニー、トランペットの対旋律、フルートのかざり、サビで木琴の鐘（🥁 マーチ・クリスマスはトランペットのキメ・グロッケン・スレイベル）", name: "&#x1F3BA; 吹奏楽マーチ", num: 4, den: 4, bpm: 120, key: 3, progs: ["p3", "p5"], desc: "小太鼓・ブラス・トランペットの対旋律・フルート・木琴・低音", tracks: [
      ["@drum", "marchSnare", [1, 2], "mid", "打楽器"], ["xm-softbrass", "hornPad", [1, 1], "mid", "ブラス"], ["xm-trumpet", "counterLine", [0, 1], "high", "トランペット"], ["xm-flute", "bellObb", [0, 1], "low", "フルート"], ["xm-xylo", "bellPeal", [null, 1], "mid", "木琴"], ["xm-cello", "bassRoot5", [1, 1], "mid", "低音"]] },
    { id: "epic", genre: "jazz", moods: ["grand"], tags: "epic trailer action tremolo strings 壮大 映画 アクション トレモロ", aim: "マイナー。トレモロの弦の刻みと小太鼓のロールで緊張を作り、サビでホルンとコーラスが大きく重なる。🎞️ 映画音楽風（ピチカート）より激しい", name: "&#x2694;&#xFE0F; 壮大なアクション", num: 4, den: 4, bpm: 140, key: 2, kmode: "min", progs: ["m1", "m3"], desc: "マイナー・トレモロの弦・小太鼓・ホルン・コーラス・ベース", tracks: [
      ["xm-tremstr", "stringsHalf", [1, 2], "mid", "トレモロの弦"], ["@drum", "marchSnare", [1, 2], "mid", "打楽器"], ["xm-horn", "hornPad", [null, 1], "mid", "ホルン"], ["xm-choir", "padSwell", [null, 1], "mid", "コーラス"], ["xm-cello", "bassRoot5", [1, 1], "mid", "チェロ"]] },
    { id: "quartet", genre: "jazz", moods: ["calm", "warm"], tags: "string quartet classical violin cello 弦楽四重奏 クラシック バイオリン チェロ", aim: "弦楽四重奏のような 4 本。バイオリンの対旋律、弦の 2 分音符、チェロの低音、ピチカート。ドラムなし", name: "&#x1F3BB; 弦楽四重奏", num: 4, den: 4, bpm: 88, key: 7, progs: ["p1", "p9"], desc: "バイオリン・弦・チェロ・ピチカート（ドラムなし）", tracks: [
      ["xm-violin", "counterLine", [0, 1], "high", "バイオリン"], ["xm-strings", "stringsHalf", [0, 1], "mid", "ビオラ風"], ["xm-cello", "balladBass", [0, 1], "mid", "チェロ"], ["xm-pizz", "pizz", [null, 0], "mid", "ピチカート"]] },
    { id: "trap", genre: "retro", moods: ["cool", "party"], tags: "trap future bass EDM hi-hat トラップ フューチャーベース EDM", aim: "マイナー。細かいハイハットと 3 拍目のクラップ、拍ごとにふくらむパッド、シンセベースののばし、サビでプラックのスタブ", name: "&#x1F4A0; トラップ・フューチャーベース", num: 4, den: 4, bpm: 140, key: 6, kmode: "min", progs: ["m3", "m1"], desc: "マイナー・トラップのリズム・ふくらむパッド・シンセベース・スタブ", tracks: [
      ["@drum", "trapHat", [1, 2], "mid", "ドラム"], ["xm-winterpad", "pumpPad", [1, 2], "mid", "パッド"], ["xm-synbass", "balladBass", [1, 1], "mid", "ベース"], ["pluck", "danceStab", [null, 1], "mid", "スタブ"]] },
    { id: "chipmarch", genre: "retro", moods: ["retro", "bright"], tags: "8bit march game fanfare 8bit マーチ ゲーム ファンファーレ", aim: "四角い波の 8bit で行進する。小太鼓の刻みとオクターブのベース、ベルのかざり、サビで 8bit のブラス", name: "&#x1F3C1; 8bit マーチ", num: 4, den: 4, bpm: 132, key: 0, mel: "xm-retrolead", progs: ["p3", "p1"], desc: "8bit のベース・小太鼓・ベル・8bit のブラス", tracks: [
      ["chip", "chipBass", [1, 1], "mid", "ベース"], ["@drum", "marchSnare", [1, 2], "mid", "小太鼓"], ["xm-8bitbells", "bellObb", [0, 1], "mid", "ベル", { drop: 1 }], ["chip", "brassStabs", [null, 1], "mid", "8bit ブラス"]] },
    { id: "synthpop", genre: "retro", moods: ["retro", "party"], tags: "synth pop 80s new wave シンセポップ 80年代 ニューウェーブ", aim: "80 年代のシンセポップ。プラックのカッティング、アシッドのオクターブのベース、シンセのアルペジオ、柔らかいパッド・8 ビート", name: "&#x1F4FA; シンセポップ", num: 4, den: 4, bpm: 124, key: 4, progs: ["p6", "p2"], desc: "プラックのカッティング・アシッドのベース・アルペジオ・パッド・ドラム", tracks: [
      ["pluck", "funkCut", [1, 1], "mid", "プラック"], ["acid", "discoBass", [1, 2], "mid", "ベース"], ["xm-synthbells", "synthArp", [null, 1], "mid", "アルペジオ"], ["spad", "padSwell", [0, 1], "mid", "パッド"], ["@drum", "pop8", [1, 2], "mid", "ドラム"]] }
  ];
  // セクションの型: [名前, 色（DAW のセクションの色）, 強さの倍率, 短い名前]
  var SECT = {
    intro: ["イントロ", "purple", 0.85, "イ"], A: ["Aメロ", "blue", 0.92, "A"], B: ["Bメロ", "green", 0.98, "B"], chorus: ["サビ", "red", 1.12, "サ"],
    inter: ["間奏", "teal", 1.0, "間"], bridge: ["ブリッジ", "yellow", 0.95, "ブ"], last: ["ラストサビ", "pink", 1.18, "ラ"], outro: ["アウトロ", "orange", 0.88, "ア"],
    solo: ["ソロ", "teal", 1.05, "ソ"], drop: ["落ちサビ", "blue", 0.8, "落"] // v2.81 §345 A7
  };
  var SECT_ORDER = ["intro", "A", "B", "chorus", "inter", "solo", "bridge", "drop", "last", "outro"];
  // 型ごとのはじめの設定: rise ＝ 強さの倍率をはじめ→おわりへ直線で・acc ＝ 小節の頭の強さの倍率・fill: false ＝ ドラムのフィルなし・end ＝ 最後の小節は I の和音をのばして終わる・up ＝ 音域を 1 段上げる種類
  var SECT_DEF = { intro: { fill: false }, B: { rise: [0.9, 1.06] }, bridge: { fill: false }, last: { acc: 1.06, up: ["bell"] }, outro: { rise: [1, 0.8], end: true, fill: false }, drop: { fill: false } };
  // 構成（小節は 4 の倍数・コード進行の 4 小節がそろう）
  var FORMS = [
    ["std", "標準", [["A", 8], ["chorus", 8]]],
    ["short", "短い曲", [["intro", 4], ["A", 8], ["B", 8], ["chorus", 8], ["outro", 4]]],
    ["full", "フル", [["intro", 4], ["A", 8], ["B", 4], ["chorus", 8], ["inter", 4], ["A", 8], ["last", 8], ["outro", 4]]],
    ["long", "長い曲", [["intro", 4], ["A", 8], ["B", 8], ["chorus", 8], ["inter", 4], ["A", 8], ["B", 8], ["bridge", 4], ["last", 8], ["outro", 4]]],
    // v2.81 §345 A7: 3 つ目 ＝ セクションの設定（dd ＝ 密度を何段上げるか・2 番を 1 番のコピーにしない）。いままでの 4 つには付けない
    ["long96", "ロング", [["intro", 8], ["A", 8], ["B", 8], ["chorus", 8], ["inter", 8], ["A", 8, { dd: 1 }], ["B", 8, { dd: 1 }], ["chorus", 8, { dd: 1 }], ["solo", 8], ["drop", 8], ["last", 8, { dd: 1 }], ["outro", 8]]],
    ["full128", "フルロング", [["intro", 8], ["A", 16], ["B", 8], ["chorus", 16], ["inter", 8], ["A", 8, { dd: 1 }], ["B", 8, { dd: 1 }], ["chorus", 16, { dd: 1 }], ["bridge", 8], ["solo", 8], ["drop", 8], ["last", 8, { dd: 1 }], ["outro", 8]]]
  ];
  var SECS = [["Aメロ", 8, "blue", 0.92], ["サビ", 8, "red", 1.12]]; // v2.72 の形（標準の構成と同じ・読み取り口のため残す）
  function tpl(id) { for (var i = 0; i < TPLS.length; i++) { if (TPLS[i].id === id) { return TPLS[i]; } } return null; }
  function formById(id) { for (var i = 0; i < FORMS.length; i++) { if (FORMS[i][0] === id) { return FORMS[i]; } } return FORMS[0]; }
  function formBars(id) { var F = formById(id)[2], n = 0, i; for (i = 0; i < F.length; i++) { n += F[i][1]; } return n; }
  // 構成のセクション（設定をまとめる）→ [{ t, bars, name, color, e, rise, acc, fill, end, up }]
  function formOf(T, id) {
    var F = formById(id)[2], out = [], seen = {}, i, k;
    for (i = 0; i < F.length; i++) {
      var t = F[i][0], S = SECT[t], x = { t: t, bars: F[i][1], name: S[0] + (seen[t] ? " " + (seen[t] + 1) : ""), color: S[1], e: S[2] }, d = SECT_DEF[t] || {}, o = (T && T.sec && T.sec[t]) || {};
      seen[t] = (seen[t] || 0) + 1;
      for (k in d) { if (d.hasOwnProperty(k)) { x[k] = d[k]; } }
      for (k in o) { if (o.hasOwnProperty(k)) { x[k] = o[k]; } }
      if (F[i][2]) { for (k in F[i][2]) { if (F[i][2].hasOwnProperty(k)) { x[k] = F[i][2][k]; } } }
      out.push(x);
    }
    return out;
  }
  function catOf(id) { var P = pat(id); return P ? P.cat : "keys"; }
  // セクションの型ごとの「鳴らすか・密度・パターン」→ null（鳴らさない）か { pat, d }
  function partFor(tr, t, T) {
    var a = tr[2][0], c = tr[2][1], cat = catOf(tr[1]), any = a !== null ? a : c, sleigh = tr[0] === "xm-sleigh", d;
    if (tr[5] && tr[5].hasOwnProperty(t)) { var o = tr[5][t]; if (o === null) { return null; } return o instanceof Array ? { pat: pat(o[0]) ? o[0] : tr[1], d: clamp(o[1], 0, 2) } : { pat: tr[1], d: clamp(o, 0, 2) }; }
    if (t === "A") { d = a; }
    else if (t === "chorus") { d = c; }
    else if (t === "last") { d = c !== null ? c : a; }
    else if (t === "B") { d = a !== null ? a : (cat === "str" ? Math.max(0, c - 1) : null); }
    else if (t === "inter") { d = cat === "bell" ? (c !== null ? c : a) : (a !== null ? a : (cat === "str" ? c : null)); }
    else if (t === "bridge") { d = cat === "drum" || cat === "bell" ? null : (any === null ? null : Math.max(0, any - 1)); }
    else if (t === "intro") { d = cat === "drum" ? (sleigh && a !== null ? 0 : null) : (cat === "bass" ? null : (any === null ? null : 0)); }
    else if (t === "outro") { d = cat === "drum" ? (sleigh && any !== null ? 0 : null) : (any === null ? null : 0); }
    else if (t === "solo") { d = cat === "keys" ? (a !== null ? a : c) : (c !== null ? c : a); } // v2.81: ソロ ＝ 間奏の楽器にサビのリズム
    else if (t === "drop") { // v2.81: 落ちサビ ＝ ピアノ・弦・パッドだけを 1 段少なく（ベルだけのテンプレートはベルを残す）
      var soft = cat === "keys" || cat === "str" || tr[1] === "padSwell", hasSoft = !T || T.tracks.some(function (x) { var cx = catOf(x[1]); return cx === "keys" || cx === "str" || x[1] === "padSwell"; });
      d = any === null ? null : (soft ? Math.max(0, (c !== null ? c : a) - 1) : (cat === "bell" && !hasSoft ? 0 : null));
    }
    return d === null || d === undefined ? null : { pat: tr[1], d: d };
  }
  function progFor(T, t) {
    if (T.prog && T.prog[t]) { return T.prog[t]; }
    if (t === "A" || t === "outro") { return T.progs[0]; }
    if (t === "B") { return "p6"; }
    if (t === "bridge") { return "p7"; }
    return T.progs[1];
  }
  var RANGE_IDS = ["low", "mid", "high"];
  function rangeUp(r) { var i = RANGE_IDS.indexOf(r); return RANGE_IDS[Math.min(2, (i < 0 ? 1 : i) + 1)]; }
  // セクションの形に整える（強さ・小節の頭・最後の和音）。標準の A メロ・サビは v2.72 と同じ計算
  function shapeSec(r, sec, bt) {
    var notes = r.notes, n = sec.bars * bt, lastBar = (sec.bars - 1) * bt, out = [], i;
    for (i = 0; i < notes.length; i++) {
      var x = notes[i], f = sec.e;
      if (sec.rise) { f = f * (sec.rise[0] + (sec.rise[1] - sec.rise[0]) * x[0] / n); }
      if (sec.acc && x[0] % bt === 0) { f = f * sec.acc; }
      x[3] = r3(clamp(x[3] * f, 0.08, 1));
      if (sec.end && x[0] >= lastBar) {
        if (x[0] > lastBar) { continue; }
        if (!r.drum) { x[1] = n - lastBar; }
      }
      out.push(x);
    }
    r.notes = out;
    return r;
  }
  // 見本（プレビュー）: mode "new" | "add"・bar（足すときの小節・1 から）・form（構成の id）→ { ok, why, rows, tracks, clips, notes, lic, bars, form }
  function tplPlan(p, id, mode, bar, seed, formId, opt) {
    var T = tpl(id), M = DM();
    if (!T) { return { ok: false, why: "テンプレートが見つかりません" }; }
    var meter = mode === "new" ? { num: T.num, den: T.den } : M.meterAt(p, 0);
    if (mode !== "new" && (meter.num !== T.num || meter.den !== T.den)) { return { ok: false, why: "この曲は " + meter.num + "/" + meter.den + " です。「" + plain(T.name) + "」は " + T.num + "/" + T.den + " なので、「新しい曲で作る」を使ってください" }; }
    var key = mode === "new" ? T.key : (Number(p.ext && p.ext.xmKey) >= 0 ? Number(p.ext.xmKey) : T.key);
    var kmode = mode === "new" ? (T.kmode === "min" ? "min" : "maj") : (p.ext && p.ext.xmMode === "min" ? "min" : (p.ext && Number(p.ext.xmKey) >= 0 ? "maj" : (T.kmode === "min" ? "min" : "maj")));
    if (opt && opt.key !== undefined && opt.key !== null && Number(opt.key) >= 0 && Number(opt.key) <= 11) { key = Math.round(Number(opt.key)); }
    if (opt && (opt.kmode === "maj" || opt.kmode === "min")) { kmode = opt.kmode; }
    var fid = formById(formId)[0], form = formOf(T, fid), bt = Math.round(meter.num * PPQ * 4 / meter.den);
    var rows = [], lic = {}, nTr = 0, nCl = 0, nN = 0, total = 0, i, s;
    for (s = 0; s < form.length; s++) { total += form[s].bars; }
    for (i = 0; i < T.tracks.length; i++) {
      var tr = T.tracks[i], cls = [];
      for (s = 0; s < form.length; s++) {
        var sec = form[s], part = partFor(tr, sec.t, T);
        if (!part) { continue; }
        var cust = null; if (sec.end) { cust = {}; cust[sec.bars - 1] = kmode === "min" ? "i" : "I"; }
        var rg = sec.up && sec.up.indexOf(catOf(part.pat)) >= 0 ? rangeUp(tr[3]) : tr[3];
        var go = { pat: part.pat, key: key, prog: progFor(T, sec.t), bars: sec.bars, range: rg, vel: 1, dens: sec.dd ? clamp(part.d + sec.dd, 0, 2) : part.d, seed: (seed || 1) + i * 31 + s * 7 };
        if (cust) { go.custom = cust; }
        if (kmode === "min") { go.mode = "min"; }
        if (sec.fill === false) { go.nofill = 1; }
        var r = generate(go, meter);
        if (!r.ok) { return r; }
        shapeSec(r, sec, bt);
        cls.push({ sec: s, notes: r.notes.length, r: r });
        nN += r.notes.length; nCl++;
      }
      if (!cls.length) { continue; }
      var so = sound(tr[0]); if (so) { lic[so[5].lic] = true; }
      rows.push({ name: tr[4], snd: tr[0], pat: tr[1], clips: cls });
      nTr++;
    }
    var have = mode === "new" ? (T.melody === false ? 0 : 1) : p.tracks.length;
    if (have + nTr > M.MAX_TRACKS) { return { ok: false, why: "トラックは " + M.MAX_TRACKS + " 本までです（いま " + p.tracks.length + " 本・足すのは " + nTr + " 本）" }; }
    var hear = 0; for (s = 0; s < form.length; s++) { if (form[s].t === "chorus" || form[s].t === "last") { hear = s; break; } }
    return { ok: true, T: T, rows: rows, tracks: nTr, clips: nCl, notes: nN, lic: Object.keys(lic), meter: meter, key: key, kmode: kmode, bar: mode === "new" ? 1 : Math.max(1, Math.round(Number(bar) || 1)), mode: mode, bars: total, form: form, formId: fid, hear: hear };
  }
  function secStart(form, k) { var b = 0, j; for (j = 0; j < k; j++) { b += form[j].bars; } return b; }
  // 当てはめる（曲を直す。↶ は呼ぶ側）→ { ok, why, tracks }
  function tplApply(p, plan) {
    var M = DM(), bt = M.barTicks(p), out = [], i, k, b0 = (plan.bar - 1) * bt;
    if (b0 + plan.bars * bt > MAXB * bt) { return { ok: false, why: "曲の長さ（" + MAXB + " 小節）をこえます" }; }
    for (i = 0; i < plan.rows.length; i++) {
      var row = plan.rows[i], t = makeTrack(p, row.snd, row.name);
      if (!t) { return { ok: false, why: "トラックを足せませんでした" }; }
      for (k = 0; k < row.clips.length; k++) {
        var cl = row.clips[k], r = cl.r;
        var notes = JSON.parse(JSON.stringify(r.notes)); if (!r.drum) { fitRange(notes, row.snd); }
        var c = M.newMidiClip(p, t, b0 + secStart(plan.form, cl.sec) * bt, r.len, notes, plan.form[cl.sec].name);
        c.ext.xgen = xgenOf(r.set); stampClip(c, { t: plan.form[cl.sec].t, end: plan.form[cl.sec].end ? 1 : undefined });
      }
      out.push(t);
    }
    putChords(p, planChords(plan, plan.bar - 1), false); // §345 A4: 曲のコード
    if (songKey(p).key === null) { p.ext.xmKey = plan.key; if (plan.kmode === "min") { p.ext.xmMode = "min"; } }
    return { ok: true, tracks: out };
  }
  // 新しい曲（キー・BPM・拍子・セクション・空のメロディのトラック）
  function tplNewProject(plan) {
    var M = DM(), T = plan.T, form = plan.form, p = M.newProject({ name: plain(T.name).substring(0, 30), bpm: T.bpm }), s;
    p.tempo.meters[0].num = T.num; p.tempo.meters[0].den = T.den;
    p.ext.xmKey = plan.key;
    if (plan.kmode === "min") { p.ext.xmMode = "min"; }
    var mel = makeTrack(p, T.mel || (T.id === "chip" ? "xm-retrolead" : "xm-musicbox"), "メロディ（あなたの）");
    if (mel) { mel.ext.icon = "&#x1F3A4;"; var bt = M.barTicks(p); for (s = 0; s < form.length; s++) { M.newMidiClip(p, mel, secStart(form, s) * bt, form[s].bars * bt, [], form[s].name + "（メロディ）"); } }
    var r = tplApply(p, plan);
    if (!r.ok) { return r; }
    for (s = 0; s < form.length; s++) { M.addSection(p, { name: form[s].name, bar: secStart(form, s) + 1, bars: form[s].bars, color: form[s].color }); }
    p.practice = { loopOn: false, loopA: 0, loopB: M.barToTick(p, 4) };
    return { ok: true, project: p };
  }
  // ---------- 音楽の機械的な検査（§345・耳での評価ではない）----------
  // plan を調べる → { ok, problems: [文字], stats }。音域・強さ・クリップの外・同じ高さの重なり・空のセクション・多すぎる／少なすぎる・コードの音（7th・9th をふくむ）・ベースの跳躍（2 オクターブより大きいと問題・13 半音以上は leaps12 に数える）
  function audit(plan) {
    var form = plan.form, bt = Math.round(plan.meter.num * PPQ * 4 / plan.meter.den), probs = [], secN = [], i, k, j;
    var st = { notes: 0, clips: 0, overlaps: 0, outRange: 0, badVel: 0, outClip: 0, maxPerBar: 0, maxPerBarDrum: 0, chordHits: 0, chordAll: 0, leaps: 0, leaps12: 0, maxLeap: 0, bars: plan.bars, perSec: secN };
    for (k = 0; k < form.length; k++) { secN.push(0); }
    for (i = 0; i < plan.rows.length; i++) {
      var row = plan.rows[i], so = sound(row.snd), lo = so && so[5].lo, hi = so && so[5].hi;
      for (k = 0; k < row.clips.length; k++) {
        var cl = row.clips[k], r = cl.r, ns = JSON.parse(JSON.stringify(r.notes)), cat = r.pat.cat, perBar = {};
        if (!r.drum) { fitRange(ns, row.snd); }
        st.clips++; st.notes += ns.length; secN[cl.sec] += ns.length;
        for (j = 0; j < ns.length; j++) {
          var x = ns[j], b = Math.floor(x[0] / bt);
          perBar[b] = (perBar[b] || 0) + 1;
          if (x[2] < 0 || x[2] > 127 || (!r.drum && lo && hi && (x[2] < lo || x[2] > hi))) { st.outRange++; }
          if (!(x[3] >= 0.08 && x[3] <= 1)) { st.badVel++; }
          if (x[0] < 0 || x[0] >= r.len || (!r.drum && x[0] + x[1] > r.len)) { st.outClip++; }
          if (!r.drum && x[0] % bt === 0 && (cat === "keys" || cat === "str" || cat === "bass")) {
            var ch = chordOf(r.set.key, r.chords[b % r.chords.length]);
            var pc = ((x[2] % 12) + 12) % 12, ext = [(ch.root + (ch.ivs[3] !== undefined ? ch.ivs[3] : (SEVENTH[ch.id] || 10))) % 12, (ch.root + 2) % 12];
            st.chordAll++; if (ch.pcs.indexOf(pc) >= 0 || ext.indexOf(pc) >= 0 || pc === ch.bass) { st.chordHits++; }
          }
        }
        for (var bb in perBar) { if (perBar.hasOwnProperty(bb)) { if (r.drum) { st.maxPerBarDrum = Math.max(st.maxPerBarDrum, perBar[bb]); } else { st.maxPerBar = Math.max(st.maxPerBar, perBar[bb]); } } }
        if (!r.drum) {
          var byP = ns.slice().sort(function (a, c) { return a[2] - c[2] || a[0] - c[0]; });
          for (j = 1; j < byP.length; j++) { if (byP[j][2] === byP[j - 1][2] && byP[j][0] < byP[j - 1][0] + byP[j - 1][1]) { st.overlaps++; } }
          if (cat === "bass") { var byT = ns.slice().sort(function (a, c) { return a[0] - c[0]; }); for (j = 1; j < byT.length; j++) { var lp = Math.abs(byT[j][2] - byT[j - 1][2]); if (lp > 12) { st.leaps12++; } if (lp > 24) { st.leaps++; } st.maxLeap = Math.max(st.maxLeap, lp); } }
        }
      }
    }
    for (k = 0; k < form.length; k++) {
      var per = secN[k] / form[k].bars;
      if (secN[k] === 0) { probs.push("音のないセクション: " + form[k].name); }
      else if (per < 2) { probs.push("少なすぎるセクション: " + form[k].name + "（1 小節 " + per.toFixed(1) + " 音）"); }
    }
    if (st.outRange) { probs.push("音域の外の音: " + st.outRange); }
    if (st.badVel) { probs.push("強さが範囲の外: " + st.badVel); }
    if (st.outClip) { probs.push("クリップの外にはみ出す音: " + st.outClip); }
    if (st.overlaps) { probs.push("同じ高さの重なり: " + st.overlaps); }
    if (st.maxPerBar > 64) { probs.push("1 小節の音が多すぎるパート: " + st.maxPerBar); }
    if (st.leaps) { probs.push("ベースの 2 オクターブをこえる跳躍: " + st.leaps); }
    st.chordRate = st.chordAll ? Math.round(st.chordHits / st.chordAll * 1000) / 1000 : 1;
    if (st.chordRate < 0.95) { probs.push("小節の頭のコードの音の割合が低い: " + st.chordRate); }
    return { ok: probs.length === 0, problems: probs, stats: st };
  }

  // ---------- 🔍 テンプレートブラウザー（§345 A3-1）----------
  var GENRES = [["xmas", "&#x1F384; Christmas", "christmas xmas クリスマス"], ["pop", "&#x1F3A4; J-POP・POP", "pop jpop j-pop ポップ"], ["jazz", "&#x1F3B7; Jazz・Orchestra", "jazz orchestra ジャズ オーケストラ クラシック"], ["retro", "&#x1F47E; Retro・Electronic", "retro electronic レトロ エレクトロ ゲーム"]];
  var MOODS = [["bright", "明るい・華やか", "bright sparkle happy 明るい 華やか キラキラ"], ["calm", "静か・おだやか", "calm quiet soft gentle 静か おだやか しっとり"], ["warm", "あたたかい", "warm cozy あたたかい ほっこり"], ["cool", "おしゃれ・クール", "cool stylish おしゃれ クール"], ["party", "ノリ・ダンス", "dance party groove ノリ ダンス"], ["grand", "壮大", "epic grand cinematic 壮大 映画"], ["retro", "レトロ", "retro vintage レトロ なつかしい"], ["sad", "せつない", "sad emotional せつない 泣ける"]];
  var FAMS = [["piano", "ピアノ・鍵盤", "piano keys organ ピアノ 鍵盤 オルガン"], ["bass", "ベース", "bass ベース"], ["drums", "ドラム・打楽器", "drums percussion ドラム 打楽器 リズム"], ["strings", "弦・ハープ", "strings harp 弦 ストリングス ハープ"], ["bells", "ベル", "bells glockenspiel celesta ベル グロッケン チェレスタ"], ["winds", "管楽器", "brass horn winds flute 管楽器 ブラス ホルン フルート"], ["synth", "シンセ", "synth pad lead シンセ パッド"], ["guitar", "ギター", "guitar ギター"], ["choir", "声・パッド", "choir voice 声 コーラス"]];
  var BPMS = [["slow", "ゆっくり（〜89）"], ["mid", "ふつう（90〜125）"], ["fast", "速い（126〜）"]];
  var FAM_OF = { "xm-strings": "strings", "xm-pizz": "strings", "xm-harp": "strings", "xm-glock": "bells", "xm-celesta": "bells", "xm-musicbox": "bells", "xm-chimes": "bells", "xm-brightbells": "bells", "xm-8bitbells": "bells", "xm-synthbells": "bells", "xm-vibes": "bells", "bell": "bells",
    "xm-horn": "winds", "xm-softbrass": "winds", "brass": "winds", "xm-warmpiano": "piano", "xm-ep": "piano", "xm-jazzpiano": "piano", "xm-church": "piano", "xm-softorgan": "piano", "organ": "piano", "xm-choirpad": "choir",
    "xm-nylon": "guitar", "xm-steel": "guitar", "xm-cleangtr": "guitar", "xm-marimba": "bells", "xm-flute": "winds", "xm-clarinet": "winds", "xm-cello": "strings", "xm-choir": "choir", "xm-cinepad": "synth",
    "xm-uke": "guitar", "xm-jazzgtr": "guitar", "xm-xylo": "bells", "xm-oboe": "winds", "xm-trumpet": "winds", "xm-violin": "strings", "xm-tremstr": "strings" }; // v2.82 // v2.79: v2.77 の音色の種類（ギターなどが シンセ になっていた）
  var TPL_KEY = "ultimateGorillaXmasTplV1";
  function lbl(list, id) { for (var i = 0; i < list.length; i++) { if (list[i][0] === id) { return list[i][1]; } } return ""; }
  function famsOf(T) {
    var out = [], i;
    for (i = 0; i < T.tracks.length; i++) { var cat = catOf(T.tracks[i][1]), f = cat === "drum" ? "drums" : (cat === "bass" ? "bass" : (FAM_OF[T.tracks[i][0]] || "synth")); if (out.indexOf(f) < 0) { out.push(f); } }
    return out;
  }
  function bpmBand(bpm) { return bpm < 90 ? "slow" : (bpm <= 125 ? "mid" : "fast"); }
  function norm(s) { s = String(s === undefined || s === null ? "" : s); try { if (s.normalize) { s = s.normalize("NFKC"); } } catch (e) {} return s.toLowerCase(); }
  // 検索のための文字（名前・説明・ねらい・ことば・ジャンル・雰囲気・楽器・拍子・BPM）
  function hayOf(T) {
    var x = [plain(T.name), T.desc, T.aim || "", T.tags || "", T.num + "/" + T.den, T.num === 3 || T.den === 8 ? "3拍子 ワルツ waltz" : "", "bpm" + T.bpm, String(T.bpm)], i;
    for (i = 0; i < GENRES.length; i++) { if (GENRES[i][0] === T.genre) { x.push(plain(GENRES[i][1]), GENRES[i][2]); } }
    for (i = 0; i < MOODS.length; i++) { if ((T.moods || []).indexOf(MOODS[i][0]) >= 0) { x.push(MOODS[i][1], MOODS[i][2]); } }
    var fs = famsOf(T); for (i = 0; i < FAMS.length; i++) { if (fs.indexOf(FAMS[i][0]) >= 0) { x.push(FAMS[i][1], FAMS[i][2]); } }
    for (i = 0; i < T.tracks.length; i++) { x.push(T.tracks[i][4], plain(soundName(T.tracks[i][0]))); }
    return norm(x.join(" "));
  }
  // q（ことば）と f（{ genre, mood, meter, bpm, fam }）に合うか。genre "" ＝ おすすめだけ（ことば・しぼりこみがあるときは全部から）
  function tplMatch(T, q, f) {
    f = f || {};
    var words = norm(q).split(/\s+/).filter(function (w) { return w; }), hay = hayOf(T), i, any = words.length || f.mood || f.meter || f.bpm || f.fam;
    for (i = 0; i < words.length; i++) { if (hay.indexOf(words[i]) < 0) { return false; } }
    if (f.genre && f.genre !== "all" && T.genre !== f.genre) { return false; }
    if (!f.genre && !any && !T.rec) { return false; }
    if (f.mood && (T.moods || []).indexOf(f.mood) < 0) { return false; }
    if (f.meter && T.num + "/" + T.den !== f.meter) { return false; }
    if (f.bpm && bpmBand(T.bpm) !== f.bpm) { return false; }
    if (f.fam && famsOf(T).indexOf(f.fam) < 0) { return false; }
    return true;
  }
  function tplSearch(q, f) { return TPLS.filter(function (T) { return tplMatch(T, q, f); }); }
  // お気に入り・最近（端末の設定。曲には入れない。知らない id・こわれた値は無視）
  function idList(a) { var out = [], i; if (!(a instanceof Array)) { return out; } for (i = 0; i < a.length && out.length < 50; i++) { if (typeof a[i] === "string" && a[i].length < 40 && out.indexOf(a[i]) < 0) { out.push(a[i]); } } return out; }
  function tplPrefs() { var o = null; try { o = JSON.parse(window.localStorage.getItem(TPL_KEY) || "null"); } catch (e) { o = null; } o = o && typeof o === "object" ? o : {}; return { fav: idList(o.fav), recent: idList(o.recent) }; }
  function tplPrefsPut(o) { try { window.localStorage.setItem(TPL_KEY, JSON.stringify({ fav: idList(o.fav), recent: idList(o.recent).slice(0, 8) })); } catch (e) {} }
  function tplFav(id, on) { var o = tplPrefs(), i = o.fav.indexOf(id); if (!tpl(id)) { return o; } if (on === undefined) { on = i < 0; } if (on && i < 0) { o.fav.push(id); } if (!on && i >= 0) { o.fav.splice(i, 1); } tplPrefsPut(o); return tplPrefs(); }
  function tplUsed(id) { var o = tplPrefs(), i = o.recent.indexOf(id); if (!tpl(id)) { return o; } if (i >= 0) { o.recent.splice(i, 1); } o.recent.unshift(id); tplPrefsPut(o); return tplPrefs(); }
  function known(ids) { return ids.filter(function (id) { return !!tpl(id); }); }
  function tFilter() { return { genre: ui.tgen, mood: ui.tmood, meter: ui.tmeter, bpm: ui.tbpm, fam: ui.tfam }; }
  function licOfT(T) { var l = {}, i; for (i = 0; i < T.tracks.length; i++) { var so = sound(T.tracks[i][0]); if (so) { l[so[5].lic] = 1; } } return Object.keys(l); }
  function tRow(T, fav) {
    var on = tplMatch(T, ui.tq, tFilter());
    return '<div class="dxm-trow' + (on ? "" : " dxm-hide") + '" data-xtrow="' + T.id + '"><button class="dxm-tname" data-xtsel="' + T.id + '"><b>' + T.name + '</b><small>' + plain(lbl(GENRES, T.genre)) + '・' + T.num + '/' + T.den + '・BPM ' + T.bpm + '・' + (T.moods || []).map(function (m) { return lbl(MOODS, m); }).join("・") + '</small></button>' +
      '<button class="dxm-fav' + (fav ? " on" : "") + '" data-xfav="' + T.id + '" aria-pressed="' + (fav ? "true" : "false") + '" title="お気に入り">' + (fav ? "&#x2B50;" : "&#x2606;") + '</button></div>';
  }
  function quick(ids, title) { if (!ids.length) { return ""; } return '<div class="dxm-quick"><span>' + title + '</span>' + ids.map(function (id) { return '<button class="dxm-chip" data-xtsel="' + id + '">' + tpl(id).name + '</button>'; }).join("") + '</div>'; }
  function browseHtml() {
    var pf = tplPrefs(), fav = known(pf.fav), rec = known(pf.recent), n = tplSearch(ui.tq, tFilter()).length, i, x = '<div class="dxm-browse">';
    x += '<div class="dxm-tsearch"><input type="search" class="dxm-tq" value="' + esc(ui.tq) + '" placeholder="さがす（例: ベル・Jazz・静か）" aria-label="テンプレートをさがす"><span class="dxm-tcount" aria-live="polite">' + n + ' 件</span>' + (ui.tq ? '<button class="modal-btn dxm-b" data-xm="tqClear" title="消す">&#x2716;</button>' : '') + '</div>';
    x += quick(fav, "&#x2B50; お気に入り") + quick(rec.slice(0, 4), "&#x1F558; 最近");
    x += '<div class="dxm-opt dxm-gen">' + chip("data-xtgen", "", "&#x1F384; おすすめ", ui.tgen === "") + chip("data-xtgen", "all", "すべて", ui.tgen === "all") + GENRES.map(function (g) { return chip("data-xtgen", g[0], g[1], ui.tgen === g[0]); }).join("") + '</div>';
    x += '<div class="dxm-tfil">' + selHtml('data-xtf="mood" aria-label="雰囲気"', [["", "雰囲気: ぜんぶ"]].concat(MOODS.map(function (m) { return [m[0], m[1]]; })), ui.tmood) +
      selHtml('data-xtf="meter" aria-label="拍子"', [["", "拍子: ぜんぶ"], ["4/4", "4/4"], ["3/4", "3/4"], ["6/8", "6/8"]], ui.tmeter) +
      selHtml('data-xtf="bpm" aria-label="BPM"', [["", "BPM: ぜんぶ"]].concat(BPMS), ui.tbpm) +
      selHtml('data-xtf="fam" aria-label="楽器"', [["", "楽器: ぜんぶ"]].concat(FAMS.map(function (m) { return [m[0], m[1]]; })), ui.tfam) + '</div>';
    x += '<p class="small dxm-thead">' + (ui.tgen === "" && !ui.tq && !ui.tmood && !ui.tmeter && !ui.tbpm && !ui.tfam ? "&#x1F384; クリスマスのおすすめ（ほかは「すべて」・ジャンル・さがす）" : "見つかったテンプレート") + '</p><div class="dxm-tlist">';
    for (i = 0; i < TPLS.length; i++) { x += tRow(TPLS[i], pf.fav.indexOf(TPLS[i].id) >= 0); }
    x += '</div><p class="small dxm-tnone' + (n ? " dxm-hide" : "") + '">見つかりません。ことばを短くするか、しぼりこみを「ぜんぶ」にしてください。</p></div>';
    return x;
  }
  // くわしく（まだ曲は変えない）
  function detailHtml(h) {
    var T = tpl(ui.tsel), pf = tplPrefs(), fav = pf.fav.indexOf(T.id) >= 0, form = formOf(T, ui.form), i, x = '<div class="dxm-detail">';
    x += '<div class="dxm-dtop"><button class="modal-btn dxm-b" data-xm="tselBack">&#x2190; 一覧へ</button><button class="dxm-fav' + (fav ? " on" : "") + '" data-xfav="' + T.id + '" aria-pressed="' + (fav ? "true" : "false") + '">' + (fav ? "&#x2B50; お気に入り" : "&#x2606; お気に入りに") + '</button></div>';
    x += '<b class="dxm-dname">' + T.name + '</b><p class="small">' + esc(T.aim || T.desc) + '</p>';
    x += '<table class="dxm-tbl dxm-meta"><tr><th>ジャンル</th><td>' + lbl(GENRES, T.genre) + '</td></tr><tr><th>雰囲気</th><td>' + (T.moods || []).map(function (m) { return lbl(MOODS, m); }).join("・") + '</td></tr>' +
      '<tr><th>BPM・拍子</th><td>' + T.bpm + '（' + lbl(BPMS, bpmBand(T.bpm)) + '）・' + T.num + '/' + T.den + '</td></tr><tr><th>キー</th><td>' + KEYS[T.key] + ' ' + modeName(T.kmode) + '（プレビューで変えられる）</td></tr>' +
      '<tr><th>楽器</th><td>' + famsOf(T).map(function (f) { return lbl(FAMS, f); }).join("・") + '<br><small>' + T.tracks.map(function (t) { return esc(t[4]); }).join("・") + '</small></td></tr>' +
      '<tr><th>権利</th><td><small>' + licOfT(T).map(function (l) { return esc(LIC[l]); }).join(" ／ ") + '</small></td></tr></table>';
    x += '<div class="dxm-parts"><b class="small">&#xFF0B; この楽器だけ いまの曲に足す</b>' + T.tracks.map(function (t, j) { return '<div class="dxm-ptr"><span>' + esc(t[4]) + '<small>' + soundName(t[0]) + '</small></span><button class="modal-btn dxm-b" data-xpart="' + j + '">&#xFF0B; この楽器だけ</button></div>'; }).join("") + '</div>';
    x += formChips() + '<p class="small">' + form.length + ' セクション・' + formBars(ui.form) + ' 小節（＋ 空のメロディのトラック）・BPM ' + T.bpm + ' で' + timeNote(formBars(ui.form) * (T.num * 4 / T.den) * 60 / T.bpm) + '</p>';
    x += '<div class="dxm-go">' + pvBtn("d:" + T.id, "&#x25B6;&#xFE0F; サビを試聴") + '<button class="modal-btn dxm-b dxm-main" data-xtpl="' + T.id + '" data-xmode="new">&#x1F195; 新しい曲で</button><button class="modal-btn dxm-b" data-xtpl="' + T.id + '" data-xmode="add">&#xFF0B; いまの曲に</button></div>';
    return x + '<p class="small dxm-note">試聴・お気に入りでは曲は変わりません。「新しい曲で」「いまの曲に」は、先に足すものを見せます。</p></div>';
  }
  // 一覧の表示だけを変える（入力の途中でフォーカスを失わない）
  function tplRefresh(root) {
    if (!root || !root.querySelectorAll) { return 0; }
    var rows = root.querySelectorAll("[data-xtrow]"), f = tFilter(), n = 0, k;
    for (k = 0; k < rows.length; k++) { var T = tpl(rows[k].getAttribute("data-xtrow")), on = !!T && tplMatch(T, ui.tq, f); if (on) { n++; } if (rows[k].classList) { rows[k].classList.toggle("dxm-hide", !on); } }
    var c = root.querySelector(".dxm-tcount"); if (c) { c.textContent = n + " 件"; }
    var no = root.querySelector(".dxm-tnone"); if (no && no.classList) { no.classList.toggle("dxm-hide", n > 0); }
    return n;
  }

  // ---------- §345 A4 部分テンプレート（選んだ所に 1 つの楽器だけ足す）----------
  function secTypeOfName(n) {
    n = String(n || "");
    if (/落ち|drop/i.test(n)) { return "drop"; }
    if (/ソロ|solo/i.test(n)) { return "solo"; }
    if (/ラスト|大サビ|last/i.test(n)) { return "last"; }
    if (/サビ|chorus|hook/i.test(n)) { return "chorus"; }
    if (/B ?メロ|pre/i.test(n)) { return "B"; }
    if (/イントロ|intro/i.test(n)) { return "intro"; }
    if (/間奏|inter/i.test(n)) { return "inter"; }
    if (/ブリッジ|C ?メロ|bridge/i.test(n)) { return "bridge"; }
    if (/アウトロ|エンディング|outro|ending/i.test(n)) { return "outro"; }
    return "A";
  }
  // 曲のキー（テンプレートで作った曲・部分テンプレートを足した曲にある）
  function songKey(p) { var e = (p && p.ext) || {}, k = Number(e.xmKey); return { key: e.xmKey !== undefined && e.xmKey !== null && k >= 0 && k <= 11 ? Math.round(k) : null, kmode: e.xmMode === "min" ? "min" : "maj" }; }
  // 曲のコード { 小節（0 から）: コードの id }（知らない id・こわれた値は無視）
  function songChords(p) {
    var e = p && p.ext, o = {}, k;
    if (!e || !e.xmChords || typeof e.xmChords !== "object") { return o; }
    for (k in e.xmChords) { if (e.xmChords.hasOwnProperty(k) && /^[0-9]+$/.test(k) && Number(k) < MAXB && CHORDS[e.xmChords[k]]) { o[k] = e.xmChords[k]; } }
    return o;
  }
  // 曲のコードを書く（over: true ＝ 上書き・false ＝ まだ書いていない小節だけ）
  function putChords(p, map, over) {
    if (!p.ext || typeof p.ext !== "object") { p.ext = {}; }
    var cur = songChords(p), k;
    for (k in map) { if (map.hasOwnProperty(k) && CHORDS[map[k]] && (over || !cur[k])) { cur[k] = map[k]; } }
    p.ext.xmChords = cur;
  }
  // テンプレートの見本（plan）から、曲の小節ごとのコードを出す（b0 ＝ はじまりの小節・0 から）
  function planChords(plan, b0) {
    var out = {}, s, i, k;
    for (s = 0; s < plan.form.length; s++) {
      var at = b0 + secStart(plan.form, s), cs = null;
      for (i = 0; i < plan.rows.length && !cs; i++) { for (k = 0; k < plan.rows[i].clips.length; k++) { var c = plan.rows[i].clips[k]; if (c.sec === s && !c.r.drum) { cs = c.r.chords; break; } } }
      if (!cs) { cs = chordsFor(progFor(plan.T, plan.form[s].t), plan.form[s].bars, null, plan.kmode); }
      for (i = 0; i < plan.form[s].bars; i++) { out[at + i] = cs[i % cs.length]; }
    }
    return out;
  }
  // 見本: o = { tpl, ti（テンプレートの楽器の番号）, bar（1 から）, bars, type, key, kmode, prog, chords（{ 小節: id } 画面で変えたもの）, dest（トラックの id ／ "" ＝ 新しい）, seed }
  function partPlan(p, o) {
    var M = DM(), T = tpl(o && o.tpl), tr = T && T.tracks[Math.round(Number(o.ti))];
    if (!T || !tr) { return { ok: false, why: "テンプレートの楽器が見つかりません" }; }
    var bar = Math.round(Number(o.bar)), bars = Math.round(Number(o.bars));
    if (!(bars >= 1 && bars <= 64)) { return { ok: false, why: "長さは 1〜64 小節です" }; }
    if (!(bar >= 1) || bar - 1 + bars > MAXB) { return { ok: false, why: "曲の長さ（" + MAXB + " 小節）をこえます" }; }
    var start = M.barToTick(p, bar - 1), end = M.barToTick(p, bar - 1 + bars), m0 = M.meterAt(p, start), b;
    for (b = 1; b < bars; b++) { var mb = M.meterAt(p, M.barToTick(p, bar - 1 + b)); if (mb.num !== m0.num || mb.den !== m0.den) { return { ok: false, why: (bar + b) + " 小節目で拍子が " + m0.num + "/" + m0.den + " から " + mb.num + "/" + mb.den + " に変わります。拍子がそろう範囲を選んでください" }; } }
    var type = SECT[o.type] ? o.type : "A", part = partFor(tr, type) || { pat: tr[1], d: tr[2][0] !== null ? tr[2][0] : tr[2][1] }, P = pat(part.pat);
    if (P.m.indexOf(meterKey(m0.num, m0.den)) < 0) { return { ok: false, why: "「" + P.name + "」は " + P.m.join("・") + " の曲で使えます（この所は " + m0.num + "/" + m0.den + "）" }; }
    var sk = songKey(p), key = o.key !== undefined && o.key !== null && Number(o.key) >= 0 && Number(o.key) <= 11 ? Math.round(Number(o.key)) : (sk.key !== null ? sk.key : T.key);
    var kmode = o.kmode === "min" || o.kmode === "maj" ? o.kmode : (sk.key !== null ? sk.kmode : (T.kmode === "min" ? "min" : "maj"));
    var prog = progById(o.prog)[0] === o.prog ? o.prog : progFor(T, type), base = chordsFor(prog, bars, null, kmode), sc = songChords(p), chords = [], from = [], cust = {}, i;
    for (i = 0; i < bars; i++) {
      var ab = bar - 1 + i, ov = o.chords && CHORDS[o.chords[ab]] ? o.chords[ab] : null;
      chords.push(ov || sc[ab] || base[i]); from.push(ov ? "edit" : (sc[ab] ? "song" : "prog")); cust[i] = chords[i];
    }
    var r = generate({ pat: part.pat, key: key, prog: prog, bars: bars, range: tr[3], vel: 1, dens: part.d, seed: (Math.round(Number(o.seed)) || 1) + Math.round(Number(o.ti)) * 31, custom: cust, mode: kmode }, m0);
    if (!r.ok) { return r; }
    var sec = { t: type, bars: bars, e: SECT[type][2] }, d = SECT_DEF[type] || {}, k;
    for (k in d) { if (d.hasOwnProperty(k) && k !== "end") { sec[k] = d[k]; } }
    shapeSec(r, sec, M.ticksPerBar(m0));
    var t = null, snd = tr[0];
    if (o.dest) {
      t = M.findTrack(p, o.dest);
      if (!t || t.kind !== "midi" || M.isAudio(t)) { return { ok: false, why: "そのトラックには置けません（MIDI のトラックを選んでください）" }; }
      if (M.isDrum(t) !== r.drum) { return { ok: false, why: r.drum ? "リズムのパートは、ドラムのトラックか新しいトラックに置きます" : "音の高さのあるパートは、ドラムでないトラックか新しいトラックに置きます" }; }
      if (M.overlapClip(t, start, end - start)) { return { ok: false, why: "「" + t.name + "」の " + bar + "〜" + (bar + bars - 1) + " 小節に、もうクリップがあります（上書きしません。新しいトラックか、ほかの所を選んでください）" }; }
      snd = (t.ext && t.ext.xm) || (t.instrument && t.instrument.ext && t.instrument.ext.preset) || snd;
    } else if (p.tracks.length >= M.MAX_TRACKS) { return { ok: false, why: "トラックは " + M.MAX_TRACKS + " 本までです（いまのトラックを選んで置いてください）" }; }
    if (!r.drum) { fitRange(r.notes, snd); }
    var sgv = songGroove(p); if (sgv > 0 && m0.den === 4) { applyGroove(r.notes, r.drum, sgv); } // A9-1: 曲のグルーヴ
    if (r.notes.length > 4000) { return { ok: false, why: "音符が 4000 をこえます（範囲を短くしてください）" }; }
    var mini = { form: [{ name: SECT[type][0], bars: bars }], meter: m0, bars: bars, rows: [{ snd: snd, clips: [{ sec: 0, r: { notes: r.notes, len: r.len, drum: r.drum, pat: r.pat, set: r.set, chords: r.chords } }] }] };
    var au = audit(mini); au.problems = au.problems.filter(function (q) { return q.indexOf("少なすぎる") !== 0; }); au.ok = au.problems.length === 0; // 1 つの楽器だけなので「少なすぎる」は問題にしない
    return { ok: true, T: T, ti: Math.round(Number(o.ti)), tr: tr, pat: part.pat, dens: part.d, type: type, bar: bar, bars: bars, start: start, len: end - start, meter: m0, key: key, kmode: kmode, prog: prog, chords: chords, from: from, r: r, notes: r.notes.length, dest: t ? t.id : "", snd: snd, name: tr[4], audit: au };
  }
  // 足す（曲を直す。↶ は呼ぶ側 ＝ ext もふくむ写し）→ { ok, why, track, clip }
  function partApply(p, pl) {
    var M = DM(), t = pl.dest ? M.findTrack(p, pl.dest) : makeTrack(p, pl.snd, pl.name), i;
    if (!t) { return { ok: false, why: "トラックを足せませんでした" }; }
    if (pl.dest && M.overlapClip(t, pl.start, pl.len)) { return { ok: false, why: "同じ所にクリップがあります" }; }
    var c = M.newMidiClip(p, t, pl.start, pl.len, JSON.parse(JSON.stringify(pl.r.notes)), (plain(pl.T.name) + "・" + pl.name).substring(0, 40));
    c.ext.xgen = xgenOf(pl.r.set); stampClip(c, { t: pl.type, gv: pl.meter.den === 4 && songGroove(p) > 0 ? songGroove(p) : undefined });
    c.ext.xpart = { tpl: pl.T.id, ti: pl.ti, type: pl.type };
    t.clips.sort(function (a, b) { return a.start - b.start; });
    var mp = {}, ov = {};
    for (i = 0; i < pl.bars; i++) { var ab = String(pl.bar - 1 + i); if (pl.from[i] === "edit") { ov[ab] = pl.chords[i]; } else { mp[ab] = pl.chords[i]; } }
    putChords(p, mp, false); putChords(p, ov, true);
    if (songKey(p).key === null) { p.ext.xmKey = pl.key; if (pl.kmode === "min") { p.ext.xmMode = "min"; } }
    return { ok: true, track: t, clip: c };
  }
  // 画面
  function partInit(h, id, ti) {
    var p = h.project(), M = DM(), T = tpl(id), secs = M.sectionsOf(p), s0 = secs[0], sk = songKey(p), o;
    o = { tpl: id, ti: ti, where: s0 ? s0.id : "bars", bar: 1, bars: 8, type: "A", key: sk.key !== null ? sk.key : T.key, kmode: sk.key !== null ? sk.kmode : (T.kmode === "min" ? "min" : "maj"), prog: "", chords: {}, dest: "", seed: g0().seed };
    if (s0) { partWhere(h, o, s0.id); }
    o.prog = progFor(T, o.type);
    return o;
  }
  function partWhere(h, o, where) {
    var p = h.project(), M = DM(), s = null, i, secs = M.sectionsOf(p);
    for (i = 0; i < secs.length; i++) { if (secs[i].id === where) { s = secs[i]; } }
    o.where = s ? s.id : "bars";
    if (s) { var b0 = M.tickToBar(p, s.tick).bar, b1 = M.tickToBar(p, s.tick + s.len).bar; o.bar = b0; o.bars = Math.max(1, Math.min(64, b1 - b0)); o.type = secTypeOfName(s.name); }
  }
  function partHtml(h) {
    var p = h.project(), M = DM(), o = ui.part, T = tpl(o.tpl), tr = T.tracks[o.ti], pl = partPlan(p, o), secs = M.sectionsOf(p), i, x = '<div class="dxm-part">';
    x += '<div class="dxm-dtop"><button class="modal-btn dxm-b" data-xm="partBack">&#x2190; もどる</button></div>';
    x += '<b class="dxm-dname">&#xFF0B; この楽器だけ</b><p class="small">' + T.name + ' の「' + esc(tr[4]) + '」（' + soundName(tr[0]) + '・' + esc(pat(tr[1]).name.replace(/（.*$/, "")) + '）を、いまの曲の選んだ所だけに足します。メロディ・歌・録音・ほかのトラックは変えません。</p>';
    var wo = secs.map(function (s) { var b0 = M.tickToBar(p, s.tick).bar, b1 = M.tickToBar(p, s.tick + s.len).bar; return [s.id, esc(s.name) + "（" + b0 + "〜" + (b1 - 1) + " 小節）"]; });
    wo.push(["bars", "小節を指定"]);
    x += '<div class="dxm-opt dxm-pw"><span>置く所</span>' + selHtml('data-xpw aria-label="置く所"', wo, o.where) + '</div>';
    if (o.where === "bars") { x += '<div class="dxm-opt"><label class="dxm-barl">何小節目から <input type="number" class="dxm-pbar" min="1" max="' + MAXB + '" value="' + o.bar + '"></label><label class="dxm-barl">何小節 <input type="number" class="dxm-pbars" min="1" max="64" value="' + o.bars + '"></label></div>'; }
    x += '<div class="dxm-opt dxm-forms"><span>弾き方</span>' + SECT_ORDER.map(function (t) { return chip("data-xptype", t, SECT[t][0], o.type === t); }).join("") + '</div>';
    x += '<div class="dxm-opt dxm-tkey"><span>キー</span>' + selHtml('data-xpkey aria-label="キー"', KEYS.map(function (k, j) { return [j, k]; }), o.key) + MODES.map(function (m) { return chip("data-xpkm", m[0], m[1], o.kmode === m[0]); }).join("") + '</div>';
    x += '<div class="dxm-opt"><span>進行</span>' + selHtml('data-xpprog aria-label="進行"', PROGS.map(function (q) { return [q[0], q[1]]; }), o.prog) + '<button class="modal-btn dxm-b" data-xm="partFill" title="範囲のコードを、えらんだ進行にする">進行で埋める</button></div>';
    if (pl.ok || pl.chords) {
      var cl = CHORD_LISTS[o.kmode] || CHORD_LISTS.maj, ch = pl.chords || [];
      x += '<div class="dxm-chords dxm-pch">';
      for (i = 0; i < ch.length; i++) { var c1 = cl.indexOf(ch[i]) >= 0 ? cl : cl.concat([ch[i]]); x += '<label class="dxm-ch' + (pl.from[i] === "song" ? " song" : (pl.from[i] === "edit" ? " edit" : "")) + '"><small>' + (o.bar + i) + '</small>' + selHtml('data-xpch="' + (o.bar - 1 + i) + '"', c1.map(function (c) { return [c, chordOf(o.key, c).name + " (" + chordLabel(c) + ")"]; }), ch[i]) + '</label>'; }
      x += '</div><p class="small">コード: 曲にあるもの（緑）をそのまま使い、ないところは進行で埋めます。ここで変えたもの（黄）は「足す」で曲に書きます。</p>';
    }
    var dopts = [["", "&#xFF0B; 新しいトラック"]], drum = !!pat(tr[1]).drum;
    for (i = 0; i < p.tracks.length; i++) { var t = p.tracks[i]; if (t.kind === "midi" && !M.isAudio(t) && M.isDrum(t) === drum) { dopts.push([t.id, esc(t.name)]); } }
    x += '<div class="dxm-opt"><span>置くトラック</span>' + selHtml('data-xpdest aria-label="置くトラック"', dopts, o.dest) + '</div>';
    if (pl.ok) {
      x += '<div class="dxm-prev"><b>足すもの</b><br><span class="small">' + pl.bar + '〜' + (pl.bar + pl.bars - 1) + ' 小節（' + pl.bars + ' 小節・' + pl.meter.num + '/' + pl.meter.den + '）・' + (pl.dest ? "「" + esc(M.findTrack(p, pl.dest).name) + "」に" : "新しいトラック「" + esc(pl.name) + "」") + '・' + esc(pat(pl.pat).name.replace(/（.*$/, "")) + '（' + DENS[pl.dens] + '）・音符 ' + pl.notes + ' 個・' + KEYS[pl.key] + ' ' + modeName(pl.kmode) + '</span><br><span class="small">検査: ' + (pl.audit.ok ? "問題なし" : esc(pl.audit.problems.join("／"))) + '</span></div>';
      x += '<div class="dxm-go">' + pvBtn("q", "&#x25B6;&#xFE0F; 試聴") + '<button class="modal-btn dxm-b dxm-main" data-xm="partApply">&#xFF0B; 足す（↶ で戻せる）</button><button class="modal-btn dxm-b" data-xm="partCancel">やめる</button></div>';
    } else {
      x += '<div class="daw-msg dxm-msg">&#x26A0;&#xFE0F; ' + esc(pl.why) + '</div><div class="dxm-go"><button class="modal-btn dxm-b" data-xm="partCancel">やめる</button></div>';
    }
    return x + '</div>';
  }
  function partItems(h) {
    var p = h.project(), M = DM(), pl = partPlan(p, ui.part);
    if (!pl.ok) { return []; }
    var ins = pl.r.drum ? null : instrument(pl.snd), bt = M.ticksPerBar(pl.meter);
    return notesToItems(JSON.parse(JSON.stringify(pl.r.notes)), ins, !ins, M.bpmAt(p, pl.start), 4, bt);
  }

  // ---------- §345 A5 フルソングアレンジャー（差しかえ）----------
  // 音符の指紋（手で直したかを見分ける）
  function notesHash(notes) { return DM().hash(JSON.stringify(notes || [])); }
  function stampClip(c, more) { var x = c.ext.xgen, k; if (!x) { return; } for (k in more || {}) { if (more.hasOwnProperty(k) && more[k] !== undefined) { x[k] = more[k]; } } x.h = notesHash(c.notes); }
  // "gen" 作ったまま・"edited" 手で直した・"unknown" v2.78 までに作った（指紋なし）・"none" 伴奏で作ったものでない
  // §347 A56: "groove" ＝ 作ったままの音符に 🌊 のノリ（xgen.gvx）を入れたまま（音符 ＝ gvx.gh）。コードを変えると作りなおしてノリを入れなおす
  function clipState(c) { var x = c && c.ext && c.ext.xgen; if (!x || !x.pat) { return "none"; } if (!x.h) { return "unknown"; } var hh = notesHash(c.notes); if (x.gvx && x.gvx.gh && x.gvx.gh === hh) { return "groove"; } return x.h === hh ? "gen" : "edited"; }
  var STATE_LBL = { gen: "作ったまま", groove: "ノリつき（作ったまま）", edited: "手で直した", unknown: "確かめられない（前の版）" };
  // §347 A56: 作ったままの音符（base）に、クリップのノリの層（gvx）を 1 回だけ入れる → { ok, notes, rec（A48 の記録） }。前の音符からは計算しない ＝ 二重にならない
  //   §347 A57: perf ＝ 🎸 のストロークの演奏の情報（弦の番号 ＝ ストロークごとに動かす・弦の時間差はそのまま）→ ノリのあとの perf（弦の番号・指紋・記録 qz）も返す。A49 のスイングはクリップから（gvSwingOf ＝ 🌊 で入れたときと同じ）
  //   §347 A60: swAmt ＝ 新しいスイングの量（作りなおす音符が、クリップに書いてある量とちがう量で作ったとき）
  function grooveOn(p, t, c, base, gx, perf, swAmt) {
    var PLAY = window.UGDawPlay, M = DM(), J = JSON.stringify;
    if (!PLAY || !PLAY.qzCompute || !gx || !gx.gv) { return { ok: false, why: "ノリを入れられませんでした" }; }
    var bn = M.cleanNotes(JSON.parse(J(base))), tmp = { id: c.id, type: "midi", start: c.start, len: c.len, offset: 0, loop: false, notes: bn, ext: {} };
    if (perf) { if (J(bn) !== J(base)) { return { ok: false, why: "弦の情報と音符の順がそろいません" }; } tmp.ext.perf = JSON.parse(J(perf)); delete tmp.ext.perf.qz; tmp.ext.perf.sig = PLAY.sigOf(bn); }
    if (c.ext && c.ext.band) { tmp.ext.band = JSON.parse(J(c.ext.band)); } if (c.ext && c.ext.xgen) { tmp.ext.xgen = JSON.parse(J(c.ext.xgen)); if (swAmt !== undefined && swAmt !== null) { tmp.ext.xgen.gv = Number(swAmt) || 0; } } // §347 A58: 🎸 のピアノ・ベース・ドラムは band と xgen の両方（スイング xgen.gv を写す ＝ 🌊 で入れたときと同じ格子）
    var r = PLAY.qzCompute(p, t, tmp, { grid: gx.grid, amt: gx.amt, sel: null, any: true, gv: gx.gv, gvT: !!gx.t, gvA: !!gx.a, sw: PLAY.gvSwingOf ? PLAY.gvSwingOf(p, tmp) : 0, an: typeof gx.an === "number" ? gx.an : undefined }); // §347 A58: an ＝ 型の位相の基準（曲の小節）
    if (!r.ok) { return r; }
    var raw = r.items.map(function (it) { return it.n; }), out = { ok: true, notes: M.cleanNotes(JSON.parse(J(raw))), rec: r.rec };
    if (perf) { var pf = JSON.parse(J(perf)); if (J(out.notes) === J(raw)) { pf.str = r.items.map(function (it) { return it.s; }); pf.sig = PLAY.sigOf(out.notes); } else { pf.sig = ""; } if (r.rec) { pf.qz = JSON.parse(J(r.rec)); pf.qz.h = PLAY.sigOf(out.notes); } else { delete pf.qz; } out.perf = pf; } // 記録の形は qzWrite と同じ
    return out;
  }
  // §347 A56: 作りなおした音符を書く（ノリの層があれば、ノリのあとの音符・記録・前と後の指紋も）
  function putGen(c, rg, more) {
    var M = DM(), x = c.ext.xgen;
    c.notes = M.cleanNotes(JSON.parse(JSON.stringify(rg.notes)));
    stampClip(c, more);
    if (rg.gvx && x) { x.gvx = JSON.parse(JSON.stringify(rg.gvx)); x.h = notesHash(M.cleanNotes(JSON.parse(JSON.stringify(rg.base)))); x.gvx.gh = notesHash(c.notes); if (rg.qz) { c.ext.qz = JSON.parse(JSON.stringify(rg.qz)); if (window.UGDawPlay && window.UGDawPlay.sigOf) { c.ext.qz.h = window.UGDawPlay.sigOf(c.notes); } } else { delete c.ext.qz; } } // 記録の形は A54 の qzWrite と同じ
    else { if (x && x.gvx) { delete x.gvx; } delete c.ext.qz; } // §347 A58: 作りなおした音符に、前の補正の記録は関係ない（残すと「補正を外す」が新しい音符をずらす）
  }
  // §347 A58: 作ったまま（ノリの前）の音符が入ったクリップ c に、ノリの層 gx を 1 回だけ入れて書く（🎸 の作りなおし・切りわけで使う）。🎸 のストロークは perf ごと
  function grooveClip(p, t, c, gx) {
    if (!gx || !gx.gv || !c || !c.notes || !c.notes.length) { return { ok: false, why: "ノリを入れる音符がありません" }; }
    var M = DM(), J = JSON.stringify, isS = !!(BAND() && BAND().isStrum(c)), gq = grooveOn(p, t, c, c.notes, gx, isS ? c.ext.perf : null);
    if (!gq.ok) { return gq; }
    if (isS) { c.notes = M.cleanNotes(JSON.parse(J(gq.notes))); c.ext.perf = gq.perf; c.ext.band.gvx = JSON.parse(J(gx)); c.ext.band.gvx.gh = notesHash(c.notes); }
    else { putGen(c, { notes: gq.notes, base: JSON.parse(J(c.notes)), qz: gq.rec, gvx: gx }, {}); }
    return { ok: true };
  }
  var SV = [[0.85, "弱く"], [1, "そのまま"], [1.15, "強く"]];
  function trackSnd(t) { return (t.ext && t.ext.xm) || (t.instrument && t.instrument.ext && t.instrument.ext.preset) || ""; }
  function famOfTrack(t) { var M = DM(); if (M.isDrum(t)) { return "drums"; } var c = null, i; for (i = 0; i < t.clips.length && !c; i++) { if (t.clips[i].ext && t.clips[i].ext.xgen) { c = t.clips[i]; } } if (c && catOf(c.ext.xgen.pat) === "bass") { return "bass"; } return FAM_OF[trackSnd(t)] || (c && catOf(c.ext.xgen.pat) === "keys" ? "piano" : "synth"); }
  function famOfTplTrack(tr) { var cat = catOf(tr[1]); return cat === "drum" ? "drums" : (cat === "bass" ? "bass" : (FAM_OF[tr[0]] || "synth")); }
  // クリップの所（小節・拍子・セクションの型・コード）
  function clipSpot(p, c, cmap) {
    var M = DM(), m0 = M.meterAt(p, c.start), tpb = M.ticksPerBar(m0), b0 = M.tickToBar(p, c.start).bar - 1, bars = Math.round(c.len / tpb), i, x = c.ext.xgen || {};
    if (M.barToTick(p, b0) !== c.start || bars < 1 || bars * tpb !== c.len) { return { ok: false, why: "このクリップは小節にそろっていません（はじまり・長さが小節の区切りでない）" }; }
    if (bars > 64) { return { ok: false, why: "64 小節より長いクリップは差しかえられません" }; }
    for (i = 1; i < bars; i++) { var mb = M.meterAt(p, M.barToTick(p, b0 + i)); if (mb.num !== m0.num || mb.den !== m0.den) { return { ok: false, why: "クリップの途中で拍子が変わります" }; } }
    var type = SECT[x.t] ? x.t : "A", secs = M.sectionsOf(p);
    if (!SECT[x.t]) { for (i = 0; i < secs.length; i++) { if (secs[i].tick <= c.start && c.start < secs[i].tick + secs[i].len) { type = secTypeOfName(secs[i].name); } } }
    var sc = cmap || songChords(p), base = chordsFor(x.prog || "p1", bars, x.custom, x.mode), ch = [];
    for (i = 0; i < bars; i++) { ch.push(sc[b0 + i] || base[i]); }
    var sk = songKey(p);
    return { ok: true, meter: m0, tpb: tpb, b0: b0, bars: bars, type: type, chords: ch, key: x.key !== undefined ? x.key : (sk.key !== null ? sk.key : 0), kmode: x.mode === "min" ? "min" : (x.mode ? "maj" : sk.kmode) };
  }
  // 1 つのパートを作る（A5・Chord Track で共通）
  function genPart(o) {
    var cust = {}, i, AR = o.ar && window.UGArr ? window.UGArr : null, chs0 = AR ? AR.colorChords(o.chords, o.ar, o.kmode, pat(o.pat)) : o.chords; // §349 A66: コードの色（曲のコードは変えない）
    for (i = 0; i < o.bars; i++) { cust[i] = chs0[i]; }
    var go = { pat: o.pat, key: o.key, prog: "p1", bars: o.bars, range: o.range, vel: 1, dens: o.dens, seed: o.seed, custom: cust, mode: o.kmode };
    if (AR) { go.vl = !!o.ar.vl; go.rsx = Number(o.ar.rs) || 0; }
    if (o.nofill) { go.nofill = 1; }
    var r = generate(go, o.meter);
    if (!r.ok) { return r; }
    var sec = { t: o.type, bars: o.bars, e: SECT[o.type][2] * (o.sv || 1) }, d = SECT_DEF[o.type] || {}, k;
    for (k in d) { if (d.hasOwnProperty(k) && k !== "end") { sec[k] = d[k]; } }
    if (o.end) { sec.end = true; } // A6: テンプレートのアウトロと同じ終わり方
    if (!o.flat) { shapeSec(r, sec, DM().ticksPerBar(o.meter)); } // A6: 型のない伴奏（🎹 伴奏の ＋ 作る）は形をつけない
    if (AR) { AR.post(r, o); } // §349 A66・A67: キックとベース・12/8 のまとまり・ベルの隙間・ブレイク（ノリ・スイングの前 ＝ どちらにも同じに入る）
    if (!r.drum) { fitRange(r.notes, o.snd); }
    if (o.gv > 0 && o.meter.den === 4) { applyGroove(r.notes, r.drum, o.gv); } // A9-1: グルーヴ（0・なしなら何もしない）
    return r;
  }
  // 差しかえの見本: o = { clip, src: "pat" | "tpl", pat, tpl, ti, dens, sv, seed } → { ok, why, state, before, notes, ... }
  function swapPlan(p, o) {
    var M = DM(), f = M.findClip(p, o && o.clip);
    if (!f || f.clip.type === "audio" || !f.clip.ext || !f.clip.ext.xgen) { return { ok: false, why: "伴奏で作ったクリップではありません（自分のメロディ・録音・手で書いたクリップは差しかえません）" }; }
    var c = f.clip, t = f.track, x = c.ext.xgen, sp = clipSpot(p, c);
    if (!sp.ok) { return sp; }
    var pt = x.pat, dens = x.dens, range = x.range || "mid", T2 = null, tr2 = null;
    if (o.src === "tpl") {
      T2 = tpl(o.tpl); tr2 = T2 && T2.tracks[Math.round(Number(o.ti))];
      if (!tr2) { return { ok: false, why: "テンプレートの楽器が見つかりません" }; }
      var part = partFor(tr2, sp.type) || { pat: tr2[1], d: tr2[2][0] !== null ? tr2[2][0] : tr2[2][1] };
      pt = part.pat; dens = part.d; range = tr2[3];
    } else if (o.pat && pat(o.pat)) { pt = o.pat; }
    if (o.dens !== undefined && o.dens !== null && o.dens !== "") { dens = clamp(Math.round(Number(o.dens)) || 0, 0, 2); }
    var P = pat(pt);
    if (!P) { return { ok: false, why: "パターンが見つかりません" }; }
    if (!!P.drum !== M.isDrum(t)) { return { ok: false, why: P.drum ? "リズムのパターンは、ドラムのトラックにだけ使えます" : "音の高さのあるパターンは、ドラムでないトラックにだけ使えます" }; }
    // §345 A26: 12/8 の所は、6/8 のパターンを 2 倍の小節で（A9-2・regenClip と同じ作り）
    var tw = sp.meter.num === 12 && sp.meter.den === 8 && P.m.indexOf("12/8") < 0 && P.m.indexOf("6/8") >= 0, gChs = sp.chords, gBars = sp.bars, gMet = sp.meter;
    if (tw) { gChs = []; sp.chords.forEach(function (c0) { gChs.push(c0, c0); }); gBars = sp.bars * 2; gMet = { num: 6, den: 8 }; }
    if (!tw && P.m.indexOf(meterKey(sp.meter.num, sp.meter.den)) < 0) { return { ok: false, why: "「" + P.name + "」は " + P.m.join("・") + " の曲で使えます（この所は " + sp.meter.num + "/" + sp.meter.den + "）" }; }
    var sv = Number(o.sv) > 0 ? Number(o.sv) : (Number(x.sv) > 0 ? Number(x.sv) : 1), seed = Math.round(Number(o.seed)) || x.seed || 1;
    var r = genPart({ pat: pt, dens: dens, range: range, key: sp.key, kmode: sp.kmode, chords: gChs, bars: gBars, meter: gMet, type: sp.type, seed: seed, snd: trackSnd(t), sv: sv, nofill: x.nofill, end: endOf(c), gv: Number(x.gv) || 0, ar: x.ar || undefined, m12: tw }); // §349: 規則 xgen.ar も同じ
    if (!r.ok) { return r; }
    if (r.notes.length > 4000) { return { ok: false, why: "音符が 4000 をこえます" }; }
    var st5 = clipState(c), gq5 = null;
    if (st5 === "groove" && x.gvx) { gq5 = grooveOn(p, t, c, r.notes, x.gvx); if (!gq5.ok) { return gq5; } } // §347 A58: ノリつき ＝ 新しいパターン・密度の音符に、同じノリを 1 回だけ
    return { ok: true, clip: c, track: t, state: st5, before: c.notes, notes: gq5 ? gq5.notes : r.notes, base: gq5 ? r.notes : null, qz: gq5 ? gq5.rec : null, gvx: gq5 ? x.gvx : null, r: r, end: endOf(c), gv: Number(x.gv) || 0, pat: pt, dens: dens, sv: sv, seed: seed, type: sp.type, spot: sp, T2: T2, same: JSON.stringify(M.cleanNotes(gq5 ? gq5.notes : r.notes)) === JSON.stringify(c.notes) };
  }
  // 差しかえ（how: "replace" 上書き ／ "newtrack" 別のトラック）。force: 手で直した・確かめられないクリップも上書きする（ユーザーが選んだとき）
  function swapApply(p, pl, how, force) {
    var M = DM(), c = pl.clip, x;
    if (pl.strum && BAND()) { if (pl.state !== "gen" && pl.state !== "groove" && !force) { return { ok: false, why: "手で直したクリップです" }; } /* §347 A58: ノリつきも（regenStrum でノリを入れなおした音符） */ BAND().putStrum(c, pl.notes, pl.perf, pl.band); return { ok: true, track: pl.track, clip: c, how: "replace" }; } // §347 A49: バンドのギター・ウクレレ
    if (how === "newtrack") {
      var t = makeTrack(p, trackSnd(pl.track) || (pl.r.drum ? "@drum" : "xm-warmpiano"), (pl.track.name + "（差しかえ）").substring(0, 30));
      if (!t) { return { ok: false, why: "トラックは " + M.MAX_TRACKS + " 本までです" }; }
      var nc = M.newMidiClip(p, t, c.start, c.len, JSON.parse(JSON.stringify(pl.notes)), c.ext.name || "");
      nc.ext.xgen = xgenOf(pl.r.set); putGen(nc, { notes: pl.notes, base: pl.base, qz: pl.qz, gvx: pl.gvx }, { t: pl.type, sv: pl.sv !== 1 ? pl.sv : undefined, end: pl.end ? 1 : 0, gv: pl.gv || undefined }); // §347 A58: ノリつきはノリの層ごと
      return { ok: true, track: t, clip: nc, how: how };
    }
    if (pl.state !== "gen" && pl.state !== "groove" && !force) { return { ok: false, why: "このクリップは" + STATE_LBL[pl.state] + "ので、上書きするか、別のトラックに作るかを選んでください" }; }
    var keepName = c.ext.name, xp = c.ext.xpart;
    c.ext.xgen = xgenOf(pl.r.set); if (xp) { c.ext.xpart = xp; } c.ext.name = keepName;
    putGen(c, { notes: pl.notes, base: pl.base, qz: pl.qz, gvx: pl.gvx }, { t: pl.type, sv: pl.sv !== 1 ? pl.sv : undefined, end: pl.end ? 1 : 0, gv: pl.gv || undefined }); // §347 A58: ノリつきはノリを入れなおした音符・記録・指紋（上書きしたときは前の記録を消す）
    return { ok: true, track: pl.track, clip: c, how: "replace" };
  }
  // セクションの中の伴奏のクリップ（トラックの順）
  function secClips(p, sec) {
    var out = [], i, k;
    for (i = 0; i < p.tracks.length; i++) {
      var t = p.tracks[i];
      if (t.kind !== "midi") { continue; }
      for (k = 0; k < t.clips.length; k++) { var c = t.clips[k]; if (c.type !== "audio" && c.ext && c.ext.xgen && c.start >= sec.tick && c.start < sec.tick + sec.len) { out.push({ track: t, clip: c, state: clipState(c), fam: famOfTrack(t) }); } }
    }
    return out;
  }
  // セクションをまとめて（ほかのテンプレート）: 作ったままのクリップだけ・楽器の種類で合わせる
  function sectionSwapPlan(p, secId, tplId, seed) {
    var M = DM(), T = tpl(tplId), secs = M.sectionsOf(p), sec = null, i, k, items = [];
    for (i = 0; i < secs.length; i++) { if (secs[i].id === secId) { sec = secs[i]; } }
    if (!sec) { return { ok: false, why: "セクションが見つかりません" }; }
    if (!T) { return { ok: false, why: "テンプレートが見つかりません" }; }
    var list = secClips(p, sec), used = {};
    for (i = 0; i < list.length; i++) {
      var it = list[i], ti = -1;
      for (k = 0; k < T.tracks.length; k++) { if (!used[k] && famOfTplTrack(T.tracks[k]) === it.fam) { var P = pat(T.tracks[k][1]); var m0 = M.meterAt(p, it.clip.start); if (P.m.indexOf(meterKey(m0.num, m0.den)) >= 0 || (partFor(T.tracks[k], "A") && pat(partFor(T.tracks[k], "A").pat).m.indexOf(meterKey(m0.num, m0.den)) >= 0)) { ti = k; break; } } }
      if (it.state !== "gen" && it.state !== "groove") { items.push({ track: it.track, clip: it.clip, skip: STATE_LBL[it.state] }); continue; } // §347 A58: ノリつきも（ノリを入れなおす）
      if (ti < 0) { items.push({ track: it.track, clip: it.clip, skip: "合う楽器がない" }); continue; }
      var pl = swapPlan(p, { clip: it.clip.id, src: "tpl", tpl: T.id, ti: ti, seed: seed });
      if (!pl.ok) { items.push({ track: it.track, clip: it.clip, skip: pl.why }); continue; }
      used[ti] = 1; items.push({ track: it.track, clip: it.clip, plan: pl, ti: ti });
    }
    var n = items.filter(function (x) { return !!x.plan; }).length;
    return { ok: n > 0, why: n ? "" : "差しかえられるクリップがありません（手で直した・確かめられない・合う楽器がない）", T: T, sec: sec, items: items, n: n };
  }
  function sectionSwapApply(p, sp) { var n = 0; sp.items.forEach(function (x) { if (x.plan && swapApply(p, x.plan, "replace").ok) { n++; } }); return { ok: n > 0, n: n }; }
  // 画面
  function arrTab(h) {
    var p = h.project(), M = DM(), secs = M.sectionsOf(p), x = '<div class="dxm-arr">', i;
    if (!secs.length) { return x + '<p class="small dxm-note">セクションの印がありません。🎄 テンプレートで曲を作るか、アレンジでセクション（Aメロ・サビ など）を作ってください。</p></div>'; }
    var sec = null; for (i = 0; i < secs.length; i++) { if (secs[i].id === ui.asec) { sec = secs[i]; } }
    if (!sec) { sec = secs[0]; ui.asec = sec.id; }
    x += '<div class="dxm-opt dxm-forms"><span>セクション</span>' + secs.map(function (s) { return chip("data-xasec", s.id, esc(s.name), s.id === sec.id); }).join("") + '</div>';
    if (ui.aclip && M.findClip(p, ui.aclip)) { return x + swapHtml(h) + '</div>'; }
    ui.aclip = null;
    var list = secClips(p, sec), b0 = M.tickToBar(p, sec.tick).bar, b1 = M.tickToBar(p, sec.tick + sec.len).bar - 1;
    x += '<p class="small">「' + esc(sec.name) + '」' + b0 + '〜' + b1 + ' 小節の伴奏のクリップ（自分のメロディ・録音・手で書いたクリップは出しません・変えません）</p>';
    var bst = BAND() ? BAND().secStrum(p, sec) : []; // §347 A49: 🎸 バンドのギター・ウクレレ（差しかえは 🎸 バンドのセクションごとで ＝ 同じ作り）
    if (!list.length && !bst.length) { x += '<p class="small dxm-note">このセクションには伴奏で作ったクリップがありません。</p>'; }
    bst.forEach(function (z) { x += '<div class="dxm-ptr"><span>' + esc(z.track.name) + '<small>&#x1F3B8; バンド・<b class="dxm-st ' + (z.state === "gen" ? "gen" : "edited") + '">' + BAND().STATE_LBL[z.state] + '</b></small></span><button class="modal-btn dxm-b" data-xbsec="' + esc(sec.id) + '">&#x1F3B8; バンドで差しかえ</button></div>'; });
    for (i = 0; i < list.length; i++) {
      var it = list[i], xg = it.clip.ext.xgen;
      x += '<div class="dxm-ptr"><span>' + esc(it.track.name) + '<small>' + esc((pat(xg.pat) || { name: xg.pat }).name.replace(/（.*$/, "")) + '・' + DENS[xg.dens] + '・<b class="dxm-st ' + it.state + '">' + STATE_LBL[it.state] + '</b></small></span><button class="modal-btn dxm-b" data-xaclip="' + it.clip.id + '">&#x1F501; かえる</button></div>';
    }
    // まとめて
    var m0 = M.meterAt(p, sec.tick), tl = TPLS.filter(function (T) { return T.num === m0.num && T.den === m0.den; });
    if (list.length) {
      if (!ui.atpl || !tpl(ui.atpl)) { ui.atpl = tl.length ? tl[0].id : ""; }
      x += '<div class="dxm-prev"><b>セクションの伴奏をまとめて</b><div class="dxm-opt">' + selHtml('data-xatpl aria-label="テンプレート"', tl.map(function (T) { return [T.id, plain(T.name)]; }), ui.atpl) + '</div>';
      var sp = ui.atpl ? sectionSwapPlan(p, sec.id, ui.atpl, g0().seed) : { ok: false, why: "この拍子のテンプレートがありません", items: [] };
      x += '<ul class="small dxm-alist">' + sp.items.map(function (it2) { return '<li>' + esc(it2.track.name) + ' → ' + (it2.plan ? esc(it2.plan.T2.tracks[it2.ti][4]) + '（' + esc(pat(it2.plan.pat).name.replace(/（.*$/, "")) + '）' : 'そのまま（' + esc(it2.skip) + '）') + '</li>'; }).join("") + '</ul>';
      x += sp.ok ? '<div class="dxm-go">' + pvBtn("so", "&#x25B6;&#xFE0F; いま") + pvBtn("sn", "&#x25B6;&#xFE0F; 差しかえ後") + '<button class="modal-btn dxm-b dxm-main" data-xm="secSwap">&#x1F501; ' + sp.n + ' つ差しかえる（↶ で戻せる）</button></div>' : '<p class="small">&#x26A0;&#xFE0F; ' + esc(sp.why) + '</p>';
      x += '</div>';
    }
    return x + '</div>';
  }
  function swapOpt() { var a = ui.aopt || {}; return { clip: ui.aclip, src: a.src || "pat", pat: a.pat, tpl: a.tpl, ti: a.ti, dens: a.dens, sv: a.sv, seed: a.seed }; }
  function swapHtml(h) {
    var p = h.project(), M = DM(), f = M.findClip(p, ui.aclip), a = ui.aopt || (ui.aopt = {}), xg = f.clip.ext.xgen, pl = swapPlan(p, swapOpt()), drum = M.isDrum(f.track), m0 = M.meterAt(p, f.clip.start), mk = meterKey(m0.num, m0.den), i;
    var x = '<div class="dxm-part"><div class="dxm-dtop"><button class="modal-btn dxm-b" data-xm="aBack">&#x2190; 一覧へ</button></div>';
    x += '<b class="dxm-dname">&#x1F501; 「' + esc(f.track.name) + '」を差しかえ</b><p class="small">いま: ' + esc((pat(xg.pat) || { name: xg.pat }).name) + '・' + DENS[xg.dens] + '・<b class="dxm-st ' + clipState(f.clip) + '">' + STATE_LBL[clipState(f.clip)] + '</b>。楽器・FX・音量は変えず、音符だけを差しかえます。コードは曲のコードを使います。</p>';
    x += '<div class="dxm-opt dxm-forms"><span>えらび方</span>' + chip("data-xasrc", "pat", "パターン", (a.src || "pat") === "pat") + chip("data-xasrc", "tpl", "ほかのテンプレートの同じ楽器", a.src === "tpl") + '</div>';
    if ((a.src || "pat") === "pat") {
      var cat = catOf(xg.pat), pl2 = PATS.filter(function (P) { return !!P.drum === drum && P.m.indexOf(mk) >= 0 && (drum || P.cat === cat || (cat === "str" && P.cat === "keys") || (cat === "keys" && P.cat === "str") || (cat === "bell" && P.cat === "bell")); });
      x += '<div class="dxm-opt">' + selHtml('data-xapat aria-label="パターン"', pl2.map(function (P) { return [P.id, P.name]; }), a.pat || xg.pat) + '</div>';
    } else {
      var fam = famOfTrack(f.track), opts = [];
      TPLS.forEach(function (T) { T.tracks.forEach(function (tr, j) { if (famOfTplTrack(tr) === fam) { opts.push([T.id + ":" + j, plain(T.name) + " の " + tr[4]]); } }); });
      if (!a.tpl && opts.length) { a.tpl = opts[0][0].split(":")[0]; a.ti = Number(opts[0][0].split(":")[1]); }
      x += '<div class="dxm-opt">' + selHtml('data-xatpl2 aria-label="テンプレートの楽器"', opts, a.tpl + ":" + a.ti) + '</div>';
    }
    x += '<div class="dxm-opt"><span>密度</span>' + DENS.map(function (n, j) { return chip("data-xadens", j, n, (a.dens !== undefined ? Number(a.dens) : -1) === j); }).join("") + '</div>';
    x += '<div class="dxm-opt"><span>強さ</span>' + SV.map(function (s) { return chip("data-xasv", s[0], s[1], (Number(a.sv) || Number(xg.sv) || 1) === s[0]); }).join("") + '<button class="modal-btn dxm-b" data-xm="aSeed">&#x1F3B2; ' + (a.seed || xg.seed || 1) + '</button></div>';
    if (pl.ok) {
      x += '<div class="dxm-prev small">' + (pl.spot.b0 + 1) + '〜' + (pl.spot.b0 + pl.spot.bars) + ' 小節・弾き方 ' + SECT[pl.type][0] + '・音符 ' + f.clip.notes.length + ' → ' + pl.notes.length + (pl.same ? '（いまと同じ）' : '') + '</div>';
      x += '<div class="dxm-go">' + pvBtn("ao", "&#x25B6;&#xFE0F; いま") + pvBtn("an", "&#x25B6;&#xFE0F; 差しかえ後") + '</div><div class="dxm-go">';
      if (pl.state === "gen" || pl.state === "groove") { x += (pl.state === "groove" ? '<p class="small">&#x1F30A; ノリつきです。新しいパターンの音符に、同じノリを入れなおします（重ねません）。</p>' : '') + '<button class="modal-btn dxm-b dxm-main" data-xm="aApply">&#x1F501; 差しかえる（↶ で戻せる）</button>'; } // §347 A58
      else { x += '<p class="small dxm-warn">&#x26A0;&#xFE0F; このクリップは「' + STATE_LBL[pl.state] + '」です。上書きすると、いまの音符は消えます（↶ で戻せます）。</p><button class="modal-btn dxm-b" data-xm="aForce">上書きする</button>'; }
      x += '<button class="modal-btn dxm-b" data-xm="aNew">別のトラックに作る</button><button class="modal-btn dxm-b" data-xm="aBack">やめる</button></div>';
    } else { x += '<div class="daw-msg dxm-msg">&#x26A0;&#xFE0F; ' + esc(pl.why) + '</div><div class="dxm-go"><button class="modal-btn dxm-b" data-xm="aBack">やめる</button></div>'; }
    return x + '</div>';
  }
  function clipItems(h, track, notes, start) { var p = h.project(), M = DM(), drum = M.isDrum(track), ins = drum ? null : instrument(trackSnd(track)), m0 = M.meterAt(p, start); return notesToItems(JSON.parse(JSON.stringify(notes)), ins, drum, M.bpmAt(p, start), 4, M.ticksPerBar(m0)); }
  function secItems(h, after) {
    var p = h.project(), M = DM(), secs = M.sectionsOf(p), sec = null, i, out = [];
    for (i = 0; i < secs.length; i++) { if (secs[i].id === ui.asec) { sec = secs[i]; } }
    if (!sec) { return out; }
    var sp = after ? sectionSwapPlan(p, sec.id, ui.atpl, g0().seed) : null, list = secClips(p, sec);
    for (i = 0; i < list.length; i++) {
      var it = list[i], nn = it.clip.notes;
      if (sp) { sp.items.forEach(function (z) { if (z.clip === it.clip && z.plan) { nn = z.plan.notes; } }); }
      out = out.concat(clipItems(h, it.track, nn, it.clip.start));
    }
    return out;
  }

  // ---------- §345 A6 Gorilla Chord Track（曲のコードを変えると、作ったままの伴奏が追従する）----------
  // 最後の小節を和音でのばしたか（xgen.end。v2.79 までのテンプレートのアウトロは end がなくても のばした）
  function endOf(c) { var x = c.ext.xgen; return x.end !== undefined ? !!x.end : (x.t === "outro" && !c.ext.xpart); }
  function chordName(p, id) { var k = songKey(p).key; return chordOf(k === null ? 0 : k, id).name; }
  function songBars(p) { var M = DM(), e = M.songEndTick(p), n = e > 0 ? M.tickToBar(p, e - 1).bar : 0, sc = songChords(p), k; for (k in sc) { if (sc.hasOwnProperty(k)) { n = Math.max(n, Number(k) + 1); } } M.sectionsOf(p).forEach(function (s0) { n = Math.max(n, M.tickToBar(p, s0.tick + s0.len - 1).bar); }); return Math.min(MAXB, Math.max(n, 8)); } // 制作シナリオ 2026-11-25: セクションの終わりまで（先に曲の構成を決めてもコードを入れられる）
  function clipBars(p, c) { var M = DM(); return [M.tickToBar(p, c.start).bar - 1, M.tickToBar(p, c.start + Math.max(1, c.len) - 1).bar - 1]; }
  // 同じ設定で、クリップ全体を作りなおす（cmap ＝ 新しい曲のコード）
  function regenClip(p, t, c, cmap, gvOver) {
    var x = c.ext.xgen, sp = clipSpot(p, c, cmap);
    if (!sp.ok) { return sp; }
    // §345 A22: 12/8 の曲の伴奏は、6/8 の作りで小節を 2 倍にして作る（A9-2 の meterPlan と同じ）→ 作りなおしも同じ作り（コードを変えないときは同じ音符）
    var chs12 = sp.chords, bars12 = sp.bars, met12 = sp.meter;
    if (met12 && met12.num === 12 && met12.den === 8) { chs12 = []; sp.chords.forEach(function (c0) { chs12.push(c0, c0); }); bars12 = sp.bars * 2; met12 = { num: 6, den: 8 }; }
    var r = genPart({ pat: x.pat, dens: x.dens, range: x.range || "mid", key: sp.key, kmode: sp.kmode, chords: chs12, bars: bars12, meter: met12, type: sp.type, seed: x.seed, snd: trackSnd(t), sv: Number(x.sv) > 0 ? Number(x.sv) : 1, nofill: x.nofill, end: endOf(c), flat: !x.t, gv: gvOver !== undefined ? gvOver : Number(x.gv) || 0, ar: x.ar || undefined, m12: !!(sp.meter && sp.meter.num === 12 && sp.meter.den === 8) }); // §349: 規則 xgen.ar も同じ
    if (!r.ok) { return r; }
    if (r.notes.length > 4000) { return { ok: false, why: "音符が 4000 をこえます" }; }
    if (x.gvx && clipState(c) === "groove") { // §347 A56: ノリつき ＝ 作りなおした音符に、同じノリを 1 回だけ入れなおす
      var gq = grooveOn(p, t, c, r.notes, x.gvx, null, gvOver); // §347 A60: スイングを変えたときは新しい量のスイングの前の位置で
      if (!gq.ok) { return gq; }
      return { ok: true, notes: gq.notes, base: r.notes, qz: gq.rec, gvx: x.gvx, r: r, spot: sp };
    }
    return { ok: true, notes: r.notes, r: r, spot: sp };
  }
  // 見本: edits ＝ { 小節（0 から）: コードの id }・how ＝ 手で直したクリップを "keep"（元のまま）／"newtrack"（別のトラックに作る）
  function chordPlan(p, edits, how) {
    var M = DM(), cur = songChords(p), cmap = {}, k, changed = [], ed = {}, items = [], i, j;
    for (k in cur) { if (cur.hasOwnProperty(k)) { cmap[k] = cur[k]; } }
    for (k in edits || {}) { if (edits.hasOwnProperty(k) && /^[0-9]+$/.test(k) && Number(k) < MAXB && CHORDS[edits[k]] && cmap[k] !== edits[k]) { cmap[k] = edits[k]; ed[k] = edits[k]; changed.push(Number(k)); } }
    changed.sort(function (a, b) { return a - b; });
    if (!changed.length) { return { ok: false, why: "変えたコードがありません", changed: [], items: [], n: 0, edits: {} }; }
    function hit(c) { var bb = clipBars(p, c), q; for (q = 0; q < changed.length; q++) { if (changed[q] >= bb[0] && changed[q] <= bb[1]) { return true; } } return false; }
    for (i = 0; i < p.tracks.length; i++) {
      var t = p.tracks[i];
      for (j = 0; j < t.clips.length; j++) {
        var c = t.clips[j];
        if (!hit(c)) { continue; }
        if (c.type === "audio" || M.isAudio(t)) { items.push({ track: t, clip: c, act: "none", why: "録音（変えない）" }); continue; }
        if (BAND() && BAND().isStrum(c)) { // §347 A41: 🎸 バンドのギター・ウクレレ（xgen なし・perf の sig で手直しを見る）も新しいコードの押さえ方で作りなおす
          var stb = BAND().clipState(c), rb = BAND().regenStrum(p, t, c, cmap);
          if (!rb.ok) { items.push({ track: t, clip: c, act: "none", why: rb.why, state: stb }); continue; }
          if (stb === "gen" || stb === "groove") { items.push({ track: t, clip: c, act: "regen", state: stb, notes: rb.notes, perf: rb.perf, band: rb.band, same: JSON.stringify(M.cleanNotes(rb.notes)) === JSON.stringify(c.notes) }); } // §347 A57: ノリつきも（ノリを入れなおす）
          else { items.push({ track: t, clip: c, act: how === "newtrack" ? "newtrack" : "keep", state: stb, notes: rb.notes, perf: rb.perf, band: rb.band }); }
          continue;
        }
        if (!c.ext || !c.ext.xgen || !c.ext.xgen.pat) { if (c.notes && c.notes.length) { items.push({ track: t, clip: c, act: "none", why: "伴奏で作ったものでない（自分のメロディ・手で書いた）" }); } continue; }
        if (M.isDrum(t)) { items.push({ track: t, clip: c, act: "none", why: "ドラム（コードに関係ない）" }); continue; }
        var st0 = clipState(c), rg = regenClip(p, t, c, cmap);
        if (!rg.ok) { items.push({ track: t, clip: c, act: "none", why: rg.why, state: st0 }); continue; }
        if (st0 === "gen" || st0 === "groove") { items.push({ track: t, clip: c, act: "regen", state: st0, notes: rg.notes, rg: rg, same: JSON.stringify(M.cleanNotes(rg.notes)) === JSON.stringify(c.notes) }); } // §347 A56: ノリつきも（ノリを入れなおす）
        else { items.push({ track: t, clip: c, act: how === "newtrack" ? "newtrack" : "keep", state: st0, notes: rg.notes, rg: rg }); }
      }
    }
    var n = items.filter(function (x) { return x.act === "regen" || x.act === "newtrack"; }).length;
    return { ok: true, edits: ed, changed: changed, items: items, n: n, cmap: cmap };
  }
  function chordApply(p, pl, key, kmode) {
    var M = DM(), n = 0, i;
    if (songKey(p).key === null && key !== undefined && key !== null) { p.ext.xmKey = key; if (kmode === "min") { p.ext.xmMode = "min"; } }
    putChords(p, pl.edits, true);
    for (i = 0; i < pl.items.length; i++) {
      var it = pl.items[i];
      if (it.perf && BAND()) { // §347 A41: バンドのギター・ウクレレ
        if (it.act === "regen") { BAND().putStrum(it.clip, it.notes, it.perf, it.band); n++; } // §347 A57: band（ノリの層 gvx・その指紋）も
        else if (it.act === "newtrack") { var t3 = makeTrack(p, trackSnd(it.track) || "xm-steel", (it.track.name + "（新しいコード）").substring(0, 30)); if (t3) { var nc3 = M.newMidiClip(p, t3, it.clip.start, it.clip.len, [], it.clip.ext.name || ""), bd3 = JSON.parse(JSON.stringify(it.clip.ext.band)); delete bd3.gvx; BAND().putStrum(nc3, it.notes, it.perf, bd3); n++; } }
        continue;
      }
      if (it.act === "regen") { var e0 = endOf(it.clip); putGen(it.clip, it.rg || { notes: it.notes }, { end: e0 ? 1 : 0 }); n++; } // §347 A56: ノリつきは ノリのあとの音符・記録・指紋
      else if (it.act === "newtrack") {
        var t2 = makeTrack(p, trackSnd(it.track) || "xm-warmpiano", (it.track.name + "（新しいコード）").substring(0, 30));
        if (!t2) { continue; }
        var nc = M.newMidiClip(p, t2, it.clip.start, it.clip.len, JSON.parse(JSON.stringify(it.notes)), it.clip.ext.name || "");
        nc.ext.xgen = JSON.parse(JSON.stringify(it.clip.ext.xgen)); delete nc.ext.xgen.h; delete nc.ext.xgen.gvx; stampClip(nc, { end: endOf(it.clip) ? 1 : 0 }); n++; // 手で直したクリップの別トラック ＝ 作ったまま（手で直す前にノリがあっても、記録は持ってこない）
      }
    }
    return { ok: true, n: n };
  }
  // ---------- §345 A19: その場でコードを変える（アレンジの画面から）----------
  // コード名（絶対: Dm7・D/F#・B♭maj7 など）→ 曲のキーでのコードの id。合うものが無いときは理由を返す（近いコードに勝手に変えない）
  var NOTE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function notePc(s) { var m = /^([A-Ga-g])([#♯b♭]?)$/.exec(String(s || "")); if (!m) { return null; } var pc = NOTE_PC[m[1].toUpperCase()]; if (m[2] === "#" || m[2] === "♯") { pc++; } if (m[2] === "b" || m[2] === "♭") { pc--; } return (pc + 12) % 12; }
  var QUAL = { "": "", "M": "", "maj": "", "m": "m", "min": "m", "-": "m", "7": "7", "dom7": "7", "m7": "m7", "min7": "m7", "-7": "m7", "maj7": "maj7", "M7": "maj7", "Δ": "maj7", "Δ7": "maj7", "△": "maj7", "△7": "maj7", "sus4": "sus4", "sus": "sus4", "7sus4": "7sus4", "7sus": "7sus4", "add9": "add9", "dim": "dim", "°": "dim", "o": "dim", "m7b5": "m7♭5", "m7-5": "m7♭5", "ø": "m7♭5", "ø7": "m7♭5", "m7♭5": "m7♭5" };
  function chordParse(p, text) {
    var kk = chordKeyOf(p), raw = String(text || "").replace(/\s+/g, "").replace(/（|）/g, ""), mm = /^([A-Ga-g][#♯b♭]?)([^/]*)(?:\/([A-Ga-g][#♯b♭]?))?$/.exec(raw);
    if (!raw) { return { ok: false, why: "コード名を入れてください（例: Dm7・D/F#・Bm・G7）" }; }
    if (!mm) { return { ok: false, why: "「" + raw + "」はコード名として読めません（例: Dm7・D/F#・Bm・G7）" }; }
    var root = notePc(mm[1]), q0 = mm[2].replace(/♭/g, "b"), qual = QUAL.hasOwnProperty(q0) ? QUAL[q0] : (QUAL.hasOwnProperty(q0.toLowerCase()) && q0.length > 1 ? QUAL[q0.toLowerCase()] : null);
    if (qual === null) { return { ok: false, why: "「" + mm[2] + "」の種類のコードは、伴奏の作り方にありません（使える種類: 長三和音・m・7・m7・maj7・sus4・7sus4・add9・dim・m7♭5 とオンコード）。ほかのコードに勝手には変えません" }; }
    var bass = mm[3] ? notePc(mm[3]) : null, bOff = bass === null || bass === root ? null : (bass - root + 12) % 12, iv = (root - kk.key + 12) % 12, hits = [], id;
    for (id in CHORDS) { if (CHORDS.hasOwnProperty(id)) { var c = CHORDS[id]; if (c[0] === iv && c[2] === qual && (c[3] === undefined ? bOff === null : c[3] === bOff)) { hits.push(id); } } }
    if (!hits.length) { return { ok: false, why: "「" + raw + "」は、この曲のキー（" + KEYS[kk.key] + (kk.kmode === "min" ? " マイナー" : " メジャー") + "）の伴奏の作り方にないコードです。下の候補から選ぶか、ちがう書き方をためしてください（ほかのコードに勝手には変えません）" }; }
    var list = CHORD_LISTS[kk.kmode] || CHORD_LISTS.maj, best = hits.filter(function (h0) { return list.indexOf(h0) >= 0; })[0] || hits[0];
    return { ok: true, id: best, name: chordOf(kk.key, best).name, label: chordLabel(best) };
  }
  // 候補（キーの種類の一覧の順・名前つき）
  function chordCands(p) { var kk = chordKeyOf(p), list = CHORD_LISTS[kk.kmode] || CHORD_LISTS.maj; return list.map(function (id) { return { id: id, name: chordOf(kk.key, id).name, label: chordLabel(id) }; }); }
  // 1 小節を変える見本（曲は変えない）→ { ok, why, plan, regen: [トラック名], same: [...], keep: [...], none: [{ name, why }], edited }
  function chordQuickPlan(p, bar, id, how) {
    var ed = {}; ed[bar] = id;
    var pl = chordPlan(p, ed, how === "newtrack" ? "newtrack" : "keep");
    if (!pl.ok) { return pl; }
    var o = { ok: true, plan: pl, regen: [], same: [], keep: [], newtrack: [], none: [], edited: 0 };
    pl.items.forEach(function (it) {
      var nm = it.track.name;
      if (it.act === "regen") { (it.same ? o.same : o.regen).push(nm); }
      else if (it.act === "keep") { o.keep.push(nm); o.edited++; }
      else if (it.act === "newtrack") { o.newtrack.push(nm); o.edited++; }
      else { o.none.push({ name: nm, why: it.why }); }
    });
    return o;
  }
  function chordQuickApply(p, q) { var kk = chordKeyOf(p); return chordApply(p, q.plan, kk.key, kk.kmode); }
  // 伴奏から読みとる（作ったときの進行・コードのない曲のため）
  function deriveChords(p) {
    var M = DM(), out = {}, i, j, q;
    for (i = 0; i < p.tracks.length; i++) {
      var t = p.tracks[i];
      if (M.isDrum(t) || t.kind !== "midi") { continue; }
      for (j = 0; j < t.clips.length; j++) {
        var c = t.clips[j], x = c.ext && c.ext.xgen;
        if (!x || !x.pat || c.type === "audio") { continue; }
        var bb = clipBars(p, c), n = bb[1] - bb[0] + 1, cs = chordsFor(x.prog || "p1", n, x.custom, x.mode);
        for (q = 0; q < n; q++) { if (out[bb[0] + q] === undefined && bb[0] + q < MAXB) { out[bb[0] + q] = cs[q]; } }
      }
    }
    return out;
  }
  function chordOpen(bar) { ui.tab = "chord"; ui.cedit = {}; ui.csel = { a: Math.max(0, Math.round(Number(bar)) || 0), b: Math.max(0, Math.round(Number(bar)) || 0) }; ui.msg = ""; }
  function chordKeyOf(p) { var sk = songKey(p); return sk.key !== null ? { key: sk.key, kmode: sk.kmode, song: true } : { key: ui.ckey || 0, kmode: ui.ckm === "min" ? "min" : "maj", song: false }; }
  function chordTab(h) {
    var p = h.project(), M = DM(), kk = chordKeyOf(p), cur = songChords(p), ed = ui.cedit || (ui.cedit = {}), nb = songBars(p), secs = M.sectionsOf(p), groups = [], i, b, x = '<div class="dxm-chordtab">';
    var hasGen = p.tracks.some(function (t) { return t.clips.some(function (c) { return c.ext && c.ext.xgen && c.ext.xgen.pat; }); });
    x += '<p class="small">曲のコード（小節ごと）。変えると、変えた小節にかかる「作ったまま」の伴奏だけを、同じ弾き方のまま新しいコードで作りなおします。自分のメロディ・録音・手で直したクリップは変えません。</p>';
    if (!kk.song) { x += '<div class="dxm-opt dxm-tkey"><span>キー</span>' + selHtml('data-xckey aria-label="キー"', KEYS.map(function (k2, j) { return [j, k2]; }), kk.key) + MODES.map(function (m) { return chip("data-xckm", m[0], m[1], kk.kmode === m[0]); }).join("") + '</div>'; }
    else { x += '<p class="small">キー: ' + KEYS[kk.key] + ' ' + modeName(kk.kmode) + '</p>'; }
    if (!Object.keys(cur).length) { x += '<p class="small dxm-note">この曲には、まだコードがありません。' + (hasGen ? '<button class="modal-btn dxm-b" data-xm="cDerive">伴奏から読みとる</button>' : '') + ' 小節を選んで、コードを選ぶか進行で埋めてください。</p>'; }
    if (secs.length) { for (i = 0; i < secs.length; i++) { var a0 = M.tickToBar(p, secs[i].tick).bar - 1, a1 = M.tickToBar(p, secs[i].tick + secs[i].len).bar - 2; groups.push([esc(secs[i].name), a0, Math.min(a1, nb - 1)]); } }
    else { for (b = 0; b < nb; b += 8) { groups.push([(b + 1) + "〜", b, Math.min(b + 7, nb - 1)]); } }
    var sel = ui.csel, lo = sel ? Math.min(sel.a, sel.b) : -1, hi = sel ? Math.max(sel.a, sel.b) : -1;
    for (i = 0; i < groups.length; i++) {
      x += '<div class="dxm-cgrp"><span class="small">' + groups[i][0] + '</span><div class="dxm-cbars">';
      for (b = groups[i][1]; b <= groups[i][2]; b++) { var id = ed[b] || cur[b]; x += '<button class="dxm-cbar' + (b >= lo && b <= hi ? " on" : "") + (ed[b] ? " edit" : "") + '" data-xcbar="' + b + '"><small>' + (b + 1) + '</small>' + (id ? esc(chordOf(kk.key, id).name) : "—") + '</button>'; }
      x += '</div></div>';
    }
    if (sel) {
      var cl = CHORD_LISTS[kk.kmode] || CHORD_LISTS.maj, pick = ui.cpick && CHORDS[ui.cpick] ? ui.cpick : (ed[lo] || cur[lo] || cl[0]);
      if (cl.indexOf(pick) < 0) { cl = cl.concat([pick]); }
      x += '<div class="dxm-prev"><b>' + (lo + 1) + (hi > lo ? "〜" + (hi + 1) : "") + ' 小節</b><div class="dxm-opt">' + selHtml('data-xcpick aria-label="コード"', cl.map(function (c) { return [c, chordOf(kk.key, c).name + " (" + chordLabel(c) + ")"]; }), pick) + '<button class="modal-btn dxm-b" data-xm="cSet">このコードにする</button></div>' +
        '<div class="dxm-opt">' + selHtml('data-xcprog aria-label="進行"', PROGS.map(function (q) { return [q[0], q[1]]; }), ui.cprog || "p1") + '<button class="modal-btn dxm-b" data-xm="cFill">進行で埋める</button><button class="modal-btn dxm-b" data-xm="cReset">元にもどす</button></div></div>';
    }
    if (Object.keys(ed).length) {
      var pl = chordPlan(p, ed, ui.chow);
      if (pl.ok) {
        var gen = pl.items.filter(function (z) { return z.act === "regen"; }), kp = pl.items.filter(function (z) { return z.act === "keep" || z.act === "newtrack"; }), no = pl.items.filter(function (z) { return z.act === "none"; });
        x += '<div class="dxm-prev"><b>コードを変える小節: ' + pl.changed.map(function (q) { return q + 1; }).join("・") + '</b><ul class="small dxm-alist">' +
          '<li>作りなおす（作ったまま）: ' + (gen.length ? gen.map(function (z) { return esc(z.track.name); }).join("・") : "なし") + '</li>' +
          (kp.length ? '<li>手で直した・確かめられない: ' + kp.map(function (z) { return esc(z.track.name); }).join("・") + '</li>' : '') +
          (no.length ? '<li>変えない: ' + no.map(function (z) { return esc(z.track.name) + "（" + esc(z.why) + "）"; }).join("・") + '</li>' : '') + '</ul>';
        if (kp.length) { x += '<div class="dxm-opt"><span>手で直したもの</span>' + chip("data-xchow", "keep", "元のまま", ui.chow !== "newtrack") + chip("data-xchow", "newtrack", "別のトラックに作る", ui.chow === "newtrack") + '</div>'; }
        x += '<div class="dxm-go">' + pvBtn("c", "&#x25B6;&#xFE0F; 試聴") + '<button class="modal-btn dxm-b dxm-main" data-xm="cApply">&#x1F3BC; コードを変えて作りなおす（↶ で戻せる）</button><button class="modal-btn dxm-b" data-xm="cCancel">やめる</button></div></div>';
      } else { x += '<p class="small">' + esc(pl.why) + '</p><div class="dxm-go"><button class="modal-btn dxm-b" data-xm="cCancel">やめる</button></div>'; }
    }
    return x + '</div>';
  }
  function chordItems(h) {
    var p = h.project(), M = DM(), pl = chordPlan(p, ui.cedit, ui.chow), out = [];
    if (!pl.ok) { return out; }
    var fb = pl.changed[0], base = M.barToTick(p, fb), m0 = M.meterAt(p, base), tpb = M.ticksPerBar(m0), end = base + 4 * tpb;
    pl.items.forEach(function (it) {
      if (!it.notes) { return; }
      var ns = [], q; for (q = 0; q < it.notes.length; q++) { var a = it.clip.start + it.notes[q][0]; if (a >= base && a < end) { ns.push([a - base, it.notes[q][1], it.notes[q][2], it.notes[q][3]]); } }
      var drum = M.isDrum(it.track), ins = drum ? null : instrument(trackSnd(it.track));
      out = out.concat(notesToItems(ns, ins, drum, M.bpmAt(p, base), 4, tpb));
    });
    return out;
  }

  // ---------- §345 A9-1 Gorilla Groove Track（テンポ・グルーヴ）----------
  var GROOVES = [["straight", "ストレート", 0], ["light", "軽いスイング", 40], ["strong", "強いスイング", 75], ["shuffle", "シャッフル（3 連）", 100]];
  function swingTicks(amt) { return Math.round(160 * clamp(Number(amt) || 0, 0, 100) / 100); } // 8 分の裏を何 tick 後ろへ（100 ＝ 160 ＝ 3 連の位置 640）
  // 音符にグルーヴをつける（拍は 4 分音符の 960 tick・x/4 の拍子だけ）。ドラムは 16 分の格子から出さない
  function applyGroove(notes, drum, amt) {
    var a = clamp(Number(amt) || 0, 0, 100), i;
    if (!(a > 0)) { return notes; }
    var dt = drum ? (a >= 60 ? 240 : 0) : swingTicks(a);
    if (!dt) { return notes; }
    for (i = 0; i < notes.length; i++) { var x = notes[i]; if (x[0] % 960 === 480) { x[0] += dt; if (!drum) { x[1] = Math.max(1, x[1] - dt); } } }
    notes.sort(function (p1, p2) { return p1[0] - p2[0] || p1[2] - p2[2]; });
    var seen = {}, out = [];
    for (i = 0; i < notes.length; i++) { var k = notes[i][0] + ":" + notes[i][2]; if (!seen[k]) { seen[k] = 1; out.push(notes[i]); } }
    notes.length = 0; for (i = 0; i < out.length; i++) { notes.push(out[i]); }
    if (!drum) { trimOverlaps(notes); }
    return notes;
  }
  function songGroove(p) { var v = p && p.ext ? Number(p.ext.xmGroove) : 0; return v > 0 && v <= 100 ? Math.round(v) : 0; }
  function grooveName(amt) { var i, best = GROOVES[0]; for (i = 0; i < GROOVES.length; i++) { if (Math.abs(GROOVES[i][2] - amt) < Math.abs(best[2] - amt)) { best = GROOVES[i]; } } return amt > 0 ? best[1].replace(/（.*$/, "") + "（" + amt + "）" : "ストレート"; }
  function songSecs(p) { var M = DM(); return M.tickToSec(p, M.songEndTick(p)); }
  // 見本: o = { bpm（新しいはじめの BPM・なければ変えない）, amt（グルーヴの量・なければ変えない） }
  function groovePlan(p, o) {
    var M = DM(), pts = M.tempoList(p), b0 = pts[0].bpm, nb = o && o.bpm !== undefined && o.bpm !== null && o.bpm !== "" ? Math.round(Number(o.bpm)) : b0, cur = songGroove(p), amt = o && o.amt !== undefined && o.amt !== null && o.amt !== "" ? clamp(Math.round(Number(o.amt)), 0, 100) : cur, items = [], i, j, warn = [];
    if (!(nb >= 20 && nb <= 400)) { return { ok: false, why: "BPM は 20〜400 です" }; }
    var ratio = nb / b0, newPts = pts.map(function (x, k) { return { tick: x.tick, bpm: k === 0 ? nb : clamp(Math.round(x.bpm * ratio), 20, 400) }; });
    var tempoChange = nb !== b0, grooveChange = amt !== cur;
    if (!tempoChange && !grooveChange) { return { ok: false, why: "テンポもグルーヴも、いまと同じです", bpm: nb, amt: amt }; }
    var hasAudio = p.tracks.some(function (t) { return M.isAudio(t) || t.clips.some(function (c) { return c.type === "audio"; }); });
    if (tempoChange && hasAudio) { warn.push("録音（オーディオ）は のびちぢみしません。はじまりの小節は同じですが、音の長さは秒のままなので、テンポとずれます"); }
    if (grooveChange) {
      for (i = 0; i < p.tracks.length; i++) {
        var t = p.tracks[i];
        for (j = 0; j < t.clips.length; j++) {
          var c = t.clips[j];
          if (c.type === "audio" || M.isAudio(t)) { items.push({ track: t, clip: c, act: "none", why: "録音（変えない）" }); continue; }
          if (BAND() && BAND().isStrum(c)) { // §347 A49: バンドのギター・ウクレレ（ストロークごと後ろへ ＝ 弦の時間差はそのまま）
            var stb = BAND().clipState(c), mb = M.meterAt(p, c.start);
            if (mb.den !== 4) { items.push({ track: t, clip: c, act: "none", why: mb.num + "/" + mb.den + " はもともと 3 つずつのノリなので変えない" }); continue; }
            if (stb !== "gen" && stb !== "groove") { items.push({ track: t, clip: c, act: "keep", why: BAND().STATE_LBL[stb], state: stb }); continue; } // §347 A60: ノリつきも（regenStrum が新しいスイングの音符にノリを入れなおす）
            var rbg = BAND().regenStrum(p, t, c, songChords(p), amt);
            if (!rbg.ok) { items.push({ track: t, clip: c, act: "none", why: rbg.why }); continue; }
            items.push({ track: t, clip: c, act: "regen", notes: rbg.notes, perf: rbg.perf, band: rbg.band, state: stb }); continue;
          }
          if (!c.ext || !c.ext.xgen || !c.ext.xgen.pat) { if (c.notes && c.notes.length) { items.push({ track: t, clip: c, act: "none", why: "伴奏で作ったものでない（自分のメロディ・手で書いた）" }); } continue; }
          var st0 = clipState(c), m0 = M.meterAt(p, c.start);
          if (m0.den !== 4) { items.push({ track: t, clip: c, act: "none", why: m0.num + "/" + m0.den + " はもともと 3 つずつのノリなので変えない" }); continue; }
          if (st0 !== "gen" && st0 !== "groove") { items.push({ track: t, clip: c, act: "keep", why: STATE_LBL[st0], state: st0 }); continue; } // §347 A60: ノリつきも（regenClip が新しいスイングの音符にノリを入れなおす）
          var rg = regenClip(p, t, c, null, amt);
          if (!rg.ok) { items.push({ track: t, clip: c, act: "none", why: (st0 === "groove" ? "🌊 ノリを入れなおせないので変えない（" : "") + rg.why + (st0 === "groove" ? "）" : "") }); continue; }
          items.push({ track: t, clip: c, act: "regen", notes: rg.notes, rg: rg, state: st0, drum: M.isDrum(t) });
        }
      }
      if (amt > 0 && amt < 60 && items.some(function (z) { return z.drum && z.act === "regen"; })) { warn.push("ドラムは 16 分の格子の上のまま（軽いスイングではまっすぐ・60 以上で 3:1）"); }
    }
    var after = tempoChange ? M.tickToSec({ tempo: { points: newPts, meters: p.tempo.meters }, tracks: p.tracks }, M.songEndTick(p)) : songSecs(p);
    return { ok: true, bpm: nb, bpm0: b0, amt: amt, amt0: cur, points: newPts, tempoChange: tempoChange, grooveChange: grooveChange, items: items, n: items.filter(function (z) { return z.act === "regen"; }).length, warn: warn, secs0: songSecs(p), secs1: after };
  }
  function grooveApply(p, pl) {
    var M = DM(), n = 0, i;
    if (pl.tempoChange) { p.tempo.points = JSON.parse(JSON.stringify(pl.points)); }
    if (pl.grooveChange) {
      if (!p.ext || typeof p.ext !== "object") { p.ext = {}; }
      if (pl.amt > 0) { p.ext.xmGroove = pl.amt; } else { delete p.ext.xmGroove; }
      for (i = 0; i < pl.items.length; i++) { var it = pl.items[i]; if (it.act !== "regen") { continue; } if (it.perf && BAND()) { BAND().putStrum(it.clip, it.notes, it.perf, it.band); n++; continue; } var e0 = endOf(it.clip); putGen(it.clip, it.rg || { notes: it.notes }, { gv: pl.amt, end: e0 ? 1 : 0 }); n++; } // §347 A60: ノリつきはノリの層・記録・指紋も
    }
    return { ok: true, n: n };
  }
  function grooveOpt(p) { return { bpm: ui.gbpm, amt: ui.gamt }; }
  function grooveTab(h) {
    var p = h.project(), M = DM(), b0 = M.tempoList(p)[0].bpm, nb = ui.gbpm !== null && ui.gbpm !== undefined ? ui.gbpm : b0, cur = songGroove(p), amt = ui.gamt !== null && ui.gamt !== undefined ? ui.gamt : cur, pl = groovePlan(p, grooveOpt(p)), x = '<div class="dxm-groove">';
    x += '<p class="small">テンポとノリ（グルーヴ）を変えます。作ったままの伴奏だけを、同じ弾き方のまま作りなおします。自分のメロディ・録音・手で直したクリップは変えません。</p>';
    x += '<div class="dxm-opt"><span>テンポ</span><button class="modal-btn dxm-b" data-xm="gBpm-5">&#x2212;5</button><button class="modal-btn dxm-b" data-xm="gBpm-1">&#x2212;1</button><input type="number" class="dxm-gbpm" min="20" max="400" value="' + nb + '" aria-label="BPM"><button class="modal-btn dxm-b" data-xm="gBpm+1">&#xFF0B;1</button><button class="modal-btn dxm-b" data-xm="gBpm+5">&#xFF0B;5</button></div>';
    x += '<p class="small">いま BPM ' + b0 + '・' + mmss(songSecs(p)) + (nb !== b0 ? ' → BPM ' + nb + '・' + (pl.ok ? mmss(pl.secs1) : '') : '') + '</p>';
    x += '<div class="dxm-opt dxm-forms"><span>グルーヴ</span>' + GROOVES.map(function (g) { return chip("data-xgv", g[2], g[1], amt === g[2]); }).join("") + '</div>';
    x += '<div class="dxm-opt"><span>量 ' + amt + '</span><input type="range" class="dm-fader dxm-gamt" min="0" max="100" step="5" value="' + amt + '" aria-label="スイングの量"></div>';
    x += '<p class="small">いま: ' + grooveName(cur) + '</p>';
    if (pl.ok) {
      var rg = pl.items.filter(function (z) { return z.act === "regen"; }), kp = pl.items.filter(function (z) { return z.act === "keep"; }), no = pl.items.filter(function (z) { return z.act === "none"; });
      x += '<div class="dxm-prev"><b>' + (pl.tempoChange ? 'テンポ ' + pl.bpm0 + ' → ' + pl.bpm : '') + (pl.tempoChange && pl.grooveChange ? '・' : '') + (pl.grooveChange ? 'グルーヴ ' + grooveName(pl.amt0) + ' → ' + grooveName(pl.amt) : '') + '</b>';
      if (pl.grooveChange) { x += '<ul class="small dxm-alist"><li>作りなおす: ' + (rg.length ? rg.length + ' クリップ（' + uniqNames(rg) + '）' : 'なし') + '</li>' + (kp.length ? '<li>手で直した・確かめられない（変えない）: ' + uniqNames(kp) + '</li>' : '') + (no.length ? '<li>変えない: ' + no.map(function (z) { return esc(z.track.name) + "（" + esc(z.why) + "）"; }).filter(function (v, k, a) { return a.indexOf(v) === k; }).join("・") + '</li>' : '') + '</ul>'; }
      x += pl.warn.map(function (w) { return '<p class="small dxm-warn">&#x26A0;&#xFE0F; ' + esc(w) + '</p>'; }).join("");
      x += '<div class="dxm-go">' + pvBtn("go", "&#x25B6;&#xFE0F; いま") + pvBtn("gn", "&#x25B6;&#xFE0F; 変えた後") + '<button class="modal-btn dxm-b dxm-main" data-xm="gApply">&#x1F941; 変える（↶ で戻せる）</button><button class="modal-btn dxm-b" data-xm="gCancel">やめる</button></div></div>';
    } else { x += '<p class="small">' + esc(pl.why) + '</p>'; }
    return x + meterHtml(h) + '</div>';
  }
  function uniqNames(list) { var o = []; list.forEach(function (z) { var n = z.track.name; if (o.indexOf(n) < 0) { o.push(n); } }); return o.map(esc).join("・"); }
  // 試聴: はじめのサビ（なければ 1 小節目）から 4 小節。after ＝ 変えた後
  function grooveItems(h, after) {
    var p = h.project(), M = DM(), pl = after ? groovePlan(p, grooveOpt(p)) : null, secs = M.sectionsOf(p), base = 0, i, out = [];
    for (i = 0; i < secs.length; i++) { if (/サビ/.test(secs[i].name)) { base = secs[i].tick; break; } }
    var m0 = M.meterAt(p, base), tpb = M.ticksPerBar(m0), end = base + 4 * tpb, bpm = after && pl && pl.ok ? Math.round(M.bpmAt(p, base) * pl.bpm / pl.bpm0) : M.bpmAt(p, base);
    p.tracks.forEach(function (t) {
      if (M.isAudio(t) || t.mute) { return; }
      t.clips.forEach(function (c) {
        if (c.type === "audio" || !c.notes) { return; }
        var ns = c.notes; if (pl && pl.ok) { pl.items.forEach(function (z) { if (z.clip === c && z.act === "regen") { ns = z.notes; } }); }
        var list = [], q; for (q = 0; q < ns.length; q++) { var a = c.start + ns[q][0]; if (a >= base && a < end) { list.push([a - base, ns[q][1], ns[q][2], ns[q][3]]); } }
        if (!list.length) { return; }
        var drum = M.isDrum(t), ins = drum ? null : (t.instrument && t.instrument.type === "sample" ? t.instrument : instrument(trackSnd(t)) || t.instrument);
        out = out.concat(notesToItems(list, ins, drum, bpm, 4, tpb));
      });
    });
    return out;
  }

  // ---------- §345 A9-2 拍子の変換（新しい曲として作る・元の曲はそのまま）----------
  var METERS = [[4, 4], [3, 4], [6, 8], [12, 8]];
  // 新しい拍子で使えないパターンの代わり（種類ごと）
  var PATMAP = {
    "3/4": { keys: "waltzPiano", bass: "waltzBass", drum: "waltzDrums", sleigh: "sleighWaltz", str: "stringsLong", bell: "bellObb" },
    "6/8": { keys: "sixEightPiano", bass: "balladBass", drum: "drums68", sleigh: "sleigh68", str: "stringsLong", bell: "bellObb" },
    "4/4": { keys: "popPiano8", bass: "bassRoot5", drum: "pop8", sleigh: "sleigh8", str: "stringsLong", bell: "bellObb" }
  };
  function patFor(pid, mk, snd) {
    var P = pat(pid), gen = mk === "12/8" ? "6/8" : mk;
    if (P && P.m.indexOf(gen) >= 0) { return pid; }
    var cat = P ? P.cat : "keys", sleigh = snd === "xm-sleigh" || pid.indexOf("sleigh") === 0;
    return PATMAP[gen][sleigh ? "sleigh" : cat] || PATMAP[gen].keys;
  }
  // 見本: o = { num, den, melody（自分のメロディを小節ごとに写す） }
  function meterPlan(p, o) {
    var M = DM(), ms = p.tempo && p.tempo.meters ? p.tempo.meters : [{ tick: 0, num: 4, den: 4 }], num = Math.round(Number(o && o.num)), den = Math.round(Number(o && o.den)), mk = num + "/" + den, i, j, k;
    if (!METERS.some(function (m) { return m[0] === num && m[1] === den; })) { return { ok: false, why: "変えられる拍子は 4/4・3/4・6/8・12/8 です" }; }
    if (ms.length > 1) { return { ok: false, why: "途中で拍子が変わる曲は、まだ変換できません（拍子がひとつの曲だけ）" }; }
    var m0 = ms[0]; if (m0.num === num && m0.den === den) { return { ok: false, why: "いまと同じ拍子です" }; }
    var bars = M.tickToBar(p, Math.max(1, M.songEndTick(p)) - 1).bar, tracks = [], skipped = [], dropped = 0, sk = songKey(p), cm = songChords(p);
    if (!Object.keys(cm).length) { cm = deriveChords(p); }
    var gen = mk === "12/8" ? { num: 6, den: 8 } : { num: num, den: den }, twice = mk === "12/8";
    var tpbN = Math.round(num * PPQ * 4 / den);
    for (i = 0; i < p.tracks.length; i++) {
      var t = p.tracks[i], row = { src: t, clips: [], kind: "" };
      if (M.isAudio(t)) { skipped.push(esc(t.name) + "（録音は元の曲に残る）"); continue; }
      for (j = 0; j < t.clips.length; j++) {
        var c = t.clips[j], b0 = M.tickToBar(p, c.start).bar - 1, nb = Math.max(1, Math.round(c.len / M.ticksPerBar(m0)));
        if (c.type === "audio") { continue; }
        if (c.ext && c.ext.xgen && c.ext.xgen.pat) {
          var x = c.ext.xgen, np = patFor(x.pat, mk, trackSnd(t)), chs = [];
          for (k = 0; k < nb; k++) { var ch0 = cm[b0 + k] || chordsFor(x.prog || "p1", nb, x.custom, x.mode)[k]; chs.push(ch0); if (twice) { chs.push(ch0); } }
          var sp = SECT[x.t] ? x.t : "A";
          var r = genPart({ pat: np, dens: x.dens, range: x.range || "mid", key: x.key !== undefined ? x.key : (sk.key || 0), kmode: x.mode === "min" ? "min" : sk.kmode, chords: chs, bars: twice ? nb * 2 : nb, meter: gen, type: sp, seed: x.seed, snd: trackSnd(t), sv: Number(x.sv) > 0 ? Number(x.sv) : 1, nofill: x.nofill, end: endOf(c), flat: !x.t, gv: den === 4 ? Number(x.gv) || 0 : 0 });
          if (!r.ok) { skipped.push(esc(t.name) + "（" + esc(r.why) + "）"); continue; }
          row.clips.push({ bar: b0, bars: nb, notes: r.notes, set: r.set, name: c.ext.name || "", from: x.pat, to: np, state: clipState(c), t: x.t, end: endOf(c), gv: den === 4 ? Number(x.gv) || 0 : 0 });
          row.kind = "gen";
        } else if (o && o.melody && c.notes && c.notes.length) {
          var tpbO = M.ticksPerBar(m0), ns = [];
          for (k = 0; k < c.notes.length; k++) { var n0 = c.notes[k], abs = c.start + n0[0], bb = Math.floor(abs / tpbO), off = abs - bb * tpbO; if (off >= tpbN) { dropped++; continue; } ns.push([(bb - b0) * tpbN + off, Math.max(1, Math.min(n0[1], tpbN - off)), n0[2], n0[3]]); }
          row.clips.push({ bar: b0, bars: nb, notes: ns, name: c.ext && c.ext.name || "", copy: true });
          row.kind = row.kind || "copy";
        }
      }
      if (row.clips.length || (!row.kind && i === 0)) { tracks.push(row); }
    }
    return { ok: true, num: num, den: den, mk: mk, bars: bars, tracks: tracks, skipped: skipped, dropped: dropped, chords: cm, key: sk.key, kmode: sk.kmode, from: m0.num + "/" + m0.den };
  }
  // 新しい曲を作る（元の曲は変えない）
  function meterProject(p, pl) {
    var M = DM(), np = M.newProject({ name: (p.name + "（" + pl.mk + "）").substring(0, 30), bpm: M.tempoList(p)[0].bpm }), i, k, ms = M.sectionsOf(p);
    np.tempo.meters[0].num = pl.num; np.tempo.meters[0].den = pl.den;
    M.tempoList(p).slice(1).forEach(function (x) { var b = M.tickToBar(p, x.tick); if (b.beat === 1 && b.sub === 0) { np.tempo.points.push({ tick: M.barToTick(np, b.bar - 1), bpm: x.bpm }); } });
    np.ext.xmKey = pl.key !== null ? pl.key : 0; if (pl.kmode === "min") { np.ext.xmMode = "min"; }
    putChords(np, pl.chords, true);
    if (pl.den === 4 && songGroove(p) > 0) { np.ext.xmGroove = songGroove(p); }
    for (i = 0; i < pl.tracks.length; i++) {
      var row = pl.tracks[i], src = row.src, t = M.newTrack(np, src.name, JSON.parse(JSON.stringify(src.instrument)));
      if (!t) { break; }
      ["vol", "pan", "mute", "solo"].forEach(function (f) { if (src[f] !== undefined) { t[f] = src[f]; } });
      if (src.fx) { t.fx = JSON.parse(JSON.stringify(src.fx)); } if (src.sends) { t.sends = JSON.parse(JSON.stringify(src.sends)); } t.ext = JSON.parse(JSON.stringify(src.ext || {}));
      for (k = 0; k < row.clips.length; k++) {
        var cl = row.clips[k], c = M.newMidiClip(np, t, M.barToTick(np, cl.bar), cl.bars * M.ticksPerBar(np.tempo.meters[0]), JSON.parse(JSON.stringify(cl.notes)), cl.name);
        if (!cl.copy) { c.ext.xgen = xgenOf(cl.set); stampClip(c, { t: cl.t, end: cl.end ? 1 : 0, gv: cl.gv || undefined }); }
      }
    }
    for (i = 0; i < ms.length; i++) { var a0 = M.tickToBar(p, ms[i].tick).bar, a1 = M.tickToBar(p, ms[i].tick + ms[i].len).bar; M.addSection(np, { name: ms[i].name, bar: a0, bars: Math.max(1, a1 - a0), color: ms[i].color }); }
    return { ok: true, project: np };
  }
  function meterHtml(h) {
    var p = h.project(), M = DM(), m0 = M.meterAt(p, 0), x = '<div class="dxm-prev"><b>拍子を変える（新しい曲を作る）</b><p class="small">いま ' + m0.num + '/' + m0.den + '。新しい拍子の伴奏で作りなおした曲を、新しく作ります（いまの曲はそのまま残ります）。セクション・曲のコード・テンポ・楽器は小節の位置で引きつぎます。</p>';
    x += '<div class="dxm-opt dxm-forms"><span>新しい拍子</span>' + METERS.map(function (m) { var k = m[0] + "/" + m[1]; return chip("data-xmeter", k, k, ui.gmeter === k); }).join("") + '</div>';
    x += '<div class="dxm-opt"><span>自分のメロディ</span>' + chip("data-xmmel", "0", "入れない", !ui.gmel) + chip("data-xmmel", "1", "小節ごとに写す", !!ui.gmel) + '</div>';
    if (ui.gmeter) {
      var mm = ui.gmeter.split("/"), pl = meterPlan(p, { num: mm[0], den: mm[1], melody: ui.gmel });
      if (pl.ok) {
        x += '<ul class="small dxm-alist">' + pl.tracks.filter(function (r) { return r.kind === "gen"; }).map(function (r) { var c = r.clips[0]; return '<li>' + esc(r.src.name) + ': ' + esc(pat(c.from) ? pat(c.from).name.replace(/（.*$/, "") : c.from) + (c.from !== c.to ? ' → ' + esc(pat(c.to).name.replace(/（.*$/, "")) : '（そのまま）') + '</li>'; }).join("") + '</ul>';
        if (ui.gmel) { x += '<p class="small">メロディは小節ごとに写します' + (pl.dropped ? '（新しい小節からはみ出す ' + pl.dropped + ' 音は入れません）' : '') + '。</p>'; }
        if (pl.skipped.length) { x += '<p class="small">入れないもの: ' + pl.skipped.join("・") + '</p>'; }
        x += '<div class="dxm-go"><button class="modal-btn dxm-b dxm-main" data-xm="mNew">&#x1F195; ' + pl.mk + ' の新しい曲を作る</button></div>';
      } else { x += '<p class="small">&#x26A0;&#xFE0F; ' + esc(pl.why) + '</p>'; }
    }
    return x + '</div>';
  }

  // ---------- §345 A10 Gorilla Style Match（条件 → テンプレートのおすすめ）----------
  var densCache = {};
  function tplDensity(T) { if (densCache[T.id] === undefined) { var pl = tplPlan(null, T.id, "new", 1, 1, "std"); densCache[T.id] = pl.ok ? pl.notes / 16 : 30; } return densCache[T.id]; }
  // c = { bpm, meter（"4/4" など）, genre, moods: [], fam, bright（"bright"／"calm"）, kmode（"maj"／"min"）, vocal（歌を中心に） }
  function styleScore(T, c) {
    var s = 0, why = [], i, mk = T.num + "/" + T.den, d;
    c = c || {};
    if (c.bpm > 0) { var db = Math.abs(T.bpm - c.bpm); s += 3 * Math.max(0, 1 - db / 40); if (db <= 12) { why.push([2.5, "テンポが近い（BPM " + T.bpm + "）"]); } }
    if (c.meter) {
      var comp = function (m) { return /\/8$/.test(m); };
      if (c.meter === mk) { s += 3; why.push([3, mk + " の曲"]); } else if (comp(c.meter) !== comp(mk)) { s -= 2; } else if (c.meter === "12/8" && mk === "6/8") { s += 2; why.push([2, "6/8（12/8 にも変換できる）"]); }
    }
    if (c.genre && T.genre === c.genre) { s += 2; why.push([2, plain(lbl(GENRES, T.genre))]); }
    for (i = 0; i < (c.moods || []).length; i++) { if ((T.moods || []).indexOf(c.moods[i]) >= 0) { s += 1.5; why.push([1.5, lbl(MOODS, c.moods[i])]); } }
    if (c.fam && famsOf(T).indexOf(c.fam) >= 0) { s += 1.5; why.push([1.4, lbl(FAMS, c.fam) + "がある"]); }
    if (c.bright === "bright" && (T.moods || []).some(function (m) { return m === "bright" || m === "party"; })) { s += 1; why.push([1, "明るい響き"]); }
    if (c.bright === "calm" && (T.moods || []).some(function (m) { return m === "calm" || m === "sad" || m === "warm"; })) { s += 1; why.push([1, "落ち着いた響き"]); }
    if (c.kmode === "min" && T.kmode === "min") { s += 1; why.push([1, "マイナーのテンプレート"]); }
    if (c.kmode === "maj" && T.kmode === "min") { s -= 0.5; }
    if (c.vocal) { d = tplDensity(T); s += 2 * Math.max(0, 1 - d / 60); if (d < 26) { why.push([1.8, "楽器が少なく歌の余白が多い"]); } }
    if (T.genre === "jazz" && T.tracks.some(function (t) { return t[1] === "swing" || t[1] === "walking"; }) && ((c.moods || []).indexOf("cool") >= 0 || c.genre === "jazz")) { why.push([0.9, "ジャズ寄りのスイング感"]); }
    if (T.rec) { s += 0.05; }
    why.sort(function (a, b) { return b[0] - a[0]; });
    return { T: T, score: Math.round(s * 100) / 100, why: why.slice(0, 3).map(function (w) { return w[1]; }) };
  }
  function styleRank(c, n) {
    var out = TPLS.map(function (T) { return styleScore(T, c); });
    out.sort(function (a, b) { return b.score - a.score || (a.T.id < b.T.id ? -1 : 1); });
    return out.slice(0, n || 8);
  }
  function matchCond() { var m = ui.mcond || (ui.mcond = { bpm: 0, meter: "", genre: "", moods: [], fam: "", bright: "", kmode: "", vocal: false, key: -1 }); return m; }
  function matchTab(h) {
    var c = matchCond(), x = '<div class="dxm-match">', i;
    x += '<p class="small">曲の様子を選ぶと、合いそうなテンプレートを理由つきで選びます（試聴してから作れます。いまの曲は変えません）。</p>';
    if (micS.on) { x += '<p class="small dxm-rec">&#x1F534; 録音中 <b class="dxm-mtime">' + Math.floor(micS.n / (micS.sr || 44100)) + ' / 15 秒</b>（ウクレレや歌を 10 秒ほど。音は端末の中だけで解析し、送信も保存もしません）</p>'; } // §345 A18
    x += '<div class="dxm-go">' + (micS.on ? '<button class="modal-btn dxm-b dxm-main" data-xm="mStop">&#x23F9;&#xFE0F; 止めて解析</button>' : '<button class="modal-btn dxm-b" data-xm="mRec">&#x23FA;&#xFE0F; 演奏を聴かせる（15 秒まで）</button>') + '<label class="modal-btn dxm-b dxm-file">&#x1F4C1; 音声ファイル<input type="file" accept="audio/*" class="dxm-mfile"></label><button class="modal-btn dxm-b" data-xm="mRef">&#x1F3A7; リファレンスから</button></div><p class="small">録音は端末の中だけで解析し、保存も送信もしません。</p>';
    x += analysisHtml(ui.mres);
    x += '<div class="dxm-opt"><span>テンポ</span><input type="number" class="dxm-mbpm" min="0" max="400" value="' + (c.bpm || "") + '" placeholder="BPM（空 ＝ どれでも）" aria-label="BPM"></div>';
    x += '<div class="dxm-opt dxm-forms"><span>拍子</span>' + [["", "どれでも"], ["4/4", "4/4"], ["3/4", "3/4"], ["6/8", "6/8"], ["12/8", "12/8"]].map(function (m) { return chip("data-xmc", "meter:" + m[0], m[1], c.meter === m[0]); }).join("") + '</div>';
    x += '<div class="dxm-opt dxm-forms"><span>ジャンル</span>' + [["", "どれでも"]].concat(GENRES).map(function (g) { return chip("data-xmc", "genre:" + g[0], g[1], c.genre === g[0]); }).join("") + '</div>';
    x += '<div class="dxm-opt dxm-forms"><span>雰囲気</span>' + MOODS.map(function (m) { return chip("data-xmc", "mood:" + m[0], m[1], c.moods.indexOf(m[0]) >= 0); }).join("") + '</div>';
    x += '<div class="dxm-opt dxm-forms"><span>主な楽器</span>' + [["", "どれでも"]].concat(FAMS).map(function (f) { return chip("data-xmc", "fam:" + f[0], f[1], c.fam === f[0]); }).join("") + '</div>';
    x += '<div class="dxm-opt dxm-forms"><span>明るさ</span>' + [["", "どれでも"], ["bright", "明るい"], ["calm", "落ち着いた"]].map(function (b) { return chip("data-xmc", "bright:" + b[0], b[1], c.bright === b[0]); }).join("") + '</div>';
    x += '<div class="dxm-opt dxm-forms"><span>キー</span>' + [["", "どれでも"], ["maj", "メジャー"], ["min", "マイナー"]].map(function (b) { return chip("data-xmc", "kmode:" + b[0], b[1], c.kmode === b[0]); }).join("") + selHtml('data-xmkey aria-label="キー"', [[-1, "テンプレートのキー"]].concat(KEYS.map(function (k, j) { return [j, k]; })), c.key) + '</div>';
    x += '<div class="dxm-opt dxm-forms"><span>歌</span>' + chip("data-xmc", "vocal:1", "歌を中心に（伴奏は控えめ）", !!c.vocal) + '</div>';
    if (ui.manal) { x += ui.manal; }
    var r = styleRank(c, 8);
    x += '<p class="small dxm-thead">おすすめ 8 件</p>';
    for (i = 0; i < r.length; i++) {
      var T = r[i].T;
      x += '<div class="dxm-mrow"><div class="dxm-rn"><b>' + (i + 1) + '. ' + T.name + '</b><span class="small">' + plain(lbl(GENRES, T.genre)) + '・' + T.num + '/' + T.den + '・BPM ' + T.bpm + '</span><span class="small dxm-why">' + (r[i].why.length ? r[i].why.map(esc).join("／") : "条件を選ぶと理由が出ます") + '</span></div>' +
        '<div class="dxm-rb">' + pvBtn("d:" + T.id, "&#x25B6;&#xFE0F;") + '<button class="modal-btn dxm-b" data-xmnew="' + T.id + '">&#x1F195; この伴奏で</button><button class="modal-btn dxm-b" data-xtsel2="' + T.id + '">くわしく</button></div></div>';
    }
    return x + '</div>';
  }
  // 選んだテンプレートで新しい曲（条件のキー・テンポ・キーの種類）
  function matchProject(id, c) {
    var M = DM(), opt = {};
    if (c.key >= 0) { opt.key = c.key; }
    if (c.kmode === "maj" || c.kmode === "min") { opt.kmode = c.kmode; }
    var pl = tplPlan(null, id, "new", 1, g0().seed, ui.form, opt);
    if (!pl.ok) { return pl; }
    var r = tplNewProject(pl);
    if (r.ok && c.bpm >= 20 && c.bpm <= 400) { M.setBpm(r.project, c.bpm); }
    return r;
  }

  // ---------- §345 A10-2 演奏の解析（端末の中だけ・推定は目安）----------
  var KPROF = { maj: [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], min: [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17] }; // Krumhansl の調の形（一般に知られた値）
  function corr(a, b) { var n = a.length, ma = 0, mb = 0, i, sab = 0, saa = 0, sbb = 0; for (i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; for (i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) * (a[i] - ma); sbb += (b[i] - mb) * (b[i] - mb); } return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0; }
  function confWord(c) { return c >= 0.6 ? "高い" : (c >= 0.3 ? "ふつう" : "低い"); }
  // §345 A14: 推定は「候補」と信頼度で返す（不確かなときは候補を並べて、人が選ぶ）
  // 返す値: { ok, sec, bpm: { v（4 分音符の BPM）, beat（拍の速さ）, conf, cands: [{ v, s }] }, meter: { v, conf, cands }, swing, key: { v, mode, conf, name, cands: [{ v, mode, s, name }] }, bright, dyn, sig: { beat（拍のはっきりさ 0〜1）, tonal（音の高さのはっきりさ 0〜1）, flat（スペクトルの平たさ） } }
  function styleAnalyze(chans, sr) {
    var n = Math.min(chans[0].length, Math.round(sr * 30)), x = new Float32Array(n), i, k, c;
    for (c = 0; c < chans.length; c++) { for (i = 0; i < n; i++) { x[i] += chans[c][i] / chans.length; } }
    if (sr > 23000) { // どのサンプリング周波数でも同じ答えになるように、22.05kHz にそろえる（箱形の平均で高い音を落としてから間引く）
      var r0 = sr / 22050, m2 = Math.floor(n / r0), y = new Float32Array(m2), hw = Math.max(1, Math.round(r0 / 2)), j0;
      for (j0 = 0; j0 < m2; j0++) { var cpos = Math.round(j0 * r0), sa = 0, ca = 0, z0; for (z0 = cpos - hw; z0 <= cpos + hw; z0++) { if (z0 >= 0 && z0 < n) { sa += x[z0]; ca++; } } y[j0] = ca ? sa / ca : 0; }
      x = y; n = m2; sr = 22050;
    }
    if (n < sr * 3) { return { ok: false, why: "3 秒より長い音が必要です" }; }
    var hop = Math.round(sr / 100), nf = Math.floor(n / hop), env = new Float32Array(nf), on = new Float32Array(nf), pk = 0, sumE = 0;
    for (k = 0; k < nf; k++) { var e = 0; for (i = k * hop; i < (k + 1) * hop; i++) { e += x[i] * x[i]; } env[k] = Math.sqrt(e / hop); sumE += env[k]; if (env[k] > pk) { pk = env[k]; } }
    if (pk < 1e-4) { return { ok: false, why: "音が小さすぎます（無音）" }; }
    for (k = 1; k < nf; k++) { var d = env[k] - env[k - 1]; on[k] = d > 0 ? d / pk : 0; }
    // ---- テンポ（自己相関）と候補（半分・倍・3:2）----
    var lagMin = 25, lagMax = 135, ac = [], mean = 0, best = 0, bl = 0, L;
    for (L = lagMin; L <= lagMax; L++) { var s = 0; for (k = 0; k + L < nf; k++) { s += on[k] * on[k + L]; } s /= (nf - L); ac[L] = s; mean += s; }
    mean /= (lagMax - lagMin + 1);
    function pref(bpm0) { return 1 - Math.abs(Math.log(bpm0 / 105)) * 0.35; }
    function acAt(lag) { var l0 = Math.round(lag); if (l0 < lagMin || l0 > lagMax) { return 0; } return Math.max(ac[l0] || 0, ac[l0 - 1] || 0, ac[l0 + 1] || 0); }
    for (L = lagMin; L <= lagMax; L++) { if (ac[L] * pref(6000 / L) > best) { best = ac[L] * pref(6000 / L); bl = L; } }
    var beat = bl ? 6000 / bl : 0;
    var period = bl ? ac[bl] / Math.max(1e-9, mean) : 0, beatSig = clamp((period - 1.25) / 2.5, 0, 1);
    // ---- 拍の位置と、拍の中の分け方（2 つ／3 つ）----
    var beatL = 6000 / Math.max(1, beat), ph = 0, bestP = -1, q, b;
    for (q = 0; q < Math.round(beatL); q++) { var sp = 0; for (b = q; b < nf; b += beatL) { var bi = Math.round(b); sp += Math.max(on[bi] || 0, on[bi - 1] || 0, on[bi + 1] || 0); } if (sp > bestP) { bestP = sp; ph = q; } }
    function onAt(t) { var t0 = Math.round(t); return Math.max(on[t0] || 0, on[t0 - 1] || 0, on[t0 + 1] || 0); }
    var acc = [], s2 = 0, t1 = 0, t2 = 0, nb = 0;
    for (b = ph; b + beatL < nf; b += beatL) { acc.push(onAt(b)); s2 += onAt(b + beatL / 2); t1 += onAt(b + beatL / 3); t2 += onAt(b + beatL * 2 / 3); nb++; }
    var am = 0; for (q = 0; q < acc.length; q++) { am += acc[q]; } am /= Math.max(1, acc.length);
    s2 /= Math.max(1, nb); t1 /= Math.max(1, nb); t2 /= Math.max(1, nb);
    var tmin = Math.min(t1, t2), compound = beatSig > 0.2 && tmin > 0.12 * am && tmin > 2.5 * s2 && tmin > 0.3 * Math.max(t1, t2); // 拍を 3 つに分ける刻み（1/3 と 2/3 の両方に音・1/2 にはほとんど無い）
    // 鋭さ（立ち上がりのいちばん強いところの平均）: 鼻歌・ゆっくり始まる音は小さい → テンポ・拍子の信頼度を下げる
    var srt = Array.prototype.slice.call(on).sort(function (u, v) { return v - u; }), nt = Math.max(1, Math.round(nf * 0.03)), sharp = 0; for (q = 0; q < nt; q++) { sharp += srt[q]; } sharp /= nt;
    var sharpF = clamp((sharp - 0.08) / 0.1, 0.25, 1);
    // 拍ごとのずれ（予想した拍の時刻と、近くのいちばん強い立ち上がりのちがい）: 不規則な演奏ほど大きい → 信頼度を下げる
    var offs = 0, no = 0, wn = Math.max(2, Math.round(beatL / 4));
    for (b = ph; b + beatL < nf; b += beatL) { var c0 = Math.round(b), bk = c0, bv = -1, z; for (z = c0 - wn; z <= c0 + wn; z++) { if ((on[z] || 0) > bv) { bv = on[z] || 0; bk = z; } } if (bv > 0.2 * am) { offs += Math.abs(bk - c0); no++; } }
    var spread = no ? offs / no / beatL : 1, timeF = clamp(1 - Math.max(0, spread - 0.03) * 8, 0.4, 1); // 10ms の刻みの分（約 3%）は数えない
    // ---- テンポの候補（4 分音符の BPM で）----
    var unit = compound ? 1.5 : 1, cl = [], f0, fs = compound ? [1, 2, 0.5, 2 / 3] : [1, 0.5, 2, 1.5, 2 / 3];
    for (f0 = 0; f0 < fs.length; f0++) { var bb = beat * fs[f0]; if (bb < 40 || bb > 220) { continue; } var sc = acAt(6000 / bb) * pref(bb) / Math.max(1e-9, best); var qv = Math.round(bb * unit); if (qv >= 30 && qv <= 300 && !cl.some(function (z) { return Math.abs(z.v / qv - 1) < 0.03; })) { cl.push({ v: qv, s: r3(clamp(sc, 0, 1)) }); } }
    cl.sort(function (u, v) { return v.s - u.s; });
    var bpmV = cl.length ? cl[0].v : Math.round(beat * unit), bpmAmb = cl.length > 1 && cl[1].s >= 0.85;
    // §345 A18: 拍の真ん中（倍のテンポの拍）にも、拍の頭に近い強さの音がある → 倍のテンポもありうる（速いストロークを半分と取りやすい）。候補に倍を入れて、迷いにする
    if (!compound && s2 >= 0.6 * am && beat * 2 <= 220) { var dv = Math.round(beat * 2); if (!cl.some(function (z) { return Math.abs(z.v / dv - 1) < 0.03; })) { cl.splice(1, 0, { v: dv, s: 0.9 }); } else { cl.forEach(function (z) { if (Math.abs(z.v / dv - 1) < 0.03) { z.s = Math.max(z.s, 0.9); } }); cl.sort(function (u, v) { return v.s - u.s; }); } bpmAmb = true; }
    var bpmConf = beatSig * sharpF * timeF * (bpmAmb ? 0.5 : 1);
    // ---- 拍子（拍の頭の強さの周期）と候補 ----
    function racc(L3) { var s3 = 0, c3 = 0, q3; for (q3 = 0; q3 + L3 < acc.length; q3++) { s3 += (acc[q3] - am) * (acc[q3 + L3] - am); c3++; } return c3 ? s3 / c3 : 0; }
    var a2 = racc(2), a3 = racc(3), a4 = racc(4), mc = [], meter, meterConf;
    if (compound) {
      var g2 = Math.max(0, a2), g4 = Math.max(0, a4);
      // §345 A18: 6/8 は 2 拍ごと（lag 2 も 4 も強い）・12/8 は 4 拍ごと（lag 2 は弱い・lag 4 が強い）
      var is12 = g4 > 0 && a2 <= 0.3 * g4;
      mc = is12 ? [{ v: "12/8", s: 1 }, { v: "6/8", s: r3(clamp(g2 / Math.max(1e-9, g4), 0, 1)) }, { v: "3/4", s: 0.3 }] : [{ v: "6/8", s: 1 }, { v: "12/8", s: r3(g2 > 0 ? clamp(g4 / g2, 0, 1) : 0.5) }, { v: "3/4", s: 0.3 }];
      meter = is12 ? "12/8" : "6/8"; meterConf = beatSig * sharpF * timeF * clamp(Math.min(t1, t2) / Math.max(1e-9, s2 * 3), 0.3, 1) * (mc[1].s > 0.85 ? 0.5 : 1);
    } else {
      var p3 = Math.max(0, a3), p4 = Math.max(0, a4), tot3 = p3 + p4;
      meter = a3 > a4 ? "3/4" : "4/4"; meterConf = beatSig * sharpF * timeF * (tot3 > 0 ? 1 - Math.min(p3, p4) / Math.max(p3, p4, 1e-9) : 0);
      var s68 = r3(clamp(Math.min(t1, t2) / Math.max(1e-9, s2 * 1.4), 0, 1) * 0.6);
      if (meter === "3/4") { // 3/4 と 6/8: 8 分音符 6 つのうち、3/4 は 1・3・5 番目、6/8 は 1・4 番目が強い
        var bo = 0, bs = -1, o3, e = [0, 0, 0, 0, 0, 0], nbar = 0, u;
        for (o3 = 0; o3 < 3; o3++) { var so = 0; for (u = o3; u < acc.length; u += 3) { so += acc[u]; } if (so > bs) { bs = so; bo = o3; } }
        for (b = ph + bo * beatL; b + 3 * beatL < nf; b += 3 * beatL) { for (u = 0; u < 6; u++) { e[u] += onAt(b + u * beatL / 2); } nbar++; }
        var e24 = Math.max(e[2], e[4], 1e-9);
        if (nbar >= 3 && e[3] > 1.15 * Math.max(e[1], e[2], e[4], e[5])) { meter = "6/8"; meterConf *= 0.7; s68 = 1; }
        else if (nbar >= 3 && e[3] >= 0.8 * e24) { meterConf *= 0.5; s68 = Math.max(s68, 0.8); }
      }
      mc = [{ v: meter, s: 1 }, { v: meter === "4/4" ? "3/4" : (meter === "6/8" ? "3/4" : "4/4"), s: r3(tot3 > 0 ? Math.min(p3, p4) / Math.max(p3, p4, 1e-9) : 1) }];
      if (meter !== "6/8") { mc.push({ v: "6/8", s: s68 }); } else { mc.push({ v: "4/4", s: 0.2 }); }
      if (s68 >= 0.8 || (t2 > 1.4 * s2 && t1 < 0.5 * t2 && t2 > 0.12 * am)) { mc.push({ v: "12/8", s: 0.6 }); } // §345 A18: はねる 4/4 と 12/8 は近い・3 つに分ける傾向のとき
    }
    mc.sort(function (u, v) { return v.s - u.s; });
    if (bpmAmb) { meterConf = Math.min(meterConf, 0.5); } // §345 A18: テンポ（拍の長さ）で迷うときは、拍子も決めない（拍子は拍の長さで変わる）
    // ---- スイング（2/3 だけ強い ＝ はねる。3 つとも ＝ 6/8 の刻みでスイングではない）----
    var swRatio = s2 > 0 ? t2 / s2 : (t2 > 0 ? 3 : 1), swing = !compound && t2 > 0.12 * am && swRatio > 1.4 && t1 < 0.5 * t2 ? (swRatio > 2.2 ? 100 : 60) : 0;
    var swingConf = compound ? 0 : beatSig * sharpF * timeF * clamp(Math.abs(Math.log(Math.max(0.01, swRatio))) / 1.2, 0, 1);
    // ---- 調: 倍音を基音にまとめた音の高さ（ウクレレ・歌の倍音で属調に引っぱられないように）・前半と後半でそろうか ----
    var N = 4096, re = new Float64Array(N), im = new Float64Array(N), mag = new Float64Array(N / 2), segs = [[], [], []], frames = 0, cen = 0, tot = 0, flatS = 0, st;
    var FR = 48, step = Math.max(N / 2, Math.floor((n - N) / FR));
    for (st = 0; st + N <= n && frames < FR; st += step) {
      for (i = 0; i < N; i++) { var w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)); re[i] = x[st + i] * w; im[i] = 0; }
      fft(re, im); frames++;
      var lg = 0, ar = 0, cnt = 0;
      for (k = 1; k < N / 2; k++) { var f = k * sr / N, mg = Math.sqrt(re[k] * re[k] + im[k] * im[k]); mag[k] = mg; cen += f * mg; tot += mg; if (f >= 100 && f <= 4000) { lg += Math.log(mg + 1e-12); ar += mg; cnt++; } }
      if (cnt && ar > 0) { flatS += Math.exp(lg / cnt) / (ar / cnt); }
      var ch = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], m0;
      for (m0 = 45; m0 <= 88; m0++) { // 音の高さ m0 の強さ ＝ 基音と倍音（1〜5）の強さの和（上ほど小さく）・倍音の位置にある音から引く
        var sal = 0, h, f1 = 440 * Math.pow(2, (m0 - 69) / 12);
        for (h = 1; h <= 5; h++) { var kb = Math.round(f1 * h * N / sr); if (kb >= N / 2 - 1) { break; } sal += Math.pow(0.8, h - 1) * Math.max(mag[kb], mag[kb - 1], mag[kb + 1]); }
        var sub = 0, kb2 = Math.round(f1 / 2 * N / sr), kb3 = Math.round(f1 / 3 * N / sr); // 自分が下の音の倍音（2 倍・3 倍）なら、その分は数えない
        if (kb2 > 2) { sub = Math.max(sub, 0.6 * Math.max(mag[kb2], mag[kb2 - 1], mag[kb2 + 1])); } if (kb3 > 2) { sub = Math.max(sub, 0.5 * Math.max(mag[kb3], mag[kb3 - 1], mag[kb3 + 1])); }
        var sv = Math.max(0, sal - sub * 1.5); ch[(m0 % 12)] += sv * sv;
      }
      var tf = 0; for (k = 0; k < 12; k++) { tf += ch[k]; }
      if (tf > 0) { for (k = 0; k < 12; k++) { ch[k] /= tf; } segs[Math.min(2, Math.floor(st / (n / 3)))].push(ch); } // 1 フレームずつ同じ重さ（大きい音のところだけで決めない）
    }
    function sumCh(list) { var o = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], a, j; for (a = 0; a < list.length; a++) { for (j = 0; j < 12; j++) { o[j] += list[a][j]; } } return o; }
    function keyRank(chr) { var out = [], kk, mode, j; for (kk = 0; kk < 12; kk++) { for (mode in KPROF) { var rot = []; for (j = 0; j < 12; j++) { rot.push(KPROF[mode][(j - kk + 12) % 12]); } out.push({ v: kk, mode: mode, s: corr(chr, rot) }); } } out.sort(function (u, v) { return v.s - u.s; }); return out; }
    var chroma = sumCh(segs[0].concat(segs[1], segs[2])), kr = keyRank(chroma), mx = 0, strong = 0;
    for (k = 0; k < 12; k++) { mx = Math.max(mx, chroma[k]); } for (k = 0; k < 12; k++) { if (chroma[k] > mx * 0.3) { strong++; } }
    var flat = frames ? flatS / frames : 1, tonal = clamp((0.5 - flat) / 0.4, 0, 1) * (strong >= 3 && strong <= 9 ? 1 : 0.2);
    var agree = 0, used = 0; for (k = 0; k < 3; k++) { if (segs[k].length >= 3) { used++; var ks = keyRank(sumCh(segs[k]))[0]; if (ks.v === kr[0].v && ks.mode === kr[0].mode) { agree++; } } }
    var stab = used ? agree / used : 0, margin = kr[0].s - kr[1].s;
    var keyConf = clamp(tonal * (0.35 + margin * 5) * (0.4 + 0.6 * stab) * clamp((kr[0].s - 0.4) * 3, 0, 1), 0, 1);
    var kc = []; for (k = 0; k < kr.length && kc.length < 3; k++) { kc.push({ v: kr[k].v, mode: kr[k].mode, s: r3(clamp(kr[k].s / Math.max(1e-9, kr[0].s), 0, 1)), name: KEYS[kr[k].v] + (kr[k].mode === "min" ? " マイナー" : " メジャー") }); }
    // ---- 明るさ・強弱 ----
    var centroid = tot ? cen / tot : 0, bright = centroid > 1800 ? "bright" : "calm", brightConf = clamp(Math.abs(Math.log(Math.max(1, centroid) / 1800)) / 0.8, 0, 1) * (tonal > 0.2 ? 1 : 0.3);
    var meanE = sumE / nf, varE = 0; for (k = 0; k < nf; k++) { varE += (env[k] - meanE) * (env[k] - meanE); } var dyn = Math.sqrt(varE / nf) / Math.max(1e-9, meanE);
    return { ok: true, sec: Math.round(n / sr * 10) / 10,
      bpm: { v: bpmV, beat: Math.round(beat), conf: r3(bpmConf), cands: cl.slice(0, 3) },
      meter: { v: meter, conf: r3(clamp(meterConf, 0, 1)), cands: mc, a2: r3(a2), a3: r3(a3), a4: r3(a4), sub: { half: r3(s2), t1: r3(t1), t2: r3(t2) } },
      swing: { v: swing, conf: r3(swingConf), ratio: r3(swRatio) },
      key: { v: kr[0].v, mode: kr[0].mode, conf: r3(keyConf), name: kc[0].name, cands: kc, stab: r3(stab) },
      bright: { v: bright, conf: r3(brightConf), centroid: Math.round(centroid) }, dyn: r3(dyn),
      sig: { beat: r3(beatSig), tonal: r3(tonal), flat: r3(flat), sharp: r3(sharp), spread: r3(spread) } };
  }
  // 解析 → おすすめの条件（信頼度が低いものは入れない・あとで手で直せる）
  function analysisToCond(an, c) {
    c = c || matchCond();
    if (!an || !an.ok) { return c; }
    // §345 A14: 確かなものだけ入れる（迷うものは候補のボタンで選ぶ）
    if (an.bpm.conf >= 0.6 && an.bpm.v) { c.bpm = an.bpm.v; }
    if (an.meter.conf >= 0.6) { c.meter = an.meter.v; }
    if (an.key.conf >= 0.55) { c.key = an.key.v; c.kmode = an.key.mode; }
    if (an.bright.conf >= 0.4) { c.bright = an.bright.v; }
    if (an.swing.v >= 60 && an.swing.conf >= 0.6 && c.moods.indexOf("cool") < 0) { c.moods.push("cool"); }
    return c;
  }
  function analysisHtml(an) {
    if (!an) { return ""; }
    if (!an.ok) { return '<p class="small dxm-warn">&#x26A0;&#xFE0F; ' + esc(an.why) + '</p>'; }
    var c = matchCond(), x = '<div class="dxm-prev small"><b>解析の結果（' + an.sec + ' 秒・目安です。下の条件で直せます）</b>';
    if (an.sig && an.sig.beat < 0.2 && an.sig.tonal < 0.2) { x += '<br>&#x26A0;&#xFE0F; 拍も音の高さもはっきりしません（ノイズ・小さな音かもしれません）。条件には入れていません'; }
    // §345 A14: 候補のボタン（信頼度が低いものは条件に入れない・押すと入る）
    function row(lbl, list, conf, cur, fmt) {
      if (!list || !list.length) { return ""; }
      return '<div class="dxm-cand"><span>' + lbl + '（信頼度 ' + confWord(conf) + '）</span>' + list.map(function (z) { return chip("data-xmcand", fmt(z)[0], fmt(z)[1], fmt(z)[0] === cur); }).join("") + '</div>';
    }
    if (an.bpm.conf < 0.6 && an.meter.conf < 0.6 && an.key.conf < 0.55) { x += '<div>どれも自信が低いので、条件には入れていません。合いそうな候補を押してください。</div>'; } // §345 A18
    x += row("テンポの候補", an.bpm.cands && an.bpm.cands.length ? an.bpm.cands : [{ v: an.bpm.v }], an.bpm.conf, "bpm:" + c.bpm, function (z) { return ["bpm:" + z.v, "BPM " + z.v]; });
    if (c.bpm > 0) { var hb = Math.round(c.bpm / 2), db = Math.round(c.bpm * 2); x += '<div class="dxm-cand"><span>いまの BPM ' + c.bpm + ' を</span>' + (hb >= 30 ? chip("data-xmcand", "bpm:" + hb, "&#xBD; 半分（" + hb + "）", false) : "") + (db <= 300 ? chip("data-xmcand", "bpm:" + db, "×2 倍（" + db + "）", false) : "") + '</div>'; }
    x += row("拍子の候補", an.meter.cands && an.meter.cands.length ? an.meter.cands : [{ v: an.meter.v }], an.meter.conf, "meter:" + c.meter, function (z) { return ["meter:" + z.v, z.v]; });
    x += row("調の候補", an.key.cands && an.key.cands.length ? an.key.cands : [{ v: an.key.v, mode: an.key.mode, name: an.key.name }], an.key.conf, "key:" + c.key + ":" + c.kmode, function (z) { return ["key:" + z.v + ":" + z.mode, esc(z.name)]; });
    x += '<div>' + (an.swing.v ? 'スイングの傾き（' + confWord(an.swing.conf) + '）' : 'ストレート寄り（' + confWord(an.swing.conf) + '）') + '・' + (an.bright.v === "bright" ? "明るい音" : "落ち着いた音") + '（' + confWord(an.bright.conf) + '）・強弱 ' + (an.dyn > 0.8 ? "大きい" : (an.dyn > 0.4 ? "ふつう" : "小さい")) + '</div>';
    if (an.swing.v) { x += '<div class="small">はねるリズム（スイング）です。12/8 の曲として探すなら、拍子の候補の 12/8 を押してください。</div>'; }
    x += '<div class="small">半分・倍のテンポ、3/4 と 6/8、スイングと 12/8 は取りちがえやすいので、ちがうときは候補を押してください。合成の音で確かめた方法で、実際の演奏での当たり方は確かめていません。</div>';
    return x + '</div>';
  }
  // マイク（端末の中だけ・保存しない）
  var micS = { st: null, sp: null, src: null, buf: [], n: 0, sr: 44100, on: false, timer: null };
  function micStop() {
    try { if (micS.sp) { micS.sp.disconnect(); } if (micS.src) { micS.src.disconnect(); } } catch (e) {}
    try { if (micS.st) { micS.st.getTracks().forEach(function (t) { t.stop(); }); } } catch (e2) {}
    if (micS.timer) { clearTimeout(micS.timer); }
    micS.st = micS.sp = micS.src = null; micS.on = false; micS.timer = null;
  }
  function micStart(done) {
    var nav = window.navigator;
    if (!nav || !nav.mediaDevices || !nav.mediaDevices.getUserMedia) { done({ ok: false, why: "このブラウザーではマイクを使えません（音声ファイルか 🎧 から解析できます）" }); return; }
    var ac = UGM() && UGM().audioInit ? UGM().audioInit() : null;
    if (!ac) { done({ ok: false, why: "音の準備ができませんでした" }); return; }
    nav.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (st) {
      micS.st = st; micS.buf = []; micS.n = 0; micS.sr = ac.sampleRate; micS.on = true;
      micS.src = ac.createMediaStreamSource(st); micS.sp = ac.createScriptProcessor(4096, 1, 1);
      micS.sp.onaudioprocess = function (ev) { if (!micS.on) { return; } var d = ev.inputBuffer.getChannelData(0); micS.buf.push(new Float32Array(d)); micS.n += d.length; try { var te = document.querySelector(".dxm-mtime"); if (te) { te.textContent = Math.floor(micS.n / micS.sr) + " / 15 秒"; } } catch (eT) {} if (micS.n >= micS.sr * 15) { micFinish(done); } };
      micS.src.connect(micS.sp); micS.sp.connect(ac.destination);
      micS.timer = setTimeout(function () { micFinish(done); }, 15500);
      done({ ok: true, recording: true });
    }, function () { done({ ok: false, why: "マイクを使う許可がありませんでした（音声ファイルか 🎧 から解析できます）" }); });
  }
  var micDone = null;
  function micFinish(done) {
    if (!micS.on) { return; }
    var all = new Float32Array(micS.n), o = 0, i; for (i = 0; i < micS.buf.length; i++) { all.set(micS.buf[i], o); o += micS.buf[i].length; }
    var sr = micS.sr; micS.buf = []; micStop();
    (done || micDone || function () {})({ ok: true, an: styleAnalyze([all], sr) });
  }

  // ---------- §345 A11-1 My Templates（自分のテンプレート・この端末の中）----------
  var MY_KEY = "ultimateGorillaMyTplV1", MY_MAX = 20, MY_ONE = 400000, MY_ALL = 2000000, MY_IMPORT = 3000000;
  function isMelTrack(t) { return !!(t && ((t.ext && t.ext.icon === "&#x1F3A4;") || /^メロディ/.test(t.name || ""))); }
  // 曲 → テンプレートの中身（曲は変えない）。sel: 入れるトラックの ID（null ＝ メロディ以外の MIDI のトラックすべて）
  function myCleanProj(src) {
    var M = DM(), q = M.clean(src), keep = {}, k;
    q.tracks = q.tracks.filter(function (t) { return t.kind === "midi" && !M.isAudio(t); });
    q.assets = []; delete q.ref; delete q.legacy;
    for (k in q.ext) { if (q.ext.hasOwnProperty(k) && /^xm(Chords|Key|Mode|Groove)$/.test(k)) { keep[k] = q.ext[k]; } }
    q.ext = keep;
    q.tracks.forEach(function (t) { t.clips = t.clips.filter(function (c) { return c.type === "midi"; }); t.mute = false; t.solo = false; });
    q.practice = { loopOn: false, loopA: 0, loopB: M.barToTick(q, 4) };
    q.id = "mytpl"; q.saved = 0;
    return q;
  }
  function myMeta(q, name) {
    var M = DM(), m0 = M.meterAt(q, 0), sk = songKey(q), n = 0;
    q.tracks.forEach(function (t) { t.clips.forEach(function (c) { n += c.notes.length; }); });
    return { name: String(name || "").replace(/[\u0000-\u001f]/g, "").substring(0, 40) || "マイテンプレート", num: m0.num, den: m0.den, bpm: M.bpmAt(q, 0), key: sk.key, kmode: sk.kmode, tracks: q.tracks.length, notes: n, bars: Math.round(M.songEndTick(q) / M.ticksPerBar(m0)) };
  }
  function myCheck(q) {
    var M = DM(), i, j;
    if (!q.tracks.length) { return "入れる MIDI のトラックがありません"; }
    if (q.tracks.length > M.MAX_TRACKS) { return "トラックは " + M.MAX_TRACKS + " 本までです"; }
    for (i = 0; i < q.tracks.length; i++) { for (j = 0; j < q.tracks[i].clips.length; j++) { if (q.tracks[i].clips[j].notes.length > 4000) { return "音符が 4000 をこえるクリップがあります"; } } }
    if (M.songEndTick(q) > M.barToTick(q, MAXB)) { return MAXB + " 小節をこえます"; }
    var n = 0; q.tracks.forEach(function (t) { t.clips.forEach(function (c) { n += c.notes.length; }); });
    if (!n) { return "音符がありません"; }
    return "";
  }
  function myCapture(p, sel, name) {
    var M = DM(), src = JSON.parse(JSON.stringify(p));
    src.tracks = src.tracks.filter(function (t) { return sel ? sel.indexOf(t.id) >= 0 : (!isMelTrack(t) && t.kind === "midi" && !M.isAudio(t)); });
    var q = myCleanProj(src), why = myCheck(q);
    if (why) { return { ok: false, why: why }; }
    var it = { id: "m" + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36), created: Date.now(), meta: myMeta(q, name || plain(p.name)), proj: q };
    if (JSON.stringify(it).length > MY_ONE) { return { ok: false, why: "大きすぎます（" + MY_ONE + " 文字まで）。トラックをへらしてください" }; }
    return { ok: true, item: it };
  }
  // 置き場所（こわれていたら空・読めないものは捨てない＝書きかえない）
  function myList() { var o = null; try { o = JSON.parse(window.localStorage.getItem(MY_KEY) || "null"); } catch (e) { o = null; } return o && o.v === 1 && Object.prototype.toString.call(o.items) === "[object Array]" ? o.items.filter(function (x) { return x && typeof x.id === "string" && x.proj && x.meta; }) : []; }
  function myPut(items) {
    var s = JSON.stringify({ v: 1, items: items });
    if (s.length > MY_ALL) { return { ok: false, why: "ぜんぶで " + MY_ALL + " 文字までです（古いものを消すか、書き出してから消してください）" }; }
    try { window.localStorage.setItem(MY_KEY, s); } catch (e) { return { ok: false, why: "この端末に保存できませんでした（容量がいっぱいかもしれません）" }; }
    return { ok: true };
  }
  function mySave(item) {
    var l = myList();
    if (l.length >= MY_MAX) { return { ok: false, why: "マイテンプレートは " + MY_MAX + " 個までです" }; }
    l.unshift(item);
    return myPut(l);
  }
  function myDel(id) { var l = myList(), n = l.length; l = l.filter(function (x) { return x.id !== id; }); return n === l.length ? { ok: false, why: "見つかりません" } : myPut(l); }
  function myGet(id) { var l = myList(), i; for (i = 0; i < l.length; i++) { if (l[i].id === id) { return l[i]; } } return null; }
  // 新しい曲（key: 0〜11 でキーを変える・それ以外 ＝ 元のキー）
  function myProject(item, key) {
    var M = DM(), q = myCleanProj(item.proj), why = myCheck(q), s;
    if (why) { return { ok: false, why: why }; }
    q.name = plain(item.meta.name).substring(0, 40) || "マイテンプレート"; q.created = Date.now();
    var sk = songKey(q), k0 = sk.key === null ? 0 : sk.key, nk = Number(key);
    if (key !== undefined && key !== null && key !== "" && nk >= 0 && nk <= 11 && Math.round(nk) !== k0) {
      var d = ((Math.round(nk) - k0) % 12 + 12) % 12; if (d > 5) { d -= 12; }
      q.ext.xmKey = Math.round(nk);
      q.tracks.forEach(function (t) {
        if (M.isDrum(t)) { return; }
        t.clips.forEach(function (c) {
          if (BAND() && BAND().isStrum(c)) { var sb9 = BAND().clipState(c); if (sb9 === "gen" || sb9 === "groove") { var rb9 = BAND().regenStrum(q, t, c, songChords(q)); if (rb9.ok) { BAND().putStrum(c, rb9.notes, rb9.perf, rb9.band); return; } } } // §347 A57: 🎸 のギター・ウクレレは新しいキーの押さえ方で作りなおす（ノリつきはノリも）
          var st9 = clipState(c);
          if (st9 === "gen" || st9 === "groove") { // §347 A56: ノリつきも作りなおして、ノリを入れなおす
            var xg = c.ext.xgen, k1 = xg.key, ok1 = Number(k1) >= 0 ? Number(k1) : k0;
            xg.key = ((ok1 + d) % 12 + 12) % 12;
            var rg = regenClip(q, t, c); if (rg.ok) { putGen(c, rg, {}); return; }
            xg.key = k1;
          }
          c.notes = M.cleanNotes(c.notes.map(function (n) { return [n[0], n[1], clamp(n[2] + d, 0, 127), n[3]]; }));
        });
      });
    }
    if (!q.tracks.some(isMelTrack) && q.tracks.length < M.MAX_TRACKS) {
      var mel = makeTrack(q, "xm-musicbox", "メロディ（あなたの）"), secs = M.sectionsOf(q);
      if (mel) {
        mel.ext.icon = "&#x1F3A4;"; q.tracks.unshift(q.tracks.pop());
        if (secs.length) { for (s = 0; s < secs.length; s++) { M.newMidiClip(q, mel, secs[s].tick, secs[s].len, [], secs[s].name + "（メロディ）"); } }
        else { M.newMidiClip(q, mel, 0, M.songEndTick(q), [], "メロディ"); }
      }
    }
    return { ok: true, project: q };
  }
  // 試聴（サビがあればそこから 4 小節）
  function myItems(item) {
    var M = DM(), q = item.proj, secs = M.sectionsOf(q), st = 0, i, out = [];
    for (i = 0; i < secs.length; i++) { if (/サビ|chorus/i.test(secs[i].name)) { st = secs[i].tick; break; } }
    var m0 = M.meterAt(q, st), end = st + 4 * M.ticksPerBar(m0), bpm = M.bpmAt(q, st), sp = 60 / bpm / PPQ;
    q.tracks.forEach(function (t) {
      var drum = M.isDrum(t), ins = drum ? null : instrument(trackSnd(t));
      t.clips.forEach(function (c) { c.notes.forEach(function (n) { var at = c.start + n[0]; if (at >= st && at < end && n[0] < c.len) { out.push({ at: (at - st) * sp, m: n[2], v: n[3], sec: drum ? 0 : Math.max(0.05, Math.min(n[1], end - at) * sp), ins: ins, drum: drum }); } }); });
    });
    return out;
  }
  // 書き出し・読みこみ（JSON）
  function myExport(items) { return JSON.stringify({ kind: "ug-mytpl", v: 1, app: "Ultimate Gorilla DAW", items: items.map(function (x) { return { name: x.meta.name, created: x.created, proj: x.proj }; }) }); }
  function myImport(text) {
    if (typeof text !== "string" || !text.length) { return { ok: false, why: "ファイルが空です" }; }
    if (text.length > MY_IMPORT) { return { ok: false, why: "ファイルが大きすぎます（" + MY_IMPORT + " 文字まで）" }; }
    var o = null; try { o = JSON.parse(text); } catch (e) { return { ok: false, why: "JSON として読めませんでした" }; }
    if (!o || typeof o !== "object" || o.kind !== "ug-mytpl") { return { ok: false, why: "ゴリラ DAW のマイテンプレートのファイルではありません" }; }
    if (o.v !== 1) { return { ok: false, why: "知らない版のファイルです（v" + String(o.v).substring(0, 8) + "）" }; }
    if (Object.prototype.toString.call(o.items) !== "[object Array]") { return { ok: false, why: "中身がありません" }; }
    var out = [], bad = 0, i;
    for (i = 0; i < o.items.length && i < 100; i++) {
      var x = o.items[i];
      if (!x || typeof x !== "object" || !x.proj || typeof x.proj !== "object") { bad++; continue; }
      var q = myCleanProj(x.proj); if (myCheck(q)) { bad++; continue; }
      var it = { id: "m" + Date.now().toString(36) + i.toString(36) + Math.floor(Math.random() * 46656).toString(36), created: Number(x.created) > 0 ? Number(x.created) : Date.now(), meta: myMeta(q, typeof x.name === "string" ? x.name : ""), proj: q };
      if (JSON.stringify(it).length > MY_ONE) { bad++; continue; }
      out.push(it);
    }
    if (!out.length) { return { ok: false, why: "読みこめるテンプレートがありませんでした" + (bad ? "（形のおかしいもの " + bad + " 個）" : "") }; }
    return { ok: true, items: out, bad: bad };
  }
  function myAdd(items) {
    var l = myList(), room = Math.max(0, MY_MAX - l.length), add = items.slice(0, room), r;
    var seen = {}; l.forEach(function (x) { seen[x.id] = 1; });
    add = add.map(function (x, j) { if (!seen[x.id]) { seen[x.id] = 1; return x; } var y = JSON.parse(JSON.stringify(x)); y.id = "m" + Date.now().toString(36) + j.toString(36) + Math.floor(Math.random() * 46656).toString(36); seen[y.id] = 1; return y; }); // ID が重なったら付けなおす
    if (!add.length) { return { ok: false, why: "マイテンプレートは " + MY_MAX + " 個までです（いま " + l.length + " 個）" }; }
    r = myPut(add.concat(l));
    return r.ok ? { ok: true, added: add.length, skipped: items.length - add.length } : r;
  }
  function myTab(h) {
    var p = h.project(), M = DM(), x = '<div class="dxm-my">', l = myList(), i;
    if (!ui.mysel) { ui.mysel = p.tracks.filter(function (t) { return t.kind === "midi" && !M.isAudio(t) && !isMelTrack(t); }).map(function (t) { return t.id; }); }
    x += '<p class="small">いまの曲の伴奏を、自分のテンプレートとしてこの端末に保存します（' + MY_MAX + ' 個まで）。録音のトラックは入れません。</p>';
    x += '<div class="dxm-opt"><span>名前</span><input type="text" class="dxm-myname" maxlength="40" value="' + esc(ui.myname || plain(p.name)) + '" aria-label="テンプレートの名前"></div>';
    x += '<div class="dxm-opt dxm-forms"><span>入れるトラック</span>' + p.tracks.map(function (t) { if (t.kind !== "midi" || M.isAudio(t)) { return '<span class="small dxm-off">' + esc(t.name) + '（録音・入れない）</span>'; } return chip("data-xmyt", t.id, esc(t.name), ui.mysel.indexOf(t.id) >= 0); }).join("") + '</div>';
    x += '<div class="dxm-go"><button class="modal-btn dxm-b dxm-main" data-xm="mySave">&#x1F4BE; マイテンプレートに保存</button></div>';
    x += '<p class="small dxm-thead">マイテンプレート ' + l.length + ' / ' + MY_MAX + '</p>';
    for (i = 0; i < l.length; i++) {
      var it = l[i], m = it.meta;
      x += '<div class="dxm-mrow"><div class="dxm-rn"><b>' + esc(m.name) + '</b><span class="small">' + m.num + '/' + m.den + '・BPM ' + m.bpm + '・' + (m.key === null ? "" : KEYS[m.key] + (m.kmode === "min" ? "m" : "") + '・') + m.tracks + ' トラック・' + m.bars + ' 小節</span></div>' +
        '<div class="dxm-rb">' + pvBtn("my:" + it.id, "&#x25B6;&#xFE0F;") + '<button class="modal-btn dxm-b" data-xmynew="' + esc(it.id) + '">&#x1F195; 新しい曲で</button><button class="modal-btn dxm-b" data-xmyexp="' + esc(it.id) + '">書き出す</button><button class="modal-btn dxm-b' + (ui.mydel === it.id ? ' dxm-warn' : '') + '" data-xmydel="' + esc(it.id) + '">' + (ui.mydel === it.id ? 'もう一度押すと消えます' : '消す') + '</button></div></div>';
    }
    if (l.length) { x += '<div class="dxm-opt dxm-forms"><span>新しい曲のキー</span>' + selHtml('data-xmykey aria-label="新しい曲のキー"', [["", "元のキー"]].concat(KEYS.map(function (k, j) { return [j, k]; })), ui.mykey === undefined || ui.mykey === null ? "" : ui.mykey) + '</div>'; }
    x += '<div class="dxm-go">' + (l.length ? '<button class="modal-btn dxm-b" data-xm="myExpAll">&#x1F4E4; ぜんぶ書き出す</button>' : '') + '<label class="modal-btn dxm-b dxm-file">&#x1F4E5; 読みこむ（JSON）<input type="file" accept=".json,application/json" class="dxm-myfile"></label></div>';
    if (ui.myUrl) { // §345 A16: 名前・大きさ・ファイルに保存（共有）・ダウンロード・結果の案内
      var Dw = window.UGDaw, sn = ui.mySaved && Dw && Dw.SAVE_NOTE ? Dw.SAVE_NOTE[ui.mySaved] : "";
      x += '<div class="dxm-prev small"><b>' + esc(ui.myFile) + '</b>（' + (ui.myBytes < 1024 ? ui.myBytes + ' バイト' : Math.ceil(ui.myBytes / 1024) + ' KB') + '）<div class="dxm-go">' + (Dw && Dw.saveFile ? '<button class="modal-btn dxm-b" data-xm="mySaveFile">&#x1F4BE; ファイルに保存（共有）</button>' : '') + '<a class="modal-btn dxm-b" href="' + ui.myUrl + '" download="' + esc(ui.myFile) + '">&#x2B07;&#xFE0F; ダウンロード</a></div>' + (sn ? '<div class="' + (ui.mySaved === "fail" ? "dxm-warn" : "") + '">' + esc(sn) + '</div>' : '') + '</div>';
    }
    return x + '</div>';
  }
  // §345 A16: 名前は「マイテンプレート_名前（ぜんぶ）_日時.json」（DAW の書き出しと同じ形・同じ名前を作らない）
  function myLink(items, label) {
    try { if (ui.myUrl) { URL.revokeObjectURL(ui.myUrl); } } catch (e) {}
    var Dw = window.UGDaw, txt = myExport(items);
    ui.myUrl = ""; ui.mySaved = ""; ui.myBytes = txt.length;
    ui.myFile = Dw && Dw.outName ? Dw.outName("マイテンプレート", plain(label).substring(0, 24), "json") : "gorilla-my-template.json";
    try { ui.myBlob = new Blob([txt], { type: "application/json" }); ui.myUrl = URL.createObjectURL(ui.myBlob); } catch (e2) { ui.myUrl = ""; ui.myBlob = null; return false; }
    return true;
  }

  // ---------- §345 A25 ハモりづくり（主旋律 → 上ハモ・下ハモ・オクターブ・コードの音・対旋律の候補）----------
  // 決まった計算（同じ曲・同じ設定なら同じ音符）。元のメロディは変えない。結果は編集できる候補
  var HARM_KINDS = [["up", "上ハモ"], ["down", "下ハモ"], ["oct", "オクターブ（下）"], ["chord", "コードの音を優先"], ["counter", "すき間の対旋律"]];
  var HARM_SNDS = [["xm-choir", "コーラス"], ["xm-strings", "ストリングス"], ["xm-warmpiano", "ピアノ"], ["xm-choirpad", "声のようなパッド"], ["xm-flute", "フルート"]];
  function harmScale(sk) { return sk.key === null ? null : (sk.kmode === "min" ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(function (x) { return (x + sk.key) % 12; }); }
  function inSc(sc, m) { return sc.indexOf(((m % 12) + 12) % 12) >= 0; }
  // スケールの上で steps 度動かす（スケールの外の音からは、まず近いスケールの音へ）
  function scaleStep(sc, m, steps) { var dir = steps > 0 ? 1 : -1, n = Math.abs(steps), g = 0; while (n > 0 && g++ < 48) { m += dir; if (inSc(sc, m)) { n--; } } return m; }
  // 曲の tick → その小節のコードの構成音（無ければ null）
  function chordPcsAt(p, sc0, tick, key) { var M = DM(), b = M.tickToBar(p, tick).bar - 1, id = sc0[b]; return id ? chordOf(key, id) : null; }
  // 主旋律のトラック → 見本 { ok, why, kind, src, clips: [{ start, len, name, notes }], stats }
  function harmPlan(p, tid, kind, snd) {
    var M = DM(), t = M.findTrack(p, tid), sk = songKey(p), sc = harmScale(sk), cmap = songChords(p);
    if (!t || t.kind !== "midi" || M.isDrum(t) || M.isAudio(t)) { return { ok: false, why: "メロディ（MIDI）のトラックを選んでください" }; }
    if (!HARM_KINDS.some(function (k) { return k[0] === kind; })) { return { ok: false, why: "ハモりの種類を選んでください" }; }
    if (kind !== "oct" && !sc) { return { ok: false, why: "曲のキーがないので、スケールに沿ったハモりは作れません（🎼 コード でキーを決めるか、オクターブを使ってください）" }; }
    var all = []; t.clips.forEach(function (c) { if (c.type === "midi") { c.notes.forEach(function (n) { all.push({ c: c, n: n, at: c.start + n[0] - (c.offset || 0) }); }); } });
    if (!all.length) { return { ok: false, why: "このトラックに音符がありません（先にメロディを入れてください）" }; }
    var lo = 127, hi = 0; all.forEach(function (x) { lo = Math.min(lo, x.n[2]); hi = Math.max(hi, x.n[2]); });
    var prev = null, st0 = { notes: 0, leaps: 0, cross: 0, sameDirLeaps: 0, chordTones: 0, withChord: 0, outRange: 0, maxLeap: 0 }, out = [], prevMel = null;
    function choose(cands, m) { // 前のハモりの音から近い（跳ばない）ものを選ぶ
      var best = null, bd = 999; cands.forEach(function (c) { if (c === null || c < 24 || c > 100) { return; } var d = prev === null ? 0 : Math.abs(c - prev); if (d < bd) { bd = d; best = c; } }); return best;
    }
    all.sort(function (a, b) { return a.at - b.at || b.n[2] - a.n[2]; });
    var lastAt = -1;
    all.forEach(function (x) {
      if (x.at === lastAt) { return; } // 同じ位置の 2 つめの音（和音）は、いちばん上だけ
      lastAt = x.at;
      var m = x.n[2], ch = chordPcsAt(p, cmap, x.at, sk.key === null ? 0 : sk.key), pcs = ch ? ch.pcs : null, isCt = function (v) { return pcs && pcs.indexOf(((v % 12) + 12) % 12) >= 0; }, h = null;
      if (kind === "oct") { h = m - 12 >= 36 ? m - 12 : m + 12; }
      else if (kind === "up" || kind === "down") {
        var dir = kind === "up" ? 1 : -1, third = scaleStep(sc, m, 2 * dir), fourth = scaleStep(sc, m, 3 * dir), cands = [];
        if (isCt(third) || !isCt(fourth)) { cands.push(third); } if (isCt(fourth)) { cands.push(fourth); }
        h = choose(cands.filter(function (v) { return Math.abs(v - m) >= 3; }), m); if (h === null) { h = third; }
      } else if (kind === "chord") {
        if (pcs) { var c2 = [], v; for (v = m - 3; v >= m - 9; v--) { if (isCt(v)) { c2.push(v); } } h = choose(c2, m); }
        if (h === null) { h = scaleStep(sc, m, -2); }
      }
      if (kind === "counter") { return; }
      out.push({ at: x.at, d: x.n[1], m: h, v: Math.max(0.3, Math.round(x.n[3] * 0.8 * 1000) / 1000), mel: m });
      prev = h;
    });
    if (kind === "counter") { // メロディが休んでいる拍に、コードの音を 4 分音符で（なめらかに）
      var PPQ = M.PPQ, end = 0, pv = null, sounding = function (tk) { return all.some(function (x) { return x.at <= tk && tk < x.at + Math.min(PPQ, Math.max(x.n[1], PPQ / 4)); }); }; // 鳴りはじめの 1 拍だけ「ふさがっている」（のばしている音のあいだは対旋律が動ける）
      // 主旋律の音があるクリップの、最初の音の拍から最後の音の終わりまで（メロディのないセクションは埋めない）
      var spans = []; t.clips.forEach(function (c) { if (c.type !== "midi" || !c.notes.length) { return; } var f0 = null, l0 = 0; c.notes.forEach(function (n) { var a0 = c.start + n[0] - (c.offset || 0); if (f0 === null || a0 < f0) { f0 = a0; } l0 = Math.max(l0, a0 + Math.max(n[1], PPQ / 4)); }); spans.push([Math.floor(f0 / PPQ) * PPQ, l0]); });
      var mid = Math.round((lo + hi) / 2) - 7;
      for (var si = 0; si < spans.length; si++) for (var tk = spans[si][0]; tk < spans[si][1]; tk += PPQ) {
        if (sounding(tk)) { continue; }
        var ch2 = chordPcsAt(p, cmap, tk, sk.key), cc = [], z;
        if (!ch2) { continue; }
        for (z = mid - 7; z <= mid + 7; z++) { if (ch2.pcs.indexOf(((z % 12) + 12) % 12) >= 0) { cc.push(z); } }
        var target = pv === null ? mid : pv, bz = null, bdz = 999; cc.forEach(function (z2) { var d = Math.abs(z2 - target) + (z2 === pv ? 1.5 : 0); if (d < bdz) { bdz = d; bz = z2; } });
        if (bz === null) { continue; }
        out.push({ at: tk, d: PPQ, m: bz, v: 0.6, mel: null }); pv = bz;
      }
    }
    // 評価（目安）
    var lastH = null, lastM = null;
    out.forEach(function (o) {
      st0.notes++;
      var ch3 = chordPcsAt(p, cmap, o.at, sk.key === null ? 0 : sk.key);
      if (ch3) { st0.withChord++; if (ch3.pcs.indexOf(((o.m % 12) + 12) % 12) >= 0) { st0.chordTones++; } }
      if (o.m < 36 || o.m > 88) { st0.outRange++; }
      if (o.mel !== null && ((kind === "up" && o.m < o.mel) || ((kind === "down" || kind === "chord" || kind === "oct") && o.m > o.mel && !(kind === "oct" && o.m === o.mel + 12)))) { st0.cross++; }
      if (lastH !== null) { var lp = Math.abs(o.m - lastH); st0.maxLeap = Math.max(st0.maxLeap, lp); if (lp > 7) { st0.leaps++; } if (o.mel !== null && lastM !== null) { var dm = o.mel - lastM, dh = o.m - lastH; if (Math.abs(dm) >= 5 && Math.abs(dh) >= 5 && dm * dh > 0) { st0.sameDirLeaps++; } } }
      lastH = o.m; lastM = o.mel;
    });
    // クリップ（主旋律と同じ区切り）に分ける
    var clips = t.clips.filter(function (c) { return c.type === "midi"; }).map(function (c) {
      var ns = out.filter(function (o) { return o.at >= c.start && o.at < c.start + c.len; }).map(function (o) { var lt = o.at - c.start; return [lt, Math.max(1, Math.min(o.d > 0 ? o.d : PPQ0(), c.len - lt)), Math.max(0, Math.min(127, o.m)), o.v]; });
      return { start: c.start, len: c.len, name: ((c.ext && c.ext.name) || "") + "（" + lbl(HARM_KINDS, kind) + "）", notes: M.cleanNotes(ns) };
    });
    function PPQ0() { return M.PPQ; }
    st0.chordRate = st0.withChord ? Math.round(st0.chordTones / st0.withChord * 100) : null;
    return { ok: true, kind: kind, src: tid, srcName: t.name, snd: snd || HARM_SNDS[0][0], clips: clips, stats: st0, range: [out.reduce(function (a, o) { return Math.min(a, o.m); }, 127), out.reduce(function (a, o) { return Math.max(a, o.m); }, 0)] };
  }
  // 新しいトラックとして足す（曲を変える・↶ は呼ぶ側）→ { ok, track }
  function harmApply(p, pl) {
    var M = DM(); if (!pl || !pl.ok) { return { ok: false, why: "見本がありません" }; }
    if (p.tracks.length >= M.MAX_TRACKS) { return { ok: false, why: "トラックは " + M.MAX_TRACKS + " 本までです" }; }
    var t = makeTrack(p, pl.snd, (pl.srcName + "の" + lbl(HARM_KINDS, pl.kind)).substring(0, 30));
    if (!t) { return { ok: false, why: "トラックを足せませんでした" }; }
    t.ext.harm = { src: pl.src, kind: pl.kind };
    var srcIdx = -1, i; for (i = 0; i < p.tracks.length; i++) { if (p.tracks[i].id === pl.src) { srcIdx = i; } }
    if (srcIdx >= 0) { p.tracks.splice(p.tracks.indexOf(t), 1); p.tracks.splice(srcIdx + 1, 0, t); } // 主旋律のすぐ下に
    pl.clips.forEach(function (c) { if (c.notes.length) { M.newMidiClip(p, t, c.start, c.len, JSON.parse(JSON.stringify(c.notes)), c.name); } });
    return { ok: true, track: t };
  }
  // 試聴（主旋律 ＋ ハモり・はじめの音から 4 小節）
  function harmItems(h, pl) {
    var p = h.project(), M = DM(), src = M.findTrack(p, pl.src), first = null, out = [];
    src.clips.forEach(function (c) { c.notes.forEach(function (n) { var a = c.start + n[0] - (c.offset || 0); if (first === null || a < first) { first = a; } }); });
    if (first === null) { return out; }
    var b0 = M.barToTick(p, M.tickToBar(p, first).bar - 1), b1 = b0 + 4 * M.ticksPerBar(M.meterAt(p, b0)), sp = 60 / M.bpmAt(p, b0) / M.PPQ;
    function add(clips, ins) { clips.forEach(function (c) { c.notes.forEach(function (n) { var a = c.start + n[0] - (c.offset || 0); if (a >= b0 && a < b1) { out.push({ at: (a - b0) * sp, m: n[2], v: n[3], sec: Math.max(0.05, n[1] * sp), ins: ins }); } }); }); }
    add(src.clips, instrument(trackSnd(src) || "xm-musicbox"));
    add(pl.clips, instrument(pl.snd));
    return out;
  }
  function harmTab(h) {
    var p = h.project(), M = DM(), x = '<div class="dxm-harm"><p class="small">主旋律から、ハモりや対旋律の<b>候補</b>を作ります（曲のコード・スケール・音域を見て作ります）。試聴して、よければ新しいトラックに足します（元のメロディは変えません。足したあとピアノロールで直せます）。</p>';
    var ts = p.tracks.filter(function (t) { return t.kind === "midi" && !M.isDrum(t) && !M.isAudio(t) && t.clips.some(function (c) { return c.notes && c.notes.length; }); });
    if (!ts.length) { return x + '<p class="dxm-warn">音符のある MIDI のトラックがありません。先にメロディを入れてください。</p></div>'; }
    if (!ui.hsrc || !ts.some(function (t) { return t.id === ui.hsrc; })) { var mt = ts.filter(function (t) { return /^メロディ/.test(t.name); })[0]; ui.hsrc = (mt || ts[0]).id; }
    x += '<div class="dxm-opt dxm-forms"><span>主旋律</span>' + ts.map(function (t) { return chip("data-xhsrc", t.id, esc(t.name), ui.hsrc === t.id); }).join("") + '</div>';
    x += '<div class="dxm-opt dxm-forms"><span>種類</span>' + HARM_KINDS.map(function (k) { return chip("data-xhkind", k[0], k[1], ui.hkind === k[0]); }).join("") + '</div>';
    x += '<div class="dxm-opt dxm-forms"><span>音色</span>' + HARM_SNDS.map(function (k) { return chip("data-xhsnd", k[0], k[1], (ui.hsnd || HARM_SNDS[0][0]) === k[0]); }).join("") + '</div>';
    if (ui.hkind) {
      var pl = harmPlan(p, ui.hsrc, ui.hkind, ui.hsnd); ui.hplan = pl;
      if (!pl.ok) { x += '<p class="dxm-warn">&#x26A0;&#xFE0F; ' + esc(pl.why) + '</p>'; }
      else {
        var s = pl.stats;
        x += '<div class="dxm-prev small"><b>見本: ' + esc(pl.srcName) + ' → ' + esc(lbl(HARM_KINDS, pl.kind)) + '</b>・' + s.notes + ' 音・音域 ' + esc(noteNameX(pl.range[0])) + '〜' + esc(noteNameX(pl.range[1])) + '<br>目安: ' + (s.chordRate !== null ? 'コードの音 ' + s.chordRate + '%・' : '') + '大きな跳躍（7 半音より大）' + s.leaps + '・いちばん大きな跳躍 ' + s.maxLeap + ' 半音・主旋律との交差 ' + s.cross + '・同じ向きの大きな跳躍 ' + s.sameDirLeaps + (s.outRange ? '・音域の外 ' + s.outRange : '') + '<br>機械の目安です。自然に聞こえるかは試聴して決めてください（足したあと手で直せます）。</div>';
        x += '<div class="dxm-go">' + pvBtn("hm", "&#x25B6;&#xFE0F; 主旋律と試聴") + '<button class="modal-btn dxm-b dxm-main" data-xm="hAdd">&#x2795; 新しいトラックとして足す</button></div>';
      }
    } else { x += '<p class="small">種類を選ぶと見本が出ます。</p>'; }
    return x + '</div>';
  }
  function noteNameX(m) { var NN = ["C", "C#", "D", "E♭", "E", "F", "F#", "G", "A♭", "A", "B♭", "B"]; return NN[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); }
  // ---------- §345 A29 セクションのつなぎ（フィル・ベースのつなぎ・コードの音のつなぎ・アクセント）----------
  // つなぎは別のトラック（🔗 つなぎ（ドラム／ベース／コード））の別のクリップに作る。元のクリップは変えない。
  // ドラムのフィル・ベースのつなぎを鳴らす所だけ、元のドラム・ベースの音を鳴らさない（p.ext.xmLinks[セクション].mask ＝ [トラック, from, to]。noteEvents が見る）。外せば元どおり
  var LINK_KINDS = [["drum", "ドラムのフィル"], ["bass", "ベースのつなぎ"], ["chord", "コードの音のつなぎ"], ["acc", "アクセント（次の頭）"]];
  var LINK_DENS = [[1, "1 拍"], [2, "2 拍"], [3, "1 小節"]], LINK_STR = [[1, "弱"], [2, "中"], [3, "強"]];
  var LINK_TRACK = { drum: "&#x1F517; つなぎ（ドラム）", bass: "&#x1F517; つなぎ（ベース）", chord: "&#x1F517; つなぎ（コード）" };
  function linkOf(p, secId) { var e = p.ext && p.ext.xmLinks; return e && e[secId] ? e[secId] : null; }
  function linkRole(t) {
    var M = DM(), x = null, i, j;
    if (!t || t.kind !== "midi" || (t.ext && (t.ext.linkTrack || t.ext.harm))) { return ""; }
    if (M.isDrum(t)) { return "drum"; }
    for (i = 0; i < t.clips.length && !x; i++) { if (t.clips[i].ext && t.clips[i].ext.xgen && t.clips[i].ext.xgen.pat) { x = t.clips[i].ext.xgen.pat; } }
    if (!x) { return ""; }
    j = catOf(x);
    return j === "bass" ? "bass" : (j === "keys" || j === "str" ? "chord" : "");
  }
  // 見本: o = { kinds: { drum, bass, chord, acc }, dens（1〜3）, str（1〜3）, seed }。曲は変えない
  function linkPlan(p, secId, o) {
    var M = DM(), L = M.sectionsOf(p), i, si = -1;
    for (i = 0; i < L.length; i++) { if (L[i].id === secId) { si = i; } }
    if (si < 0) { return { ok: false, why: "セクションが見つかりません" }; }
    if (si + 1 >= L.length) { return { ok: false, why: "最後のセクションのあとには、つなぐ先がありません" }; }
    o = o || {}; var kinds = o.kinds || { drum: true }, dens = clamp(Math.round(Number(o.dens) || 1), 1, 3), str = clamp(Math.round(Number(o.str) || 2), 1, 3), seed = Math.max(1, Math.round(Number(o.seed) || 1));
    var sec = L[si], nxt = L[si + 1], B = nxt.tick, m = M.meterAt(p, B - 1), tpb = M.ticksPerBar(m), comp = m.den === 8 && m.num % 3 === 0 && m.num > 3;
    var bu = comp ? 1440 : Math.round(3840 / m.den), sub = comp ? 480 : 240, bs = M.barToTick(p, M.tickToBar(p, B - 1).bar - 1);
    var W = Math.min(tpb, dens === 3 ? tpb : dens * bu), w0 = Math.max(bs, B - W), vs = [0.78, 0.92, 1.05][str - 1];
    var sk = songKey(p), chs = songChords(p), bar0 = M.tickToBar(p, w0).bar - 1, barN = M.tickToBar(p, B).bar - 1;
    var cur = sk.key !== null && chs[bar0] ? chordOf(sk.key, chs[bar0]) : null, nx = sk.key !== null && chs[barN] ? chordOf(sk.key, chs[barN]) : null;
    var out = { ok: true, sec: sec, next: nxt, B: B, w0: w0, bs: bs, W: W, o: { kinds: { drum: !!kinds.drum, bass: !!kinds.bass, chord: !!kinds.chord, acc: !!kinds.acc }, dens: dens, str: str, seed: seed }, parts: [], mask: [], skip: [], target: {} };
    if (typeof o.dt === "string" && o.dt) { out.o.dt = o.dt; } if (typeof o.bt === "string" && o.bt) { out.o.bt = o.bt; } // §347 A49: 付ける先のトラック（"none" ＝ 付けない）
    function rnd(k) { var h = (seed * 2654435761 + si * 40503 + k * 97) >>> 0; h = (h ^ (h >>> 13)) >>> 0; h = (h * 1274126177) >>> 0; return (h >>> 8) / 16777216; }
    var roles = {}, hasClip = function (t) { return t.clips.some(function (c) { return c.start < B && c.start + c.len > w0 - tpb; }); }; p.tracks.forEach(function (t) { var r = linkRole(t); if (r && !roles[r] && hasClip(t)) { roles[r] = t; } });
    // §347 A49: 付ける先を決めた（🎸 バンド・画面で選んだ）ときは、そのトラックだけ（ほかのドラム・ベースには付けない）
    [["drum", out.o.dt, "ドラム"], ["bass", out.o.bt, "ベース"]].forEach(function (q) { if (!q[1]) { return; } var tq = q[1] === "none" ? null : M.findTrack(p, q[1]); roles[q[0]] = tq && hasClip(tq) && linkRole(tq) === q[0] ? tq : null; if (!roles[q[0]] && out.o.kinds[q[0]]) { out.skip.push("選んだ" + q[2] + "のトラックに、この境目の音がない（ほかの" + q[2] + "には付けません）"); out.o.kinds[q[0]] = q[0] === "drum" ? out.o.kinds.drum : false; } });
    if (roles.drum) { out.target.drum = roles.drum.name; } if (roles.bass) { out.target.bass = roles.bass.name; }
    var span = function (t) { var n = 0; t.clips.forEach(function (c) { c.notes.forEach(function (q) { var a = c.start + q[0] - (c.offset || 0); if (a >= w0 && a < B) { n++; } }); }); return n; };
    // ドラムのフィル（スネアの 16 分 → タムをおりる・だんだん強く）
    if (out.o.kinds.drum) {
      var dt = roles.drum;
      if (!dt) { if (!out.o.dt) { out.skip.push("ドラムのトラックがない"); } }
      else {
        var n = Math.round(W / sub), ns = [], v0 = 0.45, var0 = Math.floor(rnd(1) * 3), toms = [48, 45, 43], k;
        for (k = 0; k < n; k++) {
          var at = w0 + k * sub, fr = n > 1 ? k / (n - 1) : 1, m0 = 38;
          if (var0 === 1 && fr >= 0.5) { m0 = toms[Math.min(2, Math.floor((fr - 0.5) * 6))]; }
          else if (var0 === 2 && k % 2 === 1 && fr > 0.25) { m0 = toms[Math.min(2, Math.floor(fr * 3))]; }
          if (dens === 1 && str === 1 && k % 2 === 1) { continue; } // 弱い 1 拍 ＝ 8 分だけ
          ns.push([at, 0, m0, Math.round(Math.min(1, (v0 + 0.45 * fr) * vs) * 1000) / 1000]);
        }
        if (n >= 4) { ns.push([w0, 0, 36, Math.round(0.7 * vs * 1000) / 1000]); }
        if (out.o.kinds.acc) {
          var hasCrash = dt.clips.some(function (c) { return c.notes.some(function (q) { return q[2] === 49 && c.start + q[0] - (c.offset || 0) === B; }); });
          if (hasCrash) { out.skip.push("次の頭にはもうクラッシュがある（アクセントは足さない）"); } else { ns.push([B, 0, 49, Math.round(Math.min(1, 0.8 * vs) * 1000) / 1000]); ns.push([B, 0, 36, Math.round(Math.min(1, 0.85 * vs) * 1000) / 1000]); }
        }
        out.parts.push({ kind: "drum", src: dt, notes: ns }); out.mask.push([dt.id, w0, B, span(dt)]);
      }
    } else if (out.o.kinds.acc) { out.skip.push("アクセントはドラムのフィルといっしょに使います"); }
    // ベースのつなぎ（次のコードのルートへ、スケールで近づく）
    if (out.o.kinds.bass) {
      var bt = roles.bass;
      if (!bt) { if (!out.o.bt) { out.skip.push("ベースのトラックがない"); } }
      else if (!nx) { out.skip.push("曲のキー・コードがない（ベースのつなぎは作れない）"); }
      else {
        var sc = harmScale(sk), last = 40, bk = -1;
        bt.clips.forEach(function (c) { c.notes.forEach(function (q) { var a = c.start + q[0] - (c.offset || 0); if (a < w0 && a > bk) { bk = a; last = q[2]; } }); });
        var tgt = nx.root + 36; while (tgt < 33) { tgt += 12; } while (tgt > 52) { tgt -= 12; } if (Math.abs(tgt + 12 - last) < Math.abs(tgt - last) && tgt + 12 <= 52) { tgt += 12; } if (Math.abs(tgt - 12 - last) < Math.abs(tgt - last) && tgt - 12 >= 28) { tgt -= 12; }
        var g = comp ? 480 : (dens === 3 ? 480 : bu / 2), cnt = Math.min(4, Math.max(2, Math.round(W / g))), up = last <= tgt, bn = [], j;
        for (j = cnt; j >= 1; j--) { var pm = scaleStep(sc, tgt, up ? -j : j); if (j === 1 && rnd(2) < 0.5) { pm = tgt + (up ? -1 : 1); } bn.push([B - j * g, Math.round(g * 0.85), pm, Math.round(Math.min(1, 0.72 * vs) * 1000) / 1000]); }
        out.parts.push({ kind: "bass", src: bt, notes: bn.filter(function (q) { return q[0] >= w0; }) }); out.mask.push([bt.id, w0, B, span(bt)]);
      }
    }
    // コードの音のつなぎ（いまのコードの音を上へ・最後は次のコードの音）。元の伴奏は鳴らしたまま（小さめに重ねる）
    if (out.o.kinds.chord) {
      var ct = roles.chord;
      if (!cur || !nx) { out.skip.push("曲のキー・コードがない（コードのつなぎは作れない）"); }
      else {
        var g2 = comp ? 480 : bu / 2, c2 = Math.min(6, Math.max(2, Math.round(W / g2))), pcs = cur.pcs.slice().sort(function (a, b) { return a - b; }), cn = [], q2, base = 60;
        var tones = []; for (q2 = 0; q2 < 3; q2++) { pcs.forEach(function (pc) { var mm = base + q2 * 12 + ((pc - base) % 12 + 12) % 12; if (mm >= 60 && mm <= 79) { tones.push(mm); } }); }
        tones = tones.filter(function (x, ix) { return tones.indexOf(x) === ix; }).sort(function (a, b) { return a - b; });
        var st0 = Math.floor(rnd(3) * Math.max(1, tones.length - c2));
        for (q2 = 0; q2 < c2 - 1; q2++) { cn.push([B - (c2 - q2) * g2, Math.round(g2 * 0.8), tones[Math.min(tones.length - 1, st0 + q2)], Math.round(Math.min(1, 0.5 * vs) * 1000) / 1000]); }
        var lastT = tones[Math.min(tones.length - 1, st0 + c2 - 2)], best = null; nx.pcs.forEach(function (pc) { var mm = lastT + ((pc - lastT) % 12 + 12) % 12; if (mm === lastT) { mm += 12; } if (best === null || mm < best) { best = mm; } });
        cn.push([B - g2, Math.round(g2 * 0.8), best, Math.round(Math.min(1, 0.55 * vs) * 1000) / 1000]);
        out.parts.push({ kind: "chord", src: ct || null, notes: cn.filter(function (q) { return q[0] >= w0; }) });
      }
    }
    out.n = out.parts.reduce(function (a, q) { return a + q.notes.length; }, 0);
    if (!out.parts.length) { out.ok = false; out.why = out.skip.length ? out.skip.join("・") : "作るものを選んでください"; }
    return out;
  }
  // つなぎのトラック（なければ作る・元のトラックの音色を写す）
  function linkTrack(p, kind, src) {
    var M = DM(), i;
    for (i = 0; i < p.tracks.length; i++) { if (p.tracks[i].ext && p.tracks[i].ext.linkTrack === kind) { return p.tracks[i]; } }
    if (p.tracks.length >= M.MAX_TRACKS) { return null; }
    var t = src ? M.newTrack(p, plain(LINK_TRACK[kind]), JSON.parse(JSON.stringify(src.instrument))) : makeTrack(p, kind === "drum" ? "@drum" : "xm-warmpiano", plain(LINK_TRACK[kind]));
    if (!t) { return null; }
    if (src) { t.vol = src.vol; t.pan = src.pan; if (src.ext && src.ext.xm) { t.ext.xm = src.ext.xm; } if (src.fx) { t.fx = JSON.parse(JSON.stringify(src.fx)); } }
    t.name = plain(LINK_TRACK[kind]); t.ext.icon = "&#x1F517;"; t.ext.linkTrack = kind;
    return t;
  }
  // 外す（そのセクションのつなぎのクリップ・マスク・空になったつなぎのトラック）
  function linkRemove(p, secId) {
    var M = DM(), e = p.ext && p.ext.xmLinks, l = e && e[secId], n = 0;
    if (!l) { return { ok: false, why: "つなぎがありません" }; }
    (l.clips || []).forEach(function (id) { if (M.findClip(p, id) && M.deleteClip(p, id)) { n++; } });
    delete e[secId];
    if (!Object.keys(e).length) { delete p.ext.xmLinks; }
    p.tracks = p.tracks.filter(function (t) { return !(t.ext && t.ext.linkTrack && !t.clips.length); });
    return { ok: true, n: n };
  }
  function linkApply(p, pl) {
    var M = DM(); if (!pl || !pl.ok) { return { ok: false, why: (pl && pl.why) || "見本がありません" }; }
    if (linkOf(p, pl.sec.id)) { linkRemove(p, pl.sec.id); }
    var rec = { o: JSON.parse(JSON.stringify(pl.o)), mask: pl.mask.map(function (q) { return [q[0], q[1], q[2]]; }), clips: [], next: pl.next.id };
    var start = pl.bs, end = pl.B + (pl.o.kinds.acc ? Math.round(M.PPQ) : 0);
    pl.parts.forEach(function (pt) {
      if (!pt.notes.length) { return; }
      var t = linkTrack(p, pt.kind, pt.src); if (!t) { return; }
      var len = Math.max(end, pl.B) - start, ns = pt.notes.map(function (q) { return [q[0] - start, q[1], q[2], q[3]]; }), c = M.newMidiClip(p, t, start, len, ns, "つなぎ " + pl.sec.name + "→" + pl.next.name);
      if (c) { c.ext.link = pl.sec.id; rec.clips.push(c.id); }
    });
    p.ext = p.ext || {}; p.ext.xmLinks = p.ext.xmLinks || {}; p.ext.xmLinks[pl.sec.id] = rec;
    return { ok: true, n: rec.clips.length };
  }
  // おすすめ（次のセクションの種類で）: サビ・ラストサビへは 2 拍・強・ベース・アクセント／B メロ・ソロへは 1 拍・中・ベース／ほかは 1 拍・弱
  function linkRecOpt(next) {
    var ty = secTypeOfName(next.name);
    if (ty === "chorus" || ty === "last" || ty === "drop") { return { kinds: { drum: true, bass: true, acc: ty !== "drop" }, dens: 2, str: 3, seed: 1 }; }
    if (ty === "B" || ty === "solo") { return { kinds: { drum: true, bass: true }, dens: 1, str: 2, seed: 1 }; }
    if (ty === "outro") { return { kinds: { drum: true }, dens: 2, str: 2, seed: 1 }; }
    return { kinds: { drum: true }, dens: 1, str: 1, seed: 1 };
  }
  function linkRecPlans(p) { var M = DM(), L = M.sectionsOf(p), out = [], i; for (i = 0; i + 1 < L.length; i++) { out.push(linkPlan(p, L[i].id, linkRecOpt(L[i + 1]))); } return out; }
  // 作りなおす（コード・テンポが変わったとき）: 覚えている設定で全部
  function linkRebuild(p) { var e = p.ext && p.ext.xmLinks, ks = e ? Object.keys(e) : [], n = 0; ks.forEach(function (id) { var o = e[id].o; var pl = linkPlan(p, id, o); linkRemove(p, id); if (pl.ok) { linkApply(p, linkPlan(p, id, o)); n++; } }); return { ok: true, n: n }; }
  // A／B の試聴: 境目の 1 小節前から 2 小節（A ＝ いま・B ＝ 見本）
  function linkItems(h, pl, after) {
    var p = h.project(), M = DM(), a0 = M.barToTick(p, Math.max(0, M.tickToBar(p, pl.B - 1).bar - 2)), a1 = pl.B + M.ticksPerBar(M.meterAt(p, pl.B)), sp = 60 / M.bpmAt(p, a0) / M.PPQ, out = [], cur = linkOf(p, pl.sec.id);
    var ev = M.noteEvents(p, a0, a1), masks = after ? pl.mask : [];
    ev.forEach(function (e) {
      var t = M.findTrack(p, e.track), drum = M.isDrum(t);
      if (after && cur && (cur.clips || []).indexOf(e.clip) >= 0) { return; } // いまのつなぎは見本に置きかえる
      if (masks.some(function (q) { return q[0] === e.track && e.tick >= q[1] && e.tick < q[2]; })) { return; }
      out.push({ at: (e.tick - a0) * sp, m: e.m, v: e.v, sec: drum ? 0 : Math.max(0.05, (e.end - e.tick) * sp), ins: drum ? null : instrument(trackSnd(t)), drum: drum });
    });
    if (after) { pl.parts.forEach(function (pt) { var drum = pt.kind === "drum", ins = drum ? null : instrument(pt.src ? trackSnd(pt.src) : "xm-warmpiano"); pt.notes.forEach(function (q) { out.push({ at: (q[0] - a0) * sp, m: q[2], v: q[3], sec: drum ? 0 : Math.max(0.05, q[1] * sp), ins: ins, drum: drum }); }); }); }
    return out;
  }
  function linkHtml(h) {
    var p = h.project(), M = DM(), L = M.sectionsOf(p), i, x = '<p class="small dxm-thead">&#x1F517; セクションのつなぎ（フィル・ベース・コードの音・アクセント）。盛り上がりとは別に、境目だけに足します。元のクリップは変えません（外せば元どおり）</p>';
    if (L.length < 2) { return x + '<p class="small">セクションが 2 つ以上あると使えます。</p>'; }
    x += '<div class="dxm-links">';
    for (i = 0; i + 1 < L.length; i++) { var l = linkOf(p, L[i].id); x += '<button class="dxm-chip' + (ui.lsec === L[i].id ? ' on' : '') + (l ? ' dxm-cur' : '') + '" data-xlsec="' + esc(L[i].id) + '">' + esc(L[i].name) + '→' + esc(L[i + 1].name) + (l ? ' &#x1F517;' : '') + '</button>'; }
    x += '</div>';
    if (ui.lsec) {
      var lo = ui.lopt || {}, pl = linkPlan(p, ui.lsec, lo); ui.lplan = pl;
      x += '<div class="dxm-opt">' + LINK_KINDS.map(function (k) { return chip("data-xlk", k[0], k[1], !!(lo.kinds && lo.kinds[k[0]])); }).join("") + '</div>';
      var dts = p.tracks.filter(function (t) { return linkRole(t) === "drum"; }); // §347 A49: フィルを付けるドラム（テンプレート・バンドなど、いくつかあるとき選べる）
      if (dts.length > 1) { x += '<div class="dxm-opt"><span>フィルを付けるドラム</span>' + chip("data-xldt", "", "おまかせ（上のトラック）", !lo.dt) + dts.map(function (t) { return chip("data-xldt", t.id, esc(t.name) + (t.ext && t.ext.band ? "（バンド）" : (t.clips.some(function (c) { return c.ext && c.ext.xgen; }) ? "（テンプレート・伴奏）" : "")), lo.dt === t.id); }).join("") + '</div>'; }
      if (pl.ok && (pl.target.drum || pl.target.bass)) { x += '<div class="small">付ける先: ' + (pl.target.drum ? 'ドラム「' + esc(pl.target.drum) + '」' : '') + (pl.target.bass ? (pl.target.drum ? '・' : '') + 'ベース「' + esc(pl.target.bass) + '」' : '') + '</div>'; }
      x += '<div class="dxm-opt"><span>長さ</span>' + LINK_DENS.map(function (d) { return chip("data-xld", d[0], d[1], lo.dens === d[0]); }).join("") + '<span>強さ</span>' + LINK_STR.map(function (d) { return chip("data-xls", d[0], d[1], lo.str === d[0]); }).join("") + '<button class="modal-btn dxm-b" data-xm="lSeed">&#x1F3B2; 別の形（#' + (lo.seed || 1) + '）</button></div>';
      x += '<div class="dxm-prev small">' + (pl.ok ? '見本: ' + esc(pl.sec.name) + ' の終わり ' + Math.round(pl.W / M.PPQ * 100) / 100 + ' 拍・音 ' + pl.n + ' 個（' + pl.parts.map(function (q) { return esc(q.kind === "drum" ? "ドラム" : (q.kind === "bass" ? "ベース" : "コード")) + ' ' + q.notes.length; }).join("・") + '）' + (pl.mask.length ? '・その所の元のドラム／ベースは鳴らしません' : '') + (pl.skip.length ? '・' + esc(pl.skip.join("・")) : '') : '&#x26A0;&#xFE0F; ' + esc(pl.why)) +
        '<div class="dxm-go">' + pvBtn("la", "&#x25B6;&#xFE0F; A（いま）") + (pl.ok ? pvBtn("lb", "&#x25B6;&#xFE0F; B（つなぎ）") + '<button class="modal-btn dxm-b dxm-main" data-xm="lAdopt">B を採用</button>' : '') + (linkOf(p, ui.lsec) ? '<button class="modal-btn dxm-b" data-xm="lRemove">このつなぎを外す</button>' : '') + '<button class="modal-btn dxm-b" data-xm="lCancel">やめる</button></div><span class="small">採用するまで曲は変えません。</span></div>';
    }
    var has = p.ext && p.ext.xmLinks && Object.keys(p.ext.xmLinks).length;
    x += '<div class="dxm-go"><button class="modal-btn dxm-b" data-xm="lRec">&#x2728; おすすめのつなぎ（' + (L.length - 1) + ' か所）</button>' + (has ? '<button class="modal-btn dxm-b" data-xm="lRebuild">&#x1F504; 作りなおす（コードを変えたあと）</button><button class="modal-btn dxm-b" data-xm="lAllOff">つなぎを全部外す</button>' : '') + '</div><p class="small">サビ・ラストサビの前は 2 拍の強いフィル＋ベース＋次の頭のアクセント、B メロの前は 1 拍、ほかは かるく 1 拍。どれも ↶ 1 回で戻せます。</p>';
    return x;
  }
  // ---------- §345 A26 仕上げのスタジオ（セクションの盛り上がり・A／B の聴きくらべ・完成までの道案内）----------
  // 盛り上がり ＝ いまの伴奏を同じパターンのまま、音の多さ（dens）と強さ（sv）を変えて作りなおす（差しかえの swapPlan をそのまま使う・手で直したクリップは変えない）
  var ENERGY = [[1, "静か", 0, 0.8], [2, "ひかえめ", 0, 0.92], [3, "ふつう", 1, 1], [4, "もり上げ", 2, 1.05], [5, "いちばん", 2, 1.15]];
  var ENERGY_REC = { intro: 2, A: 2, B: 3, chorus: 4, inter: 2, solo: 3, last: 5, outro: 2, drop: 4 };
  function energyOf(p, secId) { var e = p.ext && p.ext.xmEnergy; return e && e[secId] ? Number(e[secId]) : 0; }
  function energyRec(sec) { return ENERGY_REC[secTypeOfName(sec.name)] || 3; }
  // セクション 1 つを lvl に → { ok, items: [{ clip, track, plan }], keep: [名前], n }（曲は変えない）
  function energyPlan(p, secId, lvl) {
    var M = DM(), sec = null, L = M.sectionsOf(p), i, j, E = ENERGY[Math.max(1, Math.min(5, Math.round(lvl))) - 1], out = { ok: true, items: [], keep: [], skip: [], n: 0, lvl: E[0], sec: null };
    for (i = 0; i < L.length; i++) { if (L[i].id === secId) { sec = L[i]; } }
    if (!sec) { return { ok: false, why: "セクションが見つかりません" }; }
    out.sec = sec;
    for (i = 0; i < p.tracks.length; i++) {
      var t = p.tracks[i];
      for (j = 0; j < t.clips.length; j++) {
        var c = t.clips[j];
        if (BAND() && BAND().isStrum(c) && c.start >= sec.tick && c.start < sec.tick + sec.len) { // §347 A49: バンドのギター・ウクレレも同じ起伏（密度・強さ）
          var sb2 = BAND().clipState(c); if (sb2 !== "gen" && sb2 !== "groove") { out.keep.push(t.name); continue; } // §347 A58: ノリつきも（regenStrum がノリを入れなおす）
          var re2 = BAND().regenStrum(p, t, c, songChords(p), undefined, { dens: E[2], sv: E[3] });
          if (!re2.ok) { out.skip.push(t.name + "（" + re2.why + "）"); continue; }
          out.items.push({ clip: c, track: t, plan: { ok: true, strum: true, clip: c, track: t, notes: re2.notes, perf: re2.perf, band: re2.band, state: sb2 } }); out.n++; continue;
        }
        if (c.type !== "midi" || c.start < sec.tick || c.start >= sec.tick + sec.len || !c.ext || !c.ext.xgen || !c.ext.xgen.pat) { continue; }
        var se2 = clipState(c); if (se2 !== "gen" && se2 !== "groove") { out.keep.push(t.name); continue; } // §347 A58: ノリつきも（swapPlan がノリを入れなおす）
        var sp = swapPlan(p, { clip: c.id, src: "pat", pat: c.ext.xgen.pat, dens: E[2], sv: E[3] });
        if (!sp.ok) { out.skip.push(t.name + "（" + sp.why + "）"); continue; }
        out.items.push({ clip: c, track: t, plan: sp }); out.n++;
      }
    }
    return out;
  }
  function energyApply(p, pl) { var n = 0; pl.items.forEach(function (it) { if (swapApply(p, it.plan, "replace").ok) { n++; } }); p.ext = p.ext || {}; p.ext.xmEnergy = p.ext.xmEnergy || {}; p.ext.xmEnergy[pl.sec.id] = pl.lvl; return { ok: true, n: n }; }
  // おすすめの起伏（全部のセクション）→ 見本の一覧
  function energyRecPlan(p) { var M = DM(); return M.sectionsOf(p).map(function (s) { return energyPlan(p, s.id, energyRec(s)); }); }
  // A／B の試聴: そのセクションの頭から 4 小節（A ＝ いま・B ＝ 見本）
  function energyItems(h, pl, after) {
    var p = h.project(), M = DM(), sec = pl.sec, b1 = Math.min(sec.tick + sec.len, sec.tick + 4 * M.ticksPerBar(M.meterAt(p, sec.tick))), sp = 60 / M.bpmAt(p, sec.tick) / M.PPQ, out = [], plans = {};
    pl.items.forEach(function (it) { plans[it.clip.id] = it.plan; });
    p.tracks.forEach(function (t) {
      if (M.isAudio(t)) { return; }
      var drum = M.isDrum(t), ins = drum ? null : instrument(trackSnd(t));
      t.clips.forEach(function (c) {
        if (c.type !== "midi" || c.start + c.len <= sec.tick || c.start >= b1) { return; }
        var ns = after && plans[c.id] ? plans[c.id].notes : c.notes;
        ns.forEach(function (n) { var a = c.start + n[0] - (after && plans[c.id] ? 0 : (c.offset || 0)); if (a >= sec.tick && a < b1) { out.push({ at: (a - sec.tick) * sp, m: n[2], v: n[3], sec: drum ? 0 : Math.max(0.05, n[1] * sp), ins: ins, drum: drum }); } });
      });
    });
    return out;
  }
  // 完成までの道案内（どれも強制しない・どこからでも）
  function finishSteps(p) {
    var M = DM(), mel = p.tracks.filter(function (t) { return /^メロディ/.test(t.name) || (t.ext && t.ext.icon === "&#x1F3A4;"); })[0], melN = 0, melSecs = 0;
    if (mel) { mel.clips.forEach(function (c) { melN += c.notes.length; if (c.notes.length) { melSecs++; } }); }
    var gen = p.tracks.some(function (t) { return t.clips.some(function (c) { return c.ext && c.ext.xgen; }); }), harm = p.tracks.some(function (t) { return t.ext && t.ext.harm; });
    var energy = p.ext && p.ext.xmEnergy && Object.keys(p.ext.xmEnergy).length > 0, mixed = p.tracks.some(function (t) { return t.vol !== 80 || t.pan !== 0 || (t.fx && t.fx.items && t.fx.items.length); }) || (p.master && p.master.fx && p.master.fx.items && p.master.fx.items.length);
    return [
      { k: "tpl", name: "テンプレートを選ぶ", done: gen, how: "🎄 テンプレート", act: "tab:tpl" },
      { k: "chord", name: "コードを整える", done: Object.keys(songChords(p)).length > 0, how: "アレンジのコード名をタップ（または 🎼 コード）", act: "tab:chord" },
      { k: "mel", name: "メロディを入れる", done: melN > 0, info: melN ? melN + " 音" : "", how: "メロディのピアノロール（🎼 補助・✍️ ステップ入力）", act: "mel" },
      { k: "phr", name: "フレーズを写す・直す", done: melSecs >= 2, info: melSecs ? melSecs + " セクションに音" : "", how: "ピアノロールの ✂️（2 番の A メロへ貼り付けなど）", act: "mel" },
      { k: "harm", name: "ハモりをつける", done: harm, how: "🎶 ハモり", act: "tab:harm" },
      { k: "arr", name: "アレンジをくらべる・盛り上がり", done: energy, how: "下の 盛り上がり（A／B）・🔁 差しかえ", act: "tab:arr" },
      { k: "mix", name: "ミックス", done: !!mixed, how: "DAW の 🎚️ ミキサー", act: "mix" },
      { k: "out", name: "MIDI・ステム・Cubasis に渡す", done: false, how: "📁 曲 → 🎛️ Cubasis に渡す", act: "proj" }
    ];
  }
  function finishTab(h) {
    var p = h.project(), M = DM(), L = M.sectionsOf(p), x = '<div class="dxm-finish">', i, steps = finishSteps(p);
    x += '<p class="small">曲を仕上げる道案内です。順番どおりでなくてかまいません（どこからでも開けます）。</p><ol class="dxm-steps">';
    for (i = 0; i < steps.length; i++) { var s = steps[i]; x += '<li class="' + (s.done ? 'dxm-done' : '') + '"><span>' + (s.done ? '&#x2705; ' : '&#x2B1C; ') + esc(s.name) + (s.info ? ' <small>（' + esc(s.info) + '）</small>' : '') + '<br><small>' + esc(s.how) + '</small></span><button class="modal-btn dxm-b" data-xfin="' + s.act + '">開く</button></li>'; }
    x += '</ol><div class="dxm-go"><button class="modal-btn dxm-b" data-xm="fMixa">&#x1FA7A; ミックスの補助（ピーク・音割れ・バランスを測る）</button></div>'; // §345 A30
    // 盛り上がり
    x += '<p class="small dxm-thead">セクションの盛り上がり（同じパターンのまま、音の多さと強さを変えます・手で直したクリップは変えません）</p>';
    if (!L.length) { return x + '<p class="small">セクション（マーカー）がありません。</p></div>'; }
    for (i = 0; i < L.length; i++) {
      var sec = L[i], cur = energyOf(p, sec.id), rec = energyRec(sec), sel = ui.fsec === sec.id ? ui.flvl : 0;
      x += '<div class="dxm-mrow"><div class="dxm-rn"><b>' + esc(sec.name) + '</b><span class="small">' + M.tickToBar(p, sec.tick).bar + ' 小節目〜・いま ' + (cur ? esc(ENERGY[cur - 1][1]) : "テンプレートのまま") + '・おすすめ ' + esc(ENERGY[rec - 1][1]) + '</span></div><div class="dxm-rb">' +
        ENERGY.map(function (E) { return '<button class="dxm-chip' + (sel === E[0] ? ' on' : '') + (cur === E[0] ? ' dxm-cur' : '') + '" data-xfen="' + esc(sec.id) + ':' + E[0] + '" title="' + E[1] + '">' + E[0] + '</button>'; }).join("") + '</div></div>';
      if (sel) {
        var pl = energyPlan(p, sec.id, sel); ui.fplan = pl;
        x += '<div class="dxm-prev small">' + (pl.ok ? '「' + esc(sec.name) + '」を ' + esc(ENERGY[sel - 1][1]) + ' に: 伴奏 ' + pl.n + ' つを作りなおす' + (pl.keep.length ? '・手で直した ' + esc(pl.keep.join("・")) + ' は変えない' : '') + (pl.skip.length ? '・変えられない: ' + esc(pl.skip.join("・")) : '') : '&#x26A0;&#xFE0F; ' + esc(pl.why)) +
          '<div class="dxm-go">' + pvBtn("fa", "&#x25B6;&#xFE0F; A（いま）") + pvBtn("fb", "&#x25B6;&#xFE0F; B（変えたら）") + (pl.ok && pl.n ? '<button class="modal-btn dxm-b dxm-main" data-xm="fAdopt">B を採用</button>' : '') + '<button class="modal-btn dxm-b" data-xm="fCancel">やめる</button></div><span class="small">採用するまで曲は変えません。</span></div>';
      }
    }
    var rp = energyRecPlan(p), rn = rp.reduce(function (a, q) { return a + (q.ok ? q.n : 0); }, 0);
    x += linkHtml(h); // §345 A29
    // §345 A27: 演奏の表情（トラックごと）
    var M2 = DM(), hl = p.tracks.filter(function (t) { return t.kind === "midi" && !M2.isAudio(t) && t.clips.some(function (c) { return c.notes && c.notes.length; }); });
    x += '<p class="small dxm-thead">&#x1F3AD; 演奏の表情（トラックごと・元の音符は変えません。細かくはピアノロール・ステップ入力の &#x1F3AD;）</p><ul class="dxm-hum small">' + hl.map(function (t) { var hh = M2.humOf(t); return '<li>' + esc(t.name) + '：' + (hh ? '<b>' + esc(M2.HUM_PRESETS[hh.pre].name) + ' ' + hh.amt + '%</b>' : 'なし') + '</li>'; }).join("") + '</ul>';
    x += '<div class="dxm-go"><button class="modal-btn dxm-b" data-xm="fHum">&#x1F3AD; 伴奏にまとめて ナチュラル 50%</button>' + (hl.some(function (t) { return M2.humOf(t); }) ? '<button class="modal-btn dxm-b" data-xm="fHumOff">表情をまとめて外す</button>' : '') + '</div><p class="small">メロディ・ハモりのトラックは変えません（ピアノロールで 1 つずつ）。↶ 1 回で戻せます。</p>';
    x += '<div class="dxm-go"><button class="modal-btn dxm-b" data-xm="fRec">&#x2728; おすすめの起伏にする（' + L.length + ' セクション・伴奏 ' + rn + ' つ）</button></div><p class="small">イントロ・A メロはひかえめ、B メロで少し上げ、サビでふやし、ラストサビをいちばん厚く、間奏・アウトロはひかえめにします（↶ 1 回で戻せます）。</p>';
    return x + '</div>';
  }
  // ---------- 🎧 リファレンス解析 Lite（FFT の特徴だけ・推薦は目安）----------
  function fft(re, im) { // その場で（長さは 2 の累乗）
    var n = re.length, i, j = 0, k, len;
    for (i = 1; i < n; i++) { var bit = n >> 1; for (; j & bit; bit >>= 1) { j ^= bit; } j ^= bit; if (i < j) { var tr = re[i]; re[i] = re[j]; re[j] = tr; var ti = im[i]; im[i] = im[j]; im[j] = ti; } }
    for (len = 2; len <= n; len <<= 1) {
      var ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (i = 0; i < n; i += len) {
        var cr = 1, ci = 0;
        for (k = 0; k < len / 2; k++) {
          var a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
          var ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
  }
  var FEAT_NAMES = [["bright", "明るさ"], ["low", "低音の強さ"], ["harm", "倍音の多さ"], ["noise", "ノイズっぽさ"], ["attack", "アタックの強さ"], ["decay", "減衰の速さ"]];
  // chans: [Float32Array…]（同じ長さ）・sr → 特徴（音が小さすぎるなら ok: false）
  function analyze(chans, sr) {
    var n = chans[0].length, N = 2048, H = 1024, i, k, ch;
    var x = new Float32Array(n);
    for (ch = 0; ch < chans.length; ch++) { for (i = 0; i < n; i++) { x[i] += chans[ch][i] / chans.length; } }
    var sum2 = 0; for (i = 0; i < n; i++) { sum2 += x[i] * x[i]; }
    var rms = Math.sqrt(sum2 / Math.max(1, n));
    if (n < N || rms < 1e-4) { return { ok: false, why: "音が小さすぎるか、短すぎます（ほかの区間を選んでください）", rms: rms }; }
    var win = new Float32Array(N); for (i = 0; i < N; i++) { win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)); }
    var bins = N / 2, hz = sr / N, avgP = new Float64Array(bins), frames = 0, cents = 0, flats = 0, flux = [], prevMag = null, re = new Float64Array(N), im = new Float64Array(N);
    var b100 = Math.max(1, Math.round(100 / hz)), b200 = Math.round(200 / hz), b10k = Math.min(bins - 1, Math.round(10000 / hz));
    for (var s = 0; s + N <= n; s += H) {
      for (i = 0; i < N; i++) { re[i] = x[s + i] * win[i]; im[i] = 0; }
      fft(re, im);
      var tot = 0, wsum = 0, lg = 0, ar = 0, cnt = 0, fl = 0, msum = 0, mag = new Float64Array(bins);
      for (k = 1; k < bins; k++) {
        var pw = re[k] * re[k] + im[k] * im[k]; mag[k] = Math.sqrt(pw); avgP[k] += pw; tot += pw; wsum += pw * k * hz;
        if (k >= b100 && k <= b10k) { lg += Math.log(pw + 1e-12); ar += pw + 1e-12; cnt++; }
        if (prevMag) { var dm = mag[k] - prevMag[k]; if (dm > 0) { fl += dm; } }
        msum += mag[k];
      }
      if (tot > 1e-9) { cents += wsum / tot; flats += Math.exp(lg / cnt) / (ar / cnt); frames++; }
      flux.push(fl / (msum + 1e-9)); prevMag = mag; // 大きさで割る（ずっと鳴っている音では小さい）
    }
    if (!frames) { return { ok: false, why: "音が小さすぎます" }; }
    var cen = cents / frames, flat = flats / frames, totP = 0, lowP = 0;
    for (k = 1; k < bins; k++) { totP += avgP[k]; if (k <= b200) { lowP += avgP[k]; } }
    // 倍音の多さ ＝ 平均のスペクトルで、いちばん強い山から −30dB より強い山の数（100Hz〜8kHz）
    var mx = 0, peaks = 0, b8k = Math.min(bins - 2, Math.round(8000 / hz));
    for (k = b100; k <= b8k; k++) { if (avgP[k] > mx) { mx = avgP[k]; } }
    for (k = b100; k <= b8k; k++) { if (avgP[k] > mx * 0.001 && avgP[k] > avgP[k - 1] && avgP[k] >= avgP[k + 1]) { peaks++; } }
    // 大きさの動き（10ms ごとの RMS・dB）
    var hop = Math.max(1, Math.round(sr * 0.01)), env = [];
    for (s = 0; s + hop <= n; s += hop) { var e2 = 0; for (i = 0; i < hop; i++) { e2 += x[s + i] * x[s + i]; } env.push(10 * Math.log(e2 / hop + 1e-10) / Math.LN10); }
    var rise = 0, pk = 0, pkI = 0;
    for (i = 1; i < env.length; i++) { if (env[i] - env[i - 1] > rise) { rise = env[i] - env[i - 1]; } if (env[i] > env[pkI]) { pkI = i; } }
    pk = env[pkI];
    var j30 = Math.min(env.length - 1, pkI + 30), drop = pk - env[j30], dsec = Math.max(0.01, (j30 - pkI) * 0.01);
    // オンセット（スペクトルのフラックスの山）
    var fm = avg(flux), sd = 0; for (i = 0; i < flux.length; i++) { sd += (flux[i] - fm) * (flux[i] - fm); } sd = Math.sqrt(sd / Math.max(1, flux.length));
    var ons = [], hopSec = H / sr, lastOn = -1;
    for (i = 1; i + 1 < flux.length; i++) { if (flux[i] > fm + 1.2 * sd && flux[i] > 0.12 && flux[i] >= flux[i - 1] && flux[i] >= flux[i + 1] && (lastOn < 0 || (i - lastOn) * hopSec >= 0.07)) { ons.push(i); lastOn = i; } }
    var dur = n / sr, dens = ons.length / dur;
    // テンポ（フラックスの自己相関。区間が 4 秒以上・オンセットが 4 つ以上・山がはっきりしているときだけ）
    var tempo = null;
    if (dur >= 3.9 && ons.length >= 4) {
      var od = [], best = -1, bestL = 0, mean = 0, cntL = 0, L, om = 0;
      for (i = 1; i < env.length; i++) { od.push(Math.max(0, env[i] - env[i - 1])); }
      om = avg(od);
      for (L = 30; L <= 100 && L < od.length / 2; L++) { // 0.3〜1.0 秒（10ms ごと）
        var acc = 0; for (i = 0; i + L < od.length; i++) { acc += (od[i] - om) * (od[i + L] - om); }
        acc /= Math.max(1, od.length - L); mean += Math.max(0, acc); cntL++;
        var bpm0 = 6000 / L, wgt = Math.exp(-0.5 * Math.pow(Math.log(bpm0 / 120) / Math.LN2, 2)), sc = acc * (0.6 + 0.4 * wgt);
        if (sc > best) { best = sc; bestL = L; }
      }
      mean /= Math.max(1, cntL);
      if (bestL && best > mean * 2.2) { var bpm = 6000 / bestL; while (bpm < 70) { bpm *= 2; } while (bpm > 180) { bpm /= 2; } tempo = Math.round(bpm); }
    }
    // いちばん強い音の高さ（HPS・80Hz〜2kHz・目安）
    var b80 = Math.max(2, Math.round(80 / hz)), b2k = Math.min(bins - 2, Math.round(2000 / hz)), hb = 0, d0;
    for (k = b80; k <= b2k; k++) { if (!hb || avgP[k] > avgP[hb]) { hb = k; } }
    for (d0 = 3; d0 >= 2 && hb; d0--) { // 下の倍音（1/3・1/2）にも山があれば、そちらが基音
      var kk = Math.round(hb / d0), j0, bk = 0;
      for (j0 = kk - 1; j0 <= kk + 1; j0++) { if (j0 >= b80 && (!bk || avgP[j0] > avgP[bk])) { bk = j0; } }
      if (bk && avgP[bk] > avgP[hb] * 0.1) { hb = bk; break; }
    }
    var fr = hb;
    if (hb > 0 && hb + 1 < bins) { var y0 = Math.log(avgP[hb - 1] + 1e-12), y1 = Math.log(avgP[hb] + 1e-12), y2 = Math.log(avgP[hb + 1] + 1e-12), dn = y0 - 2 * y1 + y2; if (dn < 0) { fr = hb + 0.5 * (y0 - y2) / dn; } }
    var f0 = fr * hz, midi = hb ? Math.round(69 + 12 * Math.log(f0 / 440) / Math.LN2) : null;
    var f = {
      bright: r3(clamp(Math.log(Math.max(cen, 1) / 250) / Math.log(6000 / 250), 0, 1)),
      low: r3(clamp(lowP / Math.max(1e-12, totP) * 2.5, 0, 1)),
      harm: r3(clamp(peaks / 28, 0, 1)),
      noise: r3(clamp((flat - 0.02) / 0.35, 0, 1)),
      attack: r3(clamp(rise / 18, 0, 1)),
      decay: r3(clamp(drop / dsec / 60, 0, 1))
    };
    return { ok: true, f: f, centroid: Math.round(cen), flat: r3(flat), peaks: peaks, rms: r3(rms), onsets: ons.length, density: Math.round(dens * 10) / 10, tempo: tempo, midi: midi, hz: Math.round(f0), dur: Math.round(dur * 100) / 100 };
  }
  var FEAT_W = [1.2, 0.8, 0.8, 0.7, 1.0, 1.0];
  function recommend(a, n) {
    if (!a || !a.ok) { return []; }
    var keys = ["bright", "low", "harm", "noise", "attack", "decay"], out = [], i, k;
    for (i = 0; i < SOUNDS.length; i++) {
      var pf = SOUNDS[i][5].f; if (!pf) { continue; }
      var d = 0, diffs = [];
      for (k = 0; k < keys.length; k++) { var df = a.f[keys[k]] - pf[k]; d += FEAT_W[k] * df * df; diffs.push([Math.abs(df), k]); }
      diffs.sort(function (x, y) { return x[0] - y[0]; });
      out.push({ id: SOUNDS[i][0], d: r3(Math.sqrt(d)), near: [FEAT_NAMES[diffs[0][1]][1], FEAT_NAMES[diffs[1][1]][1]] });
    }
    out.sort(function (x, y) { return x.d - y.d || (x.id < y.id ? -1 : 1); });
    return out.slice(0, n || 5);
  }

  // ---------- 音（録音の音色・83／84 のドラム・試聴）----------
  // ゴリラストリングスと同じ「のびている所をくり返す」位置（バッファに覚える）
  function loopPoints(buf) {
    if (buf.ugLoop) { return buf.ugLoop; }
    var dur = buf.duration || (buf.length / (buf.sampleRate || 44100)) || 3, ls = Math.min(1, dur * 0.35), le = Math.max(ls + 0.3, dur - 0.25), lp = [ls, le];
    if (typeof buf.getChannelData === "function" && buf.sampleRate) {
      var d = buf.getChannelData(0), sr = buf.sampleRate, S = Math.round(ls * sr), E = Math.round(le * sr), R = Math.round(sr * 0.01), N = 48, bestE = E, bestErr = -1, e, j;
      for (e = E - R; e <= E + R; e++) {
        if (e - 4 < S || e + N >= d.length) { continue; }
        var err = 0;
        for (j = -4; j < N; j++) { var df = d[e + j] - d[S + j]; err += df * df; }
        if (bestErr < 0 || err < bestErr) { bestErr = err; bestE = e; }
      }
      lp = [S / sr, bestE / sr];
    }
    try { buf.ugLoop = lp; } catch (e2) {}
    return lp;
  }
  function sampleState(prog) { var UG = UGM(), n = UG && UG.sampleFiles ? UG.sampleFiles[prog] : null; return n && UG.samples ? (UG.samples.state[n] || "") : "nofile"; }
  function sampleOk(prog) { var UG = UGM(); return !!(UG && UG.sampleReady && UG.sampleReady(prog)); }
  function fbVoice(ins, m, when, vel, sec, dest) {
    var Y = SY(), patch = synPatchOf((ins.ext && ins.ext.fb) || "soft");
    if (!Y || !Y.note || !patch) { return null; }
    var v = Y.note(patch, m, dest, when, vel, sec); if (v) { v.fb = true; }
    return v;
  }
  var stat = { smp: 0, fb: 0 };
  // 録音の音色の 1 音 → 声 { kill, end, amp }（使えなければ代わりのシンセ・それも無理なら null）
  function note(ac, ins, m, when, vel, sec, dest) {
    if (!ac || !ins || !dest) { return null; }
    var UG = UGM(), prog = ins.prog;
    if (!sampleOk(prog)) { stat.fb++; return fbVoice(ins, m, when, vel, sec, dest); }
    var name = UG.sampleFiles[prog], bank = UG.samples.buffers[name], keys = UG.samples.keys[name], best = keys[0], i;
    for (i = 1; i < keys.length; i++) { if (Math.abs(keys[i] - m) < Math.abs(best - m)) { best = keys[i]; } }
    var buf = bank && bank[best];
    if (!buf) { stat.fb++; return fbVoice(ins, m, when, vel, sec, dest); }
    stat.smp++;
    var t = Math.max(when, ac.currentTime), rate = Math.pow(2, (m - best) / 12), lv = clamp(vel === undefined ? 0.8 : vel, 0.05, 1), bdur = buf.duration || (buf.length / (buf.sampleRate || 44100)) || 1;
    // 録音はシンセより小さいので、2 倍を土台に音色ごとの gain でそろえた（QA の WAV の RMS）
    var peak = 2 * (ins.gain || 1) * Math.pow(lv, 1.3), att = clamp(Number(ins.att) || 0.003, 0.001, 1), rel = clamp(Number(ins.rel) || 0.3, 0.02, 3);
    var src = ac.createBufferSource(), g = ac.createGain(), end, stop;
    src.buffer = buf; src.playbackRate.value = rate;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + att);
    if (ins.loop) {
      var lp = loopPoints(buf); src.loop = true; src.loopStart = lp[0]; src.loopEnd = lp[1];
      end = t + Math.max(att, sec);
    } else {
      var avail = bdur / rate;
      end = t + Math.max(att, Math.min(sec, avail - 0.03));
    }
    g.gain.setTargetAtTime(0, end, rel / 3);
    stop = end + rel * 1.6 + 0.02;
    if (!ins.loop) { stop = Math.min(stop, t + bdur / rate); }
    src.connect(g); g.connect(dest);
    src.start(t); src.stop(Math.max(t + 0.01, stop));
    src.onended = function () { try { src.disconnect(); g.disconnect(); } catch (e) {} };
    return { ac: ac, amp: g, src: src, end: stop, t0: t, kill: function (r) { var n0 = ac.currentTime; try { g.gain.cancelScheduledValues(n0); g.gain.setTargetAtTime(0, n0, Math.max(0.005, (r || 0.05) / 4)); src.stop(n0 + (r || 0.05) + 0.05); } catch (e) {} } };
  }
  // 83（Jingle Bell）・84（Bell Tree）だけ鳴らす（ほかは false ＝ いまの UGMelody.drum で）
  function noiseBuf(ac) {
    if (ac.__ugxNoise) { return ac.__ugxNoise; }
    var len = Math.round(ac.sampleRate * 0.4), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0), s = 12345, i;
    for (i = 0; i < len; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = (s / 0x3fffffff) - 1; }
    try { ac.__ugxNoise = b; } catch (e) {}
    return b;
  }
  // 鳴り終わったら外す（リアルタイムだけ）。オフライン（WAV）は外さない: 描いている途中の決まらない時刻にフィルターの小さな残りを切ると、書き出すたびに音が少し変わる（QA で 3.4 LSB）。オフラインは描き終わると全部捨てる
  function tidy(nodes, ac) { if (ac && typeof ac.startRendering === "function") { return null; } return function () { for (var i = 0; i < nodes.length; i++) { try { nodes[i].disconnect(); } catch (e) {} } }; }
  function drum(ac, m, t, level, dest) {
    if (m !== 83 && m !== 84) { return false; }
    if (!ac || !dest) { return true; }
    var lv = level > 0 && level <= 1 ? level : 1, out = ac.createGain(), i;
    out.gain.value = lv; out.connect(dest);
    var last = t;
    if (m === 83) {
      // スレイベル: 高い所に絞ったノイズの小さな粒（少しずつずらす）＋ 金属の部分音
      var jit = (Math.floor(t * 997) % 5) * 0.0013, nb = noiseBuf(ac), F = [6200, 8100, 9800, 7200, 5400], Q = [7, 9, 8, 6, 7];
      for (i = 0; i < 5; i++) {
        var s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), st = t + i * 0.011 + (i % 2 ? jit : 0);
        s.buffer = nb; bp.type = "bandpass"; bp.frequency.value = F[i]; bp.Q.value = Q[i];
        g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(0.9 - i * 0.1, st + 0.002); g.gain.setTargetAtTime(0, st + 0.004, 0.028 + i * 0.006);
        s.connect(bp); bp.connect(g); g.connect(out);
        s.start(st, (i * 0.05 + jit * 10) % 0.3); s.stop(st + 0.22);
        s.onended = tidy([s, bp, g], ac);
        last = Math.max(last, st + 0.22);
      }
      var P = [5150, 6730, 8320];
      for (i = 0; i < 3; i++) {
        var o = ac.createOscillator(), og = ac.createGain();
        o.type = "sine"; o.frequency.value = P[i] * (1 + jit);
        og.gain.setValueAtTime(0.07 - i * 0.015, t); og.gain.setTargetAtTime(0, t + 0.003, 0.04);
        o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.25);
        o.onended = tidy([o, og], ac);
      }
    } else {
      // ベルツリー: 高い音が上から下へ流れる
      for (i = 0; i < 10; i++) {
        var o2 = ac.createOscillator(), g2 = ac.createGain(), st2 = t + i * 0.028;
        o2.type = "sine"; o2.frequency.value = 6200 * Math.pow(0.9, i);
        g2.gain.setValueAtTime(0, st2); g2.gain.linearRampToValueAtTime(0.12, st2 + 0.002); g2.gain.setTargetAtTime(0, st2 + 0.004, 0.12);
        o2.connect(g2); g2.connect(out); o2.start(st2); o2.stop(st2 + 0.7);
        o2.onended = tidy([o2, g2], ac);
        last = Math.max(last, st2 + 0.7);
      }
    }
    setTimeoutSafe(function () { try { out.disconnect(); } catch (e) {} }, ac, last + 0.05);
    return true;
  }
  // 出口のゲインは、音が鳴り終わったあとに外す（リアルタイムだけ。オフラインは描き終わると全部捨てる）
  function setTimeoutSafe(fn, ac, at) { if (typeof ac.startRendering === "function") { return; } try { setTimeout(fn, Math.max(0, (at - ac.currentTime) * 1000) + 200); } catch (e) {} }
  // 曲で使う録音（番号）
  function progsOf(p) {
    var out = [], i;
    for (i = 0; p && i < p.tracks.length; i++) { var ins = p.tracks[i].instrument; if (isSample(ins) && out.indexOf(ins.prog) < 0 && p.tracks[i].clips.length) { out.push(ins.prog); } }
    return out;
  }
  // 読みこむのを待つ必要があるか（読めなかった録音は待たない ＝ 代わりのシンセで鳴らす）
  function needLoad(p) { var l = progsOf(p), i; for (i = 0; i < l.length; i++) { var s = sampleState(l[i]); if (s !== "ready" && s !== "error" && s !== "nofile") { return true; } } return false; }
  function missing(p) { var l = progsOf(p), n = 0, i; for (i = 0; i < l.length; i++) { if (!sampleOk(l[i])) { n++; } } return n; }
  // 読む（そろったら・timeout ms たったら cb を 1 回）
  function load(progs, cb, timeout) {
    var UG = UGM(), done = false, tm = null;
    function fin() { if (done) { return; } done = true; if (tm) { clearTimeout(tm); } if (cb) { cb(); } }
    if (!UG || !UG.loadSamples || !progs || !progs.length) { fin(); return; }
    tm = setTimeout(fin, timeout || 8000);
    try { UG.loadSamples(progs, fin); } catch (e) { fin(); }
  }

  // 試聴のプレーヤー（DAW の再生とは別・止めると全部の声を消す）
  var pv = { timer: null, items: [], i: 0, t0: 0, voices: [], ac: null, tok: 0, endAt: 0, onEnd: null, what: "" };
  function pvDest(ac) { var UG = UGM(); return (UG && UG.audio && UG.audio.bus) || ac.destination; }
  function playItem(ac, it, when, dest) {
    var v = null, Y = SY(), UG = UGM();
    try {
      if (it.drum) { if (!drum(ac, it.m, when, it.v, dest) && UG && UG.drum) { UG.drum(ac, it.m, when, it.v, dest); } return; }
      if (isSample(it.ins)) { v = note(ac, it.ins, it.m, when, it.v, it.sec, dest); }
      else if (it.ins && it.ins.patch && it.ins.patch.patch && Y && Y.note) { v = Y.note(it.ins.patch.patch, it.m, dest, when, it.v, it.sec); }
    } catch (e) { v = null; }
    if (v) { pv.voices.push(v); if (pv.voices.length > 96) { var now = ac.currentTime; pv.voices = pv.voices.filter(function (x) { return !(x.end < now); }); } }
  }
  function pvStop() {
    pv.tok++;
    if (pv.timer) { clearInterval(pv.timer); pv.timer = null; }
    for (var i = 0; i < pv.voices.length; i++) { try { if (pv.voices[i].kill) { pv.voices[i].kill(0.05); } } catch (e) {} }
    pv.voices = []; pv.items = []; pv.i = 0; pv.what = "";
    if (pv.refSrc) { try { pv.refSrc.stop(); } catch (e2) {} pv.refSrc = null; }
  }
  function pvPump() {
    var ac = pv.ac; if (!ac) { return; }
    var horizon = ac.currentTime + 0.35, dest = pvDest(ac);
    while (pv.i < pv.items.length && pv.t0 + pv.items[pv.i].at < horizon) { var it = pv.items[pv.i++]; playItem(ac, it, Math.max(ac.currentTime, pv.t0 + it.at), dest); }
    if (pv.i >= pv.items.length && ac.currentTime > pv.endAt) { var cb = pv.onEnd; clearInterval(pv.timer); pv.timer = null; pv.what = ""; pv.onEnd = null; if (cb) { cb(); } }
  }
  // items: [{ at（秒）, m, v, sec, ins | drum }]。録音を読んでから鳴らす → cb(状態)
  function pvPlay(items, what, onState) {
    var UG = UGM(), ac = null;
    pvStop();
    try { ac = UG && UG.audioInit ? UG.audioInit() : null; } catch (e) { ac = null; }
    if (!ac) { if (onState) { onState("noaudio"); } return false; }
    var progs = [], i, tok = pv.tok, end = 0;
    for (i = 0; i < items.length; i++) { if (items[i].ins && isSample(items[i].ins) && progs.indexOf(items[i].ins.prog) < 0) { progs.push(items[i].ins.prog); } end = Math.max(end, items[i].at + (items[i].sec || 0.3)); if (items[i].drum && UG.DRUM !== undefined && progs.indexOf(UG.DRUM) < 0) { progs.push(UG.DRUM); } }
    items.sort(function (a, b) { return a.at - b.at; });
    pv.what = what;
    if (onState) { onState(progs.length && needProgs(progs) ? "loading" : "play"); }
    load(progs, function () {
      if (tok !== pv.tok) { return; }
      pv.ac = ac; pv.items = items; pv.i = 0; pv.t0 = ac.currentTime + 0.12; pv.endAt = pv.t0 + end + 0.3; pv.what = what;
      pv.onEnd = function () { if (onState) { onState("end"); } };
      pvPump(); pv.timer = setInterval(pvPump, 40);
      if (onState) { onState("play"); }
    }, 6000);
    return true;
  }
  function needProgs(progs) { for (var i = 0; i < progs.length; i++) { if (!sampleOk(progs[i]) && sampleState(progs[i]) !== "error") { return true; } } return false; }
  // 音色の試聴のフレーズ（コードの分散和音 → 和音・その音色の高さで）
  function hearItems(id) {
    var s = sound(id); if (!s) { return []; }
    if (s[3] === "drum") { var r = generate({ pat: s[4].pat, bars: 2, dens: 1, seed: 3 }, { num: 4, den: 4 }); return notesToItems(r.notes, null, true, 110, 4); }
    var ins = instrument(id), o = s[5], lo = o.lo || 48, hi = o.hi || 84, base = clamp(60, lo, hi - 12), out = [], seq = [0, 4, 7, 12, 7, 4], i;
    base = base - ((base % 12) + 12) % 12; if (base < lo) { base += 12; }
    for (i = 0; i < seq.length; i++) { out.push({ at: i * 0.22, m: base + seq[i], v: 0.75, sec: 0.32, ins: ins }); }
    var cs = [0, 4, 7, 12]; for (i = 0; i < cs.length; i++) { out.push({ at: 1.45, m: base + cs[i], v: 0.65, sec: 1.4, ins: ins }); }
    return out;
  }
  function notesToItems(notes, ins, drumK, bpm, maxBars, bt) {
    var sp = 60 / (bpm || 120) / PPQ, out = [], lim = (maxBars || 4) * (bt || 3840), i;
    for (i = 0; i < notes.length; i++) { var n = notes[i]; if (n[0] >= lim) { break; } out.push({ at: n[0] * sp, m: n[2], v: n[3], sec: drumK ? 0 : Math.max(0.05, n[1] * sp), ins: ins, drum: !!drumK }); }
    return out;
  }
  // 1 音だけ（ピアノロールで高さを変えたとき）
  function hearNote(ins, m) {
    var UG = UGM(), ac = null;
    try { ac = UG && UG.audioInit ? UG.audioInit() : null; } catch (e) { ac = null; }
    if (!ac || !isSample(ins)) { return false; }
    if (!sampleOk(ins.prog)) { load([ins.prog], null, 6000); }
    var v = note(ac, ins, m, ac.currentTime + 0.01, 0.8, 0.3, pvDest(ac));
    return !!v;
  }

  // ---------- 画面（DAW の host から呼ぶ）----------
  var XM_KEY = "ultimateGorillaXmasV1";
  var ui = { tab: "sound", cat: "bells", pcat: "drum", g: null, dest: "", bar: 1, snd: "", msg: "", last: null, tpl: "", tplMode: "new", tplBar: 1, tplPlan: null, form: "std", tplKey: null, tplKmode: null, tq: "", tgen: "", tmood: "", tmeter: "", tbpm: "", tfam: "", tsel: null, part: null, asec: null, aclip: null, aopt: null, atpl: "", csel: null, cedit: {}, cpick: "", cprog: "p1", chow: "keep", ckey: 0, ckm: "maj", gbpm: null, gamt: null, gmeter: "", gmel: false, mcond: null, manal: "", mres: null, hsrc: "", hkind: "", hsnd: "", hplan: null, fsec: "", flvl: 0, fplan: null, lsec: "", lopt: null, lplan: null, mysel: null, myselP: "", myname: "", mydel: "", mykey: null, myUrl: "", myFile: "", an: null, anStart: 0, anLen: 2, anBusy: false, pvState: "", pvWhat: "" };
  function lsGet() { try { var s = window.localStorage.getItem(XM_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function lsPut() { try { window.localStorage.setItem(XM_KEY, JSON.stringify({ g: ui.g })); } catch (e) {} }
  function g0() { if (!ui.g) { var s = lsGet(); ui.g = genClean(s && s.g ? s.g : { seed: 1 }); } return ui.g; }
  function chip(attr, val, label, on) { return '<button class="dxm-chip' + (on ? " on" : "") + '" ' + attr + '="' + esc(val) + '"' + (on ? ' aria-pressed="true"' : '') + '>' + label + '</button>'; }
  function selHtml(attr, list, cur) { var h = '<select class="dxm-sel" ' + attr + '>', i; for (i = 0; i < list.length; i++) { h += '<option value="' + esc(list[i][0]) + '"' + (String(list[i][0]) === String(cur) ? " selected" : "") + '>' + list[i][1] + '</option>'; } return h + '</select>'; }
  function pvBtn(what, label) { var on = pv.what === what && (ui.pvState === "play" || ui.pvState === "loading"); return '<button class="modal-btn dxm-b dxm-pv' + (on ? " on" : "") + '" data-xpv="' + esc(what) + '" title="試聴">' + (on ? (ui.pvState === "loading" ? "&#x23F3;" : "&#x23F9;&#xFE0F;") : (label || "&#x25B6;&#xFE0F;")) + '</button>'; }
  function licText(id) { var s = sound(id); return s ? LIC[s[5].lic] || "" : ""; }
  function selTrackId(h) { var p = h.project(), t = h.selTrack ? h.selTrack() : null, M = DM(); return t && M.findTrack(p, t) ? t : ""; }

  function html(h) {
    var p = h.project(), M = DM(), m0 = M.meterAt(p, 0), x = '<div class="daw dxm">' +
      '<div class="daw-top"><button class="modal-btn daw-small" data-xm="back">&#x2190; もどる</button><b>&#x1F384; クリスマス制作</b><span class="daw-pname">' + esc(p.name) + '・' + m0.num + '/' + m0.den + '・BPM ' + M.bpmAt(p, 0) + '</span></div>' +
      '<div class="dxm-tabs" role="tablist">' + chip("data-xtab", "sound", "&#x1F514; 音色", ui.tab === "sound") + chip("data-xtab", "pat", "&#x1F3BC; パターン", ui.tab === "pat") + chip("data-xtab", "gen", "&#x1F3B9; 伴奏", ui.tab === "gen") +
        chip("data-xtab", "tpl", "&#x1F384; テンプレート", ui.tab === "tpl") + (BAND() ? chip("data-xtab", "band", "&#x1F3B8; バンド", ui.tab === "band") : "") + chip("data-xtab", "arr", "&#x1F501; 差しかえ", ui.tab === "arr") + chip("data-xtab", "chord", "&#x1F3BC; コード", ui.tab === "chord") + chip("data-xtab", "groove", "&#x1F941; グルーヴ", ui.tab === "groove") + chip("data-xtab", "match", "&#x1F3A4; おすすめ", ui.tab === "match") + chip("data-xtab", "my", "&#x1F5C2;&#xFE0F; マイ", ui.tab === "my") + chip("data-xtab", "harm", "&#x1F3B6; ハモり", ui.tab === "harm") + chip("data-xtab", "fin", "&#x1F3C1; 仕上げ", ui.tab === "fin") + chip("data-xtab", "ana", "&#x1F3A7; 解析", ui.tab === "ana") + '</div>' +
      (ui.msg ? '<div class="daw-msg dxm-msg">' + ui.msg + '</div>' : '');
    if (ui.tab === "sound") { x += soundTab(h); }
    else if (ui.tab === "pat") { x += patTab(h, m0); }
    else if (ui.tab === "gen") { x += genTab(h, m0); }
    else if (ui.tab === "tpl") { x += tplTab(h); }
    else if (ui.tab === "arr") { x += arrTab(h); }
    else if (ui.tab === "band" && BAND()) { x += BAND().tab(h); } // §347 A41・A42
    else if (ui.tab === "chord") { x += chordTab(h); }
    else if (ui.tab === "groove") { x += grooveTab(h); }
    else if (ui.tab === "match") { x += matchTab(h); }
    else if (ui.tab === "harm") { x += harmTab(h); } // §345 A25
    else if (ui.tab === "fin") { x += finishTab(h); } // §345 A26
    else if (ui.tab === "my") { if (ui.myselP !== h.project().id) { ui.mysel = null; ui.myname = ""; ui.myselP = h.project().id; } x += myTab(h); }
    else { x += anaTab(h); }
    x += '<p class="small dxm-foot">&#x1F4DD; ここで作る伴奏・音色は、一般的なコード進行・リズム・音作りから作ったものです（有名な曲のメロディ・フレーズは入っていません）。録音の音色の権利は、音色の下に書いてあります（CC BY はクレジットの表記が要ります）。</p></div>';
    return x;
  }
  function soundTab(h) {
    var x = '<div class="dxm-cats">', i, sel = selTrackId(h), p = h.project(), M = DM(), st = sel ? M.findTrack(p, sel) : null, canSel = st && st.kind === "midi" && !M.isAudio(st) && !M.isDrum(st);
    for (i = 0; i < CATS.length; i++) { x += chip("data-xcat", CATS[i][0], CATS[i][1], ui.cat === CATS[i][0]); }
    x += '</div><div class="dxm-list">';
    for (i = 0; i < SOUNDS.length; i++) {
      var s = SOUNDS[i]; if (s[1] !== ui.cat) { continue; }
      var how = s[5].how || (s[3] === "syn" ? "シンセ" : "録音（" + (UGM() && UGM().sampleFiles ? esc(UGM().sampleFiles[s[4].prog] || "") : "") + "）") + (s[5].rev ? "・残響 " + Math.round(s[5].rev * 100) : "");
      x += '<div class="dxm-row"><div class="dxm-rn"><b>' + s[2] + '</b><span class="small">' + how + '・' + esc(LIC[s[5].lic]) + '</span></div>' +
        '<div class="dxm-rb">' + pvBtn("s:" + s[0]) + '<button class="modal-btn dxm-b" data-xadd="' + s[0] + '" title="この音色で新しいトラック">&#xFF0B; トラック</button>' +
        (canSel && s[3] !== "drum" ? '<button class="modal-btn dxm-b" data-xset="' + s[0] + '" title="選んでいるトラックの音色にする">&#x2192; 「' + esc(st.name.substring(0, 8)) + '」</button>' : '') + '</div></div>';
    }
    x += '</div>';
    if (ui.cat === "bells") { x += '<p class="small dxm-note">見送った音色: ' + SKIPPED.map(function (s) { return "<b>" + s[0] + "</b>（" + s[1] + "）"; }).join("") + '</p>'; }
    x += '<p class="small dxm-note">「→」は、アレンジで選んでいるトラック（またはクリップのトラック）の音色を変えます（↶ で戻せます）。</p>';
    return x;
  }
  function patTab(h, m0) {
    var x = '<div class="dxm-cats">', i, list = patsFor(m0.num, m0.den), other = PATS.length - list.length;
    for (i = 0; i < PCATS.length; i++) { x += chip("data-xpcat", PCATS[i][0], PCATS[i][1], ui.pcat === PCATS[i][0]); }
    x += '</div><div class="dxm-list">';
    for (i = 0; i < list.length; i++) {
      var P = list[i]; if (P.cat !== ui.pcat) { continue; }
      x += '<div class="dxm-row"><div class="dxm-rn"><b>' + esc(P.name) + '</b><span class="small">' + P.m.join("・") + '・はじめの音色 ' + soundName(P.snd) + '</span></div>' +
        '<div class="dxm-rb">' + pvBtn("p:" + P.id) + '<button class="modal-btn dxm-b" data-xuse="' + P.id + '">&#x1F3B9; 伴奏で作る</button></div></div>';
    }
    x += '</div><p class="small dxm-note">' + PATS.length + ' 個のうち、この曲の拍子（' + m0.num + '/' + m0.den + '）で使えるのは ' + list.length + ' 個' + (other ? '（ほかの拍子のパターン ' + other + ' 個は、その拍子の曲で出ます）' : '') + '。試聴は伴奏のタブのキー・コード進行で 2 小節。</p>';
    return x;
  }
  function genTab(h, m0) {
    var g = g0(), p = h.project(), M = DM(), P = pat(g.pat), ok = P.m.indexOf(meterKey(m0.num, m0.den)) >= 0, i, list = patsFor(m0.num, m0.den), chs = chordsFor(g.prog, g.bars, g.custom, g.mode), clist = CHORD_LISTS[g.mode] || CHORD_LISTS.maj;
    if (!ok && list.length) { g.pat = list[0].id; P = list[0]; ok = true; }
    var x = '<div class="dxm-form">' +
      '<label>キー ' + selHtml('data-xg="key"', KEYS.map(function (k, j) { return [j, k + " " + modeName(g.mode)]; }), g.key) + '</label>' +
      '<div class="dxm-opt"><span>キーの種類</span>' + MODES.map(function (m) { return chip("data-xkmode", m[0], m[1], g.mode === m[0]); }).join("") + '</div>' +
      '<span class="dxm-bpm">BPM <button class="modal-btn dxm-b" data-xm="bpm-">&#x2212;</button><b>' + M.bpmAt(p, 0) + '</b><button class="modal-btn dxm-b" data-xm="bpm+">&#xFF0B;</button></span>' +
      '<label>コード進行 ' + selHtml('data-xg="prog"', PROGS.map(function (q) { return [q[0], q[1]]; }), g.prog) + '</label>' +
      '<div class="dxm-chords">';
    for (i = 0; i < g.bars; i++) {
      var cl1 = clist.indexOf(chs[i]) >= 0 ? clist : clist.concat([chs[i]]);
      x += '<label class="dxm-ch"><small>' + (i + 1) + '</small>' + selHtml('data-xch="' + i + '"', cl1.map(function (c) { return [c, chordOf(g.key, c).name + " (" + chordLabel(c) + ")"]; }), chs[i]) + '</label>';
    }
    x += '</div>' +
      '<label class="dxm-wide">スタイル ' + selHtml('data-xg="pat"', list.map(function (q) { return [q.id, q.name]; }), g.pat) + '</label>' +
      '<div class="dxm-opt"><span>長さ</span>' + LENS.map(function (n) { return chip("data-xlen", n, n + " 小節", g.bars === n); }).join("") + '</div>' +
      '<div class="dxm-opt"><span>音域</span>' + RANGES.map(function (r) { return chip("data-xrange", r[0], r[1], g.range === r[0]); }).join("") + '</div>' +
      '<div class="dxm-opt"><span>強さの変化</span>' + VELS.map(function (n, j) { return chip("data-xvel", j, n, g.vel === j); }).join("") + '</div>' +
      '<div class="dxm-opt"><span>リズムの密度</span>' + DENS.map(function (n, j) { return chip("data-xdens", j, n, g.dens === j); }).join("") + '</div>' +
      '<div class="dxm-opt"><span>シード</span><input type="number" class="dxm-seed" min="1" max="99999" value="' + g.seed + '" aria-label="シード"><button class="modal-btn dxm-b" data-xm="seed">&#x1F3B2; かえる</button></div>';
    // 置く所
    var opts = [["", "&#xFF0B; 新しいトラック"]];
    for (i = 0; i < p.tracks.length; i++) { var t = p.tracks[i]; if (t.kind === "midi" && !M.isAudio(t) && M.isDrum(t) === !!P.drum) { opts.push([t.id, esc(t.name)]); } }
    if (ui.dest && !M.findTrack(p, ui.dest)) { ui.dest = ""; }
    var sOpts = []; for (i = 0; i < SOUNDS.length; i++) { if ((SOUNDS[i][3] === "drum") === !!P.drum) { sOpts.push([SOUNDS[i][0], SOUNDS[i][2]]); } }
    if (P.drum) { sOpts.unshift(["@drum", "&#x1F941; ドラム"]); } else if (!sound(P.snd)) { sOpts.unshift([P.snd, soundName(P.snd)]); }
    var sv = ui.snd && (sound(ui.snd) && (sound(ui.snd)[3] === "drum") === !!P.drum || (ui.snd === "@drum" && P.drum)) ? ui.snd : P.snd;
    x += '<div class="dxm-opt dxm-dest"><span>置く所</span>' + selHtml('data-xdest', opts, ui.dest) + (ui.dest ? '' : selHtml('data-xsnd', sOpts, sv)) +
      '<label class="dxm-barl">小節 <input type="number" class="dxm-bar" min="1" max="' + MAXB + '" value="' + ui.bar + '" aria-label="何小節目から"></label></div>' +
      '<div class="dxm-go">' + pvBtn("g", "&#x25B6;&#xFE0F; 試聴") + '<button class="modal-btn dxm-b dxm-main" data-xm="make">&#xFF0B; 作る</button></div>';
    if (ui.last && DM().findClip(p, ui.last.clip)) {
      x += '<div class="dxm-res"><div>' + ui.last.note + '</div><div class="dxm-rb"><button class="modal-btn dxm-b" data-xm="edit">' + (ui.last.drum ? "&#x1F941; ステップで直す" : "&#x1F3B9; ピアノロールで直す") + '</button>' +
        '<button class="modal-btn dxm-b" data-xm="regen" title="同じクリップのまま、いまの設定で作りなおす">&#x1F501; 作りなおす</button><button class="modal-btn dxm-b" data-xm="undo">&#x21B6; 戻す</button></div></div>';
    }
    x += '<p class="small dxm-note">同じ設定とシードなら、同じ音符になります。「作る」は毎回新しいクリップ（重なる所には作りません）。「作りなおす」はさっきのクリップの中身だけを置きかえます。BPM の変更は ↶ の対象外です（DAW の BPM と同じ）。</p></div>';
    return x;
  }
  function formChips() {
    var x = '<div class="dxm-opt dxm-forms"><span>構成</span>', i;
    for (i = 0; i < FORMS.length; i++) { x += chip("data-xform", FORMS[i][0], FORMS[i][1] + " " + formBars(FORMS[i][0]) + " 小節", ui.form === FORMS[i][0]); }
    return x + '</div><p class="small dxm-formline">' + formLine(formOf(null, ui.form)) + '</p>';
  }
  // 推定の演奏時間（秒）: 新しい曲 ＝ テンプレートの BPM と拍子・いまの曲に足す ＝ 曲のテンポマップ
  var WAV_LIMIT = 330;
  function planSecs(plan, p) {
    var M = DM();
    if (plan.mode === "add" && p) { var a = M.barToTick(p, plan.bar - 1), b = M.barToTick(p, plan.bar - 1 + plan.bars); return M.tickToSec(p, b) - M.tickToSec(p, a); }
    return plan.bars * (plan.meter.num * 4 / plan.meter.den) * 60 / plan.T.bpm;
  }
  function mmss(sec) { var t = Math.round(sec), m = Math.floor(t / 60), x = t % 60; return m + ":" + (x < 10 ? "0" : "") + x; }
  function timeNote(sec) { return "約 " + mmss(sec) + (sec > WAV_LIMIT ? "（WAV は 5 分 30 秒まで。MIDI・ZIP は書き出せます）" : ""); }
  function tplOpt() { return { key: ui.tplKey, kmode: ui.tplKmode }; }
  function formLine(form) { return form.map(function (f) { return esc(f.name) + " " + f.bars; }).join(" → "); }
  function tplTab(h) {
    var x = '<div class="dxm-list">', i, p = h.project(), M = DM();
    if (!ui.tplPlan && ui.part && tpl(ui.part.tpl)) { return x + partHtml(h) + '</div>'; }
    if (!ui.tplPlan) { return x + (ui.tsel && tpl(ui.tsel) ? detailHtml(h) : browseHtml()) + '</div>'; }
    var pl0 = ui.tplPlan, T2 = pl0.T;
    x += formChips();
    x += '<div class="dxm-prev"><b>' + T2.name + '</b>・' + (pl0.mode === "new" ? "&#x1F195; 新しい曲で作る" : "&#xFF0B; いまの曲の " + pl0.bar + " 小節目から足す") + '<br><span class="small">' + pl0.meter.num + '/' + pl0.meter.den + '・' + (pl0.mode === "new" ? "BPM " + T2.bpm + "・" : "BPM " + M.bpmAt(p, 0) + "（いまの曲のまま）・") + KEYS[pl0.key] + ' ' + modeName(pl0.kmode) + '・' + pl0.bars + ' 小節・トラック ' + pl0.tracks + ' 本' + (pl0.mode === "new" ? '（＋ 空のメロディのトラック）' : '') + '・クリップ ' + pl0.clips + ' 個・音符 ' + pl0.notes + ' 個</span>' +
      '<table class="dxm-tbl"><tr><th>トラック</th><th>音色・パターン</th><th>鳴る所（密度）</th></tr>';
    for (i = 0; i < pl0.rows.length; i++) {
      var r = pl0.rows[i], cells = [], k, at = {};
      for (k = 0; k < r.clips.length; k++) { at[r.clips[k].sec] = r.clips[k]; }
      for (k = 0; k < pl0.form.length; k++) {
        var c0 = at[k];
        cells.push('<span class="dxm-sx' + (c0 ? " on d" + c0.r.set.dens : "") + '" title="' + esc(pl0.form[k].name) + (c0 ? "・" + esc(c0.r.pat.name.replace(/（.*$/, "")) + "・" + DENS[c0.r.set.dens] : "・なし") + '">' + SECT[pl0.form[k].t][3] + '</span>');
      }
      x += '<tr><td>' + esc(r.name) + '</td><td>' + soundName(r.snd) + '<br><small>' + esc(pat(r.pat).name.replace(/（.*$/, "")) + '</small></td><td class="dxm-sxs">' + cells.join("") + '</td></tr>';
    }
    x += '</table><div class="small">' + timeNote(planSecs(pl0, p)) + '・' + formLine(pl0.form) + '（' + SECT_ORDER.filter(function (t) { return pl0.form.some(function (f) { return f.t === t; }); }).map(function (t) { return SECT[t][3] + "＝" + SECT[t][0]; }).join("・") + '・明るいほど密度が多い）</div>';
    x += '<div class="dxm-opt dxm-tkey"><span>キー</span>' + selHtml('data-xtkey', KEYS.map(function (k, j) { return [j, k]; }), pl0.key) + MODES.map(function (m) { return chip("data-xtkmode", m[0], m[1], pl0.kmode === m[0]); }).join("") + '</div>';
    x += '<div class="small">権利: ' + pl0.lic.map(function (l) { return esc(LIC[l]); }).join(" ／ ") + '</div>';
    if (pl0.mode === "add") { x += '<label class="dxm-barl">何小節目から <input type="number" class="dxm-tbar" min="1" max="' + MAXB + '" value="' + pl0.bar + '"></label>'; }
    x += '<div class="dxm-go">' + pvBtn("t", "&#x25B6;&#xFE0F; " + esc(pl0.form[pl0.hear].name) + "を試聴") + '<button class="modal-btn dxm-b dxm-main" data-xm="tplApply">' + (pl0.mode === "new" ? "&#x1F195; 新しい曲で作る" : "&#xFF0B; 足す（↶ で戻せる）") + '</button><button class="modal-btn dxm-b" data-xm="tplCancel">やめる</button></div></div>';
    return x + '</div>';
  }
  function anaTab(h) {
    var p = h.project(), M = DM(), s = M.refSpan(p), x = '<div class="dxm-ana">';
    x += '<p class="small dxm-warn">&#x26A0;&#xFE0F; 混ざった曲（いくつもの楽器）から、楽器の名前・元の音色の設定はわかりません。ここで出すのは「明るさ・アタックなどの傾向が近い」クリスマスの音色の候補です。🎧 の音は曲・WAV・MIDI に入りません。</p>';
    if (!s) { return x + '<p>🎧 リファレンスがありません。</p><button class="modal-btn dxm-b" data-xm="openRef">&#x1F3A7; リファレンスを読みこむ</button></div>'; }
    var rb = h.refBuf ? h.refBuf() : null, dur = s.dur;
    if (!rb) { return x + '<p>🎧「' + esc(s.asset.name) + '」を読みこんでいます…</p><button class="modal-btn dxm-b" data-xm="refresh">&#x1F504; 読めたか見る</button></div>'; }
    var len = ui.anLen, mxs = Math.max(0, Math.floor((dur - len) * 10) / 10);
    if (ui.anStart > mxs) { ui.anStart = mxs; }
    x += '<div class="dxm-opt"><span>区間</span>' + [1, 2, 4].map(function (n) { return chip("data-xalen", n, n + " 秒", len === n); }).join("") + '</div>' +
      '<label class="dxm-wide">はじまり <input type="range" class="dm-fader dxm-ast" min="0" max="' + mxs + '" step="0.1" value="' + ui.anStart + '" aria-label="はじまりの秒"> <b class="dxm-astv">' + ui.anStart.toFixed(1) + ' 秒</b>（全体 ' + Math.round(dur) + ' 秒）</label>' +
      '<div class="dxm-go">' + pvBtn("r", "&#x25B6;&#xFE0F; この区間") + '<button class="modal-btn dxm-b dxm-main" data-xm="analyze">&#x1F50D; 解析する</button></div>';
    var a = ui.an;
    if (a && !a.ok) { x += '<p class="dxm-msg">' + esc(a.why) + '</p>'; }
    if (a && a.ok) {
      x += '<div class="dxm-feat">';
      for (var i = 0; i < FEAT_NAMES.length; i++) { var v = a.f[FEAT_NAMES[i][0]]; x += '<div class="dxm-fr"><span>' + FEAT_NAMES[i][1] + '</span><i style="--w:' + Math.round(v * 100) + '%;"></i><b>' + Math.round(v * 100) + '</b></div>'; }
      x += '</div><p class="small">オンセット ' + a.onsets + ' 個（' + a.density + ' 個／秒）・推定テンポ ' + (a.tempo ? a.tempo + "（目安）" : "わからない（4 秒・はっきりしたリズムのときだけ出します）") + '・いちばん強い音の高さ ' + (a.midi !== null ? noteNameOf(a.midi) + "（" + a.hz + " Hz・目安）" : "わからない") + '</p>';
      var rec = recommend(a, 5);
      x += '<div class="dxm-list"><b>近い傾向の候補（目安）</b>';
      for (i = 0; i < rec.length; i++) {
        x += '<div class="dxm-row"><div class="dxm-rn"><b>' + (i + 1) + '. ' + soundName(rec[i].id) + '</b><span class="small">' + esc(rec[i].near.join("・")) + 'が近い・ちがい ' + rec[i].d + '</span></div>' +
          '<div class="dxm-rb">' + pvBtn("ra", "A &#x1F3A7;") + pvBtn("rb:" + rec[i].id, "B &#x1F384;") + '<button class="modal-btn dxm-b" data-xadd="' + rec[i].id + '">&#xFF0B; トラック</button></div></div>';
      }
      x += '</div><p class="small dxm-note">A ＝ 選んだ区間（大きさを −18dBFS RMS にそろえる）・B ＝ 候補の音色を、目安の高さで 1 音（大きさは目安）。</p>';
    }
    return x + '</div>';
  }
  function noteNameOf(m) { var UG = UGM(); try { if (UG && UG.noteName) { return UG.noteName(m); } } catch (e) {} return String(m); }

  // ---------- 操作 ----------
  function genItems(h, g, snd) {
    var p = h.project(), M = DM(), m0 = M.meterAt(p, 0), r = generate(g, m0);
    if (!r.ok) { return { ok: false, why: r.why }; }
    var bt = M.barTicks(p), id = snd, ins = null, t;
    if (ui.dest && (t = M.findTrack(p, ui.dest))) { ins = t.instrument; id = (t.ext && t.ext.xm) || ""; }
    else { id = snd || r.pat.snd; if (!r.drum) { ins = instrument(id); } }
    if (!r.drum) { fitRange(r.notes, id); }
    return { ok: true, items: notesToItems(r.notes, ins, r.drum, M.bpmAt(p, 0), 2, bt) };
  }
  function previewTpl(h, pl) {
    var pl0 = pl || ui.tplPlan, M = DM(), items = [], i, k, bpm = pl0.mode === "new" ? pl0.T.bpm : M.bpmAt(h.project(), 0), bt = Math.round(pl0.meter.num * PPQ * 4 / pl0.meter.den);
    for (i = 0; i < pl0.rows.length; i++) {
      var row = pl0.rows[i], ins = row.snd === "@drum" || (sound(row.snd) && sound(row.snd)[3] === "drum") ? null : instrument(row.snd);
      for (k = 0; k < row.clips.length; k++) { if (row.clips[k].sec !== pl0.hear) { continue; } var ns = JSON.parse(JSON.stringify(row.clips[k].r.notes)); if (ins) { fitRange(ns, row.snd); } items = items.concat(notesToItems(ns, ins, !ins, bpm, 4, bt)); }
    }
    return items;
  }
  function refItems(h) {
    var rb = h.refBuf ? h.refBuf() : null; if (!rb) { return null; }
    return rb;
  }
  function playRef(h, onState) {
    var rb = refItems(h), UG = UGM(), ac = null;
    pvStop();
    if (!rb) { return false; }
    try { ac = UG.audioInit(); } catch (e) { ac = null; }
    if (!ac) { return false; }
    var buf = rb.buf, sr = buf.sampleRate, a0 = Math.floor(ui.anStart * sr), n = Math.min(buf.length - a0, Math.floor(ui.anLen * sr)), s2 = 0, ch, i;
    for (ch = 0; ch < buf.numberOfChannels; ch++) { var d = buf.getChannelData(ch); for (i = a0; i < a0 + n; i += 4) { s2 += d[i] * d[i]; } }
    var rms = Math.sqrt(s2 / Math.max(1, n / 4 * buf.numberOfChannels)), g = ac.createGain(), src = ac.createBufferSource();
    g.gain.value = rms > 1e-5 ? Math.min(10, 0.126 / rms) : 1;
    src.buffer = buf; src.connect(g); g.connect(pvDest(ac)); // 候補（B）と同じ出口
    g.gain.value *= 4; // 出口の全体の音量（UGMelody の master ≈ 0.25）の分をもどす
    src.start(ac.currentTime + 0.05, ui.anStart, ui.anLen);
    src.onended = function () { try { src.disconnect(); g.disconnect(); } catch (e) {} if (pv.refSrc === src) { pv.refSrc = null; pv.what = ""; if (onState) { onState("end"); } } };
    pv.refSrc = src; pv.what = "ra"; if (onState) { onState("play"); }
    return true;
  }
  function analyzeRef(h) {
    var rb = refItems(h);
    if (!rb) { ui.an = { ok: false, why: "🎧 の音をまだ読みこめていません" }; return ui.an; }
    var buf = rb.buf, sr = buf.sampleRate, a0 = Math.floor(ui.anStart * sr), n = Math.min(buf.length - a0, Math.floor(ui.anLen * sr)), chans = [], ch;
    for (ch = 0; ch < Math.min(2, buf.numberOfChannels); ch++) { chans.push(buf.getChannelData(ch).subarray(a0, a0 + n)); }
    var t0 = Date.now();
    ui.an = analyze(chans, sr); ui.an.ms = Date.now() - t0;
    return ui.an;
  }
  function bind(root, h) {
    if (!root || !root.querySelectorAll) { return; }
    var els = root.querySelectorAll("button"), k, M = DM();
    function re() { h.render(); }
    function pvState(s) { ui.pvState = s; if (s === "end" || s === "noaudio") { pv.what = ""; } if (s === "noaudio") { ui.msg = "&#x26A0;&#xFE0F; 音を出す準備ができませんでした"; } if (h.isView()) { re(); } }
    function stopSong() { if (h.playing && h.playing()) { h.stopSong(); } }
    for (k = 0; k < els.length; k++) {
      els[k].onclick = function (ev) {
        var el = ev.currentTarget, v, p = h.project(), g = g0();
        if ((v = el.getAttribute("data-xtab"))) { ui.tab = v; ui.msg = ""; pvStop(); ui.pvState = ""; if (BAND()) { BAND().stopHear(h); } re(); return; }
        if ((v = el.getAttribute("data-xcat"))) { ui.cat = v; re(); return; }
        if ((v = el.getAttribute("data-xpcat"))) { ui.pcat = v; re(); return; }
        if ((v = el.getAttribute("data-xpv"))) {
          if (pv.what === v && (ui.pvState === "play" || ui.pvState === "loading")) { pvStop(); ui.pvState = ""; re(); return; }
          stopSong(); ui.msg = "";
          if (v.indexOf("s:") === 0) { pvPlay(hearItems(v.substring(2)), v, pvState); }
          else if (v.indexOf("p:") === 0) { var gx = {}, kk; for (kk in g) { if (g.hasOwnProperty(kk)) { gx[kk] = g[kk]; } } gx.pat = v.substring(2); gx.bars = 4; var it0 = genItems(h, gx, pat(gx.pat).snd); if (it0.ok) { pvPlay(it0.items, v, pvState); } else { ui.msg = "&#x26A0;&#xFE0F; " + esc(it0.why); } }
          else if (v === "g") { var it1 = genItems(h, g, ui.snd); if (it1.ok) { pvPlay(it1.items, v, pvState); } else { ui.msg = "&#x26A0;&#xFE0F; " + esc(it1.why); } }
          else if (v === "t") { pvPlay(previewTpl(h), v, pvState); }
          else if (v === "q" && ui.part) { pvPlay(partItems(h), v, pvState); }
          else if ((v === "ao" || v === "an") && ui.aclip) { var fa = M.findClip(p, ui.aclip), pa = v === "an" ? swapPlan(p, swapOpt()) : null; if (fa && (v === "ao" || pa.ok)) { pvPlay(clipItems(h, fa.track, v === "an" ? pa.notes : fa.clip.notes, fa.clip.start), v, pvState); } }
          else if (v === "c") { pvPlay(chordItems(h), v, pvState); }
          else if (v === "go" || v === "gn") { pvPlay(grooveItems(h, v === "gn"), v, pvState); }
          else if (v === "so" || v === "sn") { pvPlay(secItems(h, v === "sn"), v, pvState); }
          else if (v.indexOf("d:") === 0) { var pld = tplPlan(null, v.substring(2), "new", 1, g.seed, ui.form); if (pld.ok) { pvPlay(previewTpl(h, pld), v, pvState); } else { ui.msg = "&#x26A0;&#xFE0F; " + esc(pld.why); } }
          else if (v === "ra") { playRef(h, pvState); }
          else if (v === "hm" && ui.hplan && ui.hplan.ok) { pvPlay(harmItems(h, ui.hplan), v, pvState); } // §345 A25
          else if ((v === "fa" || v === "fb") && ui.fplan && ui.fplan.ok) { pvPlay(energyItems(h, ui.fplan, v === "fb"), v, pvState); } // §345 A26
          else if ((v === "la" || v === "lb") && ui.lplan && (ui.lplan.ok || v === "la")) { pvPlay(linkItems(h, ui.lplan.ok ? ui.lplan : { B: DM().sectionsOf(p).filter(function (s0) { return s0.id === ui.lsec; })[0].tick + DM().sectionsOf(p).filter(function (s0) { return s0.id === ui.lsec; })[0].len, sec: { id: ui.lsec }, mask: [], parts: [] }, v === "lb"), v, pvState); } // §345 A29
          else if (v.indexOf("my:") === 0) { var myi = myGet(v.substring(3)); if (myi) { pvPlay(myItems(myi), v, pvState); } }
          else if (v.indexOf("rb:") === 0) { var a = ui.an, id = v.substring(3), s = sound(id), m = a && a.midi !== null ? a.midi : 60, items; if (s && s[3] === "drum") { items = hearItems(id); } else { var lo = (s && s[5].lo) || 36, hi = (s && s[5].hi) || 96; while (m < lo) { m += 12; } while (m > hi) { m -= 12; } items = [{ at: 0, m: m, v: 0.8, sec: Math.min(2, ui.anLen), ins: instrument(id) }]; } pvPlay(items, v, pvState); }
          re(); return;
        }
        if ((v = el.getAttribute("data-xadd"))) {
          var snap = h.snap(), t = makeTrack(p, v, null);
          if (!t) { ui.msg = "&#x26A0;&#xFE0F; トラックは " + M.MAX_TRACKS + " 本までです"; re(); return; }
          if (sound(v) && sound(v)[3] === "drum") { var rd = generate({ pat: sound(v)[4].pat, bars: 1, dens: 1, seed: 1 }, M.meterAt(p, 0)); M.newMidiClip(p, t, 0, M.barTicks(p), rd.ok ? rd.notes : [], "パターン 1"); }
          else { M.newMidiClip(p, t, 0, M.barTicks(p) * 4, [], "クリップ 1"); }
          ui.msg = "「" + esc(t.name) + "」を足しました（" + p.tracks.length + " 本目・↶ で戻せます）";
          h.commit(snap, ui.msg, t.id); return;
        }
        if ((v = el.getAttribute("data-xset"))) {
          var tid = selTrackId(h), tt = tid ? M.findTrack(p, tid) : null;
          if (!tt || M.isDrum(tt) || M.isAudio(tt)) { ui.msg = "&#x26A0;&#xFE0F; 音色を変えるトラックを、アレンジで選んでください"; re(); return; }
          var snap2 = h.snap(); tt.instrument = instrument(v); tt.ext.xm = v;
          ui.msg = "「" + esc(tt.name) + "」の音色を " + sound(v)[2] + " にしました（↶ で戻せます）";
          h.commit(snap2, ui.msg, tt.id); return;
        }
        if ((v = el.getAttribute("data-xuse"))) { g.pat = v; ui.snd = ""; ui.dest = ""; lsPut(); ui.tab = "gen"; ui.msg = ""; pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xkmode"))) { g.mode = v === "min" ? "min" : "maj"; g.custom = {}; lsPut(); re(); return; }
        if ((v = el.getAttribute("data-xtkmode"))) { ui.tplKmode = v === "min" ? "min" : "maj"; if (ui.tplPlan) { var plk = tplPlan(p, ui.tplPlan.T.id, ui.tplPlan.mode, ui.tplPlan.bar, g.seed, ui.form, tplOpt()); if (plk.ok) { ui.tplPlan = plk; ui.msg = ""; } else { ui.msg = "&#x26A0;&#xFE0F; " + esc(plk.why); } } pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xlen"))) { g.bars = Number(v); lsPut(); re(); return; }
        if ((v = el.getAttribute("data-xrange"))) { g.range = v; lsPut(); re(); return; }
        if ((v = el.getAttribute("data-xvel"))) { g.vel = Number(v); lsPut(); re(); return; }
        if ((v = el.getAttribute("data-xdens"))) { g.dens = Number(v); lsPut(); re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xtgen")) { ui.tgen = el.getAttribute("data-xtgen") || ""; re(); return; }
        if ((v = el.getAttribute("data-xtsel"))) { if (tpl(v)) { ui.tsel = v; ui.tplPlan = null; ui.msg = ""; } pvStop(); ui.pvState = ""; re(); return; }
        if ((v = el.getAttribute("data-xfav"))) { tplFav(v); re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xldt")) { ui.lopt = ui.lopt || {}; v = el.getAttribute("data-xldt"); if (v) { ui.lopt.dt = v; } else { delete ui.lopt.dt; } pvStop(); re(); return; } // §347 A49
        if ((v = el.getAttribute("data-xbsec")) && BAND()) { pvStop(); BAND().openSec(v); ui.tab = "band"; ui.msg = ""; re(); return; } // §347 A49: 🔁 から 🎸 でこのセクションだけ
        if ((v = el.getAttribute("data-xcbar")) !== null && v !== undefined && v !== "") {
          var cb2 = Math.round(Number(v)); if (!(cb2 >= 0 && cb2 < MAXB)) { return; }
          if (ui.csel && ui.csel.a === ui.csel.b && !ui.csel.k && ui.csel.a !== cb2) { ui.csel = { a: Math.min(ui.csel.a, cb2), b: Math.max(ui.csel.a, cb2) }; } else { ui.csel = { a: cb2, b: cb2 }; } // 1 回目＝はじまり・2 回目＝範囲（コードを入れたあとは新しく選ぶ）
          ui.cpick = ""; pvStop(); re(); return;
        }
        if ((v = el.getAttribute("data-xgv")) !== null && v !== undefined && v !== "") { ui.gamt = clamp(Math.round(Number(v)) || 0, 0, 100); pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xmeter"))) { ui.gmeter = /^(4\/4|3\/4|6\/8|12\/8)$/.test(v) ? v : ""; re(); return; }
        if ((v = el.getAttribute("data-xmmel")) !== null && v !== undefined && v !== "") { ui.gmel = v === "1"; re(); return; }
        if ((v = el.getAttribute("data-xlsec"))) { pvStop(); if (ui.lsec === v) { ui.lsec = ""; ui.lopt = null; re(); return; } var L9 = DM().sectionsOf(p), li9; ui.lsec = v; for (li9 = 0; li9 + 1 < L9.length; li9++) { if (L9[li9].id === v) { var cur9 = linkOf(p, v); ui.lopt = JSON.parse(JSON.stringify(cur9 ? cur9.o : linkRecOpt(L9[li9 + 1]))); } } re(); return; } // §345 A29
        if ((v = el.getAttribute("data-xlk")) && ui.lopt) { pvStop(); ui.lopt.kinds = ui.lopt.kinds || {}; ui.lopt.kinds[v] = !ui.lopt.kinds[v]; re(); return; }
        if ((v = el.getAttribute("data-xld")) && ui.lopt) { pvStop(); ui.lopt.dens = Number(v); re(); return; }
        if ((v = el.getAttribute("data-xls")) && ui.lopt) { pvStop(); ui.lopt.str = Number(v); re(); return; }
        if ((v = el.getAttribute("data-xfen"))) { var fi = v.lastIndexOf(":"); ui.fsec = v.substring(0, fi); ui.flvl = Number(v.substring(fi + 1)) || 0; pvStop(); re(); return; } // §345 A26
        if ((v = el.getAttribute("data-xfin"))) { pvStop(); if (v.indexOf("tab:") === 0) { ui.tab = v.substring(4); re(); return; } if (h.go) { h.go(v); } return; }
        if ((v = el.getAttribute("data-xhsrc"))) { ui.hsrc = v; pvStop(); re(); return; } // §345 A25
        if ((v = el.getAttribute("data-xhkind"))) { ui.hkind = v; pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xhsnd"))) { ui.hsnd = v; pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xmyt"))) { var ms0 = ui.mysel || [], mi0 = ms0.indexOf(v); if (mi0 >= 0) { ms0.splice(mi0, 1); } else if (M.findTrack(p, v)) { ms0.push(v); } ui.mysel = ms0; re(); return; }
        if ((v = el.getAttribute("data-xmynew"))) {
          pvStop(); var mit = myGet(v); if (!mit) { ui.msg = "&#x26A0;&#xFE0F; 見つかりません"; re(); return; }
          var mr2 = myProject(mit, ui.mykey);
          if (!mr2.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(mr2.why); re(); return; }
          ui.msg = "「" + esc(mit.meta.name) + "」で新しい曲を作りました（前の曲は保存してあります）"; h.newSong(mr2.project); return;
        }
        if ((v = el.getAttribute("data-xmyexp"))) { var mie = myGet(v); ui.msg = mie && myLink([mie], mie.meta.name) ? "下のボタンで「" + esc(mie.meta.name) + "」を JSON で保存できます" : "&#x26A0;&#xFE0F; 書き出せませんでした"; re(); return; }
        if ((v = el.getAttribute("data-xmydel"))) {
          if (ui.mydel !== v) { ui.mydel = v; re(); return; }
          var dr = myDel(v); ui.mydel = ""; pvStop(); ui.msg = dr.ok ? "マイテンプレートを 1 つ消しました" : "&#x26A0;&#xFE0F; " + esc(dr.why); re(); return;
        }
        if ((v = el.getAttribute("data-xmcand"))) { // §345 A14: 解析の候補を条件に
          var mc2 = matchCond(), cv = v.split(":");
          if (cv[0] === "bpm" && Number(cv[1]) >= 20 && Number(cv[1]) <= 400) { mc2.bpm = Math.round(Number(cv[1])); }
          else if (cv[0] === "meter" && ["4/4", "3/4", "6/8", "12/8"].indexOf(cv[1]) >= 0) { mc2.meter = cv[1]; }
          else if (cv[0] === "key" && Number(cv[1]) >= 0 && Number(cv[1]) <= 11 && (cv[2] === "maj" || cv[2] === "min")) { mc2.key = Math.round(Number(cv[1])); mc2.kmode = cv[2]; }
          pvStop(); re(); return;
        }
        if ((v = el.getAttribute("data-xmc"))) {
          var mc = matchCond(), kv = v.split(":"), key0 = kv[0], val = kv.slice(1).join(":");
          if (key0 === "mood") { var mi = mc.moods.indexOf(val); if (mi >= 0) { mc.moods.splice(mi, 1); } else if (MOODS.some(function (m) { return m[0] === val; })) { mc.moods.push(val); } }
          else if (key0 === "vocal") { mc.vocal = !mc.vocal; }
          else if (["meter", "genre", "fam", "bright", "kmode"].indexOf(key0) >= 0) { mc[key0] = val; }
          pvStop(); re(); return;
        }
        if ((v = el.getAttribute("data-xmnew"))) {
          pvStop(); var mr = matchProject(v, matchCond());
          if (!mr.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(mr.why); re(); return; }
          tplUsed(v); ui.msg = "「" + plain(tpl(v).name) + "」で新しい曲を作りました（前の曲は保存してあります）"; h.newSong(mr.project); return;
        }
        if ((v = el.getAttribute("data-xtsel2"))) { if (tpl(v)) { ui.tab = "tpl"; ui.tsel = v; ui.tplPlan = null; ui.part = null; } pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xckm"))) { ui.ckm = v === "min" ? "min" : "maj"; re(); return; }
        if ((v = el.getAttribute("data-xchow"))) { ui.chow = v === "newtrack" ? "newtrack" : "keep"; pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xasec"))) { ui.asec = v; ui.aclip = null; ui.aopt = null; pvStop(); ui.pvState = ""; re(); return; }
        if ((v = el.getAttribute("data-xaclip"))) { ui.aclip = v; ui.aopt = {}; pvStop(); ui.pvState = ""; ui.msg = ""; re(); return; }
        if ((v = el.getAttribute("data-xasrc")) && ui.aopt) { ui.aopt.src = v === "tpl" ? "tpl" : "pat"; ui.aopt.tpl = undefined; ui.aopt.ti = undefined; ui.aopt.pat = undefined; pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xadens")) !== null && v !== undefined && v !== "" && ui.aopt) { ui.aopt.dens = Number(v); pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xasv")) && ui.aopt) { ui.aopt.sv = Number(v); pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xpart")) !== null && v !== undefined && v !== "" && ui.tsel && tpl(ui.tsel)) { pvStop(); ui.pvState = ""; ui.part = partInit(h, ui.tsel, Number(v)); ui.msg = ""; re(); return; }
        if ((v = el.getAttribute("data-xptype")) && ui.part) { ui.part.type = SECT[v] ? v : "A"; ui.part.prog = progFor(tpl(ui.part.tpl), ui.part.type); pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xpkm")) && ui.part) { ui.part.kmode = v === "min" ? "min" : "maj"; ui.part.chords = {}; pvStop(); re(); return; }
        if ((v = el.getAttribute("data-xform"))) {
          ui.form = formById(v)[0]; pvStop();
          if (ui.tplPlan) { var plf = tplPlan(p, ui.tplPlan.T.id, ui.tplPlan.mode, ui.tplPlan.bar, g.seed, ui.form, tplOpt()); if (plf.ok) { ui.tplPlan = plf; ui.msg = ""; } else { ui.msg = "&#x26A0;&#xFE0F; " + esc(plf.why); } }
          re(); return;
        }
        if ((v = el.getAttribute("data-xalen"))) { ui.anLen = Number(v); ui.an = null; re(); return; }
        if ((v = el.getAttribute("data-xtpl"))) {
          ui.tplMode = el.getAttribute("data-xmode") === "add" ? "add" : "new"; ui.tpl = v; ui.tsel = v; pvStop(); ui.pvState = "";
          ui.tplBar = ui.tplMode === "add" ? Math.max(1, Math.ceil(M.endTick(p) / M.barTicks(p)) + 1) : 1;
          ui.tplKey = null; ui.tplKmode = null;
          var pln = tplPlan(p, v, ui.tplMode, ui.tplBar, g.seed, ui.form);
          if (!pln.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(pln.why); ui.tplPlan = null; } else { ui.tplPlan = pln; ui.msg = ""; }
          re(); return;
        }
        v = el.getAttribute("data-xm");
        if (v === "back") { pvStop(); ui.pvState = ""; ui.msg = ""; h.back(); return; }
        if (v === "bpm-" || v === "bpm+") { M.setBpm(p, M.bpmAt(p, 0) + (v === "bpm+" ? 1 : -1)); h.dirty(); re(); return; }
        if (v === "seed") { g.seed = (g.seed * 48271 + 11) % 99991 + 1; lsPut(); re(); return; }
        if (v === "make") {
          var snap3 = h.snap(), r = place(p, g, { track: ui.dest, bar: ui.bar, sound: ui.snd });
          if (!r.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(r.why); re(); return; }
          ui.last = { clip: r.clip.id, track: r.track.id, drum: M.isDrum(r.track), note: "「" + esc(r.track.name) + "」の " + ui.bar + " 小節目に「" + esc(pat(g.pat).name) + "」（" + g.bars + " 小節・音符 " + r.notes + " 個・" + KEYS[g.key] + (g.mode === "min" ? "m" : "") + "・シード " + g.seed + "）を作りました" };
          if (!ui.dest) { ui.dest = ""; }
          ui.msg = ""; h.commit(snap3, ui.last.note, r.track.id, r.clip.id); return;
        }
        if (v === "regen") {
          if (!ui.last) { return; }
          var snap4 = h.snap(), r2 = regen(p, ui.last.clip, { key: g.key, mode: g.mode, prog: g.prog, custom: g.custom, range: g.range, vel: g.vel, dens: g.dens, seed: g.seed, pat: g.pat, bars: g.bars });
          if (!r2.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(r2.why); re(); return; }
          ui.last.note = "同じクリップを作りなおしました（音符 " + r2.notes + " 個・シード " + g.seed + "）";
          h.commit(snap4, ui.last.note, r2.track.id, r2.clip.id); return;
        }
        if (v === "edit") { if (ui.last) { pvStop(); h.edit(ui.last.clip); } return; }
        if (v === "undo") { h.undo(); return; }
        if ((v === "partBack" || v === "partCancel") && ui.part) { ui.part = null; pvStop(); ui.pvState = ""; ui.msg = ""; re(); return; }
        if (v === "partFill" && ui.part) { var pf0 = ui.part, bf = chordsFor(pf0.prog, pf0.bars, null, pf0.kmode), fi; pf0.chords = {}; for (fi = 0; fi < pf0.bars; fi++) { pf0.chords[pf0.bar - 1 + fi] = bf[fi]; } re(); return; }
        if (v === "partApply" && ui.part) {
          pvStop();
          var plp = partPlan(p, ui.part);
          if (!plp.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(plp.why); re(); return; }
          var snp = h.snapAll ? h.snapAll() : h.snap(), rp = partApply(p, plp);
          if (!rp.ok) { if (snp && snp.__all) { p.tracks = snp.tracks; p.ext = snp.ext; } else { h.restore(snp); } ui.msg = "&#x26A0;&#xFE0F; " + esc(rp.why); re(); return; }
          tplUsed(plp.T.id); ui.part = null;
          ui.msg = "「" + esc(rp.track.name) + "」の " + plp.bar + "〜" + (plp.bar + plp.bars - 1) + " 小節に「" + esc(plp.name) + "」（" + plain(plp.T.name) + "・音符 " + plp.notes + " 個）を足しました（↶ 1 回で戻せます）";
          h.commit(snp, ui.msg, rp.track.id, rp.clip.id); return;
        }
        if ((v === "cSet" || v === "cFill" || v === "cReset") && ui.csel) {
          var kk2 = chordKeyOf(p), lo2 = Math.min(ui.csel.a, ui.csel.b), hi2 = Math.max(ui.csel.a, ui.csel.b), cur2 = songChords(p), bi2, fl = chordsFor(ui.cprog || "p1", hi2 - lo2 + 1, null, kk2.kmode), cl2 = CHORD_LISTS[kk2.kmode] || CHORD_LISTS.maj;
          for (bi2 = lo2; bi2 <= hi2; bi2++) {
            var nv = v === "cSet" ? (ui.cpick && CHORDS[ui.cpick] ? ui.cpick : (ui.cedit[bi2] || cur2[lo2] || cl2[0])) : (v === "cFill" ? fl[bi2 - lo2] : null);
            if (nv && nv !== cur2[bi2]) { ui.cedit[bi2] = nv; } else { delete ui.cedit[bi2]; }
          }
          ui.csel.k = 1; pvStop(); re(); return;
        }
        if (v && v.indexOf("gBpm") === 0) { var gb0 = M.tempoList(p)[0].bpm; ui.gbpm = clamp((ui.gbpm !== null && ui.gbpm !== undefined ? ui.gbpm : gb0) + Number(v.substring(4)), 20, 400); pvStop(); re(); return; }
        if (v === "mNew" && ui.gmeter) {
          pvStop();
          var mm2 = ui.gmeter.split("/"), mpl = meterPlan(p, { num: mm2[0], den: mm2[1], melody: ui.gmel });
          if (!mpl.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(mpl.why); re(); return; }
          var mpr = meterProject(p, mpl);
          ui.gmeter = ""; ui.msg = "新しい曲「" + esc(mpr.project.name) + "」を " + mpl.mk + " で作りました（前の曲はそのまま保存してあります）";
          h.newSong(mpr.project); return;
        }
        if (v === "gCancel") { ui.gbpm = null; ui.gamt = null; pvStop(); ui.pvState = ""; re(); return; }
        if (v === "gApply") {
          pvStop();
          var gpl = groovePlan(p, grooveOpt(p));
          if (!gpl.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(gpl.why); re(); return; }
          var gsn = h.snapAll ? h.snapAll() : h.snap(), gra = grooveApply(p, gpl);
          ui.msg = (gpl.tempoChange ? "テンポを " + gpl.bpm0 + " → " + gpl.bpm + " に" : "") + (gpl.tempoChange && gpl.grooveChange ? "・" : "") + (gpl.grooveChange ? "グルーヴを " + grooveName(gpl.amt) + " にして伴奏 " + gra.n + " つを作りなおし" : "") + "ました（↶ 1 回で戻せます）";
          ui.gbpm = null; ui.gamt = null; h.commit(gsn, ui.msg); return;
        }
        if (v === "cCancel") { ui.cedit = {}; ui.csel = null; pvStop(); ui.pvState = ""; re(); return; }
        if (v === "cApply") {
          pvStop();
          var cpl = chordPlan(p, ui.cedit, ui.chow), kk3 = chordKeyOf(p);
          if (!cpl.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(cpl.why); re(); return; }
          var csn = h.snapAll ? h.snapAll() : h.snap(), cra = chordApply(p, cpl, kk3.key, kk3.kmode);
          ui.msg = cpl.changed.length + " 小節のコードを変えて、伴奏 " + cra.n + " つを作りなおしました（↶ 1 回で戻せます）";
          ui.cedit = {}; h.commit(csn, ui.msg); return;
        }
        if (v === "cDerive") {
          var dm = deriveChords(p);
          if (!Object.keys(dm).length) { ui.msg = "&#x26A0;&#xFE0F; 読みとれる伴奏のクリップがありません"; re(); return; }
          var dsn = h.snapAll ? h.snapAll() : h.snap(); putChords(p, dm, false);
          if (songKey(p).key === null) { var fx0 = null; p.tracks.forEach(function (t) { t.clips.forEach(function (c) { if (!fx0 && c.ext && c.ext.xgen && c.ext.xgen.pat) { fx0 = c.ext.xgen; } }); }); if (fx0) { p.ext.xmKey = fx0.key || 0; if (fx0.mode === "min") { p.ext.xmMode = "min"; } } }
          ui.msg = "伴奏から " + Object.keys(dm).length + " 小節のコードを読みとりました（↶ で戻せます）"; h.commit(dsn, ui.msg); return;
        }
        if (v === "mySave") {
          var nmE = root.querySelector(".dxm-myname"), cap = myCapture(p, ui.mysel, nmE ? nmE.value : "");
          if (!cap.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(cap.why); re(); return; }
          var sv = mySave(cap.item); ui.msg = sv.ok ? "「" + esc(cap.item.meta.name) + "」をマイテンプレートに保存しました（" + cap.item.meta.tracks + " トラック）" : "&#x26A0;&#xFE0F; " + esc(sv.why); re(); return;
        }
        if (v === "fMixa") { pvStop(); if (h.go) { h.go("mixa"); } return; } // §345 A30
        if (v === "lSeed" && ui.lopt) { pvStop(); ui.lopt.seed = (ui.lopt.seed || 1) % 99 + 1; re(); return; } // §345 A29
        if (v === "lCancel") { pvStop(); ui.lsec = ""; ui.lopt = null; ui.lplan = null; re(); return; }
        if (v === "lAdopt" && ui.lsec) { pvStop(); var lpl = linkPlan(p, ui.lsec, ui.lopt); if (!lpl.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(lpl.why); re(); return; } var lsn = h.snapAll ? h.snapAll() : h.snap(), lar = linkApply(p, lpl); ui.msg = "「" + esc(lpl.sec.name) + "→" + esc(lpl.next.name) + "」につなぎを足しました（音 " + lpl.n + " 個・元のクリップはそのまま・↶ で戻せます）"; ui.lsec = ""; ui.lopt = null; h.commit(lsn, ui.msg); return; }
        if (v === "lRemove" && ui.lsec) { pvStop(); var rsn = h.snapAll ? h.snapAll() : h.snap(); linkRemove(p, ui.lsec); ui.msg = "つなぎを外しました（元どおり・↶ で戻せます）"; ui.lsec = ""; ui.lopt = null; h.commit(rsn, ui.msg); return; }
        if (v === "lRec" || v === "lRebuild" || v === "lAllOff") { pvStop(); var asn = h.snapAll ? h.snapAll() : h.snap(), an = 0; if (v === "lRec") { linkRecPlans(p).forEach(function (q) { if (q.ok) { linkApply(p, q); an++; } }); ui.msg = "おすすめのつなぎを " + an + " か所に足しました（↶ 1 回で戻せます）"; } else if (v === "lRebuild") { an = linkRebuild(p).n; ui.msg = "つなぎ " + an + " か所を、いまのコードで作りなおしました"; } else { Object.keys((p.ext && p.ext.xmLinks) || {}).forEach(function (id) { linkRemove(p, id); an++; }); ui.msg = "つなぎを " + an + " か所外しました（元どおり）"; } ui.lsec = ""; ui.lopt = null; h.commit(asn, ui.msg); return; }
        if (v === "fCancel") { ui.fsec = ""; ui.flvl = 0; ui.fplan = null; pvStop(); re(); return; } // §345 A26
        if (v === "fAdopt") { pvStop(); var fpl = energyPlan(p, ui.fsec, ui.flvl); if (!fpl.ok || !fpl.n) { ui.msg = "&#x26A0;&#xFE0F; " + esc(fpl.why || "作りなおす伴奏がありません"); re(); return; } var fsn = h.snapAll ? h.snapAll() : h.snap(), far = energyApply(p, fpl); ui.msg = "「" + esc(fpl.sec.name) + "」を " + ENERGY[fpl.lvl - 1][1] + " にしました（伴奏 " + far.n + " つ・↶ で戻せます）"; ui.fsec = ""; ui.flvl = 0; h.commit(fsn, ui.msg); return; }
        if (v === "fHum" || v === "fHumOff") { pvStop(); var hsn = h.snapAll ? h.snapAll() : h.snap(), hn = 0; p.tracks.forEach(function (t) { if (t.kind !== "midi" || DM().isAudio(t)) { return; } if (v === "fHumOff") { if (t.ext && t.ext.hum) { delete t.ext.hum; hn++; } return; } if (/^メロディ/.test(t.name) || (t.ext && (t.ext.icon === "&#x1F3A4;" || t.ext.harm))) { return; } if (!t.clips.some(function (c) { return c.ext && c.ext.xgen; })) { return; } t.ext = t.ext || {}; t.ext.hum = { pre: "natural", amt: 50, seed: 1 }; hn++; }); if (!hn) { ui.msg = "変えるトラックがありません"; re(); return; } ui.msg = (v === "fHum" ? "伴奏 " + hn + " トラックに ナチュラル 50% を使いました" : hn + " トラックの表情を外しました") + "（元の音符はそのまま・↶ で戻せます）"; h.commit(hsn, ui.msg); return; } // §345 A27
        if (v === "fRec") { pvStop(); var rps = energyRecPlan(p), fsn2 = h.snapAll ? h.snapAll() : h.snap(), nn = 0; rps.forEach(function (q) { if (q.ok) { nn += energyApply(p, q).n; } }); ui.msg = "おすすめの起伏にしました（" + rps.length + " セクション・伴奏 " + nn + " つ・↶ 1 回で戻せます）"; h.commit(fsn2, ui.msg); return; }
        if (v === "hAdd") { pvStop(); var hpl = harmPlan(p, ui.hsrc, ui.hkind, ui.hsnd); if (!hpl.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(hpl.why); re(); return; } var hsn = h.snapAll ? h.snapAll() : h.snap(), har = harmApply(p, hpl); if (!har.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(har.why); re(); return; } ui.msg = "「" + esc(har.track.name) + "」を足しました（" + hpl.stats.notes + " 音・元のメロディはそのまま・↶ で戻せます。ピアノロールで直せます）"; h.commit(hsn, ui.msg, har.track.id); return; } // §345 A25
        if (v === "mySaveFile" && ui.myBlob && window.UGDaw && window.UGDaw.saveFile) { ui.mySaved = ""; window.UGDaw.saveFile(ui.myBlob, ui.myFile, function (r) { ui.mySaved = r; if (h.isView()) { re(); } }); return; }
        if (v === "myExpAll") { var la = myList(); ui.msg = la.length && myLink(la, "ぜんぶ" + la.length) ? "下のボタンで JSON を保存できます（" + la.length + " 個）" : "&#x26A0;&#xFE0F; 書き出せませんでした"; re(); return; }
        if (v === "mRec") { pvStop(); micDone = function (r) { if (r.an) { ui.mres = r.an; analysisToCond(r.an); } else if (!r.ok) { ui.mres = { ok: false, why: r.why }; } if (h.isView()) { re(); } }; micStart(function (r) { if (!r.ok) { ui.mres = { ok: false, why: r.why }; } else if (r.an) { micDone(r); return; } if (h.isView()) { re(); } }); return; }
        if (v === "mStop") { micFinish(null); return; }
        if (v === "mRef") { var rb0 = refItems(h); if (!rb0) { ui.mres = { ok: false, why: "🎧 のリファレンスがありません（DAW の 🎧 で読みこんでください）" }; re(); return; } var bf = rb0.buf, chs0 = []; for (var ci = 0; ci < Math.min(2, bf.numberOfChannels); ci++) { chs0.push(bf.getChannelData(ci)); } ui.mres = styleAnalyze(chs0, bf.sampleRate); analysisToCond(ui.mres); re(); return; }
        if (v === "aBack") { ui.aclip = null; ui.aopt = null; pvStop(); ui.pvState = ""; re(); return; }
        if (v === "aSeed" && ui.aopt) { var sd0 = ui.aopt.seed || (M.findClip(p, ui.aclip) || { clip: { ext: { xgen: {} } } }).clip.ext.xgen.seed || 1; ui.aopt.seed = (sd0 * 48271 + 11) % 99991 + 1; pvStop(); re(); return; }
        if ((v === "aApply" || v === "aForce" || v === "aNew") && ui.aclip) {
          pvStop();
          var spl = swapPlan(p, swapOpt());
          if (!spl.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(spl.why); re(); return; }
          var sns = h.snapAll ? h.snapAll() : h.snap(), sr = swapApply(p, spl, v === "aNew" ? "newtrack" : "replace", v === "aForce");
          if (!sr.ok) { if (sns && sns.__all) { p.tracks = sns.tracks; p.ext = sns.ext; } else { h.restore(sns); } ui.msg = "&#x26A0;&#xFE0F; " + esc(sr.why); re(); return; }
          ui.msg = (sr.how === "newtrack" ? "新しいトラック「" + esc(sr.track.name) + "」に作りました（元のクリップはそのまま）" : "「" + esc(sr.track.name) + "」の " + (spl.spot.b0 + 1) + "〜" + (spl.spot.b0 + spl.spot.bars) + " 小節を差しかえました") + "（↶ 1 回で戻せます）";
          ui.aclip = null; ui.aopt = null;
          h.commit(sns, ui.msg, sr.track.id, sr.clip.id); return;
        }
        if (v === "secSwap") {
          pvStop();
          var ssp = sectionSwapPlan(p, ui.asec, ui.atpl, g.seed);
          if (!ssp.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(ssp.why); re(); return; }
          var sns2 = h.snapAll ? h.snapAll() : h.snap(), sr2 = sectionSwapApply(p, ssp);
          ui.msg = "「" + esc(ssp.sec.name) + "」の伴奏 " + sr2.n + " つを「" + plain(ssp.T.name) + "」の楽器に差しかえました（↶ 1 回で戻せます）";
          h.commit(sns2, ui.msg); return;
        }
        if (v === "tselBack") { ui.tsel = null; pvStop(); ui.pvState = ""; re(); return; }
        if (v === "tqClear") { ui.tq = ""; re(); return; }
        if (v === "tplCancel") { ui.tplPlan = null; pvStop(); re(); return; }
        if (v === "tplApply") {
          var pl0 = ui.tplPlan; if (!pl0) { return; }
          pvStop();
          if (pl0.mode === "new") {
            var rn = tplNewProject(pl0);
            if (!rn.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(rn.why); re(); return; }
            tplUsed(pl0.T.id); ui.tplPlan = null; ui.msg = "新しい曲「" + esc(rn.project.name) + "」を作りました（前の曲は保存してあります）。メロディのトラックに、あなたのメロディを書いてください";
            h.newSong(rn.project); return;
          }
          var pl1 = tplPlan(p, pl0.T.id, "add", pl0.bar, g.seed, pl0.formId, { key: pl0.key, kmode: pl0.kmode });
          if (!pl1.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(pl1.why); re(); return; }
          var snap5 = h.snapAll ? h.snapAll() : h.snap(), ra = tplApply(p, pl1);
          if (!ra.ok) { if (snap5 && snap5.__all) { p.tracks = snap5.tracks; p.ext = snap5.ext; } else { h.restore(snap5); } ui.msg = "&#x26A0;&#xFE0F; " + esc(ra.why); re(); return; }
          tplUsed(pl1.T.id); ui.tplPlan = null; ui.msg = "「" + plain(pl1.T.name) + "」のトラック " + ra.tracks.length + " 本を " + pl1.bar + " 小節目から足しました（↶ 1 回で全部戻せます）";
          h.commit(snap5, ui.msg, ra.tracks[0].id); return;
        }
        if (v === "openRef") { pvStop(); h.openRef(); return; }
        if (v === "refresh") { re(); return; }
        if (v === "analyze") { analyzeRef(h); re(); return; }
      };
    }
    var sels = root.querySelectorAll("select"), j;
    for (j = 0; j < sels.length; j++) {
      sels[j].onchange = function (ev) {
        var el = ev.currentTarget, g = g0(), v;
        if ((v = el.getAttribute("data-xg"))) { if (v === "key") { g.key = Number(el.value); } else if (v === "prog") { g.prog = el.value; g.custom = {}; } else if (v === "pat") { g.pat = el.value; ui.snd = ""; } lsPut(); re(); return; }
        if ((v = el.getAttribute("data-xch")) !== null && v !== undefined && v !== "") { var bi = Number(v), base = chordsFor(g.prog, g.bars, {}, g.mode)[bi]; if (el.value === base) { delete g.custom[bi]; } else { g.custom[bi] = el.value; } lsPut(); re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xdest")) { ui.dest = el.value; var t = ui.dest ? M.findTrack(h.project(), ui.dest) : null; ui.bar = t ? Math.max(1, Math.round(M.trackEnd(t) / M.barTicks(h.project())) + 1) : 1; re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xsnd")) { ui.snd = el.value; re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xmykey")) { ui.mykey = el.value === "" ? null : Math.round(Number(el.value)); re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xmkey")) { matchCond().key = Math.round(Number(el.value)); re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xcpick")) { ui.cpick = el.value; re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xcprog")) { ui.cprog = progById(el.value)[0]; re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xckey")) { ui.ckey = Math.round(Number(el.value)) || 0; re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xatpl")) { ui.atpl = el.value; pvStop(); re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xapat") && ui.aopt) { ui.aopt.pat = el.value; pvStop(); re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xatpl2") && ui.aopt) { var tv = String(el.value).split(":"); ui.aopt.tpl = tv[0]; ui.aopt.ti = Number(tv[1]); pvStop(); re(); return; }
        if (ui.part && el.hasAttribute) {
          if (el.hasAttribute("data-xpw")) { partWhere(h, ui.part, el.value); ui.part.prog = progFor(tpl(ui.part.tpl), ui.part.type); pvStop(); re(); return; }
          if (el.hasAttribute("data-xpkey")) { ui.part.key = Math.round(Number(el.value)) || 0; pvStop(); re(); return; }
          if (el.hasAttribute("data-xpprog")) { ui.part.prog = progById(el.value)[0]; pvStop(); re(); return; }
          if (el.hasAttribute("data-xpdest")) { ui.part.dest = el.value || ""; re(); return; }
          if (el.hasAttribute("data-xpch")) { var cb = el.getAttribute("data-xpch"); if (/^[0-9]+$/.test(cb) && CHORDS[el.value]) { ui.part.chords[cb] = el.value; } pvStop(); re(); return; }
        }
        if ((v = el.getAttribute("data-xtf"))) { if (["mood", "meter", "bpm", "fam"].indexOf(v) >= 0) { ui["t" + v] = el.value || ""; } re(); return; }
        if (el.hasAttribute && el.hasAttribute("data-xtkey")) { ui.tplKey = Math.round(Number(el.value)); if (ui.tplPlan) { var plq = tplPlan(h.project(), ui.tplPlan.T.id, ui.tplPlan.mode, ui.tplPlan.bar, g.seed, ui.form, tplOpt()); if (plq.ok) { ui.tplPlan = plq; } } pvStop(); re(); return; }
      };
    }
    var pbE = root.querySelector(".dxm-pbar"), pnE = root.querySelector(".dxm-pbars");
    if (pbE) { pbE.onchange = function () { var n = Math.round(Number(pbE.value)); if (ui.part && n >= 1 && n <= MAXB) { ui.part.bar = n; } pvStop(); re(); }; }
    if (pnE) { pnE.onchange = function () { var n = Math.round(Number(pnE.value)); if (ui.part && n >= 1 && n <= 64) { ui.part.bars = n; } pvStop(); re(); }; }
    var gbE = root.querySelector(".dxm-gbpm"), gaE = root.querySelector(".dxm-gamt");
    if (gbE) { gbE.onchange = function () { var n = Math.round(Number(gbE.value)); if (n >= 20 && n <= 400) { ui.gbpm = n; } pvStop(); re(); }; }
    if (gaE) { gaE.onchange = function () { ui.gamt = clamp(Math.round(Number(gaE.value)) || 0, 0, 100); pvStop(); re(); }; }
    var mnE = root.querySelector(".dxm-myname"); if (mnE) { mnE.onchange = function () { ui.myname = String(mnE.value).substring(0, 40); }; }
    var myF = root.querySelector(".dxm-myfile");
    if (myF) { myF.onchange = function () { var f = myF.files && myF.files[0]; if (!f) { return; } if (f.size > MY_IMPORT * 4) { ui.msg = "&#x26A0;&#xFE0F; ファイルが大きすぎます"; re(); return; } var rd = new FileReader(); rd.onload = function () { var ir = myImport(String(rd.result || "")), ar = ir.ok ? myAdd(ir.items) : ir; ui.msg = ar.ok ? ar.added + " 個のマイテンプレートを読みこみました" + (ar.skipped ? "（" + ar.skipped + " 個は 20 個をこえるので入れていません）" : "") + (ir.bad ? "（形のおかしいもの " + ir.bad + " 個は入れていません）" : "") : "&#x26A0;&#xFE0F; " + esc(ar.why); re(); }; rd.onerror = function () { ui.msg = "&#x26A0;&#xFE0F; ファイルを読めませんでした"; re(); }; rd.readAsText(f); }; }
    var mfE = root.querySelector(".dxm-mfile");
    if (mfE) { mfE.onchange = function () { var f = mfE.files && mfE.files[0]; if (!f) { return; } var ac = UGM() && UGM().audioInit ? UGM().audioInit() : null; if (!ac || !f.arrayBuffer) { ui.mres = { ok: false, why: "このブラウザーでは読めません" }; re(); return; } f.arrayBuffer().then(function (ab) { return new Promise(function (res, rej) { ac.decodeAudioData(ab, res, rej); }); }).then(function (bf) { var cs = [], q; for (q = 0; q < Math.min(2, bf.numberOfChannels); q++) { cs.push(bf.getChannelData(q)); } ui.mres = styleAnalyze(cs, bf.sampleRate); analysisToCond(ui.mres); re(); }, function () { ui.mres = { ok: false, why: "この音声ファイルは読めませんでした（WAV・MP3・M4A）" }; re(); }); }; }
    var mbE = root.querySelector(".dxm-mbpm"); if (mbE) { mbE.onchange = function () { var n = Math.round(Number(mbE.value)); matchCond().bpm = n >= 20 && n <= 400 ? n : 0; pvStop(); re(); }; }
    var tqEl = root.querySelector(".dxm-tq"); if (tqEl) { tqEl.oninput = function () { ui.tq = String(tqEl.value || "").substring(0, 60); tplRefresh(root); }; }
    var sd = root.querySelector(".dxm-seed"); if (sd) { sd.onchange = function () { var g = g0(), n = Math.round(Number(sd.value)); if (n >= 1 && n <= 99999) { g.seed = n; lsPut(); } re(); }; }
    var br = root.querySelector(".dxm-bar"); if (br) { br.onchange = function () { var n = Math.round(Number(br.value)); if (n >= 1 && n <= MAXB) { ui.bar = n; } re(); }; }
    var tb = root.querySelector(".dxm-tbar"); if (tb) { tb.onchange = function () { var n = Math.round(Number(tb.value)); if (n >= 1 && n <= MAXB && ui.tplPlan) { var pl2 = tplPlan(h.project(), ui.tplPlan.T.id, "add", n, g0().seed, ui.tplPlan.formId, tplOpt()); if (pl2.ok) { ui.tplPlan = pl2; } else { ui.msg = "&#x26A0;&#xFE0F; " + esc(pl2.why); } } re(); }; }
    var as = root.querySelector(".dxm-ast"); if (as) { as.oninput = function () { ui.anStart = Number(as.value) || 0; var l = root.querySelector(".dxm-astv"); if (l) { l.textContent = ui.anStart.toFixed(1) + " 秒"; } }; as.onchange = function () { ui.anStart = Number(as.value) || 0; ui.an = null; re(); }; }
    if (ui.tab === "band" && BAND()) { BAND().bind(root, h); } // §347 A41: 🎸 バンドのタブのボタン・選択（🎄 の共通の割りあてのあとに上書き）
  }
  function leave() { pvStop(); ui.pvState = ""; micStop(); if (BAND()) { BAND().leave(); } }

  window.UGXmas = {
    VERSION: 1, KEY: XM_KEY,
    KEYS: KEYS, CHORDS: CHORDS, CHORD_ORDER: CHORD_ORDER, PROGS: PROGS, CHORD_LISTS: CHORD_LISTS, MINMAP: MINMAP, SCALES: SCALES, MODES: MODES, scaleTone: scaleTone, chordOf: chordOf, chordsFor: chordsFor, voice: voice, rng: rng,
    SOUNDS: SOUNDS, SKIPPED: SKIPPED, CATS: CATS, LIC: LIC, sound: sound, instrument: instrument, isSample: isSample, label: label, makeTrack: makeTrack, trackFx: trackFx, soundName: soundName,
    PATS: PATS, PCATS: PCATS, pat: pat, patsFor: patsFor, generate: generate, genClean: genClean, place: place, regen: regen, fitRange: fitRange,
    planSecs: planSecs, mmss: mmss, timeNote: timeNote, WAV_LIMIT: WAV_LIMIT,
    trimOverlaps: trimOverlaps, xgenOf: xgenOf, // §347 A41
    TPLS: TPLS, SECS: SECS, tplPlan: tplPlan, tplApply: tplApply, tplNewProject: tplNewProject,
    catOf: catOf, // §345 A30
    linkPlan: linkPlan, linkApply: linkApply, linkRemove: linkRemove, linkRecPlans: linkRecPlans, linkRecOpt: linkRecOpt, linkRebuild: linkRebuild, linkItems: linkItems, linkHtml: linkHtml, linkOf: linkOf, LINK_KINDS: LINK_KINDS, // §345 A29
    energyPlan: energyPlan, energyApply: energyApply, energyRecPlan: energyRecPlan, energyItems: energyItems, finishSteps: finishSteps, finishTab: finishTab, ENERGY: ENERGY, swapPlan2: swapPlan,
    harmPlan: harmPlan, harmApply: harmApply, harmTab: harmTab, HARM_KINDS: HARM_KINDS, HARM_SNDS: HARM_SNDS,
    myCapture: myCapture, myList: myList, mySave: mySave, myDel: myDel, myGet: myGet, myProject: myProject, myItems: myItems, myExport: myExport, myImport: myImport, myAdd: myAdd, myTab: myTab, MY_KEY: MY_KEY,
    styleAnalyze: styleAnalyze, analysisToCond: analysisToCond, analysisHtml: analysisHtml, micStop: micStop, KPROF: KPROF,
    styleScore: styleScore, styleRank: styleRank, matchProject: matchProject, matchTab: matchTab,
    METERS: METERS, patFor: patFor, meterPlan: meterPlan, meterProject: meterProject,
    GROOVES: GROOVES, swingTicks: swingTicks, applyGroove: applyGroove, songGroove: songGroove, groovePlan: groovePlan, grooveApply: grooveApply, grooveTab: grooveTab,
    endOf: endOf, chordName: chordName, songBars: songBars, regenClip: regenClip, chordPlan: chordPlan, chordApply: chordApply, chordParse: chordParse, chordCands: chordCands, chordQuickPlan: chordQuickPlan, chordQuickApply: chordQuickApply, chordName: chordName, CHORDS: CHORDS, deriveChords: deriveChords, chordOpen: chordOpen, chordTab: chordTab,
    notesHash: notesHash, stampClip: stampClip, clipState: clipState, grooveOn: grooveOn, putGen: putGen, grooveClip: grooveClip, clipSpot: clipSpot, genPart: genPart, swapPlan: swapPlan, swapApply: swapApply, secClips: secClips, sectionSwapPlan: sectionSwapPlan, sectionSwapApply: sectionSwapApply, famOfTrack: famOfTrack, arrTab: arrTab, STATE_LBL: STATE_LBL,
    secTypeOfName: secTypeOfName, songKey: songKey, songChords: songChords, putChords: putChords, planChords: planChords, partPlan: partPlan, partApply: partApply, partInit: partInit, partHtml: partHtml,
    GENRES: GENRES, MOODS: MOODS, FAMS: FAMS, BPMS: BPMS, TPL_KEY: TPL_KEY, famsOf: famsOf, bpmBand: bpmBand, hayOf: hayOf, tplMatch: tplMatch, tplSearch: tplSearch, tplPrefs: tplPrefs, tplFav: tplFav, tplUsed: tplUsed, tplRefresh: tplRefresh,
    SECT: SECT, SECT_ORDER: SECT_ORDER, SECT_DEF: SECT_DEF, FORMS: FORMS, formOf: formOf, formBars: formBars, partFor: partFor, progFor: progFor, audit: audit,
    fft: fft, analyze: analyze, recommend: recommend, FEAT_NAMES: FEAT_NAMES,
    note: note, drum: drum, progsOf: progsOf, needLoad: needLoad, missing: missing, load: load, loopPoints: loopPoints, sampleOk: sampleOk, stat: stat,
    hearItems: hearItems, pvPlay: pvPlay, pvStop: pvStop, pv: pv, hearNote: hearNote, notesToItems: notesToItems,
    ui: ui, html: html, bind: bind, leave: leave, analyzeRef: analyzeRef
  };
})();
