// Chrome QA の置き場所を 1 か所で決める（Mac・Linux 共通）
// - REPO: 確かめるゴリラのリポジトリ（UG_REPO・なければ、この台本が入っているリポジトリ）
// - ROOT: 一時の作業場所（UG_QA_WORK・なければ OS の一時フォルダー/ug-qa-chrome）。リポジトリの外に置く
//     ROOT/runs/<UG_QA_RUN>/out/<名前>       台本が書き出すもの（画面の写真・JSON・ZIP・MIDI・WAV）
//     ROOT/runs/<UG_QA_RUN>/profiles/prof-*  Chrome の一時プロフィール（実行のたびに消す）
//     ROOT/old/<名前>                        旧版（old-versions.js が git archive で取り出す）。UG_QA_OLD で変えられる
"use strict";
var fs = require("fs"), path = require("path"), os = require("os");

var REPO = path.resolve(process.env.UG_REPO || path.join(__dirname, "..", "..", ".."));
var ROOT = path.resolve(process.env.UG_QA_WORK || path.join(os.tmpdir(), "ug-qa-chrome"));
var RUN = String(process.env.UG_QA_RUN || "manual").replace(/[^A-Za-z0-9._-]/g, "_");
var RUNDIR = path.join(ROOT, "runs", RUN);
var OLD = path.resolve(process.env.UG_QA_OLD || path.join(ROOT, "old"));

if (!fs.existsSync(path.join(REPO, "index.html"))) {
  throw new Error("UG_REPO is not the gorilla repository (no index.html): " + REPO);
}
// 作業場所をリポジトリの中に置かない（公開されるファイルにまざらないように）
if ((ROOT + path.sep).indexOf(REPO + path.sep) === 0) {
  throw new Error("UG_QA_WORK must be outside the repository: " + ROOT);
}

// 書き出しの置き場（なければ作る）
function out(name) { var d = path.join(RUNDIR, "out", name); fs.mkdirSync(d, { recursive: true }); return d; }
// Chrome のプロフィールの場所（作らない。Chrome が作る）。名前に pid と時刻を入れて、ほかの実行とまざらないようにする
function profile(name) {
  fs.mkdirSync(path.join(RUNDIR, "profiles"), { recursive: true });
  return path.join(RUNDIR, "profiles", "prof-" + name + "-" + process.pid + "-" + Date.now() + "-" + Math.floor(Math.random() * 1e6));
}
// この実行のプロフィールの場所か（消してよいか）
function ownProfile(p) {
  var d = path.resolve(p), base = path.join(ROOT, "runs") + path.sep;
  return d.indexOf(base) === 0 && /^prof-/.test(path.basename(d)) && path.basename(path.dirname(d)) === "profiles";
}
// 旧版のフォルダー（無ければ、取り出しかたを書いて止める）
function old(name) {
  var d = path.join(OLD, name);
  if (!fs.existsSync(path.join(d, "index.html"))) {
    throw new Error("old version '" + name + "' is missing at " + d + " — run: node qa/chrome/old-versions.js");
  }
  return d;
}
module.exports = { REPO: REPO, ROOT: ROOT, RUN: RUN, RUNDIR: RUNDIR, OLD: OLD, out: out, profile: profile, ownProfile: ownProfile, old: old };
