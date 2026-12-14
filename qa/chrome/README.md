# Gorilla DAW の Chrome 回帰（qa/chrome）

本物の Chrome（headless）で、ゴリラ DAW の画面を **390px（スマホ・タッチ）** と **PC Studio（1440px・マウス）** の 2 つの幅で動かして確かめる台本です。v3.17（e80a88e）で、**35 種・62 本・910 件**が合格しています。

- **ほかのテストとの関係**
  - `node tests/run.js`（Node の 4,161 件）と `node tools/synth-golden.js`（Golden Audio の 36 件）とは別のものです。どちらにも影響しません。
  - 台本はゲームの本体ではなく開発用の道具です（Node 22 以上で動かす。`async`/`await` を使う）。ブラウザーに配るファイルではありません。
- **Mac と Linux（Codex Cloud）**で同じように動きます。決まった Mac の場所（`/Users/...`・`$HOME/projects/...`）は使いません。

## フォルダー

| 場所 | 中身 |
|---|---|
| `run.js` | 62 本を順に回して、本ごとの基準の件数とくらべる |
| `old-versions.js` | 保存の互換テストに使う旧版 4 つを `git archive` で取り出す |
| `lib/env.js` | 置き場所を 1 か所で決める（リポジトリ・一時の作業場所・旧版・書き出し・プロフィール） |
| `lib/cdp.js` | Chrome を動かす小さな CDP ドライバー（Chrome の場所を探す・足す引数・プロフィールの片付け・読むだけの HTTP サーバー） |
| `lib/lib.js`・`lib/boot.js`・`lib/page.js`・`lib/prodlib.js` | 台本の共通の部品（DAW を本物の入口から開く・ページに入れる QA の道具 `window.__qa`・操作の記録） |
| `scripts/*.js` | 台本 35 種 |
| `probe/audioclock.js` | 新しい環境で、AudioContext の時計が進むかを確かめる最小の台本（62 本には入らない） |

## 環境変数

| 名前 | 既定 | 意味 |
|---|---|---|
| `CHROME` | 自動 | Chrome／Chromium の実行ファイル。次の順に探す。<br>1. Mac の Google Chrome<br>2. PATH の `google-chrome`・`chromium` など<br>3. Playwright の Chromium（`~/.cache/ms-playwright`） |
| `UG_CHROME_ARGS` | なし | Chrome に足す引数（空白で区切る）。Linux では `--disable-dev-shm-usage` を自動で足す。root で動くときは `--no-sandbox` も自動で足す |
| `UG_REPO` | この台本が入っているリポジトリ | 確かめるゴリラのリポジトリ |
| `UG_QA_WORK` | OS の一時フォルダー/`ug-qa-chrome` | 一時の作業場所。**リポジトリの外**であること（中だと止まる） |
| `UG_QA_OLD` | `UG_QA_WORK/old` | 旧版の置き場所 |
| `UG_QA_RUN` | 日時と pid | 実行の名前（結果のフォルダー名） |
| `UG_VER` | `index.html` の `?v=` | `s-ui`・`s-a69-matrix` が確かめる版。公開の前は `UG_VER=3.18` のように、出したい版を渡す |

## 回し方（Mac・Linux 共通）

```
node qa/chrome/old-versions.js            # はじめの 1 回だけ（旧版 4 つ・あれば飛ばす）
node qa/chrome/probe/audioclock.js        # 新しい環境ではじめに 1 回（7/7 になること）
node qa/chrome/run.js                     # 62 本（Mac で約 38 分）
node qa/chrome/run.js --only s-a70,s-a72  # 名前を指定して、その台本だけ（番号は 62 本のときと同じ）
node qa/chrome/run.js --list              # 一覧と基準の件数
```

- **結果の置き場所**（`UG_QA_WORK/runs/<実行>/`）
  - `results.tsv`・`summary.json`・`env.json`
  - `logs/`（1 本ずつのログ）
  - `out/`（画面の写真・書き出した JSON／ZIP／MIDI／WAV）
- **終了コード**: 62 本すべてが「失敗 0・件数が基準と同じ・終了コード 0」なら 0。1 本でも違えば 1。
- **1 本ずつ順に回すこと。** 台本ごとに HTTP（87xx〜89xx）と CDP（94xx〜99xx）の港の番号が決まっているので、同時に回すとぶつかります。
- **`s9-compat` は `s8-files` に依存します。** 同じ実行で `s8-files` が書き出した曲を v3.12 で開くので、`--only s9-compat` を選ぶと `s8-files` も自動で回します。

## 旧版（保存の互換テスト）

`old-versions.js` が、次の commit を `git archive` で `UG_QA_OLD/<名前>` に取り出します（リポジトリは読むだけ）。

| 名前 | commit | 版 | 使う台本 |
|---|---|---|---|
| `v312` | e29f054（タグ pages-v3.12） | 3.12 | s9-compat |
| `v3141arc` | e1030fe | 3.14.1 | s-store-a68 |
| `v315arc` | 0ce0bb9 | 3.15 | s-store-a69・s-store2-a69 |
| `v316` | fbbf70a | 3.16 | s-store-a72 |

浅いクローン（`--depth 1`）にはこれらの commit がありません。先に `git fetch --unshallow` してください。

保存の互換テストの流れは次のとおりです。

