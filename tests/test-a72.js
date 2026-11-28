// §354 A72 Cubasis 3 への引き継ぎの改善（書き出した MIDI を読みもどして確かめる・音色・MIDI に入るもの・つなぎで置きかえた音・編曲・iPhone の保存・Cubasis の注意）
"use strict";
var H = require("./harness");
var S0 = require("./arr-song");
var C = require("./a69-cases");
var ok = H.ok, J = S0.J;

module.exports = async function () {
  H.suite("a72");
  var SECS = [["Aメロ", 4], ["Bメロ", 4], ["サビ", 4], ["ラストサビ", 4]];
  var S = S0.boot({ meter: [12, 8], melody: "a69", secs: SECS }), D = S.D, M = S.M, W = S.W;
  ok(!!(D.handoff && typeof D.handoff.check === "function"), "UGDaw.handoff.check exists");
  var ra = S.apply({ style: "pop", plan: "rich", mood: "bright", cx: 1, lead: "auto", arc: "std", dev: true, seed: 1, ml: "nat", mx: 1 });
  ok(ra.ok && S.p().ext.xmLinks && Object.keys(S.p().ext.xmLinks).length > 0, "song: 🪄 自然 ＋ 🎶 with fills at the section borders");
  // 録音のトラック・音符の無い MIDI のトラック・ミュートのトラック
  var p = S.p(), au = M.newTrack(p, "歌（録音）", M.synthInstrument("pad")); au.kind = "audio"; au.type = "audio";
  var em = M.newTrack(p, "空のトラック", M.synthInstrument("lead")); M.newMidiClip(p, em, 0, 5760, [], "空");
  var mu = S.part("str") || S.part("piano"); mu.mute = true; D.markDirty();
  var keep = J(D.project());

  // ---------- 1. 書き出した MIDI を読みもどして確かめる ----------
  var ck = D.handoff.check();
  ok(ck && ck.ok && ck.items.length >= 6 && ck.items.every(function (x) { return x.ok; }), "check: the exported MIDI read back agrees with the sheet (format, PPQ, tracks, names, notes, tempo, meter, markers)", ck && ck.items.filter(function (x) { return !x.ok; }));
  var kinds = ck.items.map(function (x) { return x.k; }).join(",");
  ok(/format/.test(kinds) && /ppq/.test(kinds) && /tracks/.test(kinds) && /names/.test(kinds) && /notes/.test(kinds) && /tempo/.test(kinds) && /meter/.test(kinds) && /markers/.test(kinds), "check covers format, ppq, tracks, names, notes, tempo, meter, markers", kinds);
  // 壊れた MIDI を渡すと ✕ になる（確かめが本当に比べている）
  var ex = M.midiExport(D.project()), bad = ex.bytes.slice(); var bi = bad.indexOf(0x51); bad[bi + 3] = (bad[bi + 3] + 7) & 255;
  var ck2 = D.handoff.check(bad);
  ok(ck2 && !ck2.ok && ck2.items.some(function (x) { return x.k === "tempo" && !x.ok; }), "check: a MIDI with a different tempo is reported (not just trusted)", ck2 && ck2.items.filter(function (x) { return !x.ok; }).map(function (x) { return x.k; }));

  // ---------- 2. トラックの名前と音色 ----------
  var info = D.handoff.info(), rd = M.midiParse(new Uint8Array(ex.bytes));
  var mid = info.tracks.filter(function (t) { return t.midi; });
  ok(mid.length === rd.trks.length - 1 && mid.every(function (t, i) { var tr = rd.trks[i + 1], ch = t.midi.ch - 1; return t.midi.drum ? t.midi.gm === null && /ドラム/.test(t.midi.gmName) : (tr.prog[ch] === t.midi.gm && typeof t.midi.gmName === "string" && t.midi.gmName.length > 0); }), "each MIDI track: GM program number and name are the ones in the file (drums: GM drums on 10ch)", mid.slice(0, 3).map(function (t) { return [t.name, t.midi.ch, t.midi.gm, t.midi.gmName]; }));
  ok(mid.every(function (t) { return typeof t.midi.snd === "string"; }) && mid.some(function (t) { return t.midi.snd.length > 0; }), "each MIDI track: the Gorilla sound name too (to pick a similar sound in Cubasis)");
  ok(mid.every(function (t) { return !/&#x|&[a-z]+;|</.test(t.midi.snd); }) && !/&#x/.test(D.handoff.text()) && !/&amp;#x/.test(D.handoff.html()), "sound names are plain text (no HTML entities in the sheet, no double escaping on the screen)", mid.map(function (t) { return t.midi.snd; }).slice(0, 4));
  // MIDI に入るもの・入らないもの
  var exA = info.excluded.filter(function (x) { return x.name === "歌（録音）"; })[0], exE = info.excluded.filter(function (x) { return x.name === "空のトラック"; })[0];
  ok(exA && /録音/.test(exA.why) && /ステム/.test(exA.why) && exE && /音符/.test(exE.why), "MIDI targets: the recording (→ stems) and the empty MIDI track are listed as not in the MIDI, with reasons", info.excluded);
  var tm = info.tracks.filter(function (t) { return t.name === mu.name; })[0];
  ok(tm && tm.mute && tm.midi && /ミュート/.test(D.handoff.text()), "a muted track is in the MIDI and the sheet says it is muted here (Cubasis will play it)");

  // ---------- 3. つなぎ（フィル）で置きかえた音 ----------
  var fills = info.fills;
  ok(fills && fills.length > 0 && fills.every(function (f) { return f.n > 0 && f.sec && f.track && f.bar > 0; }), "fills: each section border lists how many original notes the fill replaces", fills && fills.slice(0, 2));
  var drumT = S.part("drums"), raw = 0; drumT.clips.forEach(function (c) { c.notes.forEach(function (n) { var rel = n[0] - (c.offset || 0); if (rel >= 0 && rel < c.len) { raw++; } }); });
  var dExp = mid.filter(function (t) { return t.name === drumT.name; })[0].midi.notes, dMask = fills.filter(function (f) { return f.track === drumT.name; }).reduce(function (a, f) { return a + f.n; }, 0);
  ok(dExp + dMask === raw && dMask > 0, "drums: notes in the MIDI + notes replaced by fills = the notes in the clips", [dExp, dMask, raw]);
  ok(fills.every(function (f) { return f.by && f.byN > 0; }), "…and which 🔗 fill track plays instead (with its note count)", fills.slice(0, 2).map(function (f) { return [f.by, f.byN]; }));

  // ---------- 4. 編曲（🪄）と、歌メロ連動の伴奏が MIDI に入っていること ----------
  ok(info.arr && /ポップス/.test(info.arr) && /自然/.test(info.arr) && /応答と勢い/.test(info.arr), "the sheet names the 🪄 arrangement (style, 歌メロ連動 自然, 🎶)", info.arr);
  var bellT = S.part("bell"), bellRaw = bellT ? C.notesOf(D.project(), "bell").map(function (n) { return n[0]; }) : [], bi2 = mid.map(function (t) { return t.name; }).indexOf(bellT ? bellT.name : "?");
  var bellMidi = bi2 >= 0 ? rd.trks[bi2 + 1].notes.map(function (n) { return n[0]; }) : [];
  ok(bellT && bellRaw.length > 0 && J(bellMidi.slice().sort(function (a, b) { return a - b; })) === J(bellRaw.slice().sort(function (a, b) { return a - b; })), "the bell notes of 歌メロ連動 are in the MIDI at the same ticks (" + bellRaw.length + ")");
  var melIdx = mid.map(function (t) { return t.name; }).indexOf("歌メロ"), melN = melIdx >= 0 ? rd.trks[melIdx + 1].notes : [], busy = C.busyOf(melN.map(function (n) { return [n[0], n[0] + n[1], n[2]]; }));
  var overN = bellMidi.filter(function (t) { return busy.some(function (z) { return t >= z[0] - 30 && t < z[1]; }); }).length;
  ok(melN.length === 121 && overN === 0, "in the MIDI file too, no bell note starts while the melody sings", [melN.length, overN]);

  // ---------- 5. 文字のシート・画面 ----------
  var txt = D.handoff.text();
  ok(/■ MIDI に入るもの・入らないもの/.test(txt) && /■ MIDI のトラック名と音色/.test(txt) && /■ つなぎ（フィル）で置きかえた音/.test(txt) && /■ 編曲/.test(txt) && /■ iPhone/.test(txt) && /■ Cubasis 3 で再現するときの注意/.test(txt), "text sheet: new sections (MIDI targets, names and sounds, fills, arrangement, iPhone, Cubasis notes)");
  ok(/確かめていません/.test(txt) && /"ファイル"に保存|「ファイル」に保存/.test(txt) && /12\/8/.test(txt), "…the iPhone steps and the Cubasis notes say they are not checked on the real device; 12/8 is mentioned for this song");
  ok(/読みもどして確かめました/.test(txt) && txt.indexOf("\r\n") > 0, "…and the read-back check result is in the sheet");
  var html = D.handoff.html();
  ok(/data-pj="hoSheet"/.test(html) && /data-pj="hoMidi"/.test(html) && /dp-hcheck/.test(html) && /dp-htracks/.test(html) && /<details/.test(html), "screen: the check result, the MIDI track table and a folded iPhone guide (the old buttons stay)");
  ok(/歌（録音）/.test(html) && /空のトラック/.test(html) && /つなぎ/.test(html), "screen: what is not in the MIDI and the fills are shown");
  ok(J(D.project()) === keep, "making the info, the sheet, the screen and the check does not change the song");
  // スイング（4/4）
  var S4 = S0.boot({ meter: [4, 4], melody: "a69", secs: SECS }); S4.p().ext.xmGroove = 60; S4.apply({ style: "pop", plan: "std", mood: "bright", cx: 1, lead: "auto", arc: "std", dev: true, seed: 1 });
  var t4 = S4.D.handoff.text();
  ok(/スイング/.test(t4) && /クオンタイズ/.test(t4) && !/12\/8 の曲/.test(t4), "a 4/4 song with groove 60: the sheet says the swing is in the note positions (do not quantize again)");
  // 曲がからのとき
  var E = S0.boot({ meter: [4, 4], melody: false, secs: SECS }), ce = E.D.handoff.check();
  ok(ce && !ce.ok && /音符/.test(ce.why || ""), "a song without notes: the check explains why", ce);
};
