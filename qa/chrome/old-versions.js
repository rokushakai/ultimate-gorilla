// 保存の互換テストで使う旧版を git archive で取り出す（リポジトリは読むだけ）
// 使い方: node qa/chrome/old-versions.js [--force]
// 置き場所: UG_QA_OLD（なければ UG_QA_WORK/old・それもなければ OS の一時フォルダー/ug-qa-chrome/old）
// 浅いクローン（--depth）では古い commit が無いので、先に `git fetch --unshallow`（または下の SHA を fetch）すること
"use strict";
var fs = require("fs"), path = require("path"), cp = require("child_process"), E = require("./lib/env");
var OLD = [
  // 名前（台本の中の名前のまま）・commit・版・使う台本
  { name: "v312", sha: "e29f0543148468e2f8722a255f25149af3d73b0d", ver: "3.12", by: "s9-compat（pages-v3.12）" },
  { name: "v3141arc", sha: "e1030fe", ver: "3.14.1", by: "s-store-a68" },
  { name: "v315arc", sha: "0ce0bb9", ver: "3.15", by: "s-store-a69・s-store2-a69" },
  { name: "v316", sha: "fbbf70a", ver: "3.16", by: "s-store-a72" }
];
var FORCE = process.argv.indexOf("--force") >= 0, bad = 0;
function git(args) { return cp.execFileSync("git", ["-C", E.REPO].concat(args), { encoding: "utf8" }).trim(); }
fs.mkdirSync(E.OLD, { recursive: true });
OLD.forEach(function (o) {
  var d = path.join(E.OLD, o.name), mark = path.join(d, ".ug-old-ref"), full;
  try { full = git(["rev-parse", "--verify", "--quiet", o.sha + "^{commit}"]); } catch (e) { full = ""; }
  if (!full) { console.log("MISSING " + o.name + ": commit " + o.sha + " is not in this clone. Run: git -C " + E.REPO + " fetch --unshallow  (or: git fetch origin " + o.sha + ")"); bad++; return; }
  if (!FORCE && fs.existsSync(mark) && fs.readFileSync(mark, "utf8").trim() === full) { console.log("ok   " + o.name + " " + full.slice(0, 7) + " (already there)"); return; }
  fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
  // git archive <sha> | tar -x -C <d>
  var tar = cp.execFileSync("git", ["-C", E.REPO, "archive", "--format=tar", full], { maxBuffer: 1024 * 1024 * 1024 });
  cp.execFileSync("tar", ["-x", "-f", "-", "-C", d], { input: tar });
  var html = fs.readFileSync(path.join(d, "index.html"), "utf8"), n = html.split("?v=" + o.ver + "\"").length - 1;
  if (n < 20) { console.log("BAD  " + o.name + ": index.html has ?v=" + o.ver + " only " + n + " times"); bad++; return; }
  fs.writeFileSync(mark, full + "\n");
  console.log("ok   " + o.name + " " + full.slice(0, 7) + " v" + o.ver + " (?v= x" + n + ") → " + d + "  for " + o.by);
});
process.exit(bad ? 1 : 0);