1. 旧版と新版を、同じ港の番号（同じオリジン）・同じプロフィールで、交互に開く。
2. localStorage に保存した曲・RPG のセーブが残るかを確かめる。

なので、この 4 本はプロフィールを自分で作って何度も使い、最後に自分で消します。

## 一時プロフィールの片付け

- **台本がプロフィールを渡さないとき**: `lib/cdp.js` が `runs/<実行>/profiles/prof-cdp-*` に作り、Chrome が終わったら消します。
- **1 本が終わるたびに `run.js` がすること**:
  1. その実行のプロフィールの場所（`--user-data-dir=.../runs/<実行>/profiles/`）で動いている Chrome だけを止める。ほかの Chrome には触りません。
  2. `prof-*` を消す。
- 消すのは、`UG_QA_WORK/runs/*/profiles/prof-*` の形のものだけです（`env.ownProfile`）。
- 終わりに `summary.json` の `profilesLeft` が 0 であることを確かめます。

## Codex Cloud（Linux）で回す

想定する環境は、Debian・Node.js 24・Playwright の Chromium です。

```
git fetch --unshallow || true                 # 旧版の commit を取る
# 日本語のフォント（画面のはみ出しの確かめ・画面の写真で使う）
sudo apt-get install -y fonts-noto-cjk || apt-get install -y fonts-noto-cjk
# Chromium が無ければ: npx playwright install --with-deps chromium
export UG_QA_WORK=/tmp/ug-qa-chrome
node qa/chrome/old-versions.js
node qa/chrome/probe/audioclock.js            # 7/7 でなければ、62 本は回さずに結果を報告する
node qa/chrome/run.js
```

- **`audioclock.js` が確かめること**（音の出口が無い環境で）:
  - AudioContext が `running` になる。
  - `currentTime` が実時間と同じくらい進む。
  - 0.5 秒の音が時間どおりに終わる。
  - AudioWorklet が data: URL から読める。
  - OfflineAudioContext で音を作れる。
- **時計が進まない場合**、次の台本は正しく確かめられません:
  - 録音・タッチ演奏の時刻を使う台本（s1・s4・s5・s13・s16・s17・s18・s26・s-playwait など）
  - その場合は `UG_CHROME_ARGS` を変えて試すか、Mac の結果を基準にしてください。
- **時間のかかる台本**: `s24-production`・`s25-production-v2` は 1 本 2〜3 分です。

## 台本の一覧

| 台本 | 確かめること | 幅 |
|---|---|---|
| s10-regress | RPG の起動・ゲームセンターの全ゲーム・ギターのタッチ・テンポが変わる 6/8 | 390px |
| s1-uke | ウクレレのタッチで録る・パターンで弾く | 390px |
| s8-files | 曲を作って JSON・ZIP・MIDI に書き出し、読み戻す | 390px |
| s9-compat | s8 の曲を本物の v3.12 で開いて、再生と保存の互換を見る | 390px |
| s4-keys | ピアノ・ドラム・ベースを本物のタッチ／マウスで弾く | 両方 |
| s5-takes | 録る・ピアノロールで直す・別テイク・画面の切りかえ・フリーズ | 両方 |
| s6b-meters | 4/4・3/4・6/8・12/8 のパターンと 🪄 白玉 → ストローク | 両方 |
| s13-capo | カポの 2 つのモード | 両方 |
| s14〜s23 | A41〜A60（バンド伴奏・🌊 ノリ・プリ／ポストロール・テイク・グルーヴなど）の起動の確かめ | 両方 |
| s24・s25 | 12/8・16 小節の制作シナリオ（操作の数・書き出し） | 両方 |
| s26-cliptake | クリップから別テイク（A64） | 両方 |
| s-arr | 🪄 おまかせ編曲の画面（A65〜A67） | 両方 |
| s-ui | 読みこみ（すべての JS・CSS が `?v=` の版・200）・RPG の起動・DAW の画面・コンソール | 両方 |
| s-store-a68 | 保存の往復 v3.14.1 ⇄ A68 | 390px |
| s-playwait | ▶ の待ち・取り消し・やりなおし（§351） | 両方 |
| s-a68・s-ops | 聴き比べ A/B/C（A68）と、決めるまでの操作の数 | 両方 |
| s-a69・s-a69-matrix | 歌メロ連動（A69）と、その場合わけ | 両方 |
| s-store-a69・s-store2-a69 | 保存の往復 v3.15 ⇄ v3.16 | 390px |
| s-a70・s-a71・s-a72 | 🎶 応答と勢い・⭐ お気に入り編曲・Cubasis に渡す | 両方 |
| s-store-a72 | 保存の往復 v3.16 ⇄ v3.17 | 390px |

テストの曲は、どれも台本の中で作るか、リポジトリの `tests/`（`arr-song.js`・`a69-cases.js`・`smf-ref.js`）から取る合成の曲です。個人の曲・録音は使いません。

## 出どころ

- **台本の中身**: v3.13〜v3.17 の公開前に Mac で回した Chrome 回帰の台本です（2026-12-06 に復元し、62 本・910 件の合格を確かめた）。
- **qa/chrome に移すときに変えた所**: 場所だけです。具体的には次の 4 つです。
  - 台本どうしの読みこみ
  - リポジトリ・旧版・書き出し・プロフィールの場所
  - Chrome の場所と引数
  - プロフィールの片付け
- **変えていない所**: 確かめる中身（操作・件数・判定）。
