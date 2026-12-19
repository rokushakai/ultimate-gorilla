// Gorilla DAW の Chrome 回帰（35 種・62 本・910 件）を順に回して、v3.17 の基準の件数とくらべる
// 使い方:
//   node qa/chrome/run.js                       62 本ぜんぶ
//   node qa/chrome/run.js --only s-a70,s9-compat 名前（カンマ区切り）の台本だけ（番号は 62 本のときと同じ）
//   node qa/chrome/run.js --list                一覧だけ出す
//   オプション: --timeout <秒>（1 本ごと・既定 900）・--clean（終わったら書き出しも消す）
// 環境変数: CHROME・UG_CHROME_ARGS・UG_REPO・UG_QA_WORK・UG_QA_OLD・UG_VER（なければ index.html の ?v= を使う）
// 結果: <UG_QA_WORK>/runs/<実行の名前>/results.tsv・summary.json・logs/
// 1 本ずつ順に回す（台本ごとに HTTP と CDP の港の番号が決まっているので、同時に回さない）
"use strict";
var fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os");
var argv = process.argv.slice(2);
function opt(k) { var i = argv.indexOf(k); return i >= 0 ? (argv[i + 1] || "") : null; }
var RUNID = process.env.UG_QA_RUN || (new Date().toISOString().replace(/[-:]/g, "").replace(/\..*/, "").replace("T", "-") + "-" + process.pid);
process.env.UG_QA_RUN = RUNID;
var E = require("./lib/env");

// [名前, 台本, 引数, 足す環境変数, v3.17 の基準の件数（2026-11-28・2026-12-06 に Mac で同じ）]
var M = ["mobile"], PCENV = { PC: "1" };
var RUNS = [
  ["s10-regress", "s10-regress.js", M, {}, 6, "mobile"],
  ["s1-uke", "s1-uke.js", M, {}, 8, "mobile"],
  ["s8-files", "s8-files.js", M, {}, 10, "mobile"],
  ["s9-compat", "s9-compat.js", M, {}, 13, "mobile"]
];
[["s4-keys", 19, 18], ["s5-takes", 20, 20], ["s6b-meters", 27, 27], ["s13-capo", 8, 8], ["s14-band", 13, 13], ["s15-flow", 11, 11], ["s16-preroll", 10, 10], ["s17-a50-52", 8, 8],
 ["s18-a53-55", 9, 9], ["s19-a56", 7, 7], ["s20-a57", 9, 9], ["s21-a58", 9, 9], ["s22-a59", 7, 7], ["s23-a60", 8, 8],
 ["s24-production", 24, 24], ["s25-production-v2", 26, 26], ["s26-cliptake", 9, 9]].forEach(function (s) {
  RUNS.push([s[0], s[0] + ".js", ["mobile"], {}, s[1], "mobile"]);
  RUNS.push([s[0], s[0] + ".js", ["pc"], PCENV, s[2], "pc"]);
});
RUNS.push(["s-arr", "s-arr.js", ["mobile"], {}, 7, "mobile"], ["s-arr", "s-arr.js", ["pc"], PCENV, 7, "pc"]);
RUNS.push(["s-ui", "s-ui.js", ["local", "mobile"], { VER: 1 }, 15, "mobile"], ["s-ui", "s-ui.js", ["local", "pc"], { VER: 1 }, 15, "pc"]);
RUNS.push(["s-store-a68", "s-store-a68.js", [], {}, 24, "-"]);
RUNS.push(["s-playwait", "s-playwait.js", ["mobile"], {}, 20, "mobile"], ["s-playwait", "s-playwait.js", ["pc"], {}, 20, "pc"]);
RUNS.push(["s-a68", "s-a68.js", ["mobile"], {}, 23, "mobile"], ["s-a68", "s-a68.js", ["pc"], {}, 23, "pc"]);
RUNS.push(["s-ops-a68", "s-ops.js", ["a68", "mobile"], {}, 1, "mobile"], ["s-ops-a68", "s-ops.js", ["a68", "pc"], {}, 1, "pc"]);
RUNS.push(["s-a69", "s-a69.js", ["mobile"], {}, 19, "mobile"], ["s-a69", "s-a69.js", ["pc"], {}, 19, "pc"]);
RUNS.push(["s-store-a69", "s-store-a69.js", [], {}, 25, "-"]);
RUNS.push(["s-store2-a69", "s-store2-a69.js", [], {}, 24, "-"]);
RUNS.push(["s-a69-matrix", "s-a69-matrix.js", ["mobile"], { VER: 1 }, 42, "mobile"], ["s-a69-matrix", "s-a69-matrix.js", ["pc"], { VER: 1 }, 42, "pc"]);
["a70", "a71", "a72"].forEach(function (a, i) { var n = [13, 14, 10][i]; RUNS.push(["s-" + a, "s-" + a + ".js", ["mobile"], {}, n, "mobile"], ["s-" + a, "s-" + a + ".js", ["pc"], {}, n, "pc"]); });
RUNS.push(["s-store-a72", "s-store-a72.js", [], {}, 25, "-"]);
var NEEDS_OLD = { "s9-compat": "v312", "s-store-a68": "v3141arc", "s-store-a69": "v315arc", "s-store2-a69": "v315arc", "s-store-a72": "v316" };

