// クラウド（Linux・headless・音の出口なし）で、AudioContext の時計が進むかを確かめる最小の台本
// 回帰の 62 本には入れない（数えない）。回帰の前に、これを 1 回だけ回して、時計が進むことを確かめる
// 使い方: node qa/chrome/probe/audioclock.js
// 環境変数: CHROME・UG_CHROME_ARGS（lib/cdp.js と同じ）・CDP_PORT（既定 9590）・HTTP_PORT（既定 8890）
// 一時プロフィールは UG_QA_WORK/runs/<実行>/profiles/ に作り、終わったら Chrome を止めてから消す
"use strict";
var cp = require("child_process"), os = require("os"), path = require("path"), fs = require("fs"), http = require("http");
var CDP = require("../lib/cdp"), E = require("../lib/env"), CHROME = CDP.CHROME;
var PORT = Number(process.env.CDP_PORT || 9590), HPORT = Number(process.env.HTTP_PORT || 8890);
// AudioWorklet は「安全な場所」（https・localhost）でしか使えないので、localhost の白いページで確かめる（アプリも localhost／Pages で開く）
var EXTRA = CDP.extraArgs();
var RES = [];
function ok(c, name, d) { RES.push({ pass: !!c, name: name }); console.log((c ? "  ok   " : "  FAIL ") + name + (d !== undefined ? "  " + JSON.stringify(d) : "")); return !!c; }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
(async function () {
  var srv = http.createServer(function (q, r) { r.writeHead(200, { "Content-Type": "text/html" }); r.end("<!doctype html><title>clock</title>"); });
  await new Promise(function (r) { srv.listen(HPORT, "127.0.0.1", r); });
  var prof = E.profile("clock"); fs.mkdirSync(prof, { recursive: true });
  console.log("  chrome " + CHROME + (EXTRA.length ? "  +" + EXTRA.join(" ") : ""));
  var args = ["--headless=new", "--disable-gpu", "--autoplay-policy=no-user-gesture-required", "--remote-debugging-port=" + PORT, "--user-data-dir=" + prof, "--no-first-run", "--no-default-browser-check"].concat(EXTRA, ["http://127.0.0.1:" + HPORT + "/"]);
  var ch = cp.spawn(CHROME, args, { stdio: "ignore" }), exited = new Promise(function (r) { ch.on("exit", r); });
  var ws = null;
  try {
    var list = null, i;
    for (i = 0; i < 80; i++) { try { list = await (await fetch("http://127.0.0.1:" + PORT + "/json/list")).json(); if (list.some(function (t) { return t.type === "page"; })) { break; } } catch (e) {} await sleep(250); }
    var page = (list || []).filter(function (t) { return t.type === "page"; })[0];
    if (!ok(!!page, "Chrome started and CDP answered")) { throw new Error("no page"); }
    ws = new WebSocket(page.webSocketDebuggerUrl); var id = 0, wait = {};
    await new Promise(function (r) { ws.onopen = r; });
    ws.onmessage = function (m) { var d = JSON.parse(m.data); if (d.id && wait[d.id]) { wait[d.id](d); delete wait[d.id]; } };
    function ev(expr) { return new Promise(function (r) { var k = ++id; wait[k] = r; ws.send(JSON.stringify({ id: k, method: "Runtime.evaluate", params: { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true } })); }).then(function (d) { if (d.result && d.result.exceptionDetails) { throw new Error(d.result.exceptionDetails.text); } return d.result.result.value; }); }
    for (i = 0; i < 40 && (await ev("location.href")).indexOf("127.0.0.1") < 0; i++) { await sleep(250); }
    ok(await ev("window.isSecureContext"), "page is a secure context (localhost)");
    var ua = await ev("navigator.userAgent"); console.log("  UA " + ua);
    // 1) リアルタイムの AudioContext（アプリの再生・録音・タッチ演奏の時計と同じ）
    var r1 = JSON.parse(await ev("(async function(){var c=new (window.AudioContext||window.webkitAudioContext)();try{await c.resume();}catch(e){}" +
      "var o={state:c.state,sr:c.sampleRate,base:c.baseLatency,outLat:c.outputLatency};" +
      "var t0=c.currentTime,w0=performance.now();await new Promise(function(r){setTimeout(r,2000);});" +
      "o.dt=c.currentTime-t0;o.wall=(performance.now()-w0)/1000;o.state2=c.state;" +
      // 0.5 秒あとに止まる音（ended が来るか・ほぼ時間どおりか）
      "var os=c.createOscillator(),g=c.createGain();g.gain.value=0;os.connect(g);g.connect(c.destination);var s0=c.currentTime;" +
      "o.ended=await new Promise(function(r){var w=performance.now();os.onended=function(){r((performance.now()-w)/1000);};os.start(s0);os.stop(s0+0.5);setTimeout(function(){r(-1);},3000);});" +
      "o.worklet=!!(c.audioWorklet&&c.audioWorklet.addModule);" +
      "try{await c.audioWorklet.addModule('data:text/javascript,'+encodeURIComponent('registerProcessor(\"ugp\",class extends AudioWorkletProcessor{process(){return true;}})'));var n=new AudioWorkletNode(c,'ugp');n.connect(c.destination);o.workletOk=true;}catch(e){o.workletOk=String(e);}" +
      "await c.close();return JSON.stringify(o);})()"));
    console.log("  realtime " + JSON.stringify(r1));
    ok(r1.state === "running" || r1.state2 === "running", "AudioContext is running (autoplay flag works)", [r1.state, r1.state2]);
    ok(r1.dt > 1.6 && r1.dt < 2.6, "currentTime advances about as fast as the wall clock (2 s wait)", { dt: r1.dt, wall: r1.wall });
    ok(r1.ended > 0.3 && r1.ended < 1.0, "a 0.5 s oscillator ends on time (scheduled events fire)", r1.ended);
    ok(r1.workletOk === true, "AudioWorklet loads from a data: URL (UGSynth uses this)", r1.workletOk);
    // 2) OfflineAudioContext（Golden Audio と同じ。参考: 時計が進まなくても、これは動く）
    var r2 = await ev("(function(){var c=new OfflineAudioContext(1,44100,44100),o=c.createOscillator();o.connect(c.destination);o.start(0);return c.startRendering().then(function(b){var d=b.getChannelData(0),m=0,i;for(i=0;i<d.length;i++){m=Math.max(m,Math.abs(d[i]));}return m;});})()");
    ok(r2 > 0.5, "OfflineAudioContext renders (Golden Audio path)", r2);
  } catch (e) { ok(false, "probe stopped", e.message); }
  try { if (ws) { ws.close(); } } catch (e1) {}
  try { ch.kill(); } catch (e2) {}
  try { srv.close(); } catch (e4) {}
  await Promise.race([exited, sleep(5000)]);
  try { if (!E.ownProfile(prof)) { throw new Error("not ours"); } fs.rmSync(prof, { recursive: true, force: true }); console.log("  profile removed " + path.basename(prof)); } catch (e3) { console.log("  profile NOT removed " + prof + " " + e3.message); }
  var p = RES.filter(function (r) { return r.pass; }).length;
  console.log(JSON.stringify({ pass: p, fail: RES.length - p }));
  process.exit(RES.length - p ? 1 : 0);
})();
