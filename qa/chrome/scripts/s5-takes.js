// S5（E・D・画面の切りかえ・フリーズ）: 録る → ピアノロールで直す → 別テイク → 切りかえ・↶↷ → 試聴 → 重ねる → やめる・画面を離れる → 読みなおし → メモリ
"use strict";
var L = require("../lib/lib"), ok = L.ok, fs = require("fs");
var MOB = (process.argv[2] || "mobile") === "mobile";
var HOLD_CANCEL = L.FLING_HOLD_MS; // ✖ の前のこすり終わりに指を止める ms（実際の台本で GestureFlingStart → ✖ の前に FlingCancel を確かめた・2026-12-19）
(async function () {
  var B = await L.start({ mobile: MOB, http: 8770, cdp: 9477 });
  function J(o) { return JSON.stringify(o); }
  function S() { return B.ev("JSON.stringify(__qa.state())").then(JSON.parse); }
  var tap = MOB ? B.tap : B.click;
  async function recStrums(list) { await tap('[data-pl="rec"]'); var r = await L.waitRec(B, "count"), k; for (k = 0; k < list.length; k++) { await L.until(B, r.t0 + list[k][0], 0.02); if (list[k][1]) { await tap('[data-pl="ch:' + list[k][1] + '"]'); } await (MOB ? L.strum(B, list[k][2] || "down", 5) : L.mstrum(B, list[k][2] || "down", 5)); } return r; }
  async function tracksJ() { return B.ev("JSON.stringify(UGDaw.project().tracks)"); }
  async function clip(cid) { return JSON.parse(await B.ev("JSON.stringify(UGDawModel.findClip(UGDaw.project(), " + J(cid) + ").clip)")); }
  try {
    console.log("S5 takes / edit protection / memory  " + (MOB ? "390px" : "PC Studio"));
    await B.ev("__qa.song({ name: 'S5', bpm: 120, bars: 8, chords: { '0': 'I', '1': 'vi', '2': 'IV', '3': 'V' } })");
    if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    await B.ev("UGDaw.state().cue = 0");
    await tap('[data-ar="addTrack"]'); await B.sleep(300); await tap('[data-ar="addPlay"]'); await B.sleep(500);
    await tap('[data-pl="ch:C"]');
    var r = await recStrums([[0.5], [2.5, "Am"], [4.5, "F", "up"]]);
    await L.waitRec(B, null, 15000);
    var cid = await B.ev("UGDawPlay.ui().last.cid"), tid = await B.ev("UGDawModel.findClip(UGDaw.project(), UGDawPlay.ui().last.cid).track.id");
    var c1 = await clip(cid);
    ok(c1.notes.length >= 10 && c1.ext.perf.v === 1, "take A recorded with touch strums", c1.notes.length);
    // ピアノロールで直す（「🎹 音符を直す」から開く）
    // 画面の切りかえは決まった時間でなく、状態を待つ（上限つき・時間切れは状態をログに残す）
    await tap('[data-pl="edit"]'); await L.waitFor(B, "!!UGDaw.roll()", { ms: 3000, soft: true, label: "piano roll open" });
    var rollOpen = await B.ev("!!UGDaw.roll()");
    await B.ev("UGDaw.edit.add(3840 * 2 + 480, 76)"); await B.ev("UGDaw.closeRoll()"); await B.sleep(300);
    var edited = J((await clip(cid)).notes), perfSt = await B.ev("UGDawPlay.perfState(UGDawModel.findClip(UGDaw.project(), " + J(cid) + ").clip)");
    ok(rollOpen && perfSt === "edited" && JSON.parse(edited).length === c1.notes.length + 1, "edit in the piano roll (one note added by hand) → 'edited'", { rollOpen: rollOpen, perfSt: perfSt });
    // アレンジでクリップを選ぶ → 🪕 重ねる・別テイク
    var vw = await B.ev("UGDaw.state().view"); console.log("   view after closing the roll:", vw);
    if (vw === "play") { await tap('[data-pl="back"]'); await B.sleep(300); } else if (vw !== "arr") { await B.ev("UGDawPlay.leave(); UGDaw.state().view = 'arr'; UGDaw.view.set(UGDaw.view.mode())"); await B.sleep(300); }
    var hasPx = await B.ev("!!document.querySelector('[data-cl=\"playx\"]')");
    if (!hasPx) { await tap('[data-clip="' + cid + '"]'); await B.sleep(300); hasPx = await B.ev("!!document.querySelector('[data-cl=\"playx\"]')"); }
    ok(hasPx, "selecting the clip shows 🪕 重ねる・別テイク", hasPx);
    await tap('[data-cl="playx"]'); await L.waitFor(B, "UGDaw.state().view === 'play' && UGDawPlay.ui().cid === " + J(cid), { ms: 3000, soft: true, label: "play panel on the clip" });
    var st = await S();
    ok(st.view === "play" && st.cid === cid && st.mode === "dub", "the panel opens on that clip (➕ 重ねる)", st);
    // 🎞️ 別テイク B
    await tap('[data-pl="mode:take"]');
    var undo0 = (await S()).undo;
    r = await recStrums([[1, "G"], [5, "C", "up"]]);
    var muted = await B.ev("UGDaw.player() ? UGDaw.player().muteClip : null");
    await L.waitRec(B, null, 15000);
    var c2 = await clip(cid), A = c2.ext.mtakes && c2.ext.mtakes.list.filter(function (x) { return x.id === "A"; })[0];
    ok(muted === cid, "while recording take B the current take is muted", muted);
    ok(c2.ext.mtakes && c2.ext.mtakes.cur === "B" && A && J(A.notes) === edited, "take B added; take A keeps the hand-edited notes exactly", c2.ext.mtakes && c2.ext.mtakes.cur);
    // 切りかえ（タップ）・↶ ↷（タップ）
    await tap('[data-pl="tu:A"]'); var nA = J((await clip(cid)).notes);
    await tap('[data-pl="tu:B"]'); var nB = J((await clip(cid)).notes);
    await tap('[data-pl="tu:A"]'); var nA2 = J((await clip(cid)).notes);
    ok(nA === edited && nA2 === edited && nB !== edited, "A → B → A by tapping: the edit comes back exactly", { a: nA === edited, a2: nA2 === edited });
    await tap('[data-pl="undo"]'); var u1 = J((await clip(cid)).notes);
    await tap('[data-pl="redo"]'); var u2 = J((await clip(cid)).notes);
    ok(u1 === nB && u2 === edited, "↶ / ↷ by tapping undo and redo the take switch", { undoB: u1 === nB, redoA: u2 === edited });
    // 試聴（B を聞く・曲は変えない）→ もう一度で止める
    var tj0 = await tracksJ();
    await B.ev("__qa.clear()");
    await tap('[data-pl="th:B"]'); await B.sleep(1500);
    var hear = JSON.parse(await B.fn(function (cid) { var lg = UGDaw.log(), f = UGDawModel.findClip(UGDaw.project(), cid); return JSON.stringify({ playing: UGDaw.isPlaying(), n: lg.length, stop: !!document.querySelector('[data-pl="th:B"]') && /止める/.test(document.querySelector('[data-pl="th:B"]').textContent), cur: f.clip.ext.mtakes.cur }); }, cid));
    await tap('[data-pl="th:B"]'); await B.sleep(300);
    ok(hear.playing && hear.n > 0 && hear.stop && hear.cur === "A" && (await tracksJ()) === tj0 && !(await B.ev("UGDaw.isPlaying()")), "▶️ 試聴 B plays B with the accompaniment, the song still uses A, tap again stops", hear);
    // ➕ 重ねる（A に足す・直した音符は残る）
    await tap('[data-pl="mode:dub"]');
    r = await recStrums([[6.5, "G"]]);
    await L.waitRec(B, null, 15000);
    var c3 = await clip(cid), kept = JSON.parse(edited).every(function (n) { return c3.notes.some(function (q) { return q[0] === n[0] && q[2] === n[2]; }); });
    ok(c3.notes.length > JSON.parse(edited).length && c3.notes.some(function (n) { return n[2] === 76 && n[0] === 3840 * 2 + 480; }) && c3.ext.mtakes.cur === "A", "➕ overdub on take A: notes added, the hand-added note (76) is still there", { n: c3.notes.length, keptAll: kept });
    // ✖ やめる・録音中に「🕹️ メニューへ」（DAW を離れる）→ 曲は変わらない
    var tj1 = await tracksJ();
    await tap('[data-pl="rec"]'); r = await L.waitRec(B, "count"); var gtc = await L.gtBegin(B); await L.until(B, r.t0 + 0.6, 0.02); var smc = await (MOB ? L.strum(B, "down", 6, { holdMs: HOLD_CANCEL, obs: true }) : L.mstrum(B, "down"));
    // ✖: 390px は観測つきのタップ（click が届いたか・イベントの順）。PC はマウスのクリック（今までどおり）
    var co = MOB ? await B.tapObs('[data-pl="cancel"]', { label: "s5-cancel" }) : (await B.click('[data-pl="cancel"]'), null);
    var cw = await L.waitFor(B, "!UGDawPlay.rec() && !UGDaw.isPlaying()", { ms: 2000, soft: true, label: "cancelled, playback stopped" });
    if (MOB) { await L.gtEnd(B, gtc, "s5-cancel"); console.log("   cancel tap:", J({ clicked: co.clicked, clickOnEl: co.clickOnEl, order: co.order, removedAt: co.removedAt, strum: smc, waited: cw.timeout ? "timeout" : cw.ms })); }
    var cOk = (await tracksJ()) === tj1 && !(await B.ev("UGDaw.isPlaying()")) && !cw.timeout && (!co || (co.clicked && co.clickOnEl));
    ok(cOk, "✖ やめる while recording: the song is unchanged, playback stopped" + (MOB ? " (✖ tap fired click)" : ""), { msg: (await S()).msg, clicked: co ? co.clicked : "mouse", waited: cw.timeout ? "timeout" : cw.ms });
    // ここから先は「録音していない・曲が変わっていない」が前提。✖ が効かなければ続けない（録音中の画面で 🔴 を探して落ちない・続きは未判定）
    if (!cOk) { throw L.block("s5: ✖ did not cancel the recording" + (co && !co.clicked ? " (click did not fire)" : ""), { co: co, waited: cw }); }
    await tap('[data-pl="rec"]'); r = await L.waitRec(B, "count"); await L.until(B, r.t0 + 0.6, 0.02); await (MOB ? L.strum(B, "down") : L.mstrum(B, "down"));
    var exits = JSON.parse(await B.ev("JSON.stringify({back: !!document.querySelector('[data-pl=\"back\"][disabled]'), inst: document.querySelectorAll('[data-pl^=\"inst:\"][disabled]').length, outside: Array.prototype.filter.call(document.querySelectorAll('#modal-arcade button'), function(e){var r=e.getBoundingClientRect(); return r.width>0 && !e.disabled && !e.closest('.dpl') && document.elementFromPoint(r.left+r.width/2, r.top+r.height/2)===e;}).map(function(e){return e.textContent.trim().slice(0,12);})})"));
    ok(exits.back && exits.inst === 5 && exits.outside.length === 0, "while recording there is no way out except ■ / ✖ (◀ DAW へ and the instruments are disabled, no other button is reachable)", exits);
    // ゲームセンターを閉じる処理（UGArcade.stop）が録音中に走っても曲は変わらない
    await B.ev("UGArcade.stop()"); await L.waitFor(B, "!UGDawPlay.rec() && !UGDaw.isPlaying()", { ms: 3000, soft: true, label: "stopped by UGArcade.stop" });
    var left = JSON.parse(await B.ev("JSON.stringify({rec: !!UGDawPlay.rec(), playing: UGDaw.isPlaying(), held: Object.keys(UGDawPlay.ui().held).length})"));
    ok(!left.rec && !left.playing && (await tracksJ()) === tj1, "the game center closing while recording (UGArcade.stop): recording cancelled, nothing plays, the song is unchanged", left);
    // DAW にもどる（ゲームセンター → あそぶ）→ 同じ曲
    await require("../lib/boot").toDaw(B); await B.sleep(600);
    ok((await B.ev("UGDaw.project().name")) === "S5" && (await tracksJ()) === tj1, "back in the DAW: same song, same data");
    // ページを読みなおす（保存 → 読みこみ）
    await B.ev("(function(){ var b = document.querySelector('.dp-bar [data-go-proj]'); return 1; })()");
    await B.sleep(2500); // 自動保存を待つ
    var saved = await B.ev("JSON.stringify(UGDaw.project().tracks)");
    await B.nav(B.base + "?debug=1", 4000); await require("../lib/boot").toDaw(B); await B.ev(fs.readFileSync(__dirname + "/../lib/page.js", "utf8"));
    var after = await B.ev("JSON.stringify(UGDaw.project().tracks)"), nm = await B.ev("UGDaw.project().name");
    ok(nm === "S5" && after === saved, "after a page reload the song (takes, edited notes, perf) is identical", { nm: nm, same: after === saved, len: [saved.length, after.length] });
    // フリーズ: 別テイクは録れない・重ねるは録れて、フリーズが古くなる（MIDI で鳴る）
    var fz = await B.fn(function (tid) { return new Promise(function (res) { var r = UGDaw.frz.make(tid, true, function (x) { res(JSON.stringify({ cb: x && x.ok, st: UGDaw.frz.state(tid) })); }); setTimeout(function () { res(JSON.stringify({ r: r, st: UGDaw.frz.state(tid) })); }, 8000); }); }, tid);
    console.log("   freeze:", fz);
    var fst = await B.ev("UGDaw.frz.state(" + J(tid) + ")");
    if (fst === "ok") {
      await B.ev("UGDaw.playp.open(" + J(tid) + ", {cid: " + J(cid) + ", mode: 'take'})"); await B.sleep(300);
      var why = JSON.parse(await B.ev("JSON.stringify({dis: !!document.querySelector('[data-pl=\"rec\"][disabled]'), why: (document.querySelector('.dpl-why')||{}).textContent || ''})"));
      ok(why.dis && /フリーズ/.test(why.why), "frozen track: 🎞️ 別テイク is refused with the reason", why);
      await tap('[data-pl="mode:dub"]'); var tjF = await tracksJ();
      r = await recStrums([[1.5, "C"]]); await L.waitRec(B, null, 15000);
      var fst2 = await B.ev("UGDaw.frz.state(" + J(tid) + ")"), c4 = await clip(cid);
      ok(fst2 === "stale" && c4.notes.length > c3.notes.length, "frozen track: ➕ 重ねる records, the freeze becomes stale (the track plays its MIDI again)", { fst2: fst2 });
      await tap('[data-pl="undo"]');
      ok((await tracksJ()) === tjF && (await B.ev("UGDaw.frz.state(" + J(tid) + ")")) === "ok", "↶ the overdub → the freeze is valid again", await B.ev("UGDaw.frz.state(" + J(tid) + ")"));
    } else { ok(false, "freeze could not be made in headless Chrome", fst); }
    // メモリ（D）: 試聴 30 回・テイクの切りかえ 60 回・↶↷ 20 回
    await B.ev("UGDaw.frz.off ? UGDaw.frz.off(" + J(tid) + ") : 0");
    await B.ev("UGDaw.playp.open(" + J(tid) + ", {cid: " + J(cid) + ", mode: 'take'})"); await B.sleep(300);
    var h0 = await B.heap(true), undoBytes0 = await B.ev("JSON.stringify(UGDaw.state().undo).length"), i;
    for (i = 0; i < 30; i++) { await B.ev("UGDawPlay.act(UGDaw.playp.host, 'th:" + (i % 2 ? "A" : "B") + "')"); await B.sleep(60); }
    await B.ev("UGDawPlay.stopHear(UGDaw.playp.host)");
    var h1 = await B.heap(true);
    for (i = 0; i < 60; i++) { await B.ev("UGDawPlay.act(UGDaw.playp.host, 'tu:" + (i % 2 ? "A" : "B") + "')"); }
    for (i = 0; i < 10; i++) { await B.ev("UGDawPlay.act(UGDaw.playp.host, 'undo'); UGDawPlay.act(UGDaw.playp.host, 'redo')"); }
    var h2 = await B.heap(true), undoN = await B.ev("UGDaw.state().undo.length"), undoBytes = await B.ev("JSON.stringify(UGDaw.state().undo).length"), shadow = await B.ev("!!(UGDaw.player() && UGDaw.player().shadow)");
    console.log("   heap MB: start " + h0 + " → after 30 auditions " + h1 + " → after 60 switches + 10 undo/redo " + h2 + "; undo steps " + undoN + " (" + Math.round(undoBytes / 1024) + " KB as JSON, was " + Math.round(undoBytes0 / 1024) + " KB)");
    ok(h1 - h0 < 5 && h2 - h0 < 8 && undoN <= 20 && !shadow, "memory: auditions and switches do not pile up (heap after GC grows < 8 MB, undo ≤ 20, no shadow song left)", { h0: h0, h1: h1, h2: h2, undoN: undoN, undoKB: Math.round(undoBytes / 1024) });
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) {
    L.crashed(e);
    if (e.blocked) { try { var errs2 = B.errs().filter(function (x) { return !/favicon/.test(x.t); }); ok(errs2.length === 0, "no console errors", errs2); } catch (e2) {} }
  }
  console.log(J(L.summary()));
  await L.stop(B); process.exit(L.exitCode());
})();
