// arcade-daw-band.js — §347 A41 🎸 バンド伴奏（曲のコードから何本も作る）・A42 セクション別アレンジ
// 仕組み（GAME_DESIGN §347）: ベース・ドラム・ピアノは 🎄（arcade-daw-xmas.js）の genPart、ギター・ウクレレは 🪕（arcade-daw-play.js）の strumMake を使う。
// 新しいパターンは作らない。作ったクリップには ext.band の印（＋ ベース・ドラム・ピアノは ext.xgen・ギター・ウクレレは ext.perf）をつける。
// 自分のメロディ・録音・テンプレートの伴奏・手で直したクリップは変えない。ES5。
(function () {
  "use strict";
  function DM() { return window.UGDawModel; }
  function X() { return window.UGXmas || null; }
  function PL() { return window.UGDawPlay || null; }
  function esc(s) { return String(s === undefined || s === null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function copy(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  function isArr(a) { return Object.prototype.toString.call(a) === "[object Array]"; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function clampN(v, lo, hi, d) { var n = Number(v); if (!isFinite(n)) { return d; } return n < lo ? lo : (n > hi ? hi : n); }

  var MAXB = 256, BLOCK_MAX = 64, CHUNK = 8, HEAR_BARS = 8;
  // 楽器（並び ＝ トラックを作る順）。kind: xm ＝ 🎄 の genPart・strum ＝ 🪕 の strumMake
  var PARTS = [
    { id: "drums", name: "ドラム", icon: "&#x1F941;", snd: "@drum", kind: "xm", cat: "drum", track: "ドラム（バンド）" },
    { id: "bass", name: "ベース", icon: "&#x1F50A;", snd: "xm-fingerbass", kind: "xm", cat: "bass", track: "ベース（バンド）" },
    { id: "piano", name: "ピアノ", icon: "&#x1F3B9;", snd: "xm-warmpiano", kind: "xm", cat: "keys", track: "ピアノ（バンド）" },
    { id: "gtr", name: "ギター", icon: "&#x1F3B8;", snd: "xm-steel", kind: "strum", inst: "gtr", track: "ギター（バンド）" },
    { id: "uke", name: "ウクレレ", icon: "&#x1FA95;", snd: "xm-uke", kind: "strum", inst: "uke", track: "ウクレレ（バンド）" },
    // §349 A65: 足した楽器（はじめは OFF）。音符は 🎄 の既存パターン
    { id: "str", name: "ストリングス", icon: "&#x1F3BB;", snd: "xm-strings", kind: "xm", cat: "str", track: "ストリングス（バンド）", x: true, pats: ["stringsLong", "stringsHalf", "counterLine", "pizz"] },
    { id: "harp", name: "ハープ", icon: "&#x1FA89;", snd: "xm-harp", kind: "xm", cat: "str", track: "ハープ（バンド）", x: true, pats: ["harpArp", "harpFlow", "lullabyArp"] },
    { id: "bell", name: "ベル", icon: "&#x1F514;", snd: "xm-glock", kind: "xm", cat: "bell", track: "ベル（バンド）", x: true, pats: ["bellObb", "bellPing", "bellPeal"] },
    { id: "pad", name: "パッド・ホルン", icon: "&#x1F4EF;", snd: "xm-winterpad", kind: "xm", cat: "str", track: "パッド（バンド）", x: true, pats: ["padSwell", "hornPad", "organHold", "drone"] }
  ];
  // ピアノに出す 🎄 の鍵盤のパターン（ギター風のものは出さない）
  var KEYS_OK = ["popPiano8", "arpPiano", "balladPiano", "pianoBlock", "waltzPiano", "sixEightPiano", "jazzComp", "jazzWaltzComp", "neoSoul", "organChop"];
  // はじめのパターン（拍子ごと）。xm ＝ 🎄 の拍子の名前（12/8 は 6/8 を 2 小節ぶん）・strum ＝ A39 の拍子の種類（4・3・c）
  var DEF = {
    drums: { "4/4": "pop8", "3/4": "waltzDrums", "6/8": "drums68" },
    bass: { "4/4": "bassRoot5", "3/4": "waltzBass", "6/8": "bassRoot5" },
    piano: { "4/4": "popPiano8", "3/4": "waltzPiano", "6/8": "sixEightPiano" },
    gtr: { "4": "pop8", "3": "waltz", "c": "cfolk" },
    uke: { "4": "folk", "3": "waltz", "c": "cfolk" },
    str: { "4/4": "stringsLong", "3/4": "stringsLong", "6/8": "stringsLong" }, harp: { "4/4": "harpArp", "3/4": "harpArp", "6/8": "harpFlow" },
    bell: { "4/4": "bellObb", "3/4": "bellObb", "6/8": "bellObb" }, pad: { "4/4": "padSwell", "3/4": "padSwell", "6/8": "padSwell" }
  };
  var DENS = ["すくない", "ふつう", "多い"], SVS = [[0.85, "弱く"], [1, "そのまま"], [1.15, "強く"]];
  // §347 A42: おすすめの起伏（セクションの型 → 楽器ごとの [密度（−1 ＝ なし）, 強さ, パターン]）
  var REC = {
    intro: { drums: [0, 0.85], bass: [0, 0.9], piano: [1], gtr: [-1], uke: [-1] },
    A: { drums: [0, 0.85], bass: [1], piano: [-1], gtr: [-1], uke: [0] },
    B: { drums: [1], bass: [1], piano: [1, 1, "arpPiano"], gtr: [-1], uke: [1] },
    chorus: { drums: [2, 1.15], bass: [1, 1.1], piano: [1], gtr: [1, 1.1], uke: [1] },
    last: { drums: [2, 1.2], bass: [2, 1.1], piano: [2], gtr: [2, 1.15], uke: [2] },
    inter: { drums: [1], bass: [1], piano: [1], gtr: [0], uke: [0] },
    solo: { drums: [1], bass: [1], piano: [1], gtr: [-1], uke: [-1] },
    bridge: { drums: [0, 0.9], bass: [1], piano: [1, 1, "arpPiano"], gtr: [-1], uke: [-1] },
    outro: { drums: [0, 0.85], bass: [0], piano: [1], gtr: [0], uke: [0] },
    drop: { drums: [2, 1.1], bass: [2], piano: [-1], gtr: [-1], uke: [-1] }
  };
  function part(id) { var i; for (i = 0; i < PARTS.length; i++) { if (PARTS[i].id === id) { return PARTS[i]; } } return null; }

  // ---------- 設定（曲に覚える p.ext.band）----------
  function defCfg() { var c = { v: 1, parts: { drums: { on: true, pat: "", dens: 1 }, bass: { on: true, pat: "", dens: 1 }, piano: { on: true, pat: "", dens: 1 }, gtr: { on: true, pat: "", dens: 1 }, uke: { on: false, pat: "", dens: 1 } }, secs: {}, fill: true, seed: 1 }; PARTS.forEach(function (P) { if (P.x) { c.parts[P.id] = { on: false, pat: "", dens: 1 }; } }); return c; }
  // §349 A65: おまかせ編曲の規則（楽器ごと・セクションごと）。小さな JSON だけ（決まったキー・数・文字）
  var AR_KEYS = { st: "s", cx: "n", role: "s", col: "n", rs: "n", gap: "n", kb: "n", ap: "s", gp: "n", br: "n", end: "n", rg: "s", mr: "a", tw: "n", lg: "n", ml: "n", mt: "s", rp: "n", mx: "n" }; // §353 A69: ml・mt・rp ＝ 歌メロ連動・§354 A70: mx ＝ 🎶 仕上げ
  function cleanAr(o) {
    if (!o || typeof o !== "object") { return null; }
    var out = {}, k, n = 0;
    for (k in AR_KEYS) {
      if (!AR_KEYS.hasOwnProperty(k) || o[k] === undefined || o[k] === null) { continue; }
      var v = o[k], ty = AR_KEYS[k];
      if (ty === "n" && typeof v === "number" && isFinite(v)) { out[k] = Math.round(v * 1000) / 1000; n++; }
      else if (ty === "s" && typeof v === "string" && v.length <= 20) { out[k] = v; n++; }
      else if (ty === "a" && isArr(v) && v.length === 2 && v.every(function (z) { return typeof z === "number" && isFinite(z); })) { out[k] = [Math.round(v[0]), Math.round(v[1])]; n++; }
    }
    return n ? out : null;
  }
  function cleanLink(o) { if (!o || typeof o !== "object") { return null; } if (o.off) { return { off: true }; } var k = o.kinds || {}; return { kinds: { drum: !!k.drum, bass: !!k.bass, chord: !!k.chord, acc: !!k.acc }, dens: Math.round(clampN(o.dens, 1, 3, 1)), str: Math.round(clampN(o.str, 1, 3, 2)), seed: Math.max(1, Math.round(clampN(o.seed, 1, 99999, 1))) }; }
  function patStr(v) { return typeof v === "string" && v.length <= 40 ? v : ""; }
  function cleanCfg(o) {
    var c = defCfg(), k, j;
    if (!o || typeof o !== "object") { return c; }
    if (o.parts && typeof o.parts === "object") {
      for (k = 0; k < PARTS.length; k++) {
        var id = PARTS[k].id, s = o.parts[id];
        if (s && typeof s === "object") { c.parts[id] = { on: !!s.on, pat: patStr(s.pat), dens: Math.round(clampN(s.dens, 0, 2, 1)) }; if (typeof s.snd === "string" && /^xm-[a-z0-9]{1,24}$/.test(s.snd)) { c.parts[id].snd = s.snd; } }
      }
    }
    if (o.secs && typeof o.secs === "object") {
      for (k in o.secs) {
        if (!o.secs.hasOwnProperty(k) || typeof k !== "string" || k.length > 40) { continue; }
        var sc = o.secs[k], out = { sv: clampN(sc && sc.sv, 0.5, 1.5, 1), p: {} };
        if (!sc || typeof sc !== "object") { continue; }
        for (j = 0; j < PARTS.length; j++) {
          var q = sc.p && sc.p[PARTS[j].id];
          if (!q || typeof q !== "object") { continue; }
          var d = q.d === undefined || q.d === null ? null : Math.round(clampN(q.d, -1, 2, 1)), w = { d: d, pat: patStr(q.pat), sv: q.sv === undefined || q.sv === null ? null : clampN(q.sv, 0.5, 1.5, 1) }, wx = cleanAr(q.x);
          if (wx) { w.x = wx; } // §349 A67: セクションの規則（ブレイク・音域など）
          if (w.d !== null || w.pat || w.sv !== null || w.x) { out.p[PARTS[j].id] = w; }
        }
        if (out.sv !== 1 || Object.keys(out.p).length) { c.secs[k] = out; }
      }
    }
    c.fill = o.fill === undefined ? true : !!o.fill;
    c.seed = Math.max(1, Math.round(clampN(o.seed, 1, 99999, 1)));
    if (o.ar && typeof o.ar === "object") { for (k = 0; k < PARTS.length; k++) { var ax = cleanAr(o.ar[PARTS[k].id]); if (ax) { (c.ar = c.ar || {})[PARTS[k].id] = ax; } } } // §349 A65
    if (o.links && typeof o.links === "object") { for (k in o.links) { if (o.links.hasOwnProperty(k) && typeof k === "string" && k.length <= 40) { var lx = cleanLink(o.links[k]); if (lx) { (c.links = c.links || {})[k] = lx; } } } } // §349 A67
    if (o.arr && typeof o.arr === "object" && window.UGArr) { c.arr = window.UGArr.cleanSet(o.arr); } // §349 A65: おまかせの選択
    return c;
  }
  // そのブロック（セクション）での楽器の設定 → { on, dens, pat, sv }
  function eff(cfg, pid, secId) {
    var b = cfg.parts[pid], sc = secId && cfg.secs[secId] ? cfg.secs[secId] : null, q = sc && sc.p[pid] ? sc.p[pid] : null;
    if (!b || !b.on) { return { on: false }; }
    if (q && q.d === -1) { return { on: false, sec: true }; }
    var ar = cfg.ar && cfg.ar[pid] ? copy(cfg.ar[pid]) : null, k; // §349 A65〜A67: 規則（全体 ＋ セクション）
    if (q && q.x) { ar = ar || {}; for (k in q.x) { if (q.x.hasOwnProperty(k)) { ar[k] = q.x[k]; } } }
    return { on: true, dens: q && q.d !== null && q.d >= 0 ? q.d : b.dens, pat: q && q.pat ? q.pat : b.pat, sv: r3((q && q.sv !== null ? q.sv : 1) * (sc ? sc.sv : 1)), ar: ar };
  }

  // ---------- 曲のコード・範囲・ブロック ----------
  function chordInfo(p) {
    var XX = X(), sk = XX.songKey(p), sc = XX.songChords(p), ks = Object.keys(sc).map(Number).sort(function (a, b) { return a - b; });
    return { key: sk.key, kmode: sk.kmode, map: sc, bars: ks };
  }
  // 範囲 rng = { kind: "all" | "secs" | "bars", secs: [id], bar（1 から）, bars } → { ok, why, ivs: [{ b0, b1（含まない）}] }
  function rangeOf(p, rng) {
    var M = DM(), ci = chordInfo(p), ivs = [], i;
    if (ci.key === null) { return { ok: false, why: "曲のキーがありません。🎄 の「🎼 コード」でキーとコードを決めてください" }; }
    if (!ci.bars.length) { return { ok: false, why: "曲のコード（🎼）がありません。🎄 の「🎼 コード」でコードを入れるか、「伴奏から読みとる」を使ってください" }; }
    rng = rng || { kind: "all" };
    if (rng.kind === "secs") {
      var L = M.sectionsOf(p), want = isArr(rng.secs) ? rng.secs : [];
      for (i = 0; i < L.length; i++) { if (want.indexOf(L[i].id) >= 0) { ivs.push({ b0: M.tickToBar(p, L[i].tick).bar - 1, b1: M.tickToBar(p, L[i].tick + L[i].len).bar - 1 }); } }
      if (!ivs.length) { return { ok: false, why: "セクションを選んでください" }; }
    } else if (rng.kind === "bars") {
      var b0 = Math.round(Number(rng.bar)) - 1, n = Math.round(Number(rng.bars));
      if (!(b0 >= 0) || !(n >= 1) || b0 + n > MAXB) { return { ok: false, why: "小節は 1〜" + MAXB + " の中で選んでください" }; }
      ivs.push({ b0: b0, b1: b0 + n });
    } else { ivs.push({ b0: ci.bars[0], b1: ci.bars[ci.bars.length - 1] + 1 }); }
    ivs = ivs.filter(function (v) { return v.b1 > v.b0; }).sort(function (a, b) { return a.b0 - b.b0; });
    var out = []; // 重なる・となりあう範囲はまとめる
    for (i = 0; i < ivs.length; i++) { var l = out[out.length - 1]; if (l && ivs[i].b0 <= l.b1) { l.b1 = Math.max(l.b1, ivs[i].b1); } else { out.push({ b0: ivs[i].b0, b1: Math.min(MAXB, ivs[i].b1) }); } }
    return { ok: true, ivs: out };
  }
  // 小節のコード（無い小節は前の小節のコードをのばす・頭なら次のコード）
  function chordAt(map, bars, bar) {
    if (map[bar]) { return map[bar]; }
    var i, best = null;
    for (i = 0; i < bars.length; i++) { if (bars[i] <= bar) { best = bars[i]; } }
    if (best === null) { for (i = 0; i < bars.length; i++) { if (bars[i] > bar) { best = bars[i]; break; } } }
    return best === null ? "I" : map[best];
  }
  function secBars(p, s) { var M = DM(); return { b0: M.tickToBar(p, s.tick).bar - 1, b1: M.tickToBar(p, s.tick + s.len).bar - 1 }; }
  // 範囲 → ブロック（セクション・拍子の変わり目・64 小節〔12/8 は 32〕・セクションの無い所は 8 小節ごと）
  function blocksOf(p, ivs, cmap) {
    var M = DM(), XX = X(), L = M.sectionsOf(p).map(function (s) { var sb = secBars(p, s); return { s: s, b0: sb.b0, b1: sb.b1 }; }), ci = chordInfo(p), map = cmap || ci.map, ks = cmap ? Object.keys(cmap).map(Number).sort(function (a, b) { return a - b; }) : ci.bars, out = [], i, bar;
    function secAt(b) { var j; for (j = 0; j < L.length; j++) { if (L[j].b0 <= b && b < L[j].b1) { return L[j]; } } return null; }
    for (i = 0; i < ivs.length; i++) {
      var cur = null;
      for (bar = ivs[i].b0; bar < ivs[i].b1; bar++) {
        var se = secAt(bar), m = M.meterAt(p, M.barToTick(p, bar)), key = (se ? "s:" + se.s.id : "c:" + Math.floor(bar / CHUNK)) + "|" + m.num + "/" + m.den, max = m.num === 12 && m.den === 8 ? BLOCK_MAX / 2 : BLOCK_MAX;
        if (!cur || cur.key !== key || cur.bars >= max) { cur = { key: key, b0: bar, bars: 0, meter: { num: m.num, den: m.den }, sec: se ? se.s : null, secEnd: se ? se.b1 : -1, type: se ? XX.secTypeOfName(se.s.name) : "A", chords: [] }; out.push(cur); }
        cur.bars++; cur.chords.push(chordAt(map, ks, bar));
      }
    }
    for (i = 0; i < out.length; i++) {
      var b = out[i];
      b.a = M.barToTick(p, b.b0); b.b = M.barToTick(p, b.b0 + b.bars); b.id = b.sec ? b.sec.id : "";
      b.end = b.type === "outro" && b.b0 + b.bars === b.secEnd;
      b.label = (b.sec ? b.sec.name : "小節") + "（" + (b.b0 + 1) + "〜" + (b.b0 + b.bars) + "）";
    }
    return out;
  }
  function meterCls(m) { var P = PL(); return P && P.isComp && P.isComp(m) ? "c" : (m.num === 3 && m.den === 4 ? "3" : "4"); }
  // パターンをブロックの拍子で決める → { ok, why, pat, sub（替えた）, name, my }
  function resolvePat(P, pat, m) {
    var XX = X(), PP = PL();
    if (P.kind === "xm") {
      var mk = m.num + "/" + m.den, mk2 = mk === "12/8" ? "6/8" : mk, d = DEF[P.id][mk2];
      if (!d) { return { ok: false, why: mk + " の" + P.name + "のパターンがありません（4/4・3/4・6/8・12/8 で使えます）" }; }
      var Q = pat ? XX.pat(pat) : null, okQ = !!(Q && Q.m.indexOf(mk2) >= 0 && (P.pats ? P.pats.indexOf(pat) >= 0 : Q.cat === P.cat) && (P.id !== "piano" || KEYS_OK.indexOf(pat) >= 0));
      var id = okQ ? pat : d;
      return { ok: true, pat: id, sub: !!pat && !okQ, name: XX.pat(id).name };
    }
    var cls = meterCls(m);
    if (pat && pat.indexOf("my:") === 0 && PP.myPatGet) { // §347 A43: 自分のパターン
      var my = PP.myPatGet ? PP.myPatGet(pat.substring(3)) : null;
      if (my && PP.myPatFits(my, m)) { return { ok: true, pat: pat, sub: false, name: "⭐ " + my.name, my: my }; }
    }
    var row = null, i;
    for (i = 0; pat && i < PP.PATS.length; i++) { if (PP.PATS[i][0] === pat) { row = PP.PATS[i]; } }
    var okR = !!(row && (row[3] === "any" || row[3] === cls)), pid = okR ? pat : DEF[P.id][cls];
    return { ok: true, pat: pid, sub: !!pat && !okR, name: PP.patOf(pid)[1] };
  }

  // ---------- クリップの状態 ----------
  // "gen" 作ったまま・"edited" 手で直した（または確かめられない）・"none" バンドで作ったものでない
  function isBand(c) { return !!(c && c.ext && c.ext.band && typeof c.ext.band === "object" && c.ext.band.v === 1); }
  function isStrum(c) { return isBand(c) && c.ext.band.kind === "strum"; }
  function clipState(c) {
    if (!isBand(c) || c.type !== "midi" || c.ext.mtakes !== undefined || c.offset || c.loop) { return "none"; }
    if (c.ext.band.kind === "strum") { // §347 A57: ノリの層（band.gvx）の指紋と同じ ＝ ノリつき。作ったまま ＝ 演奏の情報が合っていて、補正の記録が無い（🎯 で補正したものは手直しとして守る）
      var gx = c.ext.band.gvx; if (gx && gx.gh && gx.gh === X().notesHash(c.notes)) { return "groove"; }
      return PL().perfState(c) === "ok" && !PL().qzOf(c) ? "gen" : "edited";
    }
    var s = X().clipState(c);
    return s === "gen" || s === "groove" ? s : "edited"; // §347 A56: "groove" ＝ 🌊 のノリつき（作ったまま）
  }
  var STATE_LBL = { gen: "作ったまま", groove: "ノリつき（作ったまま）", edited: "手で直した", none: "バンドで作ったものでない" };
  function bandTrack(p, pid) { var i; for (i = 0; i < p.tracks.length; i++) { var t = p.tracks[i]; if (t.ext && t.ext.band === pid && t.kind === "midi") { return t; } } return null; }
  function makeBandTrack(p, P, snd) { var t = X().makeTrack(p, snd || P.snd, P.track); if (t) { t.ext.band = P.id; } return t; }
  function trackSnd(t) { return (t.ext && t.ext.xm) || (t.instrument && t.instrument.ext && t.instrument.ext.preset) || ""; }

  // ---------- 作る ----------
  function seedOf(cfg, P, blk) { var i = PARTS.indexOf(P); return ((cfg.seed * 1000 + i * 37 + blk.b0 * 7) % 99991) + 1; }
  function segsOf(p, blk) {
    var M = DM(), XX = X(), out = [], i;
    for (i = 0; i < blk.bars; i++) {
      var nm = XX.chordName(p, blk.chords[i]), a = M.barToTick(p, blk.b0 + i), b = M.barToTick(p, blk.b0 + i + 1), l = out[out.length - 1];
      if (l && l.name === nm && l.b === a) { l.b = b; } else { out.push({ a: a, b: b, name: nm }); }
    }
    return out;
  }
  function genXm(p, blk, P, e, rs, seed, snd, ar) {
    var XX = X(), ci = chordInfo(p), chs = blk.chords.slice(), bars = blk.bars, met = blk.meter, gv = XX.songGroove(p);
    if (met.num === 12 && met.den === 8) { chs = []; blk.chords.forEach(function (c0) { chs.push(c0, c0); }); bars = blk.bars * 2; met = { num: 6, den: 8 }; } // A9-2 と同じ: 6/8 のパターン 2 小節ぶん
    var r = XX.genPart({ pat: rs.pat, dens: e.dens, range: ar && ar.rg ? ar.rg : "mid", key: ci.key, kmode: ci.kmode, chords: chs, bars: bars, meter: met, type: blk.type, seed: seed, snd: snd, sv: e.sv, nofill: false, end: blk.end, gv: met.den === 4 ? gv : 0, ar: ar || undefined, m12: blk.meter.num === 12 && blk.meter.den === 8, p: p, at: blk.a }); // §353 A69: p・at ＝ 歌メロ連動で主旋律を読む（保存しない）
    if (!r.ok) { return r; }
    if (r.notes.length > 4000) { return { ok: false, why: "音符が 4000 をこえます" }; }
    return { ok: true, notes: r.notes, r: r, gv: met.den === 4 ? gv : 0 };
  }
  function genStrum(p, blk, P, e, rs) {
    var gv = blk.meter.den === 4 ? X().songGroove(p) : 0; // §347 A49: 曲のグルーヴ（🥁）をギター・ウクレレにも
    var r = PL().strumMake(p, { segs: segsOf(p, blk), a: blk.a, b: blk.b, pat: rs.pat, my: rs.my, inst: P.inst, capo: 0, lowG: false, dens: e.dens, sv: e.sv, anchor: blk.b0, from: "band", gv: gv });
    if (r.ok) { r.gv = gv; }
    if (r.ok && e.ar && window.UGArr) { var ps = window.UGArr.postStrum(p, r.notes, r.perf, e.ar, blk.a, blk.b); r.notes = ps.notes; r.perf = ps.perf; } // §349 A67
    return r;
  }
  // ギター・ウクレレのクリップに音符と演奏の情報をつける（音符がそのまま入ったときだけ perf ＝ 作ったまま）
  function putStrum(c, notes, perf, band) {
    var M = DM(), PP = PL();
    if (notes) { c.notes = M.cleanNotes(copy(notes)); }
    if (perf && JSON.stringify(c.notes) === JSON.stringify(notes || c.notes)) { c.ext.perf = copy(perf); c.ext.perf.sig = PP.sigOf(c.notes); }
    if (band) { c.ext.band = copy(band); }
    return c;
  }
  // 範囲 [a, b) にかかるクリップから、範囲の中を外す（外の部分は元の音符のまま・作ったままなら印をつけなおす）
  function cutOut(p, t, c, a, b) {
    var M = DM(), st = clipState(c), gx = null, i;
    if (st === "groove") { // §347 A58: ノリつき ＝ いったんノリを外して作ったままにしてから切る → 残った部分に同じノリ（同じ基準の小節）を入れなおす
      var g0 = gvxOf(c), un = PL().qzUndoCompute(p, t, c, { sel: null });
      if (g0 && un.ok) { gx = copy(g0); if (typeof gx.an !== "number") { gx.an = M.tickToBar(p, c.start).bar - 1; } PL().qzWrite(c, un); st = clipState(c); if (st !== "gen") { gx = null; } }
    }
    var s0 = c.start, e0 = c.start + c.len, perfOk = c.ext.perf && st === "gen" ? c.ext.perf : null, str = perfOk ? perfOk.str : null;
    var L = [], LS = [], R = [], RS = [];
    for (i = 0; i < c.notes.length; i++) {
      var n = c.notes[i], at = s0 + n[0];
      if (at < a) { L.push([n[0], Math.max(1, Math.min(n[1], a - at) || 0), n[2], n[3]]); LS.push(str ? str[i] : -1); if (n[1] === 0) { L[L.length - 1][1] = 0; } }
      else if (at >= b && at < e0) { R.push([at - b, n[1], n[2], n[3]]); RS.push(str ? str[i] : -1); }
    }
    function mark(cc, ns, ss) {
      var xa = cc.ext.xgen && cc.ext.xgen.ar, ba = cc.ext.band && cc.ext.band.ar; if (xa) { delete xa.br; delete xa.end; } if (ba) { delete ba.br; delete ba.end; } // §349 A67: ブレイク・終わりはクリップの終わりの位置で決まる（分けたら外す）
      if (st !== "gen") { return; }
      if (cc.ext.xgen) { X().stampClip(cc, {}); }
      if (perfOk) { if (JSON.stringify(cc.notes) === JSON.stringify(ns)) { var pf = copy(perfOk); pf.str = ss; pf.raw = []; pf.sig = PL().sigOf(cc.notes); cc.ext.perf = pf; } else { delete cc.ext.perf; } }
    }
    if (e0 > b) {
      var nc = M.newMidiClip(p, t, b, e0 - b, R, c.ext.name || "");
      var keep = copy(c.ext); delete keep.perf; delete keep.name; for (var k in keep) { if (keep.hasOwnProperty(k)) { nc.ext[k] = keep[k]; } }
      mark(nc, R, RS);
      if (gx && nc.notes.length) { X().grooveClip(p, t, nc, gx); }
    }
    if (a > s0) { c.len = a - s0; c.notes = M.cleanNotes(L); mark(c, L, LS); if (gx && c.notes.length) { X().grooveClip(p, t, c, gx); } } else { M.deleteClip(p, c.id); }
  }
  // §347 A58: クリップのノリの層（🎸 のストローク ＝ band.gvx・伴奏 ＝ xgen.gvx）
  // §347 A59: ブロック [blk.a, blk.b) の中のノリの区間 → [{ a, b, gx（基準の小節つきの写し・ノリなしは null）, cids }]（元のクリップがかからない所もノリなし）
  function gkey(g) { if (!g) { return ""; } var o = copy(g); delete o.gh; return JSON.stringify(o); }
  function grooveSegs(p, ov, blk) {
    var M = DM(), out = [], cur = blk.a;
    function push(a, b, g, cid) { if (b <= a) { return; } var l = out[out.length - 1]; if (l && l.b === a && gkey(l.gx) === gkey(g)) { l.b = b; if (cid) { l.cids.push(cid); } } else { out.push({ a: a, b: b, gx: g, cids: cid ? [cid] : [] }); } }
    ov.slice().sort(function (x, y) { return x.start - y.start; }).forEach(function (c) {
      var s0 = Math.max(c.start, blk.a), e0 = Math.min(c.start + c.len, blk.b), g = clipState(c) === "groove" && gvxOf(c) ? copy(gvxOf(c)) : null;
      if (g && typeof g.an !== "number") { g.an = M.tickToBar(p, c.start).bar - 1; } // 前の版のノリの層 ＝ 元のクリップの頭
      if (s0 > cur) { push(cur, s0, null, ""); }
      push(Math.max(s0, cur), e0, g, c.id); cur = Math.max(cur, e0);
    });
    if (cur < blk.b) { push(cur, blk.b, null, ""); }
    return out;
  }
  // §347 A59: クリップを tick の所で 1 か所分ける（A42 の cutOut と同じ切り方・ノリつきはノリを外して分けて、どちらにも入れなおす）
  function splitClip(p, t, c, x) { if (!c || !(x > c.start && x < c.start + c.len)) { return false; } cutOut(p, t, c, x, x); return true; }
  function gvxOf(c) { var x = c && c.ext; return x ? (x.band && x.band.kind === "strum" ? x.band.gvx : (x.xgen && x.xgen.gvx)) || null : null; }
  // 1 つのブロック × 1 つの楽器
  function doPart(p, cfg, blk, P, opt, rep) {
    var M = DM(), e = eff(cfg, P.id, blk.id), t = bandTrack(p, P.id), it = { blk: blk, part: P.id, act: "", why: "", n: 0 }, i, gx = null;
    var ov = t ? t.clips.filter(function (c) { return c.start < blk.b && c.start + c.len > blk.a; }) : [];
    for (i = 0; i < ov.length; i++) {
      var st = clipState(ov[i]);
      if (st === "none") { it.act = "skip"; it.why = "このトラックの同じ所に、バンドで作ったものでないクリップがあります（変えません）"; rep.items.push(it); return; }
      if (st === "edited" && !opt.force) { it.act = "keep"; it.why = "手で直したクリップがあります（残します）"; rep.items.push(it); return; }
    }
    // §347 A58・A59: ブロックの中のノリの区間（元のクリップごと・同じノリのとなりはまとめる）。区間が 1 つ ＝ そのノリを 1 回（A58）・2 つ以上 ＝ 境目でクリップを分けて、それぞれに元のノリを 1 回
    var segs = grooveSegs(p, ov, blk), multi = segs.length > 1 && segs.some(function (z) { return !!z.gx; }), nG = segs.filter(function (z) { return !!z.gx; }).length;
    if (!multi && segs.length === 1) { gx = segs[0].gx; }
    if (multi && e.on) { // 安全に決められないときは元のまま（確定の前に曲は変えない）
      if (segs.some(function (z, k) { return k > 0 && M.barToTick(p, M.tickToBar(p, z.a).bar - 1) !== z.a; })) { it.act = "keep"; it.why = "🌊 ちがうノリの境目が小節の途中にあるので、どのノリをどこに入れるか決められません（元のまま）"; rep.items.push(it); return; }
      var need = t.clips.length + segs.length; ov.forEach(function (c) { var inA = c.start >= blk.a, inB = c.start + c.len <= blk.b; need += inA && inB ? -1 : (!inA && !inB ? 1 : 0); });
      if (need > M.MAX_CLIPS_PER_TRACK) { it.act = "keep"; it.why = "このトラックのクリップが多くて（" + M.MAX_CLIPS_PER_TRACK + " 個まで）、🌊 ノリの境目でクリップを分けられません（元のまま）"; rep.items.push(it); return; }
    }
    if (!e.on) {
      if (ov.length) { ov.forEach(function (c) { cutOut(p, t, c, blk.a, blk.b); }); it.act = "del"; it.why = (e.sec ? "このセクションはなし" : "OFF") + (nG ? "（🌊 ノリも消えます）" : ""); rep.items.push(it); return; }
      it.act = "off"; if (!P.x) { rep.items.push(it); } return; // §349: 足した楽器が OFF でクリップも無いときは見本に出さない（いままでの見本と同じ）
    }
    var rs = resolvePat(P, e.pat, blk.meter);
    if (!rs.ok) { it.act = "skip"; it.why = rs.why; rep.items.push(it); return; }
    var snd0 = cfg.parts[P.id] && cfg.parts[P.id].snd ? cfg.parts[P.id].snd : P.snd, snd = t ? (trackSnd(t) || snd0) : snd0, seed = seedOf(cfg, P, blk), ar = e.ar ? copy(e.ar) : null;
    if (ar && ar.br && blk.b0 + blk.bars !== blk.secEnd) { delete ar.br; } // §349 A67: ブレイクはセクションの最後のブロックだけ
    if (ar && ar.end && !blk.end) { delete ar.end; }
    if (ar && P.id === "bass" && ar.kb) { var ed = eff(cfg, "drums", blk.id), rd = ed.on ? resolvePat(part("drums"), ed.pat, blk.meter) : null; if (rd && rd.ok) { ar.kb = { pat: rd.pat, dens: ed.dens, seed: seedOf(cfg, part("drums"), blk), sv: ed.sv, type: blk.type, end: blk.end ? 1 : 0 }; } else { delete ar.kb; } } // §349 A66: キックの位置はドラムと同じ設定で計算する（ドラムのクリップは読まない）
    var g = P.kind === "xm" ? genXm(p, blk, P, e, rs, seed, snd, ar) : genStrum(p, blk, P, { on: e.on, dens: e.dens, pat: e.pat, sv: e.sv, ar: ar }, rs);
    if (!g.ok) { it.act = "skip"; it.why = g.why; rep.items.push(it); return; }
    if (!t) { t = makeBandTrack(p, P, snd); if (!t) { it.act = "skip"; it.why = "トラックが " + M.MAX_TRACKS + " 本でいっぱいです"; rep.items.push(it); return; } rep.tracksNew++; }
    ov.forEach(function (c) { cutOut(p, t, c, blk.a, blk.b); });
    var name = ("🎸 " + P.name + "・" + (blk.sec ? blk.sec.name : "小節 " + (blk.b0 + 1))).substring(0, 40);
    var band = { v: 1, part: P.id, kind: P.kind, sec: blk.id, pat: rs.pat, dens: e.dens, sv: e.sv };
    if (P.kind === "strum" && ar) { band.ar = copy(ar); } // §349 A67: ストロークの規則（コードを変えたときも同じ）
    if (P.kind === "strum" && g.gv > 0) { band.gv = g.gv; } // §347 A49
    var c = M.newMidiClip(p, t, blk.a, blk.b - blk.a, P.kind === "xm" ? g.notes : [], name);
    if (P.kind === "xm") {
      c.ext.xgen = X().xgenOf(g.r.set); X().stampClip(c, { t: blk.type, sv: e.sv !== 1 ? e.sv : undefined, end: blk.end ? 1 : 0, gv: g.gv > 0 ? g.gv : undefined, ar: ar || undefined, range: ar && ar.rg ? ar.rg : undefined }); // §349: 規則 xgen.ar
      c.ext.band = band;
    } else {
      if (rs.my) { g.perf.gen.my = copy(rs.my); } // §347 A43: 自分のパターンの中身を写す（ほかの端末でも作りなおせる）
      putStrum(c, g.notes, g.perf, band);
    }
    var nAll = c.notes.length;
    if (multi) {
      var pcs = [], k, nOk = 0, nNg = 0;
      for (k = segs.length - 1; k > 0; k--) { cutOut(p, t, c, segs[k].a, segs[k].a); pcs.unshift({ c: t.clips.filter(function (z) { return z.start === segs[k].a; })[0], g: segs[k].gx }); } // 右の境目から分ける（c は左に残る）
      pcs.unshift({ c: c, g: segs[0].gx });
      pcs.forEach(function (pc) { if (pc.c && pc.g && pc.c.notes.length) { if (X().grooveClip(p, t, pc.c, pc.g).ok) { nOk++; } else { nNg++; } } });
      it.gv = nNg === 0; it.pieces = pcs.length;
      it.why = "🌊 ちがうノリ " + nG + " つを、それぞれの小節に入れなおしました（" + segs.slice(1).map(function (z) { return M.tickToBar(p, z.a).bar; }).join("・") + " 小節目でクリップを分けたまま）" + (nNg ? "・" + nNg + " か所は入れなおせませんでした" : "");
    } else if (gx) { var gr = X().grooveClip(p, t, c, gx); it.gv = gr.ok; it.why = gr.ok ? "🌊 ノリを入れなおしました" : "🌊 ノリを入れなおせませんでした（" + gr.why + "）"; }
    t.clips.sort(function (x, y) { return x.start - y.start; });
    it.act = ov.length ? "regen" : "new"; it.n = nAll; it.pat = rs.pat; it.patName = rs.name; it.sub = rs.sub; it.cid = c.id; it.tid = t.id;
    if (g.skip && g.skip.length) { it.why = (it.why ? it.why + "・" : "") + "押さえ方の無いコード: " + g.skip.slice(0, 3).join("・"); }
    rep.items.push(it); rep.notes += it.n;
  }
  // 曲を直す（plan は写しの曲で・apply は本物の曲で同じものを呼ぶ ＝ 見本と結果が同じ）→ { ok, why, items, blocks, ... }
  function run(p, cfgIn, rng, opt) {
    var M = DM(), XX = X(), PP = PL();
    if (!M || !XX || !PP || !PP.strumMake) { return { ok: false, why: "必要なファイル（🎄・🪕）を読みこめていません" }; }
    opt = opt || {};
    var cfg = cleanCfg(cfgIn), rb = rangeOf(p, rng);
    if (!rb.ok) { return rb; }
    var blks = blocksOf(p, rb.ivs);
    if (!blks.length) { return { ok: false, why: "範囲に小節がありません" }; }
    var need = 0, i, k;
    for (k = 0; k < PARTS.length; k++) { var P0 = PARTS[k]; if (!bandTrack(p, P0.id) && blks.some(function (b) { return eff(cfg, P0.id, b.id).on; })) { need++; } }
    if (p.tracks.length + need > M.MAX_TRACKS) { return { ok: false, why: "トラックが " + M.MAX_TRACKS + " 本をこえます（いま " + p.tracks.length + " 本・バンドで " + need + " 本足す）。楽器を減らすか、使わないトラックを消してください" }; }
    var rep = { ok: true, blocks: blks, ivs: rb.ivs, items: [], tracksNew: 0, notes: 0, links: 0, linkSkip: [] };
    for (i = 0; i < blks.length; i++) { for (k = 0; k < PARTS.length; k++) { doPart(p, cfg, blks[i], PARTS[k], opt, rep); } }
    // §347 A42: セクションの終わりのフィル（A29 のおすすめのつなぎ）
    if (cfg.fill && cfg.parts.drums.on) {
      var L = M.sectionsOf(p);
      for (i = 0; i + 1 < L.length; i++) {
        var B = L[i + 1].tick, inside = rb.ivs.some(function (v) { return B > M.barToTick(p, v.b0) && B <= M.barToTick(p, v.b1); });
        if (!inside) { continue; }
        var ex = XX.linkOf(p, L[i].id), cl = cfg.links && cfg.links[L[i].id]; // §349 A67: おまかせ編曲の境目ごとのつなぎ
        if (cl && cl.off) { if (ex && XX.linkRemove) { XX.linkRemove(p, L[i].id); } continue; }
        var lo = copy(cl ? cl : (ex ? ex.o : XX.linkRecOpt(L[i + 1]))), bd = bandTrack(p, "drums"), bb = bandTrack(p, "bass");
        lo.dt = bd ? bd.id : "none"; lo.bt = bb ? bb.id : "none"; // §347 A49: フィルはバンドのドラム・ベースに付ける（テンプレートのドラムには付けない）
        var pl = XX.linkPlan(p, L[i].id, lo);
        if (pl.ok) { XX.linkApply(p, pl); rep.links++; } else if (rep.linkSkip.indexOf(pl.why) < 0) { rep.linkSkip.push(pl.why); }
      }
    }
    var bdt = bandTrack(p, "drums"); if (bdt) { rep.fillTo = bdt.name; }
    if (!p.ext || typeof p.ext !== "object") { p.ext = {}; }
    p.ext.band = cfg;
    rep.count = function (a) { return rep.items.filter(function (x) { return x.act === a; }).length; };
    return rep;
  }
  function plan(p, cfg, rng, opt) { var sh = copy(p), r = run(sh, cfg, rng, opt); r.shadow = sh; return r; }
  function apply(p, cfg, rng, opt) { return run(p, cfg, rng, opt); }
  // §347 A41: コードを変えたとき（🎄 の chordPlan から）: バンドのギター・ウクレレを同じ設定・新しいコードで作りなおす
  //   §347 A49: gvOver ＝ グルーヴを変えるとき（🥁）・over ＝ { dens, sv, pat }（🏁 の起伏など。無ければクリップの設定のまま）
  function regenStrum(p, t, c, cmap, gvOver, over) {
    var M = DM(), b = c.ext.band, P = part(b.part), st0 = clipState(c), gx = b.gvx && st0 === "groove" ? b.gvx : null; // §347 A57: ノリつき ＝ 作りなおしたストロークに同じノリを 1 回だけ入れなおす
    if (!P || P.kind !== "strum") { return { ok: false, why: "バンドのギター・ウクレレではありません" }; }
    var b0 = M.tickToBar(p, c.start).bar - 1, b1 = M.tickToBar(p, c.start + c.len - 1).bar;
    if (M.barToTick(p, b0) !== c.start || M.barToTick(p, b1) !== c.start + c.len) { return { ok: false, why: "小節にそろっていないクリップです" }; }
    var ks = Object.keys(cmap || {}).map(Number).sort(function (x, y) { return x - y; }), blk = { b0: b0, bars: b1 - b0, a: c.start, b: c.start + c.len, chords: [] }, i;
    if (!ks.length) { return { ok: false, why: "曲のコードがありません" }; }
    for (i = 0; i < blk.bars; i++) { blk.chords.push(chordAt(cmap, ks, b0 + i)); }
    var my = c.ext.perf && c.ext.perf.gen && c.ext.perf.gen.my ? c.ext.perf.gen.my : null;
    var mt = M.meterAt(p, c.start), gv = mt.den !== 4 ? 0 : (gvOver !== undefined && gvOver !== null ? Number(gvOver) || 0 : Number(b.gv) || 0);
    var dens = over && over.dens !== undefined ? over.dens : b.dens, sv = over && Number(over.sv) > 0 ? Number(over.sv) : b.sv;
    var r = PL().strumMake(p, { segs: segsOf(p, blk), a: blk.a, b: blk.b, pat: over && over.pat ? over.pat : b.pat, my: my, inst: P.inst, capo: 0, lowG: false, dens: dens, sv: sv, anchor: b0, from: "band", gv: gv });
    if (r.ok && b.ar && window.UGArr) { var ps = window.UGArr.postStrum(p, r.notes, r.perf, b.ar, blk.a, blk.b); r.notes = ps.notes; r.perf = ps.perf; } // §349 A67
    if (r.ok && my) { r.perf.gen.my = copy(my); }
    if (r.ok) { r.band = copy(b); r.band.dens = dens; r.band.sv = sv; if (gv > 0) { r.band.gv = gv; } else { delete r.band.gv; } delete r.band.gvx; }
    if (r.ok && gx) {
      var tc = { id: c.id, type: "midi", start: c.start, len: c.len, notes: [], ext: { band: r.band } }, gq = X().grooveOn(p, t, tc, r.notes, gx, r.perf);
      if (!gq.ok) { return gq; }
      r.base = r.notes; r.notes = gq.notes; r.perf = gq.perf; r.band.gvx = copy(gx); r.band.gvx.gh = X().notesHash(gq.notes);
    }
    return r;
  }

  // ---------- 画面（🎄 の画面の 🎸 バンドのタブ）----------
  var ui = { view: "parts", cfg: null, cfgP: "", rng: { kind: "all", secs: [], bar: 1, bars: 8 }, force: false, ssel: "", plan: null, hear: null, msg: "" };
  function cfgOf(p) { if (!ui.cfg || ui.cfgP !== p.id) { ui.cfg = cleanCfg(p.ext && p.ext.band); ui.cfgP = p.id; ui.plan = null; ui.ssel = ""; ui.rng = { kind: "all", secs: [], bar: 1, bars: 8 }; } return ui.cfg; }
  function dirty() { ui.plan = null; }
  function chip(attr, val, label, on, dis) { return '<button class="dxm-chip' + (on ? " on" : "") + '" ' + attr + '="' + esc(val) + '"' + (on ? ' aria-pressed="true"' : '') + (dis ? ' disabled' : '') + '>' + label + '</button>'; }
  function patOptions(P, cur, auto) {
    var XX = X(), PP = PL(), h = '<option value=""' + (!cur ? ' selected' : '') + '>' + esc(auto || "おまかせ（拍子に合わせる）") + '</option>', i;
    if (P.kind === "xm") {
      XX.PATS.forEach(function (Q) { if ((P.pats ? P.pats.indexOf(Q.id) < 0 : Q.cat !== P.cat) || (P.id === "piano" && KEYS_OK.indexOf(Q.id) < 0)) { return; } h += '<option value="' + esc(Q.id) + '"' + (Q.id === cur ? ' selected' : '') + '>' + esc(Q.name) + '（' + esc(Q.m.join("・")) + '）</option>'; });
      return h;
    }
    var CL = { any: "どの拍子でも", "4": "4/4", "3": "3/4", c: "6/8・12/8" };
    for (i = 0; i < PP.PATS.length; i++) { var r0 = PP.PATS[i]; h += '<option value="' + esc(r0[0]) + '"' + (r0[0] === cur ? ' selected' : '') + '>' + esc(r0[1]) + '（' + CL[r0[3]] + '）</option>'; }
    var my = PP.myPats ? PP.myPats() : [];
    if (my.length) { h += '<optgroup label="&#x2B50; 自分のパターン">'; my.forEach(function (m) { h += '<option value="my:' + esc(m.id) + '"' + ("my:" + m.id === cur ? ' selected' : '') + '>&#x2B50; ' + esc(m.name) + '（' + m.num + '/' + m.den + '・' + m.bars + ' 小節）</option>'; }); h += '</optgroup>'; }
    return h;
  }
  function infoHtml(p) {
    var M = DM(), XX = X(), ci = chordInfo(p), m0 = M.meterAt(p, 0), L = M.sectionsOf(p);
    if (ci.key === null || !ci.bars.length) { return '<div class="small dxm-note dxb-warn">&#x26A0;&#xFE0F; 曲のコード（🎼）がありません。<button class="modal-btn dxm-b" data-xb="toChord">&#x1F3BC; コードを入れる</button>（「伴奏から読みとる」・進行で埋める）</div>'; }
    return '<div class="small dxb-info">キー <b>' + esc(XX.KEYS[ci.key]) + (ci.kmode === "min" ? ' マイナー' : ' メジャー') + '</b>・コードのある小節 ' + ci.bars.length + '（' + (ci.bars[0] + 1) + '〜' + (ci.bars[ci.bars.length - 1] + 1) + ' 小節）・' + m0.num + '/' + m0.den + (p.tempo && isArr(p.tempo.meters) && p.tempo.meters.length > 1 ? '（途中で拍子が変わる）' : '') + '・セクション ' + L.length + '</div>' + (tplTracks(p).length ? '<div class="small dxb-info">&#x1F384; テンプレート・伴奏で作ったトラック ' + tplTracks(p).length + ' 本（' + tplTracks(p).slice(0, 4).map(function (t) { return esc(t.name); }).join("・") + (tplTracks(p).length > 4 ? "…" : "") + '）は 🎸 バンドでは変えません。フィルもバンドのドラムだけに付けます</div>' : '');
  }
  function partsHtml(p, cfg) {
    var x = '<div class="dxb-parts">', i, j;
    for (i = 0; i < PARTS.length; i++) {
      var P = PARTS[i], s = cfg.parts[P.id];
      x += '<div class="dxb-part' + (s.on ? '' : ' dxb-offp') + '"><button class="dxm-chip dxb-on' + (s.on ? ' on' : '') + '" data-xb="on:' + P.id + '" aria-pressed="' + (s.on ? 'true' : 'false') + '">' + P.icon + ' ' + P.name + (s.on ? '' : '（OFF）') + '</button>';
      if (s.on) {
        x += '<select class="dxm-sel dxb-pat" data-xbs="pat:' + P.id + '" aria-label="' + P.name + 'のパターン">' + patOptions(P, s.pat) + '</select><span class="dxb-dens">';
        for (j = 0; j < 3; j++) { x += chip("data-xb", "dens:" + P.id + ":" + j, DENS[j], s.dens === j); }
        x += '</span>';
      }
      x += '</div>';
    }
    return x + '</div>';
  }
  var CELL = { "-1": "なし", "0": "少", "1": "中", "2": "多" };
  function secsHtml(p, cfg) {
    var M = DM(), XX = X(), L = M.sectionsOf(p), x = '', i, k, on = PARTS.filter(function (P) { return cfg.parts[P.id].on; });
    if (!L.length) { return '<p class="small dxm-note">セクションの印がありません。アレンジの「🎼 曲の構成」で A メロ・サビ などを作ると、セクションごとに変えられます。</p>'; }
    if (!on.length) { return '<p class="small dxm-note">「🎸 楽器」で楽器を ON にしてください。</p>'; }
    x += '<p class="small">マスをタップ ＝ 全体と同じ（＝）→ なし → 少 → 中 → 多。強さ ＝ 弱く／そのまま／強く。</p><div class="dxb-grid" style="grid-template-columns: minmax(84px, 1.6fr) repeat(' + (on.length + 1) + ', minmax(40px, 1fr));"><span class="dxb-gh">セクション</span>';
    for (k = 0; k < on.length; k++) { x += '<span class="dxb-gh">' + on[k].icon + '</span>'; }
    x += '<span class="dxb-gh">強さ</span>';
    for (i = 0; i < L.length; i++) {
      var s = L[i], sc = cfg.secs[s.id], sb = secBars(p, s);
      x += '<button class="modal-btn dxb-sname' + (ui.ssel === s.id ? ' daw-on' : '') + '" data-xb="ssel:' + esc(s.id) + '" title="パターンを変える">' + esc(s.name) + '<small>' + (sb.b0 + 1) + '〜' + sb.b1 + '</small></button>';
      for (k = 0; k < on.length; k++) {
        var q = sc && sc.p[on[k].id], d = q && q.d !== null && q.d !== undefined ? q.d : null, lab = d === null ? "＝" : CELL[String(d)];
        x += '<button class="modal-btn dxb-cell' + (d === -1 ? ' dxb-none' : (d === null ? '' : ' dxb-set')) + (q && q.pat ? ' dxb-pt' : '') + '" data-xb="cell:' + esc(s.id) + ':' + on[k].id + '" aria-label="' + esc(s.name) + 'の' + on[k].name + '">' + lab + (q && q.pat ? '<small>柄</small>' : '') + '</button>';
      }
      var sv = sc ? sc.sv : 1;
      x += '<button class="modal-btn dxb-cell' + (sv !== 1 ? ' dxb-set' : '') + '" data-xb="ssv:' + esc(s.id) + '">' + (sv < 1 ? "弱" : (sv > 1 ? "強" : "＝")) + '</button>';
    }
    x += '</div><div class="dxm-row"><button class="modal-btn dxm-b" data-xb="rec">&#x2728; おすすめの起伏</button><button class="modal-btn dxm-b" data-xb="secClear">&#x27F2; ぜんぶ「全体と同じ」</button></div>';
    if (ui.ssel) {
      var se = null; for (i = 0; i < L.length; i++) { if (L[i].id === ui.ssel) { se = L[i]; } }
      if (se) {
        x += '<div class="dxb-sdet"><b>' + esc(se.name) + '</b> のパターン（この部分だけ差しかえ）';
        for (k = 0; k < on.length; k++) { var q2 = cfg.secs[se.id] && cfg.secs[se.id].p[on[k].id]; x += '<div class="dxb-part">' + on[k].icon + ' ' + on[k].name + ' <select class="dxm-sel dxb-pat" data-xbs="spat:' + esc(se.id) + ':' + on[k].id + '">' + patOptions(on[k], q2 && q2.pat ? q2.pat : "", "全体と同じ") + '</select></div>'; }
        x += '</div>';
      }
    }
    return x;
  }
  function rangeHtml(p) {
    var M = DM(), L = M.sectionsOf(p), r = ui.rng, x = '<div class="dxb-range"><span class="small">作る範囲</span> ' + chip("data-xb", "rng:all", "曲全体", r.kind === "all") + (L.length ? chip("data-xb", "rng:secs", "セクション", r.kind === "secs") : '') + chip("data-xb", "rng:bars", "小節", r.kind === "bars");
    if (r.kind === "secs") { x += '<div class="dxm-row">' + L.map(function (s) { return chip("data-xb", "rsec:" + s.id, esc(s.name), r.secs.indexOf(s.id) >= 0); }).join("") + '</div>'; }
    if (r.kind === "bars") { x += '<div class="dxm-row small"><input type="number" class="dxb-bar" min="1" max="' + MAXB + '" value="' + r.bar + '" aria-label="何小節目から"> 小節目から <input type="number" class="dxb-bars" min="1" max="' + MAXB + '" value="' + r.bars + '" aria-label="何小節"> 小節</div>'; }
    return x + '</div>';
  }
  var ACT = { "new": "＋ 作る", regen: "&#x21BB; 作りなおす", del: "− 消す", keep: "残す", off: "—", skip: "✕" };
  function planHtml(pl) {
    if (!pl) { return ''; }
    if (!pl.ok) { return '<div class="daw-msg dxb-why">&#x26A0;&#xFE0F; ' + esc(pl.why) + '</div>'; }
    var x = '<div class="dxb-plan"><div class="small">見本（まだ曲は変えていません）: 作る ' + pl.count("new") + '・作りなおす ' + pl.count("regen") + '・消す ' + pl.count("del") + '・残す ' + pl.count("keep") + '・作れない ' + pl.count("skip") + '・音符 ' + pl.notes + (pl.tracksNew ? '・新しいトラック ' + pl.tracksNew : '') + (pl.links ? '・セクションの終わりのフィル ' + pl.links + '（「' + esc((pl.fillTo || "ドラム（バンド）")) + '」に）' : '') + '</div><div class="dxb-ptab">', i, why = [];
    for (i = 0; i < pl.blocks.length; i++) {
      var b = pl.blocks[i], cells = pl.items.filter(function (it) { return it.blk === b && it.act !== "off"; });
      x += '<div class="dxb-prow"><span class="dxb-pblk">' + esc(b.label) + ' <small>' + b.meter.num + '/' + b.meter.den + '</small></span>' + cells.map(function (it) { var P = part(it.part); if (it.why && why.indexOf(P.name + ": " + it.why) < 0) { why.push(P.name + ": " + it.why); } return '<span class="dxb-pc dxb-a-' + it.act + '" title="' + esc(it.patName || it.why || "") + '">' + P.icon + ' ' + ACT[it.act] + (it.n ? '<small>' + it.n + '</small>' : '') + (it.sub ? '<small>替</small>' : '') + '</span>'; }).join("") + '</div>';
    }
    x += '</div>';
    if (pl.items.some(function (it) { return it.sub; })) { why.push("替 ＝ 選んだパターンがその拍子に無いので、その拍子のはじめのパターンにしました"); }
    if (pl.linkSkip.length) { why.push("フィル: " + pl.linkSkip.join("・")); }
    if (why.length) { x += '<ul class="small dxb-whys">' + why.slice(0, 8).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join("") + '</ul>'; }
    return x + '</div>';
  }
  function hearing(h, which) { return !!(ui.hear && ui.hear.which === which && h.hearing && h.hearing(ui.hear.tok)); }
  function tab(h) {
    var p = h.project(), cfg = cfgOf(p), x = '<div class="dxb">';
    x += '<p class="small">曲のコード（🎼）から、ベース・ドラム・ピアノ・ギター・ウクレレの MIDI をまとめて作ります。どれもふつうの MIDI（ピアノロール・ステップで直せる）。自分のメロディ・録音・テンプレートの伴奏・手で直したクリップは変えません。</p>' + infoHtml(p);
    x += '<div class="dxm-tabs">' + (window.UGArr ? chip("data-xb", "view:arr", "&#x1FA84; おまかせ編曲", ui.view === "arr") : "") + chip("data-xb", "view:parts", "&#x1F3B8; 楽器", ui.view === "parts") + chip("data-xb", "view:secs", "&#x1F39A;&#xFE0F; セクションごと", ui.view === "secs") + '</div>';
    if (ui.view === "arr" && window.UGArr) { x += window.UGArr.html(h); } // §349 A65: 案を選ぶ → いつもの見本・試聴・確定
    else { x += ui.view === "secs" ? secsHtml(p, cfg) : partsHtml(p, cfg); x += rangeHtml(p); }
    x += '<div class="dxm-row small dxb-opts">' + chip("data-xb", "fill", "&#x1F517; セクションの終わりにフィル", cfg.fill && cfg.parts.drums.on, !cfg.parts.drums.on) + ' 手で直したクリップ: ' + chip("data-xb", "force:0", "残す", !ui.force) + chip("data-xb", "force:1", "上書きする", ui.force) + ' <button class="modal-btn dxm-b" data-xb="seed" title="同じ設定で別の形">&#x1F3B2; ' + cfg.seed + '</button></div>';
    if (ui.force) { x += '<div class="small dxb-warn">&#x26A0;&#xFE0F; 上書きする ＝ 範囲の中の、手で直したバンドのクリップの音符は消えます（↶ で戻せます）。バンドで作ったものでないクリップは、上書きでも変えません。</div>'; }
    x += '<div class="dpl-btns dxb-go"><button class="modal-btn dxm-b" data-xb="plan">&#x1F50D; 見本を作る</button>';
    if (ui.plan && ui.plan.ok) { x += '<button class="modal-btn dxm-b' + (hearing(h, "now") ? ' on' : '') + '" data-xb="hear:now">' + (hearing(h, "now") ? '&#x23F9;&#xFE0F;' : '&#x25B6;&#xFE0F;') + ' いま</button><button class="modal-btn dxm-b' + (hearing(h, "new") ? ' on' : '') + '" data-xb="hear:new">' + (hearing(h, "new") ? '&#x23F9;&#xFE0F;' : '&#x25B6;&#xFE0F;') + ' 作ったら</button><button class="modal-btn dxm-b dxb-apply" data-xb="apply">&#x2705; 確定</button>'; }
    x += '<button class="modal-btn dxm-b" data-xb="undo" title="戻す">&#x21B6;</button><button class="modal-btn dxm-b" data-xb="redo" title="やりなおし">&#x21B7;</button></div>';
    if (ui.msg) { x += '<div class="daw-msg dxm-msg">' + ui.msg + (ui.done && h.go ? ' <button class="modal-btn dxm-b" data-xb="toPlay">&#x1FA95; 弾いて重ねる</button>' : '') + '</div>'; } // §347 A46: 確定のすぐあとに次へ
    x += planHtml(ui.plan);
    x += '<p class="small dxm-note">試聴は範囲の頭から ' + HEAR_BARS + ' 小節まで（曲は変えません）。確定は 1 回の ↶ で戻せます。🎼 コードを変えると、作ったままのバンドのクリップはついてきます（手で直したものは元のまま）。</p>';
    return x + '</div>';
  }
  function stopHear(h) { if (ui.hear) { var t = ui.hear.tok; ui.hear = null; if (h && h.hearing && h.hearing(t) && h.stopSong) { h.stopSong(); } } if (h && window.UGArr && window.UGArr.cmpStop) { window.UGArr.cmpStop(h); } } // §352 A68: 🪄 の聴き比べも止める
  function hear(h, which) {
    var p = h.project(), M = DM();
    if (ui.hear && ui.hear.which === which && h.hearing(ui.hear.tok)) { stopHear(h); return true; }
    stopHear(h);
    var cfg = cfgOf(p), sh, r, rb;
    if (which === "new") { r = plan(p, cfg, ui.rng, { force: ui.force }); if (!r.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(r.why); return false; } sh = r.shadow; rb = r; }
    else { sh = copy(p); rb = rangeOf(p, ui.rng); if (!rb.ok) { ui.msg = "&#x26A0;&#xFE0F; " + esc(rb.why); return false; } }
    var iv = rb.ivs[0], a = M.barToTick(p, iv.b0), b = M.barToTick(p, Math.min(iv.b1, iv.b0 + HEAR_BARS)), tok = {};
    if (!h.hear || !h.hear(sh, a, b, tok)) { ui.msg = "&#x26A0;&#xFE0F; 鳴らせませんでした" + (h.msg && h.msg() ? "（" + h.msg() + "）" : ""); return false; }
    ui.hear = { tok: tok, which: which }; ui.msg = "";
    return true;
  }
  function cycleCell(cfg, sid, pid) {
    var sc = cfg.secs[sid] || (cfg.secs[sid] = { sv: 1, p: {} }), q = sc.p[pid] || (sc.p[pid] = { d: null, pat: "", sv: null }), seq = [null, -1, 0, 1, 2], i = seq.indexOf(q.d === undefined ? null : q.d);
    q.d = seq[(i + 1) % seq.length];
  }
  function recApply(p, cfg) {
    var M = DM(), XX = X(), L = M.sectionsOf(p), i;
    cfg.secs = {};
    for (i = 0; i < L.length; i++) {
      var R = REC[XX.secTypeOfName(L[i].name)] || REC.A, o = { sv: 1, p: {} }, k;
      for (k = 0; k < PARTS.length; k++) { var r0 = R[PARTS[k].id]; if (r0) { o.p[PARTS[k].id] = { d: r0[0], pat: r0[2] || "", sv: r0[1] !== undefined && r0[1] !== 1 ? r0[1] : null }; } }
      cfg.secs[L[i].id] = o;
    }
  }
  function act(h, v, el) {
    var p = h.project(), cfg = cfgOf(p), m;
    ui.msg = ""; ui.done = false;
    if (v === "toPlay") { stopHear(h); if (h.go) { h.go("play"); } return true; } // §347 A46
    if ((m = /^view:(parts|secs|arr)$/.exec(v))) { ui.view = m[1]; }
    else if ((m = /^on:(\w+)$/.exec(v)) && cfg.parts[m[1]]) { cfg.parts[m[1]].on = !cfg.parts[m[1]].on; dirty(); }
    else if ((m = /^dens:(\w+):([0-2])$/.exec(v)) && cfg.parts[m[1]]) { cfg.parts[m[1]].dens = Number(m[2]); dirty(); }
    else if ((m = /^cell:(.+):(\w+)$/.exec(v)) && cfg.parts[m[2]]) { cycleCell(cfg, m[1], m[2]); dirty(); }
    else if ((m = /^ssv:(.+)$/.exec(v))) { var sc = cfg.secs[m[1]] || (cfg.secs[m[1]] = { sv: 1, p: {} }), j = 0; SVS.forEach(function (s, k) { if (s[0] === sc.sv) { j = k; } }); sc.sv = SVS[(j + 1) % SVS.length][0]; dirty(); }
    else if ((m = /^ssel:(.+)$/.exec(v))) { ui.ssel = ui.ssel === m[1] ? "" : m[1]; }
    else if (v === "rec") { recApply(p, cfg); dirty(); ui.msg = "おすすめの起伏を表に入れました（まだ曲は変えていません。「🔍 見本を作る」→ 試聴 → 確定）"; }
    else if (v === "secClear") { cfg.secs = {}; dirty(); }
    else if ((m = /^rng:(all|secs|bars)$/.exec(v))) { ui.rng.kind = m[1]; dirty(); }
    else if ((m = /^rsec:(.+)$/.exec(v))) { var ix = ui.rng.secs.indexOf(m[1]); if (ix >= 0) { ui.rng.secs.splice(ix, 1); } else { ui.rng.secs.push(m[1]); } dirty(); }
    else if (v === "fill") { cfg.fill = !cfg.fill; dirty(); }
    else if ((m = /^force:([01])$/.exec(v))) { ui.force = m[1] === "1"; dirty(); }
    else if (v === "seed") { cfg.seed = cfg.seed % 99999 + 1; dirty(); }
    else if (v === "toChord") { if (X().chordOpen) { X().chordOpen(0); } }
    else if (v === "plan") { stopHear(h); ui.plan = plan(p, cfg, ui.rng, { force: ui.force }); }
    else if ((m = /^hear:(now|new)$/.exec(v))) { hear(h, m[1]); }
    else if (v === "apply") {
      stopHear(h);
      var snap = h.snapAll ? h.snapAll() : h.snap(), r = apply(p, cfg, ui.rng, { force: ui.force });
      if (!r.ok) { if (h.restore && !h.snapAll) { h.restore(snap); } ui.msg = "&#x26A0;&#xFE0F; " + esc(r.why); ui.plan = r; h.render(); return true; }
      var made = r.count("new") + r.count("regen");
      ui.plan = null;
      ui.msg = "&#x1F3B8; バンドの伴奏を作りました（作る " + r.count("new") + "・作りなおす " + r.count("regen") + "・消す " + r.count("del") + "・残す " + r.count("keep") + (r.links ? "・フィル " + r.links : "") + "）。↶ で戻せます";
      if (!made && !r.count("del") && !r.links) { ui.msg = "&#x26A0;&#xFE0F; 作れるものがありませんでした（理由は見本の下に出ます）"; ui.plan = r; h.render(); return true; }
      ui.done = true; h.commit(snap, ui.msg.replace(/<[^>]*>/g, ""));
      return true;
    }
    else if (v === "undo") { stopHear(h); h.undo(); ui.cfg = null; return true; }
    else if (v === "redo") { stopHear(h); if (h.redo) { h.redo(); } ui.cfg = null; return true; }
    h.render();
    return true;
  }
  function bind(root, h) {
    if (!root || !root.querySelectorAll) { return; }
    var bs = root.querySelectorAll("[data-xb]"), i;
    for (i = 0; i < bs.length; i++) { bs[i].onclick = function (ev) { var el = ev.currentTarget; act(h, el.getAttribute("data-xb"), el); }; }
    var ss = root.querySelectorAll("[data-xbs]");
    for (i = 0; i < ss.length; i++) {
      ss[i].onchange = function (ev) {
        var el = ev.currentTarget, v = el.getAttribute("data-xbs"), p = h.project(), cfg = cfgOf(p), m;
        if ((m = /^pat:(\w+)$/.exec(v)) && cfg.parts[m[1]]) { cfg.parts[m[1]].pat = patStr(el.value); }
        else if ((m = /^spat:(.+):(\w+)$/.exec(v)) && cfg.parts[m[2]]) { var sc = cfg.secs[m[1]] || (cfg.secs[m[1]] = { sv: 1, p: {} }), q = sc.p[m[2]] || (sc.p[m[2]] = { d: null, pat: "", sv: null }); q.pat = patStr(el.value); }
        dirty(); h.render();
      };
    }
    if (window.UGArr) { window.UGArr.bind(root, h); } // §349 A65
    var b1 = root.querySelector(".dxb-bar"), b2 = root.querySelector(".dxb-bars");
    if (b1) { b1.onchange = function () { var n = Math.round(Number(b1.value)); if (n >= 1 && n <= MAXB) { ui.rng.bar = n; } dirty(); h.render(); }; }
    if (b2) { b2.onchange = function () { var n = Math.round(Number(b2.value)); if (n >= 1 && n <= MAXB) { ui.rng.bars = n; } dirty(); h.render(); }; }
  }
  function leave() { ui.hear = null; }

  // ---------- §347 A46: 🦍 演奏で作る（コード → バンド → 弾く → 録り直す → 補正 → MIDI）の道案内 ----------
  // どれも今ある画面を開くだけ（機能は複製しない）。済んだものに ✅（曲の中身から判断）
  function liveClips(p) {
    var out = [], i, j;
    for (i = 0; i < p.tracks.length; i++) { var t = p.tracks[i]; for (j = 0; j < t.clips.length; j++) { var c = t.clips[j], x = c.ext && c.ext.perf; if (c.type === "midi" && x && x.src !== "gen") { out.push({ track: t, clip: c }); } } }
    return out;
  }
  function takesAny(c, fn) { var x = c.ext && c.ext.perf, mt = c.ext && c.ext.mtakes; if (fn(x)) { return true; } return !!(mt && isArr(mt.list) && mt.list.some(function (e) { return fn(e.perf); })); }
  // 録り直す・補正するクリップ: えらんでいるクリップ（弾いたもの）→ なければ いちばん後ろのトラックの いちばん後ろの弾いたクリップ
  function lastLive(p, sel) {
    var l = liveClips(p), i;
    if (sel && sel.kind === "clip") { for (i = 0; i < l.length; i++) { if (l[i].clip.id === sel.id) { return l[i]; } } }
    return l.length ? l[l.length - 1] : null;
  }
  function flowSteps(p) {
    var XX = X(), live = liveClips(p);
    return [
      { k: "chord", icon: "&#x1F3BC;", name: "コード", done: !!(XX && Object.keys(XX.songChords(p)).length) },
      { k: "band", icon: "&#x1F3B8;", name: "バンド", done: p.tracks.some(function (t) { return t.ext && t.ext.band; }) },
      { k: "play", icon: "&#x1FA95;", name: "弾く", done: live.length > 0 },
      { k: "punch", icon: "&#x2702;&#xFE0F;", name: "録り直す", done: live.some(function (z) { return takesAny(z.clip, function (x) { return !!(x && x.punch); }); }), opt: true },
      { k: "qz", icon: "&#x1F3AF;", name: "補正", done: live.some(function (z) { return takesAny(z.clip, function (x) { return !!(x && x.qz); }); }), opt: true },
      { k: "midi", icon: "&#x1F4E4;", name: "MIDI", done: false }
    ];
  }
  function flowHtml(p) {
    var st = flowSteps(p), nx = -1, i, x = '<div class="dfl" role="navigation" aria-label="演奏で作る"><span class="dfl-t">&#x1F98D; 演奏で作る</span>';
    for (i = 0; i < st.length; i++) { if (!st[i].done && !st[i].opt && nx < 0) { nx = i; } }
    for (i = 0; i < st.length; i++) { x += (i ? '<span class="dfl-ar">&#x203A;</span>' : '') + '<button class="modal-btn dfl-b' + (st[i].done ? ' dfl-done' : '') + (i === nx ? ' dfl-next' : '') + '" data-flow="' + st[i].k + '"' + (i === nx ? ' aria-current="step"' : '') + '>' + (st[i].done ? '&#x2705;' : '') + st[i].icon + ' ' + st[i].name + '</button>'; }
    return x + '</div>';
  }

  // §347 A49: 🔁 差しかえ（🎄）から、そのセクションだけをバンドで差しかえる
  function openSec(secId) { ui.view = "secs"; ui.ssel = secId; ui.rng = { kind: "secs", secs: [secId], bar: 1, bars: 8 }; ui.plan = null; ui.msg = "「セクションごと」の表と、この部分だけのパターンを変えて「🔍 見本を作る」→ 確定（このセクションだけ作りなおします）"; }
  function secStrum(p, sec) { var out = []; p.tracks.forEach(function (t) { t.clips.forEach(function (c) { if (isStrum(c) && c.start >= sec.tick && c.start < sec.tick + sec.len) { out.push({ track: t, clip: c, state: clipState(c) }); } }); }); return out; }
  // テンプレート・伴奏ジェネレーターで作ったトラック（バンドのトラックではない・バンドは変えない）
  function tplTracks(p) { return p.tracks.filter(function (t) { return !(t.ext && t.ext.band) && t.clips.some(function (c) { return c.ext && c.ext.xgen && !(c.ext && c.ext.band); }); }); }

  window.UGBand = {
    VERSION: 1, PARTS: PARTS, DEF: DEF, REC: REC, KEYS_OK: KEYS_OK,
    defCfg: defCfg, cleanCfg: cleanCfg, eff: eff, rangeOf: rangeOf, blocksOf: blocksOf, resolvePat: resolvePat, chordAt: chordAt,
    isBand: isBand, isStrum: isStrum, splitClip: splitClip, clipState: clipState, STATE_LBL: STATE_LBL, bandTrack: bandTrack, cutOut: cutOut, putStrum: putStrum,
    run: run, plan: plan, apply: apply, regenStrum: regenStrum, recApply: recApply,
    openSec: openSec, secStrum: secStrum, tplTracks: tplTracks,
    liveClips: liveClips, lastLive: lastLive, flowSteps: flowSteps, flowHtml: flowHtml,
    ui: function () { return ui; }, tab: tab, act: act, bind: bind, hear: hear, stopHear: stopHear, leave: leave
  };
})();
