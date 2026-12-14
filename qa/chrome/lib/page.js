// ページに入れる QA の道具（window.__qa）。DAW を開いたあとに 1 回入れる
(function () {
  if (window.__qa) { return; }
  var D = window.UGDaw, Y = window.UGDawPlay, M = window.UGDawModel, h = D.playp.host;
  var Q = window.__qa = { snd: [], t0: 0 };
  // 弾いた音・聞き返し・パターンの音（host.noteTo / drumTo）を記録
  var nt = h.noteTo, dt = h.drumTo;
  h.noteTo = function (ins, m, when, v, dur, node) { var ac = h.ac(); Q.snd.push({ k: "n", m: m, when: when, now: ac ? ac.currentTime : 0, v: v, dur: dur, rec: !!Y.rec() }); return nt.apply(h, arguments); };
  h.drumTo = function (m, when, v, tid) { var ac = h.ac(); Q.snd.push({ k: "d", m: m, when: when, now: ac ? ac.currentTime : 0, v: v, rec: !!Y.rec() }); return dt.apply(h, arguments); };
  Q.clear = function () { Q.snd = []; D.clearLog(); };
  Q.ac = function () { return h.ac(); };
  Q.now = function () { var ac = h.ac(); return ac ? ac.currentTime : 0; };
  // 出力の大きさ（destination に入る音をアナライザーでも見る）
  Q.rmsOn = function () {
    var ac = h.ac(); if (!ac || Q.an) { return !!Q.an; }
    var an = ac.createAnalyser(); an.fftSize = 2048; Q.an = an; Q.rms = []; var buf = new Float32Array(2048);
    var oc = AudioNode.prototype.connect;
    // すでにつながっている全体のバスにつなぐ（UGMelody.audio.bus があれば）
    try { var UG = window.UGMelody; if (UG && UG.audio && UG.audio.bus) { oc.call(UG.audio.bus, an); } } catch (e) {}
    AudioNode.prototype.connect = function (dst) { var r = oc.apply(this, arguments); try { if (dst === this.context.destination && this !== an) { oc.call(this, an); } } catch (e) {} return r; };
    Q.rmsTimer = setInterval(function () { an.getFloatTimeDomainData(buf); var s = 0, i; for (i = 0; i < buf.length; i++) { s += buf[i] * buf[i]; } Q.rms.push([Math.round(ac.currentTime * 1000) / 1000, Math.round(Math.sqrt(s / buf.length) * 10000) / 10000]); if (Q.rms.length > 4000) { Q.rms.shift(); } }, 20);
    return true;
  };
  Q.rmsMax = function (a, b) { var mx = 0; (Q.rms || []).forEach(function (x) { if (x[0] >= a && x[0] <= b && x[1] > mx) { mx = x[1]; } }); return mx; };
  // 曲を作る（DAW の「新しい曲」と同じ口 newSong）。chords: [[bar, name]...]・meter: [num, den]・tempo: [[bar, bpm]]
  Q.song = function (o) {
    D.stop(); var p = M.newProject({ name: o.name || "QA", bpm: o.bpm || 120, now: Date.now() }), PPQ = M.PPQ;
    if (o.meter) { p.tempo.meters = [{ tick: 0, num: o.meter[0], den: o.meter[1] }]; }
    if (o.tempo) { o.tempo.forEach(function (x) { p.tempo.points.push({ tick: x[0], bpm: x[1] }); }); }
    var t = M.newTrack(p, "伴奏", M.synthInstrument("pad"));
    var barT = PPQ * 4 * (o.meter ? o.meter[0] / o.meter[1] : 1);
    M.newMidiClip(p, t, 0, barT * (o.bars || 8), (o.acc || [[0, 120, 48, 0.4]]), "伴奏");
    if (o.chords) { p.ext = p.ext || {}; p.ext.xmKey = 0; p.ext.xmMode = "maj"; p.ext.xmChords = o.chords; }
    D.xmas.host.newSong(p); D.xmas.host.back();
    p = D.project();
    return { id: p.id, meter: M.meterAt(p, 0), bpm: M.bpmAt(p, 0), tracks: p.tracks.map(function (x) { return x.id; }) };
  };
  Q.clipNotes = function (cid) { var f = M.findClip(D.project(), cid); return f ? f.clip.notes : null; };
  Q.state = function () { var u = Y.ui(), r = Y.rec(); return { view: D.state().view, inst: u.inst, mode: u.mode, tid: u.tid, cid: u.cid, last: u.last ? u.last.cid : "", rec: r ? r.state : null, held: Object.keys(u.held || {}).length, sus: !!u.sus, susHeld: (u.susHeld || []).length, msg: u.msg || "", tracks: D.project().tracks.length, undo: D.state().undo.length, redo: D.state().redo.length }; };
})();
