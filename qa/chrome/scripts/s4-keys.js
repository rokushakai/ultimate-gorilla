// S4（問題 C ＋ A40）: ピアノ・ドラム・ベースを本物のタッチ／マウスで。押したまま画面を作りなおす・取り消し・隠れる・楽器の切りかえ
//   node s4-keys.js [mobile|pc]
"use strict";
var L = require("../lib/lib"), ok = L.ok, MODE = process.argv[2] || "mobile", MOB = MODE === "mobile";
(async function () {
  var B = await L.start({ mobile: MOB, http: 8769, cdp: 9476 });
  function S() { return B.ev("JSON.stringify(__qa.state())").then(JSON.parse); }
  async function press(sel, fx, fy) { var p = await B.pos(sel, fx, fy); if (MOB) { await B.touch("touchStart", [p]); } else { await B.mouse("mouseMoved", p.x, p.y); await B.mouse("mousePressed", p.x, p.y); } return p; }
  async function release(p) { if (MOB) { await B.touch("touchEnd", []); } else { await B.mouse("mouseReleased", p.x, p.y); } }
  async function rmsAround(a, b) { return B.ev("__qa.rmsMax(" + a + "," + b + ")"); }
  // 録音で「dur 秒押す」: 座標は予定の時刻の前に取る → 予定の時刻（t0 + at）に押す → アプリが受けた押下の時刻（pointerdown の時刻をアプリと同じ式で AudioContext の時刻にしたもの）から dur 秒たって はなす
  //   以前は 予定の時刻のあとで座標を取り（往復 1 回ぶん遅れる）、はなす時刻は t0 + at + dur に固定だった ＝ 押すのが遅れた分だけ短く押していた
  //   時刻を分けて記録する: Node の CDP の送信と応答（ms）・ブラウザーのイベント（pointerdown/up の AudioContext の時刻）・t0・あとで MIDI の tick
  var hr0 = process.hrtime.bigint(), TIMING = [];
  function nms() { return Math.round(Number(process.hrtime.bigint() - hr0) / 1e5) / 10; }
  async function hold(sel, fx, fy, t0, at, dur, mid) {
    var p = await B.pos(sel, fx, fy), tm = { sel: sel, t0: t0, at: at, dur: dur };
    if (!p) { throw new Error("no element " + sel); }
    if (!MOB) { await B.mouse("mouseMoved", p.x, p.y); }
    await B.obsArm(sel, p.x, p.y);
    tm.acReady = await L.until(B, t0 + at, 0.001); // 範囲の頭より前に押さない（前に出た分は録音で切られる）
    tm.nDownSend = nms(); if (MOB) { await B.touch("touchStart", [p]); } else { await B.mouse("mousePressed", p.x, p.y); } tm.nDownAck = nms();
    var pk, w = Date.now();
    for (;;) { pk = await B.obsPeek(); if ((pk && pk.down) || Date.now() - w > 1000) { break; } await B.sleep(5); }
    tm.down = pk && pk.down ? { ac: pk.down.ac, evT: pk.down.evT, tgt: pk.down.tgt } : null;
    // はなす目標: アプリが受けた押下の時刻 ＋ dur（押下が届かなければ以前と同じ t0 + at + dur にして、届かなかったことを記録する）
    tm.relAt = tm.down ? tm.down.evT + dur : t0 + at + dur;
    if (mid) { await L.until(B, tm.down ? tm.down.evT + mid[0] : t0 + at + mid[0], 0.01); await mid[1](); }
    tm.acRel = await L.until(B, tm.relAt, 0.005);
    tm.nUpSend = nms(); if (MOB) { await B.touch("touchEnd", []); } else { await B.mouse("mouseReleased", p.x, p.y); } tm.nUpAck = nms();
    w = Date.now();
    for (;;) { pk = await B.obsPeek(); if ((pk && pk.up) || Date.now() - w > 1000) { break; } await B.sleep(5); }
    var dis = await B.obsDisarm();
    tm.up = pk && pk.up ? { ac: pk.up.ac, evT: pk.up.evT, tgt: pk.up.tgt } : null;
    tm.heldAc = tm.down && tm.up ? Math.round((tm.up.evT - tm.down.evT) * 1000) / 1000 : null;
    tm.downLateMs = tm.down ? Math.round((tm.down.evT - (t0 + at)) * 10000) / 10 : null;
    tm.order = dis ? dis.order : "";
    TIMING.push(tm);
    return tm;
  }
  // tick に直した記録（MIDI の note-on・長さ）を TIMING に足して表にする
  function timingTable(notes, tpq, bpm) {
    var spt = 60 / bpm / tpq;
    return TIMING.map(function (tm) {
      var on = Math.round(((tm.down ? tm.down.evT : NaN) - tm.t0) / spt), n = notes.filter(function (x) { return Math.abs(x[0] - Math.round(tm.at / spt)) < 400; })[0];
      return { sel: tm.sel, at: tm.at, dur: tm.dur, downLateMs: tm.downLateMs, cdpDownMs: Math.round((tm.nDownAck - tm.nDownSend) * 10) / 10, cdpUpMs: Math.round((tm.nUpAck - tm.nUpSend) * 10) / 10, heldAc: tm.heldAc, heldTicks: tm.heldAc === null ? null : Math.round(tm.heldAc / spt), downTick: isNaN(on) ? null : on, midi: n ? { on: n[0], len: n[1], key: n[2] } : null, noDown: !tm.down, noUp: !tm.up, order: tm.order };
    });
  }
  try {
    console.log("S4 keys/drum/bass  " + MODE);
    await B.ev("__qa.song({ name: 'S4', bpm: 120, bars: 8, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    await B.ev("UGDaw.state().cue = 0; __qa.rmsOn()");
    await B.click('[data-ar="addTrack"]'); await B.sleep(300); await B.click('[data-ar="addPlayP"]'); await B.sleep(600);
    var st = await S();
    ok(st.view === "play" && st.inst === "piano", "🎹 open from ＋ トラック (" + MODE + ")", st);
    var lay = JSON.parse(await B.ev("JSON.stringify({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, kb: (function(){var r=document.querySelector('.dpl-kb').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)];})(), ta: getComputedStyle(document.querySelector('.dpl-kb')).touchAction, lay: UGDaw.view.state().lay})"));
    ok(lay.sw <= lay.cw && lay.kb[1] >= 44, "no overflow, keyboard ≥ 44px high", lay);
    // 1) 止まっているとき: 押す → 鳴る・はなす → 止まる
    await B.ev("__qa.clear()");
    var a0 = await B.ev("__qa.now()"), p = await press('[data-k="m:60"]', 0.5, 0.9); await B.sleep(700);
    st = await S(); var a1 = await B.ev("__qa.now()"); await release(p); await B.sleep(900); var a2 = await B.ev("__qa.now()");
    var r1 = await rmsAround(a0 + 0.1, a1), r2 = await rmsAround(a2 - 0.4, a2);
    ok(st.held === 1 && r1 > 0.005 && r2 < r1 * 0.1, "press C4: sounds while held, stops after release", { held: st.held, during: r1, after: r2 });
    var vel = await B.ev("__qa.snd.filter(function(s){return s.k==='n';}).map(function(s){return s.v;}).join(',')");
    // 2) 押したまま画面を作りなおす → はなす（ほかの所で）
    a0 = await B.ev("__qa.now()"); p = await press('[data-k="m:64"]', 0.5, 0.2); await B.sleep(300);
    await B.ev("UGDaw.playp.host.render()"); await B.sleep(200);
    if (MOB) { await B.touch("touchMove", [{ x: p.x + 40, y: p.y + 30 }]); }
    await release({ x: p.x + 40, y: p.y + 30 }); await B.sleep(900); a2 = await B.ev("__qa.now()");
    st = await S(); r2 = await rmsAround(a2 - 0.4, a2);
    ok(st.held === 0 && r2 < 0.003, "held through a re-render, released elsewhere: nothing keeps sounding", { held: st.held, after: r2 });
    var vel2 = await B.ev("__qa.snd.filter(function(s){return s.k==='n';}).map(function(s){return s.v;}).join(',')");
    ok(Number(vel.split(",")[0]) > 0.85 && Number(vel2.split(",")[1]) < 0.65, "velocity from the press position (bottom of the key = strong, top = soft)", vel2);
    if (MOB) {
      // 3) タッチの取り消し
      p = await press('[data-k="m:67"]'); await B.sleep(300); await B.touch("touchCancel", []); await B.sleep(900); a2 = await B.ev("__qa.now()");
      st = await S(); ok(st.held === 0 && await rmsAround(a2 - 0.4, a2) < 0.003, "touchcancel releases the key", st.held);
    }
    // 4) ページが隠れる（アプリの切りかえ）
    p = await press('[data-k="m:65"]'); await B.sleep(300);
    await B.ev("Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden;");
    await B.sleep(900); a2 = await B.ev("__qa.now()"); st = await S();
    ok(st.held === 0 && await rmsAround(a2 - 0.4, a2) < 0.003, "page hidden while holding: the key is released", st.held);
    await release(p);
    // 5) 楽器の切りかえ（押したまま）
    p = await press('[data-k="m:62"]'); await B.sleep(300);
    await B.ev("UGDawPlay.act(UGDaw.playp.host, 'inst:bass')"); await B.sleep(900); a2 = await B.ev("__qa.now()"); st = await S();
    ok(st.inst === "bass" && st.held === 0 && await rmsAround(a2 - 0.4, a2) < 0.003, "switching instrument while holding releases the key", st);
    await release(p);
    await B.ev("UGDawPlay.act(UGDaw.playp.host, 'inst:piano')"); await B.sleep(300);

    // 6) 録る: 4 分音符を 1 つ（0.5 秒）・和音のボタン Am を 1.5 秒・押したまま作りなおし
    await B.ev("__qa.clear(); UGDaw.stop(); UGDaw.state().cue = 0;");
    await B.click('[data-pl="rec"]');
    var r = await L.waitRec(B, "count"), t0 = r.t0;
    TIMING.length = 0;
    var tC4 = await hold('[data-k="m:60"]', 0.5, 0.9, t0, 0, 0.5);
    var tAm = await hold('[data-pl="ch:Am"]', undefined, undefined, t0, 2, 1.5, [0.7, function () { return B.ev("UGDaw.playp.host.render()"); }]);
    var pend = await B.pos('[data-k="m:72"]', 0.5, 0.5);
    await L.until(B, t0 + 4, 0.01); p = await press('[data-k="m:72"]', 0.5, 0.5); await L.until(B, t0 + 7.9, 0.01);
    r = await L.waitRec(B, null, 15000); await release(p || pend);
    var res = JSON.parse(await B.fn(function () { var u = UGDawPlay.ui(), f = u.last ? UGDawModel.findClip(UGDaw.project(), u.last.cid) : null; return JSON.stringify({ notes: f ? f.clip.notes : [], tname: f ? f.track.name : "", prog: f ? f.track.instrument.prog : -1, perf: f ? f.clip.ext.perf.inst : "" }); }));
    console.log("   piano notes", JSON.stringify(res.notes));
    var ttab = timingTable(res.notes, 960, 120);
    console.log("   piano timing (t0 " + t0 + ")", JSON.stringify(ttab));
    var n0 = res.notes.filter(function (n) { return n[2] === 60 && n[0] < 300; })[0], am = res.notes.filter(function (n) { return n[0] > 3700 && n[0] < 4200; }), hold72 = res.notes.filter(function (n) { return n[2] === 72; })[0];
    ok(res.tname === "ピアノ（弾いた）" && res.prog === 1 && res.perf === "piano", "a new piano track (warm piano)", res.tname);
    if (!(n0 && Math.abs(n0[1] - 960) < 120)) { console.log("   C4 timing diag: " + B.diag("s4-c4-timing", { t0: t0, timing: tC4, table: ttab, notes: res.notes })); }
    ok(n0 && Math.abs(n0[1] - 960) < 120 && tC4.down && tC4.up, "C4 held 0.5 s (from the press the app received) → a quarter note (≈960 ticks)", { note: n0, timing: ttab[0] });
    ok(am.length === 3 && am.every(function (n) { return Math.abs(n[1] - 2880) < 160; }) && tAm.down && tAm.up, "Am button held 1.5 s through a re-render → 3 notes ≈2880 ticks", { am: am, timing: ttab[1] });
    ok(hold72 && hold72[0] + hold72[1] <= 4 * 3840 && hold72[1] > 7000, "a key still held at the end is closed at the range end", hold72);

    // 7) ドラム（タッチ／クリック・16 分にそろえる）
    await B.ev("UGDaw.stop(); UGDaw.state().cue = 0;");
    await B.click('[data-pl="back"]'); await B.sleep(300);
    await B.click('[data-ar="addTrack"]'); await B.sleep(300); await B.click('[data-ar="addPlayD"]'); await B.sleep(600);
    st = await S(); ok(st.inst === "drum", "🥁 opened", st.inst);
    await B.ev("__qa.clear()");
    await B.click('[data-pl="rec"]'); r = await L.waitRec(B, "count"); t0 = r.t0;
    var pads = [[36, 0], [42, 0.5], [38, 1.0], [42, 1.5], [36, 2.03], [38, 3.0]], k;
    for (k = 0; k < pads.length; k++) { await L.until(B, t0 + pads[k][1], 0.008); var pp = await press('[data-dr="' + pads[k][0] + '"]', 0.5, 0.5); await release(pp); }
    r = await L.waitRec(B, null, 15000);
    res = JSON.parse(await B.fn(function () { var u = UGDawPlay.ui(), f = u.last ? UGDawModel.findClip(UGDaw.project(), u.last.cid) : null; return JSON.stringify({ notes: f ? f.clip.notes : [], drum: f ? !!f.track.instrument && f.track.instrument.type : "", sounds: __qa.snd.filter(function (s) { return s.k === "d"; }).length }); }));
    console.log("   drum notes", JSON.stringify(res.notes));
    ok(res.notes.length === 6 && res.notes.every(function (n) { return n[0] % 240 === 0; }) && res.sounds >= 6, "6 pad hits → 6 drum notes on the 16th grid, and they sounded", res);
    // ドラムのクリップを開く（パターンの画面・エラーなし）
    var opened = await B.fn(function () { var u = UGDawPlay.ui(); try { return UGDaw.openEditor(u.last.cid); } catch (e) { return "ERR " + e.message; } });
    await B.sleep(400);
    ok(opened === true, "the recorded drum clip opens in the DAW editor", opened);
    await B.shot(require("path").join(require("../lib/env").out("shots"), "s4-drumedit-" + MODE + ".png"));
    await B.ev("UGDaw.closeRoll ? UGDaw.closeRoll() : 0"); await B.sleep(200);

    // 8) ベース（ボタン ＝ コードの音）
    await B.ev("UGDaw.stop(); UGDaw.state().cue = 0; UGDaw.state().view='arr'; UGDaw.playp.open('', {inst:'bass'})"); await B.sleep(500);
    st = await S(); ok(st.inst === "bass", "🔊 opened", st.inst);
    await B.ev("__qa.clear()");
    await B.click('[data-pl="rec"]'); r = await L.waitRec(B, "count"); t0 = r.t0;
    // A69 の調査: 3 つ目（2 小節目の Am）は小節の頭ちょうどを狙うと、押す処理の遅れ（数 ms）しだいで前の小節（C）になる（ボタンの高さは押した瞬間の再生位置のコード）。頭の 30 ms あとに押す（長さは同じ 0.9 秒）
    var bt = [["R", 0, 0.4], ["5", 1, 0.4], ["R", 2.03, 0.9], ["8", 3, 0.4]];
    TIMING.length = 0;
    for (k = 0; k < bt.length; k++) { await hold('[data-k="tone:' + bt[k][0] + '"]', undefined, undefined, t0, bt[k][1], bt[k][2]); }
    r = await L.waitRec(B, null, 15000);
    res = JSON.parse(await B.fn(function () { var u = UGDawPlay.ui(), f = u.last ? UGDawModel.findClip(UGDaw.project(), u.last.cid) : null; return JSON.stringify({ notes: f ? f.clip.notes : [], tname: f ? f.track.name : "" }); }));
    console.log("   bass notes", JSON.stringify(res.notes));
    console.log("   bass timing (t0 " + t0 + ")", JSON.stringify(timingTable(res.notes, 960, 120)));
    ok(res.notes.length === 4 && res.notes[0][2] === 36 && res.notes[1][2] === 43 && res.notes[2][2] === 33 && res.notes[3][2] === 45 && Math.abs(res.notes[2][1] - 1728) < 160, "bass R/5 on C (bar 1) and R/8 on Am (bar 2, song chords) → 36 43 33 45, lengths follow the press", res.notes.map(function (n) { return [n[0], n[1], n[2]]; }));
    st = await S(); ok(st.held === 0, "nothing held at the end", st.held);
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  await L.stop(B); process.exit(L.exitCode());
})();
