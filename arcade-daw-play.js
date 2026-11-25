// =========================================================
// 究極ゴリラ ゴリラDAW: 🪕 弾いて録る（§346 A35・A36）
//   DAW の伴奏を止めずに、ゴリラウクレレと同じ操作（弦を横切る・タップ）で弾いて、
//   その演奏を DAW の MIDI のクリップにする。時刻は DAW の再生の時計（AudioContext と
//   テンポマップ）だけを使う。ゲームのフレームや自前のタイマーは録る位置に使わない。
//   A36: 録り方（🆕 新しく・➕ 重ねる・🎞️ 別テイク）・🔁 くり返し・MIDI のテイク（clip.ext.mtakes）
//   画面を持たない部分（strum・build・merge・テイクなど）と、パネルの部分（html・bind・head）に分ける。
//   DAW とは host（arcade-daw.js の playHost）だけでつながる。読み取り口 window.UGDawPlay
// =========================================================
(function () {
  "use strict";

  var GAP = 0.012;        // ストロークの弦と弦の間（秒・ゲームの ukeSeqParts と同じ）
  var RING = 2.0;         // 1 本の弦が鳴る長さの上限（秒・同じ弦をもう一度弾いたらそこで止まる）
  var MAX_EV = 4000;      // 1 回の録音で受けとる弦の音の数の上限
  var BARS = 4;           // 録る小節の数（ループの範囲がなければ）
  var MAX_BARS = 16;      // ループの範囲で録るときの上限
  var EARLY = 120;        // 録りはじめより少し早い音（tick・32 分音符ぶん）は頭にそろえる
  var WAIT_MS = 15000;    // 伴奏の準備（サンプルの読みこみ）を待つ上限
  var PREF_KEY = "ultimateGorillaDawPlayV1";
  var DEF_CHORDS = ["C", "Am", "F", "G", "Dm", "Em", "G7", "E7"];
  var GX = [54, 98, 142, 186], GW = 240; // ゲームの弦の位置（UGUkulele が無いときの代わり）
  // §346 A36
  var MAX_TAKES = 8, TAKE_IDS = "ABCDEFGH", TAKE_MAX_BYTES = 256 * 1024; // MIDI のテイク（音符は小さいので 8 個・合計 256KB まで）
  var MAX_PASS = 8;       // 🔁 くり返しの回の上限
  var MAX_PASSES_KEEP = 16; // 重ねた回の raw をしまう上限（古いものから捨てる・音符は捨てない）
  var MON_AHEAD = 0.35;   // 🎵 パターンで弾くの先読み（秒）
  var MON_LOOK = 1.0;     // A36〜A40 一括検証: くり返しで前の回の音を鳴らす先読み（秒）。前の回の音は決まっているので長めに入れる（メインスレッドが 0.5 秒止まると 0.35 秒では抜けた・Chrome で確認）。止めたときはトラックの出口ごと消える
  var LATE_OK = 0.1;      // 遅れた音: 0.1 秒までは すぐ鳴らす（伴奏と同じ）。それより遅いものは鳴らさない（記録は変えない）
  var MODES = ["new", "dub", "take", "punch"]; // §347 A44: punch ＝ ✂️ 部分録り直し（範囲だけ・新しいテイク）
  // §346 A37: ギター 6 弦（標準のチューニング・6 弦 E2 → 1 弦 E4）。弦の場所は 240 の幅に等間隔（左 ＝ 6 弦）
  var GTR_OPEN = [40, 45, 50, 55, 59, 64], GTR_X = [30, 66, 102, 138, 174, 210], CAPO_MAX = 7;
  var INST = {
    uke: { id: "uke", kind: "str", n: 4, icon: "&#x1FA95;", label: "ウクレレ", names: ["4弦 G", "3弦 C", "2弦 E", "1弦 A"], preset: "xm-uke", prog: 140, track: "ウクレレ（弾いた）" },
    gtr: { id: "gtr", kind: "str", n: 6, icon: "&#x1F3B8;", label: "ギター", names: ["6弦 E", "5弦 A", "4弦 D", "3弦 G", "2弦 B", "1弦 E"], preset: "xm-steel", prog: 25, track: "ギター（弾いた）" },
    // §346 A40: 押す・はなすで長さが決まる楽器（keys）と、打点だけの楽器（drum）
    piano: { id: "piano", kind: "keys", n: 0, icon: "&#x1F3B9;", label: "ピアノ", names: [], preset: "xm-warmpiano", prog: 1, track: "ピアノ（弾いた）" },
    drum: { id: "drum", kind: "drum", n: 0, icon: "&#x1F941;", label: "ドラム", names: [], preset: "", prog: -1, track: "ドラム（叩いた）" },
    bass: { id: "bass", kind: "keys", n: 0, icon: "&#x1F50A;", label: "ベース", names: [], preset: "xm-fingerbass", prog: 33, track: "ベース（弾いた）" }
  };
  var INST_ORDER = ["uke", "gtr", "piano", "drum", "bass"];
  var QGRID = 240; // §346 A40: ドラムの「16 分にそろえる」（tick）

  function C() { return window.UGChords || null; }
  function DM() { return window.UGDawModel || null; }
  function U() { return window.UGUkulele || null; }
  function G() { return window.UGGuitar || null; }
  function esc(s) { return String(s === undefined || s === null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function r4(v) { return Math.round(v * 10000) / 10000; }
  function isArr(a) { return Object.prototype.toString.call(a) === "[object Array]"; }
  function isObj(o) { return !!o && typeof o === "object" && !isArr(o); }
  function copy(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  function perfNow() { try { return window.performance && window.performance.now ? window.performance.now() : Date.now(); } catch (e) { return Date.now(); } }
  function maxNotes() { var M = DM(); return M && M.MAX_NOTES ? M.MAX_NOTES : 4000; }

  // ---------- 弦と押さえ方（ゲームの UGChords を使う）----------
  function openOf(lowG) { var c = C(); return c && c.openMidis ? c.openMidis(!!lowG) : [lowG ? 55 : 67, 60, 64, 69]; }
  // 押さえ方 shape（[G, C, E, A] の各弦のフレット・null ＝ 鳴らさない）の s 弦の高さ（鳴らさない弦は null）
  function midiOf(shape, s, lowG) {
    var f = shape ? shape[s] : null;
    if (f === null || f === undefined || !(f >= 0)) { return null; }
    return openOf(lowG)[s] + f;
  }
  // コードの名前 → { name, shape }（いちばん弾きやすい押さえ方・読めない名前は null）
  function shapeOf(name) {
    var c = C(), sp = null, v = null;
    if (!c || !name) { return null; }
    try { sp = c.parse(String(name)); v = sp ? c.voicings(sp) : null; } catch (e) { v = null; }
    if (!v || !v.length) { return null; }
    var sh = isArr(v[0]) ? v[0] : v[0].shape;
    if (!isArr(sh) || sh.length < 4) { return null; }
    return { name: c.name(sp), shape: sh.slice(0, 4) };
  }
  // ストローク → 弦ごとの音 [{ s, m, dt（秒）, v }]。ダウン ＝ 4 弦 G → 1 弦 A（弦の並びの順・音の高さの順ではない）、アップ ＝ 逆で少し弱く
  function strum(shape, lowG, dir, vel) {
    var order = dir === "up" ? [3, 2, 1, 0] : [0, 1, 2, 3], out = [], k = 0, i, v = Math.max(0.05, Math.min(1, (vel || 0.8) * (dir === "up" ? 0.85 : 1)));
    for (i = 0; i < 4; i++) {
      var s = order[i], m = midiOf(shape, s, lowG);
      if (m === null) { continue; }
      out.push({ s: s, m: m, dt: r4(k * GAP), v: r3(v) });
      k++;
    }
    return out;
  }
  function pluck(shape, lowG, s, vel) { var m = midiOf(shape, s, lowG); return m === null ? [] : [{ s: s, m: m, dt: 0, v: r3(Math.max(0.05, Math.min(1, vel || 0.75))) }]; }
  // §346 A37: コードの名前（UGChords で読む）→ ギターの種類（ゴリラギターの GTR_CTYPES の id）
  function gtrQ(parts) {
    var h = {}, i; for (i = 0; parts && i < parts.length; i++) { h[parts[i]] = true; }
    if (h.pow) { return "pow"; }
    if (h.dim7) { return "dim7"; }
    if (h.dim) { return h["7"] ? "m7b5" : "dim"; }
    if (h.aug) { return "aug"; }
    if (h.sus4) { return h["7"] ? "7sus4" : "sus4"; }
    if (h.sus2) { return "sus2"; }
    if (h.m) { return h.M7 ? "mM7" : (h["7"] || h["9"] ? "m7" : (h["6"] ? "m6" : "m")); }
    if (h.M7) { return "M7"; }
    if (h["9"] && !h["7"]) { return "9"; }
    if (h["7"]) { return "7"; }
    if (h["6"]) { return "6"; }
    if (h.add9) { return "add9"; }
    return "maj";
  }
  // コードの名前 → { name, shape（6 弦 → 1 弦のフレット・null ＝ 鳴らさない）}。ゴリラギターの押さえ方（開放の形 → E・A のセーハ）・カポ c ＝ c 半音下の形を c フレット上で
  function gtrShapeOf(name, capo) {
    var c = C(), g = G(), sp = null;
    if (!c || !g || !g.shapeQ || !name) { return null; }
    try { sp = c.parse(String(name)); } catch (e) { sp = null; }
    if (!sp) { return null; }
    var cp = Math.max(0, Math.min(CAPO_MAX, Math.round(Number(capo) || 0))), bass = sp.bass === null || sp.bass === undefined ? -1 : sp.bass, sh;
    try { sh = g.shapeQ((sp.root - cp + 12) % 12, gtrQ(sp.parts), bass >= 0 ? (bass - cp + 12) % 12 : -1); } catch (e2) { sh = null; }
    if (!sh || !isArr(sh.frets) || sh.frets.length !== 6) { return null; }
    return { name: c.name(sp), shape: sh.frets.map(function (f) { return f === null || f === undefined ? null : f + cp; }), capo: cp };
  }
  function gtrMidi(shape, s) { var f = shape ? shape[s] : null; return f === null || f === undefined || !(f >= 0) ? null : GTR_OPEN[s] + f; }
  // ギターのストローク: ダウン ＝ 6 弦 → 1 弦・アップ ＝ 1 弦 → 6 弦（少し弱く）・弦の間 12ms（ゴリラギターと同じ）
  function gtrStrum(shape, dir, vel) {
    var order = dir === "up" ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5], out = [], k = 0, i, v = Math.max(0.05, Math.min(1, (vel || 0.8) * (dir === "up" ? 0.85 : 1)));
    for (i = 0; i < 6; i++) { var s = order[i], m = gtrMidi(shape, s); if (m === null) { continue; } out.push({ s: s, m: m, dt: r4(k * GAP), v: r3(v) }); k++; }
    return out;
  }

  // ---------- 録音の記録（演奏そのもの ＝ raw）→ DAW の音符 ----------
  // raw の 1 つ: [録りはじめの小節の頭からの秒（補正なし）, 弦, 高さ, 強さ]
  function takeNew(lowG, inst, capo, quant, cmode) { var I0 = INST[inst] || INST.uke, tk = { lowG: !!lowG, inst: I0.id, kind: I0.kind, quant: !!quant, capo: Math.max(0, Math.round(Number(capo) || 0)), ev: [], full: false }; if (cmode === "form" && I0.id === "gtr") { tk.cmode = "form"; } return tk; } // A37 実機 QA: cmode ＝ どちらのモードで弾いたか（記録だけ。高さは ev にある）
  function takeHit(tk, s, m, v, rel) {
    if (!tk) { return false; }
    if (tk.ev.length >= MAX_EV) { tk.full = true; return false; }
    if (!(s >= 0 && s <= 5) || !(m >= 0 && m <= 127) || typeof rel !== "number" || !isFinite(rel)) { return false; }
    tk.ev.push([r4(rel), s, Math.round(m), r3(Math.max(0.05, Math.min(1, Number(v) || 0.8)))]);
    tk.rev = (tk.rev || 0) + 1; // 記録が変わった印（くり返しの聞き返しが作りなおす）
    return true;
  }
  // raw → 音符（a からの tick）。compMs ＝ ずれの補正（聞こえる音の遅れ ＋ 手での補正）。a〜b の外は捨てる・b で閉じる
  //   同じ弦: 前の音は次の音の頭で止まる（同じ tick なら前の音は捨てる）。弦の番号は str に（音符と同じ順）
  //   同じ高さの音がほかの弦で鳴ったら、前の音もそこで止める（MIDI で同じ高さの音が重ならないように ＝ 外の音源で音が切れない）
  //   §346 A38: ring ＝ 鳴る長さの上限（秒・省略で RING）。高さが負の記録 ＝ その弦を止めるだけ（音符にしない・コードが変わる所）
  function build(p, raw, a, b, compMs, ring) {
    var M = DM(), out = [], i, j, base = M.tickToSec(p, a), comp = (Number(compMs) || 0) / 1000, RG = ring > 0 ? ring : RING;
    var ev = (raw || []).map(function (e, k) { return { e: e, k: k }; }).filter(function (x) { return isArr(x.e) && typeof x.e[0] === "number" && isFinite(x.e[0]) && x.e[1] >= 0 && x.e[1] <= 5; });
    ev.sort(function (x, y) { return x.e[0] - y.e[0] || x.k - y.k; });
    function tk(sec) { var x = base + sec - comp; return x >= 0 ? Math.round(M.secToTick(p, x)) : Math.round(x * M.bpmAt(p, 0) / 60 * M.PPQ); } /* 曲の頭より前（カウントイン）は負の tick */
    for (i = 0; i < ev.length; i++) {
      var e = ev[i].e, on = tk(e[0]);
      if (e[2] < 0 || on < a - EARLY || on >= b) { continue; }
      if (on < a) { on = a; }
      var off = Math.min(b, tk(e[0] + RG));
      for (j = i + 1; j < ev.length; j++) { if (ev[j].e[1] === e[1]) { off = Math.min(off, Math.max(a, tk(ev[j].e[0]))); break; } }
      for (j = i + 1; j < ev.length; j++) { if (ev[j].e[1] !== e[1] && Math.round(ev[j].e[2]) === Math.round(e[2])) { var oj = tk(ev[j].e[0]); if (oj >= a - EARLY && oj < b) { off = Math.min(off, Math.max(a, oj)); break; } } }
      if (off <= on) { continue; } // 同じ弦をすぐまた弾いた（同じ tick）→ 前の音は捨てる
      out.push({ n: [on - a, off - on, Math.max(0, Math.min(127, Math.round(e[2]))), r3(Math.max(0, Math.min(1, e[3])))], s: e[1], k: i });
    }
    out.sort(function (x, y) { return x.n[0] - y.n[0] || x.n[2] - y.n[2] || x.k - y.k; }); /* DAW と同じ順（時刻 → 高さ ＝ cleanNotes）。同じ時刻の音でも str が音符とずれない */
    return { notes: out.map(function (x) { return x.n; }), str: out.map(function (x) { return x.s; }) };
  }
  function sigOf(notes) { var M = DM(); return M && M.hash ? M.hash(JSON.stringify(notes || [])) : ""; }
  // クリップの演奏の情報（音符を手で直していたら null ＝ 弦の番号は使わない・音はふつうの MIDI のまま）
  //   v1 ＝ 1 回の演奏（A35）・v2 ＝ 重ねた（A36。v3.12 は v1 しか信用しない ＝ v3.12 では「直した」と同じ）
  function perfOf(c) {
    var x = c && c.ext && c.ext.perf;
    if (!x || !isArr(x.str) || !c.notes || x.str.length !== c.notes.length) { return null; }
    if (x.v === 1) { if (!isArr(x.raw)) { return null; } }
    else if (x.v !== 2) { return null; }
    return x.sig === sigOf(c.notes) ? x : null;
  }
  // "ok" 弾いたまま・"edited" 音符を直した（弦の番号は使わない）・"none" 弾いたクリップでない
  function perfState(c) { if (!(c && c.ext && c.ext.perf)) { return "none"; } return perfOf(c) ? "ok" : "edited"; }
  function perfMake(lowG, res, raw, comp, auto, tk) {
    var o = { v: 1, inst: "uke", tun: lowG ? "low" : "high", src: "live", str: res.str.slice(), raw: raw.slice(), comp: Math.round(comp), auto: Math.round(auto), sig: sigOf(res.notes) };
    if (tk && tk.inst === "gtr") { o.inst = "gtr"; o.tun = "std"; o.capo = tk.capo || 0; if (tk.cmode === "form") { o.cmode = "form"; } } // §346 A37（cmode: A37 実機 QA・記録だけ）
    if (tk && INST[tk.inst] && INST[tk.inst].kind !== "str") { o.inst = tk.inst; o.tun = ""; if (tk.kind === "drum") { o.q = tk.quant ? QGRID : 0; } } // §346 A40（str は音符ごとに −1）
    return o;
  }
  function tunOf(tk) { return tk && tk.kind && tk.kind !== "str" ? "" : (tk && tk.inst === "gtr" ? "std" : (tk && tk.lowG ? "low" : "high")); }
  // §346 A40: 押す・はなすの記録 [押した秒, 高さ, 強さ, 長さの秒（押したまま ＝ −1）] → 音符。drum ＝ 長さ 0（quant ＝ 16 分にそろえる）
  //   同じ高さ: 前の音は次の音の頭で止める（同じ tick ＝ 前を捨てる）・ドラムの同じ tick の同じ音 ＝ 強いほう 1 つ
  function buildKeys(p, raw, a, b, compMs, o) {
    var M = DM(), out = [], i, j, base = M.tickToSec(p, a), comp = (Number(compMs) || 0) / 1000, drum = !!(o && o.drum), q = o && o.quant ? QGRID : 0;
    var ev = (raw || []).map(function (e, k) { return { e: e, k: k }; }).filter(function (x) { return isArr(x.e) && typeof x.e[0] === "number" && isFinite(x.e[0]) && x.e[1] >= 0 && x.e[1] <= 127; });
    ev.sort(function (x, y) { return x.e[0] - y.e[0] || x.k - y.k; });
    function tk(sec) { var x = base + sec - comp; return x >= 0 ? Math.round(M.secToTick(p, x)) : Math.round(x * M.bpmAt(p, 0) / 60 * M.PPQ); }
    for (i = 0; i < ev.length; i++) {
      var e = ev[i].e, on = tk(e[0]);
      if (on < a - EARLY || on >= b) { continue; }
      if (q) { on = Math.round(on / q) * q; if (on >= b) { continue; } }
      if (on < a) { on = a; }
      var off = drum ? on : (Number(e[3]) >= 0 ? Math.min(b, tk(e[0] + Number(e[3]))) : b);
      if (!drum && off <= on) { off = Math.min(b, on + 30); if (off <= on) { continue; } }
      out.push({ n: [on - a, off - on, Math.round(e[1]), r3(Math.max(0.05, Math.min(1, Number(e[2]) || 0.8)))], k: i });
    }
    out.sort(function (x, y) { return x.n[0] - y.n[0] || x.n[2] - y.n[2] || x.k - y.k; });
    var keep = [];
    for (i = 0; i < out.length; i++) {
      var n = out[i].n, drop = false;
      for (j = i + 1; j < out.length && out[j].n[0] <= n[0] + Math.max(0, n[1]); j++) {
        if (out[j].n[2] !== n[2]) { continue; }
        if (drum) { if (out[j].n[0] === n[0]) { if (out[j].n[3] < n[3]) { out[j].n[3] = n[3]; } drop = true; } break; }
        if (out[j].n[0] === n[0]) { drop = true; break; }
        if (out[j].n[0] < n[0] + n[1]) { n[1] = out[j].n[0] - n[0]; } break;
      }
      if (!drop) { keep.push(n); }
    }
    return { notes: keep, str: keep.map(function () { return -1; }) };
  }
  // 楽器ごとの作り方（弦 ＝ build・鍵盤とベース ＝ buildKeys・ドラム ＝ buildKeys の打点）
  function buildFor(p, raw, a, b, compMs, tk) {
    var kind = tk && tk.kind ? tk.kind : ((INST[tk && tk.inst] || INST.uke).kind);
    if (kind === "keys") { return buildKeys(p, raw, a, b, compMs, { drum: false }); }
    if (kind === "drum") { return buildKeys(p, raw, a, b, compMs, { drum: true, quant: !!(tk && (tk.quant || tk.q)) }); }
    return build(p, raw, a, b, compMs, tk && tk.ring);
  }

  // ---------- §346 A36: 重ねる（いまの音符は残す・新しい音を足す）----------
  // base / add ＝ { notes（クリップの頭からの tick・DAW の順）, str（弦・わからない ＝ −1）}。
  // いまの音符どうしは変えない。新しい音がかかわる同じ高さの音だけ: 同じ tick ＝ 新しい音を足さない・いまの音の途中 ＝ いまの音をそこで止める・新しい音が後ろの音にかかる ＝ 新しい音を手前で止める
  function merge(base, add) {
    var items = [], byM = {}, i, j, dropped = 0, cut = 0, added = 0, bn = base && base.notes ? base.notes : [], bs = base && base.str ? base.str : [];
    for (i = 0; i < bn.length; i++) { var it = { n: bn[i].slice(), s: typeof bs[i] === "number" ? bs[i] : -1, old: true, k: i, cut: false }; items.push(it); (byM[it.n[2]] = byM[it.n[2]] || []).push(it); }
    var an = add && add.notes ? add.notes : [], as = add && add.str ? add.str : [];
    for (i = 0; i < an.length; i++) {
      var n = an[i].slice(), same = byM[n[2]] || [], dup = false;
      for (j = 0; j < same.length; j++) { if (same[j].n[0] === n[0]) { dup = true; break; } }
      if (dup) { dropped++; continue; }
      for (j = 0; j < same.length; j++) {
        var o = same[j];
        if (o.n[0] < n[0] && o.n[0] + o.n[1] > n[0]) { o.n[1] = n[0] - o.n[0]; if (o.old && !o.cut) { o.cut = true; cut++; } }
        if (o.n[0] > n[0] && n[0] + n[1] > o.n[0]) { n[1] = o.n[0] - n[0]; }
      }
      var ni = { n: n, s: typeof as[i] === "number" ? as[i] : -1, old: false, k: bn.length + i, cut: false };
      items.push(ni); (byM[n[2]] = byM[n[2]] || []).push(ni); added++;
    }
    items.sort(function (x, y) { return x.n[0] - y.n[0] || x.n[2] - y.n[2] || x.k - y.k; });
    return { notes: items.map(function (x) { return x.n; }), str: items.map(function (x) { return x.s; }), added: added, dropped: dropped, cut: cut };
  }
  function shiftNotes(res, dt) { return { notes: res.notes.map(function (n) { return [n[0] + dt, n[1], n[2], n[3]]; }), str: res.str.slice() }; }
  // 重ねた音符の演奏の情報（v2）。passes ＝ 回ごとの raw（off ＝ クリップの頭から録りはじめまでの tick）
  function perfMake2(tun, res, passes, comp, auto) {
    var ps = passes.slice(-MAX_PASSES_KEEP), t0 = ps.length ? ps[0].tun : tun, mix = ps.some(function (x) { return x.tun !== t0; }), i0 = ps.length && ps[0].inst ? ps[0].inst : "uke", imix = ps.some(function (x) { return (x.inst || "uke") !== i0; });
    return { v: 2, inst: imix ? "mix" : i0, tun: mix ? "mix" : (t0 || tun), src: "live", str: res.str.slice(), passes: copy(ps), comp: Math.round(comp), auto: Math.round(auto), sig: sigOf(res.notes) };
  }
  // クリップのいまの演奏の回（信用できるときだけ）
  function passesOfPerf(c) {
    var x = perfOf(c);
    if (!x) { return []; }
    if (x.v === 1) { var I9 = INST[x.inst] || INST.uke; return [{ raw: copy(x.raw), comp: x.comp, auto: x.auto, tun: x.tun, inst: I9.id, kind: I9.kind, quant: !!x.q, off: 0, len: c.len }]; }
    return isArr(x.passes) ? copy(x.passes) : [];
  }
  function strOf(c) { var x = perfOf(c), out = [], i; for (i = 0; c && c.notes && i < c.notes.length; i++) { out.push(x ? x.str[i] : -1); } return out; }
  // raw（録りはじめの小節の頭からの秒・くり返しなら何回分も）→ 回ごとの raw。少し早い音（earlySec まで）は次の回の頭に
  function passesOf(ev, L, earlySec, maxPass) {
    var out = [], i;
    if (!(L > 0)) { return [(ev || []).slice()]; }
    for (i = 0; ev && i < ev.length; i++) {
      var e = ev[i], k = Math.max(0, Math.floor((e[0] + earlySec) / L));
      if (k >= maxPass) { continue; }
      while (out.length <= k) { out.push([]); }
      out[k].push([r4(e[0] - k * L), e[1], e[2], e[3]]);
    }
    return out;
  }

  // ---------- §346 A36: MIDI のテイク（clip.ext.mtakes）----------
  // clip.notes ＝ 使っているテイクの音符・clip.ext.perf ＝ その演奏の情報。使っていないテイクは list[].notes・list[].perf にしまう
  function mtOf(c) { return c && c.ext && c.ext.mtakes !== undefined ? c.ext.mtakes : undefined; }
  // 形が正しいか（おかしければ使わない・消さない）
  function mtValid(mt) {
    if (!isObj(mt) || mt.v !== 1 || !isArr(mt.list) || !mt.list.length || mt.list.length > MAX_TAKES) { return false; }
    var seen = {}, cur = false, i;
    for (i = 0; i < mt.list.length; i++) {
      var t = mt.list[i];
      if (!isObj(t) || typeof t.id !== "string" || !/^[A-H]$/.test(t.id) || seen[t.id]) { return false; }
      seen[t.id] = true;
      if (t.id === mt.cur) { cur = true; } else if (!isArr(t.notes)) { return false; }
    }
    return cur;
  }
  // 画面・テスト用の一覧（データは変えない）。テイクの無いクリップは A ひとつ
  function takesOf(c) {
    var mt = mtOf(c), out = [], i;
    if (!c || c.type !== "midi") { return { ok: false, bad: false, list: [] }; }
    if (mt === undefined) { return { ok: true, bad: false, cur: "A", virtual: true, list: [{ id: "A", name: "テイク A", n: c.notes.length, state: perfState(c), cur: true }] }; }
    if (!mtValid(mt)) { return { ok: false, bad: true, list: [] }; }
    for (i = 0; i < mt.list.length; i++) {
      var t = mt.list[i], isCur = t.id === mt.cur, fake = isCur ? c : { type: "midi", notes: t.notes, ext: t.perf ? { perf: t.perf } : {} };
      out.push({ id: t.id, name: typeof t.name === "string" ? t.name.substring(0, 40) : "テイク " + t.id, n: isCur ? c.notes.length : t.notes.length, state: perfState(fake), cur: isCur, at: Number(t.at) || 0 });
    }
    return { ok: true, bad: false, cur: mt.cur, list: out };
  }
  function takeCount(c) { var mt = mtOf(c); return mt === undefined ? 1 : (mtValid(mt) ? mt.list.length : MAX_TAKES); }
  // §347 A64: アレンジのクリップから「🎞️ もう 1 テイク」できるか（理由 ＝ 録らない）。🎸 バンド・伴奏で作ったクリップは別テイクにしない（コードについてこなくなるので 🎸 で作りなおす）
  function takeWhy(host, cid) {
    var p = host.project(), M = DM(), f = cid ? M.findClip(p, cid) : null, c = f ? f.clip : null, x = c && c.ext ? c.ext : {};
    if (!f) { return "クリップが見つかりません"; }
    if (ui.rec || ui.crec) { return "録っているあいだはできません（いまの録音を終えてから）"; }
    if (c.type !== "midi" || (M.isAudio && M.isAudio(f.track))) { return "MIDI のクリップで使えます"; }
    if (x.band || (x.xgen && x.xgen.pat) || (x.perf && x.perf.src === "gen")) { return "🎸 バンド・伴奏で作ったクリップです。🎸 で作りなおしてください（別テイクにすると、コードを変えてもついてこなくなります）"; }
    var w = clipWhy(p, c) || takeRoomWhy(c);
    if (w) { return w; }
    if (host.frozen && host.frozen(f.track.id)) { return "フリーズしたトラックでは別テイクを録れません（前のテイクが音声で鳴るため。フリーズを解除してから）"; }
    return "";
  }
  // そのクリップの楽器（弾いた記録の楽器・チューニング・カポ ＝ 録ったときと同じ／無ければトラックの音色）・トラック・範囲（クリップ）で 🎞️ 別テイク → すぐカウントイン（A55 の nTake と同じ recStart）
  function takeFromClip(host, cid) {
    var why = takeWhy(host, cid);
    if (why) { return { ok: false, why: why }; }
    var p = host.project(), M = DM(), f = M.findClip(p, cid), x = f.clip.ext && f.clip.ext.perf, inst = x && INST[x.inst] ? x.inst : (M.isDrum(f.track) ? "drum" : instOfTrack(f.track));
    open(host, f.track.id, { cid: cid, mode: "take", inst: inst });
    if (x && INST[inst] && INST[inst].kind === "str") { if (inst === "uke") { ui.lowG = x.tun === "low"; } if (inst === "gtr") { ui.capo = Math.max(0, Math.round(Number(x.capo)) || 0); if (x.cmode === "form") { ui.cmode = "form"; } } }
    ui.last = { cid: cid, moved: false, mode: "take", text: "", re: null };
    if (!recStart(host)) { return { ok: false, why: String(ui.msg || "").replace(/^&#x26A0;&#xFE0F; /, "") || "録りはじめられませんでした" }; }
    return { ok: true, cid: cid, inst: inst };
  }
  function takeRoomWhy(c) {
    var mt = mtOf(c);
    if (mt !== undefined && !mtValid(mt)) { return "このクリップのテイクの情報が読めないので、別テイクは録れません（データは消さずに残しています）"; }
    return takeCount(c) >= MAX_TAKES ? "1 つのクリップのテイクは " + MAX_TAKES + " 個までです（使っていないテイクを外すと録れます）" : "";
  }
  function freeId(mt) { var used = {}, i; for (i = 0; i < mt.list.length; i++) { used[mt.list[i].id] = true; } for (i = 0; i < TAKE_IDS.length; i++) { if (!used[TAKE_IDS.charAt(i)]) { return TAKE_IDS.charAt(i); } } return ""; }
  function curEntry(mt) { var i; for (i = 0; i < mt.list.length; i++) { if (mt.list[i].id === mt.cur) { return mt.list[i]; } } return null; }
  // いまのテイク（クリップの音符・演奏の情報）を一覧の中にしまう（直したままの形で・作りなおさない）
  function stash(c, ent) {
    ent.notes = c.notes.map(function (n) { return n.slice(); });
    if (c.ext && c.ext.perf !== undefined) { ent.perf = copy(c.ext.perf); } else { delete ent.perf; }
  }
  // 一覧のテイクをクリップへ（音符は整えて入れる。整えたら並びが変わったときは、弦の番号は使わない）
  function unstash(c, ent) {
    var M = DM(), notes = M.cleanNotes(ent.notes);
    c.notes = notes;
    if (ent.perf !== undefined && JSON.stringify(notes) === JSON.stringify(ent.notes)) { c.ext.perf = copy(ent.perf); } else if (ent.perf !== undefined) { c.ext.perf = copy(ent.perf); c.ext.perf.sig = ""; } else { delete c.ext.perf; }
    delete ent.notes; delete ent.perf;
  }
  // テイクを足して、それを使う（いまのテイクは前のテイクとして残る）。→ { ok, id } / { ok:false, why }（クリップは元のまま）
  function addTake(c, notes, perf, name, at) {
    var M = DM(), why = takeRoomWhy(c);
    if (why) { return { ok: false, why: why }; }
    if (!c.ext) { c.ext = {}; }
    var keep = { notes: c.notes, perf: c.ext.perf, mt: c.ext.mtakes, had: c.ext.hasOwnProperty("perf"), hadMt: c.ext.hasOwnProperty("mtakes") };
    function back() { c.notes = keep.notes; if (keep.had) { c.ext.perf = keep.perf; } else { delete c.ext.perf; } if (keep.hadMt) { c.ext.mtakes = keep.mt; } else { delete c.ext.mtakes; } }
    var mt = c.ext.mtakes !== undefined ? copy(c.ext.mtakes) : { v: 1, cur: "A", list: [{ id: "A", name: "テイク A", at: 0 }] };
    var ce = curEntry(mt), id = freeId(mt);
    if (!ce || !id) { return { ok: false, why: "テイクを足せませんでした" }; }
    stash(c, ce);
    var cn = M.cleanNotes(notes);
    mt.list.push({ id: id, name: String(name || ("テイク " + id)).substring(0, 40), at: Math.max(0, Math.round(Number(at) || 0)) });
    mt.cur = id;
    c.notes = cn;
    if (perf && JSON.stringify(cn) === JSON.stringify(notes)) { c.ext.perf = copy(perf); c.ext.perf.sig = sigOf(cn); } else { delete c.ext.perf; }
    c.ext.mtakes = mt;
    if (JSON.stringify(mt).length > TAKE_MAX_BYTES) { back(); return { ok: false, why: "テイクのデータが大きすぎます（" + Math.round(TAKE_MAX_BYTES / 1024) + "KB まで・使っていないテイクを外してください）" }; }
    return { ok: true, id: id };
  }
  // テイクを切りかえる（いまのテイクは直したままの形でしまう・選んだテイクをクリップへ）
  function selectTake(c, id) {
    var mt = mtOf(c), i, tgt = null;
    if (!mtValid(mt)) { return { ok: false, why: mt === undefined ? "テイクがありません" : "テイクの情報が読めません（データは消さずに残しています）" }; }
    if (mt.cur === id) { return { ok: true, same: true }; }
    for (i = 0; i < mt.list.length; i++) { if (mt.list[i].id === id) { tgt = mt.list[i]; } }
    if (!tgt) { return { ok: false, why: "テイク " + id + " が見つかりません" }; }
    var from = mt.cur;
    stash(c, curEntry(mt));
    unstash(c, tgt);
    mt.cur = id;
    return { ok: true, from: from, to: id };
  }
  // 使っていないテイクを外す（最後の 1 つになったら、ふつうのクリップに）
  function removeTake(c, id) {
    var mt = mtOf(c), i;
    if (!mtValid(mt)) { return { ok: false, why: "テイクがありません" }; }
    if (mt.cur === id) { return { ok: false, why: "使っているテイクは外せません（ほかのテイクを使ってから）" }; }
    for (i = 0; i < mt.list.length; i++) { if (mt.list[i].id === id) { mt.list.splice(i, 1); if (mt.list.length === 1) { delete c.ext.mtakes; } return { ok: true }; } }
    return { ok: false, why: "テイク " + id + " が見つかりません" };
  }
  // 重ねる・別テイクに使えるクリップか（"" ＝ 使える）
  function clipWhy(p, c) {
    var M = DM();
    if (!c || c.type !== "midi") { return "MIDI のクリップではありません"; }
    if (c.offset || c.loop) { return "頭を切った・ループのクリップには使えません"; }
    var bars = M.tickToBar(p, c.start + c.len - 1).bar - M.tickToBar(p, c.start).bar + 1;
    if (bars > MAX_BARS) { return MAX_BARS + " 小節より長いクリップには使えません（ループの範囲を決めると、その所に重ねられます）"; }
    return "";
  }

  // ---------- §346 A38: 白玉のコード → 弦ごとのストローク ----------
  var GEN_GRP = 60, GEN_MAX_BARS = 64, GEN_RING = 3600;
  // クリップの白玉 → [{ a, b（曲の tick）, name }]（同じ頃 ＝ 60 tick 以内に始まる 2 つ以上の音名のかたまり → detectNotes）
  function chordSegs(p, c) {
    var cc = C(), out = [], i, g = null, groups = [];
    if (!cc || !cc.detectNotes || !c || c.type !== "midi") { return out; }
    var ns = c.notes.filter(function (n) { var r0 = n[0] - (c.offset || 0); return r0 >= 0 && r0 < c.len; }).slice().sort(function (x, y) { return x[0] - y[0]; });
    for (i = 0; i < ns.length; i++) {
      var r1 = ns[i][0] - (c.offset || 0);
      if (!g || r1 - g.t > GEN_GRP) { g = { t: r1, ms: [], end: r1 }; groups.push(g); }
      g.ms.push(ns[i][2]); g.end = Math.max(g.end, r1 + ns[i][1]);
    }
    for (i = 0; i < groups.length; i++) {
      var gr = groups[i], pcs = {}, k, n = 0;
      for (k = 0; k < gr.ms.length; k++) { if (!pcs[gr.ms[k] % 12]) { pcs[gr.ms[k] % 12] = true; n++; } }
      if (n < 2) { continue; }
      var det = null; try { det = cc.detectNotes(gr.ms); } catch (e) { det = null; }
      if (!det || !det.name || !cc.parse(det.name)) { continue; }
      out.push({ a: c.start + gr.t, b: c.start + Math.min(c.len, Math.max(gr.end, gr.t + 1)), name: det.name });
    }
    for (i = 0; i < out.length; i++) { if (i + 1 < out.length) { out[i].b = out[i + 1].a; } else { out[i].b = Math.max(out[i].b, Math.min(c.start + c.len, out[i].b)); } }
    return out.filter(function (x) { return x.b > x.a; });
  }
  // 曲のコード（🎼）→ 小節ごとの [{ a, b, name }]（a〜b の中・コードの無い小節は飛ばす）
  function songSegs(p, a, b) {
    var X = window.UGXmas, M = DM(), out = [];
    if (!X || !X.songChords) { return out; }
    var sc = X.songChords(p), keys = Object.keys(sc).map(Number).sort(function (x, y) { return x - y; }), i;
    for (i = 0; i < keys.length; i++) {
      var s0 = M.barToTick(p, keys[i]), s1 = M.barToTick(p, keys[i] + 1);
      if (s1 <= a || s0 >= b) { continue; }
      out.push({ a: Math.max(a, s0), b: Math.min(b, s1), name: X.chordName(p, sc[keys[i]]) });
    }
    return out;
  }
  // ---------- §346 A39: 演奏のパターン（ゴリラウクレレ・ゴリラギターのパターン ＋ 複合拍子 6/8・12/8）----------
  // [id, 名前, 種類（s ＝ ストローク・a ＝ アルペジオ）, 拍子（any ＝ どれでも・4 ＝ 4/4 など単純拍子・3 ＝ 3/4・c ＝ 6/8・9/8・12/8）, マス（1 小節。c は付点 4 分 ＝ 8 分 3 つが 1 拍）]
  //   マスの字: D ダウン・U アップ・d u 弱く・s 短いアップ（＝ 弱いアップ）・x ミュート（MIDI にできないので休み）・- 休み・B いちばん低い弦・P ピンチ（B ＋ 1 弦）・1〜6 弦の番号（1 ＝ いちばん高い弦）
  var PATS = [
    ["whole", "ジャーン（コードが変わる所で 1 回）", "s", "any", ""], ["beat", "拍ごとにダウン", "s", "any", ""], ["du8", "8 分ダウンアップ", "s", "any", ""], ["folk", "フォーク（島のストローク）", "s", "any", ""],
    ["pop8", "ポップス", "s", "4", "D-DUD-DU"], ["ballad", "バラード", "s", "4", "D---D-DU"], ["tame", "ためて", "s", "4", "D--UD-DU"], ["two", "2 つずつ", "s", "4", "DDUUDDUU"],
    ["run", "走り出し", "s", "4", "D-D-DUDU"], ["beat16", "16 ビート", "s", "4", "D-DUxUDUD-DUxUDU"], ["sync", "シンコペーション", "s", "4", "D--D--D-D-DUxUDU"], ["reggae", "裏打ち（レゲエ風）", "s", "4", "xUxUxUxU"],
    ["shuf", "シャッフル（3 連）", "s", "4", "D-UD-UD-UD-U"], ["blues", "ブルース（3 連）", "s", "4", "D--D-UD--D-U"],
    ["arpUp", "アルペジオ（B・3・2・3）", "a", "4", "B3231323"], ["arpSlow", "アルペジオ（ゆっくり）", "a", "4", "B-3-2-1-"], ["arpWave", "アルペジオ（行ったり来たり）", "a", "4", "B3212321"],
    ["travis", "トラヴィス風", "a", "4", "B3P2B3P2"], ["bossa", "ボサノバ風", "a", "4", "P-21-P21"], ["arpStrum", "アルペジオ＋ストローク", "a", "4", "B-21D-DU"],
    ["waltz", "ワルツ", "s", "3", "D-DUDU"], ["waltzB", "ズン・チャッ・チャッ", "a", "3", "B-D-D-"], ["arp3", "3 拍子のアルペジオ", "a", "3", "B32323"], ["pinch3", "ワルツ（ピンチ）", "a", "3", "P-2121"],
    ["c8", "付点 4 分ダウン（6/8・12/8）", "s", "c", "D--"], ["cfolk", "6/8 ダウン・アップ", "s", "c", "D-U"], ["cddu", "6/8 ダウン・ダウン・アップ", "s", "c", "DDU"], ["crock", "ロッカバラード（6/8・12/8）", "s", "c", "D-dD-dD-dDUD"],
    ["cshuf", "12/8 シャッフル", "s", "c", "D-UD-UD-UD-U"], ["carp", "6/8 アルペジオ", "a", "c", "B32123"], ["carpP", "6/8 アルペジオ（ピンチ）", "a", "c", "P-2P-2"], ["carp12", "12/8 アルペジオ（ひろがり）", "a", "c", "B32123B32121"]
  ];
  function patOf(id) { var i; for (i = 0; i < PATS.length; i++) { if (PATS[i][0] === id) { return PATS[i]; } } return PATS[3]; }
  function isComp(mt) { return !!mt && mt.den === 8 && mt.num % 3 === 0 && mt.num > 3; }
  // その拍子で使えるパターン（4/4 のパターンを 6/8 に伸ばさない）
  function patsFor(mt) { var c = isComp(mt), k = c ? "c" : (mt && mt.num === 3 && mt.den === 4 ? "3" : "4"); return PATS.filter(function (x) { return x[3] === "any" || x[3] === k || (k === "4" && x[3] === "4"); }); }
  // 1 つのコードの区間のストローク・アルペジオ [{ t, dir（down・up）| arp（B・P・数字）, acc, soft }]（小節ごとに拍子とパターンを見る・テンポが変わってもマスは tick）
  //   opt.lead ＝ false: 区間の頭に足すダウンをしない（パターンで弾くとき）
  //   §347 A41: opt.dens（0 ＝ 拍の頭だけ・1 ＝ パターンのまま・2 ＝ 空いている 8 分の裏に弱いアップ）・opt.sv（強さの倍率）。どちらも無ければ前と同じ
  function strokesIn(p, seg, pat, opt) {
    var out = strokesIn0(p, seg, pat, opt), dens = opt && opt.dens !== undefined && opt.dens !== null ? Number(opt.dens) : 1, sv = opt && Number(opt.sv) > 0 ? Number(opt.sv) : 1, i;
    if (dens === 0 && out.length > 1) { var first = out[0]; out = out.filter(function (x) { return x.onBeat; }); if (!out.length || out[0].t !== first.t) { out.unshift(first); } }
    if (sv !== 1) { for (i = 0; i < out.length; i++) { out[i].acc = r3(Math.max(0.05, Math.min(1.4, out[i].acc * sv))); if (out[i].my) { out[i].my.v = r3(Math.max(0.05, Math.min(1, out[i].my.v * sv))); } } }
    for (i = 0; i < out.length; i++) { delete out[i].onBeat; }
    // §347 A49: グルーヴ（スイング・x/4 の 8 分の裏のストロークを後ろへ。ストロークの時刻ごと動かす ＝ 弦の時間差はそのまま）
    var gv = opt && Number(opt.gv) > 0 ? Math.min(100, Number(opt.gv)) : 0;
    if (gv > 0) {
      var M = DM(), X0 = window.UGXmas, sw = X0 && X0.swingTicks ? X0.swingTicks(gv) : Math.round(160 * gv / 100);
      for (i = 0; i < out.length; i++) { var b0g = M.barToTick(p, M.tickToBar(p, out[i].t).bar - 1), mg = M.meterAt(p, b0g); if (mg.den !== 4) { continue; } var btg = M.PPQ * 4 / mg.den, rg = (out[i].t - b0g) % btg; if (Math.abs(rg - btg / 2) <= 10) { out[i].t += sw; } }
    }
    return out;
  }
  function strokesIn0(p, seg, pat, opt) {
    var myp = myPatOf(pat, opt); if (myp) { return myStrokes(p, seg, myp, opt); } // §347 A43: 自分のパターン（"my:id"・opt.my）
    var M = DM(), out = [], PPQ = M.PPQ, bar = M.tickToBar(p, seg.a).bar - 1, guard = 0, pd = patOf(pat), more = !!(opt && Number(opt.dens) === 2);
    if (pd[0] === "whole") { return [{ t: seg.a, dir: "down", acc: 1, onBeat: true }]; }
    while (guard++ < 1000) {
      var b0 = M.barToTick(p, bar), b1 = M.barToTick(p, bar + 1), mt = M.meterAt(p, b0), comp = isComp(mt), beat = comp ? PPQ * 3 / 2 : Math.round(PPQ * 4 / (mt.den || 4)), k, t, cells, cd;
      if (b0 >= seg.b) { break; }
      var cls = comp ? "c" : (mt.num === 3 && mt.den === 4 ? "3" : "4"), use = pd;
      if (use[3] !== "any" && use[3] !== cls) { use = comp ? patOf("cfolk") : patOf("folk"); } // 拍子に合わないパターン → その拍子のふつうのストローク
      if (use[3] === "any") {
        if (use[0] === "beat") { cells = comp ? "D--" : "D-"; }
        else if (use[0] === "du8") { cells = comp ? "DUD" : "DU"; }
        else { cells = comp ? "D-U" : (mt.num === 4 && mt.den === 4 ? "D-DU-UDU" : (mt.num === 3 && mt.den === 4 ? "D-DUDU" : "DU")); }
      } else { cells = use[4]; }
      // マスの長さ: 複合拍子 ＝ 8 分（3 つで 1 拍）・単純拍子 ＝ マスの数 ÷ その拍子の拍の数（4/4 の 8 マス ＝ 8 分・12 マス ＝ 3 連・16 マス ＝ 16 分）
      if (comp) { cd = PPQ / 2; }
      else { var per = cells.length === 2 ? 2 : (use[3] === "3" ? cells.length / 3 : (use[3] === "4" || cells.length % 4 === 0 ? cells.length / 4 : 2)); cd = beat / Math.max(1, per); }
      for (k = 0; (t = Math.round(b0 + k * cd)) < b1; k++) {
        if (t < seg.a || t >= seg.b) { continue; }
        var ch = cells.charAt(k % cells.length), into = t - b0, acc = into === 0 ? 1 : (into % beat === 0 ? (comp && mt.num >= 12 && (into / beat) % 2 === 1 ? 0.92 : 0.86) : 0.72), ob = into % beat === 0;
        if (ch === "D" || ch === "d") { out.push({ t: t, dir: "down", acc: acc * (ch === "d" ? 0.65 : 1), onBeat: ob }); }
        else if (ch === "U" || ch === "u" || ch === "s") { out.push({ t: t, dir: "up", acc: acc * (ch === "U" ? 1 : 0.65), onBeat: ob }); }
        else if (ch === "B" || ch === "P" || (ch >= "1" && ch <= "6")) { out.push({ t: t, arp: ch, acc: acc, onBeat: ob }); }
      }
      // §347 A41: 密度「多い」＝ ストロークのパターンなら、空いている 8 分の裏に弱いアップ
      if (more && use[2] === "s") {
        var e8 = comp ? PPQ / 2 : beat / 2, q;
        for (q = 0; (t = Math.round(b0 + q * e8)) < b1; q++) {
          if (t < seg.a || t >= seg.b || (t - b0) % beat === 0) { continue; }
          if (!out.some(function (x) { return Math.abs(x.t - t) < 30; })) { out.push({ t: t, dir: "up", acc: 0.72 * 0.65, onBeat: false }); }
        }
        out.sort(function (x, y) { return x.t - y.t; });
      }
      bar++;
    }
    var midBar = seg.a !== M.barToTick(p, M.tickToBar(p, seg.a).bar - 1);
    if (!(opt && opt.lead === false) && (!out.length || (out[0].t - seg.a >= GEN_GRP && midBar))) { out.unshift({ t: seg.a, dir: "down", acc: 0.92, onBeat: true }); } // 拍の途中で変わったコードにもダウン
    return out;
  }
  // アルペジオの字 → 弦（n 本・shape の押さえ方・mid ＝ 弦 → 高さ）。B ＝ いちばん低い音の弦・数字 ＝ 弦の番号（1 ＝ いちばん高い弦）・P ＝ B と 1 弦
  function arpStrings(tok, n, shape, mid) {
    var s, lo = -1, lm = 999;
    for (s = 0; s < n; s++) { var m0 = mid(shape, s); if (m0 !== null && m0 < lm) { lm = m0; lo = s; } }
    if (tok === "B") { return lo >= 0 ? [lo] : []; }
    if (tok === "P") { var top = mid(shape, n - 1) !== null ? n - 1 : -1; return [lo, top].filter(function (x, i, a) { return x >= 0 && a.indexOf(x) === i; }); }
    var d = Number(tok), idx = n - d;
    return d >= 1 && d <= n && mid(shape, idx) !== null ? [idx] : [];
  }
  // 1 つのストローク・アルペジオ → 弦ごとの音 [{ s, m, dt, v }]（弾いたときと同じ）
  function strokeHits(st, inst, shape, lowG) {
    if (st.my) { return myHits(st, inst, shape, lowG); } // §347 A43
    var vel = 0.86 * st.acc, mid = inst === "gtr" ? gtrMidi : function (sh, s0) { return midiOf(sh, s0, lowG); };
    if (st.dir) { return inst === "gtr" ? gtrStrum(shape, st.dir, vel) : strum(shape, lowG, st.dir, vel); }
    var ss = arpStrings(st.arp, inst === "gtr" ? 6 : 4, shape, mid), out = [], i;
    for (i = 0; i < ss.length; i++) { out.push({ s: ss[i], m: mid(shape, ss[i]), dt: 0, v: r3(Math.max(0.05, Math.min(1, vel * 0.85))) }); }
    return out;
  }
  // 区間 → 弦ごとの記録（弾いたときと同じ [秒, 弦, 高さ, 強さ]）。コードが変わる所で全部の弦を止める（高さ −1）
  function genRaw(p, segs, a, pat, inst, capo, lowG, opt) {
    var M = DM(), raw = [], skip = [], i, k, j, n = inst === "gtr" ? 6 : 4, base = M.tickToSec(p, a);
    for (i = 0; i < segs.length; i++) {
      var sg = segs[i], sh = inst === "gtr" ? gtrShapeOf(sg.name, capo) : shapeOf(sg.name);
      if (!sh) { if (skip.indexOf(sg.name) < 0) { skip.push(sg.name); } continue; }
      var sts = strokesIn(p, sg, pat, opt); // §347 A41: opt（密度・強さ）。無ければ前と同じ
      for (k = 0; k < sts.length; k++) {
        var list = strokeHits(sts[k], inst, sh.shape, lowG), rel = M.tickToSec(p, sts[k].t) - base;
        for (j = 0; j < list.length; j++) { raw.push([r4(rel + list[j].dt), list[j].s, list[j].m, list[j].v]); }
      }
      var relE = r4(M.tickToSec(p, sg.b) - base);
      for (j = 0; j < n; j++) { raw.push([relE, j, -1, 0]); }
    }
    return { raw: raw, skip: skip };
  }
  // 元と範囲（→ { ok, segs, a, b, from, why }）
  function genPlan(host) {
    var p = host.project(), M = DM(), segs, a, b;
    if (ui.gsrc === "clip") {
      var f = ui.gcid ? M.findClip(p, ui.gcid) : null;
      if (!f || f.clip.type !== "midi") { return { ok: false, why: "白玉のクリップを選んでください" }; }
      segs = chordSegs(p, f.clip);
      if (!segs.length) { return { ok: false, why: "このクリップには和音（同じ頃に始まる 2 つ以上の音）がありません" }; }
      a = f.clip.start; b = f.clip.start + f.clip.len;
      if (M.tickToBar(p, b - 1).bar - M.tickToBar(p, a).bar + 1 > GEN_MAX_BARS) { return { ok: false, why: GEN_MAX_BARS + " 小節より長いクリップには使えません" }; }
      return { ok: true, segs: segs, a: a, b: b, from: "clip", clip: f.clip.id };
    }
    var lr = M.loopRange(p);
    if (p.practice && p.practice.loopOn && lr.b > lr.a) { a = lr.a; b = lr.b; }
    else { var all = songSegs(p, 0, Infinity); if (!all.length) { return { ok: false, why: "曲のコード（🎼）がありません（🎄 でコードを決めるか、🎹 クリップの白玉 を選んでください）" }; } a = M.barToTick(p, M.tickToBar(p, all[0].a).bar - 1); b = all[all.length - 1].b; }
    b = Math.min(b, M.barToTick(p, M.tickToBar(p, a).bar - 1 + GEN_MAX_BARS));
    segs = songSegs(p, a, b);
    if (!segs.length) { return { ok: false, why: "この範囲に曲のコードがありません" }; }
    return { ok: true, segs: segs, a: a, b: b, from: "song", clip: "" };
  }
  // 白玉のある MIDI のクリップ（ドラム・オーディオでないトラック）
  function genClips(host) {
    var p = host.project(), out = [], i, j;
    for (i = 0; i < p.tracks.length; i++) { var t = p.tracks[i]; if (!trackOk(t)) { continue; } for (j = 0; j < t.clips.length; j++) { var c = t.clips[j]; if (c.type === "midi" && c.notes.length >= 2 && c.notes.length <= 4000 && chordSegs(p, c).length) { out.push({ t: t, c: c }); } } }
    return out;
  }
  // 作って、新しいトラックの新しいクリップに置く（元は変えない・↶ 1 回）
  function genPlace(host) {
    var p = host.project(), gp = genPlan(host), I0 = IN();
    if (!gp.ok) { return { ok: false, why: gp.why }; }
    var my = myPatOf(ui.gpat), ring = my ? RING : GEN_RING, gr = genRaw(p, gp.segs, gp.a, ui.gpat, ui.inst, ui.capo, ui.lowG, { anchor: DM().tickToBar(p, gp.a).bar - 1 }), res = build(p, gr.raw, gp.a, gp.b, 0, ring); // §347 A43: 自分のパターン
    if (!res.notes.length) { return { ok: false, why: "弾ける押さえ方のコードがありませんでした" + (gr.skip.length ? "（" + gr.skip.slice(0, 4).join("・") + "）" : "") }; }
    if (res.notes.length > maxNotes()) { return { ok: false, why: "音符が多すぎます（" + maxNotes() + " 個まで・範囲を短くしてください）" }; }
    var tk0 = { inst: ui.inst, capo: ui.capo, lowG: ui.lowG, cmode: formMode() ? "form" : "" }, perf = perfMake(ui.lowG, res, gr.raw, 0, 0, tk0);
    perf.src = "gen"; perf.ring = ring; perf.gen = { from: gp.from, pat: ui.gpat, clip: gp.clip }; if (my) { perf.gen.my = copy(my); }
    var pr = host.place({ tid: "", a: gp.a, len: gp.b - gp.a, notes: res.notes, perf: perf, name: "🪄 " + gp.segs.slice(0, 4).map(function (x) { return x.name; }).join("→") + (gp.segs.length > 4 ? "…" : ""), preset: I0.preset, tname: I0.label + "（コードから）" });
    if (!pr.ok) { return pr; }
    pr.skip = gr.skip; pr.segs = gp.segs.length;
    return pr;
  }
  // §347 A41: 画面のないストロークの生成（🎸 バンド伴奏から呼ぶ・曲は変えない）
  //   o = { segs: [{ a, b, name }], a, b, pat, inst（"gtr"・"uke"）, capo, lowG, dens, sv, anchor, from } → { ok, why, notes（a からの tick）, str, perf, skip }
  function strumMake(p, o) {
    var inst = o && o.inst === "gtr" ? "gtr" : "uke", cp = inst === "gtr" ? Math.max(0, Math.min(CAPO_MAX, Math.round(Number(o.capo) || 0))) : 0, lowG = inst === "uke" && !!o.lowG;
    if (!o || !isArr(o.segs) || !o.segs.length || !(o.b > o.a)) { return { ok: false, why: "コードの区間がありません" }; }
    var my = myPatOf(o.pat, o), ring = my ? RING : GEN_RING, gr = genRaw(p, o.segs, o.a, o.pat, inst, cp, lowG, { dens: o.dens, sv: o.sv, anchor: o.anchor, my: my, gv: o.gv }), res = build(p, gr.raw, o.a, o.b, 0, ring); // §347 A43: 自分のパターンは弾いたときと同じ鳴る長さ（2 秒まで）
    if (!res.notes.length) { return { ok: false, why: "弾ける押さえ方のコードがありませんでした" + (gr.skip.length ? "（" + gr.skip.slice(0, 4).join("・") + "）" : ""), skip: gr.skip }; }
    if (res.notes.length > maxNotes()) { return { ok: false, why: "音符が多すぎます（" + maxNotes() + " 個まで）", skip: gr.skip }; }
    var perf = perfMake(lowG, res, gr.raw, 0, 0, { inst: inst, capo: cp, lowG: lowG });
    perf.src = "gen"; perf.ring = ring; perf.gen = { from: o.from || "band", pat: typeof o.pat === "string" ? o.pat : "" };
    if (my) { perf.gen.my = copy(my); } // §347 A43: 自分のパターンの中身（ほかの端末でも作りなおせる）
    if (Number(o.gv) > 0) { perf.gen.gv = Math.round(Number(o.gv)); } // §347 A49
    return { ok: true, notes: res.notes, str: res.str, perf: perf, skip: gr.skip };
  }

  // ---------- §347 A43: 自分の演奏をパターンにする（ストロークの位置・向き・強さ・弦の選び方・こする速さ）----------
  // パターン { v: 1, id, name, inst（uke・gtr）, num, den, bars, tpb（1 小節の tick）, st: [[小節の頭からの tick, 字（D・U・B・1〜6）, 強さ, 弦の間の ms, 弦の選び方（a ＝ 全部・lK ＝ 低い側から K 本・hK ＝ 高い側から K 本）]], src（元のコードの名前）, at }
  var MYPAT_KEY = "ultimateGorillaDawStrumV1", MYPAT_MAX = 24, MYPAT_ST = 256, MY_GRP = 0.05, MY_SPAN = 0.15;
  function myPatClean(o) {
    if (!isObj(o) || o.v !== 1 || typeof o.id !== "string" || !/^[A-Za-z0-9_-]{1,24}$/.test(o.id)) { return null; }
    var num = Math.round(Number(o.num)), den = Math.round(Number(o.den)), bars = Math.round(Number(o.bars)), tpb = Math.round(Number(o.tpb));
    if (!(num >= 1 && num <= 32) || [2, 4, 8, 16].indexOf(den) < 0 || [1, 2, 4].indexOf(bars) < 0 || !(tpb > 0) || !isArr(o.st)) { return null; }
    var st = [], i;
    for (i = 0; i < o.st.length && st.length < MYPAT_ST; i++) {
      var s = o.st[i];
      if (!isArr(s) || !(s[0] >= 0 && s[0] < tpb * bars) || !/^(D|U|B|[1-6])$/.test(String(s[1])) || !/^(a|[lh][1-6])$/.test(String(s[4]))) { continue; }
      st.push([Math.round(s[0]), String(s[1]), r3(Math.max(0.05, Math.min(1, Number(s[2]) || 0.8))), Math.round(Math.max(0, Math.min(60, Number(s[3]) || 0))), String(s[4])]);
    }
    if (!st.length) { return null; }
    st.sort(function (a, b) { return a[0] - b[0]; });
    return { v: 1, id: o.id, name: String(o.name || "自分のパターン").substring(0, 30), inst: o.inst === "gtr" ? "gtr" : "uke", num: num, den: den, bars: bars, tpb: tpb, st: st, src: String(o.src || "").substring(0, 16), at: Number(o.at) || 0 };
  }
  function myPats() {
    var o = null; try { o = JSON.parse(window.localStorage.getItem(MYPAT_KEY) || "null"); } catch (e) { o = null; }
    if (!isObj(o) || o.v !== 1 || !isArr(o.items)) { return []; }
    return o.items.map(myPatClean).filter(function (x) { return !!x; }).slice(0, MYPAT_MAX);
  }
  function myPatPut(list) { try { window.localStorage.setItem(MYPAT_KEY, JSON.stringify({ v: 1, items: list.slice(0, MYPAT_MAX) })); return true; } catch (e) { return false; } }
  function myPatGet(id) { var l = myPats(), i; for (i = 0; i < l.length; i++) { if (l[i].id === id) { return l[i]; } } return null; }
  function myPatSave(pt) {
    var c = myPatClean(pt), l = myPats();
    if (!c) { return { ok: false, why: "パターンの形がおかしいです" }; }
    if (l.length >= MYPAT_MAX && !l.some(function (x) { return x.id === c.id; })) { return { ok: false, why: "自分のパターンは " + MYPAT_MAX + " 個までです（使わないものを 🗑 で外してください）" }; }
    l = l.filter(function (x) { return x.id !== c.id; }); l.unshift(c);
    return myPatPut(l) ? { ok: true, pat: c } : { ok: false, why: "この端末に保存できませんでした（プライベートブラウズ・容量）" };
  }
  function myPatDel(id) { var l = myPats(), n = l.length; l = l.filter(function (x) { return x.id !== id; }); return l.length < n && myPatPut(l); }
  function myPatFits(my, m) { return !!(my && m && my.num === m.num && my.den === m.den); }
  function myPatOf(pat, opt) { if (opt && opt.my) { return myPatClean(opt.my); } return typeof pat === "string" && pat.indexOf("my:") === 0 ? myPatGet(pat.substring(3)) : null; }
  // 弾いて録ったクリップ（ウクレレ・ギター）の o.bar（クリップの中の何小節目・1 から）から o.bars 小節 → パターン（保存はしない）
  function myPatExtract(p, c, o) {
    var M = DM(), x = c && c.ext && c.ext.perf;
    if (!c || c.type !== "midi" || !isArr(c.notes) || !c.notes.length) { return { ok: false, why: "弾いて録った MIDI のクリップを選んでください" }; }
    var inst = x && (x.inst === "gtr" || x.inst === "uke") ? x.inst : (o && (o.inst === "gtr" || o.inst === "uke") ? o.inst : "");
    if (!inst) { return { ok: false, why: x && x.inst === "mix" ? "ウクレレとギターを重ねたクリップからは作れません" : "ウクレレ・ギターで弾いて録ったクリップを選んでください" }; }
    var pf = perfOf(c), N = inst === "gtr" ? 6 : 4, bars = [1, 2, 4].indexOf(Math.round(Number(o && o.bars))) >= 0 ? Math.round(Number(o.bars)) : 1, bi = Math.max(1, Math.round(Number(o && o.bar) || 1)) - 1;
    var cb0 = M.tickToBar(p, c.start).bar - 1, w0 = M.barToTick(p, cb0 + bi), w1 = M.barToTick(p, cb0 + bi + bars), m0 = M.meterAt(p, w0), k;
    if (w0 < c.start || w1 > c.start + c.len) { return { ok: false, why: "クリップの外です（" + (bi + 1) + "〜" + (bi + bars) + " 小節目はクリップに入っていません）" }; }
    for (k = 1; k < bars; k++) { var mk = M.meterAt(p, M.barToTick(p, cb0 + bi + k)); if (mk.num !== m0.num || mk.den !== m0.den) { return { ok: false, why: "途中で拍子が変わります（拍子のそろう所を選んでください）" }; } }
    var ns = [], i;
    for (i = 0; i < c.notes.length; i++) { var n = c.notes[i], at = c.start + n[0] - (c.offset || 0); if (at >= w0 && at < w1) { ns.push({ at: at, sec: M.tickToSec(p, at), m: n[2], v: n[3], s: pf && typeof pf.str[i] === "number" && pf.str[i] >= 0 ? pf.str[i] : -1, k: i }); } }
    if (!ns.length) { return { ok: false, why: "この所に音がありません" }; }
    ns.sort(function (a, b) { return a.at - b.at || a.k - b.k; });
    var groups = [], g = null;
    for (i = 0; i < ns.length; i++) {
      var e = ns[i];
      if (!g || e.sec - g[g.length - 1].sec > MY_GRP || e.sec - g[0].sec > MY_SPAN || (e.s >= 0 && g.some(function (q) { return q.s === e.s; }))) { g = []; groups.push(g); }
      g.push(e);
    }
    var known = ns.every(function (q) { return q.s >= 0; }), Pset = {}, lo = 99, hi = -1, pmin = 999, maxN = 0;
    ns.forEach(function (q) { if (q.s >= 0) { Pset[q.s] = 1; lo = Math.min(lo, q.s); hi = Math.max(hi, q.s); } pmin = Math.min(pmin, q.m); });
    groups.forEach(function (q) { maxN = Math.max(maxN, q.length); });
    var pitches = ns.map(function (q) { return q.m; }).filter(function (m, j, a) { return a.indexOf(m) === j; }).sort(function (a, b) { return b - a; });
    var st = [], nP = Object.keys(Pset).length, dn = 0, up = 0;
    for (i = 0; i < groups.length && st.length < MYPAT_ST; i++) {
      var q = groups[i], n0 = q.length, f = q[0], l = q[n0 - 1], v = 0, tok, cov = "a";
      q.forEach(function (z) { v = Math.max(v, z.v); });
      if (n0 === 1) {
        if (known) { tok = f.s === lo ? "B" : String(Math.max(1, Math.min(N, N - f.s))); }
        else { tok = f.m === pmin ? "B" : String(Math.max(1, Math.min(N, pitches.indexOf(f.m) + 1))); }
      } else {
        tok = known ? (f.s < l.s ? "D" : "U") : (f.m <= l.m ? "D" : "U");
        if (tok === "D") { dn++; } else { up++; }
        var S = known ? q.map(function (z) { return z.s; }) : null, hasLo = known ? S.indexOf(lo) >= 0 : q.some(function (z) { return z.m === pmin; }), hasHi = known ? S.indexOf(hi) >= 0 : q.some(function (z) { return z.m === pitches[0]; });
        if (!(known ? n0 >= nP : n0 >= maxN)) { cov = (hasLo || !hasHi ? "l" : "h") + Math.min(6, n0); if (hasLo && hasHi) { cov = "a"; } }
      }
      st.push([f.at - w0, tok, r3(v), n0 > 1 ? Math.round(Math.max(2, Math.min(60, (l.sec - f.sec) / (n0 - 1) * 1000))) : 0, cov]);
    }
    var cc = C(), src = ""; try { var dt = cc && cc.detectNotes ? cc.detectNotes(ns.map(function (q) { return q.m; })) : null; src = dt && dt.name ? dt.name : ""; } catch (e2) { src = ""; }
    var id = "m" + Date.now().toString(36).slice(-6) + Math.floor(Math.random() * 1296).toString(36);
    var pt = myPatClean({ v: 1, id: id, name: (o && o.name ? String(o.name) : "自分のパターン" + (src ? "（" + src + "）" : "")).substring(0, 30), inst: inst, num: m0.num, den: m0.den, bars: bars, tpb: M.ticksPerBar(m0), st: st, src: src, at: Date.now() });
    if (!pt) { return { ok: false, why: "パターンにできませんでした" }; }
    return { ok: true, pat: pt, down: dn, up: up, single: st.length - dn - up, known: known };
  }
  // パターン → 区間のストローク（小節ごと・拍子がちがう小節はその拍子のふつうのストローク）。anchor ＝ パターンの 1 小節目にする小節
  function myStrokes(p, seg, my, opt) {
    var M = DM(), out = [], bar = M.tickToBar(p, seg.a).bar - 1, anchor = opt && opt.anchor >= 0 ? Math.round(opt.anchor) : bar, guard = 0;
    while (guard++ < 1000) {
      var b0 = M.barToTick(p, bar), b1 = M.barToTick(p, bar + 1), mt = M.meterAt(p, b0);
      if (b0 >= seg.b) { break; }
      if (!myPatFits(my, mt)) { out = out.concat(strokesIn0(p, { a: Math.max(seg.a, b0), b: Math.min(seg.b, b1), name: seg.name }, isComp(mt) ? "cfolk" : "folk", { lead: false })); bar++; continue; }
      var idx = ((bar - anchor) % my.bars + my.bars) % my.bars, tpb = b1 - b0, beat = isComp(mt) ? M.PPQ * 3 / 2 : Math.round(M.PPQ * 4 / (mt.den || 4)), i;
      for (i = 0; i < my.st.length; i++) {
        var s = my.st[i], pb = Math.floor(s[0] / my.tpb);
        if (pb !== idx) { continue; }
        var t = b0 + Math.round((s[0] - pb * my.tpb) * tpb / my.tpb);
        if (t < seg.a || t >= seg.b) { continue; }
        var o = { t: t, acc: r3(s[2] / 0.86), my: { v: s[2], gap: s[3], cov: s[4] }, onBeat: (t - b0) % beat < 30 };
        if (s[1] === "D") { o.dir = "down"; } else if (s[1] === "U") { o.dir = "up"; } else { o.arp = s[1]; }
        out.push(o);
      }
      bar++;
    }
    out.sort(function (x, y) { return x.t - y.t; });
    var midBar = seg.a !== M.barToTick(p, M.tickToBar(p, seg.a).bar - 1);
    if (!(opt && opt.lead === false) && (!out.length || (out[0].t - seg.a >= GEN_GRP && midBar))) { out.unshift({ t: seg.a, dir: "down", acc: 0.92, onBeat: true }); }
    return out;
  }
  // 自分のパターンの 1 つのストローク → 弦ごとの音（そのコードの押さえ方で鳴る弦から、同じ選び方・向き・強さ・こする速さ）
  function myHits(st, inst, shape, lowG) {
    var n = inst === "gtr" ? 6 : 4, mid = inst === "gtr" ? gtrMidi : function (sh, s0) { return midiOf(sh, s0, lowG); }, play = [], s, v = r3(Math.max(0.05, Math.min(1, st.my.v))), gap = Math.max(0, Math.min(60, st.my.gap || 0)) / 1000, out = [], i;
    if (st.arp) { var ss = arpStrings(st.arp, n, shape, mid); for (i = 0; i < ss.length; i++) { out.push({ s: ss[i], m: mid(shape, ss[i]), dt: 0, v: v }); } return out; }
    for (s = 0; s < n; s++) { if (mid(shape, s) !== null) { play.push(s); } }
    var cov = String(st.my.cov || "a"), sel = play;
    if (cov !== "a") { var k = Math.max(1, Math.min(play.length, Number(cov.substring(1)) || play.length)); sel = cov.charAt(0) === "l" ? play.slice(0, k) : play.slice(play.length - k); }
    if (st.dir === "up") { sel = sel.slice().reverse(); }
    for (i = 0; i < sel.length; i++) { out.push({ s: sel[i], m: mid(shape, sel[i]), dt: r4(i * gap), v: v }); }
    return out;
  }

  // ---------- 設定（端末に・なくても動く）----------
  function prefs() {
    var o = { lowG: false, manual: 0, inst: "uke", capo: 0, cmode: "snd" };
    try { var ls = window.localStorage, raw = ls ? ls.getItem(PREF_KEY) : null, d = raw ? JSON.parse(raw) : null; if (d && typeof d === "object") { o.lowG = !!d.lowG; o.manual = Math.max(-200, Math.min(200, Math.round(Number(d.manual) || 0))); o.inst = INST[d.inst] ? d.inst : "uke"; o.capo = Math.max(0, Math.min(CAPO_MAX, Math.round(Number(d.capo) || 0))); o.cmode = d.cmode === "form" ? "form" : "snd"; } } catch (e) {}
    return o;
  }
  function prefsSave() { try { var ls = window.localStorage; if (ls) { ls.setItem(PREF_KEY, JSON.stringify({ lowG: ui.lowG, manual: ui.manual, inst: ui.inst, capo: ui.capo, cmode: ui.cmode })); } } catch (e) {} }

  // ---------- パネル ----------
  var ui = { tid: "", lowG: false, manual: 0, chord: "C", auto: true, rec: null, msg: "", last: null, outs: [null, null, null, null, null, null], host: null, ptr: {}, mode: "new", cid: "", loop: false, hear: null, conf: "", inst: "uke", capo: 0, cmode: "snd", gsrc: "song", gcid: "", gpat: "folk", genOpen: false, myOpen: false, myCid: "", myBar: 1, myBars: 1, myName: "", myDel: "", prng: "bars", pbar: 1, pbars: 1, pcid: "", proll: 1, poroll: 0, cunit: "bar", comp: null, compOpen: false, crec: null, cres: null, ckOpen: false, ckbar: 1, ckbars: 8, ckloop: false, ckunit: "bar", cover: "empty", cclip: true, ckdone: false, qzOpen: false, qgrid: "16", qamt: 50, qconf: "", qsel: "all", qb0: 1, qb1: 1, qcid: "", pplay: false, quant: true, held: {}, sus: false, susHeld: [], oct: 4, ret: null, retTok: null, gvSrc: "", gvBar: 1, gvBars: 1, gvGrid: "16", gvAmt: 75, gvT: true, gvA: true, gvCid: "", gvOpen: false, gvScope: "clip", gvSec: "", gvRep: false, mo: null };
  function IN() { return INST[ui.inst] || INST.uke; }
  // いまの楽器でコードが弾けるか（押さえ方がある）
  function chordOk(nm) { if (ui.inst === "gtr") { return !!gtrShapeOf(nm, 0); } if (ui.inst === "uke") { return !!shapeOf(nm); } var c = C(); try { return !!(c && nm && c.parse(String(nm))); } catch (e) { return false; } }

  function songChordList(host) {
    var p = host.project(), X = window.UGXmas, out = [], seen = {}, k, sc = X && X.songChords ? X.songChords(p) : {}, keys = Object.keys(sc).map(Number).sort(function (a, b) { return a - b; });
    for (k = 0; k < keys.length; k++) { var nm = X.chordName(p, sc[keys[k]]); if (!seen[nm] && chordOk(nm)) { seen[nm] = true; out.push(nm); } }
    return out;
  }
  // tick の小節の曲のコード（なければ ""）
  function songChordAt(host, tick) {
    var p = host.project(), X = window.UGXmas, M = DM();
    if (!X || !X.songChords) { return ""; }
    var sc = X.songChords(p), b = M.tickToBar(p, Math.max(0, tick)).bar - 1, id = sc[b];
    return id ? X.chordName(p, id) : "";
  }
  function trackOk(t) { var M = DM(); if (!t || (M.isAudio && M.isAudio(t))) { return false; } return ui.inst === "drum" ? M.isDrum(t) : !M.isDrum(t); } // §346 A40: ドラムはドラムのトラックだけ
  function strKind() { return IN().kind === "str"; }
  function tracksFor(host) { return host.project().tracks.filter(trackOk); }
  function targetTrack(host) { var M = DM(), t = ui.tid ? M.findTrack(host.project(), ui.tid) : null; return trackOk(t) ? t : null; }
  function curShape() { var s = ui.inst === "gtr" ? gtrShapeOf(ui.chord, ui.capo) : shapeOf(ui.chord); return s ? s.shape : null; }
  // A37 実機 QA: ギターのカポの 2 つのモード（GAME_DESIGN §346「カポの 2 つのモード」）
  //   "snd" 鳴る音で（初期・従来どおり）: コードのボタン ＝ 鳴るコード。カポは押さえ方だけ変える
  //   "form" 形で（実物のギター）: コードのボタン ＝ 押さえる形。鳴る音 ＝ 形 ＋ カポ（カポ 2 で C の形 → D）
  //   ui.chord は どちらでも「鳴る音」で持つ（押さえ方・発音・録音・パターン・白玉 → ストロークは 今までの gtrShapeOf(鳴る音, カポ) だけ → 二重に移調しない）
  //   形のモードがちがうのは、ボタンの並び・表示と、カポを変えたときに形をそのままにすること（鳴る音が動く）だけ
  var FORM_OPEN = ["C", "D", "E", "G", "A", "Am", "Dm", "Em"];
  function formMode() { return ui.inst === "gtr" && ui.cmode === "form"; }
  function trName(nm, n) { var c = C(); if (!n || !c || !c.transposeName || !nm) { return nm; } try { return c.transposeName(String(nm), n) || nm; } catch (e) { return nm; } }
  function formOf(snd) { return ui.inst === "gtr" && ui.capo ? trName(snd, -ui.capo) : snd; }
  // コードのボタン: [{ snd: 鳴る音（data-pl の値）, form: 押さえる形, song: 曲のコードか }]
  function chordBtns(list) {
    var out = [], seen = {}, i, cs;
    function key(nm) { var c = C(), sp = null; try { sp = c && c.parse ? c.parse(String(nm)) : null; } catch (e) { sp = null; } return sp && c.name ? c.name(sp) : String(nm); }
    function add(snd, song) { if (!snd) { return; } var k = key(snd); if (seen[k]) { return; } seen[k] = true; out.push({ snd: snd, form: formOf(snd), song: !!song }); }
    if (!formMode()) { // 従来どおり（A35〜A40 と同じ並び）
      cs = list.length ? list : DEF_CHORDS.slice();
      for (i = 0; i < cs.length; i++) { out.push({ snd: cs[i], form: formOf(cs[i]), song: list.length > 0 }); }
      if (cs.indexOf(ui.chord) < 0 && chordOk(ui.chord)) { out.push({ snd: ui.chord, form: formOf(ui.chord), song: false }); }
      return out;
    }
    for (i = 0; i < list.length; i++) { add(list[i], true); } // 曲のコード（伴奏と同じ音）を先に。表示は形
    cs = list.length ? FORM_OPEN : DEF_CHORDS;
    for (i = 0; i < cs.length; i++) { var s2 = trName(cs[i], ui.capo); if (chordOk(s2)) { add(s2, false); } } // ふだんの形（鳴る音 ＝ 形 ＋ カポ）
    if (chordOk(ui.chord)) { add(ui.chord, false); }
    return out;
  }
  function chordBtnHtml(b) {
    var on = b.snd === ui.chord, lab = formMode() && b.form !== b.snd ? esc(b.form) + '<small class="dpl-chs">&#x2192;' + esc(b.snd) + '</small>' : esc(b.snd);
    return '<button class="modal-btn dpl-ch' + (on ? ' on' : '') + (formMode() && b.song ? ' dpl-chsong' : '') + '" data-pl="ch:' + esc(b.snd) + '" aria-pressed="' + on + '"' + (formMode() ? ' aria-label="' + esc(b.form) + ' の形（鳴る音 ' + esc(b.snd) + '）"' : '') + '>' + lab + '</button>';
  }
  // 弦の名前（ギターは その下に カポからのフレットの数 ＝ 押さえる形）
  function strLabel(sh, i) { var I0 = IN(); return I0.names[i] + (i === 0 && ui.lowG && I0.n === 4 ? '↓' : '') + (I0.n === 6 && sh && sh[i] !== null ? '<br>' + (sh[i] - ui.capo) : (I0.n === 6 ? '<br>×' : '')); }
  // 押さえる形 と 鳴る音 を分けて出す（ギターだけ）
  function capoInfo() {
    if (ui.inst !== "gtr" || !chordOk(ui.chord)) { return ""; }
    return '&#x270B; 押さえる形 <b>' + esc(formOf(ui.chord)) + '</b> &#x2192; &#x1F50A; 鳴る音 <b>' + esc(ui.chord) + '</b>（' + (ui.capo ? 'カポ ' + ui.capo : 'カポなし') + '・' + (formMode() ? 'ボタンは形' : 'ボタンは鳴る音') + '）';
  }
  function midiAt(sh, s) { return ui.inst === "gtr" ? gtrMidi(sh, s) : midiOf(sh, s, ui.lowG); }
  // 重ねる・別テイクのクリップの候補（録るトラックの MIDI のクリップ）
  function clipsFor(host) { var t = targetTrack(host); return t ? t.clips.filter(function (c) { return c.type === "midi"; }) : []; }
  // えらんでいるクリップ（無ければ 再生の位置のクリップ → 最初のクリップ）
  function targetClip(host) {
    var cs = clipsFor(host), i, at = host.playTick();
    for (i = 0; i < cs.length; i++) { if (cs[i].id === ui.cid) { return cs[i]; } }
    for (i = 0; i < cs.length; i++) { if (at >= cs[i].start && at < cs[i].start + cs[i].len) { ui.cid = cs[i].id; return cs[i]; } }
    if (cs.length) { ui.cid = cs[0].id; return cs[0]; }
    ui.cid = "";
    return null;
  }
  function clipLabel(p, c) { var M = DM(), b0 = M.tickToBar(p, c.start).bar, b1 = M.tickToBar(p, c.start + c.len - 1).bar; return ((c.ext && c.ext.name) || "クリップ") + "（" + b0 + "〜" + b1 + " 小節）"; }

  // 録る所と録り方（→ { ok, a, b, mode, cid, why }）。画面の表示と ● の両方で使う
  function plan(host) {
    var p = host.project(), M = DM(), mode = ui.mode, rg, c;
    if (mode === "new") { rg = host.range(); return { ok: true, a: rg.a, b: rg.b, mode: mode, cid: "" }; }
    c = targetClip(host);
    if (!c) {
      if (mode === "take") { rg = host.range(); return { ok: true, a: rg.a, b: rg.b, mode: mode, cid: "", fresh: true }; } // クリップが無い ＝ 新しいクリップ（最初のテイク）
      return { ok: false, mode: mode, why: targetTrack(host) ? "このトラックに MIDI のクリップがありません（🆕 新しく で先に録ってください）" : "重ねるには、録るトラックを選んでください（🆕 新しく で録ったトラックなど）" };
    }
    var why = clipWhy(p, c), a = c.start, b = c.start + c.len;
    if (mode === "punch") { // §347 A44: 範囲 ＝ 🔁 ループの範囲（クリップにかかる所）か、小節の指定
      if (why) { return { ok: false, mode: mode, cid: c.id, why: why }; }
      var pr0 = punchRange(p, c);
      if (!pr0.ok) { return { ok: false, mode: mode, cid: c.id, why: pr0.why }; }
      why = takeRoomWhy(c) || (host.frozen && host.frozen(ui.tid) ? "フリーズしたトラックでは録り直せません（前のテイクが音声で鳴るため。フリーズを解除してから）" : "");
      if (why) { return { ok: false, mode: mode, cid: c.id, why: why }; }
      return { ok: true, a: pr0.a, b: pr0.b, mode: mode, cid: c.id, ca: a, cb: b };
    }
    if (mode === "dub") {
      var lr = M.loopRange(p);
      if (p.practice && p.practice.loopOn && lr.b > lr.a && lr.a < b && lr.b > a) { a = Math.max(a, lr.a); b = Math.min(b, lr.b, M.barToTick(p, M.tickToBar(p, Math.max(a, lr.a)).bar - 1 + MAX_BARS)); why = c.offset || c.loop ? why : ""; }
    }
    if (!why && mode === "take") { why = takeRoomWhy(c) || (host.frozen && host.frozen(ui.tid) ? "フリーズしたトラックでは別テイクを録れません（前のテイクが音声で鳴るため。フリーズを解除してから）" : ""); }
    if (why) { return { ok: false, mode: mode, cid: c.id, why: why }; }
    return { ok: true, a: a, b: b, mode: mode, cid: c.id };
  }

  // §347 A47: プリロール（0・1・2・4 小節。曲の頭より前へは行かない）→ { bars（実際の小節の数）, from（tick）}
  var PREROLLS = [0, 1, 2, 4];
  // §347 A50: ポストロール（0・1・2・4 小節）→ { bars, to（再生の終わりの tick）}。🔁 くり返しのときは使わない
  function postrollOf(p, b) { var M = DM(), n = PREROLLS.indexOf(ui.poroll) >= 0 && !ui.loop ? ui.poroll : 0, bi = M.tickToBar(p, b).bar - 1; return { bars: n, want: PREROLLS.indexOf(ui.poroll) >= 0 ? ui.poroll : 0, to: M.barToTick(p, bi + n) }; }
  function prerollOf(p, a) { var M = DM(), want = PREROLLS.indexOf(ui.proll) >= 0 ? ui.proll : 1, b0 = M.tickToBar(p, a).bar - 1, n = Math.min(want, b0); return { bars: n, want: want, from: M.barToTick(p, b0 - n) }; }
  // 録り直しのあいだに鳴らす影の曲: そのクリップの、範囲の中で始まる音を外し、範囲の前から範囲にかかる音は範囲の頭で止める（ノートオフが範囲の頭で来る）。ほかは曲のまま
  function punchShadow(p, cid, a, b) {
    var M = DM(), sh = copy(p), f = M.findClip(sh, cid);
    if (!f) { return sh; }
    var c = f.clip, offA = a - c.start, offB = b - c.start;
    c.notes = c.notes.filter(function (n) { return n[0] < offA || n[0] >= offB; }).map(function (n) { return n[0] < offA && n[1] > 0 && n[0] + n[1] > offA ? [n[0], Math.max(1, offA - n[0]), n[2], n[3]] : n; });
    if (c.ext) { delete c.ext.mtakes; }
    return sh;
  }
  // §347 A44: 部分録り直しの範囲（クリップの中・小節の頭にそろえる）
  function punchRange(p, c) {
    var M = DM(), cb0 = M.tickToBar(p, c.start).bar - 1, cb1 = M.tickToBar(p, c.start + c.len - 1).bar, lr = M.loopRange(p), a, b;
    if (ui.prng === "loop") {
      if (!(p.practice && p.practice.loopOn && lr.b > lr.a)) { return { ok: false, why: "🔁 ループが OFF です（アレンジでループの範囲を決めるか、「小節で指定」にしてください）" }; }
      a = Math.max(c.start, lr.a); b = Math.min(c.start + c.len, lr.b);
      if (!(b > a)) { return { ok: false, why: "ループの範囲がこのクリップにかかっていません" }; }
    } else {
      var pb = Math.max(1, Math.round(Number(ui.pbar) || (cb0 + 1))), pn0 = Math.max(1, Math.round(Number(ui.pbars) || 1));
      if (pb - 1 < cb0 || pb - 1 + pn0 > cb1) { return { ok: false, why: "範囲（" + pb + "〜" + (pb + pn0 - 1) + " 小節）がクリップ（" + (cb0 + 1) + "〜" + cb1 + " 小節）の外にはみ出します" }; }
      a = M.barToTick(p, pb - 1); b = M.barToTick(p, pb - 1 + pn0);
    }
    if (M.tickToBar(p, b - 1).bar - M.tickToBar(p, a).bar + 1 > MAX_BARS) { return { ok: false, why: MAX_BARS + " 小節までです" }; }
    if (a <= c.start && b >= c.start + c.len) { return { ok: false, why: "クリップ全体です（全体を録り直すなら 🎞️ 別テイク を使ってください）" }; }
    return { ok: true, a: a, b: b };
  }
  // いまの音符（手で直したものもそのまま）の、範囲 [offA, offB)（クリップの頭からの tick）だけを新しい演奏にする
  //   範囲の前から範囲にかかる音 ＝ 範囲の頭で止める・範囲の中で始まる音 ＝ 外す・範囲の後ろ ＝ そのまま。新しい音は範囲の中だけ（build が範囲の終わりで閉じる）
  function punchMerge(base, bstr, add, astr, offA, offB) {
    var items = [], i;
    for (i = 0; i < base.length; i++) {
      var n = base[i];
      if (n[0] < offA) { var len = n[1] > 0 ? Math.min(n[1], offA - n[0]) : n[1]; items.push({ n: [n[0], Math.max(n[1] > 0 ? 1 : 0, len), n[2], n[3]], s: typeof bstr[i] === "number" ? bstr[i] : -1, k: i, cut: len !== n[1] }); }
      else if (n[0] >= offB) { items.push({ n: n.slice(), s: typeof bstr[i] === "number" ? bstr[i] : -1, k: i, cut: false }); }
    }
    for (i = 0; i < add.length; i++) { var q = add[i], on = q[0] + offA; if (on < offA || on >= offB) { continue; } items.push({ n: [on, q[1] > 0 ? Math.max(1, Math.min(q[1], offB - on)) : q[1], q[2], q[3]], s: typeof astr[i] === "number" ? astr[i] : -1, k: base.length + i, add: true }); }
    items.sort(function (x, y) { return x.n[0] - y.n[0] || x.n[2] - y.n[2] || x.k - y.k; });
    // 同じ高さ: 同じ tick は 1 つ（新しい音を残す）・前の音が次の音にかかるなら前の音をそこで止める（境目の同音連打も安全）
    var out = [], last = {};
    for (i = 0; i < items.length; i++) {
      var it = items[i], pv = last[it.n[2]];
      if (pv && pv.n[0] === it.n[0]) { if (it.add && !pv.add) { out.splice(out.indexOf(pv), 1); } else { continue; } }
      else if (pv && pv.n[1] > 0 && pv.n[0] + pv.n[1] > it.n[0]) { pv.n[1] = Math.max(1, it.n[0] - pv.n[0]); }
      out.push(it); last[it.n[2]] = it;
    }
    return { notes: out.map(function (x) { return x.n; }), str: out.map(function (x) { return x.s; }), cut: items.filter(function (x) { return x.cut; }).length, added: out.filter(function (x) { return x.add; }).length };
  }
  function finishPunch(host, r, built, raws, nonEmpty, comp, early) {
    var p = host.project(), M = DM(), f = r.cid ? M.findClip(p, r.cid) : null, k, ids = [], now = Date.now(), why = "";
    if (!f) { return { ok: false, why: "録り直すクリップがなくなりました" }; }
    var c = f.clip, snap = host.snap(), offA = r.a - c.start, offB = r.b - c.start, base = c.notes.map(function (n) { return n.slice(); }), bstr = strOf(c), bx = c.ext && c.ext.perf, b0 = M.tickToBar(p, r.a).bar, b1 = M.tickToBar(p, r.b - 1).bar;
    for (k = 0; k < nonEmpty.length; k++) {
      var mg = punchMerge(base, bstr, built[nonEmpty[k]].notes, built[nonEmpty[k]].str, offA, offB);
      if (mg.notes.length > maxNotes()) { why = "音符が多すぎます"; break; }
      var I3 = INST[r.take.inst] || INST.uke, pass = { raw: r.loop ? raws[nonEmpty[k]] : r.take.ev, comp: Math.round(comp), auto: Math.round(r.auto), tun: tunOf(r.take), inst: r.take.inst, kind: r.take.kind, quant: r.take.quant, off: offA, len: offB - offA };
      var pf = { v: 2, inst: bx && bx.inst && bx.inst !== I3.id ? "mix" : I3.id, tun: tunOf(r.take), src: "live", str: mg.str, passes: [pass], comp: Math.round(comp), auto: Math.round(r.auto), sig: sigOf(M.cleanNotes(mg.notes)), punch: { a: offA, b: offB } };
      var qmv = qzCarry(bx && bx.qz, mg.notes, function (n) { return n[0] < offA || n[0] >= offB; }); // 範囲の外は前のテイクの音 ＝ その補正の記録も持ってくる
      if (qmv.length) { pf.qz = qzCarried(bx.qz, qmv, now); }
      var mt0 = mtOf(c), nid = mt0 && mtValid(mt0) ? freeId(mt0) : "B";
      var rt = addTake(c, mg.notes, pf, ("テイク " + nid + "（" + b0 + (b1 > b0 ? "〜" + b1 : "") + " 小節を録り直し）" + (early && r.loop && k === nonEmpty.length - 1 ? "（途中まで）" : "")).substring(0, 40), now);
      if (!rt.ok) { why = rt.why; break; }
      ids.push(rt.id);
    }
    if (!ids.length) { host.restore(snap); return { ok: false, why: why || "テイクを足せませんでした" }; }
    host.commit(snap, "", f.track.id, c.id);
    return { ok: true, cid: c.id, tid: f.track.id, text: "✂️ 「" + ((c.ext && c.ext.name) || "クリップ") + "」の " + b0 + (b1 > b0 ? "〜" + b1 : "") + " 小節を録り直して、テイク " + ids.join("・") + " にしました（前後の音符はそのまま・前のテイクも残っています）" + (why ? "。" + why : "") };
  }
  // ---------- §347 A45・A48: 演奏のタイミングを拍に合わせる（非破壊・強さを選べる・ストロークの中の時間差はそのまま）----------
  // A48: 補正の記録は「音符の写し」ではなく、動かした音符ごとの移動 moves ＝ [[補正後の tick, 高さ, 移動の tick, 補正後の長さ, 補正前の長さ]]（perf.qz、perf の無いクリップは ext.qz・v: 2）
  //   外す ＝ いまも補正後の位置にある音だけを元へ（あとで動かした・足した・消した音には触らない・戻すと同じ高さの音と重なる音は戻さない ＝ 理由を出す）
  //   補正しなおす ＝ 範囲の補正をいったん外してから計算する（補正を重ねない）。A45 の記録（v: 1 ＝ 音符の写し）は、手で直していなければ元に戻してから使う
  var QZ_GRIDS = [["4", "4 分"], ["8", "8 分"], ["16", "16 分"], ["8t", "3 連"]], QZ_AMTS = [25, 50, 75, 100];
  // 楽器の性質: str ＝ 弦楽器（ストローク・同じ弦は次のかたまり・弦は次のストロークまで鳴る）・keys ＝ 和音ごと・bass ＝ 1 音ずつ・drum ＝ 打点ごと（同時の打点はいっしょに・長さ 0 のまま）
  var QZ_KIND = { str: { grp: 0.05, span: 0.15, name: "ストロークごと（弦の時間差はそのまま）" }, keys: { grp: 0.03, span: 0.06, name: "和音ごと（和音の形はそのまま）" }, bass: { grp: 0.015, span: 0.02, name: "1 音ずつ（長さはそのまま）" }, drum: { grp: 0, span: 0, name: "1 打ずつ（同じ時刻の打点はいっしょに・長さ 0 のまま）" } };
  function qzStep(p, tick, g) { var M = DM(), mt = M.meterAt(p, tick), PPQ = M.PPQ; if (g === "4") { return isComp(mt) ? PPQ * 3 / 2 : Math.round(PPQ * 4 / (mt.den || 4)); } if (g === "8") { return PPQ / 2; } if (g === "8t") { return Math.round(PPQ / 3); } return PPQ / 4; }
  function qzOf(c) { var x = c && c.ext && c.ext.perf, q = x ? x.qz : (c && c.ext ? c.ext.qz : null); return isObj(q) && (q.v === 2 ? isArr(q.moves) : isArr(q.orig)) ? q : null; }
  function qzPut(c, rec) { var x = c.ext.perf; if (x) { if (rec) { x.qz = rec; } else { delete x.qz; } } else if (rec) { c.ext.qz = rec; } else { delete c.ext.qz; } }
  // 前のテイクの補正の記録（v2）のうち、新しい音符に持ってきた音（補正後の位置と高さが同じ・keep が真）の分 → moves
  //   境目で短くした音は外しても短いまま（重ならない）。A54 の強さの前後（7 個目まで）も写す。§347 A44 ✂️・A51 🧩・➕ 重ねる で、新しいテイクでも「補正を外す」が使えるように
  function qzCarry(q, notes, keep) {
    var out = [];
    if (!isObj(q) || q.v !== 2 || !isArr(q.moves)) { return out; }
    notes.forEach(function (n, i) { if (keep && !keep(n, i)) { return; } q.moves.forEach(function (m) { if (m[0] === n[0] && m[1] === n[2]) { var mv = [m[0], m[1], m[2], n[1], n[1] === m[3] ? m[4] : n[1]]; if (m.length >= 7) { mv.push(m[5], m[6]); } out.push(mv); } }); });
    return out;
  }
  function qzCarried(q, moves, now) { var r = { v: 2, grid: q.grid, amt: q.amt, at: now, moves: moves }; if (q.gv) { r.gv = q.gv; } return r; }
  function qzKind(p, t, c) {
    var M = DM(), x = c && c.ext && c.ext.perf, k = x && x.inst ? (x.inst === "mix" ? "uke" : x.inst) : "";
    if (k && INST[k]) { return INST[k].kind === "str" ? "str" : (k === "piano" ? "keys" : (k === "drum" ? "drum" : "bass")); }
    if (t && M.isDrum(t)) { return "drum"; }
    var io = t ? instOfTrack(t) : "";
    return io === "gtr" ? "str" : (io === "bass" ? "bass" : "keys");
  }
  // どのクリップに使えるか（play ＝ 🪕 のパネルから ＝ 弾いて録ったクリップだけ・ほか ＝ ピアノロールから ＝ MIDI のクリップ）
  function qzWhy(p, c, any) {
    if (!c || c.type !== "midi" || !c.notes || !c.notes.length) { return any ? "音符のある MIDI のクリップを選んでください" : "弾いて録った MIDI のクリップを選んでください"; }
    var x = c.ext && c.ext.perf;
    if (!any && !x) { return "弾いて録ったクリップだけに使えます（ピアノロールの ✂️ の 🎯 で、ほかの MIDI のクリップにも使えます）"; }
    if (!any && x.src === "gen") { return "コードから作ったクリップは、もう拍の上にあります"; }
    if (c.offset || c.loop) { return "くり返し・ずらしたクリップには使えません"; }
    if (c.notes.length > maxNotes()) { return "音符が多すぎます"; }
    return "";
  }
  function qzItems(c) { var px = perfOf(c), i, out = []; for (i = 0; i < c.notes.length; i++) { out.push({ n: c.notes[i].slice(), s: px && typeof px.str[i] === "number" ? px.str[i] : -1, i: i }); } return out; }
  function sameOverlap(a, b) { var ae = a.n[0] + Math.max(0, a.n[1]), be = b.n[0] + Math.max(0, b.n[1]); if (a.n[2] !== b.n[2]) { return false; } if (a.n[0] === b.n[0]) { return true; } return a.n[0] < b.n[0] ? ae > b.n[0] : be > a.n[0]; }
  // 範囲のしるし（sel ＝ null 全部・{ a, b } クリップの頭からの tick・{ set: [音符の番号] }）
  function inSel(sel, it) { if (!sel) { return true; } if (sel.set) { return sel.set.indexOf(it.i) >= 0; } return it.n[0] >= sel.a && it.n[0] < sel.b; }
  // 補正を外す（記録の moves のうち、範囲の中の補正後の位置から）→ items を直す・{ restored, missing, collide, left（残る moves）}
  function qzUndoItems(items, rec, sel) {
    var res = { restored: 0, missing: 0, collide: 0, left: [] }, used = {}, back = [], i, j;
    (rec && rec.v === 2 ? rec.moves : []).forEach(function (m) {
      var hit = null;
      for (i = 0; i < items.length; i++) { if (!used[i] && items[i].n[0] === m[0] && items[i].n[2] === m[1]) { hit = i; break; } }
      if (hit === null) { if (!sel || (sel.set ? false : m[0] >= sel.a && m[0] < sel.b)) { res.missing++; } else { res.left.push(m); } return; } // 補正のあとで動かした・消した音 ＝ そのまま（記録だけ捨てる）
      if (!inSel(sel, items[hit])) { res.left.push(m); return; }
      used[hit] = true; back.push({ k: hit, m: m, n0: items[hit].n.slice() });
    });
    back.forEach(function (z) { var it = items[z.k]; it.n[0] = z.m[0] - z.m[2]; if (it.n[1] === z.m[3]) { it.n[1] = z.m[4]; } if (z.m.length >= 7 && it.n[3] === z.m[5]) { it.n[3] = z.m[6]; } }); // §347 A54: 強さも（あとで変えた強さはそのまま）
    // 戻すと同じ高さの音と重なる音は戻さない（いまのまま・記録も残す）。元に戻す音どうしは元の演奏の形なので見ない（戻さない音 ＝ あとで足した音などと重なるときだけ）
    var bad = true, guard = 0;
    while (bad && guard++ < 8) {
      bad = false;
      for (i = 0; i < back.length; i++) {
        if (back[i].off) { continue; }
        var it2 = items[back[i].k];
        for (j = 0; j < items.length; j++) { if (j !== back[i].k && sameOverlap(it2, items[j]) && !back.some(function (z) { return z.k === j && !z.off; })) { it2.n = back[i].n0.slice(); back[i].off = true; res.collide++; res.left.push(back[i].m); bad = true; break; } }
      }
    }
    res.restored = back.filter(function (z) { return !z.off; }).length;
    return res;
  }
  // 補正を計算する（曲は変えない）→ { ok, why, items, rec, kind, groups, moved, maxMs, skipped, undo }
  function qzCompute(p, t, c, o) {
    var M = DM(), any = !!(o && o.any), why = qzWhy(p, c, any);
    if (why) { return { ok: false, why: why }; }
    var kind = qzKind(p, t, c), K = QZ_KIND[kind], amt = Math.max(0, Math.min(100, Math.round(Number(o && o.amt)) || 0)), grid = o && o.grid ? String(o.grid) : (kind === "drum" ? "16" : "16"), sel = o && o.sel ? o.sel : null;
    var rec = qzOf(c), items = qzItems(c), un = { restored: 0, missing: 0, collide: 0, left: [] }, legacy = "", gv = o && o.gv ? o.gv : null, gvT = !gv || o.gvT !== false, gvA = !!(gv && o.gvA !== false), dv = {}, gvSkip = 0, anchor = o && typeof o.an === "number" && isFinite(o.an) ? Math.round(o.an) : M.tickToBar(p, c.start).bar - 1; // §347 A54: 🌊 ノリの型（A58: o.an ＝ 型の 1 小節目にする曲の小節・無ければクリップの頭）
    if (rec && rec.v !== 2) { // A45 の記録（音符の写し）: 手で直していなければ元に戻してから・直していたら記録だけ捨てる（いまの音符から）
      if (rec.h === sigOf(c.notes)) { items = rec.orig.map(function (n, i) { return { n: n.slice(), s: isArr(rec.ostr) && typeof rec.ostr[i] === "number" ? rec.ostr[i] : -1, i: i }; }); legacy = "restored"; } else { legacy = "dropped"; }
      rec = null;
    }
    if (rec) { un = qzUndoItems(items, rec, sel); }
    var keepIdx = {}; un.left.forEach(function (m) { items.forEach(function (it, k) { if (it.n[0] === m[0] && it.n[2] === m[1]) { keepIdx[k] = true; } }); }); // 外せなかった補正の音は、もう一度は動かさない
    // かたまり（選んだ音・外せなかった補正の音は除く。同じ高さの音は同じかたまりにしない ＝ 連打）
    var idx = items.map(function (it, k) { return k; }).filter(function (k) { return inSel(sel, items[k]) && !keepIdx[k]; }), groups = [], g = null, i, j;
    idx.sort(function (a, b) { return items[a].n[0] - items[b].n[0] || a - b; });
    for (i = 0; i < idx.length; i++) {
      var k = idx[i], sec = M.tickToSec(p, c.start + items[k].n[0]);
      if (!g || sec - g.last > K.grp + 1e-9 || sec - g.first > K.span + 1e-9 || (kind === "str" && items[k].s >= 0 && g.ks.some(function (q) { return items[q].s === items[k].s; })) || g.ks.some(function (q) { return items[q].n[2] === items[k].n[2] && !(kind === "str" && items[q].s >= 0 && items[k].s >= 0); })) { g = { ks: [], first: sec, last: sec }; /* §347 A57: 弦楽器で弦がわかるときは、同じ高さでも別の弦なら同じストローク（ウクレレの Am・F の A4 が 2 本）。同じ弦は手前の条件で分ける */ groups.push(g); }
      g.ks.push(k); g.last = sec;
    }
    // 弦楽器: 次のストロークまで鳴っていた音（同じ弦の次の音の頭で止まっていた）は、補正のあとも次の音の頭まで
    var nextSame = {};
    if (kind === "str") { var byS = {}; items.map(function (it, q) { return q; }).sort(function (a, b) { return items[a].n[0] - items[b].n[0]; }).forEach(function (q) { var s0 = items[q].s; if (s0 >= 0) { (byS[s0] = byS[s0] || []).push(q); } }); Object.keys(byS).forEach(function (s0) { var l = byS[s0]; for (var z = 0; z + 1 < l.length; z++) { if (Math.abs(items[l[z]].n[0] + items[l[z]].n[1] - items[l[z + 1]].n[0]) <= 2) { nextSame[l[z]] = l[z + 1]; } } }); }
    var before = items.map(function (it) { return it.n.slice(); }), dl = {}, moved = 0, maxMs = 0, skipped = 0;
    for (i = 0; i < groups.length; i++) {
      var ks = groups[i].ks, at = c.start + items[ks[0]].n[0], b0 = M.barToTick(p, M.tickToBar(p, at).bar - 1), step = qzStep(p, at, grid), tgt = b0 + Math.round((at - b0) / step) * step, d = Math.round((tgt - at) * amt / 100), lo = Infinity, hi = -Infinity;
      if (gv) { var gs = gvSlot(p, gv, at, anchor, Number(o && o.sw) || 0); if (!gs) { gvSkip++; continue; } d = gvT ? Math.round((gs.tgt - at) * amt / 100) : 0; if (gvA && gs.acc !== 1) { ks.forEach(function (q) { var nv = r3(Math.max(0.05, Math.min(1, items[q].n[3] * (1 + (gs.acc - 1) * amt / 100)))); if (nv !== items[q].n[3]) { dv[q] = nv; } }); } } // §347 A54: 格子 ＋ 型のずれ・型のアクセント
      ks.forEach(function (q) { lo = Math.min(lo, items[q].n[0]); hi = Math.max(hi, items[q].n[0]); });
      if (lo + d < 0) { d = -lo; } if (hi + d >= c.len) { d = c.len - 1 - hi; }
      if (!d) { continue; }
      // 同じ高さの音と同じ位置になる ＝ 消さないで、このかたまりは動かさない
      var clash = ks.some(function (q) { var nn = items[q].n[0] + d; return items.some(function (o2, z) { return ks.indexOf(z) < 0 && o2.n[2] === items[q].n[2] && o2.n[0] + (dl[z] || 0) === nn; }); });
      if (clash) { skipped++; continue; }
      ks.forEach(function (q) { dl[q] = d; });
      moved++; maxMs = Math.max(maxMs, Math.abs(M.tickToSec(p, at + d) - M.tickToSec(p, at)) * 1000);
    }
    items.forEach(function (it, q) { if (dl[q]) { it.n[0] += dl[q]; } if (dv[q] !== undefined) { it.n[3] = dv[q]; } });
    items.forEach(function (it, q) { if (nextSame[q] !== undefined && (dl[q] || dl[nextSame[q]]) && it.n[1] > 0) { it.n[1] = Math.max(1, items[nextSame[q]].n[0] - it.n[0]); } if (it.n[1] > 0 && it.n[0] + it.n[1] > c.len) { it.n[1] = Math.max(1, c.len - it.n[0]); } });
    // 同じ高さの重なり: 動かした音がかかわるときだけ、前の音をそこで止める（音は消さない）
    var order = items.map(function (it, q) { return q; }).sort(function (a, b) { return items[a].n[0] - items[b].n[0] || items[a].n[2] - items[b].n[2] || a - b; });
    for (i = 0; i < order.length; i++) { for (j = i + 1; j < order.length; j++) { var A0 = items[order[i]], B0 = items[order[j]]; if (B0.n[0] >= A0.n[0] + Math.max(0, A0.n[1])) { if (A0.n[2] === B0.n[2]) { break; } continue; } if (A0.n[2] === B0.n[2] && A0.n[1] > 0 && (dl[order[i]] || dl[order[j]]) && B0.n[0] > A0.n[0]) { A0.n[1] = Math.max(1, B0.n[0] - A0.n[0]); } } }
    var moves = un.left.slice();
    items.forEach(function (it, q) { var b = before[q]; if (it.n[0] !== b[0] || it.n[1] !== b[1] || it.n[3] !== b[3]) { moves.push(it.n[3] !== b[3] ? [it.n[0], it.n[2], it.n[0] - b[0], it.n[1], b[1], it.n[3], b[3]] : [it.n[0], it.n[2], it.n[0] - b[0], it.n[1], b[1]]); } }); // §347 A54: 強さを変えた音は前後の強さも
    items.sort(function (a, b) { return a.n[0] - b.n[0] || a.n[2] - b.n[2] || a.i - b.i; });
    var newRec = moves.length ? { v: 2, grid: grid, amt: amt, at: Date.now(), moves: moves } : null;
    if (newRec && gv) { newRec.gv = { name: gv.name, t: gvT ? 1 : 0, a: gvA ? 1 : 0 }; }
    return { ok: true, items: items, rec: newRec, kind: kind, kindName: K.name, groups: groups.length, moved: moved, maxMs: Math.round(maxMs), skipped: skipped, undo: un, legacy: legacy, grid: grid, amt: amt, velN: Object.keys(dv).length, gvSkip: gvSkip };
  }
  // 補正を外す計算（範囲の中だけ・曲は変えない）
  function qzUndoCompute(p, t, c, o) {
    var rec = qzOf(c);
    if (!rec) { return { ok: false, why: "補正していないクリップです" }; }
    if (rec.v !== 2) { // A45 の記録: 手で直していなければ元へ・直していたら外せない（あとで直した音を消さないため）
      if (rec.h !== sigOf(c.notes)) { return { ok: false, why: "前の版（A45）の補正のあとで音符を直しているので、自動では外せません（あとで直した音を消さないため）。↶ で戻すか、もう一度 🎯 で補正しなおしてください" }; }
      return { ok: true, items: rec.orig.map(function (n, i) { return { n: n.slice(), s: isArr(rec.ostr) && typeof rec.ostr[i] === "number" ? rec.ostr[i] : -1, i: i }; }), rec: null, undo: { restored: rec.orig.length, missing: 0, collide: 0, left: [] }, legacyStr: isArr(rec.ostr) ? rec.osig : null };
    }
    var items = qzItems(c), un = qzUndoItems(items, rec, o && o.sel ? o.sel : null);
    items.sort(function (a, b) { return a.n[0] - b.n[0] || a.n[2] - b.n[2] || a.i - b.i; });
    var lr = un.left.length ? { v: 2, grid: rec.grid, amt: rec.amt, at: rec.at, moves: un.left } : null; if (lr && rec.gv) { lr.gv = rec.gv; }
    return { ok: true, items: items, rec: lr, undo: un };
  }
  // 書く（音符・弦の番号・記録）。弦の番号は、前に信用できた（手で直していない）ときだけ合わせる
  function qzWrite(c, res) {
    var M = DM(), x = c.ext.perf, wasOk = !!perfOf(c) || !!res.legacyStr, notes = res.items.map(function (it) { return it.n; });
    c.notes = M.cleanNotes(copy(notes));
    if (x) { if (wasOk && JSON.stringify(c.notes) === JSON.stringify(notes)) { x.str = res.items.map(function (it) { return it.s; }); x.sig = sigOf(c.notes); } else if (wasOk) { x.sig = ""; } }
    qzPut(c, res.rec);
    if (res.rec && res.rec.v === 2) { res.rec.h = sigOf(c.notes); }
    var xg = c.ext && c.ext.xgen, bd = c.ext && c.ext.band; if (!(res.rec && res.rec.gv)) { if (xg && xg.gvx) { delete xg.gvx; } if (bd && bd.gvx) { delete bd.gvx; } } // §347 A56・A57: ノリの記録が無くなった（外した・🎯 で置きかえた）→ ノリの層も消す
  }
  // 🪕 のパネルの範囲（全体・小節）→ sel
  function qzSelOf(p, c) { if (ui.qsel !== "bars") { return null; } var M = DM(), a = M.barToTick(p, Math.max(0, ui.qb0 - 1)) - c.start, b = M.barToTick(p, Math.max(ui.qb0, ui.qb1)) - c.start; return { a: Math.max(0, a), b: Math.max(0, b) }; }
  function qzPlan(host, cid, o) {
    var p = host.project(), M = DM(), f = M.findClip(p, cid);
    if (!f) { return { ok: false, why: "録ったクリップを選んでください" }; }
    var r = qzCompute(p, f.track, f.clip, { grid: o.grid, amt: o.amt, sel: o.sel !== undefined ? o.sel : qzSelOf(p, f.clip), any: !!o.any, gv: o.gv || null, gvT: o.gvT, gvA: o.gvA, sw: Number(o.sw) || 0, an: o.an }); // §347 A54・A57（sw ＝ スイング）・A58（an ＝ 型の位相の基準）
    if (r.ok) { r.f = f; r.c = f.clip; r.qz = qzOf(f.clip); }
    return r;
  }
  function qzApply(host, cid, o) {
    if (ui.rec) { return { ok: false, why: "録音中はできません" }; }
    var pl = qzPlan(host, cid, o);
    if (!pl.ok) { return pl; }
    var snap = host.snap();
    qzWrite(pl.c, pl);
    host.commit(snap, "", pl.f.track.id, pl.c.id);
    pl.r = pl; return pl;
  }
  // 補正を外す（範囲の中・あとで直した音はそのまま・戻すと重なる音は戻さない）
  function qzRemove(host, cid, o) {
    var p = host.project(), M = DM(), f = M.findClip(p, cid);
    if (!f) { return { ok: false, why: "クリップがありません" }; }
    if (ui.rec) { return { ok: false, why: "録音中はできません" }; }
    var r = qzUndoCompute(p, f.track, f.clip, { sel: o && o.sel !== undefined ? o.sel : qzSelOf(p, f.clip) });
    if (!r.ok) { return r; }
    var snap = host.snap();
    qzWrite(f.clip, r);
    if (r.legacyStr && f.clip.ext.perf) { f.clip.ext.perf.sig = sigOf(f.clip.notes); }
    host.commit(snap, "", f.track.id, f.clip.id);
    return { ok: true, undo: r.undo };
  }
  // ▶ 元のまま（補正を外した姿）／補正後（影の曲・曲は変えない）
  function qzHear(host, cid, which) {
    var p = host.project(), M = DM();
    if (ui.hear && ui.hear.cid === cid && ui.hear.id === which && host.hearing(ui.hear.tok)) { stopHear(host); return { ok: true, stopped: true }; }
    stopHear(host);
    var f = M.findClip(p, cid);
    if (!f) { return { ok: false, why: "クリップがありません" }; }
    var r = which === "qn" ? qzCompute(p, f.track, f.clip, { grid: ui.qgrid, amt: ui.qamt, sel: qzSelOf(p, f.clip) }) : (qzOf(f.clip) ? qzUndoCompute(p, f.track, f.clip, { sel: qzSelOf(p, f.clip) }) : { ok: true, items: null });
    if (!r.ok) { return r; }
    var shadow = copy(p), sf = M.findClip(shadow, cid), tok = {};
    if (r.items) { sf.clip.notes = M.cleanNotes(r.items.map(function (it) { return it.n.slice(); })); }
    if (!host.hear(shadow, sf.clip.start, sf.clip.start + sf.clip.len, tok)) { return { ok: false, why: host.msg() || "鳴らせませんでした" }; }
    ui.hear = { cid: cid, id: which, tok: tok };
    return { ok: true };
  }
  function qzHtml(host) {
    var cid = takeCid(host), p = host.project(), M = DM(), f = cid ? M.findClip(p, cid) : null, dis = ui.rec ? ' disabled' : '', h, i;
    h = '<details class="dpl-gen dpl-qz"' + (ui.qzOpen ? ' open' : '') + '><summary>&#x1F3AF; タイミングを拍に合わせる</summary>';
    var why = f ? qzWhy(p, f.clip, false) : "録ったクリップを選んでください（🆕 で録ったすぐあと・➕／🎞️／✂️ のクリップ）";
    if (why) { return h + '<div class="dpl-row small dpl-why">' + esc(why) + '</div></details>'; }
    var cb0 = M.tickToBar(p, f.clip.start).bar, cb1 = M.tickToBar(p, f.clip.start + f.clip.len - 1).bar;
    if (ui.qcid !== cid) { ui.qcid = cid; ui.qb0 = cb0; ui.qb1 = cb1; }
    var pl = qzPlan(host, cid, { grid: ui.qgrid, amt: ui.qamt }), qz = qzOf(f.clip);
    h += '<div class="dpl-row small">' + esc(clipLabel(p, f.clip)) + '</div><div class="dpl-row small">格子 ' + QZ_GRIDS.map(function (g0) { return '<button class="modal-btn daw-small' + (ui.qgrid === g0[0] ? ' daw-on' : '') + '" data-pl="qg:' + g0[0] + '"' + dis + '>' + g0[1] + '</button>'; }).join("") + '</div>';
    h += '<div class="dpl-row small">強さ ' + QZ_AMTS.map(function (a0) { return '<button class="modal-btn daw-small' + (ui.qamt === a0 ? ' daw-on' : '') + '" data-pl="qa:' + a0 + '"' + dis + '>' + a0 + '%</button>'; }).join("") + '</div>';
    h += '<div class="dpl-row small">範囲 <button class="modal-btn daw-small' + (ui.qsel !== "bars" ? ' daw-on' : '') + '" data-pl="qs:all"' + dis + '>クリップ全体</button><button class="modal-btn daw-small' + (ui.qsel === "bars" ? ' daw-on' : '') + '" data-pl="qs:bars"' + dis + '>小節</button>';
    if (ui.qsel === "bars") { h += ' <select class="dpl-qb0" aria-label="何小節目から"' + dis + '>'; for (i = cb0; i <= cb1; i++) { h += '<option value="' + i + '"' + (i === ui.qb0 ? ' selected' : '') + '>' + i + '</option>'; } h += '</select>〜<select class="dpl-qb1" aria-label="何小節目まで"' + dis + '>'; for (i = cb0; i <= cb1; i++) { h += '<option value="' + i + '"' + (i === ui.qb1 ? ' selected' : '') + '>' + i + '</option>'; } h += '</select> 小節'; }
    h += '</div>';
    if (pl.ok) { h += '<div class="small dpl-hint">' + esc(pl.kindName) + '。動くかたまり ' + pl.moved + ' / ' + pl.groups + '・いちばん大きい移動 ' + pl.maxMs + 'ms' + (pl.skipped ? '・同じ高さの音と同じ位置になる ' + pl.skipped + ' 個は動かさない（音は消しません）' : '') + '。強さ・弦の順・音の長さはそのまま</div>'; }
    else { h += '<div class="dpl-row small dpl-why">' + esc(pl.why) + '</div>'; }
    h += '<div class="dpl-btns">';
    for (i = 0; i < 2; i++) { var w = i ? "qn" : "qo", on = ui.hear && ui.hear.cid === cid && ui.hear.id === w && host.hearing(ui.hear.tok); h += '<button class="modal-btn daw-small" data-pl="qh:' + w + '"' + dis + '>' + (on ? '&#x23F9;&#xFE0F;' : '&#x25B6;&#xFE0F;') + (i ? ' 補正後' : ' 補正なし') + '</button>'; }
    h += '<button class="modal-btn dpl-genb" data-pl="qapply"' + (pl.ok ? dis : ' disabled') + '>&#x1F3AF; 補正する</button></div>';
    if (qz) { h += '<div class="dpl-row small">いま: ' + (qz.gv ? '&#x1F30A; ' + esc(qz.gv.name) : esc((QZ_GRIDS.filter(function (g1) { return g1[0] === qz.grid; })[0] || ["", "?"])[1])) + '・' + qz.amt + '% で補正' + (qz.v === 2 ? '（' + qz.moves.length + ' 音）' : '') + ' <button class="modal-btn daw-small" data-pl="qrm"' + dis + '>&#x21A9;&#xFE0F; 補正を外す' + (ui.qsel === "bars" ? '（この範囲）' : '') + '</button></div><div class="small dpl-hint">外すとき、補正のあとで動かした・足した音はそのまま残します（消しません）</div>'; }
    return h + '</details>';
  }
  // ---------- §347 A54: 🌊 演奏のノリを他の楽器へ（A43 の型 ＋ A48 の補正の記録）----------
  // 型 { v:1, name, num, den, tpb（1 小節の tick）, bars, grid（"16"・"8"）, step（格子の tick）, n（格子の数）, off[格子の何分のいくつ −0.5〜0.5], acc[平均の強さに対する比 0.5〜1.6], hits }
  //   和音・ストロークは最初の音の位置といちばん強い音。音が無い格子は ずれ 0・アクセント 1
  var GV_MAX_SLOTS = 512;
  function gvMake(list, num, den, tpb, bars, grid, name) {
    var PPQ = DM().PPQ, step = grid === "8" ? PPQ / 2 : PPQ / 4, n = Math.round(tpb * bars / step), sum = [], cnt = [], vmax = [], mean = 0, i;
    if (!(n > 0) || n > GV_MAX_SLOTS || !list.length) { return null; }
    for (i = 0; i < n; i++) { sum.push(0); cnt.push(0); vmax.push(0); }
    for (i = 0; i < list.length; i++) { var t = list[i][0], v = list[i][1], sl = Math.round(t / step), o = (t - sl * step) / step; sl = ((sl % n) + n) % n; sum[sl] += o; cnt[sl]++; vmax[sl] = Math.max(vmax[sl], v); mean += v; }
    mean = mean / list.length || 0.8;
    return { v: 1, name: String(name || "自分のノリ").substring(0, 30), num: num, den: den, tpb: tpb, bars: bars, grid: grid === "8" ? "8" : "16", step: step, n: n,
      off: sum.map(function (s0, k) { return cnt[k] ? r3(Math.max(-0.5, Math.min(0.5, s0 / cnt[k]))) : 0; }), acc: vmax.map(function (v0, k) { return cnt[k] ? r3(Math.max(0.5, Math.min(1.6, v0 / mean))) : 1; }), hits: list.length };
  }
  // 弾いて録ったクリップの bar（1 から）から bars 小節 → 型
  function gvFromClip(p, c, o) {
    var M = DM(), bars = [1, 2, 4].indexOf(Math.round(Number(o && o.bars))) >= 0 ? Math.round(Number(o.bars)) : 1, bi = Math.max(1, Math.round(Number(o && o.bar) || 1)) - 1, k, i;
    if (!c || c.type !== "midi" || !c.notes || !c.notes.length) { return { ok: false, why: "弾いて録った MIDI のクリップを選んでください" }; }
    var cb0 = M.tickToBar(p, c.start).bar - 1, w0 = M.barToTick(p, cb0 + bi), w1 = M.barToTick(p, cb0 + bi + bars), m0 = M.meterAt(p, w0);
    if (w0 < c.start || w1 > c.start + c.len) { return { ok: false, why: "クリップの外です（" + (bi + 1) + "〜" + (bi + bars) + " 小節目）" }; }
    for (k = 1; k < bars; k++) { var mk = M.meterAt(p, M.barToTick(p, cb0 + bi + k)); if (mk.num !== m0.num || mk.den !== m0.den) { return { ok: false, why: "途中で拍子が変わります（拍子のそろう所を選んでください）" }; } }
    var px = perfOf(c), ns = [];
    for (i = 0; i < c.notes.length; i++) { var n = c.notes[i], at = c.start + n[0]; if (at >= w0 && at < w1) { ns.push({ at: at, sec: M.tickToSec(p, at), m: n[2], v: n[3], s: px && typeof px.str[i] === "number" ? px.str[i] : -1 }); } }
    if (!ns.length) { return { ok: false, why: "この所に音がありません" }; }
    ns.sort(function (a, b) { return a.at - b.at; });
    var list = [], g = null;
    for (i = 0; i < ns.length; i++) { var e = ns[i]; if (!g || e.sec - g.last > MY_GRP || e.sec - g.first > MY_SPAN || g.ms.indexOf(e.m) >= 0 || (e.s >= 0 && g.ss.indexOf(e.s) >= 0)) { g = { t: e.at - w0, v: 0, first: e.sec, last: e.sec, ms: [], ss: [] }; list.push(g); } g.v = Math.max(g.v, e.v); g.last = e.sec; g.ms.push(e.m); if (e.s >= 0) { g.ss.push(e.s); } }
    var gv = gvMake(list.map(function (z) { return [z.t, z.v]; }), m0.num, m0.den, M.ticksPerBar(m0), bars, o && o.grid, o && o.name);
    return gv ? { ok: true, gv: gv } : { ok: false, why: "型にできませんでした" };
  }
  function gvFromPat(my, grid) { if (!my) { return { ok: false, why: "自分のパターンが見つかりません" }; } var gv = gvMake(my.st.map(function (s0) { return [s0[0], s0[2]]; }), my.num, my.den, my.tpb, my.bars, grid, "⭐ " + my.name); return gv ? { ok: true, gv: gv } : { ok: false, why: "型にできませんでした" }; }
  // その位置の格子と型（拍子が型とちがう小節 ＝ null）。anchor ＝ 型の 1 小節目にする小節（0 から）
  // §347 A57: sw ＝ そのクリップの A49 のスイング（8 分の裏を何 tick 後ろへ）。スイングした裏は、スイングの前の位置で型の格子を決める（16 分の格子で 1 つ先の格子に当たらないように）。目標 ＝ 格子 ＋ 型のずれ（スイングに足さない）
  function gvSlot(p, gv, at, anchor, sw) {
    var M = DM(), bi = M.tickToBar(p, at).bar - 1, b0 = M.barToTick(p, bi), spb = Math.round(gv.tpb / gv.step), pos = at;
    if (sw > 0 && M.meterAt(p, b0).den === 4) { var pb = ((at - b0) % M.PPQ + M.PPQ) % M.PPQ; if (Math.abs(pb - (M.PPQ / 2 + sw)) <= Math.max(24, Math.round(sw / 2))) { pos = at - sw; } }
    var rel = Math.round((pos - b0) / gv.step);
    if (rel >= spb) { rel -= spb; bi++; b0 = M.barToTick(p, bi); }
    if (!myPatFits(gv, M.meterAt(p, b0))) { return null; }
    var sl = (((bi - anchor) % gv.bars + gv.bars) % gv.bars) * spb + rel, gr = b0 + rel * gv.step;
    return { grid: gr, tgt: gr + Math.round((gv.off[sl] || 0) * gv.step), acc: gv.acc[sl] || 1, slot: sl };
  }
  // 元（弾いて録ったクリップ・⭐ 自分のパターン）・先（ベース・ドラム・ピアノの MIDI のクリップ）
  function gvSrcs(host) { var p = host.project(), M = DM(), out = []; p.tracks.forEach(function (t) { if (M.isAudio && M.isAudio(t)) { return; } t.clips.forEach(function (c) { var x = c.ext && c.ext.perf; if (c.type === "midi" && c.notes.length && x && x.src !== "gen") { out.push({ id: "c:" + c.id, t: t, c: c, name: t.name + "：" + clipLabel(p, c) }); } }); }); myPats().forEach(function (m) { out.push({ id: "my:" + m.id, my: m, name: "⭐ " + m.name + "（" + m.num + "/" + m.den + "・" + m.bars + " 小節）" }); }); return out; }
  function gvTargets(host, srcCid) { var p = host.project(), M = DM(), out = []; p.tracks.forEach(function (t) { if (M.isAudio && M.isAudio(t)) { return; } t.clips.forEach(function (c) { if (c.id === srcCid || c.type !== "midi" || !c.notes.length) { return; } var k = qzKind(p, t, c); if (k === "bass" || k === "drum" || k === "keys" || (k === "str" && window.UGBand && window.UGBand.isStrum(c))) { out.push({ t: t, c: c, kind: k, name: t.name + "：" + clipLabel(p, c) }); } }); }); return out; }
  function gvTemplate(host) {
    var p = host.project(), M = DM(), id = ui.gvSrc || "";
    if (/^my:/.test(id)) { return gvFromPat(myPatGet(id.substring(3)), ui.gvGrid); }
    var f = /^c:/.test(id) ? M.findClip(p, id.substring(2)) : null;
    if (!f) { return { ok: false, why: "元（弾いて録ったクリップか ⭐ 自分のパターン）を選んでください" }; }
    return gvFromClip(p, f.clip, { bar: ui.gvBar, bars: ui.gvBars, grid: ui.gvGrid, name: "🌊 " + f.track.name });
  }
  // §347 A57: そのクリップの A49 のスイング（🎸 のストローク ＝ band.gv・伴奏 ＝ xgen.gv・4 分の拍子だけ）→ 8 分の裏の tick
  function gvSwingOf(p, c) { var M = DM(), X0 = window.UGXmas, B0 = window.UGBand, a = 0; if (!c || !c.ext || !X0 || !X0.swingTicks || M.meterAt(p, c.start).den !== 4) { return 0; } if (B0 && B0.isStrum(c)) { a = Number(c.ext.band.gv) || 0; } else if (c.ext.xgen && c.ext.xgen.pat) { a = Number(c.ext.xgen.gv) || 0; var P0 = (X0.PATS || []).filter(function (q) { return q.id === c.ext.xgen.pat; })[0]; if (P0 && P0.drum) { return a >= 60 ? 240 : 0; } } return a > 0 ? X0.swingTicks(a) : 0; } // §347 A60: ドラムのスイングは 3:1（量 60 以上で 8 分の裏を ＋240・A9 の applyGroove と同じ）
  function gvOpts(gv, p, c) { return { grid: gv.grid, amt: ui.gvAmt, sel: null, any: true, gv: gv, gvT: ui.gvT, gvA: ui.gvA, sw: p && c ? gvSwingOf(p, c) : 0 }; }
  function gvPlan(host) {
    var tp = gvTemplate(host);
    if (!tp.ok) { return tp; }
    if (!ui.gvT && !ui.gvA) { return { ok: false, why: "タイミングかアクセントのどちらかを ON にしてください" }; }
    var f = ui.gvCid ? DM().findClip(host.project(), ui.gvCid) : null;
    if (!f) { return { ok: false, why: "ノリを入れるクリップ（ベース・ドラム・ピアノ）を選んでください" }; }
    var r = qzPlan(host, f.clip.id, gvOpts(tp.gv, host.project(), f.clip));
    if (r.ok) { r.gv = tp.gv; r.prevQz = qzOf(f.clip); r.xgen = window.UGBand && window.UGBand.isStrum(f.clip) ? window.UGBand.clipState(f.clip) : (f.clip.ext && f.clip.ext.xgen && f.clip.ext.xgen.pat && window.UGXmas ? window.UGXmas.clipState(f.clip) : ""); } // §347 A56: 伴奏の状態（gen・groove ＝ ノリのままコードについてくる・edited ＝ ついてこない）
    return r;
  }
  function gvApply(host) {
    if (ui.rec || ui.crec) { return { ok: false, why: "録っているあいだはできません" }; }
    var pl = gvPlan(host);
    if (!pl.ok) { return pl; }
    if (!pl.rec) { return { ok: false, why: "動かす音・強さを変える音がありません（もう型のとおりか、拍子が型とちがいます）" }; }
    var snap = host.snap();
    gvWrite(host.project(), pl.c, pl, gvPre(pl.c), ui.gvT, ui.gvA);
    host.commit(snap, "", pl.f.track.id, pl.c.id);
    return pl;
  }
  // §347 A56〜A58・A61: 書く前の状態（🎸 のストローク ＝ UGBand・伴奏 ＝ UGXmas・ほか ＝ ""）
  function gvPre(c) { var X9 = window.UGXmas, B9 = window.UGBand; if (B9 && B9.isStrum(c)) { return B9.clipState(c); } return c.ext && c.ext.xgen && c.ext.xgen.pat && X9 ? X9.clipState(c) : ""; }
  // 1 つのクリップに 🌊 のノリを書く（A48 の記録 qzWrite ＋ ノリの層 gvx）。1 つずつでも、まとめても、この道だけ
  function gvWrite(p, c, pl, pre, gvT, gvA) {
    var X9 = window.UGXmas, B9 = window.UGBand, isS = !!(B9 && B9.isStrum(c)), xg = isS ? c.ext.band : (c.ext && c.ext.xgen && c.ext.xgen.pat ? c.ext.xgen : null); // §347 A57: 🎸 のストロークはノリの層を band.gvx に
    qzWrite(c, pl);
    // §347 A56: 作ったまま（ノリつき）の伴奏 ＝ ノリの層を残す（コードを変えると、作りなおした音符に同じノリを 1 回だけ入れなおす）。手で直した伴奏は いままでどおり記録だけ
    if (xg && X9) { if (pre === "gen" || pre === "groove") { xg.gvx = { v: 1, gv: copy(pl.gv), amt: pl.amt, t: gvT ? 1 : 0, a: gvA ? 1 : 0, grid: pl.gv.grid, an: DM().tickToBar(p, c.start).bar - 1, gh: X9.notesHash(c.notes) }; /* §347 A58: an ＝ 型の 1 小節目にする曲の小節（いまのクリップの頭） */ } else { delete xg.gvx; } }
  }
  // ---------- §347 A61: 🌊 をまとめて入れる（えらんだクリップ／セクションのバンド伴奏全部／曲のバンド伴奏全部）----------
  // 型は 1 回だけ作る（gvTemplate）。クリップごとの計算は見本で 1 回（qzPlan）・試聴も確定も同じ計算の結果を使う。確定は全部入れるか、どれも入れないか（↶ 1 回）
  function gvKey(g) { return g ? JSON.stringify({ gv: g.gv, amt: g.amt, t: g.t ? 1 : 0, a: g.a ? 1 : 0, grid: g.grid }) : ""; }
  function gvxOf(c) { var x = c && c.ext; return x ? (x.band && x.band.kind === "strum" ? x.band.gvx : (x.xgen && x.xgen.gvx)) || null : null; }
  function gvScopeRange(p) {
    var M = DM();
    if (ui.gvScope === "sec") { var L = M.sectionsOf(p).filter(function (z) { return z.id === ui.gvSec; })[0]; return L ? { a: L.tick, b: L.tick + L.len, name: L.name } : null; }
    return { a: 0, b: M.songEndTick(p), name: "曲全体" };
  }
  function gvBulkPlan(host) {
    var p = host.project(), B9 = window.UGBand, tp = gvTemplate(host), out = { ok: false, items: [], n: 0, why: "" };
    if (!tp.ok) { return tp; }
    if (!ui.gvT && !ui.gvA) { return { ok: false, why: "タイミングかアクセントのどちらかを ON にしてください", items: [] }; }
    var rg = gvScopeRange(p);
    if (!rg) { return { ok: false, why: "セクションを選んでください", items: [] }; }
    var sc = /^c:/.test(ui.gvSrc) ? ui.gvSrc.substring(2) : "", nk = gvKey({ gv: tp.gv, amt: ui.gvAmt, t: ui.gvT, a: ui.gvA, grid: tp.gv.grid });
    gvTargets(host, sc).filter(function (x) { return B9 && B9.isBand(x.c) && x.c.start >= rg.a && x.c.start < rg.b; }).forEach(function (x) {
      var st = B9.clipState(x.c), it = { c: x.c, t: x.t, kind: x.kind, name: x.name, act: "", why: "", pre: st };
      out.items.push(it);
      if (st !== "gen" && st !== "groove") { it.act = "skip"; it.why = st === "edited" ? "手で直した（変えない）" : "バンドで作ったままでない（変えない）"; return; }
      if (st === "groove") { var g0 = gvxOf(x.c); if (gvKey(g0) === nk) { it.act = "same"; it.why = "同じノリが入っている（そのまま）"; return; } if (!ui.gvRep) { it.act = "keep"; it.why = "ちがうノリが入っている（「ちがうノリも置きかえる」が OFF）"; return; } }
      var r = qzPlan(host, x.c.id, gvOpts(tp.gv, p, x.c));
      if (!r.ok) { it.act = "skip"; it.why = r.why; return; }
      if (!r.rec) { it.act = "skip"; it.why = "動かす音・強さを変える音がない（もう型のとおりか、拍子が型とちがう）"; return; }
      r.gv = tp.gv; it.act = st === "groove" ? "replace" : "apply"; it.pl = r; // gvPlan と同じ（型を結果に）
    });
    out.n = out.items.filter(function (z) { return z.act === "apply" || z.act === "replace"; }).length;
    out.ok = out.items.length > 0; out.gv = tp.gv; out.rg = rg;
    if (!out.ok) { out.why = "この範囲に 🎸 バンドの伴奏がありません"; }
    return out;
  }
  function gvBulkApply(host) {
    if (ui.rec || ui.crec) { return { ok: false, why: "録っているあいだはできません" }; }
    var pl = gvBulkPlan(host);
    if (!pl.ok) { return pl; }
    var todo = pl.items.filter(function (z) { return z.act === "apply" || z.act === "replace"; }), p = host.project(), B9 = window.UGBand, snap, k;
    if (!todo.length) { return { ok: false, why: "入れられるクリップがありません（" + pl.items.map(function (z) { return z.why; }).filter(function (w, i, a) { return w && a.indexOf(w) === i; }).join("・") + "）", plan: pl }; }
    snap = host.snap();
    try {
      for (k = 0; k < todo.length; k++) { var it = todo[k]; gvWrite(p, it.c, it.pl, it.pre, ui.gvT, ui.gvA); if (B9.clipState(it.c) !== "groove") { throw new Error("「" + it.name + "」に入れられませんでした"); } }
    } catch (e) { host.restore(snap); return { ok: false, why: "一部に入れられなかったので、どのクリップも変えていません（" + (e && e.message ? e.message : e) + "）", plan: pl }; }
    host.commit(snap, "", "", "");
    return { ok: true, n: todo.length, plan: pl };
  }
  function gvBulkHear(host, which) {
    var p = host.project(), M = DM();
    if (ui.hear && ui.hear.cid === "bulk" && ui.hear.id === which && host.hearing(ui.hear.tok)) { stopHear(host); return { ok: true, stopped: true }; }
    stopHear(host);
    var pl = gvBulkPlan(host);
    if (!pl.ok) { return pl; }
    var shadow = copy(p), tok = {};
    if (which === "bn") { pl.items.forEach(function (it) { if (it.pl) { var sf = M.findClip(shadow, it.c.id); if (sf) { sf.clip.notes = M.cleanNotes(it.pl.items.map(function (q) { return q.n.slice(); })); } } }); }
    if (!host.hear(shadow, pl.rg.a, Math.max(pl.rg.a + 1, Math.min(pl.rg.b, M.songEndTick(p))), tok)) { return { ok: false, why: host.msg() || "鳴らせませんでした" }; }
    ui.hear = { cid: "bulk", id: which, tok: tok };
    return { ok: true };
  }
  function gvHear(host, which) {
    var p = host.project(), M = DM(), cid = ui.gvCid;
    if (ui.hear && ui.hear.cid === cid && ui.hear.id === which && host.hearing(ui.hear.tok)) { stopHear(host); return { ok: true, stopped: true }; }
    stopHear(host);
    var f = cid ? M.findClip(p, cid) : null;
    if (!f) { return { ok: false, why: "ノリを入れるクリップを選んでください" }; }
    var r;
    if (which === "gn") { r = gvPlan(host); } else { r = qzOf(f.clip) ? qzUndoCompute(p, f.track, f.clip, { sel: null }) : { ok: true, items: null }; }
    if (!r.ok) { return r; }
    var shadow = copy(p), sf = M.findClip(shadow, cid), tok = {};
    if (r.items) { sf.clip.notes = M.cleanNotes(r.items.map(function (it) { return it.n.slice(); })); }
    if (!host.hear(shadow, sf.clip.start, sf.clip.start + sf.clip.len, tok)) { return { ok: false, why: host.msg() || "鳴らせませんでした" }; }
    ui.hear = { cid: cid, id: which, tok: tok };
    return { ok: true };
  }
  function gvAmtHtml(dis) { return '<div class="dpl-row small">強さ ' + QZ_AMTS.map(function (a0) { return '<button class="modal-btn daw-small' + (ui.gvAmt === a0 ? ' daw-on' : '') + '" data-pl="gva:' + a0 + '"' + dis + '>' + a0 + '%</button>'; }).join("") + '</div><div class="dpl-row small"><button class="modal-btn daw-small' + (ui.gvT ? ' daw-on' : '') + '" data-pl="gvt" aria-pressed="' + ui.gvT + '"' + dis + '>&#x23F1;&#xFE0F; タイミング ' + (ui.gvT ? 'ON' : 'OFF') + '</button><button class="modal-btn daw-small' + (ui.gvA ? ' daw-on' : '') + '" data-pl="gvac" aria-pressed="' + ui.gvA + '"' + dis + '>&#x1F4A5; アクセント ' + (ui.gvA ? 'ON' : 'OFF') + '</button></div>'; }
  // §347 A61: まとめて入れるときの見本（数・入れない理由）と確定
  function gvBulkHtml(host, dis) {
    var pl = gvBulkPlan(host), h = gvAmtHtml(dis), i;
    h += '<div class="dpl-row small"><button class="modal-btn daw-small' + (ui.gvRep ? ' daw-on' : '') + '" data-pl="gvrep" aria-pressed="' + ui.gvRep + '"' + dis + '>&#x1F501; ちがうノリも置きかえる ' + (ui.gvRep ? 'ON' : 'OFF') + '</button></div>';
    if (!pl.ok) { return h + '<div class="dpl-row small dpl-why">' + esc(pl.why) + '</div>'; }
    var c = { apply: 0, replace: 0, same: 0, keep: 0, skip: 0 }; pl.items.forEach(function (z) { c[z.act]++; });
    h += '<div class="small dpl-hint dpl-gvsum">&#x1F3B8; ' + esc(pl.rg.name) + 'のバンド伴奏 ' + pl.items.length + ' クリップ: 入れる ' + c.apply + (c.replace ? '・置きかえる ' + c.replace : '') + (c.same ? '・同じノリ（そのまま）' + c.same : '') + (c.keep ? '・ちがうノリ（残す）' + c.keep : '') + (c.skip ? '・入れない ' + c.skip : '') + '。ノリの量・型は上の設定・型の 1 小節目はクリップの頭（それぞれ）・全部を ↶ 1 回で戻せます</div>';
    var why = pl.items.filter(function (z) { return z.act === "keep" || z.act === "skip"; });
    if (why.length) { h += '<ul class="small dpl-hint">' + why.slice(0, 6).map(function (z) { return '<li>' + esc(z.name) + '：' + esc(z.why) + '</li>'; }).join("") + (why.length > 6 ? '<li>ほか ' + (why.length - 6) + '</li>' : '') + '</ul>'; }
    h += '<div class="dpl-btns">';
    for (i = 0; i < 2; i++) { var w = i ? "bn" : "bo", on = ui.hear && ui.hear.cid === "bulk" && ui.hear.id === w && host.hearing(ui.hear.tok); h += '<button class="modal-btn daw-small" data-pl="gvh:' + w + '"' + dis + '>' + (on ? '&#x23F9;&#xFE0F;' : '&#x25B6;&#xFE0F;') + (i ? ' ノリのあと' : ' 元のまま') + '</button>'; }
    h += '<button class="modal-btn dpl-genb" data-pl="gvbulk"' + (pl.n ? dis : ' disabled') + '>&#x1F30A; ' + pl.n + ' クリップに入れる</button></div>';
    return h;
  }
  function gvHtml(host) {
    var p = host.project(), M = DM(), dis = ui.rec || ui.crec ? ' disabled' : '', srcs = gvSrcs(host), h, i;
    if (!srcs.some(function (x) { return x.id === ui.gvSrc; })) { ui.gvSrc = ui.last && srcs.some(function (x) { return x.id === "c:" + ui.last.cid; }) ? "c:" + ui.last.cid : (srcs.length ? srcs[0].id : ""); }
    var sc = /^c:/.test(ui.gvSrc) ? ui.gvSrc.substring(2) : "", tgs = gvTargets(host, sc);
    if (!tgs.some(function (x) { return x.c.id === ui.gvCid; })) { ui.gvCid = tgs.length ? tgs[0].c.id : ""; }
    h = '<details class="dpl-gen dpl-gv"' + (ui.gvOpen ? ' open' : '') + '><summary>&#x1F30A; 自分のノリをベース・ドラム・ピアノへ</summary>';
    h += '<div class="small dpl-hint">弾いた演奏（または ⭐ 自分のパターン）の、格子からのずれとアクセントを、ほかの楽器の MIDI に入れます。高さ・コードは変えません。🎯 の補正と同じ記録なので、二重にはなりません（もう一度入れると、元から計算しなおします）</div>';
    if (!srcs.length) { return h + '<div class="dpl-row small dpl-why">まだ弾いて録ったクリップも、⭐ 自分のパターンもありません</div></details>'; }
    h += '<div class="dpl-row small">元 <select class="dpl-gvsrc" aria-label="ノリの元"' + dis + '>';
    for (i = 0; i < srcs.length; i++) { h += '<option value="' + esc(srcs[i].id) + '"' + (srcs[i].id === ui.gvSrc ? ' selected' : '') + '>' + esc(srcs[i].name) + '</option>'; }
    h += '</select></div>';
    if (sc) { var fs = M.findClip(p, sc), nb = fs ? Math.max(1, M.tickToBar(p, fs.clip.start + fs.clip.len - 1).bar - M.tickToBar(p, fs.clip.start).bar + 1) : 1; if (ui.gvBar > nb) { ui.gvBar = 1; } h += '<div class="dpl-row small"><select class="dpl-gvbar" aria-label="何小節目から"' + dis + '>'; for (i = 1; i <= nb; i++) { h += '<option value="' + i + '"' + (i === ui.gvBar ? ' selected' : '') + '>' + i + '</option>'; } h += '</select> 小節目から ' + [1, 2, 4].map(function (n) { return '<button class="modal-btn daw-small' + (ui.gvBars === n ? ' daw-on' : '') + '" data-pl="gvbars:' + n + '"' + dis + '>' + n + ' 小節</button>'; }).join("") + '</div>'; }
    h += '<div class="dpl-row small">格子 ' + [["16", "16 分"], ["8", "8 分"]].map(function (g) { return '<button class="modal-btn daw-small' + (ui.gvGrid === g[0] ? ' daw-on' : '') + '" data-pl="gvg:' + g[0] + '"' + dis + '>' + g[1] + '</button>'; }).join("") + '</div>';
    if (!tgs.length) { return h + '<div class="dpl-row small dpl-why">ノリを入れる ベース・ドラム・ピアノの MIDI のクリップがありません（🎸 バンド伴奏などで作れます）</div></details>'; }
    var secs9 = M.sectionsOf(p); // §347 A61: 入れる先
    h += '<div class="dpl-row small">入れる先 ' + [["clip", "えらんだクリップ"], ["sec", "セクションの伴奏全部"], ["all", "曲の伴奏全部"]].map(function (z) { return z[0] === "sec" && !secs9.length ? '' : '<button class="modal-btn daw-small' + (ui.gvScope === z[0] ? ' daw-on' : '') + '" data-pl="gvsc:' + z[0] + '"' + dis + '>' + z[1] + '</button>'; }).join("") + '</div>';
    if (ui.gvScope === "sec") {
      if (!secs9.some(function (z) { return z.id === ui.gvSec; })) { var cf9 = M.findClip(p, ui.gvCid); ui.gvSec = (secs9.filter(function (z) { return cf9 && cf9.clip.start >= z.tick && cf9.clip.start < z.tick + z.len; })[0] || secs9[0] || { id: "" }).id; }
      h += '<div class="dpl-row small">セクション <select class="dpl-gvsec" aria-label="ノリを入れるセクション"' + dis + '>' + secs9.map(function (z) { return '<option value="' + esc(z.id) + '"' + (z.id === ui.gvSec ? ' selected' : '') + '>' + esc(z.name) + '（' + M.tickToBar(p, z.tick).bar + '〜' + M.tickToBar(p, z.tick + z.len - 1).bar + ' 小節）</option>'; }).join("") + '</select></div>';
    }
    if (ui.gvScope !== "clip") { return h + gvBulkHtml(host, dis) + '</details>'; }
    h += '<div class="dpl-row small">先 <select class="dpl-gvcid" aria-label="ノリを入れるクリップ"' + dis + '>';
    for (i = 0; i < tgs.length; i++) { h += '<option value="' + esc(tgs[i].c.id) + '"' + (tgs[i].c.id === ui.gvCid ? ' selected' : '') + '>' + esc((tgs[i].kind === "drum" ? "🥁 " : tgs[i].kind === "bass" ? "🔊 " : "🎹 ") + tgs[i].name) + '</option>'; }
    h += '</select></div>';
    h += gvAmtHtml(dis);
    var pl = gvPlan(host), tf = M.findClip(p, ui.gvCid), cur = tf ? qzOf(tf.clip) : null;
    if (pl.ok) { h += '<div class="small dpl-hint">' + esc(pl.kindName) + '。動くかたまり ' + pl.moved + ' / ' + pl.groups + '・いちばん大きい移動 ' + pl.maxMs + 'ms・強さを変える音 ' + (pl.velN || 0) + (pl.gvSkip ? '・拍子が型とちがう所の ' + pl.gvSkip + ' かたまりは動かさない' : '') + (pl.skipped ? '・同じ高さの音と同じ位置になる ' + pl.skipped + ' 個は動かさない' : '') + '</div>' + (cur && !cur.gv ? '<div class="small dpl-hint">&#x1F3AF; いまの補正は外して、元の位置からノリを入れます（二重にしません）</div>' : '') + (pl.xgen === "gen" || pl.xgen === "groove" ? '<div class="small dpl-hint">&#x1F3B8; 作ったままの伴奏です。ノリを入れても、コードを変えると作りなおして同じノリを入れなおします（ノリは重ねません。音符を手で直すと、手直しを優先して変えません）</div>' : (pl.xgen === "edited" ? '<div class="small dpl-hint">&#x26A0;&#xFE0F; 手で直した伴奏です。ノリは入れられますが、コードを変えてもついてきません（手直しを優先）</div>' : '')); }
    else { h += '<div class="dpl-row small dpl-why">' + esc(pl.why) + '</div>'; }
    h += '<div class="dpl-btns">';
    for (i = 0; i < 2; i++) { var w = i ? "gn" : "go", on = ui.hear && ui.hear.cid === ui.gvCid && ui.hear.id === w && host.hearing(ui.hear.tok); h += '<button class="modal-btn daw-small" data-pl="gvh:' + w + '"' + dis + '>' + (on ? '&#x23F9;&#xFE0F;' : '&#x25B6;&#xFE0F;') + (i ? ' ノリのあと' : ' 元のまま') + '</button>'; }
    h += '<button class="modal-btn dpl-genb" data-pl="gvapply"' + (pl.ok ? dis : ' disabled') + '>&#x1F30A; ノリを入れる</button></div>';
    if (cur) { h += '<div class="dpl-row small">いま: ' + (cur.gv ? '&#x1F30A; ' + esc(cur.gv.name) + '・' + cur.amt + '%' : '&#x1F3AF; 補正 ' + cur.amt + '%') + (cur.v === 2 ? '（' + cur.moves.length + ' 音）' : '') + ' <button class="modal-btn daw-small" data-pl="gvrm"' + dis + '>&#x21A9;&#xFE0F; 外す</button></div>'; }
    return h + '</details>';
  }
  // ---------- §347 A51: MIDI のテイクを組み合わせる（コンピング・小節か拍ごと・結果は新しいテイク）----------
  // 元のテイク（A〜H）は変えない。かたまり（ストローク・和音 ＝ A48 と同じ考え）の最初の音がある所の列のテイクから、かたまりごと持ってくる（小節の線をまたぐストロークも切らない）
  var COMP_MAX = 64;
  function takeData(c, id) {
    var mt = mtOf(c), i;
    if (mt === undefined || !mtValid(mt)) { return id === "A" ? { notes: c.notes, perf: c.ext && c.ext.perf, cur: true } : null; }
    for (i = 0; i < mt.list.length; i++) { var e = mt.list[i]; if (e.id === id) { return e.id === mt.cur ? { notes: c.notes, perf: c.ext && c.ext.perf, cur: true } : { notes: e.notes || [], perf: e.perf, cur: false }; } }
    return null;
  }
  // 列（クリップの頭からの tick）: 小節 ＝ 小節ごと・拍 ＝ 拍ごと（6/8・12/8 は付点 4 分）。64 列まで
  function compCols(p, c, unit) {
    var M = DM(), out = [], b0 = M.tickToBar(p, c.start).bar - 1, b1 = M.tickToBar(p, c.start + c.len - 1).bar, b, k;
    for (b = b0; b < b1 && out.length < COMP_MAX; b++) {
      var s = M.barToTick(p, b), e = M.barToTick(p, b + 1), mt = M.meterAt(p, s);
      if (unit !== "beat") { out.push({ a: s - c.start, b: Math.min(e, c.start + c.len) - c.start, label: String(b + 1) }); continue; }
      var bt = isComp(mt) ? M.PPQ * 3 / 2 : Math.round(M.PPQ * 4 / (mt.den || 4));
      for (k = 0; s + k * bt < e && out.length < COMP_MAX; k++) { out.push({ a: s + k * bt - c.start, b: Math.min(e, s + (k + 1) * bt, c.start + c.len) - c.start, label: (b + 1) + "." + (k + 1) }); }
    }
    return out.filter(function (x) { return x.b > x.a; });
  }
  function noteGroups(p, c, items, kind) {
    var M = DM(), K = QZ_KIND[kind] || QZ_KIND.keys, idx = items.map(function (it, k) { return k; }), groups = [], g = null, i;
    idx.sort(function (a, b) { return items[a].n[0] - items[b].n[0] || a - b; });
    for (i = 0; i < idx.length; i++) {
      var k = idx[i], sec = M.tickToSec(p, c.start + items[k].n[0]);
      if (!g || sec - g.last > K.grp + 1e-9 || sec - g.first > K.span + 1e-9 || (kind === "str" && items[k].s >= 0 && g.ks.some(function (q) { return items[q].s === items[k].s; })) || g.ks.some(function (q) { return items[q].n[2] === items[k].n[2] && !(kind === "str" && items[q].s >= 0 && items[k].s >= 0); })) { g = { ks: [], first: sec, last: sec }; /* §347 A57: 弦楽器で弦がわかるときは、同じ高さでも別の弦なら同じストローク（ウクレレの Am・F の A4 が 2 本）。同じ弦は手前の条件で分ける */ groups.push(g); }
      g.ks.push(k); g.last = sec;
    }
    return groups;
  }
  // 組み合わせを作る（曲は変えない）。sel ＝ 列ごとのテイクの id → { ok, why, notes, str, perf, from（テイクごとの列の数）}
  function compBuild(p, t, c, sel, unit) {
    var M = DM(), why = clipWhy(p, c), tk = takesOf(c);
    if (why) { return { ok: false, why: why }; }
    if (!tk.ok || tk.list.length < 2) { return { ok: false, why: "テイクが 2 つ以上あるクリップで使えます（🎞️ 別テイク・✂️ 部分録り直しで増やせます）" }; }
    var cols = compCols(p, c, unit), kind = qzKind(p, t, c), items = [], from = {}, srcs = {}, i;
    if (!isArr(sel) || sel.length !== cols.length) { return { ok: false, why: "列の数が合いません（もう一度選んでください）" }; }
    sel.forEach(function (id) { if (!srcs[id]) { var d = takeData(c, id); if (!d) { return; } var fake = { type: "midi", notes: d.notes, ext: d.perf ? { perf: d.perf } : {} }, px = perfOf(fake); srcs[id] = { notes: d.notes, perf: d.perf, str: d.notes.map(function (n, j) { return px && typeof px.str[j] === "number" ? px.str[j] : -1; }), qz: d.perf && isObj(d.perf.qz) && d.perf.qz.v === 2 ? d.perf.qz : null }; } });
    for (i = 0; i < sel.length; i++) { if (!srcs[sel[i]]) { return { ok: false, why: "テイク " + sel[i] + " が見つかりません" }; } from[sel[i]] = (from[sel[i]] || 0) + 1; }
    function colOf(tick) { for (var q = 0; q < cols.length; q++) { if (tick >= cols[q].a && tick < cols[q].b) { return q; } } return tick < 0 ? 0 : cols.length - 1; }
    Object.keys(srcs).forEach(function (id) {
      var S = srcs[id], its = S.notes.map(function (n, j) { return { n: n.slice(), s: S.str[j], i: j, take: id }; });
      noteGroups(p, c, its, kind).forEach(function (g) { var col = colOf(its[g.ks[0]].n[0]); if (sel[col] === id) { g.ks.forEach(function (q) { its[q].col = col; items.push(its[q]); }); } });
    });
    items.sort(function (a, b) { return a.n[0] - b.n[0] || a.n[2] - b.n[2] || a.col - b.col; });
    // 境目: 同じ高さの同じ位置 ＝ 1 つ（あとの列のテイクの音を残す）。同じ弦・同じ高さで次の音が来たら前の音をそこで止める（ちがうテイクの音が重ならない）
    var out = [], lastP = {}, lastS = {}, dup = 0, cut = 0;
    for (i = 0; i < items.length; i++) {
      var it = items[i], pv = lastP[it.n[2]];
      if (pv && pv.n[0] === it.n[0]) { if (pv.take !== it.take && it.col > pv.col) { out.splice(out.indexOf(pv), 1); } else { dup++; continue; } dup++; }
      [pv && out.indexOf(pv) >= 0 ? pv : null, it.s >= 0 ? lastS[it.s] : null].forEach(function (q) { if (q && q !== it && q.n[1] > 0 && q.n[0] + q.n[1] > it.n[0] && q.n[0] < it.n[0]) { q.n[1] = Math.max(1, it.n[0] - q.n[0]); if (q.take !== it.take) { cut++; } } });
      if (it.n[1] > 0 && it.n[0] + it.n[1] > c.len) { it.n[1] = Math.max(1, c.len - it.n[0]); }
      out.push(it); lastP[it.n[2]] = it; if (it.s >= 0) { lastS[it.s] = it; }
    }
    if (!out.length) { return { ok: false, why: "選んだ所に音がありません" }; }
    if (out.length > maxNotes()) { return { ok: false, why: "音符が多すぎます" }; }
    // 演奏の情報（弦の番号・A48 の補正の記録のうち、持ってきた音の分）
    var insts = {}, moves = [];
    Object.keys(srcs).forEach(function (id) { var pf = srcs[id].perf; if (pf && pf.inst) { insts[pf.inst] = 1; } });
    out.forEach(function (it) { moves = moves.concat(qzCarry(srcs[it.take].qz, [it.n])); }); // 境目で短くした音は、外しても短いまま（重ならない）・A54 の強さの前後も
    var ik = Object.keys(insts), base = srcs[sel[0]].perf || {}, notes = out.map(function (x) { return x.n; });
    var perf = { v: 2, inst: ik.length === 1 ? ik[0] : (ik.length ? "mix" : "uke"), tun: base.tun || "", src: "live", str: out.map(function (x) { return x.s; }), passes: [], comp: Math.round(Number(base.comp) || 0), auto: Math.round(Number(base.auto) || 0), sig: "", cmp: { unit: unit === "beat" ? "beat" : "bar", sel: sel.slice() } };
    if (moves.length) { perf.qz = { v: 2, grid: "16", amt: 0, at: Date.now(), moves: moves }; }
    return { ok: true, notes: notes, str: perf.str, perf: perf, from: from, dup: dup, cut: cut, cols: cols };
  }
  function compSel(host, c) {
    var p = host.project(), cols = compCols(p, c, ui.cunit), tk = takesOf(c);
    if (!ui.comp || ui.comp.cid !== c.id || ui.comp.unit !== ui.cunit || ui.comp.sel.length !== cols.length || ui.comp.sel.some(function (id) { return !tk.list.some(function (e) { return e.id === id; }); })) { ui.comp = { cid: c.id, unit: ui.cunit, sel: cols.map(function () { return tk.cur || "A"; }) }; }
    return { cols: cols, sel: ui.comp.sel, tk: tk };
  }
  function compApply(host, cid) {
    var p = host.project(), M = DM(), f = M.findClip(p, cid);
    if (!f || ui.rec) { return { ok: false, why: ui.rec ? "録音中はできません" : "クリップがありません" }; }
    var cs = compSel(host, f.clip), r = compBuild(p, f.track, f.clip, cs.sel, ui.cunit);
    if (!r.ok) { return r; }
    var snap = host.snap(), mt0 = mtOf(f.clip), nid = mt0 && mtValid(mt0) ? freeId(mt0) : "B", sum = Object.keys(r.from).map(function (id) { return id + "×" + r.from[id]; }).join("・");
    var rt = addTake(f.clip, r.notes, r.perf, ("テイク " + nid + "（組み合わせ: " + sum + "）").substring(0, 40), Date.now());
    if (!rt.ok) { host.restore(snap); return rt; }
    host.commit(snap, "", f.track.id, f.clip.id);
    return { ok: true, id: rt.id, r: r };
  }
  function compHear(host, cid) {
    var p = host.project(), M = DM(), f = M.findClip(p, cid);
    if (!f) { return { ok: false, why: "クリップがありません" }; }
    if (ui.hear && ui.hear.cid === cid && ui.hear.id === "cmp" && host.hearing(ui.hear.tok)) { stopHear(host); return { ok: true, stopped: true }; }
    stopHear(host);
    var cs = compSel(host, f.clip), r = compBuild(p, f.track, f.clip, cs.sel, ui.cunit);
    if (!r.ok) { return r; }
    var shadow = copy(p), sf = M.findClip(shadow, cid), tok = {};
    sf.clip.notes = M.cleanNotes(copy(r.notes)); if (sf.clip.ext) { delete sf.clip.ext.mtakes; }
    if (!host.hear(shadow, sf.clip.start, sf.clip.start + sf.clip.len, tok)) { return { ok: false, why: host.msg() || "鳴らせませんでした" }; }
    ui.hear = { cid: cid, id: "cmp", tok: tok };
    return { ok: true };
  }
  function compHtml(host, f, tk) {
    var p = host.project(), dis = ui.rec ? ' disabled' : '', cs = compSel(host, f.clip), i, j, h, on = ui.hear && ui.hear.cid === f.clip.id && ui.hear.id === "cmp" && host.hearing(ui.hear.tok);
    h = '<details class="dpl-gen dpl-comp"' + (ui.compOpen ? ' open' : '') + '><summary>&#x1F9E9; テイクを組み合わせる（いい所どり）</summary>';
    h += '<div class="dpl-row small">区切り <button class="modal-btn daw-small' + (ui.cunit !== "beat" ? ' daw-on' : '') + '" data-pl="cu:bar"' + dis + '>小節</button><button class="modal-btn daw-small' + (ui.cunit === "beat" ? ' daw-on' : '') + '" data-pl="cu:beat"' + dis + '>拍</button> <span class="dpl-hint">マスをタップ ＝ その所はそのテイク・テイクの名前 ＝ 全部をそのテイク</span></div>';
    h += '<div class="dpl-cgrid" role="grid" style="grid-template-columns: 44px repeat(' + cs.cols.length + ', minmax(30px, 1fr));"><span class="dpl-cgh"></span>';
    for (j = 0; j < cs.cols.length; j++) { h += '<span class="dpl-cgh">' + esc(cs.cols[j].label) + '</span>'; }
    for (i = 0; i < tk.list.length; i++) {
      var e = tk.list[i];
      h += '<button class="modal-btn dpl-crow" data-pl="ca:' + esc(e.id) + '"' + dis + '>' + esc(e.id) + '</button>';
      for (j = 0; j < cs.cols.length; j++) { var sel = cs.sel[j] === e.id; h += '<button class="modal-btn dpl-cc' + (sel ? ' on' : '') + '" data-pl="cc:' + j + ':' + esc(e.id) + '" aria-pressed="' + sel + '"' + dis + '>' + (sel ? '&#x25CF;' : '') + '</button>'; }
    }
    h += '</div>';
    var r = compBuild(p, f.track, f.clip, cs.sel, ui.cunit);
    h += '<div class="small dpl-hint">' + (r.ok ? '組み合わせ: ' + Object.keys(r.from).map(function (id) { return id + " " + r.from[id] + " か所"; }).join("・") + '・音符 ' + r.notes.length + (r.cut ? '・境目で止めた音 ' + r.cut : '') + '。ストローク・和音はかたまりごと（最初の音がある所のテイク）。元のテイクは変えません' : esc(r.why)) + '</div>';
    h += '<div class="dpl-btns"><button class="modal-btn daw-small" data-pl="chear"' + (r.ok ? dis : ' disabled') + '>' + (on ? '&#x23F9;&#xFE0F;' : '&#x25B6;&#xFE0F;') + ' 組み合わせを試聴</button><button class="modal-btn dpl-genb" data-pl="cok"' + (r.ok ? dis : ' disabled') + '>&#x1F9E9; 新しいテイクにする</button><button class="modal-btn daw-small" data-pl="cr"' + dis + '>&#x21BA; 選び直す</button></div>';
    return h + '</details>';
  }
  // ---------- §347 A52: 再生に合わせてコードのボタンを押して、曲のコード（🎼）を作る ----------
  // 録るのは押した時刻だけ（音符は作らない）。カウントイン・入力の遅れ（自動 ＋ 手での補正）を引いて、小節か拍の頭にいちばん近い所へ置く
  // 確定 ＝ 🎄 の chordPlan／chordApply（A6）＝ 作ったままの伴奏・🎸 バンドがついてくる・手で直したクリップは元のまま。いまあるコードは はじめ「空いている小節だけ」
  function crecRange(p) {
    var M = DM(), lr = M.loopRange(p);
    if (ui.ckloop && p.practice && p.practice.loopOn && lr.b > lr.a) { return { a: lr.a, b: Math.min(lr.b, M.barToTick(p, M.tickToBar(p, lr.a).bar - 1 + 64)) }; }
    var b0 = Math.max(1, Math.round(Number(ui.ckbar) || 1)) - 1, n = Math.max(1, Math.min(64, Math.round(Number(ui.ckbars) || 8)));
    return { a: M.barToTick(p, b0), b: M.barToTick(p, b0 + n) };
  }
  function crecStart(host) {
    if (ui.rec || ui.crec) { return { ok: false, why: "録音中です" }; }
    stopHear(host);
    var p = host.project(), M = DM(), ac = host.ac(), rg = crecRange(p);
    if (!ac) { return { ok: false, why: "音を出す準備ができませんでした" }; }
    var m0 = M.meterAt(p, rg.a), beat = 60 / M.bpmAt(p, rg.a) * 4 / (m0.den || 4), tok = {};
    ui.crec = { tok: tok, state: "wait", a: rg.a, b: rg.b, presses: [], auto: host.autoLat(), manual: ui.manual, beat: beat, beats: m0.num, lead: m0.num * beat, since: perfNow(), timer: null, t0: 0, tEnd: 0, ac: ac };
    ui.cres = null;
    if (!host.startPlay({ from: rg.a, a: rg.a, b: rg.b, loop: false, delay: m0.num * beat, tag: tok })) { ui.crec = null; return { ok: false, why: host.msg() || "伴奏を鳴らせませんでした" }; }
    ui.crec.timer = setInterval(function () { crecTick(); }, 40);
    crecTick();
    return { ok: true };
  }
  function crecTick() {
    var host = ui.host, r = ui.crec;
    if (!host || !r) { return; }
    var P = host.player(), p = host.project(), M = DM();
    if (r.state === "wait") {
      if (P && P.tag === r.tok) { r.ac = P.ac; r.t0 = P.t0 + M.tickToSec(p, r.a) - M.tickToSec(p, P.tick0); r.tEnd = r.t0 + M.tickToSec(p, r.b) - M.tickToSec(p, r.a); r.state = "count"; host.clicks(r.ac, r.t0 - r.lead, r.beat, r.beats); refresh(); }
      else if (P && P.tag !== r.tok) { crecStop("&#x26A0;&#xFE0F; ほかの再生がはじまったので、やめました（曲は変えていません）"); }
      else if (perfNow() - r.since > WAIT_MS && !host.waiting()) { crecStop("&#x26A0;&#xFE0F; 伴奏の準備ができませんでした（曲は変えていません）"); }
      return;
    }
    var now = r.ac.currentTime;
    if (!P || P.tag !== r.tok) { if (now >= r.tEnd - 0.03) { crecFinish(); } else { crecStop("&#x26A0;&#xFE0F; 再生が止まったので、やめました（曲は変えていません）"); } return; }
    if (r.state === "count" && now >= r.t0) { r.state = "rec"; }
    if (now >= r.tEnd + 0.05) { crecFinish(); }
  }
  function crecEnd() { var r = ui.crec; if (r && r.timer) { clearInterval(r.timer); } ui.crec = null; return r; }
  function crecStop(msg) { var host = ui.host, r = crecEnd(); if (r && host) { host.stopPlay(); } ui.msg = msg || "コードの入力をやめました（曲は変えていません）"; refresh(); }
  // ボタンを押した（AudioContext の時刻 t）
  function crecPress(host, nm, t) {
    var r = ui.crec;
    if (!r || (r.state !== "count" && r.state !== "rec") || r.presses.length >= 512) { return false; }
    r.presses.push({ t: t, name: String(nm) });
    if (ui.inst === "gtr" || ui.inst === "uke") { strumAt(host, "down", t, 0.55); } // 押したことがわかるように鳴らす（録らない）
    return true;
  }
  // 小節・拍の頭（範囲の中・a からの tick）
  function crecGrid(p, a, b, unit) {
    var M = DM(), out = [], bar = M.tickToBar(p, a).bar - 1, g = 0;
    while (g++ < 4096) { var s = M.barToTick(p, bar); if (s >= b) { break; } var e = M.barToTick(p, bar + 1), mt = M.meterAt(p, s), bt = unit === "beat" ? (isComp(mt) ? M.PPQ * 3 / 2 : Math.round(M.PPQ * 4 / (mt.den || 4))) : e - s, k; for (k = 0; s + k * bt < e; k++) { out.push({ t: s + k * bt, bar: bar, down: k === 0 }); } bar++; }
    return out;
  }
  // キー（曲のキー。無ければ最初のコードから: 根音・マイナーかどうか）
  function crecKey(p, presses) {
    var X0 = window.UGXmas, sk = X0 ? X0.songKey(p) : { key: null }, cc = C();
    if (sk.key !== null) { return { key: sk.key, kmode: sk.kmode, song: true }; }
    var sp = null; try { sp = presses.length && cc ? cc.parse(presses[0].name) : null; } catch (e) { sp = null; }
    return { key: sp ? ((sp.root % 12) + 12) % 12 : 0, kmode: sp && sp.parts && sp.parts.indexOf("m") >= 0 ? "min" : "maj", song: false };
  }
  // 録った押した時刻 → 結果（位置・コードの id）。位置 ＝ 補正を引いた時刻の、いちばん近い小節／拍の頭（同じ所に何回押したら最後のもの）
  function crecResult(p, r, unit) {
    var M = DM(), X0 = window.UGXmas, comp = (r.auto + r.manual) / 1000, base = M.tickToSec(p, r.a), grid = crecGrid(p, r.a, r.b, unit), out = [], i;
    for (i = 0; i < r.presses.length; i++) {
      var s0 = base + (r.presses[i].t - r.t0) - comp, tk = s0 >= 0 ? M.secToTick(p, s0) : -1, best = null, bd = Infinity;
      grid.forEach(function (gp) { var d = Math.abs(gp.t - tk); if (d < bd) { bd = d; best = gp; } });
      if (!best || tk < r.a - M.PPQ || tk >= r.b + M.PPQ / 2) { continue; }
      var prev = out.filter(function (x) { return x.t === best.t; })[0];
      if (prev) { prev.name = r.presses[i].name; prev.raw = tk; } else { out.push({ t: best.t, name: r.presses[i].name, raw: tk }); }
    }
    out.sort(function (x, y) { return x.t - y.t; });
    return { a: r.a, b: r.b, unit: unit, list: out, grid: grid };
  }
  // 結果 → 曲のコードの書きかえ（小節ごと: その小節の頭で鳴っているコード）・拍の途中の変化（白玉のクリップ用）・見本の表
  function crecEdits(p, res) {
    var M = DM(), X0 = window.UGXmas, kk = crecKey(p, res.list), fp = { ext: { xmKey: kk.key, xmMode: kk.kmode === "min" ? "min" : undefined }, tracks: [] }, cur = X0.songChords(p), edits = {}, rows = [], bad = [], mid = 0, i;
    var parsed = res.list.map(function (x) { var q = X0.chordParse(kk.song ? p : fp, x.name); if (!q.ok && bad.indexOf(x.name) < 0) { bad.push(x.name); } return { t: x.t, name: x.name, id: q.ok ? q.id : null, why: q.ok ? "" : q.why }; }).filter(function (x) { return x.id; });
    var b0 = M.tickToBar(p, res.a).bar - 1, b1 = M.tickToBar(p, res.b - 1).bar, j = -1, b;
    for (b = b0; b < b1; b++) {
      var bs = M.barToTick(p, b), be = M.barToTick(p, b + 1);
      while (j + 1 < parsed.length && parsed[j + 1].t <= bs) { j++; }
      var inBar = parsed.filter(function (x) { return x.t > bs && x.t < be; });
      if (inBar.length) { mid += inBar.length; }
      var at = j >= 0 ? parsed[j] : (inBar.length ? inBar[0] : null);
      if (!at) { continue; }
      var old = cur[String(b)] || null, keep = ui.cover !== "all" && old && old !== at.id;
      rows.push({ bar: b, from: old, to: at.id, keep: keep, same: old === at.id });
      if (!keep && old !== at.id) { edits[String(b)] = at.id; }
    }
    return { kk: kk, edits: edits, rows: rows, bad: bad, mid: mid, parsed: parsed };
  }
  // 拍の途中の変化も残す白玉のクリップ（A38 の 🪄 白玉 → ストローク の元になる）
  function crecBlockNotes(p, res, ce) {
    var M = DM(), X0 = window.UGXmas, out = [], i, segs = ce.parsed;
    for (i = 0; i < segs.length; i++) {
      var a = segs[i].t, b = i + 1 < segs.length ? segs[i + 1].t : res.b, ch = X0.chordOf(ce.kk.key, segs[i].id), pcs = ch.pcs.slice(0, 4), k;
      if (b <= a) { continue; }
      for (k = 0; k < pcs.length; k++) { var m = 60 + ((pcs[k] - 0) % 12 + 12) % 12; if (m > 71) { m -= 12; } out.push([a - res.a, Math.max(1, b - a - 10), m, 0.6]); }
      out.push([a - res.a, Math.max(1, b - a - 10), 36 + ((ch.bass % 12) + 12) % 12, 0.6]);
    }
    return out;
  }
  function crecApplyTo(p, res, ce, withClip) {
    var X0 = window.UGXmas, M = DM(), n = 0;
    if (Object.keys(ce.edits).length) { var pl = X0.chordPlan(p, ce.edits, "keep"); if (pl.ok) { X0.chordApply(p, pl, ce.kk.key, ce.kk.kmode); n = pl.n; } }
    else if (X0.songKey(p).key === null) { p.ext = p.ext || {}; p.ext.xmKey = ce.kk.key; if (ce.kk.kmode === "min") { p.ext.xmMode = "min"; } }
    var clipId = "";
    if (withClip && ce.parsed.length) { var t = X0.makeTrack(p, "xm-warmpiano", "コード（録った）"); if (t) { var c = M.newMidiClip(p, t, res.a, res.b - res.a, crecBlockNotes(p, res, ce), "🎼 録ったコード"); clipId = c.id; } }
    return { n: n, clip: clipId };
  }
  function crecConfirm(host) {
    var res = ui.cres; if (!res || ui.rec || ui.crec) { return { ok: false, why: "録ったコードがありません" }; }
    var p = host.project(), ce = crecEdits(p, res);
    if (!Object.keys(ce.edits).length && !(ui.cclip && ce.mid)) { return { ok: false, why: ce.rows.length ? "変わるコードがありません（いまあるコードを残す設定です。上書きするなら「上書きする」）" : "読めるコードがありませんでした" + (ce.bad.length ? "（" + ce.bad.join("・") + "）" : "") }; }
    var snap = host.snapAll ? host.snapAll() : host.snap(), r = crecApplyTo(p, res, ce, ui.cclip && ce.mid > 0);
    host.commit(snap, "", "", r.clip || "");
    ui.cres = null;
    return { ok: true, bars: Object.keys(ce.edits).length, n: r.n, clip: r.clip };
  }
  function crecHear(host) {
    var res = ui.cres, p = host.project(), M = DM();
    if (ui.hear && ui.hear.id === "crec" && host.hearing(ui.hear.tok)) { stopHear(host); return { ok: true, stopped: true }; }
    stopHear(host);
    if (!res) { return { ok: false, why: "録ったコードがありません" }; }
    var sh = copy(p), ce = crecEdits(sh, res), tok = {};
    crecApplyTo(sh, res, ce, ui.cclip && ce.mid > 0);
    if (!host.hear(sh, res.a, Math.min(res.b, M.barToTick(p, M.tickToBar(p, res.a).bar - 1 + 8)), tok)) { return { ok: false, why: host.msg() || "鳴らせませんでした" }; }
    ui.hear = { cid: "", id: "crec", tok: tok };
    return { ok: true };
  }
  function crecHtml(host) {
    var p = host.project(), M = DM(), X0 = window.UGXmas, r = ui.crec, res = ui.cres, dis = ui.rec ? ' disabled' : '', h, i, rg = crecRange(p);
    if (!X0 || !X0.chordPlan) { return ''; }
    h = '<details class="dpl-gen dpl-crec"' + (ui.ckOpen || r || res ? ' open' : '') + '><summary>&#x1F3BC; コード進行を録る（再生に合わせてボタン）</summary>';
    if (r) {
      var now = r.ac ? r.ac.currentTime : 0, st = r.state === "wait" ? "&#x23F3; 伴奏を準備しています…" : (now < r.t0 ? "&#x1F941; カウント " + Math.max(1, Math.min(r.beats, Math.ceil((r.t0 - now) / r.beat - 1e-6))) : "&#x1F534; 押したコード " + r.presses.length + " 回・" + M.tickToBar(p, Math.min(r.b - 1, host.playTick())).bar + " 小節");
      return h + '<div class="dpl-row small dpl-crst" aria-live="polite">' + st + '</div><div class="small dpl-hint">上のコードのボタンを、変わる所で押してください（少し早く押しても、いちばん近い' + (ui.ckunit === "beat" ? '拍' : '小節') + 'の頭に置きます）</div><div class="dpl-btns"><button class="modal-btn" data-pl="ckstop">&#x25A0; 止める</button><button class="modal-btn" data-pl="ckcancel">&#x2716; やめる</button></div></details>';
    }
    h += '<div class="dpl-row small">範囲 <input type="number" class="dpl-ckbar" min="1" max="256" value="' + (ui.ckbar || 1) + '"' + dis + ' aria-label="何小節目から"> 小節目から <select class="dpl-ckbars"' + dis + ' aria-label="何小節">' + [4, 8, 16, 32, 64].map(function (n) { return '<option value="' + n + '"' + ((ui.ckbars || 8) === n ? ' selected' : '') + '>' + n + '</option>'; }).join("") + '</select> 小節 <button class="modal-btn daw-small' + (ui.ckloop ? ' daw-on' : '') + '" data-pl="ckloop"' + dis + '>&#x1F501; ループの範囲</button></div>';
    h += '<div class="dpl-row small">置く所 <button class="modal-btn daw-small' + (ui.ckunit !== "beat" ? ' daw-on' : '') + '" data-pl="cku:bar"' + dis + '>小節の頭</button><button class="modal-btn daw-small' + (ui.ckunit === "beat" ? ' daw-on' : '') + '" data-pl="cku:beat"' + dis + '>拍の頭</button> いまあるコード <button class="modal-btn daw-small' + (ui.cover !== "all" ? ' daw-on' : '') + '" data-pl="ckov:empty"' + dis + '>残す</button><button class="modal-btn daw-small' + (ui.cover === "all" ? ' daw-on' : '') + '" data-pl="ckov:all"' + dis + '>上書きする</button></div>';
    if (!res && ui.ckdone) { h += '<div class="dpl-btns dpl-next small"><button class="modal-btn daw-small" data-pl="toBand">&#x1F3B8; バンド伴奏を作る</button><button class="modal-btn daw-small" data-pl="ckgen">&#x1FA84; ストロークを作る（自分のパターンも）</button></div>'; } // §347 A52: A41・A43 へ
    if (!res) { h += '<div class="dpl-btns"><button class="modal-btn dpl-genb" data-pl="ckrec"' + dis + '>&#x23FA;&#xFE0F; ' + M.tickToBar(p, rg.a).bar + '〜' + M.tickToBar(p, rg.b - 1).bar + ' 小節を録る（カウントイン 1 小節）</button></div><div class="small dpl-hint">録るのはコードだけ（音符は作りません）。ずれの補正 ' + (host.autoLat() + ui.manual) + 'ms を引いて置きます</div>'; return h + '</details>'; }
    var ce = crecEdits(p, res);
    h += '<div class="small"><b>録ったコード</b>（キー ' + esc(X0.KEYS[ce.kk.key]) + (ce.kk.kmode === "min" ? " マイナー" : "") + (ce.kk.song ? "" : "・最初のコードから決めた") + '・まだ曲は変えていません）</div><div class="dpl-cklist">';
    for (i = 0; i < res.list.length; i++) { var x = res.list[i], b = M.tickToBar(p, x.t), okp = ce.parsed.some(function (q) { return q.t === x.t; }); h += '<div class="dpl-row small dpl-ckrow"><span><b>' + esc(x.name) + '</b> ' + b.bar + ' 小節 ' + (res.unit === "beat" ? b.beat + ' 拍' : '') + (okp ? '' : ' <span class="dpl-why">（このキーの伴奏に無い・使いません）</span>') + '</span><button class="modal-btn daw-small" data-pl="ckm:' + i + ':-1" aria-label="前へ">&#x25C0;</button><button class="modal-btn daw-small" data-pl="ckm:' + i + ':1" aria-label="後ろへ">&#x25B6;</button><button class="modal-btn daw-small" data-pl="ckx:' + i + '" aria-label="外す">&#x2716;</button></div>'; }
    h += '</div><div class="small">小節のコード: ' + ce.rows.map(function (rw) { var nm = X0.chordOf(ce.kk.key, rw.to).name; return (rw.bar + 1) + ':' + (rw.keep ? '<s>' + esc(nm) + '</s>（いまのまま）' : (rw.same ? esc(nm) : '<b>' + esc(nm) + '</b>')); }).join(" ") + '</div>';
    if (ce.mid) { h += '<div class="dpl-row small"><button class="modal-btn daw-small' + (ui.cclip ? ' daw-on' : '') + '" data-pl="ckclip">&#x1F3B9; 拍の途中の変化（' + ce.mid + '）を白玉のクリップにも ' + (ui.cclip ? 'ON' : 'OFF') + '</button> <span class="dpl-hint">曲のコードは小節ごと。拍の途中の変化は白玉 → 🪄 ストロークで使えます</span></div>'; }
    var hon = ui.hear && ui.hear.id === "crec" && host.hearing(ui.hear.tok);
    h += '<div class="dpl-btns"><button class="modal-btn daw-small" data-pl="ckhear">' + (hon ? '&#x23F9;&#xFE0F;' : '&#x25B6;&#xFE0F;') + ' 試聴（伴奏がついてくる）</button><button class="modal-btn dpl-genb" data-pl="ckok">&#x2705; 曲のコードにする（' + Object.keys(ce.edits).length + ' 小節）</button><button class="modal-btn daw-small" data-pl="ckredo">&#x23FA;&#xFE0F; 録りなおす</button><button class="modal-btn daw-small" data-pl="ckdrop">&#x2716; 捨てる</button></div>';
    h += '<div class="small dpl-hint">確定すると、作ったままの伴奏・🎸 バンドが新しいコードについてきます（手で直したクリップは元のまま）。↶ で戻せます</div>';
    return h + '</details>';
  }
  function crecFinish() {
    var host = ui.host, r = crecEnd();
    if (!r || !host) { return; }
    host.stopPlay();
    if (!r.presses.length) { ui.msg = "コードのボタンが押されませんでした（曲は変えていません）"; refresh(); return; }
    var p = host.project();
    ui.cres = crecResult(p, r, ui.ckunit); ui.cres.raw = { presses: r.presses.slice(), t0: r.t0, a: r.a, b: r.b, auto: r.auto, manual: r.manual };
    ui.msg = ""; ui.ckdone = false; refresh();
  }
  function open(host, tid, o) {
    var M = DM(), p = host.project(), pf = prefs(), f = o && o.cid ? M.findClip(p, o.cid) : null, t = f ? f.track : (tid ? M.findTrack(p, tid) : null);
    stopHear(host);
    ui.inst = o && INST[o.inst] ? o.inst : (f && M.isDrum(f.track) ? "drum" : (t ? instOfTrack(t) : (pf.inst || "uke"))); // §346 A37・A40: 楽器を先に決める（トラックの選び方が楽器で変わる）
    ui.host = host; ui.tid = trackOk(t) ? t.id : ""; ui.lowG = pf.lowG; ui.manual = pf.manual; ui.msg = ""; ui.last = null; ui.ptr = {}; ui.conf = "";
    ui.cid = f && f.clip.type === "midi" ? f.clip.id : "";
    ui.mode = o && MODES.indexOf(o.mode) >= 0 ? o.mode : (ui.cid ? "dub" : "new");
    ui.loop = false; ui.genOpen = false; ui.qzOpen = !!(o && o.qz); ui.qconf = ""; ui.pcid = ""; // §347 A45・A46: 🦍 演奏で作るの「🎯 補正」から
    if (o && o.gen) { var gf = M.findClip(p, o.gen); if (gf) { ui.gsrc = "clip"; ui.gcid = o.gen; ui.genOpen = true; } } // §346 A38: クリップの「🪄 白玉 → ストローク」から
    ui.capo = pf.capo; ui.cmode = pf.cmode; ui.held = {}; ui.sus = false; ui.susHeld = []; ui.oct = ui.inst === "bass" ? 0 : 4; // §346 A37: 楽器はトラックの音色 → 端末に覚えた楽器
    var list = songChordList(host);
    ui.auto = list.length > 0;
    var c0 = songChordAt(host, host.playTick());
    ui.chord = c0 && chordOk(c0) ? c0 : (list[0] || "C");
    if (host.preload) { host.preload(IN().prog); }
    return true;
  }
  // トラックの音色から楽器（ギターのサンプル 24・25・26 ＝ ギター・ほかはウクレレ）
  function instOfTrack(t) {
    var ins = t && t.instrument, pg = ins ? Number(ins.prog) : -1;
    if (ins && ins.type === "sample") { if ([24, 25, 26].indexOf(pg) >= 0) { return "gtr"; } if (pg >= 0 && pg <= 7) { return "piano"; } if (pg >= 32 && pg <= 39) { return "bass"; } } // §346 A40
    if (ins && ins.type === "synth" && ins.ext && ins.ext.preset === "bass") { return "bass"; }
    return "uke"; // ドラムのトラックは「🥁 叩いて録る」（inst: "drum"）から。ここでは A35 と同じ（ウクレレ・新しいトラック）
  }
  function rangeText(host, r) { var p = host.project(), M = DM(), b0 = M.tickToBar(p, r.a).bar, b1 = M.tickToBar(p, Math.max(r.a, r.b - 1)).bar; return b0 + "〜" + b1 + " 小節（" + (b1 - b0 + 1) + " 小節）"; }
  var MODE_INFO = {
    "new": ["&#x1F195; 新しく", "新しいクリップを作ります（いまの音符は変えません。重なるときは新しいトラックに）"],
    dub: ["&#x2795; 重ねる", "えらんだクリップに音を足します（いまの音符は残ります。↶ 1 回で足した分だけ戻せます）"],
    take: ["&#x1F39E;&#xFE0F; 別テイク", "えらんだクリップの演奏を残したまま、新しいテイクとして録ります（あとで A／B／C… から選べます）"],
    punch: ["&#x2702;&#xFE0F; 部分録り直し", "えらんだクリップの、えらんだ小節だけを録り直します。前後の音符（手で直したものも）はそのまま。結果は新しいテイク（前のテイクと聞きくらべ・↶ で戻せます）"]
  };

  function html(host) {
    var p = host.project(), M = DM(), t = targetTrack(host), r = ui.rec, pn = r ? { ok: true, a: r.a, b: r.b, mode: r.mode, cid: r.cid } : plan(host), i, h, dis = r ? ' disabled' : '';
    var list = songChordList(host), chords = chordBtns(list); // A37 実機 QA: [{ snd, form, song }]
    h = '<div class="dpl" role="region" aria-label="弾いて録る">';
    h += '<div class="dpl-top"><button class="modal-btn daw-small" data-pl="back"' + dis + '>&#x25C0; DAW へ</button><b>' + IN().icon + ' 弾いて録る</b></div>';
    // §346 A37: 楽器（録っているあいだは変えない）
    h += '<div class="dpl-insts" role="radiogroup" aria-label="楽器">' + INST_ORDER.map(function (k0) { var on0 = ui.inst === k0; return '<button class="modal-btn dpl-inst' + (on0 ? ' on' : '') + '" role="radio" aria-checked="' + on0 + '" data-pl="inst:' + k0 + '"' + dis + '>' + INST[k0].icon + ' ' + INST[k0].label + '</button>'; }).join("") + '</div>';
    h += '<div class="dpl-row small">録るトラック <select class="dpl-trk" aria-label="録るトラック"' + dis + '><option value="">＋ 新しい' + IN().label + 'のトラック</option>';
    var ts = tracksFor(host);
    for (i = 0; i < ts.length; i++) { h += '<option value="' + esc(ts[i].id) + '"' + (t && t.id === ts[i].id ? ' selected' : '') + '>' + esc(ts[i].name) + '</option>'; }
    h += '</select></div>';
    // §346 A36: 録り方（3 つ）・クリップ・くり返し
    h += '<div class="dpl-modes" role="radiogroup" aria-label="録り方">';
    for (i = 0; i < MODES.length; i++) { var md = MODES[i], on = (r ? r.mode : ui.mode) === md; h += '<button class="modal-btn dpl-mode' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-pl="mode:' + md + '"' + dis + '>' + MODE_INFO[md][0] + '</button>'; }
    h += '</div><div class="small dpl-mhint">' + MODE_INFO[r ? r.mode : ui.mode][1] + '</div>';
    if ((r ? r.mode : ui.mode) !== "new") {
      var cs = clipsFor(host), tc = r ? M.findClip(p, r.cid) : null, tcl = tc ? tc.clip : targetClip(host);
      if (cs.length) {
        h += '<div class="dpl-row small">クリップ <select class="dpl-clip" aria-label="重ねる・録りなおすクリップ"' + dis + '>';
        for (i = 0; i < cs.length; i++) { var tn = takeCount(cs[i]); h += '<option value="' + esc(cs[i].id) + '"' + (tcl && tcl.id === cs[i].id ? ' selected' : '') + '>' + esc(clipLabel(p, cs[i])) + '・音符 ' + cs[i].notes.length + (tn > 1 ? '・テイク ' + tn : '') + '</option>'; }
        h += '</select></div>';
      }
      if ((r ? r.mode : ui.mode) === "punch" && tcl) { // §347 A44: 録り直す所
        var pcb0 = M.tickToBar(p, tcl.start).bar, pcb1 = M.tickToBar(p, tcl.start + tcl.len - 1).bar, q1;
        if (ui.pcid !== tcl.id) { ui.pcid = tcl.id; ui.pbar = pcb0; ui.pbars = 1; }
        h += '<div class="dpl-row small">録り直す所 <button class="modal-btn daw-small' + (ui.prng !== "loop" ? ' daw-on' : '') + '" data-pl="prng:bars"' + dis + '>小節で指定</button><button class="modal-btn daw-small' + (ui.prng === "loop" ? ' daw-on' : '') + '" data-pl="prng:loop"' + dis + '>&#x1F501; ループの範囲</button></div>';
        if (ui.prng !== "loop") {
          h += '<div class="dpl-row small"><select class="dpl-pbar" aria-label="何小節目から"' + dis + '>';
          for (q1 = pcb0; q1 <= pcb1; q1++) { h += '<option value="' + q1 + '"' + (q1 === ui.pbar ? ' selected' : '') + '>' + q1 + '</option>'; }
          h += '</select> 小節目から <select class="dpl-pbars" aria-label="何小節"' + dis + '>';
          for (q1 = 1; q1 <= Math.min(MAX_BARS, pcb1 - pcb0 + 1); q1++) { h += '<option value="' + q1 + '"' + (q1 === ui.pbars ? ' selected' : '') + '>' + q1 + '</option>'; }
          h += '</select> 小節</div>';
        }
        var pr1 = prerollOf(p, pn.ok ? pn.a : tcl.start); // §347 A47
        var po1 = postrollOf(p, pn.ok ? pn.b : tcl.start + tcl.len); // §347 A50
        h += '<div class="dpl-row small">ポストロール ' + PREROLLS.map(function (n2) { return '<button class="modal-btn daw-small' + (ui.poroll === n2 ? ' daw-on' : '') + '" data-pl="poroll:' + n2 + '"' + (dis || (ui.loop && n2 ? ' disabled' : '')) + '>' + (n2 ? n2 + ' 小節' : 'なし') + '</button>'; }).join("") + (ui.loop ? ' <span class="dpl-hint">🔁 くり返しのときは使えません</span>' : '') + '</div>';
        if (pn.ok) { var bA = M.tickToBar(p, pn.a).bar, bB = M.tickToBar(p, pn.b - 1).bar, pr2 = prerollOf(p, pn.a); h += '<div class="dpl-row small dpl-zones">' + (pr2.bars ? '<span class="dpl-z dpl-zpre">&#x23EA; ' + (bA - pr2.bars) + (pr2.bars > 1 ? '〜' + (bA - 1) : '') + ' 聞く</span>' : '<span class="dpl-z dpl-zpre">&#x1F941; カウント</span>') + '<span class="dpl-z dpl-zrec">&#x1F534; ' + bA + (bB > bA ? '〜' + bB : '') + ' 録る</span>' + (po1.bars ? '<span class="dpl-z dpl-zpost">&#x23E9; ' + (bB + 1) + (po1.bars > 1 ? '〜' + (bB + po1.bars) : '') + ' 聞く</span>' : '') + '</div>'; }
        h += '<div class="dpl-row small">プリロール ' + PREROLLS.map(function (n1) { return '<button class="modal-btn daw-small' + (ui.proll === n1 ? ' daw-on' : '') + '" data-pl="proll:' + n1 + '"' + dis + '>' + (n1 ? n1 + ' 小節' : 'なし') + '</button>'; }).join("") + ' <span class="dpl-hint">' + (pr1.want ? (pr1.bars < pr1.want ? '曲の頭までの ' + pr1.bars + ' 小節' : '手前 ' + pr1.bars + ' 小節') + 'から前の演奏を鳴らします（録るのは範囲に入ってから）' : 'カウントイン 1 小節（クリック）') + '</span></div>';
      }
    }
    h += '<div class="dpl-row small"><button class="modal-btn daw-small dpl-loop' + (ui.loop ? ' daw-on' : '') + '" data-pl="loop" aria-pressed="' + ui.loop + '"' + dis + '>&#x1F501; くり返し録る ' + (ui.loop ? 'ON' : 'OFF') + '</button> <span class="dpl-hint">' + (ui.loop ? ((r ? r.mode : ui.mode) === "take" || (r ? r.mode : ui.mode) === "punch" ? '止めるまでくり返し・回ごとに新しいテイク（' + MAX_PASS + ' 回まで）' : '止めるまでくり返し・回ごとに音が重なります（' + MAX_PASS + ' 回まで）') : '1 回だけ録ります') + '</span></div>';
    if (pn.ok) { h += '<div class="dpl-row small">録る所: <b>' + rangeText(host, pn) + '</b>・' + (pn.mode === "punch" && prerollOf(p, pn.a).bars > 0 ? 'プリロール ' + prerollOf(p, pn.a).bars + ' 小節' : 'カウントイン 1 小節') + ' <span class="dpl-pos" aria-live="polite">' + (r ? posText(host) : '') + '</span></div>'; }
    else { h += '<div class="dpl-row small dpl-why">&#x26A0;&#xFE0F; ' + esc(pn.why) + '</div>'; }
    // コード（ドラムは使わない）
    if (ui.inst !== "drum") {
      h += '<div class="dpl-chords" role="group" aria-label="コード">';
      for (i = 0; i < chords.length; i++) { h += chordBtnHtml(chords[i]); }
      h += '</div>';
      if (ui.inst === "gtr") { h += '<div class="small dpl-cinfo" aria-live="polite">' + capoInfo() + '</div>'; } // A37 実機 QA: 形 と 鳴る音 を分けて
      if (list.length) { h += '<div class="dpl-row small"><button class="modal-btn daw-small' + (ui.auto ? ' daw-on' : '') + '" data-pl="auto" aria-pressed="' + ui.auto + '">&#x1F3BC; 曲のコードに合わせる ' + (ui.auto ? 'ON' : 'OFF') + '</button> <span class="dpl-hint">ON: 再生の位置のコードに自動で変わります</span></div>'; }
      if (ui.inst === "piano") { h += '<div class="small dpl-hint">コードのボタンを押しているあいだ、その和音が鳴ります（はなすと止まる）</div>'; }
    }
    if (strKind()) {
      // 弦（ゲームと同じ: 左から 4 弦 G・3 弦 C・2 弦 E・1 弦 A。左 → 右に横切る ＝ ダウン）
      var sh = curShape(), I0 = IN();
      h += '<div class="dpl-pad' + (I0.n === 6 ? ' dpl-pad6' : '') + '" data-pad="1" aria-label="弦（左から右へ こするとダウン・右から左でアップ・弦をタップで 1 本）">';
      for (i = 0; i < I0.n; i++) {
        var m = midiAt(sh, i);
        h += '<i class="dpl-str dpl-s' + i + (m === null ? ' dpl-mute' : '') + '" style="left:' + r3(gx(i) / GW * 100) + '%;"><span>' + strLabel(sh, i) + '</span></i>';
      }
      h += '<span class="dpl-padhint">&#x27A1;&#xFE0F; こすってダウン ／ &#x2B05;&#xFE0F; アップ</span></div>';
      h += '<div class="dpl-btns"><button class="modal-btn" data-pl="dn">&#x2B07;&#xFE0F; ダウン</button><button class="modal-btn" data-pl="up">&#x2B06;&#xFE0F; アップ</button></div>';
      // §346 A39: 🎵 パターンで弾く（録るあいだ、えらんだパターンを DAW の時計で自動で弾く。弾く人はコードを選ぶだけ）
      h += '<div class="dpl-row small"><button class="modal-btn daw-small dpl-pp' + (ui.pplay ? ' daw-on' : '') + '" data-pl="pplay" aria-pressed="' + ui.pplay + '">&#x1F3B5; パターンで弾く ' + (ui.pplay ? 'ON' : 'OFF') + '</button> ' + (ui.pplay ? patSelect(host, r ? r.a : (pn.ok ? pn.a : host.playTick()), "dpl-ppat", "") : '<span class="dpl-hint">ON: 録るあいだ、パターンを自動で弾きます（コードを選ぶだけ）</span>') + '</div>';
    } else { h += keysHtml(host); } // §346 A40: 鍵盤・ドラム・ベース
    // 録る
    if (r) {
      h += '<div class="dpl-btns"><button class="modal-btn dpl-recon" data-pl="stop">&#x23F9;&#xFE0F; 止めて置く</button><button class="modal-btn" data-pl="cancel">&#x2716;&#xFE0F; やめる</button></div>';
    } else {
      var rl = ui.mode === "dub" ? "&#x1F534; 重ねて録る" : (ui.mode === "punch" ? "&#x1F534; ここだけ録り直す" : ui.mode === "take" ? "&#x1F534; 別テイクを録る" : "&#x1F534; 録る");
      h += '<div class="dpl-btns"><button class="modal-btn dpl-rec" data-pl="rec"' + (pn.ok ? '' : ' disabled') + '>' + rl + (pn.ok ? '（' + rangeText(host, pn) + '）' : '') + '</button></div>';
      h += retHtml(host); // §347 A53
    }
    // 設定
    h += '<details class="dpl-set"><summary>&#x2699;&#xFE0F; ' + (ui.inst === "gtr" ? 'カポ（' + (ui.capo ? ui.capo : 'なし') + '・' + (formMode() ? '形で' : '鳴る音で') + '）・' : (ui.inst === "uke" ? 'チューニング・' : '')) + 'ずれの補正</summary><div class="dpl-row small">' + (!strKind() ? '' : ui.inst === "gtr" ?
      'カポ <button class="modal-btn daw-small" data-pl="capo:-1"' + dis + '>&#x25C0;</button><b>' + (ui.capo ? ui.capo + ' フレット' : 'なし') + '</b><button class="modal-btn daw-small" data-pl="capo:1"' + dis + '>&#x25B6;</button> <span class="dpl-hint">標準のチューニング（6 弦 E〜1 弦 E）</span></div>' +
      '<div class="dpl-row small">コードのボタン <button class="modal-btn daw-small' + (!formMode() ? ' daw-on' : '') + '" data-pl="cmode:snd" aria-pressed="' + !formMode() + '"' + dis + '>&#x1F50A; 鳴る音で</button><button class="modal-btn daw-small' + (formMode() ? ' daw-on' : '') + '" data-pl="cmode:form" aria-pressed="' + formMode() + '"' + dis + '>&#x270B; 形で</button></div>' +
      '<div class="small dpl-hint">' + (formMode() ? '形で: ボタンは押さえる形（実物のギターと同じ）。カポ 2 で C の形 → D が鳴る。カポを変えると形はそのまま、鳴る音が変わる' : '鳴る音で: ボタンは鳴るコード。カポで変わるのは押さえ方だけ（カポ 2 で C → C が鳴る）') + '。🎼 曲のコードに合わせる ON のときは、どちらでも伴奏と同じ音。録った音符は変えません' :
      'チューニング <button class="modal-btn daw-small' + (!ui.lowG ? ' daw-on' : '') + '" data-pl="tun:high"' + dis + '>High G</button>' +
      '<button class="modal-btn daw-small' + (ui.lowG ? ' daw-on' : '') + '" data-pl="tun:low"' + dis + '>Low G</button>') + '</div>' +
      '<div class="dpl-row small">ずれの補正: 自動 ' + host.autoLat() + 'ms ＋ 手で <button class="modal-btn daw-small" data-pl="man:-10"' + dis + '>&#x2212;10</button><b class="dpl-man">' + (ui.manual > 0 ? '+' : '') + ui.manual + 'ms</b><button class="modal-btn daw-small" data-pl="man:10"' + dis + '>+10</button></div>' +
      '<div class="small dpl-hint">音符が遅れて入るなら ＋ を大きく（録ったあとでも、下の「ずれを直す」で直せます）</div></details>';
    // 録った結果
    var lc = ui.last ? M.findClip(p, ui.last.cid) : null;
    if (lc) {
      var ps = perfState(lc.clip), px = perfOf(lc.clip), reOk = px && px.src !== "gen" && !qzOf(lc.clip) && (px.v === 1 || (ui.last.re && ui.last.re.sig === px.sig));
      h += '<div class="dpl-res"><div>&#x1F3B5; ' + esc(ui.last.text || ("「" + lc.track.name + "」の " + M.tickToBar(p, lc.clip.start).bar + " 小節目に、音符 " + lc.clip.notes.length + " 個のクリップを置きました" + (ui.last.moved ? "（いまのクリップと重なるので、新しいトラックに）" : ""))) + '</div>' +
        '<div class="dpl-btns"><button class="modal-btn" data-pl="edit">&#x1F3B9; 音符を直す</button><button class="modal-btn" data-pl="undo">&#x21B6; 元に戻す</button><button class="modal-btn" data-pl="redo">&#x21B7; やりなおす</button></div>' +
        nextHtml(host, lc) + // §347 A46・A55: 次にすること（画面を出ないで・1 タップで）
        (reOk ? '<div class="dpl-row small">ずれを直す（弾いた記録から作りなおす・いまの補正 ' + (ui.last.re ? ui.last.re.comp : px.comp) + 'ms）<button class="modal-btn daw-small" data-pl="re:-10">&#x2212;10ms</button><button class="modal-btn daw-small" data-pl="re:10">+10ms</button></div>'
          : (ps === "edited" ? '<div class="small dpl-hint">音符を手で直したので、弦の番号とずれの補正は使いません（音はそのまま）</div>' : '')) + '</div>';
    } else if (ui.last && host.redoN() > 0) {
      h += '<div class="dpl-res"><div>&#x21B6; 元に戻しました</div><div class="dpl-btns"><button class="modal-btn" data-pl="redo">&#x21B7; やりなおす</button></div></div>';
    }
    h += takesHtml(host) + qzHtml(host) + (ui.inst !== "drum" ? crecHtml(host) : '') + genHtml(host) + (strKind() ? myHtml(host) : '') + gvHtml(host); // §347 A43・A45・A52・A54
    if (ui.msg) { h += '<div class="dpl-msg small">' + ui.msg + '</div>'; }
    h += '<div class="small dpl-hint">音は「' + esc(t ? t.name : IN().label + "（新しいトラック）") + '」の音色。MIDI の音符になるので、あとでピアノロールで直せます' + (ui.inst === "gtr" ? '（ブラッシング・ミュートの音色までは MIDI にできません）' : '') + '</div>';
    return h + '</div>';
  }
  // §347 A55: 録ったあとの「次にすること」（A46 の 3 つを 1 か所に・1 タップで: もう 1 テイク・小節を録り直す・すぐ補正・次の楽器・MIDI）
  function nextHtml(host, lc) {
    var p = host.project(), M = DM(), c = lc.clip, x = c.ext && c.ext.perf, h, q;
    if (ui.rec || ui.crec || c.type !== "midi" || !x) { return ""; }
    var cw = clipWhy(p, c), tw = takeRoomWhy(c), b0 = M.tickToBar(p, c.start).bar, b1 = M.tickToBar(p, c.start + c.len - 1).bar;
    h = '<div class="dpl-next" role="group" aria-label="次にすること"><div class="small"><b>&#x27A1;&#xFE0F; 次にすること</b></div><div class="dpl-btns">';
    if (!cw && !tw) { h += '<button class="modal-btn daw-small" data-pl="nTake">&#x1F39E;&#xFE0F; もう 1 テイク（すぐ録る）</button>'; }
    if (!cw) { h += '<button class="modal-btn daw-small" data-pl="toPunch">&#x2702;&#xFE0F; 一部を録り直す</button>'; }
    h += '</div>';
    if (!cw && !tw && b1 > b0 && b1 - b0 < 8) { h += '<div class="dpl-btns dpl-nbars small"><span class="dpl-hint">&#x2702;&#xFE0F; この小節だけ すぐ録り直す:</span>'; for (q = b0; q <= b1; q++) { h += '<button class="modal-btn daw-small" data-pl="nPunch:' + q + '" aria-label="' + q + ' 小節目だけ録り直す">' + q + '</button>'; } h += '</div>'; }
    if (!qzWhy(p, c, false)) { h += '<div class="dpl-btns small"><span class="dpl-hint">&#x1F3AF; すぐ補正（' + esc((QZ_GRIDS.filter(function (g) { return g[0] === ui.qgrid; })[0] || ["", "16 分"])[1]) + '）:</span><button class="modal-btn daw-small" data-pl="nQz:50">50%</button><button class="modal-btn daw-small" data-pl="nQz:100">100%</button><button class="modal-btn daw-small" data-pl="toQz">細かく…</button></div>'; }
    h += '<div class="dpl-btns small"><span class="dpl-hint">次の楽器:</span>' + INST_ORDER.filter(function (k) { return k !== ui.inst; }).map(function (k) { return '<button class="modal-btn daw-small" data-pl="nInst:' + k + '" aria-label="次は' + INST[k].label + '（新しいトラック）">' + INST[k].icon + '</button>'; }).join("") + '</div>';
    h += '<div class="dpl-btns small">' + (host.go && window.UGBand ? '<button class="modal-btn daw-small" data-pl="toBand">&#x1F3B8; バンド伴奏</button>' : '') + (host.midiOut ? '<button class="modal-btn daw-small" data-pl="nMidi">&#x1F4E4; MIDI 書き出し</button>' : '') + '</div>';
    if (ui.mo) { h += '<div class="small dpl-mo">&#x2705; 書き出しました: ' + esc(ui.mo.name) + '（トラック ' + ui.mo.tracks + ' 本・音符 ' + ui.mo.notes + ' 個・' + ui.mo.bytes + ' バイト）</div><div class="dpl-btns small"><button class="modal-btn daw-small" data-pl="nMidiSave">&#x1F4BE; ファイルに保存（共有）</button>' + (ui.mo.url ? '<a class="modal-btn daw-small" href="' + esc(ui.mo.url) + '" download="' + esc(ui.mo.name) + '">&#x2B07;&#xFE0F; ダウンロード</a>' : '') + '</div>' + (ui.mo.note || ''); }
    return h + '</div>';
  }
  // §346 A36: テイクの一覧（えらんでいるクリップ）
  function takesHtml(host) {
    if (ui.mode === "new" && !(ui.last && ui.last.cid)) { return ""; }
    var p = host.project(), M = DM(), f = ui.mode === "new" ? M.findClip(p, ui.last.cid) : (ui.cid ? M.findClip(p, ui.cid) : null), i, h, dis = ui.rec ? ' disabled' : '';
    if (!f || f.clip.type !== "midi") { return ""; }
    var tk = takesOf(f.clip);
    if (tk.bad) { return '<div class="dpl-takes small">&#x26A0;&#xFE0F; このクリップのテイクの情報が読めません（データは消さずに残しています・いまの音符はふつうに鳴ります）</div>'; }
    if (tk.virtual) { return '<div class="dpl-takes small dpl-hint">テイク: A だけ（🎞️ 別テイク で録ると、A を残したまま B・C… が増えます）</div>'; }
    h = '<div class="dpl-takes" role="group" aria-label="テイク"><div class="small"><b>&#x1F39E;&#xFE0F; テイク</b>（「' + esc((f.clip.ext && f.clip.ext.name) || "クリップ") + '」・' + tk.list.length + '／' + MAX_TAKES + '）</div>';
    for (i = 0; i < tk.list.length; i++) {
      var e = tk.list[i], hearing = ui.hear && ui.hear.cid === f.clip.id && ui.hear.id === e.id && host.hearing && host.hearing(ui.hear.tok);
      h += '<div class="dpl-take' + (e.cur ? ' on' : '') + '"><b>' + (e.cur ? '&#x25CF; ' : '') + esc(e.id) + '</b> <span class="small">' + esc(e.name) + '・音符 ' + e.n + (e.state === "edited" ? '・直した' : (e.state === "ok" ? '・弾いたまま' : '')) + (e.cur ? '・<b>使用中</b>' : '') + '</span>' +
        '<span class="dpl-tbtn"><button class="modal-btn daw-small" data-pl="th:' + esc(e.id) + '"' + dis + '>' + (hearing ? '&#x23F9;&#xFE0F; 止める' : '&#x25B6;&#xFE0F; 試聴') + '</button>' +
        (e.cur ? '' : '<button class="modal-btn daw-small" data-pl="tu:' + esc(e.id) + '"' + dis + '>&#x2714;&#xFE0F; 使う</button>' +
          (ui.conf === f.clip.id + ":" + e.id ? '<button class="modal-btn daw-small da-danger-o" data-pl="tx:' + esc(e.id) + '"' + dis + '>本当に外す</button><button class="modal-btn daw-small" data-pl="tn"' + dis + '>やめる</button>' : '<button class="modal-btn daw-small" data-pl="tq:' + esc(e.id) + '"' + dis + '>&#x1F5D1;&#xFE0F; 外す</button>')) + '</span></div>';
    }
    return h + '<div class="small dpl-hint">「使う」で切りかえても、前のテイクは（手で直した音符もそのまま）残ります。↶ で戻せます</div>' + (tk.list.length >= 2 ? compHtml(host, f, tk) : '') + '</div>'; // §347 A51
  }
  // §346 A39: パターンの選び方（その拍子で使えるものだけ・ストローク／アルペジオに分ける）
  function patSelect(host, tick, cls, dis) {
    var p = host.project(), mt = DM().meterAt(p, Math.max(0, tick || 0)), l = patsFor(mt), h = '<select class="' + cls + '" aria-label="パターン"' + dis + '>', g, i;
    var mine = myPats().filter(function (x) { return myPatFits(x, mt); }); // §347 A43: その拍子の自分のパターン
    if (!l.some(function (x) { return x[0] === ui.gpat; }) && !mine.some(function (x) { return "my:" + x.id === ui.gpat; })) { ui.gpat = isComp(mt) ? "cfolk" : "folk"; }
    for (g = 0; g < 2; g++) {
      h += '<optgroup label="' + (g ? 'アルペジオ' : 'ストローク') + '">';
      for (i = 0; i < l.length; i++) { if ((l[i][2] === "a") === !!g) { h += '<option value="' + l[i][0] + '"' + (l[i][0] === ui.gpat ? ' selected' : '') + '>' + esc(l[i][1]) + '</option>'; } }
      h += '</optgroup>';
    }
    if (mine.length) { h += '<optgroup label="&#x2B50; 自分のパターン">'; for (i = 0; i < mine.length; i++) { h += '<option value="my:' + esc(mine[i].id) + '"' + ("my:" + mine[i].id === ui.gpat ? ' selected' : '') + '>&#x2B50; ' + esc(mine[i].name) + '（' + mine[i].bars + ' 小節）</option>'; } h += '</optgroup>'; }
    return h + '</select> <span class="dpl-hint">' + mt.num + '/' + mt.den + (isComp(mt) ? '（付点 4 分が 1 拍）' : '') + '</span>';
  }
  // §346 A38: 🪄 コードからストロークを作る
  function genHtml(host) {
    var p = host.project(), M = DM(), dis = ui.rec ? ' disabled' : '', i, h, gc = genClips(host), gp;
    if (ui.gsrc === "clip" && !gc.some(function (x) { return x.c.id === ui.gcid; })) { ui.gcid = gc.length ? gc[0].c.id : ""; }
    gp = genPlan(host);
    h = '<details class="dpl-gen"' + (ui.genOpen ? ' open' : '') + '><summary>&#x1FA84; コードからストロークを作る（白玉 → ストローク）</summary>';
    h += '<div class="dpl-row small">元 <button class="modal-btn daw-small' + (ui.gsrc === "song" ? ' daw-on' : '') + '" data-pl="gsrc:song"' + dis + '>&#x1F3BC; 曲のコード</button><button class="modal-btn daw-small' + (ui.gsrc === "clip" ? ' daw-on' : '') + '" data-pl="gsrc:clip"' + dis + '>&#x1F3B9; クリップの白玉</button></div>';
    if (ui.gsrc === "clip" && gc.length) {
      h += '<div class="dpl-row small"><select class="dpl-gclip" aria-label="白玉のクリップ"' + dis + '>';
      for (i = 0; i < gc.length; i++) { h += '<option value="' + esc(gc[i].c.id) + '"' + (gc[i].c.id === ui.gcid ? ' selected' : '') + '>' + esc(gc[i].t.name + "：" + clipLabel(p, gc[i].c)) + '</option>'; }
      h += '</select></div>';
    }
    if (gp.ok) { h += '<div class="dpl-row small">コード: <b>' + esc(gp.segs.slice(0, 12).map(function (x) { return x.name; }).join(" → ") + (gp.segs.length > 12 ? " …" : "")) + '</b>（' + rangeText(host, gp) + '）</div>'; }
    else { h += '<div class="dpl-row small dpl-why">&#x26A0;&#xFE0F; ' + esc(gp.why) + '</div>'; }
    h += '<div class="dpl-row small">パターン ' + patSelect(host, gp.ok ? gp.a : host.playTick(), "dpl-gpat", dis) + '</div><div class="dpl-btns"><button class="modal-btn dpl-genb" data-pl="gen"' + (gp.ok ? dis : ' disabled') + '>&#x1FA84; ' + IN().label + 'のストロークを作る（新しいトラック）</button></div>';
    return h + '<div class="small dpl-hint">本物の押さえ方・弦の順（' + (ui.inst === "gtr" ? '6 弦 → 1 弦' + (ui.capo ? '・カポ ' + ui.capo : '') : '4 弦 → 1 弦') + '）・弦ごとに 12ms ずらします。元の音符は変えません（↶ で消せます）</div></details>';
  }
  // §347 A43: 📐 自分の演奏をパターンにする
  function myCands(host) {
    var p = host.project(), M = DM(), out = [], i, j;
    for (i = 0; i < p.tracks.length; i++) {
      var t = p.tracks[i]; if (M.isDrum(t) || (M.isAudio && M.isAudio(t))) { continue; }
      for (j = 0; j < t.clips.length; j++) { var c = t.clips[j], x = c.ext && c.ext.perf; if (c.type === "midi" && c.notes.length && x && (x.inst === "uke" || x.inst === "gtr") && x.src !== "gen") { out.push({ t: t, c: c }); } }
    }
    return out;
  }
  function myHtml(host) {
    var p = host.project(), M = DM(), dis = ui.rec ? ' disabled' : '', cs = myCands(host), mine = myPats(), h, i;
    if (!cs.some(function (x) { return x.c.id === ui.myCid; })) { ui.myCid = ui.last && cs.some(function (x) { return x.c.id === ui.last.cid; }) ? ui.last.cid : (cs.length ? cs[cs.length - 1].c.id : ""); }
    h = '<details class="dpl-gen dpl-my"' + (ui.myOpen ? ' open' : '') + '><summary>&#x1F4D0; 自分の演奏をパターンにする（' + mine.length + '）</summary>';
    h += '<div class="small dpl-hint">弾いて録ったストロークの、タイミング（そろえない）・強弱・ダウン／アップ・鳴らした弦・こする速さを覚えます。ほかのコードでは、そのコードの押さえ方で同じように弾きます（高さを平行移動しません）。この端末に ' + MYPAT_MAX + ' 個まで。</div>';
    if (!cs.length) { h += '<div class="dpl-row small dpl-why">まだ弾いて録ったウクレレ・ギターのクリップがありません（上で弾いて録ってから）</div>'; }
    else {
      var f = M.findClip(p, ui.myCid), nb = f ? Math.max(1, M.tickToBar(p, f.clip.start + f.clip.len - 1).bar - M.tickToBar(p, f.clip.start).bar + 1) : 1;
      if (ui.myBar > nb) { ui.myBar = 1; }
      h += '<div class="dpl-row small">元 <select class="dpl-mycid" aria-label="元のクリップ"' + dis + '>';
      for (i = 0; i < cs.length; i++) { h += '<option value="' + esc(cs[i].c.id) + '"' + (cs[i].c.id === ui.myCid ? ' selected' : '') + '>' + esc(cs[i].t.name + "：" + clipLabel(p, cs[i].c)) + '</option>'; }
      h += '</select></div><div class="dpl-row small"><select class="dpl-mybar" aria-label="何小節目から"' + dis + '>';
      for (i = 1; i <= nb; i++) { h += '<option value="' + i + '"' + (i === ui.myBar ? ' selected' : '') + '>' + i + '</option>'; }
      h += '</select> 小節目から ' + [1, 2, 4].map(function (n) { return '<button class="modal-btn daw-small' + (ui.myBars === n ? ' daw-on' : '') + '" data-pl="mybars:' + n + '"' + dis + '>' + n + ' 小節</button>'; }).join("") + '</div>';
      h += '<div class="dpl-row small">名前 <input type="text" class="dpl-myname" maxlength="30" value="' + esc(ui.myName) + '" placeholder="例: 自分のサビ"' + dis + '></div>';
      h += '<div class="dpl-btns"><button class="modal-btn" data-pl="mypat"' + dis + '>&#x1F4D0; パターンにする</button></div>';
    }
    if (mine.length) {
      h += '<div class="dpl-mylist">';
      for (i = 0; i < mine.length; i++) {
        var m = mine[i], use = "my:" + m.id === ui.gpat;
        h += '<div class="dpl-row small dpl-myrow"><span><b>&#x2B50; ' + esc(m.name) + '</b> ' + (m.inst === "gtr" ? '&#x1F3B8;' : '&#x1FA95;') + ' ' + m.num + '/' + m.den + '・' + m.bars + ' 小節・' + m.st.length + ' 回</span> <button class="modal-btn daw-small' + (use ? ' daw-on' : '') + '" data-pl="myuse:' + esc(m.id) + '"' + dis + '>' + (use ? '使っています' : '&#x1FA84; 使う') + '</button>' + (ui.myDel === m.id ? '<button class="modal-btn daw-small dpl-del" data-pl="mydel:' + esc(m.id) + '">もう一度で外す</button>' : '<button class="modal-btn daw-small" data-pl="myq:' + esc(m.id) + '" title="外す"' + dis + '>&#x1F5D1;&#xFE0F;</button>') + '</div>';
      }
      h += '</div>';
    }
    return h + '</details>';
  }
  function gx(s) { if (ui.inst === "gtr") { return GTR_X[s]; } var u = U(); return u && u.STRX ? u.STRX[s] : GX[s]; }

  // いまの位置の文字（カウントイン中は 「カウント 3」）
  function posText(host) {
    var r = ui.rec;
    if (!r) { return ""; }
    if (r.state === "wait") { return "&#x23F3; 伴奏を準備しています…"; }
    var now = r.ac.currentTime;
    if (now < r.t0 && r.pre) { return "&#x23EA; プリロール（録りません・あと " + Math.max(1, Math.ceil((r.t0 - now) / r.beat - 1e-6)) + " 拍）"; } // §347 A50: 境目を見せる
    if (now < r.t0) { var left = Math.ceil((r.t0 - now) / r.beat - 1e-6); return "&#x1F941; カウント " + Math.max(1, Math.min(r.beats, left)); }
    if (r.state === "post" || (r.post && now >= r.tEnd)) { return "&#x23E9; ポストロール（録りません・聞くだけ）"; }
    var p = host.project(), b = DM().tickToBar(p, Math.min(r.b - 1, host.playTick())), ps = r.loop ? "・" + (passAt(r, now) + 1) + " 回目" : "";
    return "&#x1F534; 録っています " + b.bar + " 小節 " + b.beat + " 拍" + ps;
  }
  // 再生の 1 コマごと（DAW の loopHead から・画面は作りなおさない）
  function head(root, tick) {
    var host = ui.host;
    if (!host || !root || !root.querySelector) { return; }
    var el = root.querySelector(".dpl-pos");
    if (el && ui.rec) { var tx = posText(host); if (el.innerHTML !== tx) { el.innerHTML = tx; } }
    var rn = root.querySelector(".dpl-retn"), rb = root.querySelector(".dpl-retb"); // §347 A53: 控えの数
    if (rn && !ui.rec) { var c9 = retCount(host), t9 = c9 ? c9 + " 音" : ""; if (rn.innerHTML !== t9) { rn.innerHTML = t9; if (rb) { rb.disabled = !c9 || !!ui.crec; } } }
    if (ui.auto && host.playing()) {
      var nm = songChordAt(host, tick);
      if (nm && nm !== ui.chord && chordOk(nm)) { setChord(root, nm); }
    }
  }
  function setChord(root, nm) {
    ui.chord = nm;
    var els = root && root.querySelectorAll ? root.querySelectorAll(".dpl-ch") : [], k;
    for (k = 0; k < els.length; k++) { var on = els[k].getAttribute("data-pl") === "ch:" + nm; els[k].className = "modal-btn dpl-ch" + (on ? " on" : ""); els[k].setAttribute("aria-pressed", String(on)); }
    var sh = curShape(), ci = root && root.querySelector ? root.querySelector(".dpl-cinfo") : null;
    if (ci) { ci.innerHTML = capoInfo(); } // A37 実機 QA
    for (k = 0; k < IN().n; k++) { var se = root && root.querySelector ? root.querySelector(".dpl-s" + k) : null; if (se) { se.className = "dpl-str dpl-s" + k + (midiAt(sh, k) === null ? " dpl-mute" : ""); if (IN().n === 6 && se.querySelector) { var sp6 = se.querySelector("span"); if (sp6) { sp6.innerHTML = strLabel(sh, k); } } } } // A37 実機 QA: ギターはフレットの数も（自動で変わったとき）
  }

  // ---------- 音を出す・記録する ----------
  // 指の時刻 → AudioContext の時刻（イベントが届くまでの遅れを引く・0〜50ms）
  function evTime(ac, ev) {
    var now = ac.currentTime, lag = 0;
    if (ev && typeof ev.timeStamp === "number") { lag = (perfNow() - ev.timeStamp) / 1000; if (!(lag >= 0 && lag < 1)) { lag = 0; } }
    return now - Math.min(0.05, lag);
  }
  // 1 本の弦の音（同じ弦の前の音はここで止める ＝ ゲームの ukeStringOut と同じ）
  function sound(host, s, m, v, when) {
    var ac = host.ac();
    if (!ac) { return false; }
    var dest = host.dest(ui.tid), ins = host.ins(ui.tid, IN().preset), prev = ui.outs[s], g;
    if (!dest || !ins) { return false; }
    when = Math.max(ac.currentTime, when);
    if (prev && prev.ac === ac && !prev.dead) { try { /* dead ＝ パターンの入れなおしで消した音（もう鳴らない）*/ prev.g.gain.setValueAtTime(1, Math.max(when, prev.t)); prev.g.gain.setTargetAtTime(0, Math.max(when, prev.t), 0.012); } catch (e) {} }
    try { g = ac.createGain(); g.gain.value = 1; g.connect(dest); } catch (e1) { return false; }
    ui.outs[s] = { g: g, t: when, ac: ac };
    return host.noteTo(ins, m, when, v, RING, g);
  }
  // 弦の音を鳴らして、録っていれば記録する（tAudio ＝ 弾いた AudioContext の時刻）
  function hit(host, s, v, tAudio) {
    var m = midiAt(curShape(), s);
    if (m === null) { return false; } // 押さえない弦（ミュート）は鳴らさない
    sound(host, s, m, v, tAudio);
    var r = ui.rec;
    if (r && (r.state === "count" || r.state === "rec")) { var rel = relSec(host, tAudio); if (rel !== null) { takeHit(r.take, s, m, v, rel); } }
    else if (!r) { retPush(host, s, m, v, tAudio, null); } // §347 A53
    return true;
  }
  // AudioContext の時刻 → 録りはじめの小節の頭からの秒（A36: 録りはじめの時刻 r.t0 から。くり返しでも同じ時計）
  function relSec(host, t) {
    var r = ui.rec, P = host.player();
    if (!r || !P || P.tag !== r.tok || r.state === "wait") { return null; }
    return t - r.t0;
  }
  function strumAt(host, dir, tAudio, vel) {
    var list = ui.inst === "gtr" ? gtrStrum(curShape(), dir, vel || 0.8) : strum(curShape(), ui.lowG, dir, vel || 0.8), i;
    for (i = 0; i < list.length; i++) { hit(host, list[i].s, list[i].v, tAudio + list[i].dt); }
    return list.length;
  }
  // くり返しの何回目か（0 から・カウントイン中は 0）
  function passAt(r, t) { return r.loop && r.L > 0 && t >= r.t0 ? Math.floor((t - r.t0) / r.L + 1e-9) : 0; }

  // ---------- §346 A40: 鍵盤（ピアノ）・ドラム・ベース ----------
  var DRUM_FB = [[42, "ハイハット", "#55efc4"], [46, "オープンHH", "#81ecec"], [47, "タム", "#fab1a0"], [49, "クラッシュ", "#ffeaa7"], [36, "キック", "#ff7675"], [38, "スネア", "#74b9ff"], [39, "クラップ", "#a29bfe"], [37, "リム", "#dfe6e9"]];
  // ゴリラドラムと同じパッド（上: ハイハット・オープン・タム・クラッシュ／下: キック・スネア・クラップ・リム）
  function drumPads() { var D = window.UGDrum, l = D && isArr(D.pads) && D.pads.length ? D.pads : null; return l ? l.map(function (x) { return [x[0], x[1], x[3] || "#dfe6e9"]; }) : DRUM_FB; }
  function nowChord(host) { return ui.auto ? (songChordAt(host, host.playTick()) || ui.chord) : ui.chord; }
  // コードの音程（3 度・5 度・7 度。無い音はふつうの値）
  function chordIv(nm) {
    var c = C(), sp = null, o = { pc: 0, t3: 4, t5: 7, t7: 10, ivs: [0, 4, 7] }, i;
    try { sp = c ? c.parse(String(nm)) : null; } catch (e) { sp = null; }
    if (!sp) { return o; }
    o.pc = sp.root; var iv = []; try { iv = c.intervals(sp.parts).map(function (x) { return x.iv; }); } catch (e2) { iv = [0, 4, 7]; }
    o.ivs = iv.length ? iv : [0, 4, 7];
    for (i = 0; i < o.ivs.length; i++) { var v = o.ivs[i] % 12; if (v === 3 || v === 4 || v === 2 || v === 5) { if (v === 3 || v === 4 || o.t3 === 4) { o.t3 = v; } } if (v === 6 || v === 8) { o.t5 = v; } if (v === 9 || v === 10 || v === 11) { o.t7 = v; } }
    return o;
  }
  // ピアノの和音（その オクターブの根音から重ねる ＝ 密集の形）
  function pianoVoice(nm) { var ci = chordIv(nm), r0 = 12 * (ui.oct + 1) + ci.pc, out = [], i; if (ci.pc > 7) { r0 -= 12; } /* 鍵盤と同じオクターブ（A・B の根音は下から）*/ for (i = 0; i < ci.ivs.length; i++) { var m = r0 + ci.ivs[i]; if (m >= 21 && m <= 108 && out.indexOf(m) < 0) { out.push(m); } } return out; }
  // ベースのボタン → 高さ（R・3・5・7・8・A ＝ 次のコードの根音へ半音で近づく）。根音は E1〜D♯2（＋ オクターブ）
  function bassRoot(pc) { return 28 + ((pc - 4 + 12) % 12) + 12 * ui.oct; }
  function bassTone(host, tok) {
    var ci = chordIv(nowChord(host)), r0 = bassRoot(ci.pc);
    if (tok === "R") { return r0; } if (tok === "3") { return r0 + ci.t3; } if (tok === "5") { return r0 + ci.t5; } if (tok === "7") { return r0 + ci.t7; } if (tok === "8") { return r0 + 12; }
    if (tok === "A") {
      var p = host.project(), M = DM(), t = host.playTick(), b = M.tickToBar(p, t).bar, nx = songChordAt(host, M.barToTick(p, b)) || "", nr = nx ? bassRoot(chordIv(nx).pc) : r0, ap = nr - 1;
      return ap < 28 ? nr + 1 : ap;
    }
    return null;
  }
  function keyOf(host, k) { var m0 = /^m:(\d+)$/.exec(k), t0 = /^tone:([R3578A])$/.exec(k); if (m0) { return Math.max(0, Math.min(127, Number(m0[1]))); } if (t0) { return bassTone(host, t0[1]); } return null; }
  // 1 つの音を鳴らす（押しているあいだ鳴る・はなすと止まる）
  function keySound(host, m, v, when) {
    var ac = host.ac();
    if (!ac) { return null; }
    var dest = host.dest(ui.tid), ins = host.ins(ui.tid, IN().preset), g;
    if (!dest || !ins) { return null; }
    try { g = ac.createGain(); g.gain.value = 1; g.connect(dest); } catch (e) { return null; }
    host.noteTo(ins, m, Math.max(ac.currentTime, when), v, 6, g);
    return { g: g, ac: ac };
  }
  function relNote(host, h, t) {
    if (!h) { return; }
    if (h.snd && h.snd.g) { try { var t1 = Math.max(h.snd.ac.currentTime, t || 0); h.snd.g.gain.setValueAtTime(1, t1); h.snd.g.gain.setTargetAtTime(0, t1, 0.06); } catch (e) {} }
    if (h.ret && host && typeof t === "number") { h.ret.d = r4(Math.max(0.03, t - h.ret.t)); } // §347 A53: 控えの長さ
    var r = ui.rec;
    if (r && h.tok === r.tok && h.idx >= 0 && r.take.ev[h.idx] && host) { var rel = relSec(host, t); if (rel !== null) { r.take.ev[h.idx][3] = r4(Math.max(0, rel - r.take.ev[h.idx][0])); r.take.rev = (r.take.rev || 0) + 1; } }
  }
  function recKey(host, m, v, t, dur) {
    var r = ui.rec;
    if (!(r && (r.state === "count" || r.state === "rec"))) { return -1; }
    var rel = relSec(host, t);
    if (rel === null) { return -1; }
    if (r.take.ev.length >= MAX_EV) { r.take.full = true; return -1; }
    r.take.ev.push([r4(rel), Math.round(m), r3(Math.max(0.05, Math.min(1, Number(v) || 0.8))), dur]);
    r.take.rev = (r.take.rev || 0) + 1;
    return r.take.ev.length - 1;
  }
  // 押す（id ＝ 指・ボタンごと）／はなす。ピアノのサステインが ON なら、はなしても OFF にするまで鳴らす
  function keyOn(host, id, m, v, t) {
    if (m === null || m === undefined || !(m >= 0)) { return false; }
    if (ui.held[id]) { keyOff(host, id, t); }
    ui.held[id] = { m: m, snd: keySound(host, m, v, t), idx: recKey(host, m, v, t, -1), tok: ui.rec ? ui.rec.tok : null, ret: ui.rec ? null : retPush(host, -1, m, v, t, -1) }; // §347 A53
    return true;
  }
  function keyOff(host, id, t) {
    var h = ui.held[id];
    if (!h) { return false; }
    delete ui.held[id];
    if (ui.sus && ui.inst === "piano") { ui.susHeld.push(h); return true; }
    relNote(host, h, t);
    return true;
  }
  // 押している音を全部はなす（楽器の切りかえ・ページが隠れた。録っていれば長さもそこまで）
  function releaseHeld(host, t) { var hl = ui.held, k; ui.held = {}; for (k in hl) { if (hl.hasOwnProperty(k)) { relNote(host, hl[k], t); } } }
  function susSet(host, on, t) { ui.sus = !!on; if (!ui.sus) { var l = ui.susHeld, k; ui.susHeld = []; for (k = 0; k < l.length; k++) { relNote(host, l[k], t); } } return ui.sus; }
  function drumHit(host, m, v, t) { var ok = host.drumTo ? host.drumTo(m, t, v, ui.tid) : false; recKey(host, m, v, t, 0); if (!ui.rec) { retPush(host, -1, m, v, t, 0); } return ok; } // §347 A53
  // 和音のボタン（ピアノ）: 押しているあいだ鳴らす
  function chordOn(host, id, nm, v, t) { var l = pianoVoice(nm), k; for (k = 0; k < l.length; k++) { keyOn(host, id + ":" + k, l[k], v, t + k * 0.004); } return l.length; }
  function chordOff(host, id, t) { var k, n = 0; for (k in ui.held) { if (ui.held.hasOwnProperty(k) && k.indexOf(id + ":") === 0) { keyOff(host, k, t); n++; } } return n; }
  // 鍵盤・ドラム・ベースの画面（指で押す所は 44px 以上）
  function keysHtml(host) {
    var h = '', i, dis = ui.rec ? ' disabled' : '';
    if (ui.inst === "drum") {
      var pads = drumPads();
      h += '<div class="dpl-drums" role="group" aria-label="ドラムのパッド（強く ＝ まん中を叩く）">';
      for (i = 0; i < pads.length; i++) { h += '<i class="dpl-dpad" data-dr="' + pads[i][0] + '" style="background:' + esc(pads[i][2]) + ';">' + esc(pads[i][1]) + '</i>'; }
      h += '</div><div class="dpl-row small"><button class="modal-btn daw-small' + (ui.quant ? ' daw-on' : '') + '" data-pl="quant"' + dis + '>&#x1F3AF; 16 分にそろえる ' + (ui.quant ? 'ON' : 'OFF') + '</button> <span class="dpl-hint">' + (ui.quant ? 'ON: 打点を 16 分音符の位置にそろえて置きます（叩いた記録はそのまま残ります）' : 'OFF: 叩いたままの位置で置きます') + '</span></div>';
      return h;
    }
    h += '<div class="dpl-row small">オクターブ <button class="modal-btn daw-small" data-pl="oct:-1">&#x25C0;</button><b>' + (ui.inst === "bass" ? (ui.oct > 0 ? '+' : '') + ui.oct : 'C' + ui.oct) + '</b><button class="modal-btn daw-small" data-pl="oct:1">&#x25B6;</button>' +
      (ui.inst === "piano" ? ' <button class="modal-btn daw-small dpl-sus' + (ui.sus ? ' daw-on' : '') + '" data-pl="sus" aria-pressed="' + ui.sus + '">&#x1F9B6; サステイン ' + (ui.sus ? 'ON' : 'OFF') + '</button>' : '') + '</div>';
    if (ui.inst === "bass") {
      var tl = [["R", "根音 R"], ["3", "3 度"], ["5", "5 度"], ["7", "7 度"], ["8", "オクターブ"], ["A", "&#x2197; 次の根音へ"]];
      h += '<div class="dpl-bass" role="group" aria-label="ベース（コードの音・押しているあいだ鳴る）">';
      for (i = 0; i < tl.length; i++) { h += '<i class="dpl-key dpl-btone" data-k="tone:' + tl[i][0] + '">' + tl[i][1] + '</i>'; }
      h += '</div>';
    }
    var base = ui.inst === "bass" ? 36 + 12 * ui.oct : 12 * (ui.oct + 1), W8 = 100 / 8, wi = 0, BL = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 };
    h += '<div class="dpl-kb' + (ui.inst === "bass" ? ' dpl-kb-s' : '') + '" role="group" aria-label="鍵盤（下ほど強く）">';
    for (i = 0; i <= 12; i++) { var pc = i % 12; if (BL[pc]) { continue; } h += '<i class="dpl-key dpl-w" data-k="m:' + (base + i) + '" style="left:' + r3(wi * W8) + '%;width:' + r3(W8) + '%;"><span>' + ["C", "", "D", "", "E", "F", "", "G", "", "A", "", "B"][pc] + (pc === 0 ? Math.floor((base + i) / 12) - 1 : '') + '</span></i>'; wi++; }
    for (i = 0; i < 12; i++) { if (BL[i]) { h += '<i class="dpl-key dpl-b" data-k="m:' + (base + i) + '" style="left:' + r3(BL[i] * W8 - W8 * 0.3) + '%;width:' + r3(W8 * 0.6) + '%;"></i>'; } }
    return h + '</div>';
  }
  // 押した所の強さ（鍵盤・ボタン ＝ 下ほど強い・ドラム ＝ まん中ほど強い）
  function velAt(el, ev, drum) {
    var rc = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (!rc || !(rc.height > 0) || typeof ev.clientY !== "number") { return drum ? 0.85 : 0.8; }
    if (drum) { var dx = (ev.clientX - (rc.left + rc.width / 2)) / (rc.width / 2), dy = (ev.clientY - (rc.top + rc.height / 2)) / (rc.height / 2); return r3(Math.max(0.35, Math.min(1, 1 - 0.55 * Math.min(1, Math.sqrt(dx * dx + dy * dy))))); }
    return r3(Math.max(0.35, Math.min(1, 0.45 + 0.55 * (ev.clientY - rc.top) / rc.height)));
  }

  // ---------- §347 A53: ⏪ あとから録る（🔴 を押し忘れても、再生中に弾いた直前の演奏を MIDI に）----------
  //   控え ＝ メモリだけ（保存しない）。1 音 ＝ { p 再生の番号, k 曲の tick（再生の時計とテンポマップ）, t AudioContext の秒, s 弦（鍵盤・ドラム −1）, m 高さ, v 強さ, d 長さの秒（押したまま −1・ドラム 0・弦 null）}
  //   作り方は A36 と同じ（buildFor・perfMake・host.place）。いまの曲・クリップは変えない（重なるなら新しいトラック）
  var RET_SEC = 300, RET_EV = 6000, RET_BARS = 32, RET_GAP = 4;
  function retKey() { return [ui.inst, ui.lowG ? 1 : 0, ui.capo, formMode() ? "f" : "s", ui.quant ? 1 : 0].join(":"); }
  function retReset(host) { ui.ret = { key: retKey(), pj: host ? host.project() : null, ev: [], brk: [], usedT: -Infinity, prevUsed: -Infinity, lastCid: "", tk: takeNew(ui.lowG, ui.inst, ui.capo, ui.quant, formMode() ? "form" : ""), drop: 0 }; return ui.ret; }
  // 控えに書くか（DAW が鳴っている・🔴 で録っていない・試聴の影の曲ではない）
  function retPlayer(host) {
    if (ui.rec || ui.crec || !host || !host.player || !host.tickAt) { return null; }
    var P = host.player();
    if (!P || P.shadow || !(P.tag === null || (ui.retTok && P.tag === ui.retTok))) { return null; }
    return P;
  }
  function retPush(host, s, m, v, t, d) {
    var P = retPlayer(host);
    if (!P || !(m >= 0 && m <= 127) || typeof t !== "number" || !isFinite(t)) { return null; }
    var k = host.tickAt(t);
    if (k === null || !isFinite(k)) { return null; }
    var R = ui.ret;
    if (!R || R.key !== retKey() || R.pj !== host.project()) { R = retReset(host); } // 楽器・チューニング・曲を変えたら空に
    var lim = t - RET_SEC;
    if (R.ev.length && R.ev[0].t < lim) { var cut = 0; while (cut < R.ev.length && R.ev[cut].t < lim) { cut++; } R.ev.splice(0, cut); R.drop += cut; }
    if (R.ev.length >= RET_EV) { R.ev.splice(0, R.ev.length - RET_EV + 1); R.drop++; }
    var e = { p: P.pid || 0, k: k, t: t, s: s, m: Math.round(m), v: r3(Math.max(0.05, Math.min(1, Number(v) || 0.8))), d: d };
    R.ev.push(e);
    return e;
  }
  // 画面が隠れた・アプリを切りかえた（iPhone の画面ロック・Safari が止まる）→ そこで区切る（押していた音は releaseHeld ではなす）
  function retBreak(host) { var R = ui.ret, ac = host && host.ac ? host.ac() : null; if (R && ac) { R.brk.push(ac.currentTime); if (R.brk.length > 64) { R.brk.shift(); } } }
  // まだ残していない、いちばん新しい再生の、いちばん新しいひとつながり（ループで頭に戻る・RET_GAP 秒より長い休み・区切りで分ける）
  function retPhrase(host) {
    var R = ui.ret, p = host.project(), M = DM();
    if (!R || R.pj !== p || R.key !== retKey()) { return { ok: false, why: "まだ控えがありません（▶ 伴奏を鳴らして弾くと、ここに残せます）" }; }
    if (R.lastCid && !M.findClip(p, R.lastCid)) { R.usedT = R.prevUsed; R.lastCid = ""; } // ↶ で消した → もう一度残せる
    var ev = R.ev.filter(function (e) { return e.t > R.usedT; });
    if (!ev.length) { return { ok: false, why: R.ev.length ? "直前の演奏は、もう残しました（そのあと弾いた音がありません）" : "まだ控えがありません（▶ 伴奏を鳴らして弾くと、ここに残せます）" }; }
    var pid = ev[ev.length - 1].p, i;
    ev = ev.filter(function (e) { return e.p === pid; }).map(function (e, j) { return { e: e, j: j }; });
    ev.sort(function (x, y) { return x.e.t - y.e.t || x.j - y.j; });
    ev = ev.map(function (x) { return x.e; });
    var st0 = 0, endT = ev[0].t + Math.max(0, ev[0].d || 0);
    for (i = 1; i < ev.length; i++) {
      var a0 = ev[i - 1], b0 = ev[i], brk = R.brk.some(function (z) { return z > a0.t && z <= b0.t; });
      if (b0.k < a0.k - M.PPQ || b0.t - endT > RET_GAP || brk) { st0 = i; endT = b0.t; } // ループで頭に戻った・長い休み・画面が隠れた
      endT = Math.max(endT, b0.t + Math.max(0, b0.d || 0));
    }
    return { ok: true, ev: ev.slice(st0), pid: pid };
  }
  // 残す計画（曲は変えない）→ { ok, a, b, res, raw, tk, comp, n, lastT }
  function retPlan(host) {
    var ph = retPhrase(host);
    if (!ph.ok) { return ph; }
    var p = host.project(), M = DM(), R = ui.ret, comp = host.autoLat() + ui.manual, cs = comp / 1000, ev = ph.ev, i;
    function heard(k) { var s0 = M.tickToSec(p, Math.max(0, k)) - cs; return s0 > 0 ? M.secToTick(p, s0) : 0; } // 遅れを引いた曲の位置
    var k0 = Infinity, k1 = -Infinity;
    for (i = 0; i < ev.length; i++) { var hk = heard(ev[i].k), dur = ev[i].d > 0 ? ev[i].d : (ev[i].s >= 0 ? 0.5 : 0.05), ek = M.secToTick(p, M.tickToSec(p, hk) + dur); k0 = Math.min(k0, hk); k1 = Math.max(k1, ek); }
    var bar0 = M.tickToBar(p, Math.max(0, Math.round(k0))).bar - 1, bar1 = M.tickToBar(p, Math.max(0, Math.round(k1) - 1)).bar, cut = false;
    if (bar1 - bar0 > RET_BARS) { bar0 = bar1 - RET_BARS; cut = true; }
    var a = M.barToTick(p, bar0), b = M.barToTick(p, Math.max(bar0 + 1, bar1)), base = M.tickToSec(p, a), tk = copy(R.tk), raw = [];
    for (i = 0; i < ev.length; i++) {
      var e = ev[i], rel = r4(M.tickToSec(p, Math.max(0, e.k)) - base);
      if (tk.kind === "str") { if (e.s >= 0) { raw.push([rel, e.s, e.m, e.v]); } }
      else { raw.push([rel, e.m, e.v, tk.kind === "drum" ? 0 : (e.d > 0 ? r4(e.d) : -1)]); }
    }
    var res = buildFor(p, raw, a, b, comp, tk);
    if (!res.notes.length) { return { ok: false, why: "音符にできる音がありませんでした（曲は変えていません）" }; }
    if (res.notes.length > maxNotes()) { return { ok: false, why: "音符が多すぎます（" + maxNotes() + " 個まで）" }; }
    return { ok: true, a: a, b: b, res: res, raw: raw, tk: tk, comp: comp, n: ev.length, lastT: ev[ev.length - 1].t, bars: M.tickToBar(p, b - 1).bar - M.tickToBar(p, a).bar + 1, cut: cut };
  }
  // ⏪ 直前の演奏を残す（新しいクリップ・↶ 1 回）
  function retKeep(host) {
    if (ui.rec || ui.crec) { return { ok: false, why: "録っているあいだはできません" }; }
    var pl0 = retPlan(host);
    if (!pl0.ok) { return pl0; }
    var R = ui.ret, I1 = INST[pl0.tk.inst] || INST.uke, perf = perfMake(pl0.tk.lowG, pl0.res, pl0.raw, pl0.comp, host.autoLat(), pl0.tk);
    perf.ret = 1; // あとから録った印（記録だけ）
    var pr = host.place({ tid: ui.tid, a: pl0.a, len: pl0.b - pl0.a, notes: pl0.res.notes, perf: perf, name: "⏪ " + clipName(pl0.tk), preset: I1.preset, tname: I1.track, drum: I1.kind === "drum" });
    if (!pr.ok) { return pr; }
    R.prevUsed = R.usedT; R.usedT = pl0.lastT; R.lastCid = pr.cid;
    var p = host.project(), M = DM();
    ui.tid = pr.tid || ui.tid; ui.cid = pr.cid;
    ui.last = { cid: pr.cid, moved: !!pr.moved, mode: "ret", text: "⏪ 直前の演奏（" + M.tickToBar(p, pl0.a).bar + "〜" + M.tickToBar(p, pl0.b - 1).bar + " 小節・音符 " + pl0.res.notes.length + " 個）を新しいクリップにしました" + (pr.moved ? "（いまのクリップと重なるので、新しいトラックに）" : "") + (pl0.cut ? "（長いので最後の " + RET_BARS + " 小節）" : "") + "。↶ で消せます", re: null };
    return { ok: true, cid: pr.cid, tid: pr.tid, notes: pl0.res.notes.length, a: pl0.a, b: pl0.b };
  }
  function retCount(host) { var R = ui.ret; if (!R || !host || R.pj !== host.project() || R.key !== retKey()) { return 0; } var n = 0, i; for (i = R.ev.length - 1; i >= 0 && R.ev[i].t > R.usedT; i--) { n++; } return n; }
  // ▶ 伴奏を鳴らす（録らない・ふつうの再生と同じ位置・ループ）／⏹
  function retPlay(host) {
    if (ui.rec || ui.crec) { return { ok: false, why: "録っているあいだはできません" }; }
    if (host.playing()) { stopHear(host); host.stopPlay(); return { ok: true, stopped: true }; }
    stopHear(host); ui.retTok = {};
    if (!host.startPlay({ tag: ui.retTok })) { return { ok: false, why: host.msg() || "鳴らせませんでした" }; }
    return { ok: true };
  }
  function retHtml(host) {
    if (ui.rec) { return ""; }
    var n = retCount(host), on = host.playing(), dis = ui.crec ? ' disabled' : '';
    return '<div class="dpl-ret" role="group" aria-label="あとから録る"><div class="dpl-btns">' +
      '<button class="modal-btn daw-small" data-pl="rplay"' + dis + '>' + (on ? '&#x23F9;&#xFE0F; 止める' : '&#x25B6;&#xFE0F; 伴奏を鳴らす（録らない）') + '</button>' +
      '<button class="modal-btn daw-small dpl-retb" data-pl="rkeep"' + (n ? dis : ' disabled') + '>&#x23EA; 直前の演奏を残す <span class="dpl-retn">' + (n ? n + ' 音' : '') + '</span></button></div>' +
      '<div class="small dpl-hint">&#x23EA; 鳴らしながら弾いた音は、🔴 を押していなくても覚えています（最大 ' + (RET_SEC / 60) + ' 分・' + RET_EV + ' 音・この端末のメモリだけ）。画面を消す・アプリを切りかえると、そこで区切ります</div></div>';
  }

  // ---------- 録る ----------
  function recStart(host) {
    if (ui.rec || ui.crec) { return false; } // §347 A52: コードを録っているあいだは録らない
    stopHear(host);
    var p = host.project(), M = DM(), pn = plan(host), ac = host.ac();
    if (!pn.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(pn.why); return false; }
    if (!ac) { ui.msg = "&#x26A0;&#xFE0F; 音を出す準備ができませんでした（曲は変えていません）"; return false; }
    var m0 = M.meterAt(p, pn.a), beat = 60 / M.bpmAt(p, pn.a) * 4 / (m0.den || 4), tok = {}, slots = MAX_PASS;
    if (pn.mode === "take" || pn.mode === "punch") { var tc = pn.cid ? M.findClip(p, pn.cid) : null; slots = Math.min(MAX_PASS, tc ? MAX_TAKES - takeCount(tc.clip) : MAX_TAKES); }
    ui.msg = ""; ui.conf = "";
    ui.rec = { tok: tok, state: "wait", a: pn.a, b: pn.b, mode: pn.mode, cid: pn.cid || "", tid: ui.tid, loop: !!ui.loop, L: M.tickToSec(p, pn.b) - M.tickToSec(p, pn.a), early: EARLY / M.PPQ * 60 / M.bpmAt(p, pn.a), maxPass: ui.loop ? Math.max(1, slots) : 1,
      beat: beat, beats: m0.num, lead: m0.num * beat, take: takeNew(ui.lowG, ui.inst, ui.capo, ui.quant, formMode() ? "form" : ""), ac: ac, t0: 0, tEnd: 0, auto: host.autoLat(), manual: ui.manual, since: perfNow(), timer: null, mon: {}, monN: 0, cache: {} };
    // §347 A47: ✂️ のプリロール ＝ 範囲の手前 N 小節から、いまの演奏を鳴らす（範囲の中だけ鳴らさない影の曲）。録るのは範囲に入ってから（範囲の頭の時刻 t0 はテンポマップで決まる）
    var pre = pn.mode === "punch" ? prerollOf(p, pn.a) : null, post = pn.mode === "punch" ? postrollOf(p, pn.b) : null, sh = (pre && pre.bars > 0) || (post && post.bars > 0) ? punchShadow(p, pn.cid, pn.a, pn.b) : null;
    if (pre && pre.bars > 0) { ui.rec.lead = 0; ui.rec.pre = pre; } // カウントインの代わりにプリロール（クリックは鳴らさない）
    if (post && post.bars > 0) { ui.rec.post = post; } // §347 A50: 範囲のあと、いまの演奏を鳴らす（録らない）
    var ok = host.startPlay(sh ? { from: pre && pre.bars > 0 ? pre.from : pn.a, a: pn.a, b: post && post.bars > 0 ? post.to : pn.b, loop: !!ui.loop, delay: pre && pre.bars > 0 ? 0 : m0.num * beat, tag: tok, shadow: sh } : { from: pn.a, a: pn.a, b: pn.b, loop: !!ui.loop, delay: m0.num * beat, tag: tok, muteClip: (pn.mode === "take" || pn.mode === "punch") && pn.cid ? pn.cid : null }); // §347 A44: 録り直す所はいまのテイクを鳴らさない（鳴らすのは範囲だけ）
    if (!ok) { ui.rec = null; ui.msg = "&#x26A0;&#xFE0F; " + (host.msg() || "伴奏を鳴らせませんでした") + "（曲は変えていません）"; return false; }
    ui.rec.timer = setInterval(function () { tick(); }, 40);
    tick();
    return true;
  }
  // 録音の見張り（40ms ごと・テストからも呼ぶ）。時刻は AudioContext だけで決める
  function tick() {
    var host = ui.host, r = ui.rec;
    if (!host || !r) { return; }
    var P = host.player(), p = host.project(), M = DM();
    if (r.state === "wait") {
      if (P && P.tag === r.tok) {
        r.ac = P.ac; r.t0 = P.t0 + M.tickToSec(p, r.a) - M.tickToSec(p, P.tick0); r.tEnd = r.t0 + (r.loop ? r.L * r.maxPass : r.L); r.state = "count";
        if (r.post) { r.tPost = r.t0 + M.tickToSec(p, r.post.to) - M.tickToSec(p, r.a); } // §347 A50: ポストロールの終わり（テンポマップ）
        if (!r.pre) { host.clicks(r.ac, r.t0 - r.lead, r.beat, r.beats); } // §347 A47: プリロールのときは前の演奏が合図（クリックなし）
        refresh();
      } else if (P && P.tag !== r.tok) { cancel("&#x26A0;&#xFE0F; ほかの再生がはじまったので、録音をやめました（曲は変えていません）"); }
      else if (perfNow() - r.since > WAIT_MS && !host.waiting()) { cancel("&#x26A0;&#xFE0F; 伴奏の準備ができませんでした（曲は変えていません）"); }
      return;
    }
    var now = r.ac.currentTime;
    if (!P || P.tag !== r.tok) {
      if (!r.loop && now >= r.tEnd - 0.03) { finish(false); } else { cancel("&#x26A0;&#xFE0F; 再生が止まったので、録音をやめました（曲は変えていません）"); }
      return;
    }
    if (r.state === "count" && now >= r.t0) { r.state = "rec"; }
    if (r.loop && r.mode !== "take" && r.mode !== "punch") { monitor(host, r, now); }
    if (ui.pplay && (r.state === "rec" || now >= r.t0 - MON_AHEAD)) { patPlay(host, r, now); }
    if (now >= r.tEnd + 0.05) { if (r.post && now < r.tPost) { if (r.state !== "post") { r.state = "post"; refresh(); } } else { finish(false); } } // §347 A50: ポストロール ＝ 鳴らすだけ（state "post" は記録しない）
  }
  // §346 A39: パターンで弾く（録っているあいだ・先読み MON_AHEAD 秒の分を、AudioContext の時刻で弾く ＝ hit() で鳴らして記録）
  //   コード ＝ 「曲のコードに合わせる」が ON ならその位置の曲のコード、OFF なら いま選んでいるコード
  //   一括検証で直した所:
  //   - 記録の時刻 ＝ 予定の時刻 ＋ ずれの補正（build が補正を引くので、自動のストロークは格子の上にのる。以前は補正の分だけ早く置かれた）
  //   - メインスレッドが止まって遅れても、記録は予定の時刻のまま（音は LATE_OK まで すぐ鳴らす）
  //   - 先読みしたストロークは r.pend に控える（コードを押したら、まだ鳴っていない分を新しいコードで入れなおす ＝ patRetake）
  function patPlay(host, r, now) {
    if (!(r.L > 0) || ui.inst === "drum" || !strKind()) { return; }
    var p = host.project(), M = DM(), q0 = passAt(r, Math.max(now, r.t0)), q, k, comp = (r.auto + r.manual) / 1000;
    r.pk = r.pk || {};
    r.pend = (r.pend || []).filter(function (e) { return e.T > now - 1; });
    for (q = q0; q <= q0 + 1 && q < (r.loop ? r.maxPass : 1); q++) {
      var qT = r.t0 + q * r.L;
      if (qT > now + MON_AHEAD || qT + r.L < now) { continue; }
      var sts = strokesIn(p, { a: r.a, b: r.b, name: "" }, ui.gpat, { lead: false, anchor: M.tickToBar(p, r.a).bar - 1 }); // §347 A43: 自分のパターンは録る範囲の頭から
      for (k = 0; k < sts.length; k++) {
        var T = qT + M.tickToSec(p, sts[k].t) - M.tickToSec(p, r.a), key = q + ":" + sts[k].t + ":" + (sts[k].dir || sts[k].arp);
        if (r.pk[key] || T > now + MON_AHEAD) { continue; }
        r.pk[key] = true;
        var nm = ui.auto ? (songChordAt(host, sts[k].t) || ui.chord) : ui.chord, sh = ui.inst === "gtr" ? gtrShapeOf(nm, ui.capo) : shapeOf(nm);
        if (!sh) { continue; }
        var list = strokeHits(sts[k], ui.inst, sh.shape, ui.lowG), j, keep = ui.chord, pe = { T: T, key: key, ev: [], os: [] };
        ui.chord = nm; // いまのコードの押さえ方で鳴らす
        for (j = 0; j < list.length; j++) {
          var s = list[j].s, m = midiAt(curShape(), s), tt = T + list[j].dt;
          if (m === null) { continue; }
          if (tt >= now - LATE_OK) { sound(host, s, m, list[j].v, tt); if (tt > now + 0.003 && ui.outs[s]) { pe.os.push(ui.outs[s]); } }
          if (r.state === "count" || r.state === "rec") { var rel = relSec(host, tt + comp); if (rel !== null && takeHit(r.take, s, m, list[j].v, rel)) { pe.ev.push(r.take.ev[r.take.ev.length - 1]); } }
        }
        ui.chord = keep;
        if (pe.os.length || pe.ev.length) { r.pend.push(pe); }
      }
    }
  }
  // 一括検証 B: パターンで弾いているあいだにコードを押した（tTap ＝ 押した時刻）→ それより後で、まだ鳴っていないストロークを消して、新しいコードで入れなおす
  function patRetake(host, tTap) {
    var r = ui.rec;
    if (!r || !ui.pplay || !r.pend || !r.pend.length || !r.ac) { return 0; }
    var now = r.ac.currentTime, lim = Math.max(now + 0.003, tTap || 0), keep = [], gone = [], n = 0, i, k;
    for (i = 0; i < r.pend.length; i++) {
      var e = r.pend[i];
      if (e.T <= lim) { keep.push(e); continue; }
      for (k = 0; k < e.os.length; k++) { var o = e.os[k]; o.dead = true; try { o.g.gain.cancelScheduledValues(now); o.g.gain.setValueAtTime(0, now); } catch (x) {} }
      gone = gone.concat(e.ev); delete r.pk[e.key]; n++;
    }
    if (!n) { return 0; }
    r.pend = keep;
    if (gone.length) { r.take.ev = r.take.ev.filter(function (x) { return gone.indexOf(x) < 0; }); r.take.rev = (r.take.rev || 0) + 1; }
    patPlay(host, r, now);
    return n;
  }
  // §346 A36: くり返しで、前の回に弾いた音を次の回から鳴らす（曲にはまだ書かない）
  //   一括検証 A: 先読みは MON_LOOK（1 秒）。遅れた音は LATE_OK まで すぐ鳴らし、それより遅いものは数えるだけ（monLate・monMiss）
  //   作った音符は回ごとに 1 つだけしまう（記録が変わったら rev で作りなおす ＝ 同じ数の差し替え・指をはなした長さも反映）
  function monitor(host, r, now) {
    if (!(r.L > 0) || now < r.t0 - MON_LOOK) { return; }
    var p = host.project(), M = DM(), q0 = passAt(r, now), q, j, i, ps = null, ins = r.take.kind === "drum" ? true : host.ins(r.tid, (INST[r.take.inst] || INST.uke).preset), dest = host.dest(r.tid);
    if (!ins || !dest) { return; }
    for (q = q0; q < r.maxPass; q++) {
      var qT = r.t0 + q * r.L;
      if (qT > now + MON_LOOK) { break; }
      if (qT + r.L < now) { continue; }
      for (j = 0; j < q; j++) {
        if (!ps) { ps = passesOf(r.take.ev, r.L, r.early, r.maxPass); }
        if (!ps[j] || !ps[j].length) { continue; }
        var ck = ps[j].length + ":" + (r.take.rev || 0), ce = r.cache[j], bl;
        if (!ce || ce.k !== ck) { ce = r.cache[j] = { k: ck, bl: buildFor(p, ps[j], r.a, r.b, r.auto + r.manual, r.take) }; }
        bl = ce.bl;
        for (i = 0; i < bl.notes.length; i++) {
          var n = bl.notes[i], st0 = M.tickToSec(p, r.a + n[0]) - M.tickToSec(p, r.a), T = qT + st0, key = q + ":" + j + ":" + n[0] + ":" + n[2];
          if (r.mon[key] || T > now + MON_LOOK) { continue; }
          r.mon[key] = true;
          if (T < now - LATE_OK) { r.monMiss = (r.monMiss || 0) + 1; continue; }
          if (T < now) { r.monLate = (r.monLate || 0) + 1; }
          r.monN++;
          var dur = Math.max(0.05, M.tickToSec(p, r.a + n[0] + n[1]) - M.tickToSec(p, r.a + n[0]));
          try { if (r.take.kind === "drum") { host.drumTo(n[2], Math.max(now, T), n[3], r.tid); } else { host.noteTo(ins, n[2], Math.max(now, T), n[3], dur, dest); } } catch (e) {}
        }
      }
    }
  }
  function endRec() { var r = ui.rec, k; if (r && r.timer) { clearInterval(r.timer); } if (r) { var hl = ui.held; ui.held = {}; for (k in hl) { if (hl.hasOwnProperty(k)) { relNote(ui.host, hl[k], r.ac ? r.ac.currentTime : 0); } } for (k = 0; k < ui.susHeld.length; k++) { relNote(ui.host, ui.susHeld[k], r.ac ? r.ac.currentTime : 0); } ui.susHeld = []; } ui.rec = null; return r; }
  function cancel(why) {
    var host = ui.host, r = endRec();
    if (!r) { return false; }
    if (host) { host.stopPlay(); }
    ui.msg = why || "録音をやめました（曲は変えていません）";
    refresh();
    return true;
  }
  // 録り終わり → 録り方ごとに曲へ 1 回だけ書く（↶ 1 回）。early ＝ ■ で途中で止めた
  function finish(early) {
    var host = ui.host, r = endRec();
    if (!host || !r) { return { ok: false }; }
    host.stopPlay();
    var p = host.project(), comp = r.auto + r.manual, raws, built, k, res;
    if (r.loop) { raws = passesOf(r.take.ev, r.L, r.early, r.maxPass); } else { raws = [r.take.ev]; }
    built = raws.map(function (raw) { return buildFor(p, raw, r.a, r.b, comp, r.take); });
    var nonEmpty = []; for (k = 0; k < built.length; k++) { if (built[k].notes.length) { nonEmpty.push(k); } }
    var tail = (early ? "&#x23F9;&#xFE0F; 途中で止めました。" : "") + (r.take.full ? "&#x26A0;&#xFE0F; 音が多すぎたので、" + MAX_EV + " 個までにしました。" : "");
    if (!nonEmpty.length) { ui.msg = "音がなかったので、置きませんでした（曲は変えていません）"; refresh(); return { ok: false, why: "empty" }; }
    var tun = tunOf(r.take), I1 = INST[r.take.inst] || INST.uke, passes = nonEmpty.map(function (kk) { return { raw: raws[kk], comp: Math.round(comp), auto: Math.round(r.auto), tun: tun, inst: r.take.inst, kind: r.take.kind, quant: r.take.quant, off: 0, len: r.b - r.a }; });
    var pr;
    if (r.mode === "take") { pr = finishTake(host, r, built, raws, nonEmpty, comp, early); }
    else if (r.mode === "punch") { pr = finishPunch(host, r, built, raws, nonEmpty, comp, early); } // §347 A44
    else if (r.mode === "dub") { pr = finishDub(host, r, built, passes, comp); }
    else {
      if (nonEmpty.length === 1) { res = built[nonEmpty[0]]; pr = host.place({ tid: r.tid, a: r.a, len: r.b - r.a, notes: res.notes, perf: perfMake(r.take.lowG, res, r.loop ? raws[nonEmpty[0]] : r.take.ev, comp, r.auto, r.take), name: clipName(r.take), preset: I1.preset, tname: I1.track, drum: I1.kind === "drum" }); }
      else {
        res = { notes: [], str: [] }; for (k = 0; k < nonEmpty.length; k++) { res = merge(res, built[nonEmpty[k]]); }
        if (res.notes.length > maxNotes()) { pr = { ok: false, why: "音符が多すぎます（" + maxNotes() + " 個まで）" }; }
        else { pr = host.place({ tid: r.tid, a: r.a, len: r.b - r.a, notes: res.notes, perf: perfMake2(tun, res, passes, comp, r.auto), name: clipName(r.take), preset: I1.preset, tname: I1.track, drum: I1.kind === "drum" }); if (pr.ok) { pr.re = { base: { notes: [], str: [] }, passes: passes, a: r.a, b: r.b, dt: 0, comp: Math.round(comp), lowG: r.take.lowG }; pr.text = "「" + clipName(r.take) + "」に " + nonEmpty.length + " 回分を重ねて、音符 " + res.notes.length + " 個のクリップを置きました"; } }
      }
    }
    if (!pr.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(pr.why) + "（曲は変えていません）"; refresh(); return pr; }
    ui.tid = pr.tid || ui.tid; ui.cid = pr.cid; ui.last = { cid: pr.cid, moved: !!pr.moved, mode: r.mode, text: pr.text || "", re: pr.re || null };
    if (pr.re) { var fc = DM().findClip(host.project(), pr.cid); pr.re.sig = fc ? sigOf(fc.clip.notes) : ""; }
    ui.msg = tail + (pr.saveWarn ? "&#x26A0;&#xFE0F; " + esc(pr.saveWarn) : "");
    refresh();
    return pr;
  }
  function clipName(tk) { var id = tk && tk.inst; return id === "gtr" ? "🎸 弾いた" : (id === "piano" ? "🎹 弾いた" : (id === "drum" ? "🥁 叩いた" : (id === "bass" ? "🔊 弾いた" : "🪕 弾いた"))); }
  // ➕ 重ねる: いまの音符は残して、回ごとに足す → 1 回で書く
  function finishDub(host, r, built, passes, comp) {
    var p = host.project(), M = DM(), f = M.findClip(p, r.cid), k;
    if (!f) { return { ok: false, why: "重ねるクリップが見つかりません" }; }
    var c = f.clip, dt = r.a - c.start, base = { notes: c.notes.map(function (n) { return n.slice(); }), str: strOf(c) }, res = base, added = 0, dropped = 0, cut = 0;
    for (k = 0; k < built.length; k++) { if (built[k].notes.length) { var m = merge(res, shiftNotes(built[k], dt)); res = m; added += m.added; dropped += m.dropped; cut += m.cut; } }
    if (!added) { return { ok: false, why: "足す音がありませんでした（同じ所に同じ高さの音がすでにあります）" }; }
    if (res.notes.length > maxNotes()) { return { ok: false, why: "音符が多すぎます（" + maxNotes() + " 個まで）" }; }
    var oldPs = passesOfPerf(c), newPs = passes.map(function (x) { var y = copy(x); y.off = dt; return y; });
    var snap = host.snap(), basePerf = c.ext && c.ext.perf !== undefined ? copy(c.ext.perf) : undefined, bq = qzOf(c) ? copy(qzOf(c)) : null;
    try {
      var cn = M.cleanNotes(res.notes);
      if (JSON.stringify(cn) !== JSON.stringify(res.notes)) { throw new Error("order"); }
      c.notes = cn; if (!c.ext) { c.ext = {}; }
      c.ext.perf = perfMake2(tunOf(r.take), res, oldPs.concat(newPs), comp, r.auto);
      var had = {}; base.notes.forEach(function (n) { had[n[0] + ":" + n[2]] = 1; });
      var dmv = qzCarry(bq, cn, function (n) { return had[n[0] + ":" + n[2]] === 1; }); // いまの音符の補正の記録は残す（足した音には付けない）
      if (dmv.length) { c.ext.perf.qz = qzCarried(bq, dmv, Date.now()); }
    } catch (e) { host.restore(snap); return { ok: false, why: "重ねられませんでした（" + (e && e.message ? e.message : e) + "）" }; }
    host.commit(snap, "", f.track.id, c.id);
    return { ok: true, cid: c.id, tid: f.track.id, text: "「" + ((c.ext && c.ext.name) || "クリップ") + "」に音符 " + added + " 個を重ねました（いまの音符 " + base.notes.length + " 個はそのまま" + (cut ? "・同じ高さで重なる " + cut + " 個は、新しい音の頭で止めました" : "") + (dropped ? "・同じ所の同じ音 " + dropped + " 個は足しませんでした" : "") + "）",
      re: { base: { notes: base.notes, str: base.str }, basePerf: basePerf, oldPs: oldPs, passes: newPs, a: r.a, b: r.b, dt: dt, comp: Math.round(comp), lowG: r.take.lowG, tun: tunOf(r.take) } };
  }
  // 🎞️ 別テイク: 回ごとに新しいテイク（いまのテイクは前のテイクとして残る）→ 1 回で書く
  function finishTake(host, r, built, raws, nonEmpty, comp, early) {
    var p = host.project(), M = DM(), f = r.cid ? M.findClip(p, r.cid) : null, k, first = 0, ids = [], now = Date.now();
    function perfFor(kk) { return perfMake(r.take.lowG, built[kk], r.loop ? raws[kk] : r.take.ev, comp, r.auto, r.take); }
    function nameFor(kk, id) { return "テイク " + id + (early && kk === raws.length - 1 && r.loop ? "（途中まで）" : ""); }
    if (!f) { // クリップが無い ＝ 新しいクリップ（最初の回がテイク A）
      var I2 = INST[r.take.inst] || INST.uke, pr = host.place({ tid: r.tid, a: r.a, len: r.b - r.a, notes: built[nonEmpty[0]].notes, perf: perfFor(nonEmpty[0]), name: clipName(r.take), preset: I2.preset, tname: I2.track, drum: I2.kind === "drum" });
      if (!pr.ok) { return pr; }
      f = M.findClip(host.project(), pr.cid); first = 1; ids.push("A");
      if (nonEmpty.length > 1) { f.clip.ext.mtakes = { v: 1, cur: "A", list: [{ id: "A", name: nameFor(nonEmpty[0], "A"), at: now }] }; }
      for (k = 1; k < nonEmpty.length; k++) { var ra = addTake(f.clip, built[nonEmpty[k]].notes, perfFor(nonEmpty[k]), nameFor(nonEmpty[k], freeId(f.clip.ext.mtakes)), now); if (!ra.ok) { break; } ids.push(ra.id); }
      host.dirty(); host.render();
      return { ok: true, cid: f.clip.id, tid: f.track.id, moved: pr.moved, text: ids.length > 1 ? "新しいクリップに、テイク " + ids.join("・") + " を録りました（いまはテイク " + ids[ids.length - 1] + " を使っています）" : "" };
    }
    var c = f.clip, snap = host.snap(), why = "";
    for (k = first; k < nonEmpty.length; k++) {
      var mt0 = mtOf(c), nid = mt0 && mtValid(mt0) ? freeId(mt0) : "B";
      var rt = addTake(c, built[nonEmpty[k]].notes, perfFor(nonEmpty[k]), nameFor(nonEmpty[k], nid), now);
      if (!rt.ok) { why = rt.why; break; }
      ids.push(rt.id);
    }
    if (!ids.length) { host.restore(snap); return { ok: false, why: why || "テイクを足せませんでした" }; }
    host.commit(snap, "", f.track.id, c.id);
    return { ok: true, cid: c.id, tid: f.track.id, text: "「" + ((c.ext && c.ext.name) || "クリップ") + "」にテイク " + ids.join("・") + " を足して、テイク " + ids[ids.length - 1] + " を使っています（前のテイクも残っています）" + (why ? "。" + why : "") };
  }
  // 置いたクリップのずれを直す（弾いた記録から作りなおす・音符を手で直したクリップはしない）
  function reoffset(host, cid, delta) {
    var p = host.project(), M = DM(), f = M.findClip(p, cid);
    if (!f) { return { ok: false, why: "クリップがありません" }; }
    var x = perfOf(f.clip);
    if (!x) { return { ok: false, why: "音符を手で直したので、ずれの補正は使えません" }; }
    if (qzOf(f.clip)) { return { ok: false, why: "🎯 タイミングを拍に合わせたクリップです（「補正を外す」のあとで使えます）" }; } // §347 A45: 弾いた記録から作りなおすと補正が消える
    if (x.src === "gen") { return { ok: false, why: "コードから作ったクリップには、ずれの補正はありません" }; }
    if (x.v === 2) { return reoffsetDub(host, f, x, delta); }
    var comp = Math.max(-500, Math.min(800, x.comp + Math.round(Number(delta) || 0)));
    var I8 = INST[x.inst] || INST.uke, res = buildFor(p, x.raw, f.clip.start, f.clip.start + f.clip.len, comp, { inst: I8.id, kind: I8.kind, quant: !!x.q, ring: x.ring });
    if (!res.notes.length) { return { ok: false, why: "補正すると音符がなくなるので、やめました" }; }
    var snap = host.snap();
    f.clip.notes = res.notes; x.str = res.str; x.comp = comp; x.sig = sigOf(f.clip.notes);
    host.commit(snap, "", f.track.id, cid);
    return { ok: true, comp: comp };
  }
  // 重ねたクリップ: 録った直後だけ（重ねる前の音符はメモリに）。重ねる前の音符に、作りなおした新しい音を重ねなおす
  function reoffsetDub(host, f, x, delta) {
    var L = ui.last, p = host.project(), M = DM(), k;
    if (!L || L.cid !== f.clip.id || !L.re || L.re.sig !== x.sig) { return { ok: false, why: "重ねたクリップは、録った直後だけ ずれを直せます" }; }
    var re = L.re, comp = Math.max(-500, Math.min(800, re.comp + Math.round(Number(delta) || 0))), res = { notes: re.base.notes.map(function (n) { return n.slice(); }), str: re.base.str.slice() }, added = 0;
    for (k = 0; k < re.passes.length; k++) { var bl = buildFor(p, re.passes[k].raw, re.a, re.b, comp, re.passes[k]); if (bl.notes.length) { var m = merge(res, shiftNotes(bl, re.dt)); res = m; added += m.added; } }
    if (!added) { return { ok: false, why: "補正すると音符がなくなるので、やめました" }; }
    var snap = host.snap(), ps = (re.oldPs || []).concat(re.passes.map(function (y) { var z = copy(y); z.comp = comp; return z; }));
    f.clip.notes = M.cleanNotes(res.notes);
    if (JSON.stringify(f.clip.notes) !== JSON.stringify(res.notes)) { host.restore(snap); return { ok: false, why: "作りなおせませんでした" }; }
    f.clip.ext.perf = perfMake2(re.tun || (re.lowG ? "low" : "high"), res, ps, comp, x.auto);
    re.comp = comp; re.sig = f.clip.ext.perf.sig;
    host.commit(snap, "", f.track.id, f.clip.id);
    return { ok: true, comp: comp };
  }
  function refresh() { var host = ui.host; if (host && host.isView()) { host.render(); } }

  // ---------- §346 A36: テイクの操作（↶ できる）----------
  function takeUse(host, cid, id) {
    var p = host.project(), f = DM().findClip(p, cid);
    if (!f) { return { ok: false, why: "クリップがありません" }; }
    stopHear(host);
    var snap = host.snap(), r = selectTake(f.clip, id);
    if (!r.ok) { host.restore(snap); return r; }
    if (r.same) { return r; }
    host.commit(snap, "", f.track.id, cid);
    return r;
  }
  function takeDel(host, cid, id) {
    var p = host.project(), f = DM().findClip(p, cid);
    if (!f) { return { ok: false, why: "クリップがありません" }; }
    stopHear(host);
    var snap = host.snap(), r = removeTake(f.clip, id);
    if (!r.ok) { host.restore(snap); return r; }
    host.commit(snap, "", f.track.id, cid);
    return r;
  }
  // 試聴: 影の曲（そのテイクを使った写し）を伴奏つきで鳴らす。曲は変えない
  function takeHear(host, cid, id) {
    var p = host.project(), M = DM(), f = M.findClip(p, cid);
    if (!f || ui.rec) { return { ok: false, why: ui.rec ? "録音中は試聴できません" : "クリップがありません" }; }
    if (ui.hear && ui.hear.cid === cid && ui.hear.id === id && host.hearing(ui.hear.tok)) { stopHear(host); return { ok: true, stopped: true }; }
    var shadow = copy(p), sf = M.findClip(shadow, cid);
    if (!sf) { return { ok: false, why: "クリップがありません" }; }
    var tk = mtOf(sf.clip);
    if (tk !== undefined) { var rs = selectTake(sf.clip, id); if (!rs.ok) { return rs; } } else if (id !== "A") { return { ok: false, why: "テイクが見つかりません" }; }
    var tok = {};
    if (!host.hear(shadow, sf.clip.start, sf.clip.start + sf.clip.len, tok)) { return { ok: false, why: host.msg() || "鳴らせませんでした" }; }
    ui.hear = { cid: cid, id: id, tok: tok };
    return { ok: true };
  }
  function stopHear(host) { if (ui.hear) { var h0 = ui.hear; ui.hear = null; if (host && host.hearing && host.hearing(h0.tok)) { host.stopPlay(); } } }

  // ---------- 画面の操作 ----------
  function act(host, v, ev) {
    var m;
    if (v === "back") { if (!ui.rec) { host.back(); } return true; }
    if ((m = /^ch:(.+)$/.exec(v))) { if (ui.crec && chordOk(m[1]) && host.ac()) { crecPress(host, m[1], evTime(host.ac(), ev)); } /* §347 A52 */ if (chordOk(m[1])) { var chg = ui.auto || ui.chord !== m[1], ac7 = host.ac(); ui.auto = false; ui.chord = m[1]; if (chg && ac7) { patRetake(host, evTime(ac7, ev)); } } host.render(); return true; }
    if (v === "auto") { ui.auto = !ui.auto; if (ui.auto) { var c0 = songChordAt(host, host.playTick()); if (c0 && chordOk(c0)) { ui.chord = c0; } } host.render(); return true; }
    if ((m = /^inst:(uke|gtr|piano|drum|bass)$/.exec(v)) && !ui.rec) { var ac8 = host.ac(); susSet(host, false, ac8 ? ac8.currentTime : 0); releaseHeld(host, ac8 ? ac8.currentTime : 0); ui.inst = m[1]; ui.outs = [null, null, null, null, null, null]; ui.ptr = {}; ui.oct = ui.inst === "bass" ? 0 : 4; if (ui.tid && !targetTrack(host)) { ui.tid = ""; ui.cid = ""; } if (!chordOk(ui.chord)) { ui.chord = "C"; } prefsSave(); if (host.preload) { host.preload(IN().prog); } host.render(); return true; } // §346 A37
    if ((m = /^gsrc:(song|clip)$/.exec(v)) && !ui.rec) { ui.gsrc = m[1]; ui.genOpen = true; host.render(); return true; } // §346 A38
    if ((m = /^gpat:(my:[A-Za-z0-9_-]+|[A-Za-z0-9]+)$/.exec(v)) && (patOf(m[1])[0] === m[1] || (m[1].indexOf("my:") === 0 && myPatGet(m[1].substring(3))))) { ui.gpat = m[1]; ui.genOpen = true; host.render(); return true; } // §346 A39: 録っているあいだも変えてよい（パターンで弾く）
    if (v === "pplay") { ui.pplay = !ui.pplay; host.render(); return true; } // §346 A39: 🎵 パターンで弾く
    if (v === "quant" && !ui.rec) { ui.quant = !ui.quant; host.render(); return true; } // §346 A40
    if ((m = /^oct:(-?1)$/.exec(v))) { ui.oct = Math.max(ui.inst === "bass" ? -1 : 1, Math.min(ui.inst === "bass" ? 2 : 6, ui.oct + Number(m[1]))); host.render(); return true; }
    if (v === "sus") { var ac9 = host.ac(); susSet(host, !ui.sus, ac9 ? ac9.currentTime : 0); host.render(); return true; }
    if (v === "gen" && !ui.rec) { stopHear(host); var rg = genPlace(host); ui.genOpen = true; if (rg.ok) { ui.tid = rg.tid; ui.cid = rg.cid; ui.last = { cid: rg.cid, moved: false, mode: "gen", text: "「" + IN().label + "（コードから）」に、コード " + rg.segs + " 個のストロークを置きました（元の音符はそのまま）", re: null }; ui.msg = rg.skip && rg.skip.length ? "&#x26A0;&#xFE0F; 押さえ方がないコードは飛ばしました: " + esc(rg.skip.join("・")) : ""; } else { ui.msg = "&#x26A0;&#xFE0F; " + esc(rg.why) + "（曲は変えていません）"; } host.render(); return true; }
    if ((m = /^capo:(-?1)$/.exec(v)) && !ui.rec) {
      var cp0 = ui.capo; ui.capo = Math.max(0, Math.min(CAPO_MAX, ui.capo + Number(m[1])));
      if (formMode() && !ui.auto && ui.capo !== cp0) { var nc = trName(ui.chord, ui.capo - cp0); if (chordOk(nc)) { ui.chord = nc; } } // A37 実機 QA: 形で ＝ 形はそのまま（鳴る音が動く）・曲のコードに合わせるあいだは伴奏の音のまま
      prefsSave(); host.render(); return true;
    }
    if ((m = /^cmode:(snd|form)$/.exec(v)) && !ui.rec) { ui.cmode = m[1]; prefsSave(); host.render(); return true; } // A37 実機 QA: 切りかえても鳴る音（ui.chord）と録った音符は変えない
    if (v === "dn" || v === "up") { var ac = host.ac(); if (ac) { strumAt(host, v === "dn" ? "down" : "up", evTime(ac, ev), 0.8); } return true; }
    if (v === "rec") { recStart(host); host.render(); return true; }
    if (v === "rplay") { var rp = retPlay(host); ui.msg = rp.ok ? "" : "&#x26A0;&#xFE0F; " + esc(rp.why); host.render(); return true; } // §347 A53
    if (v === "rkeep") { stopHear(host); var rk = retKeep(host); ui.msg = rk.ok ? "" : "&#x26A0;&#xFE0F; " + esc(rk.why) + (rk.why && rk.why.indexOf("曲は変えていません") < 0 ? "（曲は変えていません）" : ""); host.render(); return true; }
    if (v === "stop") { if (ui.rec && ui.rec.state !== "wait") { finish(true); } else { cancel(); } return true; }
    if (v === "cancel") { cancel(); return true; }
    if ((m = /^mode:(new|dub|take|punch)$/.exec(v)) && !ui.rec) { ui.mode = m[1]; ui.conf = ""; ui.msg = ""; host.render(); return true; }
    if ((m = /^prng:(bars|loop)$/.exec(v)) && !ui.rec) { ui.prng = m[1]; host.render(); return true; } // §347 A44
    if ((m = /^proll:([0124])$/.exec(v)) && !ui.rec) { ui.proll = Number(m[1]); host.render(); return true; } // §347 A47
    if ((m = /^poroll:([0124])$/.exec(v)) && !ui.rec) { ui.poroll = Number(m[1]); host.render(); return true; } // §347 A50
    if (v === "loop" && !ui.rec) { ui.loop = !ui.loop; host.render(); return true; }
    if ((m = /^tun:(high|low)$/.exec(v)) && !ui.rec) { ui.lowG = m[1] === "low"; prefsSave(); host.render(); return true; }
    if ((m = /^man:(-?\d+)$/.exec(v)) && !ui.rec) { ui.manual = Math.max(-200, Math.min(200, ui.manual + Number(m[1]))); prefsSave(); host.render(); return true; }
    if ((m = /^re:(-?\d+)$/.exec(v)) && ui.last) { var rr = reoffset(host, ui.last.cid, Number(m[1])); ui.msg = rr.ok ? "ずれを直しました（いまの補正 " + rr.comp + "ms）" : "&#x26A0;&#xFE0F; " + esc(rr.why); host.render(); return true; }
    if (v === "edit" && ui.last) { host.edit(ui.last.cid); return true; }
    if (v === "undo") { stopHear(host); host.undo(); ui.msg = ""; host.render(); return true; }
    if (v === "redo") { stopHear(host); host.redo(); ui.msg = ""; host.render(); return true; }
    // §347 A52: コード進行を録る
    if (v === "ckrec" && !ui.rec && !ui.crec) { var ck0 = crecStart(host); ui.ckOpen = true; ui.ckdone = false; ui.msg = ck0.ok ? "" : "&#x26A0;&#xFE0F; " + esc(ck0.why); host.render(); return true; }
    if (v === "ckredo" && !ui.rec && !ui.crec) { ui.cres = null; var ck1 = crecStart(host); ui.msg = ck1.ok ? "" : "&#x26A0;&#xFE0F; " + esc(ck1.why); host.render(); return true; }
    if (v === "ckstop" && ui.crec) { if (ui.crec.state === "count" || ui.crec.state === "rec") { crecFinish(); } else { crecStop(); } host.render(); return true; }
    if (v === "ckcancel" && ui.crec) { crecStop(); host.render(); return true; }
    if ((m = /^cku:(bar|beat)$/.exec(v)) && !ui.crec) { ui.ckunit = m[1]; if (ui.cres && ui.cres.raw) { var rw0 = ui.cres.raw; ui.cres = crecResult(host.project(), rw0, ui.ckunit); ui.cres.raw = rw0; } ui.ckOpen = true; host.render(); return true; }
    if ((m = /^ckov:(empty|all)$/.exec(v)) && !ui.crec) { ui.cover = m[1]; ui.ckOpen = true; host.render(); return true; }
    if (v === "ckloop" && !ui.crec) { ui.ckloop = !ui.ckloop; ui.ckOpen = true; host.render(); return true; }
    if (v === "ckclip" && !ui.crec) { ui.cclip = !ui.cclip; host.render(); return true; }
    if ((m = /^ckm:(\d+):(-1|1)$/.exec(v)) && ui.cres) { var lst = ui.cres.list, ix = Number(m[1]), gr = ui.cres.grid, gi = -1, q9; for (q9 = 0; q9 < gr.length; q9++) { if (gr[q9].t === (lst[ix] || {}).t) { gi = q9; } } var nt = gi >= 0 ? gr[Math.max(0, Math.min(gr.length - 1, gi + Number(m[2])))].t : null; if (nt !== null && !lst.some(function (z, zi) { return zi !== ix && z.t === nt; })) { lst[ix].t = nt; lst.sort(function (x, y) { return x.t - y.t; }); } stopHear(host); host.render(); return true; }
    if ((m = /^ckx:(\d+)$/.exec(v)) && ui.cres) { ui.cres.list.splice(Number(m[1]), 1); if (!ui.cres.list.length) { ui.cres = null; } stopHear(host); host.render(); return true; }
    if (v === "ckdrop") { ui.cres = null; stopHear(host); host.render(); return true; }
    if (v === "ckhear" && ui.cres && !ui.rec) { var ckh = crecHear(host); ui.msg = ckh.ok ? "" : "&#x26A0;&#xFE0F; " + esc(ckh.why); host.render(); return true; }
    if (v === "ckok" && ui.cres && !ui.rec) { stopHear(host); var cko = crecConfirm(host); ui.ckOpen = true; ui.ckdone = cko.ok; ui.msg = cko.ok ? "&#x1F3BC; " + cko.bars + " 小節のコードを曲に入れました（ついてきた伴奏 " + cko.n + (cko.clip ? "・白玉のクリップも作りました" : "") + "・↶ で戻せます）" : "&#x26A0;&#xFE0F; " + esc(cko.why); host.render(); return true; }
    if (v === "ckgen" && !ui.rec) { ui.gsrc = "song"; ui.genOpen = true; ui.ckdone = false; ui.msg = "🪄 曲のコードからストロークを作れます（⭐ 自分のパターンも選べます）"; host.render(); return true; }
    // §347 A51: テイクの組み合わせ
    if ((m = /^cu:(bar|beat)$/.exec(v)) && !ui.rec) { ui.cunit = m[1]; ui.compOpen = true; host.render(); return true; }
    if ((m = /^cc:(\d+):([A-H])$/.exec(v)) && !ui.rec && ui.comp && ui.comp.sel[Number(m[1])] !== undefined) { ui.comp.sel[Number(m[1])] = m[2]; ui.compOpen = true; stopHear(host); host.render(); return true; }
    if ((m = /^ca:([A-H])$/.exec(v)) && !ui.rec && ui.comp) { ui.comp.sel = ui.comp.sel.map(function () { return m[1]; }); ui.compOpen = true; stopHear(host); host.render(); return true; }
    if (v === "cr" && !ui.rec) { ui.comp = null; ui.compOpen = true; stopHear(host); host.render(); return true; }
    if (v === "chear" && !ui.rec) { var chc = takeCid(host), ch0 = compHear(host, chc); ui.compOpen = true; ui.msg = ch0.ok ? "" : "&#x26A0;&#xFE0F; " + esc(ch0.why); host.render(); return true; }
    if (v === "cok" && !ui.rec) { stopHear(host); var co = compApply(host, takeCid(host)); ui.compOpen = true; ui.comp = null; ui.msg = co.ok ? "&#x1F9E9; 組み合わせを テイク " + co.id + " にしました（元のテイクはそのまま・↶ で戻せます）" : "&#x26A0;&#xFE0F; " + esc(co.why); host.render(); return true; }
    // §347 A55: 1 タップで次へ
    if (v === "nTake" && ui.last && !ui.rec) { stopHear(host); var fN = DM().findClip(host.project(), ui.last.cid); if (fN) { ui.tid = fN.track.id; ui.cid = fN.clip.id; ui.mode = "take"; ui.conf = ""; ui.mo = null; recStart(host); } host.render(); return true; }
    if ((m = /^nPunch:(\d+)$/.exec(v)) && ui.last && !ui.rec) { stopHear(host); var fN2 = DM().findClip(host.project(), ui.last.cid); if (fN2) { ui.tid = fN2.track.id; ui.cid = fN2.clip.id; ui.mode = "punch"; ui.pcid = fN2.clip.id; ui.prng = "bars"; ui.pbar = Number(m[1]); ui.pbars = 1; ui.conf = ""; ui.mo = null; recStart(host); } host.render(); return true; }
    if ((m = /^nQz:(50|100)$/.exec(v)) && ui.last && !ui.rec) { stopHear(host); var nq = qzApply(host, ui.last.cid, { grid: ui.qgrid, amt: Number(m[1]), sel: null }); ui.msg = nq.ok ? "&#x1F3AF; " + m[1] + "% で拍に合わせました（かたまり " + nq.moved + " 個・いちばん大きい移動 " + nq.maxMs + "ms・↶ で戻せます。聞きくらべは「細かく…」）" : "&#x26A0;&#xFE0F; " + esc(nq.why); host.render(); return true; }
    if ((m = /^nInst:(uke|gtr|piano|drum|bass)$/.exec(v)) && !ui.rec) { act(host, "inst:" + m[1]); ui.mode = "new"; ui.tid = ""; ui.cid = ""; ui.last = null; ui.mo = null; ui.conf = ""; ui.msg = IN().icon + " " + IN().label + "を新しいトラックに録ります（🔴 録る・⏪ あとから残すも使えます）"; host.render(); return true; }
    if (v === "nMidi" && !ui.rec && host.midiOut) { var mo = host.midiOut(); ui.mo = mo.ok ? mo : null; ui.msg = mo.ok ? "" : "&#x26A0;&#xFE0F; " + esc(mo.why); host.render(); return true; }
    if (v === "nMidiSave" && ui.mo && host.midiSave) { host.midiSave(function (note) { if (ui.mo) { ui.mo.note = note; } refresh(); }); return true; }
    // §347 A46: 録った直後から次へ（画面を出ないで）
    if (v === "toPunch" && ui.last && !ui.rec) { var fP = DM().findClip(host.project(), ui.last.cid); if (fP) { ui.tid = fP.track.id; ui.cid = fP.clip.id; ui.mode = "punch"; ui.pcid = ""; ui.prng = "bars"; ui.msg = "✂️ 録り直す小節を選んで「🔴 ここだけ録り直す」"; } host.render(); return true; }
    if (v === "toQz" && ui.last && !ui.rec) { var fQ = DM().findClip(host.project(), ui.last.cid); if (fQ && ui.mode !== "new") { ui.tid = fQ.track.id; ui.cid = fQ.clip.id; } ui.qzOpen = true; ui.msg = ""; host.render(); return true; }
    if (v === "toBand" && !ui.rec && host.go) { stopHear(host); host.go("band"); return true; }
    // §347 A45: タイミングの補正
    if ((m = /^qg:(4|8|16|8t)$/.exec(v)) && !ui.rec) { ui.qgrid = m[1]; ui.qzOpen = true; ui.qconf = ""; host.render(); return true; }
    if ((m = /^qa:(25|50|75|100)$/.exec(v)) && !ui.rec) { ui.qamt = Number(m[1]); ui.qzOpen = true; ui.qconf = ""; host.render(); return true; }
    if ((m = /^qh:(qo|qn)$/.exec(v)) && !ui.rec) { var qh = qzHear(host, takeCid(host), m[1]); ui.msg = qh.ok ? "" : "&#x26A0;&#xFE0F; " + esc(qh.why); ui.qzOpen = true; host.render(); return true; }
    if (v === "qapply" && !ui.rec) { stopHear(host); var qa = qzApply(host, takeCid(host), { grid: ui.qgrid, amt: ui.qamt }); ui.qzOpen = true; ui.qconf = ""; ui.msg = qa.ok ? "&#x1F3AF; " + ui.qamt + "% で拍に合わせました（かたまり " + qa.moved + " 個・いちばん大きい移動 " + qa.maxMs + "ms" + (qa.skipped ? "・重なるので動かさない " + qa.skipped + " 個" : "") + (qa.legacy === "dropped" ? "・前の補正の記録は使えないので、いまの音符から補正しました" : "") + "・↶ で戻せます）" : "&#x26A0;&#xFE0F; " + esc(qa.why); host.render(); return true; }
    if (v === "qrm" && !ui.rec) { stopHear(host); var qr = qzRemove(host, takeCid(host)); ui.qzOpen = true; ui.msg = qr.ok ? "補正を外しました（元に戻した音 " + qr.undo.restored + (qr.undo.missing ? "・補正のあとで動かした・消した音 " + qr.undo.missing + " 個はそのまま" : "") + (qr.undo.collide ? "・戻すと同じ高さの音と重なる " + qr.undo.collide + " 個は補正したまま" : "") + "）。↶ で戻せます" : "&#x26A0;&#xFE0F; " + esc(qr.why); host.render(); return true; } // §347 A48: あとで直した音は消さない
    if ((m = /^qs:(all|bars)$/.exec(v)) && !ui.rec) { ui.qsel = m[1]; ui.qzOpen = true; host.render(); return true; }
    // §347 A54: 🌊 ノリを他の楽器へ
    if ((m = /^gvbars:([124])$/.exec(v)) && !ui.rec) { ui.gvBars = Number(m[1]); ui.gvOpen = true; stopHear(host); host.render(); return true; }
    if ((m = /^gvg:(16|8)$/.exec(v)) && !ui.rec) { ui.gvGrid = m[1]; ui.gvOpen = true; stopHear(host); host.render(); return true; }
    if ((m = /^gva:(25|50|75|100)$/.exec(v)) && !ui.rec) { ui.gvAmt = Number(m[1]); ui.gvOpen = true; stopHear(host); host.render(); return true; }
    if (v === "gvt" && !ui.rec) { ui.gvT = !ui.gvT; ui.gvOpen = true; host.render(); return true; }
    if (v === "gvac" && !ui.rec) { ui.gvA = !ui.gvA; ui.gvOpen = true; host.render(); return true; }
    if ((m = /^gvsc:(clip|sec|all)$/.exec(v)) && !ui.rec) { ui.gvScope = m[1]; ui.gvOpen = true; stopHear(host); host.render(); return true; } // §347 A61
    if (v === "gvrep" && !ui.rec) { ui.gvRep = !ui.gvRep; ui.gvOpen = true; stopHear(host); host.render(); return true; }
    if ((m = /^gvh:(bo|bn)$/.exec(v)) && !ui.rec) { var gbh = gvBulkHear(host, m[1]); ui.gvOpen = true; ui.msg = gbh.ok ? "" : "&#x26A0;&#xFE0F; " + esc(gbh.why); host.render(); return true; }
    if (v === "gvbulk" && !ui.rec) { stopHear(host); var gb = gvBulkApply(host); ui.gvOpen = true; ui.msg = gb.ok ? "&#x1F30A; " + gb.n + " クリップにノリを入れました（↶ 1 回で全部もどせます）" : "&#x26A0;&#xFE0F; " + esc(gb.why); host.render(); return true; }
    if ((m = /^gvh:(go|gn)$/.exec(v)) && !ui.rec) { var gh = gvHear(host, m[1]); ui.gvOpen = true; ui.msg = gh.ok ? "" : "&#x26A0;&#xFE0F; " + esc(gh.why); host.render(); return true; }
    if (v === "gvapply" && !ui.rec) { stopHear(host); var ga = gvApply(host); ui.gvOpen = true; ui.msg = ga.ok ? "&#x1F30A; ノリを入れました（動かしたかたまり " + ga.moved + "・強さを変えた音 " + (ga.velN || 0) + (ga.undo && ga.undo.restored ? "・前の補正は外してから" : "") + "・↶ で戻せます）" : "&#x26A0;&#xFE0F; " + esc(ga.why); host.render(); return true; }
    if (v === "gvrm" && !ui.rec && ui.gvCid) { stopHear(host); var gr = qzRemove(host, ui.gvCid, { sel: null }); ui.gvOpen = true; ui.msg = gr.ok ? "ノリ（補正）を外しました（元に戻した音 " + gr.undo.restored + (gr.undo.missing ? "・あとで動かした・消した音 " + gr.undo.missing + " 個はそのまま" : "") + "）。↶ で戻せます" : "&#x26A0;&#xFE0F; " + esc(gr.why); host.render(); return true; }
    // §347 A43: 自分のパターン
    if ((m = /^mybars:([124])$/.exec(v)) && !ui.rec) { ui.myBars = Number(m[1]); ui.myOpen = true; host.render(); return true; }
    if (v === "mypat" && !ui.rec) {
      ui.myOpen = true; var pM = host.project(), fM = DM().findClip(pM, ui.myCid);
      var rM = fM ? myPatExtract(pM, fM.clip, { bar: ui.myBar, bars: ui.myBars, name: ui.myName, inst: instOfTrack(fM.track) }) : { ok: false, why: "元のクリップを選んでください" };
      if (rM.ok) { var sM = myPatSave(rM.pat); if (sM.ok) { ui.gpat = "my:" + rM.pat.id; ui.myName = ""; ui.msg = "&#x2B50; 「" + esc(rM.pat.name) + "」を保存しました（ストローク " + (rM.down + rM.up) + " 回: ダウン " + rM.down + "・アップ " + rM.up + (rM.single ? "・1 本だけ " + rM.single : "") + (rM.known ? "" : "・弦の番号がない（手で直した）ので高さの順で読みました") + "）。🪄 コードからストローク・🎵 パターンで弾く・🎸 バンド伴奏で使えます"; } else { ui.msg = "&#x26A0;&#xFE0F; " + esc(sM.why); } }
      else { ui.msg = "&#x26A0;&#xFE0F; " + esc(rM.why); }
      host.render(); return true;
    }
    if ((m = /^myuse:([A-Za-z0-9_-]+)$/.exec(v)) && !ui.rec && myPatGet(m[1])) { ui.gpat = "my:" + m[1]; ui.genOpen = true; ui.myOpen = true; ui.msg = "&#x2B50; 「" + esc(myPatGet(m[1]).name) + "」を 🪄 コードからストローク・🎵 パターンで弾く のパターンにしました（拍子がちがう小節は、その拍子のふつうのストローク）"; host.render(); return true; }
    if ((m = /^myq:([A-Za-z0-9_-]+)$/.exec(v)) && !ui.rec) { ui.myDel = m[1]; ui.myOpen = true; host.render(); return true; }
    if ((m = /^mydel:([A-Za-z0-9_-]+)$/.exec(v)) && !ui.rec) { if (ui.myDel === m[1]) { myPatDel(m[1]); if (ui.gpat === "my:" + m[1]) { ui.gpat = "folk"; } ui.msg = "自分のパターンを外しました（それで作ったクリップの音符は残ります）"; } ui.myDel = ""; ui.myOpen = true; host.render(); return true; }
    // テイク（えらんでいるクリップ）
    var tc = takeCid(host);
    if ((m = /^th:([A-H])$/.exec(v)) && tc && !ui.rec) { var rh = takeHear(host, tc, m[1]); ui.msg = rh.ok ? "" : "&#x26A0;&#xFE0F; " + esc(rh.why); host.render(); return true; }
    if ((m = /^tu:([A-H])$/.exec(v)) && tc && !ui.rec) { var ru = takeUse(host, tc, m[1]); ui.msg = ru.ok ? (ru.same ? "" : "テイク " + m[1] + " を使っています（テイク " + esc(ru.from) + " も残っています）") : "&#x26A0;&#xFE0F; " + esc(ru.why); ui.conf = ""; host.render(); return true; }
    if ((m = /^tq:([A-H])$/.exec(v)) && tc && !ui.rec) { ui.conf = tc + ":" + m[1]; host.render(); return true; }
    if (v === "tn") { ui.conf = ""; host.render(); return true; }
    if ((m = /^tx:([A-H])$/.exec(v)) && tc && !ui.rec) { if (ui.conf !== tc + ":" + m[1]) { return true; } var rx = takeDel(host, tc, m[1]); ui.conf = ""; ui.msg = rx.ok ? "テイク " + m[1] + " を外しました（↶ で戻せます）" : "&#x26A0;&#xFE0F; " + esc(rx.why); host.render(); return true; }
    return false;
  }
  function takeCid(host) { if (ui.mode === "new") { return ui.last && ui.last.cid ? ui.last.cid : ""; } var c = targetClip(host); return c ? c.id : ""; }
  // 弦の場所の指（ゲームと同じ: 弦の上をタップで 1 本・横切った弦を順に。速いほど強く・右 → 左は少し弱く）
  //   1 回の move で何本も横切ったら、弦ごとの時刻を指の動きの割合で分ける（弦ごとに本当の時刻）
  function padX(pad, ev) { var rc = pad.getBoundingClientRect ? pad.getBoundingClientRect() : null; if (!rc || !(rc.width > 0)) { return null; } return (ev.clientX - rc.left) / rc.width * GW; }
  function crossed(x0, x1) {
    var u = U(), out = [], s, xs = ui.inst === "gtr" ? GTR_X : GX, n = xs.length;
    if (ui.inst !== "gtr" && u && u.crossed) { return u.crossed(x0, x1); }
    if (x1 > x0) { for (s = 0; s < n; s++) { if (x0 < xs[s] && x1 >= xs[s]) { out.push(s); } } }
    else if (x1 < x0) { for (s = n - 1; s >= 0; s--) { if (x0 > xs[s] && x1 <= xs[s]) { out.push(s); } } }
    return out;
  }
  function velOf(speed) { var u = U(); return u && u.velocity ? u.velocity(speed) : Math.max(0.45, Math.min(1, 0.45 + speed / 50)); }
  function padDown(host, id, x, tAudio) {
    var st0 = { lx: x, lt: tAudio }, s;
    for (s = 0; s < IN().n; s++) { if (Math.abs(x - gx(s)) <= 8) { hit(host, s, 0.75, tAudio); st0.lx = gx(s); break; } }
    ui.ptr[id] = st0;
  }
  function padMove(host, id, x, tAudio) {
    var sm = ui.ptr[id];
    if (!sm) { return 0; }
    var cr = crossed(sm.lx, x), k;
    if (tAudio < sm.lt) { tAudio = sm.lt; } /* 同じ指の時刻は戻らない（イベントごとの遅れの差で順が入れかわらないように）*/
    if (cr.length) {
      var frames = Math.max(1, (tAudio - sm.lt) * 60), vel = velOf(Math.abs(x - sm.lx) / frames) * (x < sm.lx ? 0.85 : 1);
      for (k = 0; k < cr.length; k++) { var f = (gx(cr[k]) - sm.lx) / ((x - sm.lx) || 1); hit(host, cr[k], vel, sm.lt + (tAudio - sm.lt) * Math.max(0, Math.min(1, f))); }
    }
    sm.lx = x; sm.lt = tAudio;
    return cr.length;
  }
  function padUp(id) { delete ui.ptr[id]; }

  function bind(root, host) {
    ui.host = host;
    var els = root.querySelectorAll ? root.querySelectorAll("[data-pl]") : [], k;
    for (k = 0; k < els.length; k++) {
      (function (el) { el.onclick = function (ev) { act(host, el.getAttribute("data-pl"), ev); }; })(els[k]);
    }
    var sel = root.querySelector ? root.querySelector(".dpl-trk") : null;
    if (sel) { sel.onchange = function () { if (!ui.rec) { var t = DM().findTrack(host.project(), sel.value); ui.tid = trackOk(t) ? t.id : ""; ui.cid = ""; ui.conf = ""; host.render(); } }; }
    var csel = root.querySelector ? root.querySelector(".dpl-clip") : null;
    if (csel) { csel.onchange = function () { if (!ui.rec) { ui.cid = csel.value; ui.conf = ""; host.render(); } }; }
    bindKeys(root, host);
    var psels = root.querySelectorAll ? root.querySelectorAll(".dpl-gpat, .dpl-ppat") : [], q0;
    for (q0 = 0; q0 < psels.length; q0++) { (function (ps) { ps.onchange = function () { if (patOf(ps.value)[0] === ps.value || (/^my:/.test(ps.value) && myPatGet(ps.value.substring(3)))) { ui.gpat = ps.value; if (/dpl-gpat/.test(ps.className)) { ui.genOpen = true; } host.render(); } }; })(psels[q0]); }
    var gsel = root.querySelector ? root.querySelector(".dpl-gclip") : null;
    if (gsel) { gsel.onchange = function () { if (!ui.rec) { ui.gcid = gsel.value; ui.genOpen = true; host.render(); } }; }
    var mcs = root.querySelector ? root.querySelector(".dpl-mycid") : null, mbs = root.querySelector ? root.querySelector(".dpl-mybar") : null, mnm = root.querySelector ? root.querySelector(".dpl-myname") : null; // §347 A43
    if (mcs) { mcs.onchange = function () { if (!ui.rec) { ui.myCid = mcs.value; ui.myBar = 1; ui.myOpen = true; host.render(); } }; }
    if (mbs) { mbs.onchange = function () { if (!ui.rec) { ui.myBar = Math.max(1, Math.round(Number(mbs.value)) || 1); ui.myOpen = true; host.render(); } }; }
    if (mnm) { mnm.oninput = function () { ui.myName = String(mnm.value || "").substring(0, 30); }; }
    var gvs = root.querySelector ? root.querySelector(".dpl-gvsrc") : null, gvb = root.querySelector ? root.querySelector(".dpl-gvbar") : null, gvc = root.querySelector ? root.querySelector(".dpl-gvcid") : null; // §347 A54
    if (gvs) { gvs.onchange = function () { ui.gvSrc = gvs.value; ui.gvBar = 1; ui.gvOpen = true; stopHear(host); host.render(); }; }
    if (gvb) { gvb.onchange = function () { ui.gvBar = Math.max(1, Math.round(Number(gvb.value)) || 1); ui.gvOpen = true; stopHear(host); host.render(); }; }
    if (gvc) { gvc.onchange = function () { ui.gvCid = gvc.value; ui.gvOpen = true; stopHear(host); host.render(); }; }
    var gvq = root.querySelector ? root.querySelector(".dpl-gvsec") : null; // §347 A61
    if (gvq) { gvq.onchange = function () { ui.gvSec = gvq.value; ui.gvOpen = true; stopHear(host); host.render(); }; }
    var pbs = root.querySelector ? root.querySelector(".dpl-pbar") : null, pns = root.querySelector ? root.querySelector(".dpl-pbars") : null; // §347 A44
    if (pbs) { pbs.onchange = function () { if (!ui.rec) { ui.pbar = Math.max(1, Math.round(Number(pbs.value)) || 1); host.render(); } }; }
    var ckb = root.querySelector ? root.querySelector(".dpl-ckbar") : null, ckn = root.querySelector ? root.querySelector(".dpl-ckbars") : null; // §347 A52
    if (ckb) { ckb.onchange = function () { var n = Math.round(Number(ckb.value)); if (n >= 1 && n <= 256) { ui.ckbar = n; } ui.ckOpen = true; host.render(); }; }
    if (ckn) { ckn.onchange = function () { ui.ckbars = Math.max(1, Math.min(64, Math.round(Number(ckn.value)) || 8)); ui.ckOpen = true; host.render(); }; }
    var qb0 = root.querySelector ? root.querySelector(".dpl-qb0") : null, qb1 = root.querySelector ? root.querySelector(".dpl-qb1") : null; // §347 A48
    if (qb0) { qb0.onchange = function () { ui.qb0 = Math.round(Number(qb0.value)) || 1; if (ui.qb1 < ui.qb0) { ui.qb1 = ui.qb0; } ui.qzOpen = true; host.render(); }; }
    if (qb1) { qb1.onchange = function () { ui.qb1 = Math.round(Number(qb1.value)) || 1; if (ui.qb1 < ui.qb0) { ui.qb0 = ui.qb1; } ui.qzOpen = true; host.render(); }; }
    if (pns) { pns.onchange = function () { if (!ui.rec) { ui.pbars = Math.max(1, Math.round(Number(pns.value)) || 1); host.render(); } }; }
    var pad = root.querySelector ? root.querySelector(".dpl-pad") : null;
    if (pad && pad.addEventListener) {
      var down = function (ev) {
        if (ev.cancelable) { ev.preventDefault(); }
        var ac = host.ac(), x = padX(pad, ev);
        if (!ac || x === null) { return; }
        try { if (pad.setPointerCapture && ev.pointerId !== undefined) { pad.setPointerCapture(ev.pointerId); } } catch (e) {}
        padDown(host, ev.pointerId === undefined ? "m" : ev.pointerId, x, evTime(ac, ev));
      };
      var move = function (ev) {
        var id = ev.pointerId === undefined ? "m" : ev.pointerId;
        if (!ui.ptr[id]) { return; }
        if (ev.cancelable) { ev.preventDefault(); }
        var ac = host.ac(), x = padX(pad, ev);
        if (!ac || x === null) { return; }
        padMove(host, id, x, evTime(ac, ev));
      };
      var up = function (ev) { padUp(ev.pointerId === undefined ? "m" : ev.pointerId); };
      pad.addEventListener("pointerdown", down);
      pad.addEventListener("pointermove", move);
      pad.addEventListener("pointerup", up);
      pad.addEventListener("pointercancel", up);
      pad.addEventListener("contextmenu", function (ev) { if (ev.preventDefault) { ev.preventDefault(); } });
    }
  }
  // §346 A40: 鍵盤・ベースのボタン・ドラムのパッド・ピアノの和音のボタン（指ごと・押しているあいだ）
  var docBound = false;
  function bindKeys(root, host) {
    if (!root.querySelectorAll) { return; }
    function pid(ev) { return "k" + (ev.pointerId === undefined ? "m" : ev.pointerId); }
    function tOf(ev) { var ac = host.ac(); return ac ? evTime(ac, ev) : 0; }
    var ks = root.querySelectorAll("[data-k]"), ds = root.querySelectorAll("[data-dr]"), cs = !strKind() && ui.inst === "piano" ? root.querySelectorAll(".dpl-ch") : [], k;
    // 一括検証 B: 弦の楽器で「パターンで弾く」の録音中は、コードを指が触れた時に変える（はなした時の click では先読みに間に合わない）。それ以外は A35 と同じ click
    var cps = strKind() && ui.rec && ui.pplay ? root.querySelectorAll(".dpl-ch") : [];
    for (k = 0; k < cps.length; k++) {
      (function (el) {
        var nm = (el.getAttribute("data-pl") || "").replace(/^ch:/, "");
        if (!el.addEventListener) { return; }
        el.addEventListener("pointerdown", function (ev) { if (!chordOk(nm) || !(ui.auto || ui.chord !== nm)) { return; } ui.auto = false; setChord(root, nm); patRetake(host, tOf(ev)); });
      })(cps[k]);
    }
    for (k = 0; k < ks.length; k++) {
      (function (el) {
        if (!el.addEventListener) { return; }
        el.addEventListener("pointerdown", function (ev) { if (ev.cancelable) { ev.preventDefault(); } try { if (el.setPointerCapture && ev.pointerId !== undefined) { el.setPointerCapture(ev.pointerId); } } catch (e) {} keyOn(host, pid(ev), keyOf(host, el.getAttribute("data-k")), velAt(el, ev, false), tOf(ev)); });
        var up = function (ev) { keyOff(host, pid(ev), tOf(ev)); };
        el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
        el.addEventListener("contextmenu", function (ev) { if (ev.preventDefault) { ev.preventDefault(); } });
      })(ks[k]);
    }
    for (k = 0; k < ds.length; k++) {
      (function (el) {
        if (!el.addEventListener) { return; }
        el.addEventListener("pointerdown", function (ev) { if (ev.cancelable) { ev.preventDefault(); } drumHit(host, Number(el.getAttribute("data-dr")), velAt(el, ev, true), tOf(ev)); });
        el.addEventListener("contextmenu", function (ev) { if (ev.preventDefault) { ev.preventDefault(); } });
      })(ds[k]);
    }
    for (k = 0; k < cs.length; k++) {
      (function (el) {
        var nm = (el.getAttribute("data-pl") || "").replace(/^ch:/, "");
        el.onclick = null; // 画面を作りなおさない（押している指の音が止まらなくならないように）
        if (!el.addEventListener) { return; }
        el.addEventListener("pointerdown", function (ev) { if (ev.cancelable) { ev.preventDefault(); } if (!chordOk(nm)) { return; } ui.auto = false; setChord(root, nm); chordOn(host, "c" + pid(ev), nm, velAt(el, ev, false), tOf(ev)); });
        var up = function (ev) { chordOff(host, "c" + pid(ev), tOf(ev)); };
        el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
      })(cs[k]);
    }
    // 画面を作りなおしたあとに指をはなしても、音が残らないように（ページ全体で 1 回だけ）
    if (!docBound && window.document && window.document.addEventListener) {
      docBound = true;
      var gup = function (ev) { var h0 = ui.host; if (!h0) { return; } var id = "k" + (ev.pointerId === undefined ? "m" : ev.pointerId), ac = h0.ac(), t = ac ? ac.currentTime : 0; keyOff(h0, id, t); chordOff(h0, "c" + id, t); };
      window.document.addEventListener("pointerup", gup); window.document.addEventListener("pointercancel", gup);
      // 一括検証 C: アプリの切りかえ・画面を消した（指をはなした知らせが来ないことがある）→ 押している音をはなす
      var hide = function () { var h1 = ui.host; if (!h1) { return; } var ac1 = h1.ac(); releaseHeld(h1, ac1 ? ac1.currentTime : 0); ui.ptr = {}; retBreak(h1); }; // §347 A53: そこで区切る
      window.document.addEventListener("visibilitychange", function () { if (window.document.hidden) { hide(); } });
      if (window.addEventListener) { window.addEventListener("pagehide", hide); }
    }
  }
  // DAW の画面を離れる・曲を切りかえる（録っていたらやめる・曲は変えない）
  function leave() { if (ui.crec) { crecStop(); } if (ui.rec) { cancel(); } stopHear(ui.host); var hl = ui.held, k, ac = ui.host ? ui.host.ac() : null; ui.held = {}; for (k in hl) { if (hl.hasOwnProperty(k)) { relNote(ui.host, hl[k], ac ? ac.currentTime : 0); } } if (ui.host) { susSet(ui.host, false, ac ? ac.currentTime : 0); } ui.ptr = {}; ui.conf = ""; return true; }

  window.UGDawPlay = {
    VERSION: 2, GAP: GAP, RING: RING, BARS: BARS, MAX_BARS: MAX_BARS, MAX_EV: MAX_EV, EARLY: EARLY, PREF_KEY: PREF_KEY,
    MAX_TAKES: MAX_TAKES, TAKE_MAX_BYTES: TAKE_MAX_BYTES, MAX_PASS: MAX_PASS, MON_AHEAD: MON_AHEAD, MON_LOOK: MON_LOOK, LATE_OK: LATE_OK, patRetake: patRetake, releaseHeld: releaseHeld,
    openOf: openOf, midiOf: midiOf, shapeOf: shapeOf, strum: strum, pluck: pluck,
    takeNew: takeNew, takeHit: takeHit, build: build, sigOf: sigOf, perfOf: perfOf, perfState: perfState, perfMake: perfMake, perfMake2: perfMake2,
    merge: merge, passesOf: passesOf, mtValid: mtValid, takesOf: takesOf, addTake: addTake, selectTake: selectTake, removeTake: removeTake, takeRoomWhy: takeRoomWhy, clipWhy: clipWhy,
    takeUse: takeUse, takeDel: takeDel, takeHear: takeHear, stopHear: stopHear, plan: plan,
    open: open, html: html, bind: bind, head: head, leave: leave, act: act, tick: tick, finish: finish, cancel: cancel, reoffset: reoffset,
    hit: hit, strumAt: strumAt, padDown: padDown, padMove: padMove, padUp: padUp, relSec: relSec, songChordAt: songChordAt, songChordList: songChordList,
    ui: function () { return ui; }, busy: function () { return ui.rec ? ui.rec.tok : null; }, rec: function () { return ui.rec; },
    setChord: function (nm) { if (!chordOk(nm)) { return false; } ui.chord = nm; ui.auto = false; return true; },
    chordSegs: chordSegs, songSegs: songSegs, strokesIn: strokesIn, genRaw: genRaw, strumMake: strumMake, GEN_RING: GEN_RING, isComp: isComp, myPats: myPats, myPatGet: myPatGet, myPatSave: myPatSave, myPatDel: myPatDel, myPatFits: myPatFits, myPatClean: myPatClean, myPatExtract: myPatExtract, myStrokes: myStrokes, myHits: myHits, MYPAT_KEY: MYPAT_KEY, punchRange: punchRange, punchMerge: punchMerge, crecStart: crecStart, crecTick: crecTick, crecPress: crecPress, crecFinish: crecFinish, crecStop: crecStop, crecResult: crecResult, crecEdits: crecEdits, crecConfirm: crecConfirm, crecHear: crecHear, crecKey: crecKey, compCols: compCols, compBuild: compBuild, compApply: compApply, compHear: compHear, compSel: compSel, takeData: takeData, noteGroups: noteGroups, prerollOf: prerollOf, postrollOf: postrollOf, punchShadow: punchShadow, PREROLLS: PREROLLS, finishPunch: finishPunch, MODES: MODES, qzCompute: qzCompute, qzUndoCompute: qzUndoCompute, qzWrite: qzWrite, qzKind: qzKind, qzWhy: qzWhy, qzPlan: qzPlan, qzApply: qzApply, qzRemove: qzRemove, qzHear: qzHear, qzOf: qzOf, qzStep: qzStep, QZ_GRIDS: QZ_GRIDS, QZ_AMTS: QZ_AMTS, QZ_KIND: QZ_KIND, genPlan: genPlan, genPlace: genPlace, PATS: PATS, patsFor: patsFor, patOf: patOf, arpStrings: arpStrings, strokeHits: strokeHits,
    gvMake: gvMake, gvFromClip: gvFromClip, gvFromPat: gvFromPat, gvSlot: gvSlot, gvSwingOf: gvSwingOf, takeWhy: takeWhy, takeFromClip: takeFromClip, gvBulkPlan: gvBulkPlan, gvBulkApply: gvBulkApply, gvBulkHear: gvBulkHear, gvWrite: gvWrite, gvSrcs: gvSrcs, gvTargets: gvTargets, gvPlan: gvPlan, gvApply: gvApply, gvHear: gvHear, gvTemplate: gvTemplate,
    nextHtml: nextHtml,
    retPush: retPush, retPhrase: retPhrase, retPlan: retPlan, retKeep: retKeep, retBreak: retBreak, retCount: retCount, retPlay: retPlay, retReset: retReset, RET_SEC: RET_SEC, RET_EV: RET_EV, RET_BARS: RET_BARS, RET_GAP: RET_GAP,
    buildKeys: buildKeys, buildFor: buildFor, keyOn: keyOn, keyOff: keyOff, drumHit: drumHit, chordOn: chordOn, chordOff: chordOff, susSet: susSet, pianoVoice: pianoVoice, bassTone: bassTone, chordIv: chordIv, drumPads: drumPads, QGRID: QGRID,
    INST: INST, GTR_OPEN: GTR_OPEN, CAPO_MAX: CAPO_MAX, FORM_OPEN: FORM_OPEN, chordBtns: chordBtns, formOf: formOf, capoInfo: capoInfo, gtrShapeOf: gtrShapeOf, gtrStrum: gtrStrum, gtrMidi: gtrMidi, gtrQ: gtrQ, instOfTrack: instOfTrack
  };
})();
