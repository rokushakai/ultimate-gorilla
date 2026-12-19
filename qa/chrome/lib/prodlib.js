// 制作シナリオの共通部品（操作の記録）: 押す・選ぶ・入れる・演奏・画面の切りかえ・タブの切りかえを工程ごとに数える
"use strict";
var L = require("./lib");
function J(o) { return JSON.stringify(o); }
module.exports = function (B) {
  var R = { stages: [], cur: null, log: [] };
  async function where() { return JSON.parse(await B.ev("JSON.stringify({v: UGDaw.state().view, t: window.UGXmas ? UGXmas.ui.tab : '', roll: !!(UGDaw.state().roll || UGDaw.state().edit)})")); }
  function stage(name) { R.cur = { name: name, taps: 0, sel: 0, input: 0, perf: 0, views: 0, tabs: 0, steps: [], t0: Date.now() }; R.stages.push(R.cur); }
  async function count(kind, label, w0) { var w1 = await where(); R.cur[kind]++; var sv = w0.v !== w1.v, st = w1.v === "xmas" && w0.v === "xmas" && w0.t !== w1.t; if (sv) { R.cur.views++; } if (st) { R.cur.tabs++; } R.cur.steps.push(kind[0] + ":" + label + (sv ? " [" + w0.v + "→" + w1.v + "]" : "") + (st ? " {" + w0.t + "→" + w1.t + "}" : "")); }
  async function vis(sel) { await B.ev("(function(){var e=document.querySelector(" + J(sel) + "); if(e){e.scrollIntoView({block:'center', inline:'center'});}})()"); return B.ev("(function(){var e=document.querySelector(" + J(sel) + "); if(!e) return false; var r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&!e.disabled;})()"); }
  // 押す（ボタン・チップ）
  //   o.obs: 観測つきのタップ（B.tapObs: click が届いたか・イベントの順をログに出す。やりなおさない。o.need があれば届かないとき止める）。o.gt: L.gtBegin の戻り（ジェスチャーのトレースをここで閉じる）
  async function tap(label, sel, wait, o) {
    var w0 = await where(); if (!(await vis(sel))) { throw new Error("押せない: " + label + " " + sel + " @" + w0.v + "/" + w0.t); }
    if (o && o.obs) {
      var so = await B.tapObs(sel, { label: o.label || label });
      var g = o.gt ? await L.gtEnd(B, o.gt, o.label || "tap") : null;
      console.log("   tap obs " + label + ": " + J({ clicked: so.clicked, clickOnEl: so.clickOnEl, order: so.order, removedAt: so.removedAt, hitIsEl: so.pre && so.pre.hitIsEl, gestures: g }));
      R.obs = R.obs || []; R.obs.push({ label: label, clicked: so.clicked, clickOnEl: so.clickOnEl });
      // o.need: click が届かなければ、ここで止める（やりなおさない・代わりに押さない）。台本の catch が失敗を 1 件記録し、そのあとの確認は未判定
      if (o.need && !(so.clicked && so.clickOnEl)) { throw L.block("tap did not fire click on the button: " + label + " " + sel, { tap: so, gestures: g, after: await where() }); }
    } else { await B.tap(sel); }
    await B.sleep(wait || 250); await count("taps", label, w0);
  }
  // 選ぶ（select の値を変える）
  async function pick(label, sel, value, wait) { var w0 = await where(); if (!(await vis(sel))) { throw new Error("選べない: " + label + " " + sel); } var ok = await B.ev("(function(){var e=document.querySelector(" + J(sel) + "); var has=[].slice.call(e.options||[]).some(function(o){return o.value===" + J(String(value)) + ";}); if(!has) return false; e.value=" + J(String(value)) + "; e.dispatchEvent(new Event('change',{bubbles:true})); e.dispatchEvent(new Event('input',{bubbles:true})); return true;})()"); if (!ok) { throw new Error("その値が無い: " + label + " " + value); } await B.sleep(wait || 250); await count("sel", label, w0); }
  // 入れる（数字の入力）
  async function input(label, sel, value, wait) { var w0 = await where(); if (!(await vis(sel))) { throw new Error("入れられない: " + label + " " + sel); } await B.ev("(function(){var e=document.querySelector(" + J(sel) + "); e.value=" + J(String(value)) + "; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));})()"); await B.sleep(wait || 250); await count("input", label, w0); }
  function perf(n) { R.cur.perf += n || 1; }
  // 録る: 🔴 を押す → カウントイン → acts（[秒, async 関数]）→ 終わるまで
  async function rec(label, acts, recSel) {
    await tap(label + "（🔴）", recSel || '[data-pl="rec"]', 100);
    var r = await L.waitRec(B, "count"), k;
    for (k = 0; k < acts.length; k++) { await L.until(B, r.t0 + acts[k][0], 0.03); await acts[k][1](r); }
    await L.waitRec(B, null, 60000); await B.sleep(300);
    return r;
  }
  return { R: R, stage: stage, tap: tap, pick: pick, input: input, perf: perf, rec: rec, where: where };
};
