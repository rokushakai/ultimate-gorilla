// §354 A72 Cubasis に渡す（Chrome・本物のタップ・390px／PC Studio の最小のスモーク）
// 12/8 の歌メロの曲を 🪄 自然 ＋ 🎶 で作る → 📁 → Cubasis に渡す: 読みもどしの確かめ・トラックの表・iPhone の案内 → シートと MIDI を保存（ダウンロード）→ 中身を確かめる
"use strict";
var path = require("path"), fs = require("fs");
var Q22 = path.join(__dirname, "..", "lib"), L = require(path.join(Q22, "lib")), ok = L.ok;
var S0 = require(path.join(require(path.join(__dirname, "..", "lib", "env")).REPO, "tests/arr-song.js"));
var MOB = (process.argv[2] || "mobile") === "mobile", tag = MOB ? "390px" : "PC", OUT = require(path.join(__dirname, "..", "lib", "env")).out("a72-dl-" + (MOB ? "m" : "pc"));
var CH = "(function(){var o={},i,pr=['I','vi','IV','V'];for(i=0;i<16;i++){o[String(i)]=pr[i%4];}return o;})()";
function waitFile(dir, re) { var t = Date.now(); return new Promise(function (res) { (function poll() { var f = fs.existsSync(dir) ? fs.readdirSync(dir).filter(function (x) { return re.test(x) && !/\.crdownload$/.test(x); })[0] : null; if (f) { res(path.join(dir, f)); return; } if (Date.now() - t > 8000) { res(null); return; } setTimeout(poll, 150); })(); }); }
(async function () {
  var B;
  console.log("s-a72 (" + tag + ")");
  if (fs.existsSync(OUT)) { fs.readdirSync(OUT).forEach(function (f) { fs.unlinkSync(path.join(OUT, f)); }); } else { fs.mkdirSync(OUT); }
  async function tap(sel) { var e = await B.ev("!!document.querySelector(" + JSON.stringify(sel) + ")"); if (!e) { throw new Error("no " + sel); } await B.ev("document.querySelector(" + JSON.stringify(sel) + ").scrollIntoView({block:'center'})"); await B.sleep(150); if (MOB) { await B.tap(sel); } else { await B.click(sel); } await B.sleep(350); }
  try {
    var port = 8950 + Math.floor(Math.random() * 25);
    B = await L.start({ mobile: MOB, http: port, cdp: port + 1000, dl: OUT });
    if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    var notes = S0.a69Notes(5760, 1440);
    await B.ev("__qa.song({ name: 'A72', bpm: 120, bars: 16, meter: [12, 8], chords: " + CH + " })");
    await B.ev("(function(){var p=UGDaw.project(),M=UGDawModel,t=M.newTrack(p,'歌メロ',M.synthInstrument('pad')); M.newMidiClip(p,t,0," + 5760 * 16 + "," + JSON.stringify(notes) + ",'歌メロ'); M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:4}); M.addSection(p,{name:'ラストサビ',bar:13,bars:4}); var h=UGDaw.xmas.host,sn=h.snapAll(); UGArr.apply(p,{style:'pop',plan:'rich',mood:'bright',cx:1,lead:'auto',arc:'std',dev:true,seed:1,ml:'nat',mx:1}); h.commit(sn,'arr'); UGDaw.flushSave&&UGDaw.flushSave(); return 1;})()"); await B.sleep(500);
    var j0 = await B.ev("JSON.stringify(UGDaw.project())");
    await tap("[data-go-proj]"); await B.sleep(400);
    await B.ev("Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })");
    var t0 = Date.now(); await B.ev("UGDaw.handoff.html().length"); var ms = Date.now() - t0;
    var v = JSON.parse(await B.ev("JSON.stringify({ck: (document.querySelector('.dp-hcheck')||{}).textContent||'', rows: document.querySelectorAll('.dp-htracks tbody tr').length, det: !!document.querySelector('details.dp-hios'), fill: (document.querySelector('.dp-hfill')||{}).textContent||'', n: UGDaw.handoff.info().tracks.filter(function(t){return t.midi;}).length})"));
    ok(/読みもどして確かめました/.test(v.ck) && !/❌/.test(v.ck), tag + " ✅ the exported MIDI was read back and agrees", v.ck.slice(0, 80));
    ok(v.rows === v.n && v.rows > 5, tag + " the MIDI track table lists every MIDI track (" + v.rows + ")");
    ok(v.det && /つなぎ/.test(v.fill), tag + " the fills and the folded iPhone guide are shown", v.fill.slice(0, 80));
    console.log("   handoff.html() in the page: " + ms + " ms");
    await tap("details.dp-hios summary"); ok(await B.ev("document.querySelector('details.dp-hios').open"), tag + " the iPhone guide opens");
    ok(!(await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth")), tag + " no page overflow (table at this width)");
    var tw = await B.ev("(function(){var t=document.querySelector('.dp-htracks table'), r=t.getBoundingClientRect(), p=t.parentElement.getBoundingClientRect(); return r.right <= p.right + 1;})()");
    ok(tw, tag + " the table fits its box");
    await B.ev("document.querySelector('.dp-handoff').scrollIntoView({block:'start'})"); await B.sleep(200); await B.shot(path.join(require(path.join(__dirname, "..", "lib", "env")).out("shots"), "shot-a72-" + (MOB ? "mobile" : "pc") + ".png"));
    await tap('[data-pj="hoSheet"]'); var fTxt = await waitFile(OUT, /\.txt$/);
    if (!fTxt) { var aTxt = await B.ev("!!document.querySelector('.dp-dl[download$=\".txt\"]')"); if (aTxt) { await tap('.dp-dl[download$=".txt"]'); fTxt = await waitFile(OUT, /\.txt$/); } }
    var txt = fTxt ? fs.readFileSync(fTxt, "utf8") : "";
    ok(/■ MIDI のトラック名と音色/.test(txt) && /■ つなぎ（フィル）で置きかえた音/.test(txt) && /読みもどして確かめました（すべて同じ）/.test(txt) && /12\/8/.test(txt), tag + " the saved sheet has the new sections", fTxt && path.basename(fTxt));
    await tap('[data-pj="hoMidi"]'); var fMid = await waitFile(OUT, /\.mid$/);
    if (!fMid) { var aMid = await B.ev("!!document.querySelector('.dp-dl[download$=\".mid\"]')"); if (aMid) { await tap('.dp-dl[download$=".mid"]'); fMid = await waitFile(OUT, /\.mid$/); } }
    var bytes = fMid ? Array.prototype.slice.call(fs.readFileSync(fMid)) : [];
    var same = await B.ev("JSON.stringify(UGDawModel.midiExport(UGDaw.project()).bytes) === " + JSON.stringify(JSON.stringify(bytes)));
    ok(fMid && same, tag + " the saved MIDI is byte-identical to the export the check read back", fMid && path.basename(fMid));
    ok((await B.ev("JSON.stringify(UGDaw.project())")) === j0, tag + " the song is unchanged");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, tag + " no console errors", errs);
    await L.stop(B);
  } catch (e) { ok(false, tag + " scenario stopped", e.message); try { await L.stop(B); } catch (e2) {} }
  console.log(JSON.stringify(L.summary()));
  process.exit(L.exitCode());
})();
