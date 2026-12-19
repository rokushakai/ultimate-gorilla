// DAW を本物の入口（⚙️設定 → 🛠️ デバッグセンター → 🎚️ ゴリラDAWを開く）から開く
"use strict";
var C = require("./cdp");
async function openDaw(B, base, mobile) {
  if (mobile) { await B.mobile(); } else { await B.desktop(); }
  await B.nav(base + "?debug=1", 4000);
  var st = await B.ev("JSON.stringify({set: !!document.getElementById('btn-settings'), vis: document.getElementById('btn-settings') ? getComputedStyle(document.getElementById('btn-settings')).display : '', title: (document.querySelector('.modal:not(.hidden) h2, .modal:not(.hidden) h3')||{}).textContent || ''})");
  return st;
}
async function toDaw(B) {
  await B.ev("(function(){var b=document.getElementById('btn-opening-close'); if(b && b.offsetParent){b.click();}})()"); await B.sleep(400);
  await B.ev("(function(){var b=document.getElementById('btn-goal-close'); if(b && b.offsetParent){b.click();}})()"); await B.sleep(300);
  await B.ev("document.getElementById('btn-settings').click()"); await B.sleep(400);
  await B.ev("document.getElementById('btn-debug-center').click()"); await B.sleep(400);
  var r = await B.ev("(function(){var b=document.querySelector('[data-dbgc-go=\"daw\"]'); if(!b){return 'no daw button';} b.click(); var m=document.querySelector('.dbgc-msg'); return m && !m.hidden ? m.textContent : 'ok';})()");
  await B.sleep(1500);
  return r;
}
module.exports = { openDaw: openDaw, toDaw: toDaw };
if (require.main === module) {
  (async function () {
    var srv = await C.serve(require("./env").REPO, 8765), B = await C.launch({ port: 9471 });
    try {
      console.log(await openDaw(B, "http://127.0.0.1:8765/", true));
      console.log(await toDaw(B));
      console.log(await B.ev("JSON.stringify({daw: !!window.UGDaw, view: window.UGDaw && UGDaw.state ? UGDaw.state().view : null, stage: !document.getElementById('arcade-stage').classList.contains('hidden'), html: (document.getElementById('arcade-stage').innerText||'').slice(0,300)})"));
      await B.shot(require("path").join(require("./env").out("shots"), "boot.png"));
      console.log(JSON.stringify(B.log));
    } catch (e) { console.log("ERR", e.message); }
    B.close(); srv.close(); process.exit(0);
  })();
}
