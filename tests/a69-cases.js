// §353 A69: 歌メロ連動 OFF の基準（旧版と同じ MIDI か）の曲と設定の一覧。テストのスイートではない（run.js には入れない）
"use strict";
var crypto = require("crypto");
function sha(s) { return crypto.createHash("sha256").update(s).digest("hex").slice(0, 32); }
// 曲 × スタイル × 案（雰囲気・複雑さ・主役・盛り上がりも少し変える）
function list() {
  var out = [], STY = { "12/8": ["pop", "acoustic", "ballad", "rock", "b68", "gospel"], "4/4": ["pop", "acoustic", "ballad", "rock", "gospel"], "3/4": ["pop", "ballad"] };
  var MT = { "12/8": [12, 8], "4/4": [4, 4], "3/4": [3, 4] }, PL = ["simple", "std", "rich"], MOOD = ["bright", "calm", "emo", "power"];
  Object.keys(STY).forEach(function (mk) {
    ["a69", true].forEach(function (mel) {
      if (mk === "3/4" && mel === "a69") { return; } // 基準のメロディは 4 拍子
      STY[mk].forEach(function (st, si) {
        PL.forEach(function (pl, pi) {
          var set = { style: st, plan: pl, mood: MOOD[(si + pi) % 4], cx: (si + pi) % 3, lead: pi === 2 ? "melody" : "auto", arc: ["std", "build", "big"][pi], dev: si % 4 !== 3, seed: 1 + si * 3 + pi };
          out.push({ id: mk + "|" + (mel === "a69" ? "a69" : "m65") + "|" + st + "|" + pl, boot: { meter: MT[mk], melody: mel }, set: set });
        });
      });
    });
  });
  return out;
}
// バンドのトラックの音符・演奏の情報（ID・時刻は入れない）の指紋
function sig(proj) {
  var o = {};
  proj.tracks.forEach(function (t) {
    if (!t.ext || !t.ext.band) { return; }
    o[t.ext.band] = t.clips.map(function (c) { var b = c.ext.band || {}, x = c.ext.xgen || {}; return [c.start, c.len, c.notes, c.ext.perf ? c.ext.perf.str : null, x.pat || b.pat || "", x.dens !== undefined ? x.dens : b.dens]; });
  });
  return sha(JSON.stringify(o));
}
// ---------- 計測（§353 A69: 数値の確かめ。音楽の良し悪しは耳で別に確かめる）----------
// アプリの解析（UGArr.melodyMap）を使わずに、主旋律の鳴っている区間と休符を数える（テストが実装をなぞらないように）
function melNotes(proj, name) { var out = []; proj.tracks.forEach(function (t) { if (t.name !== (name || "歌メロ")) { return; } t.clips.forEach(function (c) { c.notes.forEach(function (n) { var rel = n[0] - (c.offset || 0); if (rel >= 0 && rel < c.len) { out.push([c.start + rel, Math.min(c.start + rel + n[1], c.start + c.len), n[2]]); } }); }); }); return out.sort(function (a, b) { return a[0] - b[0] || a[2] - b[2]; }); }
function busyOf(ns) { var out = []; ns.forEach(function (n) { var l = out[out.length - 1]; if (l && n[0] <= l[1]) { l[1] = Math.max(l[1], n[1]); } else { out.push([n[0], n[1]]); } }); return out; }
function gapsOf(busy, end) { var out = [], cur = 0; busy.forEach(function (b) { if (b[0] > cur) { out.push([cur, b[0]]); } cur = Math.max(cur, b[1]); }); if (end > cur) { out.push([cur, end]); } return out; }
function notesOf(proj, pid) { var out = []; proj.tracks.forEach(function (t) { if (!t.ext || t.ext.band !== pid) { return; } t.clips.forEach(function (c) { c.notes.forEach(function (n) { out.push([c.start + n[0] - (c.offset || 0), n[1], n[2], n[3]]); }); }); }); return out.sort(function (a, b) { return a[0] - b[0] || a[2] - b[2]; }); }
function inter(a0, a1, b0, b1) { return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)); }
// 飾り（ベル・ハープ）: n ＝ 音の数・over ＝ 歌が鳴っている所に 30 tick より長く重なる音の割合・inGap ＝ 休符の中に収まる音の割合・late ＝ 次の歌の発音の 120 tick 前をこえて鳴る休符の音・gapsResp ＝ 1 拍以上の休符のうち飾りが始まるものの数／その休符の数
function decor(proj, mel, beat, end, parts) {
  var busy = busyOf(mel), gaps = gapsOf(busy, end), on = mel.map(function (n) { return n[0]; }), ns = [], over = 0, ing = 0, late = 0;
  (parts || ["bell", "harp"]).forEach(function (pid) { ns = ns.concat(notesOf(proj, pid)); });
  ns.forEach(function (n) {
    var a = n[0], b = n[0] + Math.max(1, n[1]), ov = 0;
    busy.forEach(function (z) { ov += inter(a, b, z[0], z[1]); });
    if (ov > 30) { over++; }
    if (gaps.some(function (g) { return a >= g[0] && b <= g[1]; })) { ing++; }
    var nx = on.filter(function (t) { return t > a; })[0];
    if (nx !== undefined && !busy.some(function (z) { return a >= z[0] && a < z[1]; }) && b > nx - 120) { late++; }
  });
  var big = gaps.filter(function (g) { return g[1] - g[0] >= beat && g[1] < end; }), resp = big.filter(function (g) { return ns.some(function (n) { return n[0] >= g[0] && n[0] < g[1]; }); }).length;
  return { n: ns.length, over: ns.length ? over / ns.length : 0, inGap: ns.length ? ing / ns.length : 0, late: late, gapsResp: resp, gapsBig: big.length };
}
// セクションごとの 1 小節あたりの発音の数
function secDens(proj, M, pid) { var ns = notesOf(proj, pid), out = {}; M.sectionsOf(proj).forEach(function (z) { var on = []; ns.forEach(function (n) { if (n[0] >= z.tick && n[0] < z.tick + z.len && on.indexOf(n[0]) < 0) { on.push(n[0]); } }); out[z.name] = Math.round(on.length / Math.max(1, z.len / M.ticksPerBar(M.meterAt(proj, z.tick))) * 100) / 100; }); return out; }
// 和音の楽器が歌と同じ高さか上で鳴る割合（歌が鳴っているあいだ）
function above(proj, mel, parts) { var n = 0, k = 0; parts.forEach(function (pid) { notesOf(proj, pid).forEach(function (q) { var lo = 999; mel.forEach(function (m) { if (inter(q[0], q[0] + Math.max(1, q[1]), m[0], m[1]) > 30) { lo = Math.min(lo, m[2]); } }); if (lo < 999) { k++; if (q[2] >= lo) { n++; } } }); }); return { share: k ? n / k : 0, n: n, k: k }; }
function sigOf(proj, pid) { return sha(JSON.stringify(notesOf(proj, pid))); }
module.exports = { list: list, sig: sig, melNotes: melNotes, busyOf: busyOf, gapsOf: gapsOf, notesOf: notesOf, decor: decor, secDens: secDens, above: above, sigOf: sigOf };