if (argv.indexOf("--list") >= 0) {
  RUNS.forEach(function (r, i) { console.log(String(i + 1).padStart(2) + "  " + r[0].padEnd(18) + " " + r[5].padEnd(6) + " expect " + r[4] + "  (node scripts/" + r[1] + " " + r[2].join(" ") + ")"); });
  console.log("runs " + RUNS.length + "  kinds " + new Set(RUNS.map(function (r) { return r[1]; })).size + "  checks " + RUNS.reduce(function (a, r) { return a + r[4]; }, 0));
  process.exit(0);
}
var ONLY = opt("--only"), ONLYS = ONLY ? ONLY.split(",").map(function (s) { return s.trim(); }) : null;
// s9-compat は、同じ実行で s8-files が書き出したファイル（out/s8-files）を v3.12 で開く。s9 だけを選んだら s8 も回す
if (ONLYS && ONLYS.indexOf("s9-compat") >= 0 && ONLYS.indexOf("s8-files") < 0) { ONLYS.push("s8-files"); console.log("--only: s9-compat needs s8-files in the same run, added"); }
var TIMEOUT = Number(opt("--timeout") || 900) * 1000, CLEAN = argv.indexOf("--clean") >= 0;
var VER = process.env.UG_VER || ((fs.readFileSync(path.join(E.REPO, "index.html"), "utf8").match(/arcade-daw-arrange\.js\?v=([0-9.]+)"/) || [])[1] || "");
var SCRIPTS = path.join(__dirname, "scripts"), LOGS = path.join(E.RUNDIR, "logs"), PROFS = path.join(E.RUNDIR, "profiles");
fs.mkdirSync(LOGS, { recursive: true });

// 旧版があるか（無ければ先に止める）
var sel = RUNS.map(function (r, i) { return { r: r, no: i + 1 }; }).filter(function (x) { return !ONLYS || ONLYS.indexOf(x.r[0]) >= 0; });
if (!sel.length) { console.log("no run matches --only " + ONLY); process.exit(2); }
var miss = sel.map(function (x) { return NEEDS_OLD[x.r[0]]; }).filter(function (n, i, a) { return n && a.indexOf(n) === i && !fs.existsSync(path.join(E.OLD, n, "index.html")); });
if (miss.length) { console.log("old versions missing in " + E.OLD + ": " + miss.join(", ") + " — run: node qa/chrome/old-versions.js"); process.exit(2); }

// この実行のプロフィールで動いている Chrome を止めて、プロフィールを消す（ほかの Chrome には触らない）
//   台本はふつう自分で閉じる（Browser.close）。ここは残ったときだけ: SIGTERM → 1 秒待つ → まだいれば SIGKILL
function ownChromes() {
  var ps = "", pids = [];
  try { ps = cp.execFileSync("ps", ["-eo", "pid=,args="], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); } catch (e) {}
  ps.split("\n").forEach(function (l) { var m = l.match(/^\s*(\d+)\s+(.*)$/); if (m && m[2].indexOf("--user-data-dir=" + PROFS + path.sep) >= 0 && Number(m[1]) !== process.pid) { pids.push(Number(m[1])); } });
  return pids;
}
function cleanup() {
  var killed = 0, removed = 0, left = ownChromes(), hard = 0;
  left.forEach(function (pid) { try { process.kill(pid, "SIGTERM"); killed++; } catch (e) {} });
  if (killed) { cp.spawnSync("sleep", ["1"]); ownChromes().forEach(function (pid) { try { process.kill(pid, "SIGKILL"); hard++; } catch (e) {} }); if (hard) { cp.spawnSync("sleep", ["1"]); } }
  if (fs.existsSync(PROFS)) { fs.readdirSync(PROFS).forEach(function (n) { var p = path.join(PROFS, n); if (E.ownProfile(p)) { fs.rmSync(p, { recursive: true, force: true }); removed++; } }); }
  return { killed: killed, hard: hard, removed: removed };
}

var env0 = {
  date: new Date().toString(), run: RUNID, repo: E.REPO, work: E.RUNDIR, old: E.OLD, ver: VER, node: process.version, platform: process.platform + " " + os.release() + " " + process.arch,
  head: (function () { try { return cp.execFileSync("git", ["-C", E.REPO, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(); } catch (e) { return "?"; } })(),
  dirty: (function () { try { return cp.execFileSync("git", ["-C", E.REPO, "status", "--porcelain", "--untracked-files=no"], { encoding: "utf8" }).split("\n").filter(Boolean).length; } catch (e) { return "?"; } })(),
  chrome: (function () { try { var c = require("./lib/cdp").CHROME; return c + " | " + cp.execFileSync(c, ["--version"], { encoding: "utf8" }).trim(); } catch (e) { return "? " + e.message; } })(),
  chromeArgs: require("./lib/cdp").extraArgs().join(" ")
};
fs.writeFileSync(path.join(E.RUNDIR, "env.json"), JSON.stringify(env0, null, 1));
console.log("Chrome QA run " + RUNID + "\n  repo " + env0.repo + " @ " + env0.head.slice(0, 7) + " (tracked changes " + env0.dirty + ")  ?v=" + VER + "\n  " + env0.chrome + (env0.chromeArgs ? "  +" + env0.chromeArgs : "") + "\n  work " + E.RUNDIR);

var TSV = ["no\tname\tmode\tpass\tfail\texpect\tok\texit\tsec\tlog"], rows = [], i;
cleanup();
for (i = 0; i < sel.length; i++) {
  var r = sel[i].r, no = sel[i].no, log = path.join(LOGS, String(no).padStart(2, "0") + "-" + r[0] + "-" + r[5].replace("-", "x") + ".txt");
  var env = Object.assign({}, process.env, { UG_QA_RUN: RUNID });
  Object.keys(r[3]).forEach(function (k) { if (k === "VER") { env.UG_VER = VER; } else { env[k] = r[3][k]; } });
  var t0 = Date.now(), res = cp.spawnSync(process.execPath, [path.join(SCRIPTS, r[1])].concat(r[2]), { cwd: SCRIPTS, env: env, timeout: TIMEOUT, killSignal: "SIGKILL", encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  var text = (res.stdout || "") + (res.stderr || "") + (res.error ? "\n[run.js] " + res.error.message + "\n" : "");
  fs.writeFileSync(log, text);
  var m = text.match(/"pass":(\d+),"fail":(\d+)/g), last = m ? m[m.length - 1].match(/(\d+)/g).map(Number) : null;
  var c = cleanup(), sec = Math.round((Date.now() - t0) / 1000);
  var pass = last ? last[0] : null, fail = last ? last[1] : null, good = pass === r[4] && fail === 0 && res.status === 0;
  // 未判定 ＝ 期待の件数 − 合格 − 失敗（途中で止まった・落ちた分）。blocked ＝ 台本が続きを止めた理由（lib の L.block）
  var und = Math.max(0, r[4] - (pass || 0) - (fail || 0)), bm = text.match(/"blocked":"((?:[^"\\]|\\.)*)"/g), blocked = bm ? JSON.parse("{" + bm[bm.length - 1] + "}").blocked : null;
  rows.push({ no: no, name: r[0], mode: r[5], pass: pass, fail: fail, expect: r[4], unjudged: und, blocked: blocked, ok: good, exit: res.status, signal: res.signal || null, sec: sec, log: path.basename(log), chromeKilled: c.killed, chromeSigkill: c.hard });
  TSV.push([no, r[0], r[5], pass === null ? "-" : pass, fail === null ? "-" : fail, r[4], good ? "ok" : "NG", res.status, sec, path.basename(log)].join("\t"));
  console.log(String(no).padStart(2) + " " + (good ? "ok  " : "NG  ") + r[0].padEnd(18) + " " + r[5].padEnd(6) + " " + (pass === null ? "no result" : pass + "/" + (pass + fail)) + (pass !== r[4] ? "  (expect " + r[4] + ")" : "") + (und ? "  未判定 " + und : "") + (blocked ? "  [blocked: " + blocked + "]" : "") + "  " + sec + "s" + (c.killed ? "  [leftover Chrome: SIGTERM " + c.killed + (c.hard ? ", SIGKILL " + c.hard : "") + "]" : "") + (res.status !== 0 ? "  exit " + res.status + (res.signal ? " " + res.signal : "") : ""));
}
fs.writeFileSync(path.join(E.RUNDIR, "results.tsv"), TSV.join("\n") + "\n");
var tot = rows.reduce(function (a, x) { a.pass += x.pass || 0; a.fail += x.fail || 0; a.expect += x.expect; a.ng += x.ok ? 0 : 1; a.sec += x.sec; a.und += x.unjudged; return a; }, { pass: 0, fail: 0, expect: 0, ng: 0, sec: 0, und: 0 });
var left = fs.existsSync(PROFS) ? fs.readdirSync(PROFS).length : 0;
if (CLEAN) { fs.rmSync(path.join(E.RUNDIR, "out"), { recursive: true, force: true }); }
var sum = { run: RUNID, runs: rows.length, pass: tot.pass, fail: tot.fail, unjudged: tot.und, expect: tot.expect, notOk: tot.ng, sec: tot.sec, profilesLeft: left, env: env0, rows: rows };
fs.writeFileSync(path.join(E.RUNDIR, "summary.json"), JSON.stringify(sum, null, 1));
console.log("runs " + rows.length + "  pass " + tot.pass + "  fail " + tot.fail + "  未判定 " + tot.und + "  expect " + tot.expect + "  not-ok runs " + tot.ng + "  " + Math.round(tot.sec / 60) + " min  profiles left " + left);
console.log("results: " + path.join(E.RUNDIR, "results.tsv"));
process.exit(tot.ng ? 1 : 0);
