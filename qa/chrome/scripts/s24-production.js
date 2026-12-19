// S24: 12/8・16 小節の制作シナリオ（いまある機能だけ・画面の操作で）＋ 操作の数・画面の切りかえの記録
"use strict";
var L = require("../lib/lib"), ok = L.ok, P = require("../lib/prodlib"), fs = require("fs"), path = require("path");
var MOB = !process.env.PC, UPTO = Number(process.env.UPTO || 99);
(async function () {
  var B = await L.start({ mobile: MOB, http: MOB ? 8811 : 8812, cdp: MOB ? 9521 : 9522 }), Q = P(B), tap = Q.tap, pick = Q.pick, input = Q.input;
  function J(o) { return JSON.stringify(o); }
  async function ev(js) { return B.ev(js); }
  try {
    console.log("S24 production (" + (MOB ? "390px" : "PC Studio") + ")");
    if (!MOB) { await ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    // ---------- 1. 曲を作る（12/8・セクション）----------
    Q.stage("1 曲を作る（12/8・BPM・セクション）");
    await tap("📁 曲", "[data-go-proj]"); await tap("🆕 新しい曲", '[data-pj="new"]', 600);
    await tap("🎄 制作", '[data-ar="xmas"]', 500); await tap("🥁 グルーヴのタブ", '[data-xtab="groove"]');
    await tap("12/8", '[data-xmeter="12/8"]'); await tap("🆕 12/8 の新しい曲", '[data-xm="mNew"]', 800);
    await tap("← もどる", '[data-xm="back"]', 500);
    await tap("🎼 曲の構成", '[data-ar="sections"]', 400);
    await tap("＋ セクション", '[data-sx="add"]'); await tap("Aメロ", '[data-sn="Aメロ"]'); await tap("＋ 足す", '[data-sx="save"]', 400);
    await tap("＋ セクション", '[data-sx="add"]'); await tap("Bメロ", '[data-sn="Bメロ"]');
    var b2 = Number(await ev("(document.querySelector('[data-sf=\"barv\"]')||{}).textContent.replace(/[^0-9]/g,'')"));
    var k; for (k = b2; k < 5; k++) { await tap("小節 ＋", '[data-sf="bar+"]', 150); }
    await tap("＋ 足す", '[data-sx="save"]', 400);
    await tap("＋ セクション", '[data-sx="add"]'); await tap("サビ", '[data-sn="サビ"]');
    var b3 = Number(await ev("(document.querySelector('[data-sf=\"barv\"]')||{}).textContent.replace(/[^0-9]/g,'')"));
    for (k = b3; k < 9; k++) { await tap("小節 ＋", '[data-sf="bar+"]', 150); }
    for (k = 4; k < 8; k++) { await tap("長さ ＋", '[data-sf="bars+"]', 150); }
    await tap("＋ 足す", '[data-sx="save"]', 400);
    await tap("← アレンジ", '[data-sx="back"]', 400);
    var s1 = JSON.parse(await ev("(function(){var p=UGDaw.project(), M=UGDawModel; return JSON.stringify({m:M.meterAt(p,0), bpm:M.bpmAt(p,0), secs:M.sectionsOf(p).map(function(s){var b=M.tickToBar(p,s.tick).bar; return s.name+':'+b+'+'+Math.round(s.len/M.ticksPerBar(M.meterAt(p,s.tick)));})});})()"));
    ok(s1.m.num === 12 && s1.m.den === 8 && J(s1.secs) === J(["Aメロ:1+4", "Bメロ:5+4", "サビ:9+8"]), "12/8 song with Aメロ 1-4 / Bメロ 5-8 / サビ 9-16", s1);
    if (UPTO <= 1) { throw new Error("STOP"); }
    // ---------- 2. コード ----------
    Q.stage("2 コード（C→Am→F→G）");
    await tap("🦍 🎼 コード", '[data-flow="chord"]', 500);
    console.log("DBG chord bars:", await ev("[].slice.call(document.querySelectorAll('[data-xcbar]')).length"), "key:", await ev("JSON.stringify([(document.querySelector('[data-xckey]')||{}).value, [].slice.call((document.querySelector('[data-xckey]')||{options:[]}).options).slice(0,3).map(function(o){return o.value+'='+o.textContent;})])"));
    await tap("小節 1", '[data-xcbar="0"]'); await tap("小節 16", '[data-xcbar="15"]');
    await pick("進行 I–vi–IV–V", "[data-xcprog]", "p1"); await tap("進行で埋める", '[data-xm="cFill"]');
    await tap("確定", '[data-xm="cApply"]', 400);
    var ch = JSON.parse(await ev("JSON.stringify({c: UGXmas.songChords(UGDaw.project()), k: UGXmas.songKey(UGDaw.project())})"));
    ok(Object.keys(ch.c).length === 16 && ch.c["0"] === "I" && ch.c["1"] === "vi" && ch.c["2"] === "IV" && ch.c["3"] === "V" && ch.c["15"] === "V" && ch.k.key === 0, "chords: 16 bars of C Am F G (key C)", ch);
    if (UPTO <= 2) { throw new Error("STOP"); }
    // ---------- 3. バンド ----------
    Q.stage("3 🎸 バンド伴奏");
    await tap("← もどる", '[data-xm="back"]', 400); await tap("🦍 🎸 バンド", '[data-flow="band"]', 500);
    await tap("見本", '[data-xb="plan"]', 600); await tap("作る", '[data-xb="apply"]', 800);
    var bd = JSON.parse(await ev("(function(){var p=UGDaw.project(), B=UGBand; return JSON.stringify(['drums','bass','piano','gtr','uke'].map(function(k){var t=B.bandTrack(p,k); return k+':'+(t?t.clips.length+'/'+t.clips.map(function(c){return c.notes.length;}).join(','):'-');}));})()"));
    ok(bd.filter(function (x) { return /:3\//.test(x); }).length === 4, "band: drums / bass / piano / guitar × 3 sections (12/8)", bd);
    if (UPTO <= 3) { throw new Error("STOP"); }
    Q.stage("4 🪕 ウクレレを弾いて録る（Aメロ 1〜4）");
    await tap("🪕 弾いて重ねる", '[data-xb="toPlay"]', 600);
    var CH = ["C", "Am", "F", "G"];
    // 12/8・BPM 120: 1 小節 3 秒・付点 4 分 0.75 秒。小節の頭でコードのチップ（演奏）→ 付点 4 分ごとにこする（少しずらす ＝ 人の手）
    function strums(bars, from, jit, dir, last) { var a = [], b, k; for (b = 0; b < bars; b++) { (function (bb) { a.push([bb * 3 - 0.12, async function () { await B.tap('[data-pl="ch:' + CH[(from + bb) % 4] + '"]'); Q.perf(1); }]); })(b); for (k = 0; k < 4; k++) { (function (bb, kk) { a.push([bb * 3 + kk * 0.75 + (jit ? jit[(bb * 4 + kk) % jit.length] : 0), async function () { var fin = !!last && bb === bars - 1 && kk === 3, d = dir && kk % 2 ? "up" : "down"; if (MOB) { var tm = await L.strum(B, d, 5, fin ? last.o : undefined); if (fin) { last.tm = tm; } } else { await L.mstrum(B, d, 5); } Q.perf(1); }]); })(b, k); } } return a; }
    await ev("UGDaw.playp.host.autoLat = function () { return 0; }; UGDawPlay.ui().manual = 0;");
    var gt1 = await L.gtBegin(B); // ジェスチャーのトレース（UG_QA_GTRACE=1 のときだけ）: こすりの録音 → 次の楽器のタップ
    var last1 = { o: { holdMs: L.FLING_HOLD_MS, obs: true } }; // 次の楽器 🎸 の直前のこすりだけ、離す前に指を止める（fling を起こさない）
    await Q.rec("ウクレレ 4 小節", strums(4, 0, [0.02, -0.03, 0.04, 0.0, -0.02, 0.03], false, last1));
    console.log("   last strum before nInst-gtr: " + J(last1.tm || null));
    var u1 = JSON.parse(await ev("(function(){var l=UGDawPlay.ui().last, f=l?UGDawModel.findClip(UGDaw.project(), l.cid):null; return JSON.stringify(f?{cid:f.clip.id, start:f.clip.start, len:f.clip.len, n:f.clip.notes.length, perf:UGDawPlay.perfState(f.clip), track:f.track.name}:null);})()"));
    ok(u1 && u1.start === 0 && u1.len === 4 * 5760 && u1.n >= 48 && u1.perf === "ok", "ukulele recorded: a new 4-bar 12/8 clip with string data", u1);
    var UKE = u1.cid;
    if (UPTO <= 4) { throw new Error("STOP"); }
    Q.stage("5 ギター・ピアノ・ベース・ドラムを足す");
    async function visKeys(attr) { return JSON.parse(await ev("JSON.stringify([].slice.call(document.querySelectorAll('[" + attr + "]')).filter(function(e){var r=e.getBoundingClientRect(); return r.width>0&&r.height>0;}).map(function(e){return e.getAttribute('" + attr + "');}))")); }
    await tap("次の楽器 🎸", '[data-pl="nInst:gtr"]', 400, { obs: true, need: true, gt: gt1, label: "nInst-gtr" });
    var c0 = await ev("JSON.stringify(UGDaw.state().cue)"); void c0;
    var gt2 = await L.gtBegin(B);
    await Q.rec("ギター 4 小節", strums(4, 0, [0.03, -0.02, 0.01, 0.04], true));
    var gtrc = JSON.parse(await ev("(function(){var l=UGDawPlay.ui().last, f=l?UGDawModel.findClip(UGDaw.project(), l.cid):null; return JSON.stringify(f?{n:f.clip.notes.length, inst:f.clip.ext.perf.inst, perf:UGDawPlay.perfState(f.clip)}:null);})()"));
    ok(gtrc && gtrc.inst === "gtr" && gtrc.n >= 60 && gtrc.perf === "ok", "guitar recorded (new track, string data)", gtrc);
    // 鍵盤・パッドを押す（スマホ ＝ 指で同時に・PC ＝ マウスで 1 つ）
    async function hit(sels, hold) {
      var pts = [], i; for (i = 0; i < sels.length; i++) { var q = await B.pos(sels[i]); pts.push({ x: q.x, y: q.y }); }
      if (MOB) { await B.touch("touchStart", pts); await B.sleep(hold * 1000); await B.touch("touchEnd", []); }
      else { await B.mouse("mouseMoved", pts[0].x, pts[0].y); await B.mouse("mousePressed", pts[0].x, pts[0].y); await B.sleep(hold * 1000); await B.mouse("mouseReleased", pts[0].x, pts[0].y); }
      Q.perf(1);
    }
    function keysOf(list) { return list.map(function (m) { return '[data-k="m:' + m + '"]'; }); }
    var PCH = { C: [60, 64, 67], Am: [60, 64, 69], F: [60, 65, 69], G: [62, 67, 71] }, ROOT = { C: 36, Am: 45, F: 41, G: 43 };
    await tap("次の楽器 🎹", '[data-pl="nInst:piano"]', 400, { obs: true, gt: gt2, label: "nInst-piano" }); await ev("(document.querySelector('[data-k=\"m:60\"]')||document.body).scrollIntoView({block:'center'})");
    var pa = [], b; for (b = 0; b < 4; b++) { (function (bb) { [0, 1.5].forEach(function (o) { pa.push([bb * 3 + o + 0.02, async function () { await hit(keysOf(PCH[CH[bb]]), 1.2); }]); }); })(b); }
    await Q.rec("ピアノ 4 小節", pa);
    var pnc = JSON.parse(await ev("(function(){var l=UGDawPlay.ui().last, f=l?UGDawModel.findClip(UGDaw.project(), l.cid):null; return JSON.stringify(f?{n:f.clip.notes.length, inst:f.clip.ext.perf.inst}:null);})()"));
    ok(pnc && pnc.inst === "piano" && pnc.n >= 8, "piano recorded (" + (MOB ? "3-note chords by 3 fingers" : "root only by the mouse") + ")", pnc);
    await tap("次の楽器 🔊", '[data-pl="nInst:bass"]', 400, { obs: true, label: "nInst-bass" }); await ev("(document.querySelector('[data-k=\"m:36\"]')||document.body).scrollIntoView({block:'center'})");
    var ba = []; for (b = 0; b < 4; b++) { (function (bb) { [0, 0.75, 1.5, 2.25].forEach(function (o) { ba.push([bb * 3 + o - 0.01, async function () { await hit(keysOf([ROOT[CH[bb]]]), 0.55); }]); }); })(b); }
    await Q.rec("ベース 4 小節", ba);
    var bsc = JSON.parse(await ev("(function(){var l=UGDawPlay.ui().last, f=l?UGDawModel.findClip(UGDaw.project(), l.cid):null; return JSON.stringify(f?{n:f.clip.notes.length, inst:f.clip.ext.perf.inst}:null);})()"));
    ok(bsc && bsc.inst === "bass" && bsc.n >= 14, "bass recorded", bsc);
    await tap("次の楽器 🥁", '[data-pl="nInst:drum"]', 400, { obs: true, label: "nInst-drum" }); await ev("(document.querySelector('[data-dr=\"36\"]')||document.body).scrollIntoView({block:'center'})");
    var da = []; for (b = 0; b < 4; b++) { (function (bb) { [0, 0.75, 1.5, 2.25].forEach(function (o, i) { da.push([bb * 3 + o, async function () { await hit(['[data-dr="42"]', i % 2 ? '[data-dr="38"]' : '[data-dr="36"]'], 0.08); }]); }); })(b); }
    await Q.rec("ドラム 4 小節", da);
    var drc = JSON.parse(await ev("(function(){var l=UGDawPlay.ui().last, f=l?UGDawModel.findClip(UGDaw.project(), l.cid):null; return JSON.stringify(f?{n:f.clip.notes.length, inst:f.clip.ext.perf.inst}:null);})()"));
    ok(drc && drc.inst === "drum" && drc.n >= 16, "drums recorded (" + (MOB ? "hat + kick/snare together" : "one pad per hit by the mouse") + ")", drc);
    if (UPTO <= 5) { throw new Error("STOP"); }
    // ---------- 6. ウクレレに戻って別テイク・聞きくらべ ----------
    Q.stage("6 ウクレレの別テイク・聞きくらべ");
    var ukTid = await ev("UGDawModel.findClip(UGDaw.project(), " + J(UKE) + ").track.id");
    await tap("ウクレレ", '[data-pl="inst:uke"]', 300); await pick("録るトラック（ウクレレ）", ".dpl-trk", ukTid, 300); await tap("🎞️ 別テイク", '[data-pl="mode:take"]', 300);
    await Q.rec("ウクレレ テイク B", strums(4, 0, [-0.02, 0.05, -0.01, 0.02], true));
    var tk = JSON.parse(await ev("JSON.stringify(UGDawPlay.takesOf(UGDawModel.findClip(UGDaw.project(), " + J(UKE) + ").clip))"));
    ok(tk.ok && tk.list.length === 2 && tk.cur === "B", "take B added on the ukulele clip", tk.list && tk.list.map(function (x) { return x.id; }));
    await tap("▶ テイク A を聞く", '[data-pl="th:A"]', 1200); await tap("▶ テイク B を聞く", '[data-pl="th:B"]', 1200);
    await tap("✔ テイク A を使う", '[data-pl="tu:A"]', 300);
    ok(JSON.parse(await ev("JSON.stringify(UGDawPlay.takesOf(UGDawModel.findClip(UGDaw.project(), " + J(UKE) + ").clip).cur)")) === "A", "compared A / B by ear-play buttons and chose A");
    // ---------- 7. 部分録り直し（2 小節目）----------
    Q.stage("7 部分録り直し（2 小節目）");
    var npn = await ev("!!document.querySelector('[data-pl=\"nPunch:2\"]')"), gt3 = await L.gtBegin(B), last3 = { o: { holdMs: L.FLING_HOLD_MS, obs: true } }; // 🎯 50% の直前のこすりだけ、離す前に指を止める
    if (npn) { await tap("この小節だけ 2", '[data-pl="nPunch:2"]', 100); var pr = await L.waitRec(B, "count"), pk; for (pk = 0; pk < 4; pk++) { await L.until(B, pr.t0 + pk * 0.75 + 0.01, 0.03); if (pk === 0) { await B.tap('[data-pl="ch:Am"]'); Q.perf(1); } if (MOB) { var tm3 = await L.strum(B, "down", 5, pk === 3 ? last3.o : undefined); if (pk === 3) { last3.tm = tm3; } } else { await L.mstrum(B, "down", 5); } Q.perf(1); } await L.waitRec(B, null, 30000); await B.sleep(300); }
    else { await tap("✂️ 一部を録り直す", '[data-pl="mode:punch"]', 300); await pick("何小節目から 2", ".dpl-pbar", "2"); await Q.rec("2 小節目", strums(1, 1, [0.01], false, last3)); }
    console.log("   last strum before nQz-50: " + J(last3.tm || null));
    tk = JSON.parse(await ev("JSON.stringify(UGDawPlay.takesOf(UGDawModel.findClip(UGDaw.project(), " + J(UKE) + ").clip))"));
    ok(tk.ok && tk.list.length === 3 && tk.cur === "C", "punch on bar 2 = new take C (A and B kept)", { list: tk.list && tk.list.map(function (x) { return x.id; }), cur: tk.cur, way: npn ? "nPunch:2 (1 tap)" : "mode:punch" });
    // ---------- 8. タイミング補正（A48）----------
    Q.stage("8 タイミング補正 50%");
    await tap("🎯 すぐ補正 50%", '[data-pl="nQz:50"]', 400, { obs: true, need: true, gt: gt3, label: "nQz-50" });
    var qz = JSON.parse(await ev("(function(){var c=UGDawModel.findClip(UGDaw.project(), " + J(UKE) + ").clip, q=UGDawPlay.qzOf(c); return JSON.stringify(q?{amt:q.amt, grid:q.grid, n:q.moves.length}:null);})()"));
    ok(qz && qz.amt === 50 && qz.n > 0, "A48 correction 50% on take C (12/8)", qz);
    if (UPTO <= 8) { throw new Error("STOP"); }
    // ---------- 9. 🌊 ノリ（ウクレレ → バンドの 12 クリップ）----------
    Q.stage("9 🌊 ノリ（バンドの 4 パート × 3 セクション）");
    await tap("🌊 を開く", ".dpl-gv > summary", 300);
    await pick("元（弾いたウクレレ）", ".dpl-gvsrc", "c:" + UKE, 300); await tap("元 2 小節", '[data-pl="gvbars:2"]', 200); await tap("強さ 50%", '[data-pl="gva:50"]', 200);
    var targets = JSON.parse(await ev("(function(){var p=UGDaw.project(), B=UGBand, out=[]; ['drums','bass','piano','gtr'].forEach(function(k){B.bandTrack(p,k).clips.forEach(function(c){out.push(c.id);});}); return JSON.stringify(out);})()"));
    var gvok = 0, tI;
    for (tI = 0; tI < targets.length; tI++) { await pick("先 " + (tI + 1), ".dpl-gvcid", targets[tI], 250); await tap("🌊 ノリを入れる " + (tI + 1), '[data-pl="gvapply"]', 300); }
    var gst = JSON.parse(await ev("(function(){var p=UGDaw.project(), B=UGBand, out=[]; ['drums','bass','piano','gtr'].forEach(function(k){B.bandTrack(p,k).clips.forEach(function(c){out.push(B.clipState(c));});}); return JSON.stringify(out);})()"));
    gvok = gst.filter(function (x) { return x === "groove"; }).length;
    ok(gvok >= 9, "🌊 groove (12/8) on band clips: " + gvok + " / " + gst.length + " are 'groove'", gst);
    // ---------- 10. アレンジの変更（🏁 サビを盛り上げ・🎸 作りなおし・🎼 コードの変更）----------
    Q.stage("10 アレンジの変更（起伏・バンド・コード）");
    await tap("← DAW", '[data-pl="back"]', 400); await tap("🎄 制作", '[data-ar="xmas"]', 400); await tap("🏁 仕上げのタブ", '[data-xtab="fin"]', 300);
    var sab = await ev("UGDawModel.sectionsOf(UGDaw.project()).filter(function(s){return s.name==='サビ';})[0].id");
    await tap("サビ いちばん", '[data-xfen="' + sab + ':5"]', 300); await tap("起伏を入れる", '[data-xm="fAdopt"]', 600);
    var est = JSON.parse(await ev("(function(){var p=UGDaw.project(), B=UGBand, out=[]; ['drums','bass','piano','gtr'].forEach(function(k){var c=B.bandTrack(p,k).clips.slice().sort(function(a,b){return a.start-b.start;})[2]; out.push(B.clipState(c));}); return JSON.stringify(out);})()"));
    ok(est.every(function (x) { return x === "groove"; }), "🏁 サビ → 5 (12/8): the grooved サビ clips regenerated, still 'groove'", est);
    await tap("🎸 バンドのタブ", '[data-xtab="band"]', 300); await tap("🎲 シード", '[data-xb="seed"]', 200); await tap("見本", '[data-xb="plan"]', 600);
    var bpTxt = await ev("(document.querySelector('.dxb-plan')||{}).textContent||''");
    await tap("作る", '[data-xb="apply"]', 800);
    var bst2 = JSON.parse(await ev("(function(){var p=UGDaw.project(), B=UGBand, out=[]; ['drums','bass','piano','gtr'].forEach(function(k){B.bandTrack(p,k).clips.forEach(function(c){out.push(B.clipState(c));});}); return JSON.stringify(out);})()"));
    ok(/ノリを入れなおしました/.test(bpTxt) && bst2.filter(function (x) { return x === "groove"; }).length === gvok, "🎸 new seed: plan says the grooves are re-applied; still " + gvok + " grooved clips", bst2);
    await tap("← もどる", '[data-xm="back"]', 400);
    await tap("🦍 🎼 コード（その場）", '[data-flow="chord"]', 400);
    await tap("✕ 閉じる", '[data-ced="close"]', 300);
    await tap("コードの帯 2 小節目", '[data-chordbar="1"]', 400);
    await tap("Dm", '[data-ced="pick:ii"]', 300); await tap("このコードにする", '[data-ced="apply"]', 600);
    var cg = JSON.parse(await ev("(function(){var p=UGDaw.project(), B=UGBand, c=B.bandTrack(p,'piano').clips.slice().sort(function(a,b){return a.start-b.start;})[0], o={}; c.notes.filter(function(n){return n[0]>=5760&&n[0]<11520;}).forEach(function(n){o[n[2]%12]=1;}); return JSON.stringify({ch:UGXmas.songChords(p)['1'], pcs:Object.keys(o).sort(function(a,b){return a-b;}).join(','), st:B.clipState(c)});})()"));
    ok(cg.ch === "ii" && cg.pcs === "2,5,9" && cg.st === "groove", "A19 in-place chord edit (bar 2 Am → Dm, 12/8): band piano bar 2 = D F A, still 'groove'", cg);
    // 取り消し・やりなおし（コードの変更 → ↶ → ↷）
    var cBefore = await ev("JSON.stringify(UGDaw.project().tracks)");
    await tap("↶ 戻す", '[data-ar="undo"]', 400); var cU = JSON.parse(await ev("JSON.stringify(UGXmas.songChords(UGDaw.project())['1'])"));
    await tap("↷ やりなおす", '[data-ar="redo"]', 400); var cR = await ev("JSON.stringify(UGDaw.project().tracks)");
    ok(cU === "vi" && cR === cBefore, "↶ (1 tap) undoes the chord change with its regenerated accompaniment, ↷ (1 tap) redoes it exactly", cU);
    if (UPTO <= 10) { throw new Error("STOP"); }
    // ---------- 11. 書き出し（MIDI・JSON・ZIP）と読みこみ ----------
    Q.stage("11 書き出し・読みこみ（MIDI・JSON・ZIP）");
    var OUT = require("../lib/env").out("s24-out-" + (MOB ? "mobile" : "pc")); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
    await B.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: OUT, eventsEnabled: true });
    await ev("Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })");
    var F = require("./s8-files"), SMF = require(path.join(L.REPO, "tests", "smf-ref"));
    var song0 = await ev("JSON.stringify(UGDaw.project().tracks)"), name0 = await ev("UGDaw.project().name");
    await tap("📁 曲", "[data-go-proj]", 400);
    await tap("📤 MIDI", '[data-pj="midiOut"]', 400); await tap("⬇ MIDI", '.dp-dl[href][download$=".mid"]', 300); var fMid = await F.waitFile(OUT, /\.mid$/);
    await tap("JSON に書き出す", '[data-pj="export"]', 400); var fJson = await F.waitFile(OUT, /\.json$/);
    await tap("ZIP にまとめる", '[data-pj="pack"]', 300); var w; for (w = 0; w < 80 && !(await ev("!!document.querySelector('.dp-dl[download$=\".zip\"]')")); w++) { await B.sleep(200); }
    await tap("⬇ ZIP", '.dp-dl[download$=".zip"]', 300); var fZip = await F.waitFile(OUT, /\.zip$/);
    ok(!!fMid && !!fJson && !!fZip, "MIDI / JSON / ZIP written", [fMid, fJson, fZip].map(function (f) { return f ? path.basename(f) : null; }));
    var smf = SMF.parse(Array.prototype.slice.call(fs.readFileSync(fMid))), nMid = 0, ov = 0; smf.tracks.forEach(function (t) { var pn = SMF.pairNotes(t); nMid += pn.notes.length; ov += pn.overlap; });
    var nn = JSON.parse(await ev("(function(){var p=UGDaw.project(), L=(p.ext||{}).xmLinks||{}, masks=[], all=0, hid=0; Object.keys(L).forEach(function(k){(L[k].mask||[]).forEach(function(m){masks.push(m);});}); p.tracks.forEach(function(t){t.clips.forEach(function(c){(c.notes||[]).forEach(function(x){all++; var at=c.start+x[0]; if(masks.some(function(m){return m[0]===t.id&&at>=m[1]&&at<m[2];})){hid++;}});});}); return JSON.stringify({all:all, hid:hid});})()"));
    ok(smf.errors.length === 0 && nMid === nn.all - nn.hid && ov === 0, "MIDI: every heard note (song " + nn.all + " − " + nn.hid + " under the section-end fills = " + (nn.all - nn.hid) + "), no overlaps, valid file", { nMid: nMid, song: nn, ov: ov });
    var mm = JSON.parse(await ev("(function(){return JSON.stringify(1);})()")); void mm;
    var jrec = JSON.parse(fs.readFileSync(fJson, "utf8")), jt = JSON.stringify(jrec.tracks || (jrec.project && jrec.project.tracks));
    ok(jt === song0, "JSON holds exactly the song's tracks (takes, grooves, corrections)");
    // 読み戻す（JSON ＝ 新しい曲として・ZIP ＝ 保存した曲に復元・MIDI ＝ 取りこみの見本）
    var inp0 = Q.R.cur.input; await F.setFile(B, ".dp-file", fJson); Q.R.cur.input++; Q.R.cur.steps.push("i:JSON を選ぶ"); await B.sleep(1500);
    var back1 = await ev("JSON.stringify(UGDaw.project().tracks)"); ok(back1 === song0, "JSON read back as a new song: tracks identical", await ev("UGDaw.project().name"));
    await ev("UGDaw.state().view = 'proj'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(300);
    await F.setFile(B, ".dp-zipfile", fZip); Q.R.cur.input++; Q.R.cur.steps.push("i:ZIP を選ぶ");
    for (w = 0; w < 60 && (await ev("document.body.innerText.indexOf('ZIP を確かめて') >= 0")); w++) { await B.sleep(200); } await B.sleep(1000);
    var zr = JSON.parse(await B.fn(function () { var k, out = null; for (k in localStorage) { if (/^ultimateGorillaDawV1:p:/.test(k)) { var o = JSON.parse(localStorage.getItem(k)), pr = o.project || o; if (/復元/.test(pr.name || "")) { out = { name: pr.name, tracks: JSON.stringify(pr.tracks) }; } } } return JSON.stringify(out); }));
    ok(zr && zr.tracks === song0, "ZIP restored as a saved song: tracks identical", zr && zr.name);
    await ev("UGDaw.state().view = 'proj'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(300);
    await F.setFile(B, ".dp-midifile", fMid); Q.R.cur.input++; Q.R.cur.steps.push("i:MIDI を選ぶ"); await B.sleep(1500);
    var mi = await ev("(document.querySelector('.dp-midi .daw-info, .dp-midi .daw-msg, .daw-info')||{}).textContent || ''");
    ok(new RegExp("音符 " + nMid + " 個").test(mi) && /12\/8/.test(mi), "MIDI read back (import preview): " + nMid + " notes, 12/8", mi.slice(0, 160));
    void inp0; void name0;
  } catch (e) { if (e.message !== "STOP") { ok(false, "scenario stopped", e.message); } }
  try { var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, "no console errors", errs); } catch (e3) {}
  console.log("STAGES " + JSON.stringify(Q.R.stages.map(function (s) { return { n: s.name, taps: s.taps, sel: s.sel, input: s.input, perf: s.perf, views: s.views, tabs: s.tabs }; })));
  fs.writeFileSync(path.join(require("../lib/env").out("results"), "s24-" + (MOB ? "mobile" : "pc") + ".json"), JSON.stringify(Q.R, null, 1));
  console.log(JSON.stringify(L.summary()));
  await L.stop(B); process.exit(L.exitCode());
})();
