// §354 A71 ⭐ お気に入り編曲（Chrome・本物のタップ・390px／PC Studio の最小のスモーク）
// 12/8 の曲で 🪄 → ✅ → 🎸 の手直し → ⭐ 保存（名前を打つ）→ 読みなおし → 4/4 の別の曲で ⭐ → この設定にする → B → ✅ → ↶
"use strict";
var path = require("path"), fs = require("fs");
var Q22 = path.join(__dirname, "..", "lib"), L = require(path.join(Q22, "lib")), ok = L.ok;
var S0 = require(path.join(require(path.join(__dirname, "..", "lib", "env")).REPO, "tests/arr-song.js"));
var MOB = (process.argv[2] || "mobile") === "mobile", tag = MOB ? "390px" : "PC";
function CH(pr) { return "(function(){var o={},i,pr=" + JSON.stringify(pr) + ";for(i=0;i<16;i++){o[String(i)]=pr[i%4];}return o;})()"; }
(async function () {
  var B;
  console.log("s-a71 (" + tag + ")");
  async function tap(sel) { var e = await B.ev("!!document.querySelector(" + JSON.stringify(sel) + ")"); if (!e) { throw new Error("no " + sel); } await B.ev("document.querySelector(" + JSON.stringify(sel) + ").scrollIntoView({block:'center'})"); await B.sleep(150); if (MOB) { await B.tap(sel); } else { await B.click(sel); } await B.sleep(350); }
  async function song(name, meter, chords, key) {
    var tpb = meter[0] === 12 ? 5760 : 3840, U = meter[0] === 12 ? 1440 : 960, notes = S0.a69Notes(tpb, U);
    await B.ev("__qa.song({ name: '" + name + "', bpm: 120, bars: 16, meter: " + JSON.stringify(meter) + ", chords: " + CH(chords) + " })");
    await B.ev("(function(){var p=UGDaw.project(),M=UGDawModel,t=M.newTrack(p,'歌メロ',M.synthInstrument('pad')); M.newMidiClip(p,t,0," + tpb * 16 + "," + JSON.stringify(notes) + ",'歌メロ'); M.addSection(p,{name:'Aメロ',bar:1,bars:4}); M.addSection(p,{name:'Bメロ',bar:5,bars:4}); M.addSection(p,{name:'サビ',bar:9,bars:8}); p.ext.xmKey=" + key + "; UGDaw.flushSave&&UGDaw.flushSave(); UGDaw.state().view='arr'; UGDaw.view.set(UGDaw.view.mode());})()"); await B.sleep(500);
  }
  try {
    var port = 8950 + Math.floor(Math.random() * 25);
    B = await L.start({ mobile: MOB, http: port, cdp: port + 1000 });
    if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    await B.ev("try{localStorage.removeItem('ultimateGorillaArrFavV1')}catch(e){} 1");
    // ---------- 1. 元の曲（12/8）: 🪄 で作って、🎸 でピアノを手直し ----------
    await song("A71 元", [12, 8], ["I", "vi", "IV", "V"], 0);
    await B.ev("(function(){var h=UGDaw.xmas.host,p=UGDaw.project(),sn=h.snapAll(),set={style:'pop',plan:'rich',mood:'emo',cx:2,lead:'auto',arc:'build',dev:true,seed:7,ml:'nat',mx:1}; var r=UGArr.apply(p,set); h.commit(sn,'arr'); var c=JSON.parse(JSON.stringify(p.ext.band)); c.parts.piano.pat='arpPiano'; c.parts.piano.dens=2; var sn2=h.snapAll(); UGBand.apply(p,c,{kind:'all'},{}); h.commit(sn2,'band'); return r.ok;})()");
    await tap('[data-ar="band"]'); await tap('[data-xb="view:arr"]');
    var j0 = await B.ev("JSON.stringify(UGDaw.project())");
    await tap('[data-xa="favOpen"]'); await tap('[data-xa="favNew"]');
    var box = await B.ev("(function(){var e=document.querySelector('.dxa-favbox'); return e ? e.textContent : '';})()");
    ok(/スタイル: ポップス/.test(box) && /歌メロ連動: 自然/.test(box) && /ピアノ: パターン/.test(box) && /音符・録音は入れません/.test(box), tag + " 💾: the content is shown before saving (style, 歌メロ連動, the 🎸 piano tweak)", box.slice(0, 200));
    ok((await B.ev("(function(){try{return localStorage.getItem('ultimateGorillaArrFavV1')}catch(e){return 'x'}})()")) === null, tag + " nothing is saved yet");
    await B.ev("(function(){var e=document.querySelector('.dxa-fname'); e.focus(); e.value=''; return 1;})()");
    await B.send("Input.insertText", { text: "しっとりポップ" }); await B.sleep(200);
    await tap('[data-xa="favSaveGo"]');
    var list = JSON.parse(await B.ev("JSON.stringify(UGArr.favList().map(function(x){return {n:x.name,fx:!!x.fx,notes:/\"notes\"/.test(JSON.stringify(x))};}))"));
    ok(list.length === 1 && list[0].n === "しっとりポップ" && list[0].fx && !list[0].notes, tag + " 保存する: saved with the typed name, with the 🎸 tweak, no notes", list);
    ok((await B.ev("JSON.stringify(UGDaw.project())")) === j0, tag + " saving did not change the song");
    await B.shot(path.join(require(path.join(__dirname, "..", "lib", "env")).out("shots"), "shot-a71-save-" + (MOB ? "mobile" : "pc") + ".png"));
    // ---------- 2. 読みなおしても残る ----------
    await B.sleep(1500);
    await B.nav(B.base + "?debug=1", 4000); await require(path.join(Q22, "boot")).toDaw(B); await B.ev(fs.readFileSync(path.join(Q22, "page.js"), "utf8"));
    if (!MOB) { await B.ev("UGDaw.view.set('pc')"); await B.sleep(300); }
    ok((await B.ev("UGArr.favList().length")) === 1, tag + " after a page reload the favorite is still there");
    // ---------- 3. 別の曲（4/4・キー D・I–IV–V–vi）----------
    await song("A71 先", [4, 4], ["I", "IV", "V", "vi"], 2);
    await tap('[data-ar="band"]'); await tap('[data-xb="view:arr"]');
    var k0 = await B.ev("JSON.stringify(UGDaw.project())"), u0 = Number(await B.ev("UGDaw.state().undo.length"));
    await tap('[data-xa="favOpen"]');
    var fid = await B.ev("UGArr.favList()[0].id");
    await tap('[data-xa="fav:' + fid + '"]'); await tap('[data-xa="favUse"]');
    var st = JSON.parse(await B.ev("JSON.stringify(UGArr.ui().set)"));
    ok(st.style === "pop" && st.mood === "emo" && st.seed === 7 && st.ml === "nat" && st.mx === 1 && st.fx && st.fx.parts.piano.pat === "arpPiano", tag + " この設定にする: 🪄 shows the favorite", st.fx);
    ok((await B.ev("JSON.stringify(UGDaw.project())")) === k0, tag + " the song is not changed before ✅");
    await tap('[data-xa="cmp:std"]'); var t = Date.now(), pl = false; while (Date.now() - t < 10000) { pl = await B.ev("UGArr.cmpState(UGDaw.xmas.host).st === 'play'"); if (pl) { break; } await B.sleep(150); }
    ok(pl, tag + " B plays with the favorite");
    var shB = await B.ev("JSON.stringify(UGArr.ui().cmp.cache.std.shadow.tracks.filter(function(t){return t.ext&&t.ext.band;}).map(function(t){return t.clips.map(function(c){return c.notes;});}))");
    await tap('[data-xa="cmpApply"]');
    var after = await B.ev("JSON.stringify(UGDaw.project().tracks.filter(function(t){return t.ext&&t.ext.band;}).map(function(t){return t.clips.map(function(c){return c.notes;});}))");
    ok(after === shB && Number(await B.ev("UGDaw.state().undo.length")) === u0 + 1, tag + " ✅: the song has the B that was heard, one undo step");
    var piano = await B.ev("(function(){var t=UGDaw.project().tracks.filter(function(t){return t.ext&&t.ext.band==='piano';})[0]; return t ? t.clips.map(function(c){return c.ext.xgen&&c.ext.xgen.pat;}).join(',') : '';})()");
    ok(/arpPiano/.test(piano), tag + " the piano uses the favorite's pattern in the new song", piano);
    var downs = JSON.parse(await B.ev("JSON.stringify((function(){var t=UGDaw.project().tracks.filter(function(t){return t.ext&&t.ext.band==='bass';})[0],o=[];t.clips.forEach(function(c){c.notes.forEach(function(n){var a=c.start+n[0]; if(a%3840===0&&a<4*3840){o.push(((n[2]%12)+12)%12);}});});return o;})())"));
    ok(downs.length >= 4 && downs[0] === 2 && downs.indexOf(7) >= 0, tag + " the bass follows this song's key D and chords (D, G …)", downs);
    await tap('[data-xa="cmpUndo"]'); ok((await B.ev("JSON.stringify(UGDaw.project())")) === k0 || (await B.ev("JSON.stringify(UGDaw.project().tracks)")) === JSON.stringify(JSON.parse(k0).tracks), tag + " ↶: back to the song before");
    var errs = B.errs().filter(function (e) { return !/favicon/.test(e.t); }); ok(errs.length === 0, tag + " no console errors", errs);
    ok(!(await B.ev("document.documentElement.scrollWidth > document.documentElement.clientWidth")), tag + " no page overflow");
    await tap('[data-xa="fav:' + fid + '"]'); await B.shot(path.join(require(path.join(__dirname, "..", "lib", "env")).out("shots"), "shot-a71-use-" + (MOB ? "mobile" : "pc") + ".png"));
    await B.ev("try{localStorage.removeItem('ultimateGorillaArrFavV1')}catch(e){} 1");
    await L.stop(B);
  } catch (e) { ok(false, tag + " scenario stopped", e.message); try { await L.stop(B); } catch (e2) {} }
  console.log(JSON.stringify(L.summary()));
  process.exit(L.exitCode());
})();
