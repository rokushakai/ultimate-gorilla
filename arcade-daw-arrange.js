// arcade-daw-arrange.js — §349 A65 自動編曲ディレクター（🪄 おまかせ編曲）・A66 楽器どうしの連携・A67 曲全体の展開・§353 A69 歌メロ連動
// 仕組み（GAME_DESIGN §349）: スタイル・雰囲気・複雑さ・主役・盛り上がり・参加する楽器から、A41 の 🎸 バンドの設定（cfg）を組む。
// 音符を作るのは A41 の UGBand.run（見本 ＝ 写しの曲で同じ関数・確定・↶ 1 回・手直しを守る）と 🎄 の既存パターン。新しいパターンは作らない。
// 楽器どうしの規則は、クリップの xgen.ar／band.ar に記録する（コードを変えたときの作りなおしでも同じ規則）。説明できる決まった規則だけ（AI の通信なし）。ES5。
(function () {
  "use strict";
  function DM() { return window.UGDawModel; }
  function X() { return window.UGXmas || null; }
  function BD() { return window.UGBand || null; }
  function PL() { return window.UGDawPlay || null; }
  function esc(s) { return String(s === undefined || s === null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function copy(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  function clampN(v, lo, hi, d) { var n = Number(v); if (!isFinite(n)) { return d; } return n < lo ? lo : (n > hi ? hi : n); }
  function has(a, x) { return a.indexOf(x) >= 0; }

  // ---------- 表 ----------
  // 拍子の種類: "4"（x/4）・"3"（3/4）・"c"（6/8・12/8）
  function mcls(m) { return m && m.den === 8 && m.num % 3 === 0 && m.num > 3 ? "c" : (m && m.num === 3 && m.den === 4 ? "3" : "4"); }
  var PIDS = ["drums", "bass", "piano", "gtr", "uke", "str", "harp", "bell", "pad"], EXTRAS = ["str", "harp", "bell", "pad"];
  // ピアノの「長い和音」（ギターが刻むときのピアノ）。拍子ごと（密度 0 ＝ 小節・付点 4 分の和音）
  var LONG = ["balladPiano", "pianoBlock", "sixEightPiano"], LONG_OF = { "4": "balladPiano", "3": "pianoBlock", c: "sixEightPiano" };
  // スタイル: pats ＝ 拍子ごとのパターン（xm ＝ 🎄・gtr／uke ＝ 🪕）・dens ＝ 密度（複雑さ「ふつう」のとき）・lead ＝ おまかせの主役
  //   simple／std ＝ 案の楽器・ex ＝ 雰囲気ごとに足す楽器の順（リッチ）・col ＝ 複雑さごとのコードの色（0 なし・1 7th・2 7th ＋ 9th・3 9th だけ）
  //   gap ＝ ベースの音の切れ（tick）・ap ＝ 経過音（"dia" 音階・"chro" 半音）・brk ＝ サビの前のブレイク
  var STYLES = [
    { id: "pop", name: "ポップス", icon: "&#x1F3A4;", meters: ["4", "3", "c"], lead: "gtr",
      pats: { "4": { drums: "pop8", bass: "popBass8", piano: "popPiano8", gtr: "pop8", uke: "pop8", str: "stringsHalf", harp: "harpArp", bell: "bellObb", pad: "padSwell" },
        "3": { drums: "waltzDrums", bass: "waltzBass", piano: "waltzPiano", gtr: "waltz", uke: "waltz", str: "stringsLong", harp: "harpArp", bell: "bellObb", pad: "padSwell" },
        c: { drums: "drums68", bass: "bassRoot5", piano: "sixEightPiano", gtr: "cfolk", uke: "cfolk", str: "stringsLong", harp: "harpFlow", bell: "bellObb", pad: "padSwell" } },
      dens: { drums: 1, bass: 1, piano: 1, gtr: 1, uke: 1, str: 1, harp: 1, bell: 1, pad: 0 }, simple: ["drums", "bass", "gtr"], std: ["drums", "bass", "piano", "gtr"],
      ex: { bright: ["bell", "str", "harp"], calm: ["pad", "harp", "str"], emo: ["str", "harp", "pad"], power: ["str", "pad", "bell"] }, col: [0, 0, 3], gap: 60, ap: "dia", brk: true },
    { id: "acoustic", name: "アコースティック", icon: "&#x1FA95;", meters: ["4", "3", "c"], lead: "gtr",
      pats: { "4": { drums: "brush", bass: "balladBass", piano: "arpPiano", gtr: "folk", uke: "folk", str: "stringsLong", harp: "harpArp", bell: "bellPing", pad: "padSwell" },
        "3": { drums: "brush", bass: "waltzBass", piano: "arpPiano", gtr: "waltz", uke: "waltz", str: "stringsLong", harp: "harpArp", bell: "bellPing", pad: "padSwell" },
        c: { drums: "drums68", bass: "balladBass", piano: "arpPiano", gtr: "cfolk", uke: "c8", str: "stringsLong", harp: "harpFlow", bell: "bellPing", pad: "padSwell" } },
      dens: { drums: 0, bass: 1, piano: 0, gtr: 1, uke: 1, str: 0, harp: 0, bell: 0, pad: 0 }, simple: ["bass", "gtr"], std: ["drums", "bass", "gtr", "uke"],
      ex: { bright: ["bell", "harp", "str"], calm: ["harp", "pad", "str"], emo: ["str", "harp", "pad"], power: ["str", "bell", "pad"] }, col: [0, 0, 3], gap: 40, ap: "dia", brk: false },
    { id: "ballad", name: "バラード", icon: "&#x1F56F;&#xFE0F;", meters: ["4", "3", "c"], lead: "piano",
      pats: { "4": { drums: "ballad", bass: "balladBass", piano: "balladPiano", gtr: "arpSlow", uke: "arpSlow", str: "stringsLong", harp: "harpArp", bell: "bellPing", pad: "padSwell" },
        "3": { drums: "brush", bass: "waltzBass", piano: "arpPiano", gtr: "arp3", uke: "arp3", str: "stringsLong", harp: "harpArp", bell: "bellPing", pad: "padSwell" },
        c: { drums: "drums68", bass: "balladBass", piano: "sixEightPiano", gtr: "carp", uke: "carp", str: "stringsLong", harp: "harpFlow", bell: "bellPing", pad: "padSwell" } },
      dens: { drums: 0, bass: 1, piano: 1, gtr: 0, uke: 0, str: 0, harp: 0, bell: 0, pad: 0 }, simple: ["bass", "piano"], std: ["drums", "bass", "piano", "str"],
      ex: { bright: ["bell", "harp", "pad"], calm: ["pad", "harp", "bell"], emo: ["harp", "pad", "bell"], power: ["pad", "bell", "harp"] }, col: [0, 1, 2], gap: 30, ap: "dia", brk: false },
    { id: "rock", name: "ロック", icon: "&#x1F918;", meters: ["4", "3", "c"], lead: "gtr",
      pats: { "4": { drums: "pop8", bass: "popBass8", piano: "pianoBlock", gtr: "beat16", uke: "pop8", str: "stringsHalf", harp: "harpArp", bell: "bellPing", pad: "organHold" },
        "3": { drums: "waltzDrums", bass: "waltzBass", piano: "pianoBlock", gtr: "waltz", uke: "waltz", str: "stringsHalf", harp: "harpArp", bell: "bellPing", pad: "organHold" },
        c: { drums: "drums68", bass: "bassRoot5", piano: "sixEightPiano", gtr: "cddu", uke: "cddu", str: "stringsHalf", harp: "harpFlow", bell: "bellPing", pad: "organHold" } },
      dens: { drums: 2, bass: 1, piano: 1, gtr: 2, uke: 1, str: 1, harp: 0, bell: 0, pad: 1 }, simple: ["drums", "bass", "gtr"], std: ["drums", "bass", "gtr", "piano"],
      ex: { bright: ["str", "pad"], calm: ["pad", "str"], emo: ["str", "pad"], power: ["pad", "str"] }, col: [0, 0, 0], gap: 120, ap: "chro", brk: true },
    { id: "b68", name: "6/8・12/8 のバラード", icon: "&#x1F30A;", meters: ["c"], lead: "piano",
      pats: { c: { drums: "drums68", bass: "bassRoot5", piano: "sixEightPiano", gtr: "carp", uke: "c8", str: "stringsLong", harp: "harpFlow", bell: "bellObb", pad: "padSwell" } },
      dens: { drums: 1, bass: 1, piano: 1, gtr: 0, uke: 0, str: 0, harp: 0, bell: 0, pad: 0 }, simple: ["bass", "piano"], std: ["drums", "bass", "piano", "gtr"],
      ex: { bright: ["bell", "harp", "str"], calm: ["harp", "pad", "str"], emo: ["str", "harp", "pad"], power: ["str", "pad", "bell"] }, col: [0, 1, 2], gap: 40, ap: "dia", brk: false },
    { id: "gospel", name: "ゴスペル・ソウル", icon: "&#x1F64C;", meters: ["4", "3", "c"], lead: "piano",
      pats: { "4": { drums: "ballad", bass: "bassRoot5", piano: "balladPiano", gtr: "arpStrum", uke: "folk", str: "stringsLong", harp: "harpArp", bell: "bellPing", pad: "organHold" },
        "3": { drums: "brush", bass: "waltzBass", piano: "jazzWaltzComp", gtr: "waltzB", uke: "waltz", str: "stringsLong", harp: "harpArp", bell: "bellPing", pad: "organHold" },
        c: { drums: "drums68", bass: "bassRoot5", piano: "sixEightPiano", gtr: "carpP", uke: "c8", str: "stringsLong", harp: "harpFlow", bell: "bellPing", pad: "organHold" } },
      dens: { drums: 1, bass: 1, piano: 1, gtr: 0, uke: 0, str: 0, harp: 0, bell: 0, pad: 0 }, simple: ["bass", "piano"], std: ["drums", "bass", "piano", "pad"],
      ex: { bright: ["str", "bell"], calm: ["str", "harp"], emo: ["str", "harp"], power: ["str", "bell"] }, col: [1, 1, 2], gap: 40, ap: "chro", brk: true }
  ];
  var MOODS = [["bright", "明るい"], ["calm", "おだやか"], ["emo", "切ない"], ["power", "力強い"]];
  var CXS = [[0, "シンプル"], [1, "ふつう"], [2, "こまかい"]];
  var LEADS = [["auto", "おまかせ"], ["melody", "メロディ"], ["piano", "ピアノ"], ["gtr", "ギター"], ["uke", "ウクレレ"], ["str", "ストリングス"]];
  var ARCS = [["flat", "一定"], ["std", "標準"], ["build", "だんだん"], ["big", "大きく"]];
  var MLS = [["off", "OFF", "いままでと同じ編曲"], ["nat", "自然", "歌を尊重して控えめに"], ["act", "積極的", "歌の隙間に応答を増やす"]]; // §353 A69 歌メロ連動の強さ
  // §354 A70: 🎶 応答と勢い（歌メロ連動が 自然・積極的 のときだけ・初期値 0 ＝ A69 のまま）
  var MXS = [[0, "A69 のまま", "歌に重なる飾りを外す（v3.16 と同じ）"], [1, "&#x1F3B6; 再配置とサビの勢い", "外した飾りを歌の休符へ・余白を残す・サビはドラム・ベース・のばす和音を強く"]];
  // §354 A70: セクションの役割。nat／act ＝ [応答する休符の長さ（拍）以上, 1 つの休符の音の数まで]・vel ＝ 応答の強さ（自然は −0.04）・shape ＝ 音の並び（−1 下がる・1 上がる・0 交互）
  //   ord ＝ 応答する楽器の順（そのセクションで鳴っているもの）・hot ＝ サビ（1）・ラストサビ（2）＝ 勢いを足す
  var ROLES = {
    A: { name: "Aメロ", what: "歌を支える（応答は少なく・やわらかく）", nat: [2, 2], act: [1, 2], vel: 0.5, shape: -1, ord: ["harp", "piano", "bell"], hot: 0 },
    B: { name: "Bメロ", what: "応答で次へ上がっていく", nat: [2, 2], act: [1, 3], vel: 0.55, shape: 1, ord: ["harp", "bell", "piano"], hot: 0 },
    chorus: { name: "サビ", what: "短い応答・ドラム・ベース・のばす和音を強く", nat: [1, 2], act: [1, 3], vel: 0.62, shape: 0, ord: ["bell", "harp", "piano"], hot: 1 },
    last: { name: "ラストサビ", what: "応答がいちばん多い・いちばん強く", nat: [1, 3], act: [1, 4], vel: 0.66, shape: 0, ord: ["bell", "harp", "piano"], hot: 2 },
    other: { name: "そのほか（間奏・ブリッジなど）", what: "控えめ", nat: [2, 2], act: [1, 2], vel: 0.52, shape: -1, ord: ["harp", "bell", "piano"], hot: 0 }
  };
  var NO_ANS = ["intro", "outro", "drop"]; // 歌の前後・落ちサビは応答しない
  // サビで歌が密集しているときの強さ（[サビ, ラストサビ] の倍率・リズムと音の高さは変えない）
  var HOT_SV = { drums: [1.06, 1.1], bass: [1.08, 1.12], piano: [1.06, 1.1], str: [1.1, 1.15], pad: [1.1, 1.15] };
  function roleOf(ty) { return has(NO_ANS, ty) ? null : (ROLES[ty] || ROLES.other); }
  var PLANS = [["simple", "シンプル", "少ない楽器で歌を支える"], ["std", "スタンダード", "スタイルの標準のバンド"], ["rich", "リッチ", "ストリングス・飾りを足す"]];
  // §349 A67: セクションの段階（0 ＝ 静か … 4 ＝ いちばん盛り上がる）。盛り上がりの曲線 × セクションの型。「だんだん」は 2 回目から 1 段上
  var LV = {
    std: { intro: 0, A: 1, B: 2, chorus: 3, inter: 2, solo: 2, bridge: 1, drop: 1, last: 4, outro: 0 },
    build: { intro: 0, A: 1, B: 2, chorus: 3, inter: 2, solo: 3, bridge: 2, drop: 2, last: 4, outro: 1 },
    flat: { intro: 1, A: 2, B: 2, chorus: 2, inter: 2, solo: 2, bridge: 2, drop: 2, last: 2, outro: 1 },
    big: { intro: 1, A: 1, B: 2, chorus: 4, inter: 3, solo: 3, bridge: 1, drop: 0, last: 4, outro: 1 }
  };
  var SVL = [0.85, 0.92, 1, 1.1, 1.18], STRUMS = ["gtr", "uke"];
  function style(id) { var i; for (i = 0; i < STYLES.length; i++) { if (STYLES[i].id === id) { return STYLES[i]; } } return null; }
  function lbl(list, id) { var i; for (i = 0; i < list.length; i++) { if (list[i][0] === id) { return list[i][1]; } } return ""; }
  function inList(list, id) { return list.some(function (x) { return x[0] === id; }); }

  // ---------- 選択（曲に覚える p.ext.band.arr）----------
  function defSet() { var u = {}; PIDS.forEach(function (id) { u[id] = true; }); return { v: 1, style: "pop", mood: "bright", cx: 1, lead: "auto", arc: "std", use: u, plan: "std", dev: true, seed: 1, ml: "off", mt: "", mx: 0 }; } // §353 A69: ml ＝ 歌メロ連動（初期値 OFF）・mt ＝ 主旋律のトラック（"" ＝ 自動）・§354 A70: mx ＝ 🎶 応答と勢い（初期値 0）
  function cleanSet(o) {
    var s = defSet();
    if (!o || typeof o !== "object") { return s; }
    if (style(o.style)) { s.style = o.style; }
    if (inList(MOODS, o.mood)) { s.mood = o.mood; }
    s.cx = Math.round(clampN(o.cx, 0, 2, 1));
    if (inList(LEADS, o.lead)) { s.lead = o.lead; }
    if (inList(ARCS, o.arc)) { s.arc = o.arc; }
    if (o.use && typeof o.use === "object") { PIDS.forEach(function (id) { if (o.use[id] !== undefined) { s.use[id] = !!o.use[id]; } }); }
    if (inList(PLANS, o.plan)) { s.plan = o.plan; }
    s.dev = o.dev === undefined ? true : !!o.dev;
    s.seed = Math.max(1, Math.round(clampN(o.seed, 1, 99999, 1)));
    if (inList(MLS, o.ml)) { s.ml = o.ml; }
    if (typeof o.mt === "string" && /^[A-Za-z0-9_:-]{1,40}$/.test(o.mt)) { s.mt = o.mt; }
    s.mx = o.mx === 1 ? 1 : 0; // §354 A70
    if (o.fx && typeof o.fx === "object") { var fx = cleanFx(o.fx); if (fx) { s.fx = fx; } } // §354 A71: お気に入りの手直し
    return s;
  }
  // §354 A71: お気に入りの手直し fx ＝ { parts: { 楽器: { on, pat, dens, snd } }, secT: { セクションの型: { sv, p: { 楽器: { d, pat, sv } } } }, gv }（決まったキー・数・文字だけ）
  var FX_TYPES = ["intro", "A", "B", "chorus", "inter", "solo", "bridge", "drop", "last", "outro"];
  var TY_NAME = { intro: "イントロ", A: "Aメロ", B: "Bメロ", chorus: "サビ", inter: "間奏", solo: "ソロ", bridge: "ブリッジ", drop: "落ちサビ", last: "ラストサビ", outro: "アウトロ" };
  function fxPat(v) { return typeof v === "string" && /^((my:)?[A-Za-z0-9_-]{1,40})?$/.test(v) ? v : null; }
  function cleanFx(o) {
    var out = {}, k, n = 0;
    if (o.parts && typeof o.parts === "object") {
      PIDS.forEach(function (id) {
        var q = o.parts[id], w = {}, c = 0, pt;
        if (!q || typeof q !== "object") { return; }
        if (typeof q.on === "boolean") { w.on = q.on; c++; }
        if ((pt = fxPat(q.pat)) !== null) { w.pat = pt; c++; }
        if (q.dens !== undefined && q.dens !== null && isFinite(Number(q.dens))) { w.dens = Math.round(clampN(q.dens, 0, 2, 1)); c++; }
        if (typeof q.snd === "string" && /^xm-[a-z0-9]{1,24}$/.test(q.snd)) { w.snd = q.snd; c++; }
        if (c) { (out.parts = out.parts || {})[id] = w; n++; }
      });
    }
    if (o.secT && typeof o.secT === "object") {
      FX_TYPES.forEach(function (ty) {
        var q = o.secT[ty], w = { p: {} }, c = 0;
        if (!q || typeof q !== "object") { return; }
        if (q.sv !== undefined && q.sv !== null && isFinite(Number(q.sv))) { w.sv = r3(clampN(q.sv, 0.5, 1.5, 1)); c++; }
        if (q.p && typeof q.p === "object") {
          PIDS.forEach(function (id) {
            var e = q.p[id]; if (!e || typeof e !== "object") { return; }
            w.p[id] = { d: e.d === null || e.d === undefined ? null : Math.round(clampN(e.d, -1, 2, 1)), pat: fxPat(e.pat) || "", sv: e.sv === null || e.sv === undefined ? null : r3(clampN(e.sv, 0.5, 1.5, 1)) }; c++;
          });
        }
        if (c) { (out.secT = out.secT || {})[ty] = w; n++; }
      });
    }
    k = Math.round(Number(o.gv)); if (k >= 1 && k <= 100) { out.gv = k; n++; }
    return n ? out : null;
  }

  // ---------- 曲を見る ----------
  // 曲の拍子の種類（途中で変わる曲は全部）
  function meterClasses(p) { var M = DM(), L = p.tempo && p.tempo.meters && p.tempo.meters.length ? p.tempo.meters : [M.meterAt(p, 0)], out = []; L.forEach(function (m) { var c = mcls(m); if (!has(out, c)) { out.push(c); } }); return out; }
  // 主旋律（バンド・伴奏・つなぎで作ったものでない、ドラムでない MIDI のトラックの音符）→ { lo, hi, n } | null
  function melodyOf(p) {
    var M = DM(), lo = 127, hi = 0, n = 0;
    p.tracks.forEach(function (t) {
      if (t.kind !== "midi" || M.isDrum(t) || M.isAudio(t) || (t.ext && (t.ext.band || t.ext.linkTrack || t.ext.harm))) { return; }
      t.clips.forEach(function (c) { if (c.type !== "midi" || (c.ext && (c.ext.xgen || c.ext.band))) { return; } c.notes.forEach(function (q) { lo = Math.min(lo, q[2]); hi = Math.max(hi, q[2]); n++; }); });
    });
    return n ? { lo: lo, hi: hi, n: n } : null;
  }
  // ---------- §353 A69: 主旋律（1 つのトラック）の時間の解析 ----------
  // 主旋律の候補になるトラック（melodyOf と同じ除外: ドラム・音声・🎸 のバンド・つなぎ・ハモリ・伴奏やバンドで作ったクリップ）
  function melSkip(t) { var M = DM(); return t.kind !== "midi" || M.isDrum(t) || M.isAudio(t) || !!(t.ext && (t.ext.band || t.ext.linkTrack || t.ext.harm)); }
  // トラックの音符を曲の時刻で [はじまり, 終わり, 高さ]（再生の noteEvents と同じ: offset を引く・クリップの終わりで切る）
  function melNotes(t) {
    var out = [];
    t.clips.forEach(function (c) {
      if (c.type !== "midi" || (c.ext && (c.ext.xgen || c.ext.band))) { return; }
      var ce = c.start + c.len;
      c.notes.forEach(function (n) { var rel = n[0] - (c.offset || 0); if (rel < 0 || rel >= c.len) { return; } var a = c.start + rel; out.push([a, n[1] > 0 ? Math.min(a + n[1], ce) : a, n[2]]); });
    });
    return out.sort(function (x, y) { return x[0] - y[0] || x[2] - y[2]; });
  }
  function melodyTracks(p) {
    var out = [];
    p.tracks.forEach(function (t, ti) {
      if (melSkip(t)) { return; }
      var ns = melNotes(t); if (!ns.length) { return; }
      var ps = ns.map(function (n) { return n[2]; }).sort(function (a, b) { return a - b; });
      out.push({ id: t.id, name: t.name, n: ns.length, lo: ps[0], hi: ps[ps.length - 1], med: ps[Math.floor(ps.length / 2)], ti: ti });
    });
    return out;
  }
  // 主旋律を 1 つ選ぶ（mt ＝ 選んだトラック・無ければ自動）→ { id, name, auto, n（候補の数）, lo, hi, med } | null。複数のトラックを混ぜない
  var MEL_NAME = /メロ|歌|ボーカル|ヴォーカル|melody|vocal|lead/i;
  function melodyPick(p, mt) {
    var L = melodyTracks(p), pick = null;
    if (!L.length) { return null; }
    if (mt) { pick = L.filter(function (z) { return z.id === mt; })[0] || null; }
    var auto = !pick;
    if (!pick) { var nm = L.filter(function (z) { return MEL_NAME.test(z.name || ""); }); pick = (nm.length ? nm : L).slice().sort(function (a, b) { return b.med - a.med || a.ti - b.ti; })[0]; }
    var o = copy(pick); o.auto = auto; o.n = L.length; return o;
  }
  // 時間の解析 → { id, notes, on（発音）, busy（鳴っている区間 ＝ 重なり・つながる音はまとめる）, gaps（休符）, lo, hi, med, beat, long, end, secs }
  function melodyMap(p, tid) {
    var M = DM(), t = null, i;
    for (i = 0; i < p.tracks.length; i++) { if (p.tracks[i].id === tid) { t = p.tracks[i]; } }
    if (!t || melSkip(t)) { return null; }
    var ns = melNotes(t); if (!ns.length) { return null; }
    var busy = [], on = [], lo = 127, hi = 0, long = 0;
    ns.forEach(function (n) {
      var l = busy[busy.length - 1]; if (l && n[0] <= l[1]) { l[1] = Math.max(l[1], n[1]); } else { busy.push([n[0], n[1]]); }
      if (on.indexOf(n[0]) < 0) { on.push(n[0]); }
      lo = Math.min(lo, n[2]); hi = Math.max(hi, n[2]);
      if (n[1] - n[0] >= unitOf(M.meterAt(p, n[0]))) { long++; }
    });
    var end = Math.max(M.songEndTick(p), busy[busy.length - 1][1]), gaps = [], cur = 0;
    busy.forEach(function (z) { if (z[0] > cur) { gaps.push([cur, z[0]]); } cur = Math.max(cur, z[1]); });
    if (end > cur) { gaps.push([cur, end]); }
    var ps = ns.map(function (n) { return n[2]; }).sort(function (a, b) { return a - b; });
    var L = M.sectionsOf(p), parts = L.length ? L.map(function (z) { return { id: z.id, name: z.name, tick: z.tick, len: z.len }; }) : [{ id: "", name: "曲全体", tick: 0, len: end }];
    var secs = parts.map(function (z) {
      var a = z.tick, b = z.tick + z.len, u = unitOf(M.meterAt(p, a)), n = 0, cov = 0, slo = 127, shi = 0;
      on.forEach(function (x) { if (x >= a && x < b) { n++; } });
      busy.forEach(function (q) { cov += Math.max(0, Math.min(b, q[1]) - Math.max(a, q[0])); });
      ns.forEach(function (q) { if (q[0] >= a && q[0] < b) { slo = Math.min(slo, q[2]); shi = Math.max(shi, q[2]); } });
      var dens = Math.round(n / Math.max(1, z.len / u) * 100) / 100, cover = Math.round(cov / Math.max(1, z.len) * 100) / 100;
      return { id: z.id, name: z.name, tick: a, len: z.len, beat: u, dens: dens, cover: cover, lo: n ? slo : null, hi: n ? shi : null, busy: dens >= 1 && cover >= 0.6 };
    });
    return { id: t.id, name: t.name, notes: ns, on: on, busy: busy, gaps: gaps, lo: lo, hi: hi, med: ps[Math.floor(ps.length / 2)], beat: unitOf(M.meterAt(p, 0)), long: long, end: end, secs: secs };
  }
  function strumKind(pat) { var P = PL(); return P && P.patOf ? P.patOf(pat)[2] : "s"; } // "s" ストローク・"a" アルペジオ

  // ---------- 組む（A65）→ { ok, why, cfg, parts, extras, roles, lead, desc } ----------
  function design(p, setIn) {
    var M = DM(), Bn = BD(), XX = X();
    if (!M || !Bn || !XX) { return { ok: false, why: "必要なファイル（🎄・🎸）を読みこめていません" }; }
    var s = cleanSet(setIn), S = style(s.style), cls = meterClasses(p), m0 = M.meterAt(p, 0);
    var bad = cls.filter(function (c) { return !has(S.meters, c); });
    if (bad.length) { return { ok: false, why: S.name + "は " + (has(S.meters, "c") && S.meters.length === 1 ? "6/8・12/8" : S.meters.map(function (c) { return c === "c" ? "6/8・12/8" : (c === "3" ? "3/4" : "4/4"); }).join("・")) + " の曲で使えます（この曲は " + m0.num + "/" + m0.den + "）" }; }
    var k0 = mcls(m0), pats = S.pats[k0], mel = melodyOf(p);
    var lead = s.lead === "auto" || (s.lead === "melody" && !mel) ? S.lead : s.lead;
    var want = (s.plan === "simple" ? S.simple : S.std).slice();
    if (lead !== "melody" && s.use[lead] && !has(want, lead)) { want.push(lead); }
    want = want.filter(function (id) { return s.use[id]; });
    var extras = [];
    if (s.plan === "rich") { (S.ex[s.mood] || []).forEach(function (id) { if (extras.length < 2 && s.use[id] && !has(want, id) && pats[id]) { extras.push(id); } }); }
    var on = want.concat(extras);
    if (!on.length) { return { ok: false, why: "参加する楽器を 1 つ以上選んでください" }; }
    // §349 A67: セクションの段階。ラストサビ（段階 4）があれば、そこだけの楽器を 1 つ（雰囲気の順・トラックに余裕があるとき ＝ バンド ＋ つなぎ 2 本が 16 本以内）
    var Ls = s.dev ? M.sectionsOf(p) : [], lvs = secLevels(Ls, s.arc), lastOnly = "";
    if (lvs.some(function (z) { return z.lv >= 4; })) {
      var newN = on.filter(function (id) { return !Bn.bandTrack(p, id); }).length, cand = (S.ex[s.mood] || []).filter(function (id) { return s.use[id] && !has(on, id) && pats[id]; })[0];
      if (cand && p.tracks.length + newN + (Bn.bandTrack(p, cand) ? 0 : 1) + 2 <= M.MAX_TRACKS) { lastOnly = cand; on.push(cand); }
    }
    var cfg = Bn.defCfg(), roles = {};
    cfg.seed = s.seed; cfg.secs = {}; cfg.fill = has(on, "drums");
    PIDS.forEach(function (id) { var q = cfg.parts[id]; if (!q) { return; } q.on = has(on, id); q.pat = pats[id] || ""; q.dens = S.dens[id] !== undefined ? S.dens[id] : 1; });
    // 複雑さ・雰囲気（密度は 0〜2）
    function dn(id, d) { var q = cfg.parts[id]; q.dens = Math.max(0, Math.min(2, q.dens + d)); }
    if (s.cx === 0) { ["drums", "piano", "gtr", "uke", "harp", "bell"].forEach(function (id) { if (id !== lead) { dn(id, -1); } }); }
    if (s.cx === 2) { ["drums", "piano", "gtr", "harp", "bell"].forEach(function (id) { dn(id, 1); }); }
    if (s.mood === "calm") { dn("drums", -1); }
    if (s.mood === "power") { dn("drums", 1); dn("gtr", 1); }
    if (cfg.parts[lead] && cfg.parts[lead].on && lead !== "drums" && lead !== "bass") { dn(lead, 1); roles[lead] = "主役（密度を 1 段上）"; }
    // 役割分担（A66 の土台）: ギターが刻む ＝ ピアノは長い和音・ピアノが主役（分散和音）＝ ギターは拍の頭だけ・ギターとウクレレ ＝ 主役でないほうは拍の頭だけ
    var G = cfg.parts.gtr, U = cfg.parts.uke, Pn = cfg.parts.piano;
    if (G.on && U.on) { var sub = lead === "uke" ? G : U; sub.dens = 0; roles[lead === "uke" ? "gtr" : "uke"] = "拍の頭だけ（" + (lead === "uke" ? "ウクレレ" : "ギター") + "と重ねない）"; }
    var strumBusy = (G.on && G.dens >= 1 && strumKind(G.pat) === "s") || (U.on && U.dens >= 1 && strumKind(U.pat) === "s" && !G.on);
    var longRole = false;
    if (Pn.on && lead !== "piano" && strumBusy) { Pn.pat = LONG_OF[k0]; Pn.dens = 0; longRole = true; roles.piano = "長い和音（" + (G.on ? "ギター" : "ウクレレ") + "が刻む）"; }
    else if (Pn.on && lead === "piano") { if (G.on) { G.dens = 0; roles.gtr = "拍の頭だけ（ピアノが主役）"; } if (U.on) { U.dens = 0; roles.uke = "拍の頭だけ（ピアノが主役）"; } }
    // 楽器ごとの規則の記録（クリップの xgen.ar／band.ar に入る）
    cfg.ar = {};
    on.forEach(function (id) { cfg.ar[id] = { st: S.id, cx: s.cx }; });
    if (longRole && cfg.ar.piano) { cfg.ar.piano.lg = 1; } // v3.14: 長い和音の役割（6/8・12/8 のパターンは付点 4 分ごとに鳴るので、post でまとめる）
    // §349 A66: 楽器どうしの規則
    var col = S.col[s.cx] || 0;
    if (cfg.ar.bass && has(on, "drums")) { cfg.ar.bass.kb = 1; cfg.ar.bass.gp = S.gap; if (s.cx >= 1) { cfg.ar.bass.ap = S.ap; } roles.bass = (roles.bass && roles.bass !== "伴奏" ? roles.bass + "・" : "") + "キックにそろえる" + (s.cx >= 1 ? "・コードの前に経過音" : ""); }
    if (col) { ["piano", "str", "pad", "harp", "bell"].forEach(function (id) { if (cfg.ar[id]) { cfg.ar[id].col = col; } }); }
    if (k0 === "c" && cls.length === 1 && has(cls, "c")) { on.forEach(function (id) { cfg.ar[id].tw = 1; }); } // 12/8 のまとまり（6/8 の曲では、小節の後半はない ＝ 何もしない）
    if (cfg.ar.bell) { cfg.ar.bell.gap = 1; if (mel) { cfg.ar.bell.mr = [mel.lo, mel.hi]; } }
    if (lead === "melody" && mel) { ["piano", "str", "pad"].forEach(function (id) { if (cfg.ar[id]) { cfg.ar[id].rs = Math.max(-12, Math.min(0, mel.lo - 2 - 66)); } }); } // 和音をメロディの下へ
    if (lastOnly) { roles[lastOnly] = "ラストサビだけ（盛り上がり）"; }
    PIDS.forEach(function (id) { if (!roles[id] && cfg.parts[id] && cfg.parts[id].on) { roles[id] = has(extras, id) ? "飾り・ハーモニー（" + lbl(MOODS, s.mood) + "）" : "伴奏"; } });
    // §349 A67: 曲全体の展開（A42 のセクションの表 ＋ 境目ごとのつなぎ）
    var outline = develop(p, cfg, s, S, lvs, on, lead, lastOnly, k0);
    var mk = s.ml !== "off" ? melodyPick(p, s.mt) : null, mm = mk ? melodyMap(p, mk.id) : null; // §353 A69: 歌メロ連動（主旋律の MIDI が無い ＝ OFF と同じ）
    if (mm) { melAdjust(cfg, s, mm, on, k0, roles, lead); }
    if (s.fx) { applyFx(p, cfg, s.fx, roles); on = PIDS.filter(function (id) { return cfg.parts[id] && cfg.parts[id].on; }); } // §354 A71: お気に入りの手直し（この曲のセクションの型へ）
    cfg.arr = s;
    var tracksNow = p.tracks.length, newT = on.filter(function (id) { return !Bn.bandTrack(p, id); }).length;
    return { ok: true, cfg: cfg, set: s, style: S, parts: on, extras: extras, lastOnly: lastOnly, roles: roles, lead: lead, tracks: tracksNow + newT, desc: descOf(s, S, on, extras, lead), outline: outline, mel: mm ? { id: mm.id, name: mm.name, auto: mk.auto, n: mk.n, secs: mm.secs.map(function (z) { return { name: z.name, busy: z.busy }; }) } : null };
  }
  // §353 A69: 歌メロに合わせる（ベースとドラムは変えない）。密集のセクション ＝ ギター・ウクレレを 1 段少なく・ピアノは長い和音・ストリングスは長い音・ハープは密度 0
  //   飾り（ベル・ハープ）＝ 歌が鳴っている所の音を外す（post）・応答（rp）＝ 休符に短いフレーズ（自然 ＝ ベル／ハープ・積極的 ＝ ベル → ハープ → ピアノ）
  function melAdjust(cfg, s, mm, on, k0, roles, lead) {
    var act = s.ml === "act", mx = s.mx === 1, XX = X();
    function tyOf(z) { return z.id ? XX.secTypeOfName(z.name) : ""; }
    mm.secs.forEach(function (z) {
      if (!z.busy) { return; }
      var sc = null, ro = mx && z.id ? roleOf(tyOf(z)) : null, hot = ro ? ro.hot : 0; // §354 A70: 勢いはセクションの表に入れる（セクションの無い曲は A69 のまま）
      if (z.id) { sc = cfg.secs[z.id] || (cfg.secs[z.id] = { sv: 1, p: {} }); }
      on.forEach(function (id) {
        var base = cfg.parts[id], q = sc ? (sc.p[id] || null) : null;
        if (q && q.d === -1) { return; }
        function Q() { if (!sc) { return null; } return q || (q = sc.p[id] = { d: null, pat: "", sv: null }); }
        var cur = q && q.d !== null && q.d >= 0 ? q.d : base.dens, pat = q && q.pat ? q.pat : base.pat;
        function setD(d) { if (sc) { Q().d = d; } else { base.dens = d; } }
        function setP(pt) { if (sc) { Q().pat = pt; } else { base.pat = pt; } }
        if (hot && HOT_SV[id]) { var w = Q(); w.sv = r3((w.sv !== null && w.sv !== undefined ? w.sv : 1) * HOT_SV[id][hot - 1]); } // §354 A70: サビの勢い（強さだけ）
        if (has(STRUMS, id) && cur >= 1) { if (!hot) { setD(cur - 1); } } // §354 A70: サビのギター・ウクレレは刻みを減らさない（リズムで勢いを保つ）
        else if (id === "piano" && s.lead !== "piano" && !(hot && lead === "piano") && !(LONG.indexOf(pat) >= 0 && cur === 0)) { setP(LONG_OF[k0]); setD(0); if (sc) { var x = Q(); x.x = x.x || {}; x.x.lg = 1; } else if (cfg.ar.piano) { cfg.ar.piano.lg = 1; } }
        else if (id === "str") { if (pat === "stringsHalf") { setP("stringsLong"); } if (q && q.x && q.x.rg === "high") { delete q.x.rg; if (!Object.keys(q.x).length) { delete q.x; } } } // 計測: サビのストリングスを高くすると歌の高さに重なる（A67 の rg high を、密集のセクションだけ外す）
        else if (id === "harp" && cur >= 1) { setD(0); }
      });
    });
    var dec = ["bell", "harp"].filter(function (id) { return cfg.ar[id]; });
    dec.forEach(function (id) { cfg.ar[id].ml = 1; cfg.ar[id].mt = mm.id; roles[id] = (roles[id] || "伴奏") + "・歌の隙間だけ"; });
    if (cfg.ar.bell) { cfg.ar.bell.mr = [mm.lo, mm.hi]; } // ベルは選んだ主旋律の上（A66 の規則）
    // 応答する楽器: セクションごとに 1 つ（そのセクションで鳴っている ベル → ハープ →（積極的）ピアノ）・セクションが無い曲は曲全体で 1 つ
    var order = dec.concat(act && cfg.ar.piano ? ["piano"] : []), lv = act ? 2 : 1, used = {};
    function onIn(sc, id) { var q = sc && sc.p[id]; return !(q && q.d === -1); }
    // §354 A70: 🎶 ＝ セクションの役割の順（自然でもピアノが応答できる）
    function ordOf(z) { var ro = roleOf(tyOf(z)); return !ro ? [] : ro.ord.filter(function (id) { return !!cfg.ar[id]; }); }
    var L = mm.secs.filter(function (z) { return !!z.id; });
    if (!L.length) { var o0 = mx ? ROLES.other.ord.filter(function (id) { return !!cfg.ar[id]; })[0] : order[0]; if (o0) { cfg.ar[o0].rp = lv; cfg.ar[o0].mt = mm.id; if (mx) { cfg.ar[o0].mx = 1; } used[o0] = 1; } }
    L.forEach(function (z) {
      var sc = cfg.secs[z.id] || (cfg.secs[z.id] = { sv: 1, p: {} }), rp = (mx ? ordOf(z) : order).filter(function (id) { return onIn(sc, id); })[0];
      if (!rp) { return; }
      var q = sc.p[rp] || (sc.p[rp] = { d: null, pat: "", sv: null }); q.x = q.x || {}; q.x.rp = lv; q.x.mt = mm.id; if (mx) { q.x.mx = 1; } used[rp] = 1;
    });
    Object.keys(used).forEach(function (id) { roles[id] = (roles[id] || "伴奏") + "・歌の休符で応答"; });
  }
  // §354 A71: お気に入りの手直しを、この曲の設定に重ねる（楽器 ＝ 全体・セクション ＝ 同じ型のセクションすべて・A67／A69／A70 の規則 x はそのまま）
  function applyFx(p, cfg, fx, roles) {
    var M = DM(), XX = X();
    if (fx.parts) { Object.keys(fx.parts).forEach(function (id) { var q = cfg.parts[id], w = fx.parts[id]; if (!q) { return; } if (w.on !== undefined) { q.on = w.on; } if (w.pat !== undefined) { q.pat = w.pat; } if (w.dens !== undefined) { q.dens = w.dens; } if (w.snd) { q.snd = w.snd; } if (q.on) { roles[id] = (roles[id] || "伴奏") + "・⭐ お気に入りの手直し"; } }); }
    if (fx.secT) {
      M.sectionsOf(p).forEach(function (z) {
        var w = fx.secT[XX.secTypeOfName(z.name)]; if (!w) { return; }
        var sc = cfg.secs[z.id] || (cfg.secs[z.id] = { sv: 1, p: {} });
        if (w.sv !== undefined) { sc.sv = w.sv; }
        Object.keys(w.p || {}).forEach(function (id) { var cur = sc.p[id], e = w.p[id], nw = { d: e.d, pat: e.pat, sv: e.sv }; if (cur && cur.x) { nw.x = cur.x; } sc.p[id] = nw; });
      });
    }
  }
  // §354 A71: この曲の 🎸 の設定（p.ext.band）と、いまの 🪄 の設定で作った設定の差 → お気に入りの手直し（無ければ null）
  function sameSet(a, b) { var x = copy(a), y = copy(b); delete x.fx; delete y.fx; x.mt = ""; y.mt = ""; return JSON.stringify(x) === JSON.stringify(y); }
  function fxOf(p, s) {
    var M = DM(), XX = X(), Bn = BD(), fx = {}, sv = p.ext && p.ext.band, gv = XX.songGroove ? XX.songGroove(p) : 0;
    if (gv > 0 && M.meterAt(p, 0).den === 4) { fx.gv = gv; }
    if (sv && sv.arr && sameSet(cleanSet(sv.arr), s)) {
      var s0 = copy(s); delete s0.fx;
      var d = design(p, s0);
      if (d.ok) {
        var A = Bn.cleanCfg(sv), B = Bn.cleanCfg(d.cfg), seen = {};
        PIDS.forEach(function (id) {
          var a = A.parts[id], b = B.parts[id], w = {}, c = 0;
          if (!a || !b) { return; }
          if (a.on !== b.on) { w.on = a.on; c++; }
          if (a.pat !== b.pat) { w.pat = a.pat; c++; }
          if (a.dens !== b.dens) { w.dens = a.dens; c++; }
          if (a.snd && a.snd !== b.snd) { w.snd = a.snd; c++; }
          if (c) { (fx.parts = fx.parts || {})[id] = w; }
        });
        M.sectionsOf(p).forEach(function (z) {
          var ty = XX.secTypeOfName(z.name); if (seen[ty]) { return; } seen[ty] = 1; // 同じ型は最初のセクションで代表
          var a = A.secs[z.id] || { sv: 1, p: {} }, b = B.secs[z.id] || { sv: 1, p: {} }, w = { p: {} }, c = 0;
          if (a.sv !== b.sv) { w.sv = a.sv; c++; }
          PIDS.forEach(function (id) {
            var ea = a.p[id] || { d: null, pat: "", sv: null }, eb = b.p[id] || { d: null, pat: "", sv: null };
            if (ea.d !== eb.d || ea.pat !== eb.pat || ea.sv !== eb.sv) { w.p[id] = { d: ea.d, pat: ea.pat, sv: ea.sv }; c++; }
          });
          if (c) { (fx.secT = fx.secT || {})[ty] = w; }
        });
      }
    }
    return cleanFx(fx);
  }
  function secLevels(L, arc) {
    var XX = X(), occ = {}, T = LV[arc] || LV.std;
    return L.map(function (sec) { var ty = XX.secTypeOfName(sec.name), n = occ[ty] = (occ[ty] || 0) + 1, lv = T[ty] === undefined ? 2 : T[ty]; if (arc === "build" && n > 1) { lv = Math.min(4, lv + 1); } return { sec: sec, ty: ty, lv: lv }; });
  }
  // §349 A67: セクションの表を組む（楽器の出入り・密度・強さ・音域・ブレイク・アウトロの終わり）・境目のつなぎ → 画面の一覧
  function develop(p, cfg, s, S, lvs, on, lead, lastOnly, k0) {
    var XX = X(), out = [];
    if (!lvs.length) { return out; }
    var longP = cfg.parts.piano.pat === LONG_OF[k0] && cfg.parts.piano.dens === 0, HARM = ["piano", "pad", "harp"]; // ピアノの長い和音（ギターが刻む）は役割なのでセクションで変えない
    var hasArp = !!XX.pat("arpPiano"), quiet = has(["piano", "gtr", "uke", "str", "harp", "pad"], lead) && has(on, lead) ? lead : ["piano", "gtr", "uke", "harp", "pad", "str"].filter(function (id) { return has(on, id); })[0];
    lvs.forEach(function (z, i) {
      var nx = lvs[i + 1], o = { sv: SVL[z.lv], p: {} }, brk = !!(S.brk && s.arc !== "flat" && nx && (nx.ty === "chorus" || nx.ty === "last"));
      on.forEach(function (id) {
        var b = cfg.parts[id].dens, q = rule(id, z, b);
        if (!q || q.d !== -1) {
          var x = q && q.x ? q.x : {};
          if (brk && id !== "drums") { x.br = 1; } // サビの前のブレイク（ドラム以外を最後の 1 拍止める ＝ つなぎのフィルとベースだけ）
          if (z.ty === "outro" && has(STRUMS, id)) { x.end = 1; } // ギター・ウクレレは最後の小節の頭で 1 回
          if (Object.keys(x).length) { q = q || { d: null }; q.x = x; } // 「全体と同じ」の楽器にも印だけ
        }
        if (q) { o.p[id] = q; }
      });
      cfg.secs[z.sec.id] = o;
      out.push({ id: z.sec.id, name: z.sec.name, ty: z.ty, lv: z.lv, parts: on.filter(function (id) { return !(o.p[id] && o.p[id].d === -1); }), br: brk });
    });
    function rule(id, z, b) {
      var lv = z.lv, ty = z.ty;
      if (id === lastOnly && lv < 4) { return { d: -1 }; }
      if (ty === "drop") { return has(["drums", "bass", "gtr", "uke", "bell"], id) ? { d: -1 } : (id === "piano" ? { d: 0 } : null); }
      if (ty === "bridge") { // 対比: ドラムを軽く・ピアノの分散和音・ギターは休む（ピアノが無いときは拍の頭だけ）
        if (id === "drums") { return { d: 0, sv: 0.9, pat: S.id === "rock" && k0 === "4" ? "halfTime" : "" }; }
        if (id === "piano") { return { d: 1, pat: k0 === "c" ? "sixEightPiano" : (hasArp ? "arpPiano" : "") }; }
        if (has(STRUMS, id)) { return has(on, "piano") ? { d: -1 } : { d: 0 }; }
        if (id === "bell") { return { d: -1 }; }
        return null;
      }
      if (lv === 0) { return id === quiet ? { d: 0 } : (id === "pad" || id === "harp" ? { d: 0 } : { d: -1 }); }
      if (lv === 1) {
        if (id === "drums") { return { d: Math.max(0, b - 1), sv: 0.85 }; }
        if (id === "str") { return lead === "str" ? null : { d: -1 }; }
        if (id === "bell") { return { d: -1 }; }
        if (id === "harp") { return { d: 0 }; }
        if (has(HARM, id) && !(id === "piano" && longP) && b >= 1) { return { d: b - 1 }; } // A メロ: 和音の楽器を 1 段少なく
        return null;
      }
      if (lv === 2) { return id === "bell" ? { d: -1 } : null; }
      // 段階 3・4（サビ・ラストサビ）: リズムを増やす・ストリングスを上へ
      if (id === "drums") { return { d: lv >= 4 ? 2 : Math.min(2, b + 1), sv: lv >= 4 ? 1.15 : 1.1 }; }
      if (has(STRUMS, id) && b >= 1) { return { d: Math.min(2, b + 1) }; }
      if (id === "str") { return { d: null, x: { rg: "high" } }; }
      if (has(HARM, id) && !(id === "piano" && longP) && b < 2) { return { d: b + 1 }; } // サビ: 和音の楽器を 1 段多く
      return null;
    }
    // 境目ごとのつなぎ（A29 の linkPlan の設定）: サビ・ラストサビへ ＝ おすすめ（フィル・ベース・アクセント）・アウトロへ ＝ 軽いフィル・落ちサビへ ＝ なし
    if (cfg.fill) {
      cfg.links = {};
      lvs.forEach(function (z, i) {
        var nx = lvs[i + 1]; if (!nx) { return; }
        if (nx.ty === "drop") { cfg.links[z.sec.id] = { off: true }; return; }
        if (nx.ty === "outro") { cfg.links[z.sec.id] = { kinds: { drum: true, bass: false, chord: false, acc: false }, dens: 1, str: 1, seed: s.seed }; return; }
        var r = copy(XX.linkRecOpt(nx.sec)); r.seed = s.seed; cfg.links[z.sec.id] = r;
      });
    }
    return out;
  }
  function pname(id) { var Bn = BD(), i; for (i = 0; i < Bn.PARTS.length; i++) { if (Bn.PARTS[i].id === id) { return Bn.PARTS[i].name; } } return id; }
  function picon(id) { var Bn = BD(), i; for (i = 0; i < Bn.PARTS.length; i++) { if (Bn.PARTS[i].id === id) { return Bn.PARTS[i].icon; } } return ""; }
  function descOf(s, S, on, extras, lead) {
    var core = on.filter(function (id) { return !has(extras, id); }).map(pname).join("・");
    return S.name + "・" + lbl(PLANS, s.plan) + ": " + core + (extras.length ? " ＋ " + extras.map(pname).join("・") : "") + (lead && lead !== "melody" ? "（主役 " + pname(lead) + "）" : "（主役 メロディ）");
  }
  // 案 3 つ（設定だけ・音符は作らない ＝ 軽い）
  function proposals(p, setIn) {
    var s = cleanSet(setIn), out = [], i;
    for (i = 0; i < PLANS.length; i++) {
      var s2 = copy(s); s2.plan = PLANS[i][0];
      var d = design(p, s2);
      if (!d.ok) { return { ok: false, why: d.why, list: [] }; }
      out.push({ plan: PLANS[i][0], name: PLANS[i][1], ok: true, cfg: d.cfg, parts: d.parts, extras: d.extras, roles: d.roles, tracks: d.tracks, desc: d.desc, outline: d.outline });
    }
    return { ok: true, list: out };
  }
  // 見本・確定（A41 の UGBand.plan／apply をそのまま）
  function plan(p, setIn) { var d = design(p, setIn); if (!d.ok) { return d; } var r = BD().plan(p, d.cfg, { kind: "all" }, {}); r.design = d; return r; }
  function apply(p, setIn) { var d = design(p, setIn); if (!d.ok) { return d; } var r = BD().apply(p, d.cfg, { kind: "all" }, {}); r.design = d; return r; }

  // ---------- 生成の規則（🎄 の genPart から呼ばれる・A66 で中身を足す）----------
  // §349 A66: コードの色（和音の楽器だけ・曲のコードは変えない）。col: 1 ＝ 7th・2 ＝ 7th ＋ 9th（I・IV は add9）・3 ＝ 9th だけ（I・IV）
  var SEV = { I: "Imaj7", IV: "IVmaj7", ii: "ii7", iii: "iii7", vi: "vi7", V: "V7" }, ADD9 = { I: "Iadd9", IV: "IVadd9" };
  var SEV9 = { I: "Iadd9", IV: "IVmaj7", ii: "ii7", iii: "iii7", vi: "vi7", V: "V7" }, MIN7 = { i: "i7", iv: "iv7", VI: "VImaj7", III: "IIImaj7", "ii°": "iiø7", V: "V7" };
  function colorChords(chords, ar, kmode, P) {
    var col = ar && Number(ar.col) || 0;
    if (!col || !P || P.drum || P.cat === "bass" || P.cat === "drum") { return chords; }
    var map = kmode === "min" ? (col === 3 ? {} : MIN7) : (col === 1 ? SEV : (col === 2 ? SEV9 : ADD9));
    return chords.map(function (c) { return map[c] || c; });
  }
  var SCALES = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10] };
  function pcIn(pc, lo) { return lo + ((pc - lo) % 12 + 12) % 12; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function clampV(v) { return r3(Math.max(0.08, Math.min(1, v))); }
  function byT(a, b) { return a[0] - b[0] || a[2] - b[2]; }
  // 音階でとなりの音（dir の方向）
  function diaStep(m, dir, key, mode) { var S = SCALES[mode] || SCALES.maj, k = ((Number(key) || 0) % 12 + 12) % 12, x = m + dir, g = 0; while (g++ < 13) { if (S.indexOf(((x - k) % 12 + 12) % 12) >= 0) { return x; } x += dir; } return m + dir; }
  // 🎄 の genPart のあと・ノリの前に呼ばれる（r.notes はブロックの頭から・12/8 は 6/8 の 2 小節ぶんの形）
  function post(r, o) {
    var ar = o && o.ar;
    if (!ar || !r || !r.notes) { return r; }
    var M = DM(), bt = M.ticksPerBar(o.meter), L = o.bars * bt, P = X().pat(o.pat);
    if (ar.kb && typeof ar.kb === "object" && !r.drum) { couple(r, o, bt, L); }
    if (ar.lg && !r.drum && o.dens === 0 && LONG.indexOf(o.pat) >= 0) { holdLong(r, o, bt, L); }
    if (o.m12 && ar.tw) { twelve(r, o, bt, P); }
    if (ar.gap && !r.drum) { gaps(r, o, bt); }
    if (ar.br && !r.drum && !o.end) { cutTail(r.notes, L - Math.round(Number(ar.br)) * unitOf(o.meter)); } // §349 A67: ブレイク
    if ((ar.ml || ar.rp) && !r.drum && o.p && typeof o.at === "number") { melo(r, o, bt, L); } // §353 A69: 歌メロ連動（そのときの曲の主旋律）
    r.notes.sort(byT);
    return r;
  }
  // §353 A69: 歌メロ連動。ml ＝ 歌が鳴っている所に始まる音を消し、休符の音は次の歌の 120 tick 前で終える・rp ＝ 休符に応答のフレーズ（1 ＝ 自然・2 ＝ 積極的）
  //   r.notes はブロックの頭（o.at）からの tick（12/8 は 6/8 × 2 の形でも tick は同じ）。主旋律は o.p（そのときの曲・影の曲）から読む
  function melo(r, o, bt, L) {
    var ar = o.ar, pk = melodyPick(o.p, ar.mt || ""), mm = pk ? melodyMap(o.p, pk.id) : null;
    if (!mm) { return; }
    var a0 = o.at, on = mm.on.map(function (t) { return t - a0; }), busy = mm.busy.map(function (z) { return [z[0] - a0, z[1] - a0]; }).filter(function (z) { return z[1] > 0 && z[0] < L; });
    function nextOn(t) { var i; for (i = 0; i < on.length; i++) { if (on[i] > t) { return on[i]; } } return null; }
    function inBusy(t) { return busy.some(function (z) { return t >= z[0] - 30 && t < z[1]; }); }
    var gone = []; // §354 A70: 歌に重なって外した飾りの音（休符の応答に音の並びを使う）
    if (ar.ml) {
      r.notes = r.notes.filter(function (n) {
        if (inBusy(n[0])) { gone.push(n.slice()); return false; }
        var nx = nextOn(n[0]); if (nx === null) { return true; }
        var lim = nx - 120 - n[0]; if (lim < 120) { gone.push(n.slice()); return false; }
        if (n[1] > lim) { n[1] = lim; }
        return true;
      });
    }
    if (ar.rp) { if (ar.mx) { answer2(r, o, mm, bt, L, gone); } else { answer(r, o, mm, bt, L); } }
  }
  // §354 A70: 🎶 応答（セクションの役割）。A69 の answer と同じ守り（次の歌の 240 tick 前・音ごとにその小節のコード・小節線で切る）に、
  //   ① 余白（2 拍以上の休符は前半だけ）② 役割の数・強さ・並び ③ 外した飾りの音の並びを使う（再配置）④ 歌の前後・落ちサビは応答しない
  function answer2(r, o, mm, bt, L, gone) {
    var ro = roleOf(o.type); if (!ro) { return; }
    var act = Number(o.ar.rp) >= 2, u = unitOf(o.meter), R = act ? ro.act : ro.nat, minG = R[0] * u, maxN = R[1], vel = r3(ro.vel - (act ? 0 : 0.04));
    var a0 = o.at, first = mm.busy[0][1], XX = X();
    function barOf(t) { return Math.max(0, Math.min(o.bars - 1, Math.floor(t / bt))); }
    mm.gaps.forEach(function (g, gi) {
      if (g[0] < first || g[1] >= mm.end || g[1] - g[0] < minG) { return; }
      var g0 = g[0] - a0, g1 = g[1] - a0;
      if (g0 < 0 || g0 >= L) { return; }
      if (r.notes.filter(function (n) { return n[0] >= g0 && n[0] < g1; }).length >= 2) { return; }
      var room = g1 - g0, lim = Math.min(g1 - 240, L, room >= 2 * u ? g0 + Math.max(u, Math.floor(room / 2)) : g1); // ① 余白
      var E = 480, s = Math.ceil(g0 / E) * E, cnt = Math.min(maxN, Math.floor((lim - s) / E));
      if (cnt < 2) { E = 240; s = Math.ceil(g0 / E) * E; cnt = Math.min(2, Math.floor((lim - s) / E)); }
      if (cnt < 2) { return; }
      var prev = null;
      mm.notes.forEach(function (n) { if (n[0] < g[0] && (!prev || n[0] >= prev[0])) { prev = n; } });
      var lo = o.ar.mr ? o.ar.mr[1] + 3 : Math.max(55, Math.min(84, (prev ? prev[2] : mm.med) - 7)), k;
      function tones(bi) { var ch = XX.chordOf(o.key, o.chords[bi]), T = [], j; for (j = 0; j < 12; j++) { if (ch.pcs.indexOf((lo + j) % 12) >= 0) { T.push(lo + j); } } return T; }
      if (tones(barOf(s)).length < 2) { return; }
      // ③ 再配置: この休符の前の歌（4 拍以内）で外した飾りの音 → 高さの並び（足りなければ役割の並び）
      var src = gone.filter(function (n) { return n[0] < g0 && n[0] >= g0 - 4 * u; }).sort(byT), want = src.length >= cnt ? src.slice(src.length - cnt).map(function (n) { return n[2]; }) : null;
      var up = ro.shape > 0 || (ro.shape === 0 && (Number(o.seed) + gi) % 2 === 0), last = null;
      for (k = 0; k < cnt; k++) {
        var t = s + k * E, len = k === cnt - 1 ? Math.min(2 * E - 40, lim - t) : E - 40, bi = barOf(t), T = tones(bi), m;
        if (T.length < 2) { continue; }
        if (want) { m = T.slice().sort(function (x, y) { return Math.abs(x - want[k]) - Math.abs(y - want[k]) || x - y; })[0]; if (m === last) { m = T[(T.indexOf(m) + 1) % T.length]; } } // そのコードのいちばん近い音（同じ音が続くときは次の音）
        else { m = up ? T[k % T.length] : T[(cnt - 1 - k) % T.length]; }
        var nb = (bi + 1) * bt;
        if (t + len > nb && bi + 1 < o.bars && o.chords[bi + 1] !== o.chords[bi] && XX.chordOf(o.key, o.chords[bi + 1]).pcs.indexOf(m % 12) < 0) { len = nb - t - 40; }
        if (len >= 60) { r.notes.push([t, len, m, vel]); last = m; r.ans = r.ans || { n: 0, re: 0 }; r.ans.n++; if (want) { r.ans.re++; } } // r.ans ＝ 数えるだけ（保存しない）
      }
    });
  }
  // 応答のフレーズ: 歌と歌のあいだの休符（自然 ＝ 2 拍以上・2 音まで／積極的 ＝ 1 拍以上・3 音まで）・8 分（入らなければ 16 分）・その小節のコードの構成音・次の歌の 240 tick 前に終える
  function answer(r, o, mm, bt, L) {
    var lv = Number(o.ar.rp) >= 2 ? 2 : 1, u = unitOf(o.meter), minG = lv >= 2 ? u : 2 * u, maxN = lv >= 2 ? 3 : 2, a0 = o.at, first = mm.busy[0][1], XX = X();
    mm.gaps.forEach(function (g, gi) {
      if (g[0] < first || g[1] >= mm.end || g[1] - g[0] < minG) { return; } // 歌の前（イントロ）・最後の歌のあと（アウトロ）は応答しない
      var g0 = g[0] - a0, g1 = g[1] - a0;
      if (g0 < 0 || g0 >= L) { return; } // その休符が始まるブロックだけ
      if (r.notes.filter(function (n) { return n[0] >= g0 && n[0] < g1; }).length >= 2) { return; } // もう飾りが鳴っている（多くしない）
      var lim = Math.min(g1 - 240, L), E = 480, s = Math.ceil(g0 / E) * E, cnt = Math.min(maxN, Math.floor((lim - s) / E));
      if (cnt < 2) { E = 240; s = Math.ceil(g0 / E) * E; cnt = Math.min(2, Math.floor((lim - s) / E)); } // v3.16: 16 分になる短い休符は 2 音まで（詰めこまない）
      if (cnt < 2) { return; }
      var prev = null;
      mm.notes.forEach(function (n) { if (n[0] < g[0] && (!prev || n[0] >= prev[0])) { prev = n; } });
      var lo = o.ar.mr ? o.ar.mr[1] + 3 : Math.max(55, Math.min(84, (prev ? prev[2] : mm.med) - 7)), k;
      function barOf(t) { return Math.max(0, Math.min(o.bars - 1, Math.floor(t / bt))); }
      function tones(bi) { var ch = XX.chordOf(o.key, o.chords[bi]), T = [], j; for (j = 0; j < 12; j++) { if (ch.pcs.indexOf((lo + j) % 12) >= 0) { T.push(lo + j); } } return T; }
      if (tones(barOf(s)).length < 2) { return; }
      var up = (Number(o.seed) + gi) % 2 === 0, vel = lv >= 2 ? 0.62 : 0.55;
      for (k = 0; k < cnt; k++) {
        var t = s + k * E, len = k === cnt - 1 ? Math.min(2 * E - 40, lim - t) : E - 40, bi = barOf(t), T = tones(bi); // v3.16: 音ごとに、その小節のコードの構成音（休符がコードの変わり目をまたぐとき）
        if (T.length < 2) { continue; }
        var m = up ? T[k % T.length] : T[(cnt - 1 - k) % T.length], nb = (bi + 1) * bt;
        if (t + len > nb && bi + 1 < o.bars && o.chords[bi + 1] !== o.chords[bi] && XX.chordOf(o.key, o.chords[bi + 1]).pcs.indexOf(m % 12) < 0) { len = nb - t - 40; } // 次のコードに無い音は小節線の手前で終える
        if (len >= 60) { r.notes.push([t, len, m, vel]); }
      }
    });
  }
  // v3.14（§349 A66 の直し）: 長い和音 ＝ 小節の頭（12/8 は 6/8 × 2 で作るので 2 小節ごと）とコードの変わり目だけ鳴らし、次の発音の手前までのばす
  function holdLong(r, o, bt, L) {
    var unit = o.m12 ? bt * 2 : bt, keep = [], i;
    function cc(t) { var b = Math.round(t / bt); return t % bt === 0 && b > 0 && o.chords && o.chords[b] !== o.chords[b - 1]; }
    r.notes.forEach(function (n) { if (n[0] % unit === 0 || cc(n[0])) { keep.push(n); } });
    if (!keep.length) { return; }
    var ts = keep.map(function (n) { return n[0]; }).filter(function (t, k, a) { return a.indexOf(t) === k; }).sort(function (x, y) { return x - y; });
    keep.forEach(function (n) { i = ts.indexOf(n[0]); var nx = i + 1 < ts.length ? ts[i + 1] : L; n[1] = Math.max(n[1], nx - n[0] - 40); });
    r.notes = keep;
  }
  // §349 A66: キックとベース。キックの位置は、同じブロックのドラムと同じ設定で計算する（ドラムのクリップは読まない ＝ コードを変えても同じ）
  //   ベースの発音 ＝ キック ∪ コードの変わり目（キックの無い所は休符）。高さはその時に鳴っているパターンの音（根音・5 度・オンコードのベース）
  //   ap ＝ コードが変わる前の 8 分に経過音（"dia" 音階・"chro" 半音・前の音から 4 分以上あるときだけ）
  function couple(r, o, bt, L) {
    var kb = o.ar.kb, d = X().genPart({ pat: kb.pat, dens: kb.dens, range: "mid", key: o.key, kmode: o.kmode, chords: o.chords, bars: o.bars, meter: o.meter, type: kb.type, seed: kb.seed, snd: "@drum", sv: kb.sv, nofill: false, end: !!kb.end, gv: 0 });
    if (!d.ok) { return; }
    var K = [], CC = [], b, lastBar = o.end ? (o.bars - 1) * bt : -1, gap = Number(o.ar.gp) || 60;
    d.notes.forEach(function (n) { if ((n[2] === 36 || n[2] === 35) && n[0] < L && K.indexOf(n[0]) < 0) { K.push(n[0]); } });
    if (!K.length) { return; }
    for (b = 0; b < o.bars; b++) { if (b === 0 || o.chords[b] !== o.chords[b - 1]) { CC.push(b * bt); } }
    var R = K.concat(CC).filter(function (t, i, a) { return a.indexOf(t) === i && (lastBar < 0 || t <= lastBar); }).sort(function (x, y) { return x - y; });
    var src = r.notes.slice().sort(byT);
    if (!src.length) { return; }
    function at(t) { var best = null; src.forEach(function (n) { if (n[0] <= t && (!best || n[0] > best[0] || (n[0] === best[0] && n[2] < best[2]))) { best = n; } }); return best || src[0]; }
    var out = [];
    R.forEach(function (t, i) {
      var nx = i + 1 < R.length ? R[i + 1] : L, s = at(t), cc = CC.indexOf(t) >= 0;
      out.push([t, t === lastBar ? L - t : Math.max(60, nx - t - gap), s[2], clampV(s[3] * (cc ? 1.04 : 0.95))]);
    });
    if (o.ar.ap) {
      CC.forEach(function (c) {
        if (c === 0 || (lastBar >= 0 && c > lastBar)) { return; }
        var pv = null, nn = null;
        out.forEach(function (n) { if (n[0] < c && (!pv || n[0] > pv[0])) { pv = n; } if (n[0] === c) { nn = n; } });
        if (!pv || !nn || c - pv[0] < 960 || nn[2] === pv[2]) { return; }
        var dir = pv[2] < nn[2] ? -1 : 1, ap = o.ar.ap === "chro" ? nn[2] + dir : diaStep(nn[2], dir, o.key, o.kmode);
        if (ap === pv[2]) { return; }
        pv[1] = Math.max(60, c - 480 - pv[0] - gap);
        out.push([c - 480, 480 - gap, ap, clampV(pv[3] * 0.85)]);
      });
    }
    r.notes = out.sort(byT);
  }
  // §349 A66: 12/8 ＝ 6/8 を 2 回並べた形 → 4 つの付点 4 分のまとまりの 1 つ目を強く（3 つ目 ＝ 後半の頭を弱める）・ベースは後半の頭で同じ音をくり返さない（5 度へ）
  function twelve(r, o, bt, P) {
    var bar = bt * 2, b;
    r.notes.forEach(function (n) { if (n[0] % bar === bt) { n[3] = clampV(n[3] * 0.86); } });
    if (!P || P.cat !== "bass") { return; }
    for (b = 0; b + 1 < o.bars; b += 2) {
      if (o.chords[b] !== o.chords[b + 1]) { continue; }
      var t0 = b * bt, t1 = t0 + bt, n0 = null, n1 = null;
      r.notes.forEach(function (n) { if (n[0] === t0 && (!n0 || n[2] < n0[2])) { n0 = n; } if (n[0] === t1 && (!n1 || n[2] < n1[2])) { n1 = n; } });
      if (!n0 || !n1 || n0[2] !== n1[2]) { continue; }
      var ch = X().chordOf(o.key, o.chords[b]), f = n1[2] - ((n1[2] - ch.fifth) % 12 + 12) % 12;
      if (f < 28) { f += 12; }
      if (f !== n1[2]) { n1[2] = f; }
    }
  }
  // 拍の長さ（6/8・12/8 ＝ 付点 4 分）
  function unitOf(m) { return m.den === 8 && m.num % 3 === 0 ? 1440 : Math.round(3840 / m.den); }
  // cut から先を鳴らさない（はじまる音は消す・のびる音は cut で切る）→ 残した音符の元の番号
  function cutTail(ns, cut) { var keep = [], i; for (i = 0; i < ns.length; i++) { if (ns[i][0] < cut) { if (ns[i][0] + ns[i][1] > cut) { ns[i][1] = Math.max(1, cut - ns[i][0]); } keep.push(i); } } var k = keep.map(function (j) { return ns[j]; }); ns.length = 0; k.forEach(function (n) { ns.push(n); }); return keep; }
  // §349 A66: ベル・飾り ＝ 小節の頭（みんなが鳴る所）を外す・メロディがあればその上へ
  function gaps(r, o, bt) {
    var keep = r.notes.filter(function (n) { return n[0] % bt !== 0; });
    if (keep.length) { r.notes = keep; }
    if (o.ar.mr) { var lo = o.ar.mr[1] + 3; r.notes.forEach(function (n) { while (n[2] < lo && n[2] + 12 <= 108) { n[2] += 12; } }); }
  }
  // §349 A66・A67: ギター・ウクレレのストローク（🪕 の strumMake の結果・クリップの頭から）。音符を消すときは弦の番号（perf.str）も同じ順で消す
  function postStrum(p, notes, perf, ar, a, b) {
    if (!ar || !notes) { return { notes: notes, perf: perf }; }
    var M = DM(), m = M.meterAt(p, a), ns = notes.map(function (n) { return n.slice(); });
    if (ar.tw && m.num === 12 && m.den === 8) { ns.forEach(function (n) { var x = n[0] % 5760; if (x >= 2880 && x < 2940) { n[3] = clampV(n[3] * 0.86); } }); } // 12/8: 3 つ目のまとまりを弱める（弦の時間差の 60 tick まで）
    var len = b - a, keep = null, i;
    if (ar.end) { var lb = len - M.ticksPerBar(M.meterAt(p, b - 1)), f0 = null; ns.forEach(function (n) { if (n[0] >= lb && (f0 === null || n[0] < f0)) { f0 = n[0]; } }); if (f0 !== null) { keep = []; for (i = 0; i < ns.length; i++) { if (ns[i][0] < lb || ns[i][0] < f0 + 120) { if (ns[i][0] >= lb) { ns[i][1] = Math.max(ns[i][1], len - ns[i][0]); } keep.push(i); } } } } // §349 A67: アウトロの最後の小節 ＝ 頭のストロークを 1 回のばす
    if (keep) { var k2 = keep.map(function (j) { return ns[j]; }); ns = k2; }
    if (ar.br) { var kb = cutTail(ns, len - Math.round(Number(ar.br)) * unitOf(m)); keep = keep ? kb.map(function (j) { return keep[j]; }) : kb; } // §349 A67: ブレイク
    if (keep && perf && perf.str) { perf = copy(perf); perf.str = keep.map(function (j) { return perf.str[j]; }); perf.raw = []; }
    return { notes: ns, perf: perf };
  }

  // ---------- 画面（🎸 バンドのタブの「🪄 おまかせ編曲」）----------
  var ui = { set: null, setP: "", pick: "", list: null, msg: "", cmp: null, fav: null };
  function setOf(p) { if (!ui.set || ui.setP !== p.id) { ui.set = cleanSet(p.ext && p.ext.band && p.ext.band.arr); ui.setP = p.id; ui.pick = ""; ui.list = null; ui.msg = ""; ui.cmp = null; } return ui.set; }

  // ---------- §354 A71: ⭐ お気に入り編曲（設定だけ・音符は入れない・この端末の localStorage・曲のセーブとは別）----------
  //   マイテンプレート（ultimateGorillaMyTplV1 ＝ 曲と音符）には入れない: v3.16 以前はそこにある音符の無い項目を読みとばし、次の保存で消してしまうため
  var FAV_KEY = "ultimateGorillaArrFavV1", FAV_MAX = 30, FAV_ONE = 20000, FAV_ALL = 300000;
  function favList() { var o = null; try { o = JSON.parse(window.localStorage.getItem(FAV_KEY) || "null"); } catch (e) { o = null; } return o && o.v === 1 && Object.prototype.toString.call(o.items) === "[object Array]" ? o.items.filter(function (x) { return x && typeof x.id === "string" && typeof x.name === "string" && x.set && typeof x.set === "object"; }) : []; }
  function favPut(items) {
    var t = JSON.stringify({ v: 1, items: items });
    if (t.length > FAV_ALL) { return { ok: false, why: "お気に入りは ぜんぶで " + FAV_ALL + " 文字までです（古いものを消してください）" }; }
    try { window.localStorage.setItem(FAV_KEY, t); } catch (e) { return { ok: false, why: "この端末に保存できませんでした（容量がいっぱいかもしれません）" }; }
    return { ok: true };
  }
  function favSave(item) { var l = favList(); if (l.length >= FAV_MAX) { return { ok: false, why: "お気に入りは " + FAV_MAX + " 個までです（使わないものを消してください）" }; } l.unshift(item); return favPut(l); }
  function favDel(id) { var l = favList(), n = l.length; l = l.filter(function (x) { return x.id !== id; }); return n === l.length ? { ok: false, why: "見つかりません" } : favPut(l); }
  function favGet(id) { var l = favList(), i; for (i = 0; i < l.length; i++) { if (l[i].id === id) { return l[i]; } } return null; }
  // いまの曲 ＋ 🪄 の設定 → { ok, item: { v, id, name, created, set（主旋律のトラックは入れない）, fx（🎸 の手直し・グルーヴ）} }。曲は変えない
  function favCapture(p, setIn, name) {
    var s = cleanSet(setIn), fx = fxOf(p, s), set = copy(s); delete set.fx; set.mt = "";
    var nm = String(name === undefined || name === null ? "" : name).replace(/[\u0000-\u001f]/g, "").substring(0, 40) || (style(s.style).name + "・" + lbl(MOODS, s.mood));
    var it = { v: 1, id: "f" + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36), name: nm, created: Date.now(), set: set };
    if (fx) { it.fx = fx; }
    if (JSON.stringify(it).length > FAV_ONE) { return { ok: false, why: "大きすぎます（" + FAV_ONE + " 文字まで）" }; }
    return { ok: true, item: it };
  }
  // 確かめるための文（画面では esc する）
  function favLines(it) {
    var s = cleanSet(it.set), S = style(s.style), XX = X(), out = [], fx = it.fx || {};
    function patName(id) { var Q = id && XX.pat ? XX.pat(id) : null; return id ? (Q ? Q.name : (id.indexOf("my:") === 0 ? "⭐ 自分のパターン" : id)) : "おまかせ"; }
    out.push("スタイル: " + (S ? S.name : s.style) + "・雰囲気: " + lbl(MOODS, s.mood) + "・複雑さ: " + lbl(CXS, s.cx));
    out.push("主役: " + lbl(LEADS, s.lead) + "・盛り上がり: " + lbl(ARCS, s.arc) + "・案: " + lbl(PLANS, s.plan));
    out.push("楽器: " + PIDS.filter(function (id) { return s.use[id]; }).map(pname).join("・"));
    out.push("曲の展開: " + (s.dev ? "セクションごとに展開" : "展開しない") + "・シード " + s.seed);
    out.push("歌メロ連動: " + lbl(MLS, s.ml) + (s.ml !== "off" ? "・応答と勢い: " + (s.mx ? "🎶 再配置とサビの勢い" : "A69 のまま") + "（主旋律は自動）" : ""));
    Object.keys(fx.parts || {}).forEach(function (id) { var w = fx.parts[id], a = []; if (w.on !== undefined) { a.push(w.on ? "入れる" : "入れない"); } if (w.pat !== undefined) { a.push("パターン " + patName(w.pat)); } if (w.dens !== undefined) { a.push("密度 " + ["すくない", "ふつう", "多い"][w.dens]); } if (w.snd) { a.push("音色 " + w.snd.replace(/^xm-/, "")); } out.push("🎸 " + pname(id) + ": " + a.join("・")); });
    Object.keys(fx.secT || {}).forEach(function (ty) { var w = fx.secT[ty], a = []; if (w.sv !== undefined) { a.push("全体の強さ ×" + w.sv); } Object.keys(w.p || {}).forEach(function (id) { var e = w.p[id]; a.push(pname(id) + " " + (e.d === -1 ? "なし" : (e.d === null ? "全体と同じ" : "密度 " + ["すくない", "ふつう", "多い"][e.d])) + (e.pat ? "・" + patName(e.pat) : "") + (e.sv !== null ? "・強さ ×" + e.sv : "")); }); out.push("🎼 " + TY_NAME[ty] + ": " + a.join("・")); });
    if (fx.gv) { out.push("🥁 グルーヴ " + fx.gv + "（4/4 の曲・🥁 のタブで確かめて決める）"); }
    out.push("音符・録音は入れません。別の曲では、その曲のキー・コード・拍子・セクションで作りなおします");
    return out;
  }
  function favOf() { return ui.fav || (ui.fav = { open: false, view: "", sel: "", name: "", del: "", msg: "" }); }
  // お気に入りを 🪄 の設定にする（曲はまだ変えない・見本はすてる）
  function favUse(h, id) {
    var p = h.project(), it = favGet(id), f = favOf();
    if (!it) { f.msg = "見つかりません"; return { ok: false, why: "見つかりません" }; }
    var s = copy(it.set); s.mt = ""; if (it.fx) { s.fx = copy(it.fx); }
    ui.set = cleanSet(s); ui.setP = p.id; changed(h);
    f.sel = id; f.del = ""; f.msg = "⭐ 「" + it.name + "」の設定にしました（曲はまだ変えていません。A・B・C で聴いて ✅ で決めます）";
    return { ok: true };
  }

  // ---------- §352 A68: 3 つの案を同じ位置から聴き比べる（A シンプル・B スタンダード・C リッチ）----------
  // 見本は押した案だけをその場で作る（UGBand.plan の影の曲）・設定や曲が変わったらすてる・保存しない（画面の中だけ）
  var CMP_L = { simple: "A", std: "B", rich: "C" }, CMP_BARS = 8, CMP_MAX = 16, RNG_ALL = { kind: "all", secs: [], bar: 1, bars: 8 };
  function cmpOf() { return ui.cmp || (ui.cmp = { which: "", last: "", at: "head", tok: null, cache: {}, sig: "", from: 0, msg: "" }); }
  function hashStr(t) { var a = 5381, b = 52711, i, c; for (i = 0; i < t.length; i++) { c = t.charCodeAt(i); a = ((a << 5) + a) ^ c; b = ((b << 5) + b + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + ":" + t.length; }
  function songSig(p) { return hashStr(JSON.stringify({ t: p.tracks, m: p.markers || [], tp: p.tempo, e: p.ext || {} })); } // 曲の中身の指紋（コード・BPM・拍子・セクション・トラック）
  function cmpName(id) { return CMP_L[id] + " " + lbl(PLANS, id); }
  function warn(t) { return "&#x26A0;&#xFE0F; " + esc(t); }
  function cmpState(h) {
    var c = cmpOf(), s = "stop";
    if (c.tok && h) { if (h.hearing && h.hearing(c.tok)) { s = "play"; } else if (h.hearWait && h.hearWait(c.tok)) { s = "wait"; } }
    return { st: s, which: s === "stop" ? "" : c.which, last: c.last, at: c.at, from: c.from };
  }
  function cmpStop(h) { var c = cmpOf(); if (c.tok && h && ((h.hearing && h.hearing(c.tok)) || (h.hearWait && h.hearWait(c.tok)))) { h.stopSong(); } c.tok = null; c.which = ""; }
  function cmpDrop(h) { var c = cmpOf(); cmpStop(h); c.cache = {}; c.last = ""; c.sig = ""; }
  function cmpWin(p, at) {
    var M = DM(), L = M.sectionsOf(p), sec = null, i, a, b;
    for (i = 0; i < L.length; i++) { if (L[i].id === at) { sec = L[i]; } }
    if (sec) { a = sec.tick; b = Math.min(sec.tick + sec.len, M.barToTick(p, M.tickToBar(p, sec.tick).bar - 1 + CMP_MAX)); }
    else { a = 0; b = M.barToTick(p, CMP_BARS); }
    b = Math.min(b, M.songEndTick(p)); if (b <= a) { b = M.barToTick(p, M.tickToBar(p, a).bar); }
    return { a: a, b: b, sec: sec };
  }
  // 押した案を鳴らす（鳴っていれば、いま鳴っている小節の頭から）。同じ案が鳴っていれば止める
  function cmpPlay(h, plan, fresh) {
    var p = h.project(), c = cmpOf(), s = setOf(p), M = DM(), sig = songSig(p), cs = cmpState(h);
    if (c.sig && c.sig !== sig) { cmpDrop(h); }
    c.sig = sig;
    if (!fresh && cs.st !== "stop" && c.which === plan) { cmpStop(h); return; }
    var pos = !fresh && cs.st === "play" ? h.hearPos(c.tok) : -1, r = c.cache[plan];
    if (!r) {
      var s2 = copy(s); s2.plan = plan;
      var d = design(p, s2);
      if (!d.ok) { cmpStop(h); c.msg = warn(cmpName(plan) + ": " + d.why); return; }
      r = BD().plan(p, d.cfg, copy(RNG_ALL), {}); r.design = d;
      if (!r.ok) { cmpStop(h); c.msg = warn(cmpName(plan) + ": " + r.why); return; }
      c.cache[plan] = r;
    }
    // カードの選択と 🎸 の見本・✅ 確定も、この案にそろえる（A65 の「案を選ぶ」と同じ）
    s.plan = plan; ui.pick = plan;
    var bu = BD().ui(); bu.cfg = r.design.cfg; bu.cfgP = p.id; bu.rng = copy(RNG_ALL); bu.force = false; bu.msg = ""; bu.plan = r; bu.hear = null;
    var w = cmpWin(p, c.at), from = w.a;
    if (pos >= w.a && pos < w.b) { from = Math.max(w.a, M.barToTick(p, M.tickToBar(p, Math.floor(pos)).bar - 1)); }
    var tok = { watch: true, cmp: plan };
    c.tok = tok; c.which = plan; c.last = plan; c.from = from;
    if (!h.hear || !h.hear(r.shadow, w.a, w.b, tok, { from: from, loop: true })) { c.tok = null; c.which = ""; c.msg = warn("鳴らせませんでした" + (h.msg && h.msg() ? "（" + h.msg() + "）" : "")); }
  }
  function cmpAt(h, at) {
    var p = h.project(), c = cmpOf(), ok = at === "head" || DM().sectionsOf(p).some(function (z) { return z.id === at; }), cs = cmpState(h);
    if (!ok) { return; }
    c.at = at;
    if (cs.st !== "stop") { var w0 = c.which; cmpStop(h); cmpPlay(h, w0, true); } // 鳴っていれば、その位置から同じ案を鳴らしなおす
  }
  function cmpApply(h) {
    var p = h.project(), c = cmpOf(), plan = c.last, r = plan ? c.cache[plan] : null;
    cmpStop(h); if (BD().stopHear) { BD().stopHear(h); }
    if (!r) { c.msg = warn("先に A・B・C のどれかを聴いてください"); h.render(); return; }
    if (c.sig !== songSig(p)) { cmpDrop(h); c.msg = warn("曲が変わったので、見本をすてました。もう一度 A・B・C で聴いてから決めてください"); h.render(); return; }
    var s = setOf(p), snap = h.snapAll ? h.snapAll() : h.snap(), ra = BD().apply(p, r.design.cfg, copy(RNG_ALL), {});
    if (!ra.ok) { if (h.restore && !h.snapAll) { h.restore(snap); } c.msg = warn(ra.why); h.render(); return; }
    if (!(ra.count("new") + ra.count("regen")) && !ra.count("del") && !ra.links) { c.msg = warn("作れるものがありませんでした"); h.render(); return; }
    s.plan = plan; ui.pick = plan;
    var bu = BD().ui(); bu.plan = null;
    c.cache = {}; c.sig = ""; c.which = ""; c.tok = null;
    var note = "✅ " + cmpName(plan) + " にしました（作る " + ra.count("new") + "・作りなおす " + ra.count("regen") + "・消す " + ra.count("del") + "・残す " + ra.count("keep") + "）。↶ 1 回で戻せます";
    c.msg = esc(note) + ' <button class="modal-btn dxm-b" data-xa="cmpUndo">&#x21B6; 戻す</button>';
    h.commit(snap, note);
  }
  function cmpHtml(h, p) {
    var c = cmpOf(), cs = cmpState(h), M = DM(), L = M.sectionsOf(p), x = '<div class="dxa-cmp" role="group" aria-label="聴き比べ">';
    x += '<div class="dxa-ch"><b>&#x1F3A7; 聴き比べ</b> <span class="small">A・B・C をタップ ＝ その案を同じ所から鳴らす（曲はまだ変えません）</span></div>';
    x += '<div class="dxa-at"><span class="small">位置</span>' + chip("cmpAt:head", "頭から", c.at === "head") + L.map(function (z) { return chip("cmpAt:" + z.id, esc(z.name), c.at === z.id); }).join("") + '</div>';
    x += '<div class="dxa-abc">' + PLANS.map(function (P) {
      var id = P[0], on = cs.which === id, last = c.last === id;
      return '<button class="modal-btn dxa-cb' + (on ? ' daw-on' : '') + (last && !on ? ' dxa-last' : '') + '" data-xa="cmp:' + id + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="dxa-cl">' + CMP_L[id] + '</span><span class="dxa-cn">' + esc(P[1]) + '</span><small>' + (on ? (cs.st === "wait" ? "&#x23F3; 読み込み中" : "&#x25B6;&#xFE0F; 再生中") : (last ? "選んだ案" : "タップで聴く")) + '</small></button>';
    }).join("") + '</div>';
    var w = cmpWin(p, c.at), place = w.sec ? esc(w.sec.name) : "頭から";
    var stx = cs.st === "play" ? "&#x25B6;&#xFE0F; 再生中: " + esc(cmpName(cs.which)) + "（" + place + "・" + M.tickToBar(p, c.from).bar + " 小節目から・くり返し）"
      : (cs.st === "wait" ? "&#x23F3; 読み込み中: " + esc(cmpName(cs.which)) + "…（読みこめたら鳴りはじめます）" : "&#x23F9;&#xFE0F; 停止中" + (c.last ? "（選んだ案: " + esc(cmpName(c.last)) + "）" : ""));
    x += '<div class="dxa-cst dxa-c-' + cs.st + '" role="status" aria-live="polite">' + stx + '</div>';
    var hm = c.tok && h.msg ? h.msg() : "";
    if (hm) { x += '<div class="daw-msg dxa-cmsg">&#x26A0;&#xFE0F; ' + hm + '</div>'; } // §351 の文（代わりの音・リミッターなし・音を出せない状態で止めた）
    if (c.msg) { x += '<div class="daw-msg dxm-msg">' + c.msg + '</div>'; }
    x += '<div class="dxa-cgo"><button class="modal-btn dxm-b" data-xa="cmpStop"' + (cs.st === "stop" ? ' disabled' : '') + '>&#x23F9;&#xFE0F; 止める</button><button class="modal-btn dxm-b dxb-apply" data-xa="cmpApply"' + (c.last && c.cache[c.last] ? '' : ' disabled') + '>&#x2705; この編曲にする' + (c.last ? '（' + esc(cmpName(c.last)) + '）' : '') + '</button></div>';
    return x + '</div>';
  }
  function chip(v, label, on, dis) { return '<button class="dxm-chip' + (on ? " on" : "") + '" data-xa="' + esc(v) + '"' + (on ? ' aria-pressed="true"' : '') + (dis ? ' disabled' : '') + '>' + label + '</button>'; }
  function row(title, inner) { return '<div class="dxm-opt dxa-row"><span>' + title + '</span>' + inner + '</div>'; }
  function html(h) {
    var p = h.project(), s = setOf(p), cls = meterClasses(p), x = '<div class="dxa">', c = cmpOf();
    if (c.sig && c.sig !== songSig(p)) { var had = Object.keys(c.cache).length > 0; cmpDrop(h); if (had) { c.msg = "曲が変わったので、見本をすてました（A・B・C を押すと、いまの曲で作りなおします）"; } } // §352 A68
    x += '<p class="small">スタイルと曲のイメージを選ぶと、楽器ごとの役割（だれが刻む・だれが和音をのばす・飾り）を決めて、曲のコード（🎼）から MIDI のアレンジを作ります。どれもふつうの MIDI（あとで直せる）。A・B・C で聴き比べ → ✅ この編曲にする（↶ 1 回で戻る）。</p>';
    x += cmpHtml(h, p); // §352 A68: いちばん上に
    x += melHtml(p, s); // §353 A69: 歌メロ連動（聴き比べのすぐ下）
    x += favHtml(p, s); // §354 A71: ⭐ お気に入り編曲
    x += row("スタイル", STYLES.map(function (S) { var ok = cls.every(function (c) { return has(S.meters, c); }); return chip("style:" + S.id, S.icon + " " + esc(S.name) + (ok ? "" : "<small>（この拍子は×）</small>"), s.style === S.id); }).join(""));
    x += row("雰囲気", MOODS.map(function (m) { return chip("mood:" + m[0], m[1], s.mood === m[0]); }).join(""));
    x += row("複雑さ", CXS.map(function (m) { return chip("cx:" + m[0], m[1], s.cx === m[0]); }).join(""));
    x += row("主役", LEADS.map(function (m) { return chip("lead:" + m[0], m[1], s.lead === m[0]); }).join(""));
    x += row("盛り上がり", ARCS.map(function (m) { return chip("arc:" + m[0], m[1], s.arc === m[0]); }).join(""));
    x += row("楽器", PIDS.map(function (id) { return chip("use:" + id, picon(id) + " " + pname(id), s.use[id]); }).join(""));
    x += row("曲の展開", chip("dev", "&#x1F3BC; セクションごとに展開", s.dev, !DM().sectionsOf(p).length) + ' <button class="modal-btn dxm-b" data-xa="seed" title="同じ設定で別の形">&#x1F3B2; ' + s.seed + '</button>');
    var pr = ui.list || (ui.list = proposals(p, s));
    if (!pr.ok) { x += '<div class="daw-msg dxb-why">&#x26A0;&#xFE0F; ' + esc(pr.why) + '</div>'; }
    else {
      x += '<div class="dxa-cards">' + pr.list.map(function (c) {
        return '<button class="modal-btn dxa-card' + (ui.pick === c.plan ? ' daw-on' : '') + '" data-xa="pick:' + c.plan + '"><b>' + esc(c.name) + '</b><span class="dxa-ic">' + c.parts.map(picon).join("") + '</span><small>' + esc(c.desc.replace(/^[^:]*: /, "")) + '・トラック ' + c.tracks + '</small></button>';
      }).join("") + '</div>';
      if (ui.pick) { var cur = pr.list.filter(function (c) { return c.plan === ui.pick; })[0]; if (cur) { x += '<ul class="small dxa-roles">' + cur.parts.map(function (id) { return '<li>' + picon(id) + ' ' + esc(pname(id)) + ': ' + esc(cur.roles[id] || "伴奏") + '</li>'; }).join("") + '</ul>'; if (cur.outline && cur.outline.length) { x += '<div class="small dxa-outline"><b>&#x1F3BC; 曲の展開</b>' + cur.outline.map(function (z) { return '<div>' + esc(z.name) + ' <span class="dxa-ic">' + z.parts.map(picon).join("") + '</span>' + (z.br ? ' <small>（最後にブレイク）</small>' : '') + '</div>'; }).join("") + '</div>'; } } }
    }
    if (ui.msg) { x += '<div class="daw-msg dxm-msg">' + ui.msg + '</div>'; }
    return x + '</div>';
  }
  // §353 A69: 歌メロ連動の行・主旋律のトラック（自動／選ぶ）
  function melHtml(p, s) {
    var x = row("歌メロ連動", MLS.map(function (m) { return chip("ml:" + m[0], m[1], s.ml === m[0]); }).join("") + '<small class="dxa-mlh">' + esc(lbl3(MLS, s.ml)) + '</small>');
    if (s.ml === "off") { return x; }
    var L = melodyTracks(p), pk = melodyPick(p, s.mt);
    if (!pk) { return x + '<div class="daw-msg dxa-mlmsg">&#x2139;&#xFE0F; 主旋律の MIDI がないので、いつもの編曲（OFF と同じ）になります（歌声の録音は使いません）</div>'; }
    var auto = "自動: " + esc(pk.auto ? pk.name : (melodyPick(p, "") || {}).name || "") + (L.length > 1 ? "（候補 " + L.length + "）" : "");
    x += row("主旋律", chip("mt:auto", auto, pk.auto) + (L.length > 1 ? L.map(function (z) { return chip("mt:" + z.id, "&#x1F3B5; " + esc(z.name), !pk.auto && pk.id === z.id); }).join("") : ""));
    // §354 A70: 🎶 応答と勢い（初期値 A69 のまま）
    x += row("応答と勢い", MXS.map(function (m) { return chip("mx:" + m[0], m[1], s.mx === m[0]); }).join("") + '<small class="dxa-mlh">' + esc(MXS[s.mx][2]) + '</small>');
    if (s.mx === 1) { x += '<div class="small dxa-roleh">' + ["A", "B", "chorus", "last"].map(function (id) { return '<span><b>' + esc(ROLES[id].name) + '</b> ' + esc(ROLES[id].what) + '</span>'; }).join("・") + '</div>'; }
    return x;
  }
  // §354 A71: ⭐ お気に入り編曲（一覧・保存の確認・詳しく）
  function favHtml(p, s) {
    var f = favOf(), L = favList(), x = '<div class="dxa-fav">';
    x += row("お気に入り", '<button class="modal-btn dxm-b' + (f.open ? ' daw-on' : '') + '" data-xa="favOpen" aria-expanded="' + (f.open ? 'true' : 'false') + '">&#x2B50; お気に入り編曲（' + L.length + '）</button>');
    if (s.fx) { x += '<div class="small dxa-favfx">&#x2B50; お気に入りの手直しを使っています <button class="modal-btn dxm-b" data-xa="favFxOff">&#x2715; 外す</button></div>'; }
    if (f.open) {
      x += '<div class="dxa-favbox">';
      x += '<div class="dxa-at">' + (L.length ? L.map(function (it) { return chip("fav:" + it.id, "&#x2B50; " + esc(it.name), f.sel === it.id); }).join("") : '<span class="small">まだありません</span>') + '</div>';
      if (f.view === "save") {
        var cap = favCapture(p, s, f.name);
        x += '<div class="small"><b>&#x1F4BE; 保存する中身（いまの 🪄 の設定）</b></div>';
        x += cap.ok ? '<ul class="small dxa-roles">' + favLines(cap.item).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul>' : '<div class="daw-msg">&#x26A0;&#xFE0F; ' + esc(cap.why) + '</div>';
        x += '<div class="dxa-cgo"><input type="text" class="dxa-fname" data-xa-in="fname" maxlength="40" placeholder="名前（例: しっとりポップ）" value="' + esc(f.name) + '" aria-label="お気に入りの名前"><button class="modal-btn dxm-b dxb-apply" data-xa="favSaveGo"' + (cap.ok ? '' : ' disabled') + '>&#x1F4BE; 保存する</button><button class="modal-btn dxm-b" data-xa="favCancel">やめる</button></div>';
      } else {
        x += '<div class="dxa-cgo"><button class="modal-btn dxm-b" data-xa="favNew">&#x1F4BE; いまの設定を保存</button></div>';
      }
      var it = f.sel ? favGet(f.sel) : null;
      if (it && f.view !== "save") {
        x += '<div class="small"><b>&#x2B50; ' + esc(it.name) + '</b></div><ul class="small dxa-roles">' + favLines(it).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul>';
        x += '<div class="dxa-cgo"><button class="modal-btn dxm-b dxb-apply" data-xa="favUse">&#x2B50; この設定にする（曲はまだ変えません）</button>';
        if (it.fx && it.fx.gv && DM().meterAt(p, 0).den === 4) { x += '<button class="modal-btn dxm-b" data-xa="favGv">&#x1F941; グルーヴ ' + it.fx.gv + ' を 🥁 のタブで見る</button>'; }
        x += '<button class="modal-btn dxm-b" data-xa="favDel">' + (f.del === it.id ? 'もう一度押すと消します' : '&#x1F5D1;&#xFE0F; 消す') + '</button></div>';
      }
      if (f.msg) { x += '<div class="daw-msg dxm-msg">' + esc(f.msg) + '</div>'; }
      x += '</div>';
    }
    return x + '</div>';
  }
  function favAct(h, v) {
    var p = h.project(), f = favOf(), m, r;
    if (v === "favOpen") { f.open = !f.open; f.view = ""; f.msg = ""; f.del = ""; return true; }
    if (v === "favNew") { f.view = "save"; f.msg = ""; f.del = ""; if (!f.name) { var s0 = setOf(p); f.name = style(s0.style).name + "・" + lbl(MOODS, s0.mood); } return true; }
    if (v === "favCancel") { f.view = ""; f.msg = ""; return true; }
    if (v === "favSaveGo") { var c = favCapture(p, setOf(p), f.name); r = c.ok ? favSave(c.item) : c; if (r.ok) { f.view = ""; f.sel = c.item.id; f.name = ""; f.msg = "💾 「" + c.item.name + "」を保存しました（この端末だけ・曲のデータとは別）"; } else { f.msg = r.why; } return true; }
    if ((m = /^fav:(f[0-9a-z]{1,40})$/.exec(v))) { f.sel = m[1]; f.open = true; f.view = ""; f.del = ""; f.msg = ""; return true; }
    if (v === "favUse" && f.sel) { favUse(h, f.sel); return true; }
    if (v === "favDel" && f.sel) { if (f.del !== f.sel) { f.del = f.sel; f.msg = ""; return true; } r = favDel(f.sel); f.msg = r.ok ? "消しました" : r.why; f.sel = ""; f.del = ""; return true; }
    if (v === "favGv" && f.sel) { var it = favGet(f.sel); if (it && it.fx && it.fx.gv && X().ui) { X().ui.gamt = it.fx.gv; X().ui.tab = "groove"; } return true; }
    if (v === "favFxOff") { var s1 = setOf(p); delete s1.fx; changed(h); f.msg = "お気に入りの手直しを外しました（🪄 の設定だけ）"; return true; }
    return false;
  }
  function lbl3(list, id) { var i; for (i = 0; i < list.length; i++) { if (list[i][0] === id) { return list[i][2]; } } return ""; }
  function changed(h) { ui.list = null; ui.pick = ""; var b = BD() && BD().ui(); if (b) { b.plan = null; } cmpDrop(h); } // §352 A68: 設定が変わったら聴き比べの見本もすてる
  function act(h, v) {
    var p = h.project(), s = setOf(p), m;
    ui.msg = ""; cmpOf().msg = "";
    if (/^fav/.test(v)) { if (favAct(h, v)) { h.render(); return true; } } // §354 A71
    if ((m = /^cmp:(\w+)$/.exec(v)) && inList(PLANS, m[1])) { cmpPlay(h, m[1]); } // §352 A68
    else if (v === "cmpStop") { cmpStop(h); }
    else if ((m = /^cmpAt:(.+)$/.exec(v))) { cmpAt(h, m[1]); }
    else if (v === "cmpApply") { cmpApply(h); return true; }
    else if (v === "cmpUndo") { cmpStop(h); BD().act(h, "undo"); return true; }
    else if ((m = /^style:(\w+)$/.exec(v)) && style(m[1])) { s.style = m[1]; changed(h); }
    else if ((m = /^mood:(\w+)$/.exec(v)) && inList(MOODS, m[1])) { s.mood = m[1]; changed(h); }
    else if ((m = /^cx:([0-2])$/.exec(v))) { s.cx = Number(m[1]); changed(h); }
    else if ((m = /^lead:(\w+)$/.exec(v)) && inList(LEADS, m[1])) { s.lead = m[1]; changed(h); }
    else if ((m = /^arc:(\w+)$/.exec(v)) && inList(ARCS, m[1])) { s.arc = m[1]; changed(h); }
    else if ((m = /^use:(\w+)$/.exec(v)) && has(PIDS, m[1])) { s.use[m[1]] = !s.use[m[1]]; changed(h); }
    else if (v === "dev") { s.dev = !s.dev; changed(h); }
    else if ((m = /^ml:(\w+)$/.exec(v)) && inList(MLS, m[1])) { s.ml = m[1]; changed(h); } // §353 A69
    else if (v === "mt:auto") { s.mt = ""; changed(h); }
    else if ((m = /^mx:([01])$/.exec(v))) { s.mx = Number(m[1]); changed(h); } // §354 A70
    else if ((m = /^mt:(.+)$/.exec(v)) && melodyTracks(p).some(function (z) { return z.id === m[1]; })) { s.mt = m[1]; changed(h); }
    else if (v === "seed") { s.seed = s.seed % 99999 + 1; changed(h); }
    else if ((m = /^pick:(\w+)$/.exec(v)) && inList(PLANS, m[1])) {
      var s2 = copy(s); s2.plan = m[1];
      var d = design(p, s2), b = BD().ui();
      if (!d.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(d.why); h.render(); return true; }
      s.plan = m[1]; ui.pick = m[1];
      b.cfg = d.cfg; b.cfgP = p.id; b.rng = { kind: "all", secs: [], bar: 1, bars: 8 }; b.force = false; b.msg = "";
      b.plan = BD().plan(p, d.cfg, b.rng, {});
    }
    h.render();
    return true;
  }
  function bind(root, h) {
    if (!root || !root.querySelectorAll) { return; }
    var bs = root.querySelectorAll("[data-xa]"), i;
    for (i = 0; i < bs.length; i++) { bs[i].onclick = function (ev) { act(h, ev.currentTarget.getAttribute("data-xa")); }; }
    var ins = root.querySelectorAll("[data-xa-in]"); // §354 A71: お気に入りの名前（打つたびに覚える・画面は描きなおさない）
    for (i = 0; ins && i < ins.length; i++) { ins[i].oninput = function (ev) { favOf().name = String(ev.currentTarget.value || "").substring(0, 40); }; }
  }

  window.UGArr = {
    VERSION: 1, STYLES: STYLES, MOODS: MOODS, CXS: CXS, LEADS: LEADS, ARCS: ARCS, PLANS: PLANS, PIDS: PIDS, EXTRAS: EXTRAS, LONG: LONG, LONG_OF: LONG_OF,
    MLS: MLS, melodyTracks: melodyTracks, melodyPick: melodyPick, melodyMap: melodyMap, // §353 A69
    MXS: MXS, ROLES: ROLES, HOT_SV: HOT_SV, // §354 A70
    FAV_KEY: FAV_KEY, FAV_MAX: FAV_MAX, favCapture: favCapture, favList: favList, favSave: favSave, favDel: favDel, favGet: favGet, favUse: favUse, favLines: favLines, cleanFx: cleanFx, // §354 A71
    mcls: mcls, style: style, defSet: defSet, cleanSet: cleanSet, melodyOf: melodyOf, design: design, proposals: proposals, plan: plan, apply: apply,
    colorChords: colorChords, post: post, postStrum: postStrum,
    ui: function () { return ui; }, html: html, act: act, bind: bind,
    CMP_L: CMP_L, cmpState: cmpState, cmpStop: cmpStop // §352 A68
  };
})();
