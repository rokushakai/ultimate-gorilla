// S6: 4/4・3/4・6/8・12/8 で 🎵 パターンで弾く（録る）と 🪄 白玉 → ストローク（クリップから・UI）
"use strict";
var L = require("../lib/lib"), ok = L.ok;
var MOB = (process.argv[2] || "mobile") === "mobile";
var CASES = [[4, 4, "pop8", "travis", "uke"], [3, 4, "waltz", "arp3", "gtr"], [6, 8, "cfolk", "carp", "uke"], [12, 8, "cshuf", "carp12", "gtr"]];
(async function () {
  var B = await L.start({ mobile: MOB, http: 8773, cdp: 9480 });
  var tap = MOB ? B.tap : B.click;
  try {
    console.log("S6 meters  " + (MOB ? "390px" : "PC Studio"));
    for (var ci = 0; ci < CASES.length; ci++) {
      var cs = CASES[ci], num = cs[0], den = cs[1], BAR = 960 * 4 * num / den;
      // 白玉のコード（C → Am → F → G）を 1 小節ずつ
      var acc = [], ch = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], b, k;
      for (b = 0; b < 4; b++) { for (k = 0; k < 3; k++) { acc.push([b * BAR, BAR - 10, ch[b][k], 0.6]); } }
      await B.ev("__qa.song(" + JSON.stringify({ name: "S6 " + num + "/" + den, bpm: 120, bars: 4, meter: [num, den], acc: acc, chords: { "0": "I", "1": "vi", "2": "IV", "3": "V" } }) + ")");
      if (!MOB) { await B.ev("UGDaw.view.set('pc')"); }
      await B.ev("UGDaw.state().cue = 0; UGDaw.state().sel = null"); await B.sleep(200);
      // --- 🪄 白玉 → ストローク（クリップを選んで、パネルのボタンから）
      var cid0 = await B.ev("UGDaw.project().tracks[0].clips[0].id");
      var fx = await B.fn(function (id) { var e = document.querySelector('[data-clip="' + id + '"]'); e.scrollIntoView({ block: "center" }); var r = e.getBoundingClientRect(), x0 = Math.max(r.left, 0), x1 = Math.min(r.right, innerWidth), y = r.top + r.height / 2, i; for (i = 0; i <= 10; i++) { var x = x0 + (x1 - x0) * (0.5 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.08); var h = document.elementFromPoint(x, y); if (h && h.closest && h.closest('[data-clip="' + id + '"]')) { return (x - r.left) / r.width; } } return 0.5; }, cid0);
      await tap('[data-clip="' + cid0 + '"]', fx); await B.sleep(300);
      if (!(await B.ev("!!document.querySelector('[data-cl=\"gen\"]')"))) { console.log("   after tap:", await B.fn(function (id) { var e = document.querySelector('[data-clip="' + id + '"]'), r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + Math.min(r.width, 300) / 2, r.top + r.height / 2); return JSON.stringify({ sel: UGDaw.state().sel, view: UGDaw.state().view, rect: [r.left, r.top, r.width, r.height], vw: innerWidth, hit: hit && hit.className }); }, cid0)); await B.shot(require("path").join(require("../lib/env").out("shots"), "s6-fail.png")); }
      await tap('[data-cl="gen"]'); await B.sleep(500);
      var opts = await B.ev("Array.prototype.map.call(document.querySelectorAll('.dpl-gpat option'), function(o){return o.value;}).join(',')");
      var shown = await B.ev("[].slice.call(document.querySelectorAll('.dpl-gen')).map(function(e){return e.textContent;}).filter(function(t){return /\u2192/.test(t) && /C/.test(t);}).join(' | ')");
      ok(opts.indexOf(cs[3]) >= 0 && (num % 3 === 0 && den === 8 ? opts.indexOf("pop8") < 0 : opts.indexOf("cfolk") < 0), num + "/" + den + ": the pattern list fits the meter (" + opts.split(",").length + " patterns)", opts);
      ok(/C → Am → F → G/.test(shown), num + "/" + den + ": whole-note chords found in the clip: C → Am → F → G", shown.slice(0, 120));
      await B.ev("(function(){var u=UGDawPlay.ui(); if(u.inst!=='" + cs[4] + "'){UGDawPlay.act(UGDaw.playp.host,'inst:" + cs[4] + "');}})()"); await B.sleep(200);
      await B.fn(function (v) { var s = document.querySelector(".dpl-gpat"); s.value = v; s.dispatchEvent(new Event("change")); }, cs[3]); await B.sleep(200);
      var nT = await B.ev("UGDaw.project().tracks.length");
      await tap('[data-pl="gen"]'); await B.sleep(400);
      var g = JSON.parse(await B.fn(function (pat, BAR) {
        var Y = UGDawPlay, M = UGDawModel, p = UGDaw.project(), u = Y.ui(), f = u.last ? M.findClip(p, u.last.cid) : null, ns = f ? f.clip.notes : [];
        var exp = Y.strokesIn(p, { a: BAR, b: BAR * 2, name: "Am" }, pat).map(function (s) { return s.t - BAR; });
        var got = []; ns.forEach(function (n) { if (n[0] >= BAR && n[0] < BAR * 2) { var t = n[0] - BAR; if (!got.length || t - got[got.length - 1] > 100) { got.push(t); } } });
        return JSON.stringify({ n: ns.length, tracks: p.tracks.length, exp: exp, got: got, src: f ? f.clip.ext.perf.src : "", inst: f ? f.clip.ext.perf.inst : "" });
      }, cs[3], BAR));
      ok(g.n > 0 && g.tracks === nT + 1 && g.src === "gen" && g.inst === cs[4] && JSON.stringify(g.exp) === JSON.stringify(g.got), num + "/" + den + " 🪄 " + cs[3] + " (" + cs[4] + "): a new track; bar 2 stroke positions = the pattern", { n: g.n, exp: g.exp, got: g.got });
      await tap('[data-pl="undo"]');
      ok((await B.ev("UGDaw.project().tracks.length")) === nT, num + "/" + den + ": ↶ removes the generated track");
      // --- 🎵 パターンで弾く（録る・曲のコード）
      await B.ev("UGDaw.state().cue = 0");
      await tap('[data-pl="mode:new"]');
      if (!(await B.ev("UGDawPlay.ui().auto"))) { await tap('[data-pl="auto"]'); }
      if (!(await B.ev("UGDawPlay.ui().pplay"))) { await tap('[data-pl="pplay"]'); }
      await B.fn(function (v) { var s = document.querySelector(".dpl-ppat"); s.value = v; s.dispatchEvent(new Event("change")); }, cs[2]); await B.sleep(200);
      await tap('[data-pl="rec"]'); await L.waitRec(B, "count"); await L.waitRec(B, null, 20000);
      var pr = JSON.parse(await B.fn(function (pat, BAR) {
        var Y = UGDawPlay, M = UGDawModel, p = UGDaw.project(), u = Y.ui(), f = u.last ? M.findClip(p, u.last.cid) : null, ns = f ? f.clip.notes : [];
        var exp = Y.strokesIn(p, { a: BAR, b: BAR * 2, name: "Am" }, pat, { lead: false });
        var heads = []; ns.forEach(function (n) { if (n[0] >= BAR - 30 && n[0] < BAR * 2 - 30) { var t = n[0] - BAR; if (!heads.length || t - heads[heads.length - 1][0] > 100) { heads.push([t, n[3]]); } } });
        var pitches = ns.filter(function (n) { return n[0] >= BAR && n[0] < BAR + 100; }).map(function (n) { return n[2]; });
        return JSON.stringify({ n: ns.length, exp: exp.map(function (s) { return s.t - BAR; }), got: heads.map(function (h) { return h[0]; }), vel: heads.map(function (h) { return h[1]; }), pitches: pitches, perf: f ? f.clip.ext.perf.comp : null });
      }, cs[2], BAR));
      ok(pr.n > 0 && JSON.stringify(pr.exp) === JSON.stringify(pr.got), num + "/" + den + " 🎵 " + cs[2] + " recorded: bar 2 strokes exactly on the pattern positions (comp " + pr.perf + " ms)", { exp: pr.exp, got: pr.got });
      ok(pr.vel[0] === Math.max.apply(null, pr.vel) && pr.pitches.indexOf(cs[4] === "gtr" ? 45 : 69) >= 0 && pr.pitches.indexOf(cs[4] === "gtr" ? 48 : 72) < 0, num + "/" + den + ": bar head is the strongest stroke and bar 2 follows the song chord (Am)", { vel: pr.vel, pitches: pr.pitches });
      if (num === 6) { ok(JSON.stringify(pr.got) === "[0,960,1440,2400]", "6/8 cfolk = D on 1, U on the 3rd eighth, for each dotted-quarter beat (not a stretched 4/4)", pr.got); }
      if (num === 12) { ok(JSON.stringify(pr.got) === "[0,960,1440,2400,2880,3840,4320,5280]", "12/8 cshuf = D-U per dotted-quarter beat ×4", pr.got); }
      await tap('[data-pl="back"]'); await B.sleep(300);
    }
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); });
    ok(errs.length === 0, "no console errors", errs);
  } catch (e) { ok(false, "scenario crashed", e.message); }
  console.log(JSON.stringify(L.summary()));
  await L.stop(B); process.exit(L.exitCode());
})();
