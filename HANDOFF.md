# HANDOFF.md — 新セッション引き継ぎ資料

**新しい Claude Code セッションでは、最初にこのファイルを読んでください。**

---

## プロジェクト基本情報

| 項目 | 内容 |
|---|---|
| プロジェクト名 | 究極ゴリラ ULTIMATE GORILLA |
| 公開URL | https://rokushakai.github.io/ultimate-gorilla/ |
| GitHub リポジトリ | https://github.com/rokushakai/ultimate-gorilla |
| デバッグURL | https://rokushakai.github.io/ultimate-gorilla/?debug=1 |
| 現在バージョン | **v3.17**（**公開の準備・未公開**: ローカルのブランチ `feat/a70-a72-arranger` で `?v=3.17` にそろえた。GitHub Pages で公開中なのは **v3.16**（2026-11-28・main ＝ origin/main ＝ fbbf70a）。v3.17 ＝ §354 A70 🎶 応答と勢い・A71 ⭐ お気に入り編曲・A72 Cubasis への受け渡しの改善。**初期設定では v3.16 と同じ MIDI**（A70 は明示的に ON にしたときだけ・A71 は呼び出したときだけ・A72 は MIDI のバイトを変えない）。A70〜A72 は Node と Chrome で検証・**iPhone の実機（Safari・Vivaldi）・耳による評価・Cubasis 3 は未検証**。v3.16 の A69（iPhone・耳・Cubasis 3 は未検証）・v3.15 の A68・v3.14.1 の §351 の再生の直し（2026-11-27 に iPhone の Vivaldi で 5/5 合格・本当の原因は未特定・Safari は未確認）はそのまま） |
| ブランチ | main |

---

## ゲーム概要

スマホ1画面で延々とプレイできる **UMA収集ブラウザRPG**。

- フィールドを歩いてランダムエンカウント → 戦闘 → レベルアップ → 図鑑埋めのループ
- **最終目標**: 伝説のUMA「究極ゴリラ」を捕まえること
  - 捕獲条件: レベル99 + 女神のウクレレ所持 + 究極ゴリラのHP1〜10 + うたうコマンド使用
- HTML/CSS/JavaScript ES5 のみ。外部ライブラリ・ビルドツール・サーバー不要
- `index.html` をダブルクリックするだけで動く（file:// 直接起動対応）
- GitHub Pages でも動作（静的ホスティング）

---

## 重要ファイル一覧

| ファイル | 役割 |
|---|---|
| `index.html` | UI構造（モーダル・フィールド・ボタン） |
| `script.js` | ゲームロジック全体（ES5 IIFE パターン） |
| `samples/*.js` | メロディくずし用の楽器サンプル（必要なときだけ読み込み） |
| `CREDITS.md` | 素材クレジット（FluidR3 GM, CC BY 3.0） |
| `arcade-melody.js` | 🎹 メロディくずし（arcade.js の後・script.js の前に読み込む。`UGArcade.internal` を使う） |
| `arcade-lyrics.js` | ✍️ 歌詞くずし（arcade-melody.js の後・script.js の前。`UGArcade.internal` を使う） |
| `arcade-table.js` | 盤・カードのゲーム（五目ならべ・ナンプレ・ソリティア。arcade-lyrics.js の後・script.js の前） |
| `arcade-sports.js` | スポーツ（⚾ バッティングセンター。arcade-table.js の後。読み取り口 `window.UGSports`） |
| `arcade-chords.js` | コードの理論エンジン（画面なし。arcade-sports.js の後・arcade-ukulele.js の前。読み取り口 `window.UGChords`） |
| `arcade-ukulele.js` | 🎸 ゴリラウクレレ（arcade-chords.js の後・script.js の前。音は `window.UGMelody`。読み取り口 `window.UGUkulele`） |
| `tests/` | 自動テスト `node tests/run.js`（ゲーム本体には含まれない） |
| `arcade.js` | ゲームセンターのミニゲーム集（§146。`window.UGArcade` のみ公開。script.js より先に読み込む） |
| `style.css` | スタイル（スマホ縦画面優先） |
| `GAME_DESIGN.md` | 正式仕様書（Single Source of Truth） |
| `TODO.md` | 実装予定一覧（実装済みも記録） |
| `CHANGELOG.md` | 変更履歴 |
| `README.md` | プレイヤー向け説明 + 開発者向け入口 |
| `README.txt` | ZIP配布同梱用プレイヤー向け説明書 |
| `CLAUDE.md` | Claude Code への開発ルール |
| `HANDOFF.md` | このファイル（引き継ぎ資料） |
| `DEVELOPMENT_CHECKLIST.md` | 実装前後の確認チェックリスト |
| `PROMPTS/START_NEW_SESSION.md` | 新セッション開始用プロンプト |
| `.claude/skills/ultimate-gorilla-dev/SKILL.md` | Skill定義ファイル |

---

## 現在実装済みの主要機能（v0.51時点）

### ゲームプレイ
- フィールド移動（十字キー/スワイプ/キーボード）、ランダムエンカウント
- 戦闘コマンド: たたかう / まほう / アイテム / つかまえる / うたう / にげる
- レベルアップ・まほう習得
- 転職システム（部活9種）
- 商人（買う/売る/装備売却）
- 宝箱4箇所 + 女神のウクレレ専用宝箱 + 伝説宝箱3箇所（🌟⭐🪄）
- 実家（全回復・オートセーブ・伝説装備イベント）
- 酒場・仲間4人（ジュリタニ/シュリタニ/ノリオ/ハルミ）
- 状態異常（アレルギー・におい）
- UMA図鑑（発見済み/捕獲済みの3状態）
- **[v0.42] 特化装備探索報酬システム**（§109）
  - **特化装備4種を探索報酬へ変更**: ステージ2〜5初回クリアで取得（自動配布廃止）
  - **`COMPANION_GEAR_REWARD_DATA`**: 特化装備の入手元情報定数
  - **`state.companionGearRewardFlags`**: `{ gearId: bool }` 取得済みフラグ（二重取得防止）
  - **`grantCompanionGearReward(gearId)`**: フラグ確認→初回のみ付与ヘルパー
  - **`reconcileCompanionGearRewards()`**: ロード時に過去クリア済みステージ報酬を自動補完
  - **旧セーブ互換**: v2セーブの既存特化装備はrewardFlags=trueで引き継ぎ。v1セーブはreconcileで補完
  - **UI**: 未所持特化装備の入手先表示 / 冒険の記録「🎁 特化装備収集」セクション
  - **デバッグ4本 (§109)**: リセット / 全取得 / v2→v3移行確認 / 二重取得防止確認
- **[v0.42.1] 仲間装備探索報酬安定化**（§110）
  - **`normalizeCompanionGearRewardFlags()`**: rewardFlags全エントリ検証（boolean以外→false、インベントリ/スロット存在→true昇格、never demote）
  - **`grantCompanionGearReward()` バリデーション強化**: 無効gearId拒否・flag未設定インベントリ持ち→flag=true修正
  - **`reconcileCompanionGearRewards()` 改善**: 付与装備名収集・`_pendingGearRewardNotices` push・返値true/false
  - **遅延トースト**: `_pendingGearRewardNotices` を `renderField()` 初回描画で消費（loadGame直後DOM未構築対策）
  - **UI**: flag=true+所持0 → 「入手済み(現在未所持)」（仲間装備リスト・装備袋の両セクション）
  - **デバッグ2本 (§110)**: Stage2初回・再クリア確認 / reconcile×2確認
- **[v0.59] uranawanaii ファイルBGM再生基盤**（§140）
  - **`BGM_FILE_DATA`**: cue→MP3パス中央定義（4件）
  - **`_bgmFileAudio`**: HTMLAudioElement 1個再利用（preload="none"・loop=true・vol=0.45）
  - **`_bgmFileGeneration`**: stale callback防止世代カウンタ（stopBGMHardで増加）
  - **`_bgmBackend`**: 現在バックエンド（"file"/"generated"/"none"）
  - **`_startFileBGM(type, capturedFileGen)`**: ファイルBGM再生試行。onerror+play().catch()両対応。fallback1回限り
  - **`_doGeneratedFallback(type, capturedFileGen)`**: 生成BGMへのfallback（stale・cue変更チェック付き）
  - **`startBGM(type)` 変更**: BGM_FILE_DATAにあるcueはファイルBGM優先。なければ生成BGM
  - **`stopBGMHard()` 拡張**: `_bgmFileAudio.pause()` / `_bgmFileGeneration++` / `_bgmBackend="none"` 追加（既存責務維持）
  - **4MP3 Git追加**: field(3.67MB) / field_clear(3.96MB) / battle(2.85MB) / ending(4.32MB) 合計14.8MB
  - **デバッグ20本（§140）**: `btn-debug-v59-*`
  - **BGM_DATA生成音・切替タイミング・save schema・ゲームロジック: 変更なし**
  - **旧v0.52.1「BGMファイル再生基盤」はv0.59で実装済み**
- **[v3.17 の公開の準備（2026-11-28）・ローカルのブランチ `feat/a70-a72-arranger`・未公開（main ＝ 公開中の v3.16 fbbf70a のまま・main への merge・push・GitHub Pages の公開・タグ・NAS はユーザーの承認のあと）・Node と Chrome で検証・iPhone の実機・耳・Cubasis 3 は未検証] 🦍 A70〜A72（§354）**: A70 🎶 応答と勢い（歌メロ連動の 自然・積極的 に明示的に足す・初期値 A69 のまま ＝ v3.16 と同じ MIDI）／A71 ⭐ お気に入り編曲（🪄 の設定 ＋ 🎸 の手直し ＋ グルーヴの量・この端末の `ultimateGorillaArrFavV1`・音符は入れない）／A72 Cubasis に渡す の改善（MIDI を読みもどす確かめ・音色・入らないもの・つなぎ・iPhone と Cubasis の注意・MIDI のバイトは同じ）。ローカルの commit 1d3bf5b・50e6f7d・aa07d51。index.html の `?v=` は 3.17（25 か所）。初期設定では v3.16 と同じ MIDI。A71 の名前の変更・別の端末との共有は未対応。v3.16 に戻して 🪄 ✅ をもう一度押すと「応答と勢い」は消える（GAME_DESIGN §354「v3.17 の公開の準備」）
- **[v3.16 で公開（2026-11-28・ユーザーの承認）・Node と Chrome で検証・iPhone の実機（Safari・Vivaldi）での試聴・耳・Cubasis 3 は未検証] 🦍 A69 歌メロ連動の自動編曲**（§353）: 🪄 に「歌メロ連動」（OFF（初期値・旧版と同じ MIDI）・自然・積極的）と主旋律のトラック（自動／選ぶ）。主旋律の MIDI の発音・休符・音域・セクションの密度から、密集の所は飾りを控えて和音をのばし（ギター・ウクレレ −1・ピアノは長い和音・ストリングスは高くしない・ハープ 0・ベースとドラムは同じ）、休符に短い応答。A68 の聴き比べも同じ設定。**公開の前の監査**（§353「v3.16 の公開の準備」）: 計測の定義を見なおした（積極的の「応答のある休符 88/88」はピアノのふつうの伴奏の音も数えていた → A69 が応答を入れた休符 ＝ 自然 12・積極的 63 / 88）・歌と重なる飾り 93.9 % → 0 % は、ほぼ「音を消した」効果（密度の調整のあとの 792 音のうち 720 を消し・22 を短く・新しい応答 ＝ 自然 24／積極的 154）・直した 2 件（休符がコードの変わり目をまたぐと応答に構成音でない音 → 音ごとにその小節のコード・4/4 の 1 拍の休符に 16 分 3 音 → 2 音まで）。保存の往復 v3.15 ⇄ A69（v3.15 で開く・別の所を直して保存 ＝ 全部残る／v3.15 でコードを変える ＝ 規則は残るが作りなおした飾りが歌に重なる／v3.15 で 🎸 確定 ＝ A69 の設定が消える → どちらも A69 で 🪄 自然 ✅ をもう一度で戻る）。`tests/test-a69.js`（75 件）・Node 4044・Golden 36・Chrome（`s-a69`・`s-a69-matrix`・`s-store-a69`・`s-store2-a69`・回帰）。`s4-keys` の不安定さはテストの押す時刻の競争（作業用の台本で直した）。公開: main を 0ce0bb9（v3.15）から `feat/a69-melody-aware-arrange` まで fast-forward して通常の push（強制 push・履歴の書きかえなし・タグと NAS はなし）・`?v=3.16`。戻し方 ＝ §353「公開（v3.16）」。**iPhone・耳・Cubasis 3 は未検証**（IPHONE_QA_DAW の A69）
- **[v3.15 で公開（2026-11-27・ユーザーの承認）・Node と Chrome で検証・iPhone の実機（Safari・Vivaldi）での試聴・耳・Cubasis 3 は未検証] 🦍 A68 3 つの編曲案を同じ位置から聴き比べる**（§352）: 🪄 おまかせ編曲のいちばん上に 🎧 聴き比べ（A シンプル・B スタンダード・C リッチを 1 タップ・鳴らしながら切りかえると同じ小節から・頭から／セクションから・再生中／読み込み中／停止中・✅ この編曲にする・↶ 1 回）。見本は押した案だけ作り、設定・曲が変わったらすてる。§351 の待ちの上限・止まったときの検出を聴き比べにも使う。操作（3 案を聴いて決める・390px）: 12 タップ・スクロール 8 → 7 タップ・スクロール 0、切りかえ 3 → 1 タップ。`tests/test-a68.js`（62 件）・Chrome の台本 `s-a68`・`s-ops`・`s-store-a68`（リポジトリの外）。保存の形は変えない。公開: main を e1030fe（v3.14.1）から `feat/a68-arrangement-compare` まで fast-forward して通常の push（強制 push・履歴の書きかえなし・タグと NAS はなし）・`?v=3.15`。戻し方 ＝ §352「公開（v3.15）」。**iPhone の実機での試聴・耳・Cubasis 3 は未検証**（IPHONE_QA_DAW の A68）
- **[v3.14.1 で公開（2026-11-26・ユーザーの承認）・Chrome で検証・iPhone の Vivaldi で再生 5/5 合格（2026-11-27）] ▶ が 1.1 から進まない（v3.14 の iPhone の Vivaldi の報告）**（§351）: ▶ の待ち（音声の素材・リミッター）に上限が無く無期限に待つことがあった・AudioContext が running にならないと ⏸ のまま 1.1 で何も言わなかった・⏹ で取り消しても待ちの文が残った → 上限のあとで鳴らして理由を出す・3 秒で止めて「もう一度 ▶」と音の状態（自動ではくり返さない）・`?debug=1` で診断。`tests/test-playwait.js`（36 件・時間切れのあとで遅れて読めても止めた曲は鳴らさない・診断は `?debug=1` だけ）。Chrome で故障を入れて再現・確認。**iPhone の原因は実機の記録が無いので未特定・直ったかも未確認**（IPHONE_QA_DAW の「v3.14.1 の公開のあと」の手順で、`?debug=1` で ▶ → 文と診断を読む）
- **[v3.14 公開（2026-11-26・ユーザーの承認）・実機の確かめが残る公開版] 🦍 A65〜A67 を GitHub Pages に**（§350）: main を `wip/a65-arranger` まで fast-forward して通常の push（強制 push・履歴の書きかえなし）。`?v=3.14`・HANDOFF の現在バージョン v3.14。公開の前の確かめで、6/8・12/8 の長い和音（ピアノが付点 4 分ごとに鳴ってギターと重なる）を直した（`ar.lg`・`holdLong`）。`node tests/run.js` ＝ 3871 件・Golden 36・自動編曲の確かめ 72 件・A66 の追加の確かめ 53 件・Chrome（既存の台本 38 本（RPG とゲームセンター・保存と読み戻し・本物の v3.12 との互換・A35〜A64・制作の流れ）＋ 🪄 の画面 s-arr（7 件 ×2）＋ 公開の確かめ s-ui（?v=3.14・JS/CSS 200・コンソールのエラーなし・15 件 ×2）＋ 保存の互換 s-store（同じブラウザーで v3.13 → v3.14 → v3.13・A41 のバンドの曲と 🪄 の曲・24 件）＝ 390px と PC Studio・43 本で 552 件 合格・失敗 0。s14 は 9 行の仕様に直した写し（9 行・新しい 4 行は最後で OFF・先頭の 5 行は v3.13 と同じ・13 件 ×2））。保存の互換 v3.13 ⇄ v3.14 を確かめた（v3.13 で 🎸 を確定すると 🪄 の設定と規則が消える ＝ §350）。戻し方 ＝ `git revert --no-commit a7de4dc..<v3.14 の commit>`。**iPhone Safari・Cubasis 3・耳は未検証**。タグ（`pages-v3.13`・`pages-v3.14`）と NAS のバックアップはまだ。**下の A65〜A67 の行の「未公開」は公開の前の記録（いまは v3.14 で公開ずみ）**
- **[作業中・最小の確かめだけ・未検証・未公開・ローカルのブランチ `wip/a65-arranger`] 🦍 A67 曲全体の展開**（§349）: `UGArr.develop`（盛り上がりの段階 × セクションの型 → A42 の表・境目ごとの A29 のつなぎ `cfg.links`・サビの前のブレイク・アウトロの終わり・ラストサビだけの楽器）。`tests/test-arrdev.js`（29 件）。`node tests/run.js` ＝ 3867 件・Golden 36・Chrome（既存の台本 38 本 ＋ 🪄 の画面 s-arr（7 件 ×2）・公開の確かめ s-ui（15 件 ×2）・保存の互換 s-store（v3.12 → 今 → v3.12・19 件）＝ 43 本で 541 件 合格・1 件 ×2 は意図した変化（s14 の「バンドのタブの楽器の行が 5 つ」→ 9 つ・はみ出しなし））。**iPhone・耳・Cubasis 3 は未検証**。**次の公開の案は v3.14**（承認されたら）
- **[作業中・最小の確かめだけ・未検証・未公開・ローカルのブランチ `wip/a65-arranger`] 🦍 A66 楽器どうしの連携**（§349）: `UGArr.post`（キックとベース `couple`・12/8 `twelve`・ベル `gaps`）・`colorChords`・`postStrum`。ボイシングは既存の `voice()` のまま（計測で新しい規則の利点が無かった）。`tests/test-arrlink.js`（32 件）。`node tests/run.js` ＝ 3838 件・Golden 36
- **[作業中・最小の確かめだけ・未検証・未公開・ローカルのブランチ `wip/a65-arranger`（main ＝ v3.13 のまま）] 🦍 A65 自動編曲ディレクター**（§349）: 新しいファイル `arcade-daw-arrange.js`（`UGArr`）・🎸 バンドのタブの「🪄 おまかせ編曲」（スタイル 6・雰囲気・複雑さ・主役・盛り上がり・参加する楽器・案 3 つ）→ A41 の見本・確定。🎸 の楽器を 9 つに（ストリングス・ハープ・ベル・パッド）。規則は `xgen.ar`／`band.ar`。`tests/test-arrdirector.js`（40 件）。`node tests/run.js` ＝ 3806 件・Golden 36
- **[v3.13 公開（2026-11-25）・実機の確かめが残る公開版] 🦍 A36〜A64 を GitHub Pages に**（§348）: 公開の方針を GitHub Pages への小刻みな公開に戻した（LAN の開発サーバーはやめる）。`?v=3.13`。Node 3764・Golden 36・Chrome（`s-ui` 15 ×2・保存の互換 `s-store` 19・回帰）。保存の形は v3.12 と同じ（v3.12 に戻しても曲は消えない）。**iPhone Safari・Cubasis 3・耳は未検証**。タグ・NAS のバックアップはまだ。**下の A41〜A64 の行の「未公開・版は v3.12 のまま」は公開の前の記録（いまは v3.13 で公開ずみ）**
- **[作業中・最小の確かめだけ・未検証・未公開・版は v3.12 のまま・ローカルのブランチ `wip/a35-a52-preqa`] 🦍 A64 クリップからすぐ別テイク**（§347「A64」）: アレンジのクリップの欄（スマホ・PC Studio）の「🎞️ もう 1 テイク（すぐ録る）」（`UGDaw.clipTake` → `UGDawPlay.takeWhy`／`takeFromClip` → いまの `open`・`recStart`）。楽器は弾いた記録から（low G・カポも）。バンドのクリップ・フリーズ・テイク 8 個・録音中は理由。`tests/test-cliptake.js`（20 件）。`node tests/run.js` ＝ 3764 件・Golden 36・Chrome（`s26` 9 ×2・回帰）。アレンジから 4 → 2 操作。**iPhone・耳・Cubasis 3 は未検証**
- **[作業中・最小の確かめだけ・未検証・未公開・版は v3.12 のまま・ローカルのブランチ `wip/a35-a52-preqa`] 🦍 A61〜A63 操作を減らす**（§347「A61」「A62」「A63」）: A61 🌊 をまとめて入れる（`gvBulkPlan`・`gvBulkApply`・`gvBulkHear`・書くのは 1 つずつと同じ `gvWrite`・↶ 1 回・全部か、どれも変えないか）・A62 🆕 新しい曲で拍子・BPM（`M.emptyProject(now, {num, den, bpm})`・📁 の拍子のチップ・BPM）・A63 曲の構成のひな形（`UGDaw.sections.tplPlan`／`tpl`・`M.SECTION_TEMPLATES`・`M.songEndTick` がセクションの終わりまで）。テスト 3 本（58 件）。`node tests/run.js` ＝ 3744 件・Golden 36・Chrome（制作 v2 26 ×2・前の制作 24 ×2・回帰 11 本 ×2）合格。制作の操作 105 → 68・画面 14 → 12。**iPhone・耳・Cubasis 3 は未検証**
- **[検証・未公開・版は v3.12 のまま・ローカルのブランチ `wip/a35-a52-preqa`] 制作の検証（2026-11-25）**（`DAW_PRODUCTION_RUN.md`）: 12/8・16 小節の曲を画面の操作だけで作った（作曲 → MIDI まで操作 99・画面 14・手で直した音符 0）。`arcade-daw-xmas.js` の `songBars` にセクションの終わりを入れた（先に構成を決めるとコードのタブが 8 小節までだった）。`tests/test-production.js`。`node tests/run.js` ＝ 3686 件・Golden 36・Chrome（制作 24 ×2・回帰 11 本 ×2）合格。改善の候補は TODO。**iPhone・耳・Cubasis 3 は未確認**
- **[作業中・最小の確かめだけ・未検証・未公開・版は v3.12 のまま・ローカルのブランチ `wip/a35-a52-preqa`] 🦍 A60 スイングを変えても演奏のノリを保つ**（§347「A60」）: 🥁 グルーヴの量（`groovePlan`／`grooveApply`）で、ノリつきのクリップも新しいスイングで作りなおして同じノリを 1 回だけ入れなおす（`regenClip` が `grooveOn` に新しい量 `swAmt`・ストロークは `regenStrum` のまま・`putGen`）。ドラムのスイングの前の位置を 3:1 に（`gvSwingOf`）。こわれたノリの層・手で直したクリップは変えない（理由）。`tests/test-swinggroove.js`（39 件）。`node tests/run.js` ＝ 3684 件・Golden 36・Chrome 8 ×2 合格。**iPhone Safari・耳・Cubasis 3 は未検証**
- **[作業中・最小の確かめだけ・未検証・未公開・版は v3.12 のまま・ローカルのブランチ `wip/a35-a52-preqa`] 🦍 A59 ちがうノリがいくつもある所の作りなおし**（§347「A59」）: 🎸 の作りなおし（`doPart`）で、ブロックの中のノリの区間（`grooveSegs`）が 2 つ以上なら、ブロックを 1 回で作ってから境目で分け（`cutOut`）、それぞれに元のノリ（基準の小節 `an` つき）を 1 回だけ入れる。境目が小節の途中・クリップの上限は元のまま（見本で理由）。`UGBand.splitClip`。`tests/test-multigroove.js`（28 件）。`node tests/run.js` ＝ 3645 件・Golden 36・Chrome 7 ×2 合格。**iPhone Safari・耳・Cubasis 3 は未検証**
- **[作業中・最小の確かめだけ・未検証・未公開・版は v3.12 のまま・ローカルのブランチ `wip/a35-a52-preqa`] 🦍 A58 ノリを保ったアレンジの変更**（§347「A58」）: 🏁 起伏（`energyPlan`）・🔁 差しかえ（`swapPlan`／`swapApply`・`sectionSwapPlan`）・🎸 バンドの作りなおし（`doPart`・`cutOut`）で、ノリつき（`groove`）のクリップも新しい作りの元から作りなおし、同じノリを 1 回だけ入れなおす（`UGXmas.grooveClip`・`putGen`）。型の位相の基準 `gvx.an`（曲の小節）。手で直したクリップは守る・OFF にするとノリも消えると見本で言う。直した 2 件（`grooveOn` が band と xgen の両方を写す・上書きで `ext.qz` を消す）。`tests/test-arrangegroove.js`（40 件）。`node tests/run.js` ＝ 3617 件・Golden 36・Chrome 9 ×2 合格。**iPhone Safari・耳・Cubasis 3 は未検証**
- **[作業中・最小の確かめだけ・未検証・未公開・版は v3.12 のまま・ローカルのブランチ `wip/a35-a52-preqa`] 🦍 A57 ギター・ウクレレへの演奏グルーヴ**（§347「A57」）: 🌊 の先に 🎸 のストローク（`gvTargets`）・ノリの層 `ext.band.gvx`・`UGBand.clipState` の `groove`（🎯 で補正したストロークは `edited`）・`regenStrum` のあとに `UGXmas.grooveOn`（perf・スイング）・`chordPlan`／`chordApply`／`myProject` の移調。A49 のスイングは作りの一部で、ノリの目標は格子 ＋ 型のずれ（`gvSlot` の `sw` ＝ スイングの前の位置で格子を決める）。同じ高さ 2 本の和音のストロークが割れる問題（`qzCompute`・`noteGroups`）を直した。`tests/test-strumgroove.js`（55 件）。`node tests/run.js` ＝ 3577 件・Golden 36・Chrome 9 ×2 合格。**iPhone Safari・耳・Cubasis 3 は未検証**
- **[作業中・最小の確かめだけ・未検証・未公開・版は v3.12 のまま・ローカルのブランチ `wip/a35-a52-preqa`] 🦍 A56 グルーヴを保ったコードの自動追従**（§347「A56」）: 🌊 のノリを入れた 🎸 バンド・伴奏（`ext.xgen`）にノリの層 `xgen.gvx`（型・量・指紋 `gh`）と状態 `groove`。コードを変える（A6・A19・A52）・キーを変えると、作りなおした音符に同じノリを 1 回だけ入れなおす（`UGXmas.grooveOn`・`putGen`・`regenClip`）。手で直したら `edited`（変えない）・外すと記録で外して手直しは残す・ほかの作りなおし（グルーヴの量・起伏・差しかえ・🎸 もう一度）は `groove` を残す。`tests/test-chordgroove.js`（39 件・答えの曲とくらべる）。`node tests/run.js` ＝ 3522 件・Golden 36・Chrome 7 ×2 合格。**iPhone Safari・耳・Cubasis 3 は未検証**
- **[テストの土台・未公開・版は v3.12 のまま・ローカルのブランチ `wip/a35-a52-preqa`] A41〜A55 の自動テストの正式登録**（§347「A41〜A55 の自動テストの正式登録」）: `tests/test-band.js`・`test-punch.js`・`test-qz2.js`・`test-comp.js`・`test-retro.js`（スモーク 15 本を写した 273 件 ＋ 重点 100 件）を `tests/run.js` に。`arcade-daw-play.js` に `qzCarry`・`qzCarried`（✂️ `finishPunch`・➕ `finishDub`・🧩 `compBuild` で、前のテイクの補正の記録を持ってくる・強さの前後も）。`node tests/run.js` ＝ 3483 件・Golden Audio 36・Chrome 55 ×2 合格。**iPhone Safari・Cubasis 3・耳は未検証**
- **[作業中・最小のスモークだけ・未検証・未公開・版は v3.12 のまま・ローカルのブランチ `wip/a35-a52-preqa`] 🦍 A53〜A55**（§347「A53〜A55」）: `arcade-daw-play.js` に ⏪ あとから録る（`retPush`・`retPhrase`・`retPlan`・`retKeep`・`retBreak`・`retPlay`・`retHtml`・メモリだけ 5 分・6000 音・32 小節）・🌊 ノリを他の楽器へ（`gvMake`・`gvFromClip`・`gvFromPat`・`gvSlot`・`gvPlan`・`gvApply`・`gvHear`・`gvHtml`。A48 の `qzCompute` に `o.gv`・記録の moves に強さの前後）・➡️ 次にすること（`nextHtml`・`nTake`・`nPunch`・`nQz`・`nInst`・`nMidi`）。`arcade-daw.js` に `pid`・`playHost.tickAt`・`playHost.midiOut`・`playHost.midiSave`。段階ごとのローカル commit（push しない）。開発をはじめるときは本体と研究用クローンで `git ls-files -d` を確かめる
- **[作業中・最小のスモークだけ・未検証・未公開・版は v3.12 のまま] 🦍 A50〜A52**（§347「A50〜A52」）: `arcade-daw-play.js` に ✂️ のポストロール（`ui.poroll`・`postrollOf`・`r.post`・`r.tPost`・状態 `post`）・🧩 MIDI のテイクの組み合わせ（`compCols`・`compBuild`・`compApply`・`compHear`・`compHtml`・`perf.cmp`）・🎼 コード進行を録る（`crecStart`・`crecTick`・`crecPress`・`crecResult`・`crecEdits`・`crecConfirm`・`crecHear`・`crecHtml`）。`arcade-daw.js` に `playHost.snapAll`。始める前に消えていた `script.js`・`DEV_LOG.md`・`tests/test-chords.js` を HEAD から戻した（理由は不明・内容は HEAD と同じ）。**次は A41〜A52 のまとめての検証**
- **[作業中・最小のスモークだけ・未検証・未公開・版は v3.12 のまま] 🦍 A47〜A49**（§347「A47〜A49」）: `arcade-daw-play.js` に ✂️ のプリロール（`ui.proll`・`prerollOf`・`punchShadow`・`r.pre`）・🎯 の非破壊の記録（`qzCompute`・`qzUndoCompute`・`qzWrite`・`qzKind`・`perf.qz`／`ext.qz` の v2 ＝ moves）・ストロークのスイング（`strokesIn` の `opt.gv`）。`arcade-daw.js` にピアノロールの 🎯（`qzRollHtml`・`qzRollAct`）。`arcade-daw-band.js` に `genStrum`／`regenStrum` のグルーヴ・`openSec`・`secStrum`・`tplTracks`・フィルの付ける先。`arcade-daw-xmas.js` の `linkPlan`（`o.dt`／`o.bt`・`target`）・`groovePlan`／`grooveApply`・`energyPlan`・`swapApply`・`arrTab`（🎸 バンドで差しかえ）・🏁 のフィルのドラムの選択。**次は A41〜A49 のまとめての検証**
- **[作業中・最小のスモークだけ・未検証・未公開・版は v3.12 のまま] 🦍 A44〜A46**（§347「A44〜A46」）: `arcade-daw-play.js` に ✂️ 部分録り直し（`mode: "punch"`・`punchRange`・`punchMerge`・`finishPunch`・新しいテイク）・🎯 タイミングの補正（`qzCalc`・`qzApply`・`qzRemove`・`qzHear`・元の演奏は `perf.qz`）・録った直後の「次へ」。`arcade-daw-band.js` に 🦍 演奏で作るの道案内（`flowSteps`・`flowHtml`・`lastLive`）。`arcade-daw.js` に `flowGo`（6 つの行き先・`UGDaw.flowGo`）・`flowBarHtml`・`playHost.go`・`xmHost.go` の play／band。**次は A46 までのまとめての検証**
- **[作業中・最小のスモークだけ・未検証・未公開・版は v3.12 のまま] 🦍 A41〜A43 演奏するように作曲できる DAW**（§347）: 新しいファイル `arcade-daw-band.js`（`UGBand`・🎄 の「🎸 バンド」タブ＝ A41 バンド伴奏・A42 セクションごと・範囲・フィル）。`arcade-daw-play.js` に `strumMake`・`strokesIn` の `opt.dens`／`opt.sv`（無ければ前と同じ）・A43 自分のパターン（`myPatExtract`・`myPats`・`ultimateGorillaDawStrumV1`・📐 のパネル）。`arcade-daw-xmas.js` はタブ・`xgenOf`・`chordPlan`／`chordApply` のバンドのギター・ウクレレの追従。`arcade-daw.js` は「🎸 バンド伴奏」の入口・`xmHost.hear`・再生の予約が影の曲のトラックも見る。2026-11-22 のユーザーの指示で iPhone 実機 QA を中断して開発を優先（A36・A37 は実機で合格・**A38〜A40 の実機 QA は保留**）。結果・未検証・心配は GAME_DESIGN §347「A41〜A43 の実装の結果」。**次はまとめての検証**（tests/ に A41〜A43 の自動テスト・Golden・Chrome の総合 QA・iPhone・Cubasis 3・耳）
- **[v3.13 で公開（2026-11-25）・Node と Chrome で検証ずみ・iPhone はまだ] 🦍 A36〜A40**（§346。A39 ＝ `PATS`・`patsFor`・`strokesIn`・`arpStrings`・`patPlay`／A40 ＝ `INST` の piano・drum・bass・`buildKeys`・`buildFor`・`keyOn`・`keyOff`・`drumHit`・`chordOn`・`bassTone`・host の `drumTo`・`place` の `drum`）: `arcade-daw-play.js` に 録り方（新しく・重ねる・別テイク）・🔁 くり返し・MIDI のテイク `clip.ext.mtakes`・`ext.perf` v2・🎸 ギター（`INST`・`gtrShapeOf` ＝ `UGGuitar.shapeQ`）・🪄 白玉 → ストローク（`chordSegs`・`songSegs`・`strokesIn`・`genRaw`・`genPlace`）。arcade-daw.js は `playHost`（`restore`・`dirty`・`frozen`・`hear`・`hearing`・`ins(tid, preset)`・`place` の `preset`・`tname`）・`schedule` の MIDI の `muteClip` と `pl.shadow`・クリップのボタン。**版の番号はまだ v3.12 のまま**（検証して公開するときに v3.13 へ）。一括検証（2026-11-22）の結果・直した不具合・残りは GAME_DESIGN §346「A36〜A40 の一括検証」、iPhone で試す手順は IPHONE_QA_DAW.md の「後日まとめて（A36〜A40）」（`MON_LOOK`・`LATE_OK`・`patRetake`・`releaseHeld`・stop hook の `leave()` を足した）。A37 の iPhone 実機 QA（2026-11-22）でカポの 2 つのモード（`ui.cmode` ＝ `snd` 初期・`form`・`chordBtns`・`formOf`・`capoInfo`・`ext.perf.cmode`。`ui.chord` はいつも鳴る音）を足した ＝ §346「A37 実機 QA で見つけた仕様の改善」
- **[v3.12] 🦍 A35・DAW の中でウクレレを弾いて録る**（§346）: `arcade-daw-play.js`（`UGDawPlay`・画面なしの `strum`／`build`／`perfOf` と、パネルの `html`／`bind`／`head`）・arcade-daw.js の `playHost`・`openPlay`・`renderPlay`・`st.view === "play"`・`startPlay` の `tag`（録音の伴奏の印・ほかの ▶ をことわる）。`clip.ext.perf`（弦の番号・raw・補正・`sig`）。設計から変えた所（弦ごとの本当の時刻・同じ高さの音を止める・音符の順）は GAME_DESIGN の §346「A35 の結果」。**A36 へは進まず報告で止める**（指示）。次の候補は §346 と TODO
- **[v3.11] 🦍 A34・スマホの速さ**（§345）: `clipHtml` の `svg.daw-minis`（音符ごとの要素をやめた）・`tpFollowTick` の `tpFol`（幅とスクロールは 0.3 秒ごと）・フリーズの 1 チャンネル（`frzRender`・`frzSched` のアップミックス・`bufBytes`・バウンスは 2 チャンネルに）。はかり方と前後の数字は GAME_DESIGN の A34。**A31〜A34 はここまで。次の候補**: ▶ 直後の停止・iPhone Safari／Cubasis 3／耳の確認（IPHONE_QA_DAW.md の「後日まとめて（A31〜A34）」）
- **[v3.10] 🦍 A33・MIDI の互換**（§345）: モデルの `midiParse`（ccs・marks）・`midiRead`（parts[].cc・markers）・`midiBox`（cc・prog）・`importApply`（`midiCcApply`・`ext.gm`）・`midiNewProject`（`midiMetersIn`・`midiSectionsIn`）・`midiCcLane`・`hasGm`。独立のパーサー `tests/smf-ref.js`。外部の照合（作業用・midi-file）の手順は GAME_DESIGN の A33。次は A34（スマホの速さ・はかってから）
- **[v3.09] 🦍 A32・フリーズ／バウンス**（§345）: DAW の `frz`（buf・key）・`frzKey`・`frzState`（ok／stale／nobuf）・`frzSet`（`pl.frz`）・`frzSched`（音声を鳴らす）・`frzRender`（`renderSong` の `rawGain`・5 番目の引数 buf）・`frzMake`・`frzOff`・`frzBounce`（短い ＝ importWav・長い ＝ longImport＋stageCommit）・`tPan`／`chainParams`／`setGain` のフリーズの扱い・`UGDaw.frz`。トラックの `ext.frz`。次は A33（MIDI の互換）
- **[v3.08] 🦍 A31・書き出しの安定**（§345）: `renderSong` に `renderKey`（鍵）・`rcache`・`pcmDiff`・`rcOk`。鍵が同じなら描いたうえでくらべ、±1 LSB のゆれだけなら前の WAV を返す（`ro.noCache` でそろえない）。`UGDaw.wav.cache`（state・clear・key・diff）。原因は Chrome の足し算の順番（GAME_DESIGN の A31）。**次は A32（フリーズ）→ A33（MIDI）→ A34（速さ）**。続きは GAME_DESIGN の「A31〜A34」と TODO の Version 3.08〜 から
- **[v3.07] 🦍 A30・ミックスの補助**（§345）: DAW の `mixRange`・`mixTracks`・`mixRole`・`mixRun`（1 本ずつ・やめられる）・`mixAdvise`（diag と sug）・`mixOvOf`・`mixApplySug`・画面 `st.view = "mixa"`・`UGDaw.mixa`。書き出しの `ro.range`／`rangePlan`。試聴の上書き `pl.opts.mix`（`tVol`・`tPan`・`masterVol`）。A27〜A30 はここまで。次は iPhone・Cubasis 3・耳の確かめ（IPHONE_QA_DAW.md）と、同じページで 2 回描くとビットが一致しない件の原因
- **[v3.06] 🦍 A29・セクションのつなぎ**（§345）: 🎄 `linkPlan(p, セクションの id, { kinds, dens, str, seed })`・`linkApply`・`linkRemove`・`linkRecPlans`・`linkRebuild`・`linkItems`・`linkHtml`・`p.ext.xmLinks`（o・mask・clips）・トラックの `ext.linkTrack`。モデルの `linkMasks`（`noteEvents` がマスクを見る）。次は A30（ミックスの補助）
- **[v3.05] 🦍 A28・オートメーション**（§345）: モデルの `AUTO_TARGETS`（expr・mod と cc）・`autoMove`・`autoCopy`・`autoPaste`・`autoCC`・`autoCCEvents`・`midiExport` の CC と `info.cc`・`info.autoEq`。DAW の出口に `ae`（Expression）・`auEdit`・`auBindGraph`。次は A29（セクションのつなぎ・フィル）
- **[v3.04] 🦍 A27・演奏の表情**（§345）: モデルの `HUM_PRESETS`・`humOf`・`humPlanClip`・`humWrite`・`noteEvents` の第 4 引数（試聴の上書き）・トラックの `ext.hum = { pre, amt, seed }`。DAW の 🎭（`humHtml`・`humAct`・`UGDaw.hum`）・↷（`edit.redo`・`st.redo`・`UGDaw.redo`）。次は A28（オートメーション・いまの 📈 9B-9 を広げる）
- **[v3.03] 🦍 A26・仕上げのスタジオ**（§345）: 🎄 `finishTab`・`finishSteps`・`energyPlan(p, セクションの id, 1〜5)`・`energyApply`・`energyRecPlan`・`energyItems`（A／B）・`ENERGY`・`p.ext.xmEnergy`・DAW の `xmHost.go`。`swapPlan` が 12/8 を 6/8 のパターンで作るように（いままでの不具合）。v3.0 シリーズ（A23〜A26）はここまで
- **[v3.02] 🦍 A25・ハモりづくり**（§345）: 🎄 `harmPlan(p, 主旋律の id, 種類, 音色)`・`harmApply`・`harmTab`・`HARM_KINDS`（up・down・oct・chord・counter）・`HARM_SNDS`・トラックの `ext.harm`。次は A26（仕上げのスタジオ）
- **[v3.01] 🦍 A24・フレーズの道具**（§345）: `st.roll.ms`（選んだ音）・`st.clip2`（コピー）・`phrCopy`／`phrPaste(p, t, 曲の tick, cb, "replace"|"mix")`／`phrTranspose`／`phrMove`／`phrLen`／`phrVel`／`fixOverlaps`・`phrHtml`／`phrAct`（`UGDaw.phrase`）。次は A25（ハモり）
- **[v3.00] 🦍 A23・メロディの補助**（§345）: `rollAssist`・`noteKind`・`assistGridHtml`／`assistBarHtml`（`.pr-cbar` は幅 0・`.pr-inner` は flex）・`st.rollAssist`・ステップ入力 `st.roll.step`・`stepAct`（`UGDaw.roll2`）。次は A24（フレーズの道具）
- **[v2.99] 🦍 A22・iPhone の仕上げ**（§345）: `.daw-tpwrap`（sticky）・`data-act="goBar"`（位置のボタン・`class="daw-pos"` のまま）・`tpFollow`／`tpFollowTick`（`UGDaw.follow()`）・「[」「]」。12/8 の作りなおしは `regenClip` で 6/8 ×2 小節。総合のテスト `tests/test-flow2.js`。§345 A19〜A22 はここまで
- **[v2.98] 🦍 A21・セクションとループ**（§345）: `secStep(±1)`・`loopSet(a, b, 名前)`・`loopSecs(i0, i1)`・`loopBars(b1, b2)`・`secBarHtml`・`secSheetHtml`・`secAct`（`UGDaw.sections2`）。**行の途中に「//」を書かない**（テストで見る）。次は A22（iPhone の仕上げと総合 QA）
- **[v2.97] 🦍 A20・トランスポート**（§345）: `pausePlay`／`resumePlay`／`togglePlay`・`nudgeBars(n)`・`tpGo(tick)`・`tpTapX(x)`・`tpButtons`・`st.paused`（`UGDaw.transport`）。**外から呼ぶ一覧の行に「//」を書かない**（行の残りが消える）。次は A21（セクションとループ）
- **[v2.96] 🦍 A19・その場でコードを変える**（§345）: DAW 側 `st.ced`・`cedOpen`／`cedHtml`／`cedClick`／`cedBind`（`UGDaw.ced` でテストから）。🎄 側 `chordParse(p, 名前)`・`chordCands`・`chordQuickPlan(p, 小節, id, how)`・`chordQuickApply`。次は A20（トランスポート）
- **[v2.95] 🦍 A18・Style Match の使いやすさ**（§345）: 12/8・倍のテンポの候補・テンポで迷うと拍子も 0.5 まで・スイングと 12/8・½／×2 のボタン（`data-xmcand="bpm:N"`）・録音中の秒（`.dxm-mtime`）。§345 A15〜A18 はここまで。残りは実機（iPhone・Cubasis 3）と本物の演奏での確認
- **[v2.94] 🦍 A17・Cubasis に渡す**（§345）: `UGDaw.handoff`（`info`・`text`・`html`）・`stemAll(cb, { kind, extra })`（ZIP にほかのファイルも）。シートの MIDI のトラックの番号は `midiExport().info.tracks` の順 ＋ 1（1 本目はテンポ）。次は A18（Style Match の使いやすさ）
- **[v2.93] 🦍 A16・iPhone 向けの保存**（§345）: `UGDaw.outName(base, 中身, 拡張子, 日時)`・`UGDaw.saveFile(blob, name, cb)`（結果 shared／canceled／download／fail）・`UGDaw.SAVE_NOTE`。新しい保存はこの 2 つを使う。`tests/test-export.js` は同じ名前の関数が 2 つないかも見る。次は A17（Cubasis 向けのパッケージ）
- **[v2.92] 🦍 A15・書き出しの再現性**（§345）: `UGMelody.decodeRate()`（44100）・`UGMelody.seedRand(seed)`・`wav.diag`（fp・prof）。テストは `node tools/test-diag.js` でも回せる（異常終了の場所が残る）。WAV の比べは「同じ端末なら fp・端末をまたぐと prof ±1」。次は A16（iPhone 向けの保存）
- **[v2.91] 🦍 A14・Style Match の精度**（§345）: `styleAnalyze` は `bpm.cands`・`meter.cands`・`key.cands`・`sig`（beat・tonal・flat・sharp・spread）を返す。`analysisToCond` は信頼度 0.6／0.55 以上だけ。`data-xmcand` の候補のボタン。検証の音は `tests/style-corpus.js`（合成）・測り方は `tests/test-style.js`。実演奏の検証は未確認（使ってよい録音が要る）
- **[v2.90] 🦍 A13・制作の流れの検証**（§345）: `tests/test-workflow.js`（`check(p, mel)` の点検・9 段階 ＋ 別のキー ＋ 復元のあとのグルーヴ）。新しい機能をつなぐときは、ここに 1 段階足して点検 0 を守る。次は A14（Style Match の精度）
- **[v2.89] 🦍 A12・トラック別 WAV（ステム）**（§345）: `UGDaw.stem`（`plan`・`one(tid, cb)`・`all(cb)`・`project`・`html`）。`renderSong(cb, { proj, noSend })`。テストは CRLF の作業ツリーでもそのまま通る（`tests/harness.js`）。Segmentation fault の記録と調べ方は GAME_DESIGN §345「開発環境の記録」。次は A13（制作の流れの検証）
- **[v2.88] 🦍 A11-2・Cubasis の改善**（§345）: `MIDI_DRUM_EXTRA`（83・84）・`midiDrumNotes` で読みもどしても消えない。§345 の A1〜A11 は一通り終わり。残りは耳・iPhone・Cubasis の実機の確認と、ステム WAV（設計だけ・ユーザーの確認待ち）
- **[v2.87] 🦍 A11-1・My Templates**（§345）: `myCapture`・`mySave`／`myList`／`myDel`（localStorage `ultimateGorillaMyTplV1`・20 個まで）・`myProject(item, key)`・`myExport`／`myImport`／`myAdd`（JSON `{ kind: "ug-mytpl", v: 1 }`）・`myTab`（🗂️ マイ）。次は A11-2（Cubasis の改善）
- **[v2.86] 🦍 A10・Style Match**（§345）: `styleScore`／`styleRank`（条件 → 点と理由）・`matchTab`（🎤 おすすめ）・`matchProject`・`styleAnalyze`（テンポ・拍子・スイング・調・明るさ・強弱と信頼度・端末の中だけ）・`analysisToCond`・`micStart`／`micStop`。次は A11（My Templates・Cubasis の改善）。注意: worktree が CRLF で取り出されると tests の書きかえが当たらないので、`git -c core.autocrlf=false archive` の LF のコピーで `node tests/run.js` を回す
- **[v2.85] 🦍 A9-2・拍子の変換**（§345）: `meterPlan(p, { num, den, melody })`・`meterProject`（新しい曲・`h.newSong`）・`patFor`・`PATMAP`・`METERS`。12/8 は 6/8 のパターンで 2 倍の小節。次は A10（Style Match・GAME_DESIGN §345 の計画）
- **[v2.84] 🦍 A9-1・テンポとグルーヴ**（§345）: `applyGroove(notes, drum, amt)`・`groovePlan(p, { bpm, amt })`／`grooveApply`・曲の `ext.xmGroove`・伴奏の `xgen.gv`・🥁 グルーヴ のタブ（`ui.tab = "groove"`・`ui.gbpm`・`ui.gamt`）。次は A9-2（拍子の変換・新しい曲として）
- **[v2.83] 🦍 A8-2・テンプレート 64**（§345）: `TPLS` に 16（48 の後ろ）・`PATS` に 8（`reggaeSkank`〜`neoSoul`・63 の後ろ）。v2.82 で足した 16 の音符は `FP282`（96 の指紋）で守る。次は A9（Groove Track・GAME_DESIGN §345 の計画）
- **[v2.82] 🦍 A8-1・テンプレート 48**（§345）: `TPLS` に 16（32 の後ろ）・`PATS` に 10（`ukeStrum`〜`pianoBlock`・53 の後ろ）・`SOUNDS` に 7（`more`）・`LIC.fs`（freesound の CC0）。いままでの 32 の音符は `FP280`（旧 4 構成）と `FP281L`（96／128）で守る。次は A8-2（＋16 → 64）
- **[v2.81] 🦍 A7・96・128 小節**（§345）: `FORMS` に `long96`・`full128`（3 つ目の要素 ＝ セクションの設定 `dd`）・`SECT` に `solo`・`drop`（`partFor(tr, t, T)` の決まり）・`trimOverlaps`・`planSecs`／`timeNote`（推定の時間・WAV の上限 330 秒）。いまの 4 構成の音符は `tests/test-arranger.js` の `FP280`（128 の指紋）で守る。次は A8（テンプレート 64 以上）
- **[v2.80] 🦍 A6・Gorilla Chord Track**（§345）: `regenClip(p, t, c, cmap)`・`chordPlan(p, edits, "keep"|"newtrack")`／`chordApply`・`deriveChords`・`chordOpen(bar)`（アレンジの `data-chordbar` から）・🎼 コード のタブ（`ui.tab = "chord"`・`ui.csel`・`ui.cedit`）。`xgen.end`（テンプレートのアウトロ）。アレンジ画面のコードの行は `arcade-daw.js` の描画（`chordH`）。次は A7（96・128 小節）
- **[v2.79] 🦍 Arrangement Studio A5・フルソングアレンジャー**（§345）: 伴奏のクリップの `ext.xgen.h`（音符の指紋・`clipState` で gen／edited／unknown／none）・`xgen.t`（型）・`xgen.sv`（強さ）。`swapPlan`／`swapApply(p, plan, "replace"|"newtrack", force)`・`sectionSwapPlan`・`genPart`（A6 でも使う）・`clipSpot`。🔁 差しかえ のタブ（`ui.tab = "arr"`・`ui.asec`・`ui.aclip`・`ui.aopt`）。伴奏を作る新しい所を足したら必ず `stampClip` を呼ぶ。次は A6 Chord Track（GAME_DESIGN §345 の計画）
- **[v2.78] 🦍 Arrangement Studio A4・部分テンプレート**（§345）: `partPlan(p, { tpl, ti, bar, bars, type, key, kmode, prog, chords, dest, seed })`・`partApply`・曲のコード `ext.xmChords`（`songChords`／`putChords`・テンプレートの `tplApply` も書く）・`secTypeOfName`。画面は `ui.part`（`partInit`／`partHtml`）。DAW のホストに `snapAll`・↶ は写しの `ext` も戻す。次は A5（フルソングアレンジャー・GAME_DESIGN §345 の計画）
- **[v2.77] 🦍 Arrangement Studio A3-2・テンプレート 32**（§345）: `TPLS` に 27 を足した（いままでの 5 つの後ろ・順番を変えない）。テンプレートは `kmode`・`mel` を持てる。`PATS` に 14（`strum`〜`brassStabs`・いままでの 39 の後ろ）・`SOUNDS` に 10（カテゴリ `more`・ゲームの録音）。テンプレートを足すときは: メタデータ（genre・moods・tags・aim）・4 構成 × メジャー／マイナーで `audit` が通る・ほかと似すぎない（`tests/test-arranger.js` が全部調べる）。次は A4（部分テンプレート・GAME_DESIGN §345 の計画）
- **[v2.76] 🦍 Arrangement Studio A3-1・テンプレートブラウザー**（§345）: テンプレートに `genre`・`moods`・`tags`・`rec`・`aim`（音符には使わない）。`GENRES`・`MOODS`・`FAMS`（楽器はトラックから `famsOf`）・`BPMS`・`hayOf`・`tplMatch(T, q, f)`・`tplSearch`・`tplPrefs`／`tplFav`／`tplUsed`（localStorage `ultimateGorillaXmasTplV1`）・`browseHtml`・`detailHtml`・`tplRefresh`（入力では行の表示だけ変える）。ui の `tq`・`tgen`・`tmood`・`tmeter`・`tbpm`・`tfam`・`tsel`。テンプレートを足すときは メタデータも書く（テストが全部を調べる）
- **[v2.75] 🦍 Arrangement Studio A2・コード・ハーモニー**（§345）: `chordOf` が `bass`（オンコード）・`fifth` を返す（パターンは `ch.fifth`・`bassOf` は `ch.bass`）。`CHORDS` に 30 足す（4 番目＝オンコードのベースの半音・id は `I_3` のように `_`）・`CHORD_LISTS`（maj 28／min 18）・`MINMAP`（メジャーの進行をマイナーに）・`SCALES`・`MODES`。`chordsFor(prog, bars, custom, mode)`・`scaleTone(..., mode)`・ジェネレーターの `mode`（xgen はマイナーのときだけ）・`tplPlan(..., formId, { key, kmode })`・曲の `ext.xmMode`。次は A3（テンプレートを 30 以上・テンプレートブラウザー）
- **[v2.74] 🦍 Arrangement Studio A1・テンプレートエンジン v2**（§345）: `arcade-daw-xmas.js` に セクションの型 `SECT`（8）・型のはじめの設定 `SECT_DEF`・構成 `FORMS`（std 16／short 32／full 48／long 64）・`formOf`・`partFor`（型ごとの楽器の出入り・テンプレートのトラックの 6 番目で上書き）・`progFor`・`shapeSec`（強さ・アクセント・盛り上がり・最後の和音）・`audit`（機械的な検査）。`tplPlan(p, id, mode, bar, seed, formId)`（formId なし＝標準＝v2.72 と同じ音符）。伴奏ジェネレーターの `nofill`・長さ 1〜64。テスト `tests/test-arranger.js`。次は §345 の A2（コード・ハーモニーの共通化）
- **[v2.73] 🛠️ デバッグセンター**（§344）: 新しいファイル `debug-center.js`（`window.UGDebugCenter`・`mount`／`reset`／`classify`／`matches`）。`script.js` は `renderSettingsBody()` をラッパーにして、もとの中身は `renderSettingsBodyRaw()`（デバッグのとき `#set-normal`・`#dbg-legacy` で包む）・`openSettingsModal()` で閉じた状態に・ショートカットの `debugCenterApi()`（`openArcadeModal` → `startArcadeGame("daw")` → `UGDaw.xmas.open()`）。新しいデバッグのボタンは、いままでどおり `renderSettingsBodyRaw()` の `if (DEBUG_MODE)` の中に足せば、見出しの文字でカテゴリに入る（合わなければ 📚）。テスト `tests/test-debugcenter.js`
- **[v2.72] 🎄 Gorilla Christmas Production Pack**（§343）: 新しいファイル `arcade-daw-xmas.js`（`window.UGXmas`・音色 `SOUNDS`・パターン `PATS`・`generate`／`place`／`regen`・テンプレート `TPLS`／`tplPlan`／`tplApply`／`tplNewProject`・解析 `analyze`／`recommend`・録音の 1 音 `note`・83／84 の `drum`・試聴 `pvPlay`・画面 `html`／`bind`）。`arcade-daw.js` は `XM()`・`st.view = "xmas"`（`renderXmas`・`xmHost`）・`schedule` の `sample` と 83／84・`startPlay` の録音待ち（`noSmp`）・`wavExport` の読みこみ・音色の欄。`arcade-daw-model.js` は `cleanInstrument` の `sample`・MIDI の `extGm`・`GM_DRUM_NAMES` の 83／84。テスト `tests/test-xmas.js`
- **[v2.71] 🖥️ ゴリラDAW の PC Studio**（§342 Phase 9B-21）: One DAW, Multiple Views。`arcade-daw.js` の表示（`viewMode`・`setViewMode`・`layout`・`syncLayout`・`hostClass`・localStorage `ultimateGorillaDawViewV1`）・1 拍の幅 `pxb`（`tickX`・`waveSvg`・`compWaveSvg`）・`stZoom`・アレンジの格子 `arrGridHtml(p, stu)`（モバイルと共通）・PC Studio は `st.view = "arr"` の別の並べ方（`studioHtml`・`stTransportHtml`・`stToolsHtml`・`stOverviewHtml`／`stOvSync`・`stMixHtml`・`stEditHtml`（`stRollHtml`・`stWaveSvg`）・`stRefHtml`・`stHead`・`bindStudio`・`stKey`）・root の `dstu-host`（stop hook で外す）・1 つの resize のリスナー・`UGDaw.view`・テスト用の `UGDaw.diag`（`dgLog`）
- **[v2.70] 🎧 ゴリラDAW の長い音声の読み込み・リファレンス**（§342 Phase 9B-20）: モデルの `probeAudio`／`probeMp4`（中身で形式）・`importBytesWhy`・`importSecWhy`・`isLongInfo`・`pcmBytes`・`shortSec`・`clipMaxTicks`・`assetRoomWhy`（長い素材 2 個・メモリ・合計）・素材の `kind`／`codec`／`long`・`sameAsset`（圧縮はハッシュと大きさ）・曲の `ref`（`refClean`・`setRef`・`refSet`・`clearRef`・`refSpan`・`playEndTick`）。`arcade-daw.js` の `audFileGo`（ふつうの WAV はこれまでどおり `importWav`）・`longImport`・`decodeAny`・`stageCommit`（Blob のまま IndexedDB・`storageRoom`）・`dataAB`／`dataSize`・`playRef`／`refOut`／`refOff`（`pl.mix.__ref`・スピーカーへ直接）・`abDaw`・`renderRef`（`st.view = "ref"`）・`UGDaw.ref`・`UGDaw.rec.room`。ZIP の版 2（`packFile(id, kind)`・`packNew`）
- **[v2.69] ⏱️ ゴリラDAW の再生のはじまり・リアルタイムの True Peak**（§342 Phase 9B-19）: `startPlay` は出口・FX・メーターを作り終えてから `pl.segs[0].t0` を決める（そのあいだ `autoPlan`・`dlyPlan` は `pl.prep` に積む）・`pl.start`（prepMs・prepCtx・lead）・`perfNow`。メーターの処理 U に True Peak（`processorOptions.tp` ＝ `tpTaps()`・前の 32 サンプルの輪・[エネルギー, ピーク, TP]）・`lm.tp`（はじめ OFF）・`lmSetTp`・`data-ms="lmTp"`・`.dlm-tp`／`.dlm-td`・`UGDaw.meter.setTp`。モデルの `loudLive` に tp・maxTp・tpDiff・`tpReset`
- **[v2.68] 🔍 ゴリラDAW の再生の音と WAV のピークのちがい**（§342 Phase 9B-18）: 原因は再生の予約の遅れ（メインスレッドが止まると、間に合わない音が同じ瞬間にまとめて鳴って重なる）。`arcade-daw.js` の `LOOK` を 0.3 秒に・`lateMark`（予約したときにもう過ぎていた音を `pl.late`・メーターの `lm.late` に数える）・メーターの `.dlm-late` の注意。テスト（`tests/test-daw.js`）のループの 3 か所は、予約の窓の終わりを v2.67 と同じ時刻にした。調べ方は GAME_DESIGN §342 9B-18（48kHz で書き出せるテスト用の写し・メインスレッドをわざと止める・§6 のケース A〜J）
- **[v2.67] 📏 ゴリラDAW の LRA・再生中のラウドネスメーター**（§342 Phase 9B-17）: モデルの `luGated`（Integrated のゲートを共通に）・`lraOf`（Tech 3342 の MATLAB の手順）・`loudLive`・`LRA_PAD`（1.5 秒）・`loudMeter().finish()` の `lra`／`lraLow`／`lraHigh`／`lraN`／`lraWhy`。`arcade-daw.js` の `LIM_WORKLET` に処理 U（`LM_NAME` ＝ `ug-daw-loud`・出力なし）・`lm`／`lmAttach`／`lmDetach`／`lmClear`／`lmValues`／`lmHtml`／`lmHead`・`UGDaw.meter`（set／reset／state／values）。`startPlay` の `lmFresh`（止まっていたなら新しく）・`stopPlay`・余韻のタイマー・`switchTo` で片づけ。📊 の LRA の行と帯（`.dlu-lrab`）。True Peak のときの Ceiling の単位 dBTP
- **[v2.66] 🎚️ ゴリラDAW の True Peak リミッター**（§342 Phase 9B-16）: `LIM_WORKLET` に処理 T（`LIM_NAME_TP` ＝ `ug-daw-limiter-tp`・`LIM_TP_OS` 8・`LIM_TP_HALF` 16・`LIM_TP_BETA` 8。P はそのまま）。`limNode(ac, "tp")`・`limSamples(rate, tp)`（＋2×HT）・`limKey`・`masterRtKey` の `"t"`・WAV の `stats.limMode`・📊 の `r.limMode`。モデルは limiter の `mode`（`"tp"` だけ書く・`fxSet(…,"lim","mode",…)`・↺ で消す）。`UGMelody.forgetCtx(ac)`（チョークの記録 `melodyCyms` から外す）を `renderSong` の終わり・やめたときに呼ぶ。精度の試験は Node（ワークレットのソースを vm で）＋ scipy（16・32 倍・FFT）
- **[v2.65] 🧹 ゴリラDAW の音声ノードの片づけ**（§342 Phase 9B-15）: `masterPrivOff` は `fx.nodes`（`UGMelody.buildFx` が返す 8 個・ディレイのフィードバックの輪）も外し、リミッターの `port` の `onmessage` を外して 200ms 後に閉じる。`renderSong` の `drainGo`（やめたら出口 `mlast` を外して `resume`・止まるたびに続ける）。`wavCanChunk`（suspend・`wav.noSuspend`・SynthTrack）と `WAV_SLOW_MAX`（60 秒）・`wavPlan` の `chunk`。ノードの計測はテストの QA の中だけ（WeakRef・connect／disconnect を包む）
- **[v2.64] 🎼 ゴリラDAW の長い曲（3〜5 分）・安定性**（§342 Phase 9B-14）: `arcade-daw.js` の `WAV_MAX_MUSIC`（330）・`WAV_LONG`（150）・`wavPlan` の `memMB`／`long`・`secText`。`renderSong(cb, ro)` は `suspend` で `WAV_STEP_FR`（88,064 フレーム）ごとに止まり、`more`（曲の写しで `WAV_AHEAD` 4 秒先まで予約）・`voFree`（鳴り終わって `WAV_VO_KEEP` 1 秒のシンセの声を出口から外す）・進み具合・やめる・60 秒のウォッチドッグ（`wav.noSuspend`）。SynthTrack（`mx.syn`）・`suspend` が無いときは全部を先に予約。モデルの `audioCutIds`／`fitAudioBox`・⏱ の `tpApi.cut`／`fit`。`arcade-melody.js` の `melodyAudioInit` は `"interrupted"` も resume。iPhone の手順は `IPHONE_QA_DAW.md`（実機では未確認）
- **[v2.63] 📊 ゴリラDAW の LUFS・True Peak の解析**（§342 Phase 9B-13）: モデルの `kCoef`／`loudMeter`／`tpTaps`（BS.1770-5・Tech 3341）。`arcade-daw.js` の `luSig`（曲のしるし・WAV を使い回すか）・`luAnalyze`（WAV の 16 bit を 1 秒ずつ）・`luApi`（`UGDaw.lufs`）・📊 の画面 `renderLufs`・`wav.sig`／`wav.limCeil`。テストのハーネスの Blob に `arrayBuffer`
- **[v2.62] ⏱ ゴリラDAW のテンポマップ**（§342 Phase 9B-12）: データは `tempo.points`（§340）。モデルの `tempoSet`／`tempoDel`／`tempoList`／`secBetween`／`delaySecAt`／`midiTempoCheck`・`midiNewProject(info, withTempo)`・`TEMPO_MAX`（64）・`sendTail` はいちばん長いディレイ。`arcade-daw.js` の `dlySeg`／`dlyPlan`（ディレイの時間の予約）・`tempoSched`（BPM を変えたら鳴らしなおすか）・`snapAll` にテンポ・⏱ の画面 `renderTempo`・`UGDaw.tempo`／`showTempo`・ルーラーの `.daw-tmk`・MIDI の読み込みの `midTempoMap`
- **[v2.61] 🌊 ゴリラDAW のトラック別リバーブ・ディレイ（センド FX）**（§342 Phase 9B-11）: モデルの `sendClean`／`sendOf`／`sendSet`・`sendFxClean`／`sendFxOf`／`sendFxSet`／`sendFxReset`・`sendLive`／`sendKey`（つなぎの形）・`delaySec`・`sendTail`（余韻・上限 10 秒）。`arcade-daw.js` の `revImpulse`（44.1kHz で作って写す・自分で正規化）・`sendBuild`（DAW のマスターの dry へ Wet だけ）／`sendOff`／`sendTaps`（パンのあと）／`sendUpdate`・`wavPlan` の余韻・🌊 FX の画面 `renderSendFx`・`UGDaw.sendFx`・`mixer.setSend`
- **[v2.60] 🎚️ ゴリラDAW のマスター EQ・ピークリミッター**（§342 Phase 9B-10）: モデルの `FX_LIM`・`fxItem`／`fxClean`／`fxOf`／`fxSet`／`fxReset` に `limiter`・`masterFx`／`masterLive`・`clean` で `master.fx` を整える。`arcade-daw.js` の `LIM_WORKLET`（`ug-daw-limiter`・mode lim／meter）・`limLoad`／`limState`／`limNode`・`masterRtKey`／`masterPriv`（DAW 専用の出口）／`masterPrivOff`／`masterUpdate`／`masterLatency`（録音の補正）・`renderSong` の `build`（ワークレットを待つ・5ms 戻す）・🎚️ MASTER の画面 `renderMaster`・`UGDaw.master`（`src` はテストでワークレットを Node で動かす）
- **[v2.59] 📈 ゴリラDAW のトラック・オートメーション**（§342 Phase 9B-9）: モデルの `autoClean`（`clean` で `track.auto` を整える）・`autoLane`／`autoActive`／`autoMoves`／`autoValueAt`／`autoAnchors`（テンポの点も）／`autoTickAt`／`autoSet`／`autoDel`／`autoOn`／`autoClear`／`autoNow`・`AUTO_TARGETS`（0〜1 の写し方）。`fxLive` は EQ のオートメーションも見る。`arcade-daw.js` の出口 `av`（音量のオートメーション・再生中はいつも／WAV は ON のトラックだけ）・`autoSeg`／`autoPlan`／`autoBind`／`autoLoopSeg`（AudioParam の予約）・`chainParams`・📈 の画面 `renderAuto`・`UGDaw.auto`／`showAuto`
- **[v2.58] 🎛️ ゴリラDAW のトラックごとの EQ・コンプレッサー**（§342 Phase 9B-8）: モデルの `fxClean`（`clean` の中で `track.fx` を整える）・`fxOf`／`fxLive`（効くもの ＝ sig）／`fxSet`／`fxReset`／`fxBoost`／`fxAutoMakeup`（ブラウザの自動のメイクアップの式）・`FX_EQ`／`FX_COMP`／`FX_BANDS`。`arcade-daw.js` の `trackIn`（音を入れる口・はじめて使うときに FX を作る）・`fxBuild`（WAV は効くノードだけ／再生中は道のクロスフェード）・`fxBranch`（パン → EQ → コンプ → メイクアップ）・`fxUpdate`・`rtKey`・`fxReduction`・FX の画面 `renderFx`・`UGDaw.fx`／`showFx`
- **[v2.57] 🎛️ ゴリラシンセ → ゴリラDAW**（§342 Phase 9B-7）: `arcade-synth.js` の `synDawPayload`／`synDawCheck`／`synDawSend`／`synDawHtml`（テイクの patch を送る）。モデルの `inboxClean` のパートの `patch`（2 KB・`UGSynth.patchClean`）・`patchPreset`／`patchInstrument`（新しいトラックの音色 ＝ inline の patch）・`INBOX_FROM` にシンセ。`arcade-daw.js` の `partSound`（受け取りの画面の音色）・試聴は patch・`BACK_GAMES` にシンセ
- **[v2.56] 🎻🎺 ゴリラストリングス・ゴリラホーン → ゴリラDAW**（§342 Phase 9B-6）: `arcade-strings.js` の `strDawPayload`／`strDawCheck`／`strDawSend`／`strDawHtml`・`arcade-horn.js` の `hrnDaw…`（編成のテイクはパートごと）。モデルの `takePayload` の `o.parts`・`INBOX_FROM` にストリングス・ホーン。`arcade-daw.js` の `BACK_GAMES`・受け取りの画面のはじめのパートの選び方（ウクレレ以外は全部）。テストの偽の IndexedDB は読みとりのあとに完了
- **[v2.55] 🎸 ゴリラベース・ゴリラギター → ゴリラDAW**（§342 Phase 9B-5）: モデルの共通の `takePayload`／`takeCheck`／`takeSend`・`INBOX_FROM` にベース・ギター・取りこんだトラックの絵。`arcade-bass.js` の `bassDawPayload`／`bassDawCheck`／`bassDawSend`／`bassDawHtml`（`bassSetup` の `data-dawt`）・`arcade-guitar.js` の `gtrDaw…`（同じ作り）。`arcade-daw.js` の `BACK_GAMES` にベース・ギター
- **[v2.54] 🎹 ゴリラDAW の標準 MIDI ファイル**（§342 Phase 9B-4）: `arcade-daw-model.js` の `midiExport`（曲 → SMF Format 1・PPQ 960・`noteEvents` の鳴る音符・`DRUM_GM` で DAW だけのドラムの番号を GM へ）・`midiParse`（バイト → トラック・音符・テンポ・拍子・数。上限と理由つきで断る）・`midiRead`（→ PPQ 960 のパート・テンポ／拍子の変化・入らないもの）・`midiBox`（→ 9B-2 の `importPlan`／`importApply` に渡す箱・ドラムは GM 35〜81 だけ）・`midiNewProject`・`GM_DRUM_NAMES`。`arcade-daw.js` の「📁 曲」の `midiHtml`（📤／📥）・確認の画面 `renderMidi`（`st.view = "midi"`・`st.mid`）・`midiImport`（新しい曲／いまの曲に新しいトラック・↶）・`UGDaw.midi`
- **[v2.53] 🎹🥁 ゴリラピアノ・ゴリラドラム → ゴリラDAW**（§342 Phase 9B-3）: `arcade-piano.js` の `pianoDawPayload`／`pianoDawCheck`／`pianoDawSend`（テイク → PPQ 960）・`arcade-drum.js` の `drumDawPayload`／`drumDawCheck`／`drumDawSend`（テイク・保存したリズム・番号はそのまま・25／26 は入れない）。モデルの `DRUM_NAMES`／`DRUM_SILENT`／`drumName`・受け取り箱の `src`・`preset: "drum"`・`importPlan` の `quant`（16 分にそろえる・重なる連打は残す）と同じ種類のトラックだけ。`arcade-daw.js` の `stepRows`（16 ステップの行を足す）・受け取りの画面の格子・ドラムの試聴・`BACK_GAMES` にピアノ・ドラム
- **[v2.52.1] 🎸 ゴリラDAW から元のゲームへ戻る**（§342 9B-2 の続き）: `arcade-daw.js` の `backGame`／`goBackGame`／`backHtml`（`st.backGame` ＝ 取りこんだゲーム・DAW をやめると消す）。`arcade.js` の `switchTo` が `opts.cameFrom` を付け、`internal.cameFrom()` で読む
- **[v2.52] 🎹 ゴリラウクレレの曲をゴリラDAW へ**（§342 Phase 9B-2）: モデルの受け取り箱 `inboxClean`／`inboxMake`／`inboxRead`／`inboxWrite`／`inboxClear`（`ultimateGorillaDawInboxV1`・1 つ・7 日）・`importPlan`／`importApply`（先に全部調べる・`ext.src.inbox` で二重をふせぐ・64 小節ごとに分ける）。`arcade-ukulele.js` の `ukeSeqParts`（MIDI の書き出しと共通）・`ukeDawPayload`／`ukeDawSend`・「🎹 DAWへ送る」の欄。`arcade-daw.js` の「📥 取り込み」の画面（`st.view === "inbox"`）・試聴（UGSynth に直接）。`arcade.js` の `internal.switchTo`。シンセのエンジンは変えていない
- **[v2.51] 🎼 ゴリラDAW のソングアレンジャー**（§342 Phase 9B-1）: モデルの `sectionsOf`・`addSection`／`updateSection`／`deleteSection`・`sectionRange`・`repeatPlan`／`repeatClip`・`clipsInSection`・`sectionCopyPlan`／`copySection`（先に全部を調べてから足す）。`arcade-daw.js` の「🎼 曲の構成」の画面（`st.view === "sec"`）・ルーラーのセクションの帯とキュー（`st.cue`）・クリップの「🔁 繰り返し」の欄（`st.repeat`）・↶ の写し `{ __all, tracks, markers }`。データは `project.markers` の `kind: "section"`（schemaVersion 1 のまま）。シンセのエンジンは変えていない
- **[v2.50] 🎧 ゴリラDAW のマルチ区間コンピング**（§341 Phase 9A-17）: モデルの `compRaw`・`compOf`（secs・ats・Ts・bad）・`audioSegs`（区間ごと）・`setComp`（`{ secs, cuts }`）・`compMerge`。`arcade-daw.js` の「コンピング」の節（下書き `st.cview.draft`・`comp.apply`・影の曲 `pl.shadow` で試聴）。公開前の版はタグ `pages-v2.49`（2145d3e）
- **[v2.49] 🎧 ゴリラDAW のコンピング Lite・削除の競合対策**（§341 Phase 9A-16）: モデルの `compOf`・`audioSegs`・`setComp`・`takeView`。`arcade-daw.js` の「コンピング Lite」の節（`comp`・`compPlay`・`compHtml`・`compWaveSvg`）と、素材ライブラリの `lockShared`・`lockExclusive`・`assetAddWhy`。公開前の版はタグ `pages-v2.48`（d8b1e1a）
- **[v2.48] 🎵 ゴリラDAW の素材ライブラリ**（§341 Phase 9A-15）: `arcade-daw.js` の「素材ライブラリ」の節（`libScan`（全部の保存曲）・`libRefs`（文字・メモリ・↶）・`libBusyWhy`・`otherTabs`（BroadcastChannel）・`libDelete`（直前に調べなおし・消えたことを確かめる）・`idbAll`・`idbDelete`・`libHtml`）。公開前の版はタグ `pages-v2.47`（9695432）
- **[v2.47] 🎙️ ゴリラDAW のテイク管理 Lite**（§341 Phase 9A-14）: `arcade-daw-model.js` の `cleanTakes`・`clipAssets`・`takesOf`・`addTake`・`selectTake`・`removeTake`。`arcade-daw.js` の `usedAssets`（全部のテイク）・`importWav` の `take`・`recOpenTake`・`takes`・`takeHear`・`takesHtml`・再生の `muteClip`。公開前の版はタグ `pages-v2.46`（a093792）
- **[v2.46] ✂️ ゴリラDAW のオーディオ編集 Lite・カウントイン**（§341 Phase 9A-13）: `arcade-daw-model.js` の `audioSpan`（鳴る範囲）・`audioEvents`（秒で計算）・`setAudioEdit`。`arcade-daw.js` の `audEnv`（ゲインの折れ目）・`playAudio`・「オーディオ編集 Lite」の節（`openAedit`・`aedit`・`aeditSvg`・`renderAedit`）・録音の `recClicks`（カウントイン）・`transportStop`・`recBannerHtml`。公開前の版はタグ `pages-v2.45`（0a2b029）
- **[v2.45] 🎙️ ゴリラDAW のマイク録音**（§341 Phase 9A-12）: `arcade-daw.js` の「マイク録音」の節（`recStart`・`recWire`・`recNode`（AudioWorklet の文字列 `REC_WORKLET`／ScriptProcessor）・`recBegin`（伴奏の時計で f0）・`recChunk`・`recWav`（16bit モノラル）・`recStop`（`importWav` へ・`src:"rec"`）・`recRelease`（マイクを必ず止める））。手の補正は `ultimateGorillaDawRecV1`。公開前の版はタグ `pages-v2.44`（dda8b8f）
- **[v2.44] 📦 ゴリラDAW のプロジェクトパック ZIP**（§341 Phase 9A-11）: 新しい `arcade-daw-zip.js`（`UGDawZip`: crc32・sha256・inflateRaw・zipBuild・zipRead・zipData）。`arcade-daw.js` の `packExport`（IndexedDB の元の WAV・SHA-256・manifest）・`packImport`（全部確かめてから保存・新しい曲 ID で登録・いまの曲は変えない）。公開前の版はタグ `pages-v2.43`（f423742）
- **[v2.43] 🎵 ゴリラDAW のオーディオトラック**（§341 Phase 9A-10）: `arcade-daw-model.js` に `parseWav`・`hashBytes`・`addAudioTrack`・`addAudioClip`・`audioEvents`・`computePeaks`。`arcade-daw.js` に IndexedDB（`ultimateGorillaDawAudioV1`・`blobs` と `meta`）・`importWav`（保存を確かめてから曲を変える）・`playAudio`・`waveSvg`・素材がないときの表示と選びなおし。WAV の書き出しにもふくめる。公開前の版はタグ `pages-v2.42`（b1a68bd）
- **[v2.42] 🎵 ゴリラDAW の WAV の書き出し**（§341 Phase 9A-9）: `arcade-daw.js` の `renderSong`（`UGMelody.audio` を差しかえ・`pl` をオフライン用にして `schedule()`）・`wavExport`・`bufStats`。`UGMelody.buildFx` を公開。上の段のボタンが 16 ステップ・ミキサーで効かなかった不具合を直した。公開前の版はタグ `pages-v2.41`（22dd9c6）
- **[v2.41] 💪 ゴリラDAW のドラムの表現**（§341 Phase 9A-8）: モデル `setStepVel / swingOf / swingDelay / PATTERNS / applyPattern`（`noteEvents` に `rel`）。画面は `steps.pick / setVel / setSwing / pattern / mode`。ハイハットの開閉は `schedule()` の `mxd.openHat`（1 打ごとのゲイン）。公開前の版はタグ `pages-v2.40`（dda90c2）
- **[v2.40] 🥁 ゴリラDAW のドラム**（§341 Phase 9A-7）: モデル `addDrumTrack / isDrum / toggleStep / DRUM_KIT / STEP(240)`。画面は `arcade-daw.js` の `renderSteps` と `steps.toggle`。再生は `schedule()` の中で `UGMelody.drum(…, トラックの出口)`。公開前の版はタグ `pages-v2.39`（04357bc）
- **[v2.39] 🎚️ ゴリラDAW のミキサー Lite**（§341 Phase 9A-6）: `arcade-daw.js` の `mixer`（setVol / setPan / setMaster / resetTrack / commit）と `renderMix`。DAW のマスターは `pl.mix.__master`（ゲイン 2 つ）。トラックの削除は `ops.deleteTrack`（確かめは `st.confirmDel`）。master.vol を音に使うようになった（÷100）。公開前の版はタグ `pages-v2.38`（bb2f8cf）
- **[v2.38] 🧩 ゴリラDAW のトラック・クリップの編集**（§341 Phase 9A-5）: モデル `addTrack / moveTrack / addClip / duplicateClip / moveClip / resizeClip / deleteClip`（同じトラックで重ねない）。画面は `arcade-daw.js` の `ops`。↶ は `st.undo`（トラック全部の写し・ピアノロールと共通）。公開前の版はタグ `pages-v2.37`（417b8c5）
- **[v2.37] 💾 ゴリラDAW の曲の保存**（§341 Phase 9A-4）: `ultimateGorillaDawV1`（一覧）＋`ultimateGorillaDawV1:p:<ID>`（曲）。`arcade-daw.js` の `saveNow`（書いて読みなおして確かめる）・`markDirty`（0.5 秒でまとめる）・`proj`（一覧・開く・新しい曲・名前・JSON）。形の確認は `UGDawModel.fromRecord / parseRecordText`。公開前の版はタグ `pages-v2.36`（cb5ce5c）
- **[v2.36] 🎹 ゴリラDAW のピアノロール**（§341 Phase 9A-3）: クリップをタップで開く。編集は `UGDawModel.noteAdd / noteSet / noteDelete`、画面の操作は `arcade-daw.js` の `edit`（↶ 20 段）。再生中に直すと `resync()` で同じ位置から鳴らしなおす。保存はまだない（9A-4）
- **[v2.35] 🎚️ ゴリラDAW の試作**（§341 Phase 9A-1・9A-2）: `arcade-daw-model.js`（§340 のデータの形）と `arcade-daw.js`（画面・再生）。開発は `daw-mvp-9a` ブランチ（9abe9b8＝Phase 8 の WIP の上）。公開版は新しいシンセのエンジンなしで `UGSynth.note` で鳴る。公開前の版はタグ `pages-v2.33-before-daw`（c78c306）
- **[v2.34] 🎛️ シンセ高度化プロジェクト Phase 0**（§330）: **いちばん先にやるのはシンセの高度化**（Phase 1〜7・TODO の先頭）。CLAUDE.md の技術ルールを A（既存コード・ES5）と B（新しいシンセのコード・TS・ビルド・ワークレット・WASM 可）に分けた。file:// では ES モジュール・Blob URL のワークレット・fetch が使えず、data: URL のワークレットと base64 の WASM は使えた（Chrome・Edge 156 で確認。Safari・Firefox は未検証）。ピアノの音色の不具合（B1）を直した。旧データの見本 `tests/fixtures/synth-v1-data.json` と旧音色の基準 `tests/fixtures/synth-v1-golden.json`（`node tools/synth-golden.js` でくらべる・Chrome が要る）。不具合 B2〜B4 は Phase 1・5 で直す。**大型改修のあいだの commit・push は、ユーザーの許可をもらってから**。`HANDOFF_SYNTH_DAW_REPORT.md`（v2.33 の調査レポート）は消さない
- **[v2.33] 🎛️ ゴリラシンセのパターン演奏**（§329）: ゴリラピアノの §323 と同じ作り（`pat` / `patStep` / `drumStep` / `bassStep`）。鳴らし方・和音の並べ方は `UGPiano`（PLAYS・barSteps・voicing・play）。コードのボタン 7つ（キー 1〜7・`setChord` → `pend`）。タブ sound / play / pat / band。**§328 の機能の一覧表**（GAME_DESIGN）の次は 2（ギター・ストリングス・ホーンにじぶんのパターン）
- **[v2.32] 🪕 ウクレレの種類ごとの音の太さ・余韻**（§327）: `fs_uke_concert` / `fs_uke_tenor` を EQ と余韻のばし（vscoconv の `eq` / `slow`）で作りなおし。`MELODY_UKE_TYPES` に鳴らす長さ・残す長さ（`setUkeType` が 140 の HOLD / TRIM を変える）
- **[v2.31] 🏠 はじめの画面へ・ウクレレの種類をすぐ変える**（§326）: 遊んでいるあいだの下のボタンに `data-sys="top"`（setup のあるゲームだけ。スコアは report）。`api.restart(config)` で同じゲームを新しい設定ではじめなおす（setTimeout のあと）。ウクレレのフリー演奏のパネルに種類の選択（`ukeTypeChange`）。パッドの鳴らし方と ▶ パターンは同じ設定（ウクレレ `padP.play` = `padP.ppat`・ピアノ `padArp` = `ppat`）
- **[v2.30] 🪕 ウクレレの種類**（§325）: `ukePrefs().type`。`ukeApplyType` が `UGMelody.setUkeType`（140 のファイルを fs_ukulele / fs_uke_concert / fs_uke_tenor / acoustic_guitar_nylon に）と `UKE_BARI`（バリトン 5）を決める。バリトンは `ukeMidi`・`ukeVoice(Pos)`・`ukeDetect(More)` の3か所で 5 半音ずらし、辞書は `ukeDict`（バリトンでは null）。パッドはバリトン用に別キー。コンサート・テナー・バリトンの単音の自由な録音は見つかっていない（見つかったら差しかえ）。**次は §321 の 3（楽器ゲームの機能の一覧表）**
- **[v2.29] 🎼 ゴリラウクレレのパターン演奏**（§324）: フリー演奏の `upat`（`upStart` / `upStep` / `drumStep` / `bassStep`）。鳴らすのは `current()`（指板の形）、コード進行・予約したパッド（`upend`）は小節の頭で `padShapeOn`。設定は `padP`（ppat / swing / cprog / key / scale / sev / drum / bpat / uvol / bvol / dvol）。1小節の拍はパターンの拍子。**次は §321 の 3（楽器ゲームの機能の一覧表を作って、足りないものをそろえる）**
- **[v2.28] 🎼 ゴリラピアノのパターン演奏**（§323）: `pat`（`patStart` / `patStep` / `drumStep` / `bassStep`。ストリングスの §302 と同じ作り）。鳴らし方はパッドと同じ `PIANO_PLAYS`（`prefs.ppat`。`pianoBarSteps` で1小節）。コードは `cur`（`degChord` ＝ キーのダイアトニック・`padChordObj` ＝ パッド・伴奏は `back.chords`。伴奏は `UGBass.backing` があればそちら）、パッドは `pend` で次の小節から。パネルはタブ（`prefs.tab` keys / pat / band / key）。録音をとめたとき、先に予約したパターンの音は入れない。**次は ゴリラウクレレのパターン演奏（§321 の 2 の残り）**
- **[v2.27] 🎹 グランドピアノ・エレピの生の録音**（§322）: 番号 0 ＝ `sal_grand`（Salamander・CC BY 3.0）、1 ＝ `vsco_piano`（アップライト。v2.26 までは 0）、2 ＝ `gs_cp80`、4 ＝ `gs_wurli`（GregSullivan E-Pianos・CC BY 3.0）。`electric_piano_1` は消した。ゴリラピアノの `PIANO_VOICES` に 1・2。ハモンド系オルガンは自由な録音がないのでパイプオルガン＋シンセ。**次は §321 の 2（ゴリラピアノ・ゴリラウクレレにパターン演奏）**
- **[v2.26] 🪕 ウクレレを生の録音に**（§321）: 音色番号 140（`MELODY_UKE`・`UGMelody.UKE`）＝ `fs_ukulele`（freesound Sadiquecat・CC0）。MIDI は `melodyGmProg` で 24。`UKE_PROG` = 140、トラックの音色は `ukeProgVal`（0〜127 と 140）、古いセーブは `uk` のしるしで1回だけ 24 → 140。**これからの計画は GAME_DESIGN §321**（エレピ・ピアノの種類・オルガン → ピアノ・ウクレレのパターン → 機能をそろえる → DAW）
- **[v2.25] 🎛️ シンセ: アルペジエーター・じぶんの音色・伴奏・よこ向き**（§320）: `prefs.arp`（`synArpClean`・`synArpOrder`）。`arpStep()` が step ごとに先読み（録音中は録音の拍・伴奏中は曲の拍にそろえる。弾いた音は rec.notes へ直接）。アルペジエーター ON の鍵盤は held に入れるだけ。じぶんの音色は `ultimateGorillaSynthMyV1`（`synMyPut` 同じ名前は上書き・`prefs.mine`）。伴奏はゴリラホーンと同じ作り（`backStart / backStep / backStop`）。よこ向きは `synLayout(land, h)`（白鍵 15・`synKeys(n)`）
- **[v2.24] 🎛️ ゴリラシンセ**（§319）: `arcade-synth.js`（`window.UGSynth`・ホーンのあと）。音色は `synPatchClean`（`SYN_PARAMS`）、声は `synVoice / synRelease / synPitch / synSetCut / synSetLfo`、シーケンサーの1音は `synNote`（`kill`）。シーケンサーの `ynotes` トラックは `patch` を持ち、`ukeSeqPlayEvent` が `UGSynth.note` で鳴らす（`ukeXClean` で `patch` を残す・`ukeSusStop` は `kill` を呼ぶ）
- **[v2.23] 🎹 ピアノの音色をふやす**（§318）: `PIANO_VOICES` に 19・13・9。のばせる音色は noteOn で `UGStrings.hold`、noteOff で `UGStrings.stop`（`holds[id]`・やめるときは `pianoHoldsOff`）。次はゴリラシンセ（§319〜・別ゲーム）
- **[v2.22] 🎹 ピアノ・オルガン・鉄琴・木琴を生の録音に**（§317）: 0 vsco_piano・19 vsco_organ・12 vsco_marimba・13 vsco_xylo・9 vsco_glock。番号だけのファイル（ピアノ・オルガン）は変換スクリプトに一覧（list）と高さのずれ（off）を渡して作る。`UGStrings.sustains` にオルガン（19）も
- **[v2.21] ⏩ 録音の先読み**（§316）: `UGMelody.prefetchSamples(progs)`（`melodySamples.pre`）。ストリングス・ホーンは `progsNow()` を画面を開いたときに先読み、楽器・編成の変更は `preload(progs)`
- **[v2.20] 🎼 シーケンサーの弦・管をのばす**（§315）: `ukeSeqPlayEvent` の note は、`ev.sec` があり `UGStrings.sustains(prog)` なら `UGStrings.note`（のばせる声・強さで弱い/強い）。鳴っている声は `ukeSusVoices`、止めるのは `ukeSusStop`（`UGUkulele.susStop`。ゲームの伴奏の backStop からも）
- **[v2.19] 🎻 ゆったり合奏も生の録音に**（§314）: 49 → vsco_ens（1049 → vsco_ens_p）。立ち上がりは `MELODY_SAMPLE_ATTACK`（`UGMelody.sampleAttack`）。`strVoice` は立ち上がりのゲイン（into）を src と g のあいだに入れる。これで弦・管はぜんぶ生の録音
- **[v2.18] 🎷 テナー・バリトン・ブラスセクションも生の録音に**（§313）: mtg_tenorsax・mtg_barisax（MTG Solo Saxophones・CC BY 4.0。sfz の key と tune から）、vsco_brass（VSCO のトランペット・ホルン・トロンボーンを scratchpad の brassmix.js で重ねる）
- **[v2.17] 🎷 アルト・ソプラノサックスを生の録音に**（§312）: iowa_altosax・iowa_sopsax（と _p）。アイオワ大学 MIS の AIFF（1ファイルに半音ずつ何音も）を無音で1音ずつに切って（変換スクリプト iowasplit.py は scratchpad。音の数が名前の音域と合うかを確かめる）、§310 と同じ作り方。テナー・バリトンサックス・ブラスセクションは FluidR3 のまま
- **[v2.16] 🎺 金管・木管を生の録音に**（§311）: vsco_trumpet・trombone・tuba・horn・oboe・bassoon・clarinet・flute（フルートは1段階）。弱い録音は ＋1000。作り方は §310 と同じ（変換スクリプトは名前と高さのずれる録音を落とす）。`MELODY_SAMPLE_V` "2.16"
- **[v2.15] 🎻 ストリングスを生の録音に**（§310）: samples/vsco_*.js（VSCO 2 CE・CC0。22050Hz mono mp3 56kbps）。弱い録音は音色番号 ＋1000（`MELODY_SAMPLE_FILES[1040]` など）で、`melodyLoadSamples` が自動でいっしょに読む。`UGStrings.voice` は `src`（強い・`gL`）と `src2`（弱い・`gS`）を同時に鳴らし、`strLevel` が `STR_LAYER_LO〜HI`（0.3〜0.95）で等パワーに混ぜる。くり返しの終わりは `strLoopPoints` が波の形の合う所に。バンクは録音のくり返しの所をクロスフェード済み。`MELODY_SAMPLE_KEEP` 16・`MELODY_SAMPLE_V` "2.15"
- **[v2.14] 📱 ホーンのよこ向き・リズムゲーム**（§309）: `hrnLayout(land, h)`。リズムゲームは `hrnRhythm`（`hrnChart(song)` の長い音符・レーン ＝ 度数 0〜7・`HRN_SCALE_C`）。ベースは曲の小節ごとのコードのルートを4分で
- **[v2.13] 🎼 ホーンセクション**（§308）: `prefs.view` "section"・`prefs.sec`。和音は `hrnSectionNotes(ch, sev, parts)`、のばす音は `voiceOn / voiceOff`（`svo`）、ボタンは `hc`。パターン・ドラム・ベース・伴奏・パートごとの録音はストリングスと同じ作り（録音は id ごと・`rec.insts` で楽器）
- **[v2.12] 🎺 ゴリラホーン**（§306・§307）: `arcade-horn.js`（`window.UGHorn`）。のばす音は `UGStrings.voice / pitch / level / stop / vibrato`。1音だけ鳴る: 指の重なり held（あとから押したものが上）を `sounding()` が見て、スラーなら `pitch` で高さだけ変える。息の強さは `hrnBreath(キーの上からの割合)`、ベンドは押した所からの横のずれ。キーは `hrnRowNotes(hrnBase(楽器, キー, オクターブ) + 段, スケール, 半音階)`
- **[v2.11] 🎻 パートごとに録る・送る**（§305）: 録音の open に楽器（4つ目）を持ち、`recStop` で楽器ごとに分けて `take.parts`（`strPartsClean`）。再生は `strPlayList(take)`、送るはパートごとに `xAdd(tracks, "snotes")`
- **[v2.10] 🎻 編成**（§304）: `prefs.orch`（`strOrchClean`）。和音の音は `chordNotes(ch, sev)` → 編成 ON なら `strOrchNotes(ch, sev, parts)`（[{ inst, m, n }]）。人数は `STR_DETUNE` でずらして重ねる。`noteOn(..., ins, norec)` / `pluck(..., prog, norec)` で楽器と録音を分ける
- **[v2.09] 📱 ストリングスのよこ向き・リズムゲーム**（§303）: `strLayout(bow, { land, h })` が持ち方（`UGBass.grip`）で板・弓の所・左利きを決める（`strColX` / `strFretX` / `strSemiX`）。リズムゲームは `strRhythm`（`strChart(song, level)` の長い音符。`press` / `release` で和音をのばし、75% 押していたらキープ）
- **[v2.08] 🎼 ストリングスのパターン・バンド・伴奏**（§302）: `STR_PATS` の文字を `patStep` が予約（のばす音は `strVoice(..., when)`・`strLevel(v, lv, tau, when)`・`strStop(v, rel, when)`、前の音は `patRelease`）。ドラム・ベース・伴奏はゴリラギターと同じ作り（`drumStep` / `bassStep` / `backStart` など）
- **[v2.07] 🎻 ゴリラストリングス**（§300・§301）: `arcade-strings.js`（`window.UGStrings`）。のびる音は `strVoice(prog, m, 出口)`（サンプルを loop・loopStart 1 秒〜おわりの 0.25 秒前。読めていなければ合成音）を `strPitch` / `strLevel` / `strStop` / `strVibrato` であやつる。ソロは左手 left（弦 sn・半音 semi 小数）と弓 bows（行・速さ → 大きさ `strBowLevel`）。合奏コードは `strVoicing`。出口は `UGBass.bus(buses, "s")`
- **[v2.06] 🎮 コードの列のリズムゲーム**（§299）: `gtrRhythm` の cfg.grid（レーン ＝ 曲のコードの度数の出てくる順 `cols`、音符の向きは n.dir）と cfg.land（`gtrLayout({ land })`・見える時間 1.0 秒）。ベストのキーは `@g` つき
- **[v2.05] 🎛️ エフェクト**（§298）: `gtrBus(st, voice, vol, fx)` の fx（{ ch, dl, rv }。`gtrFx(prefs)`）で、`gtrFxBuild` が作ったコーラス・ディレイ・リバーブの道の混ぜる量を変える
- **[v2.04] ⚡ パワーコード・カポ**（§297）: `modShape(pc, q, b)` がパワーコード（q → "pow"）とカポ（c 半音下の形 ＋ c フレット。sh.capo）をかける。`shapeOf` / `shapeAt` はここを通る。右手で弾くときの `pickNote` はカポより下にならない
- **[v2.03] 🤚 ブリッジミュート**（§296）: `prefs.pmute` のとき `playString` が `GTR_PMUTE`（0.16 秒）で止める（エレキは `GTR_MUTED` のサンプル）。録音はすぐ閉じる
- **[v2.02] 🎸 チョーキング**（§295）: 指（press / held）に bd（上げている半音）を持ち、`bendTo(指, 弦, gtrBendOf(縦の量, 行の高さ))` が `voiceBend(h, cur + bd)`。`strVo[sn].cur` は押さえた音のまま（録音も）
- **[v2.01] 🎹 じぶんのコード**（§294）: `prefs.myc`（{ r, q, b } ×7）・`prefs.myOn`。`chordObj(d)`（`UGBass.songChord(gtrSlotName(枠))`）と `shapeOf(d)`（`gtrShapeQ`）がコードと押さえ方の入り口（ベースのパターン・コード進行もこれを使う）。設定は `gtrPrefsFull()` で枠を整える
- **[v2.00] 🎶 ストロークの強さ**（§293）: `gtrVelocity(速さ)`（0.4〜1.2）。指の press / picks に f（フレーム）を持ち、`swipeVel(p, y)` で倍率を出す。ベースの右手も同じ式
- **[v1.99] 🎶 コードの位置・左利き**（§292）: `gtrLayout({ cpos })`（"near" / "far" / "side"）。よこ向きの左利きは `GTR_CREV` でコードを右から（`gtrChordRect`・`gtrGridCol`・`drawGrid`）
- **[v1.98] 🎶 ストロークのよこ向き**（§291）: `gtrLayout({ cgrid })` が `GTR_CMODE`（"strip" たて / "side" よこ / "grid" コードの列）と弦の所 `GTR_STRUM_X0〜X1` を決める。`gtrChordRect` は形ごと。コードの列は `gtrGridCol(x)`・`colShape(i)`（指 press に col を持つ）
- **[v1.97] 🎶 ストロークの向き**（§290）: ストロークの弦は `gtrStrumLineY(sn)` で上が1弦（sn 5）・下が6弦（sn 0）。`GTR_STRUM_Y`〜`GTR_STRUM_BOT` が弦、その下 `GTR_CHORD_Y` がコードの段（`gtrLayout` が決める）。指が上へ動く ＝ ダウン
- **[v1.96] 🎸 ギターの本物の音色**（§289）: `GTR_VOICES` は [id, 名前, GM の番号, エレキか, 大きさ]。エレキ 26・27・29・30 と、カッティング用のミュート 28（`GTR_MUTED`）を `MELODY_SAMPLE_FILES` に追加。アンプ（`GTR_AMPS`）はなくした。ギターのサンプルは `MELODY_SAMPLE_TRIM` で 3 秒残す
- **[v1.95] 📱 ギターのよこ向き・持ち方**（§288）: 持ち方は `UGBass.grip / gripStep / gripBox / gripRows`（`ultimateGorillaGripV1`）。ギターは `gtrLayout({ land, h, pick })` が板・右手の所・列の数をまとめて決める（`create` の `applyLand`）。ベースは `bassSetPick` がよこ向きのとき持ち方を使う。列の x は `gtrColX` / `bassColX`、区切りは `gtrFretX` / `bassFretX`（`*_MIRROR` で右から）。いまの形は `geom()`
- **[v1.94] ✋ 右手ピッキング**（§287）: `gtrSetPick` / `bassSetPick` が列の数と板のはば（`*_PICK_X` から右が右手の所）を変える（`bassSetLayout` は PICK をとくので、`applyLand` のあとに `bassSetPick`）。左手は `held`（指 → 弦・フレット）、右手は `picks`。ギターは `strVo`、ベースは `pv[弦]` で鳴らす（録音の id は "s弦" / "k弦"）。`heldChanged` で鳴っている弦を bend / ミュート
- **[v1.93] 🎮 ギターのリズムゲーム**（§286）: `create` の `cfg.mode === "rhythm"` で `gtrRhythm`。譜面は `gtrChart(song, level)`（`GTR_SONGS` のストロークのパターン × コード進行。D x → レーン 0、U s → レーン 1）。判定は `UGBass.JUDGE / rjudge / rank / tendency`。曲のあいだ `band()` がゴリラドラムとゴリラベースのパターンを鳴らす。ベストは `ultimateGorillaGuitarBestV1`
- **[v1.92] 🤘 ギターの送る・伴奏**（§285）: `gtrSendToSeq(take)` が `UGUkulele.xAdd(tracks, "gnotes")` に音色の `GTR_VOICES[4]` で入れる（1000 音まで）。伴奏は `UGBass.backing / backEventOn / chordIdx` を使い、`backStart / backStep / backStop` はゴリラベースと同じ。曲のウクレレ（`ev.track === "uke"`）は `prefs.backUke` のときだけ。押さえ方は `shapeAt(拍)`（曲のコード・`gtrSongSev` で 7th）。分数コードは `ch.r`（/ の左）から
- **[v1.91] 🤘 ギターのパターン・バンド**（§284）: `GTR_PATS` の文字（D U x s B 1〜6 -）を `patStep` が 0.1秒先まで予約して `strum(dir, dt)` / `playString`。小節の頭で `barChord`（予約 `pend` → コード進行）。ドラムは `drumStep`（ゴリラベースと同じ）、ベースは `bassStep` が `UGBass.patterns / tokNote / tokLen` で音色 33 を鳴らす。出口は `UGBass.bus(buses, "b" / "d")`。パターンやドラムを切りかえたら `patRetime`（拍はそのまま）
- **[v1.90] 🤘 ゴリラギター**（§282・§283）: `arcade-guitar.js`（`window.UGGuitar`）。弦の番号 sn は 0 ＝ 6弦〜5 ＝ 1弦（`GTR_OPEN`）。単音の画面は上が1弦（行 r → sn = 5 − r）、ストロークの画面は上が6弦。1本の弦は1音だけ（`strVo[sn]`・`playString` / `stopString`）。押さえ方は `gtrShape(UGBass.chord(...), sev)`（開放のコード `GTR_OPEN_SHAPES` か E / A の形のバレー）。エレキは `gtrBus` がアンプ（ハイパス → 入力 → tanh → ローパス → 出力）を作る。コード・スケールはゴリラベース（`UGBass`）のものを使う（読み込みはベースのあと）
- **[v1.89] 🧠 クイズ**（§281）: `create` の `cfg.mode === "quiz"` で `bassQuiz(api, cfg)`（kind "fret" / "ear"）。問題は `bassQuizMake(kind, rnd)`、度数の答えは `BASS_EAR`、ボタンは `bassEarRect`。ベストは `BASS_BEST_KEY` の `quiz@fret` / `quiz@ear`
- **[v1.88] 🔥 むずかしい**（§280）: `bassChart(song, "hard")` は `bassFillTok`・`bassApproach` を使い、奇数の拍の +0.75 に `ghost: true` の音を足す（その拍の後半が空いているとき）。リズムゲームはゴースト音を短く小さく＋`bassHit("ghost")` で鳴らし、✕ で描く。`BASS_SONGS` は12曲
- **[v1.87] 🎯 タイミングのくせ**（§279）: リズムゲームの `hit` がずれ（秒）を `offs` にためて、`finish` で `bassTendency(offs)` の文を結果にそえる
- **[v1.86] 📈 だんだん速く**（§278）: `patStep` の頭で、5・9…小節目のマスを予約するとき `bpm` を `prefs.ramp` だけ上げ、`pat.t0` をその小節の頭の時刻のまま付けかえる（`pat.ramped`）。`patStop` で `bpm = prefs.bpm` にもどす。`prefs.ramp`（`BASS_RAMPS`）・`prefs.rampMax`、action `ramp` / `rampmax`
- **[v1.85] 🎢 フィル**（§277）: `bassFillTok(per, b, meter)` が4小節目の最後の1拍の文字を `BASS_FILLS[1拍のマスの数]` から返す。`patStep` はその文字を1マスの長さで鳴らす。`prefs.fill`・action `fill`
- **[v1.84] 🔀 つなぎの音**（§276）: `patStep` で `prefs.appr` のとき、変わり目まで1拍以内に始まって変わり目までつづく音を `bassApproach(m, nextRoot)` にする（A の音・同じルートは変えない）。action `appr`
- **[v1.83] 📱 スマホ向けの音**（§275）: `bassBus(st, "b", vol, enh)` が出口に「ローパス → WaveShaper（`bassShaperCurve`）→ ハイパス → `b.e`」の並列の道を作る。`b.e.gain` ＝ enh ? `BASS_ENH`(0.35) : 0。`prefs.phone`・action `phone`
- **[v1.82] メトロノームのボタンの絵**（§274）: 録音のメトロノーム（action `metro`）のボタンは `BASS_METRO_ICON`（インライン SVG）。🥁 はパターンのドラム用
- **[v1.81] 🔊 音量のつりあい**（§273）: ベースのサンプル（ピーク約 0.12）と生ドラム（約 0.95）の差を `BASS_BOOST`（4・サンプルで鳴るときだけ、`bassVoiceOut(bus, lv, prog)`）と `BASS_DRUM_TRIM`（0.4・`bassBus` の "d"）で埋める。`prefs.volv` が 2 でない古い音量はふつう（100 / 50）にもどす
- **[v1.80] 🔊 ベースの音量**（§272）: `bassBus(st, k, vol)` がベース（"b"）・ドラム（"d"）の出口の GainNode を作って `UGMelody.audio.bus || master` へつなぐ。ベースは `bassVoiceOut(bus, lv)` で音ごとの GainNode をはさんで強弱を保つ（`synth` は dest を渡すと level を使わないため）。`prefs.bvol`（100）/ `prefs.dvol`（60）、action `bvol:+` など。よこ向きは `BASS_BOARD_X` 11
- **[v1.79] 📱 ベースのよこ向き**（§271）: `bassSetLayout(land, h)` が `BASS_H`・`BASS_COLS`・`BASS_BOARD_Y`・コードの段・マスの段・パッドの位置を切りかえる（モジュールの変数を書きかえる。`create` の `applyLand()`、リズムゲームはいつもたて）。`BASS_LAND` のとき `text()` の文字は 0.6 倍。`prefs.land`・action `land`。**位置の定数を足すときは `bassSetLayout` の両方に入れる**
- **[v1.78] 🎮 ベースのリズムゲーム**（§270）: `cfg.mode === "rhythm"` なら `create` は `bassRhythm(api, cfg)`（別の小さなゲーム）。`BASS_SONGS`（パターン・進行・キー・スケール・BPM・小節・ドラム・★）・`bassChart(song, level)`（かんたんは拍の頭）・`bassLaneOf`（いちばん低いフレットの弦）・`BASS_RKEYS`（D F J K / Q W E R）・ベスト `ultimateGorillaBassBestV1`。はじめの画面の `data-song`・`data-rlevel`・`data-rspeed`（`prefs.rlevel`・`rspeed`）
- **[v1.77] 🗂️ パネルのタブ**（§269）: `BASS_TABS`・`prefs.tab`・`curTab()`（伴奏のときキーのタブはなし）・action `tab:id`。`render()` は上の共通の行 → 編集中なら編集のボタン → タブの中身。**パネルに何か足すときは、どのタブに入れるか決める**
- **[v1.76] 🎼 7th のコード名**（§268）: `bassTriad(sc, d, sev)`・`bassChord(key, d, scale, sev)`（sev で名前と度数を 7th に。鳴る音は同じ）。`prefs.sev`・action `sev`（キーの行のボタン）
- **[v1.75] 🥁 ドラムといっしょ**（§267）: `prefs.drum`（`UGDrum.patternList` のループの id）。`drumDef()`（キャッシュ。拍子が合わなければ null）・`drumInit()`（ゴリラドラムの生ドラム・セットの設定）・`drumStep()`（`pat.dk` でパターンと同じ拍に予約。ハネも合わせる）。`select[data-bdrum]` → action `drum:id`
- **[v1.74] 🎚️ パターンのノリ**（§266）: `BASS_SWINGS`・`BASS_GATES`・`BASS_ACCS`・`bassOpt`・`bassSwingOf(sw, 1拍のマス, マス)`（1拍が2か4マスのときだけ）・`bassAccOf`。`prefs.swing`/`gate`/`acc`、action swing・gate・acc。`patStep` は `sb`（ハネた拍）で鳴らして録る（録る長さは「短く」のときだけ短く）
- **[v1.73] ✏️ じぶんのベースパターン**（§265）: localStorage `ultimateGorillaBassMyPatsV1`（[id my1〜my8, 名前, マス, 拍子]、`bassMyClean`・`bassMyPats`（キャッシュ）・`bassMySave`）。`bassPatterns` の最後に入り、`bassPatGroups` は「じぶんのパターン」を先頭に。編集 `pe`（{ pt, id }）中は `patDef()` が編集中のパターン、`stepAt`/`peTap` でマスを変える。action pedit・plen:n・pclear・psave・pcancel・pdel。`bassPatResize`
- **[v1.72] ⏱️ 切りかえを小節の頭に**（§264）: `pend`（{ d, key, scale }）・`pendOn()`（伴奏なしのパターン中で `prefs.quant` が "now" でない）・`pendApply()`（`patStep` の小節の頭と `patStop` で反映）。`setChord`・keyup/keydown・`scale:` は予約へ。action `quant`
- **[v1.71] 🎼 ベースのコード進行・スケールの点**（§263）: `BASS_CPROGS`（[id, 名前, 小節ごとの度数]）・`BASS_CPROG_GROUPS`・`bassCprog(id)`・`bassCprogAt(cp, 拍, 拍子)`。`patStep` で伴奏なし＋進行ありなら小節ごとに `chordD` を進める（→ は進行の次のコードへ）。`setChord` は進行中なら `prefs.cprog` を "" に。`BASS_SCALES` の4・5番目は特徴音の度数と名前、`bassScalePcs(key, scale)` でフレットに点。`select[data-bcprog]` → `cprog:id`
- **[v1.70] 🎼 ベースのキーとスケール**（§262）: `BASS_SCALES`（9つ）・`BASS_SCALE_GROUPS`・`bassScale(id)`（知らない id はメジャー）・`bassTriad`（3度と5度でコードの種類、度数の表記）。`bassChord(key, d, scale)` は `deg` も返す。`prefs.scale`。パネルの `select[data-bscale]` → action `scale:id`。キーの行は伴奏のないときフレットの画面にも
- **[v1.69] 🎸 ベースのサンプル・おすすめパターン**（§261）: samples/ に electric_bass_finger・electric_bass_pick・fretless_bass・slap_bass_1・slap_bass_2・synth_bass_1・synth_bass_2 を追加、acoustic_bass を作りなおし（どれも C1〜C5 の短3度おき17音。作り方は build_samples.js の INSTR をベースにして PICK を 24〜72・3おき）。`MELODY_SAMPLE_FILES` 33〜39・`MELODY_SAMPLE_HOLD`・`MELODY_SAMPLE_TRIM`（展開時に残す秒。ベース 3）。`MELODY_SAMPLE_V` 1.69。`BASS_VOICES` 8つ。パターン14個（`BASS_PAT_GROUPS` にも）
- **[v1.68] 🎼 ベースのパターン追加・一覧**（§260）: `UKE_BASS_STEPS` に22個（3拍子は 6 か 12 マス）。`BASS_PAT_GROUPS`・`bassPatGroups(list)`（のっていない id は「分散・そのほか」、3拍子は「3拍子」）。パネルの `select[data-bpat]` → action `patset:id`（知らない id は無視）。**パターンを足すときは `BASS_PAT_GROUPS` にも id を入れる**
- **[v1.67] 🎼 ベースのパターンをわかりやすく・追加**（§259）: `drawSteps`（`BASS_STEP_Y`・`patCell()` でいまのマス）・`drawChords`（パッドとフレットで共通）。パターン中はパッドの上の端が `BASS_PAD_Y_PAT`（`bassPadRect(i, n, top)`・`padTop()`）、フレットの画面でもコードの段をタップできる。`bassPatLegend`（パネルの文字の意味）。パターンは `arcade-ukulele.js` の `UKE_BASS_STEPS` に12個追加（シーケンサーと共通）。`pat.lastCh`: 伴奏なしでコードが変わった小節の頭が休みならルート
- **[v1.66] 🎸 ベースの音がつづく・パッドの編集・16個**（§258）: `melodySynth(m, prog, when, level, dest, hold)`（hold 秒: setTargetAtTime でピークの3割→1割へ、`end - 0.3` で消す。サンプルは `melodySampleNote` の keep でサンプルの長さまで）。ベースは `BASS_HOLD`（8秒）でぜんぶ鳴らし、voiceStop で止める。スライドは押さえた弦の中心から 0.85 段以内なら同じ弦。パッドは `BASS_PAD_DEFS`（16個の [度数, オクターブ, 半音]）・`bassPadNote(ch, pd)`（コードに `r`・`iv` を追加）・`bassPadLabel`・prefs の `pads`・`padN`（8/16）。編集は `ed`（`padEditor()`・action の pdeg/poct/psh/preset/presetall/edit/padn）
- **[v1.65] 🎼 ベースの演奏パターン**（§257）: `bassPatterns(meter)`（root/root8/r5/walk ＋ `UGUkulele.BASS_STEPS`）・`bassTokNote`（文字 → パッドの8音。A は次のコードへ半音）・`bassTokLen`。弾く画面の `pat`（`patStart(keep)`・`patStep` は 0.1秒先まで AudioContext の時刻で予約・`patTime(b)` は伴奏ありなら `back.s.tm(b)`）。伴奏を止めると（`backStop`）パターンも止まる。録音中は `pat.rec` でパターンの音もテイクへ。`bassPatToSeq` で tracks.bass の pattern/prog/on。prefs に `pat`。**次**: リズムゲーム・よこ向き
- **[v1.64] 🎸 ベースの奏法**（§256）: `arcade-melody.js` の `melodySynth` がハンドル `{ ac, g, p: [[AudioParam, 元の値]], midi, cur }` を返す（サンプルは playbackRate・合成は発振器の周波数）。`UGMelody.voiceStop(h, t, tau)`・`voiceBend(h, midi, t, glide)`・`bassHit(kind)`（thumb/pop/ghost）。ベース側は `vo`（指 → { h, cur }。ハンマリングでは同じものを共有）・`pstr`（弦）・`holderOn`。prefs に `tech`。奏法は強さで録る（`velOf`/`howOfVel`）。**次**: リズムゲーム・よこ向き
- **[v1.63] 🎸 ベースを曲に合わせて弾く**（§255）: `bassBacking(id)`（ドラムの `drumBacking` と同じ＋ `key`（`U.estimateKey`）・`chords`）・`bassSongChords`（休み・同じコードはのばす）・`bassSongChord(name, key)`（`UGChords.parse/intervals`。7・2・6 はキーの音階から）・`bassBackEventOn`（noBass: tracks.bass と prog 32〜39 のトラック）。prefs に `backing`・`backBass`。合わせて録音は `rec.back`（曲にカウントインがなければ `backStart(pre)` で1小節あける）。**次**: 奏法・リズムゲーム・よこ向き
- **[v1.62] 🎸 ゴリラベース**（§254）: `arcade-bass.js`（index.html では arcade-drum.js の次・`window.UGBass`）。localStorage `ultimateGorillaBassPrefsV1`（view・prog・names・pos・key・bpm・metro）・`ultimateGorillaBassTakesV1`。フレットは `bassCellAt`（弦 G43 D38 A33 E28・8列・pos 0〜12）、パッドは `bassChord(key, d)`（`BASS_PAD_DEFS`）。テイクは [拍, 長さ, MIDI]。`bassSendToSeq` で X トラック `bnotes`（UKE_X_PRESETS）＋自動のベース（tracks.bass）を mute。テストは tests/test-bass.js。**次**: 伴奏（シーケンサーの曲）に合わせて弾く・パッドのコードを曲に合わせる・奏法・リズムゲーム・よこ向き
- **[v1.61] 🎯 練習のガイドの輪**（§253）: `guideNotes()`（いまのパターンのマスから、1拍＝0.4〜0.8秒先までの鳴らさないパートの音。LAT こみ）・`drawGuide(ctx)`（セットは `drumGuidePiece`、パッドは `drumGuidePad`）。prefs `guide`（はじめ ON）。`drumNoStrike`（25・26）は判定しない。`hhClose` で 44 を判定
- **[v1.60] 🦶 キックの踏み方**（§252）: 25 ＝ キックをおさえる（音なし・`gmDrum(25)` ＝ 0）。`melodyCyms` の各項目に kind（"cym" / "kick"）、`melodyCymChoke(ac, t, kind)`。ドラム側は `kickDown`・`kickPress`/`kickRelease`・`kickHoldStep`（毎フレーム。`DRUM_KICK_HOLD` 0.15秒で1回だけ `kickMute`）
- **[v1.59] 🥁 フィル8つ**（§251）: `DRUM_FILLS` に unison・flamtom・linear・twobass・triplet・floorkick・openfill・tombar（全部で24。4拍子は21）。パターンのパッドのはじめの並び・オートフィルは変えていない
- **[v1.58] ✊ チョーク・🔔 ベル**（§250）: チョーク ＝ ゴリラドラムだけの番号 26（音なし）。`melodyCyms` に鳴っているシンバル（49・51・52・53・55・57・59）を覚え、`melodyCymChoke` で tau 0.03 で消す。`gmDrum(26)` ＝ 0 で MIDI（melodyNote・melodyMidiBytes・ウクレレの書き出し）から外す。ドラム側は `cymDown`・`cymPress`/`cymRelease`（`DRUM_CHOKE_HOLD` 0.2秒）・`choke()`（練習の判定なし）。ベル ＝ GM 53（51 のサンプル 1.12 倍・highpass 900・`melodyBellPing` の sine 3つ）。`drumKitBell`（ライドのまん中）・prefs `crSound`
- **[v1.57] 🥁 スネアのふちを広げる**（§249）: `drumKitRim` は 0.36 ≦ (正規化した距離)² ≦ 1.8。点線の輪は 0.6
- **[v1.56] 🥁 ロックのリムショット・クロス**（§248）: DRSKit の 37 のサンプルは Snare_rim（リムショット）。`MELODY_RIM_IS_SHOT` のセットでは 24 ＝ 37 が主＋38 を小さく、37 ＝ lowpass・0.9 倍・すぐ消す。ほかのセットの 24 は peaking 2000Hz +7dB。サンプルを作りなおすなら DRSKit にはクロススティックの素材がない
- **[v1.55] 🥁 スネアの奏法**（§247）: リムショット（ゴリラドラムだけの番号 24 → GM 40。スネア 38 のサンプルを 1.04 倍の速さ・大きめにして 37 を重ねる）・フラム（22 → GM 38。`melodyDrum` の頭で 38 を 0.4 の強さ → 30ms あとに本当の音）・クロススティック（37。もとからある）。ドラム側は `DRUM_HH_EXTRA` に 24・22、`drumKitRim`（スネアの打面の外がわの輪〜少し外）、prefs `rimSound`（セットのふち。はじめ 24）・`snSound`（パッドの SN。じゆうのときだけ。`padNote`）。ロールでは 40 もスネアの段
- **[v1.54] 🦶 ハーフオープン・フットスプラッシュ**（§246）: ゴリラドラムだけの番号 23（ハーフ）・21（スプラッシュ）。音は `melodyDrumSample` の中（46 のサンプルの形を変える）。`UGMelody.gmDrum` で GM へ。ドラム側は `DRUM_HH_EXTRA`・`drumPadAny`（パッドのない音も鳴らして録る）・`DRUM_KIT_HALF`・prefs `ohSound`
- **[v1.53] 👆 タップテンポのはじめは「すぐ」**（§245）: prefs は `tapMode`（はじめ `now`）。古い `tapFollow` は読まない。プロデューサーがしばらくためして、必要ならまた直す
- **[v1.52] 👆 追従を強める**（§244）: `DRUM_TAP_FOLLOWS` の数字だけ（ふつう 3・20）。`drumTapBpm` は最近3つ
- **[v1.51] 👆 タップテンポの追従**（§243）: `drumTapBpm`（目標）・`drumTapGlide`（毎フレーム近づける）・`DRUM_TAP_FOLLOWS`・prefs `tapFollow`。近づいているあいだ `bpm` は小数（表示は `Math.round`）、`tapTarget` が目標。着いたら整数にして保存
- **[v1.50] 🦶 ハイハットの閉じ方**（§242）: `arcade-melody.js` の `melodyHatChoke`・`melodyHatStyle`・`MELODY_HAT_SHAPES`。オープン（46）は highpass をはさんで鳴らし、`melodyOpenHat.t`（鳴らした時刻）からの長さで閉じ方を決める。`UGMelody.setHatClose`（ドラムの prefs `hhStyle`）。テストの harness の AudioParam に `setTargetAtTime`（`counters.targets` に記録）
- **[v1.49] 🥁 切りかえタイミング・ハイハット**（§241）: `prefs.patSwitch`・`drumSwitchWait`・`patRun.barNo`。`patBegin` は queue を消さない（切りかえたところで消す）。ハイハットは `hhClose()`（44 を鳴らす＝オープンを止める）・`ohDown` / `pedalDown`（指の id）・`DRUM_KIT_PEDAL`
- **[v1.48] ⏱️ タイミング補正・3拍子のパターン**（§240）: `UGMelody.latency()`（ms）・`latencyUi(box)`・`latencyFrom`。ゲームは create のときに `LAT`（秒）を読んで `now() - LAT` で判定。パターンは `len`（16 / 12）を持ち、`patRun.b0`（小節のはじめのマス）で小節を数える。`DRUM_MORE_LOOPS`・`DRUM_FILLS` の4つめが 12 なら3拍子
- **[v1.47] キャッシュ対策**（§239）: **リリースのたびに index.html の `?v=` をすべて新しい版に**（テストが HANDOFF の版と同じかを見る）。サンプルを作りなおしたら `MELODY_SAMPLE_V` も上げる。ドラムの「⚙️ パターンの設定」でたたむ（`prefs.patSet`）
- **[v1.46] 🥁 ソングとシーケンサーをつなぐ**（§238）: `drumSeqParts`（expand → seqSchedule の rows から区切りごとの拍）・`drumSongFromSeq`・`drumSongFit`・`drumTakeFromSeq`。ピアノロールは `ukeRollLay(seq)`（行⇔MIDI の変換。音色 128 ならドラムの段）
- **[v1.45] 🥁 ソング・ずれ直し・ゆらぎ**（§237）: ソングは `dsong`（create の中。リズムゲームの `song` と別の名前にしている）・`patRun.song = { i, left }` を `patPlay` の小節の頭で進める。`drumSongNotes`・`drumSongSend`（X トラック `dnotes`）・`drumQuantize`。ピアノロールはC4から表示なので、ドラム打ち込みの音（36〜51）は下へスクロールすると見える
- **[v1.44] 🥁 音色と演奏パターンを追加**（§236）: `samples/drums_rusty.js`・`drums_brush.js`・`drums_swirly.js`（Karoryfer・CC0。sfzinstruments/karoryfer.big-rusty-drums・swirly-drums の Samples/<楽器>/<奏法>/<マイク>/…_vlN_rrM。N が大きいほど強い）。`DRUM_MORE_LOOPS`（d:）・`drumGrooveSteps`・`DRUM_PATPAD_N` 32
- **[v1.43] 🥁 ハネ・じぶんのフィル・練習の判定**（§235）: `drumSwingOff(id, s)`（予約の時刻に足す）。`soundAt(m, lv, ahead)`＝鳴らして光らせるだけ。`hit(m, lv, ahead, auto)` の auto＝パターンの音。練習は `prac`（`pracExpect`・`pracJudge`・`pracStep`）、止めるのは `patStop()`（結果を msg に）
- **[v1.42] 🥁 演奏パターンのブラッシュアップ**（§234）: `patStep()` が `DRUM_PAT_LOOK` 秒先まで `patPlay(k, ahead)` で予約（`hit(m, lv, ahead)` → `UG.synth` の when・`flashAt`）。`patRun.pos` は毎フレーム加算。`drumPatVel`・`DRUM_PARTS`・オートフィル（`patRun.bar`）・`tapTempo()`
- **[v1.41] 🥁 ドラムの演奏パターン**（§233）: `patRun`（いまのパターン・queue・ret）を `patStep()` で16分ずつ進める（伴奏があれば `backBeat`）。`DRUM_FILLS`・`drumPatternList/Steps`
- **[v1.40] 🥁 生ドラムの読みこみを調べる表示**（§232）: `?debug=1` でドラムのパネルに `drumDebugText()`。iPhone でジャズが鳴らなかったのは古いファイルが残っていたため（解決）
- **[v1.39] 🥁 生ドラムの読みこみの立てなおし**（§231）: `melodyLoadSamples` は止まって10秒たった読みこみをやりなおす（`samples.loadAt`）。ドラムは叩くたびに未準備なら読みこむ。※ジャズが鳴らない報告は手元で再現せず（端末・ブラウザ未確認）
- **[v1.38] 🥁 ドラムの音色を追加**（§230）: `samples/drums_drs.js`（DRSKit・CC BY 4.0 → クレジット必須）。`MELODY_DRUM_KITS`・`setDrumKit`・`setKickRate`。DRSKit はマイクごとのファイルなので、近いマイク＋OH を混ぜて作った（sfzinstruments/DrumGizmo.DRSKit の Samples/<楽器>/<番号>-<楽器>-<マイク>.flac。番号が大きいほど強い）
- **[v1.37] 🥁 生ドラムの音**（§229）: `samples/drums_virtuosity.js`（CC0）。`melodyDrum` が `melodyDrumSample`（`MELODY_DRUM_MAP`）を先に試す。読みこみは `loadSamples([UGMelody.DRUM])`（ドラムゲームの audio()・シーケンサー再生）。作りなおすときは sfzinstruments/virtuosity_drums の Samples/mid の FLAC を WebAudio で 22050Hz モノラル WAV に
- **[v1.36] 🥁 ドラムセットの形**（§228）: `DRUM_KIT`（200×110 の中の楕円）→ `drumKitBox`・`drumKitAt`。よこ向きは `drumLandH`＋`api.setLandscape`
- **[v1.35] 🥁 ドラムとシーケンサーの統合**（§227）: `drumBacking()`（ピアノと同じ作り）・`drumBackEventOn()`（曲のドラムを鳴らすか）・`drumSendSteps()` / `drumStepsFromSeq()`（`seq.tracks.drum` の groove "custom" と custom）
- **[v1.34] 🥁 ゴリラドラム**（§226）: `arcade-drum.js`（index.html では arcade-piano.js の次）。localStorage `ultimateGorillaDrumPrefsV1`・`ultimateGorillaDrumTakesV1`・`ultimateGorillaDrumPatsV1`・`ultimateGorillaDrumBestV1`。ステップは [[MIDI, [マス]]]（マイリズムと同じ。`toSeqCustom` で送れる形に）、録音は [拍, MIDI, 強さ]。**次（v1.35）はシーケンサー統合**: 伴奏で叩く（ピアノの `pianoBacking` と同じやり方）・ステップを `seq.tracks.drum.custom` ＋ groove "custom" へ
- **[v1.33] 🎸 ウクレレのコードの別名・オンコード**（§225）: `ukeDetectMore(frets, lowG, max, onc)`。大きい名前は `detect`、オンコードは `detectNotes(shapeMidis)` を別名に足す
- **[v1.32] 🎸 ウクレレの表示の設定**（§224）: `applyView()` が `api.setRootClass` で uke-v-top / uke-v-side / uke-v-small / uke-hide-ctrl / uke-hide-help をつける（CSS で並びかえ）
- **[v1.31] 🎸 ウクレレのパッド・演奏パターン**（§223）: ウクレレに `panel: true`（フリー演奏だけ中身、ほかは空でかくす）。パッドは押さえ方を sticky に置いて strumAll / pluck で鳴らす（`padTick`）。localStorage `ultimateGorillaUkulelePadsV1`・`ultimateGorillaUkulelePadPrefsV1`・`ultimateGorillaUkulelePatsV1`
- **[v1.30] 🎹 パターン30種類・じぶんの演奏パターン**（§222）: localStorage `ultimateGorillaPianoPatsV1`。`pianoPlay('my:番号')` で読み、`pianoPatSteps()` で文字 → 音
- **[v1.29] 🎹 パッドの演奏パターン**（§221）: `PIANO_PLAYS`（[id, 名前, 種類, 文字, 1文字の拍, {acc}]）→ `pianoPlaySteps()`。パターンを足すときは `PIANO_PLAYS` に1行
- **[v1.28] 🎹 パッドのアルペジオ**（§220）: `arps`（指 → 鳴らす順・次の時刻）を step で進める。音は noteOn(指:a)。※ `UG_SEED=478479888` で sports の2項目が落ちるのは以前からある（今回の変更とは関係なし）
- **[v1.27] 🎹 パッドの名前のはみ出し**（§219）: `padLabel()`（2行・clip）、よこ向きの登録中は `pianoLandLayout(h, kb)` で鍵盤を下げる
- **[v1.26] 🎹 パッド**（§218）: localStorage `ultimateGorillaPianoPadsV1`。`pianoPadRects(L, edit)` で置き方、パッドの音は noteOn(指:番号) で鳴らす（録音にもそのまま入る）
- **[v1.25] 🎹 別の読み方の数を選べる**（§217）: prefs `alts`（99 ＝ すべて）→ `detectNotes(midis, { maxAlts })`
- **[v1.24] 🎹 コードの別の読み方も表示**（§216）: `detectNotes` の alts を表示。鍵盤だけの種類は `NOTE_EXTRA_PARTS`
- **[v1.23] 🎹 押した鍵盤のコード名**（§215）: `UGChords.detectNotes(midis)`（arcade-chords.js）→ `pianoChord()` で表示。いちばん低い音がベース（オンコード）
- **[v1.22] 🎹 よこ向きの鍵盤を端から端まで**（§214）: `pianoLandH()`／`pianoLandLayout()` で高さを決める。CSS `.arcade-land` は上にゲーム画面・下にパネルと一時停止/やめる
- **[v1.21] 🎹 ピアノとシーケンサーの統合・よこ向き**（§213）: 伴奏は `pianoBacking()`（expand → seqAtRate → seqSchedule）をフレームで鳴らす（`UGUkulele.seqPlayEvent`）。送るは `pianoSendToSeq()`（`xAdd(..., "pnotes")`）。よこ向きは arcade.js の `api.setLandscape` ＋ CSS `.arcade-land`（縦持ちなら 90° 回す。`pos()` が回転を見て座標を回す）
- **[v1.20] 🎹 ゴリラピアノ**（§212）: `arcade-piano.js`（index.html では arcade-quiz.js の次）。localStorage `ultimateGorillaPianoPrefsV1`・`ultimateGorillaPianoTakesV1`（テイク）・`ultimateGorillaPianoBestV1`。テイクの音は シーケンサーのメロディと同じ [拍, 長さ, MIDI]。**次（v1.21）はシーケンサー統合**: 伴奏で弾く（`UGUkulele.seqLoad`/`seqStart`）・テイクを追加トラックへ送る（`UGUkulele.xAdd`、種類 notes）
- **[v1.19] ❓ 正答率・ボーナスメダル**（§211）: localStorage `ugQuizStat`。arcade.js に `api.addMedals(n)`、`onEnd` の3つ目の引数でボーナスをわたす（script.js `onArcadeGameEnd` が上限 `ARCADE_MEDAL_BONUS_MAX`=400 で足す）
- **[v1.18] ❓ 今日のクイズ・称号・グループミックス**（§210）: localStorage `ugQuizDaily`（今日のクイズの記録と連続日数）。`QUIZ_GROUPS`（trend/study）は `quizCatsOf()` でジャンルの配列になる。称号は `QUIZ_RANKS`。テスト635項目
- **[v1.17] ❓ トレンド問題の追加**（§209）: ai/social/money/fad に41問、合計517問。トレンド問題は問題文に年を入れて答えが古くならないようにする
- **[v1.16] ❓ クイズ5ジャンル追加**（§208）: geo・hist・food・sport・word、合計17ジャンル477問。ジャンルボタンは `.quiz-cat-grid` の2列
- **[v1.15] ❓ 💻 IT の問題追加**（§207）: it を60問に、合計12ジャンル377問
- **[v1.14] ❓ 💻 IT ジャンル**（§206）: `it` を追加、合計12ジャンル345問
- **[v1.13] ❓ クイズのブラッシュアップ**（§205）: localStorage `ugQuizDone`（図鑑）・`ugQuizMiss`（にがて）・`ugQuizFlag`（🚩メモ、?debug=1 で一覧）・`ugQuizSurv`（サドンデス）。cfg = { cat, mode: "normal"/"sudden", n: 5/10/20, sound }。**問題は各ジャンルの最後に足すこと**（キーが「ジャンル:番号」なので途中に入れると記録がずれる）
- **[v1.12] ❓ 📊 統計学・トレンド問題追加**（§204）: `stat` を追加、合計11ジャンル317問
- **[v1.11] ❓ クイズ10ジャンル**（§203）: animal・uma・game・sci を追加、合計256問。ジャンルを足すときは `QUIZ_CATS` に行を足し、tests/test-quiz.js のジャンル順の確認も直す
- **[v1.10] ❓ ゴリラクイズ**（§202）: `arcade-quiz.js`（index.html では arcade-ukulele.js の次）。問題は `QUIZ_CATS[].qs` に [問題, 正解, ×, ×, ×, 解説]。トレンド系は年を問題文に入れ、答えが変わらない事実だけ（新しい年の話題は足していく）。表示欄（panel）に問題と4択、キャンバスは高さ170。メニューのタブ `quiz`、メダル `quiz: 60`
- **[v1.09.1] 🛠️ デバッグ点検**（§201）: 点検ボタンは続けて押すと前の結果が残って FAIL に見えることがある（例: 仲間わざ・通知順序）。1つずつ新しいセーブで確かめること
- **[v1.09] 🔧 フィールドのアイテム**（§200）: 拾った つるぎ・やくそう のマスは `state.fieldItemsTaken`（"x,y"）。loadGame で `state.items` から消す。これがなかったころは再読み込みで復活していた
- **[v1.08] ⬚ 範囲選択**（§199）: 選ぶ の道具のドラッグは枠（`ukeRoll.box`、キャンバスの座標）。離すと `ukeRollBox(notes, 拍, 拍, 音, 音)` でかかった音符を選択に足す。選ぶ・動かす のときキャンバスに `uke-roll-lock`（touch-action: none）。これがないとスマホで縦ドラッグがページのスクロールになり pointercancel で打ち切られる
- **[v1.07] 🎹 ピアノロール**（§198）: `ukeRoll.tool`（pen/move/sel）・`ukeRoll.sel`（"拍:音" の一覧）。選んだ音符の操作は `ukeRollOp`。音符は [拍, 長さ, 音, 強さ?]（0.8 は書かない）。キャンバスの CSS の高さ 312px は UKE_ROLL_ROWS × UKE_ROLL_RH と同じにすること（ずれるとタップ位置がずれる）
- **[v1.06] 🌊 ジャンルごとの響き**（§197）: 曲の `rev` / `dly`（-1＝いつもの設定, 0〜3）。`ukeApplyGenre` が `ukeGenreFx` で決める。`ukeFxPush` / `ukeFxPop` で鳴らしているあいだだけ `UGMelody.setFx` を切りかえ（ukeSeqStop と停止フックでもどす）。WAV は rec.fxDly（arcade-melody.js の renderWav が見る）
- **[v1.05] 🎹 おまかせ作曲**（§196）: `ukeCompose(seq, genreId, rnd, withBpm, withLayers)`。進行の候補は `UKE_COMPOSE_PROGS`（UKE_GENRE_GROUPS と同じ順）、ブルース系は `UKE_COMPOSE_BLUES`。ボタンは data-seq="compose"
- **[v1.04] 🥁 フィルと 📈 展開**（§195）: `tracks.drum.fill`（off/4/8/sec）を `ukeDrumFills` が小節ごとのフィル・クラッシュ・終わりの「ジャーン」に。曲の `dyn` がオンなら `ukeSecEnergy`（セクションの名前→強さ）で ukeTrackEvents の最後に強さを変える
- **[v1.03] 🎼 ジャンル59**（§194）: `UKE_GENRES[i][11]` がジャンルの楽器（"楽器:音色:名前"）。足したトラックは `genre: true`（`ukeApplyGenre` が入れかえる）。`UKE_GENRE_GROUPS` が見出し。ドラム "" はドラムなし
- **[v1.02] ➕ 追加トラック**（§193）: `tracks.xs`（並び）＋ `tracks.x1`〜`x8`（`ukeXClean`）。ループは `ukeTrackIds(tracks)` を使う（UKE_TRACK_IDS 直書きは決まったトラックだけ）。`ukeXEvents`（beat・dur つき）・`UKE_X_PRESETS` / `UKE_X_PLAYS` / `UKE_X_CH`・ピアノロールは `ukeRoll.track`（`ukeRollT`）
- **[v1.01] 🎼 ジャンル**（§192）: `UKE_GENRES`（配列の行）→ `ukeGenre` / `ukeGenresFor(meter)` / `ukeApplyGenre(seq, id, withBpm)` / `ukeGenreOf`。button[data-genre]（再生中なら play を呼び直す）・ukeUi.genreBpm
- **[v1.00] 🎸 ベースとドラムを増やす**（§191）: `UKE_BASS_STEPS`（文字のパターン・`ukeBassStep` / `ukeBassTok`）を `UKE_BASS_PATTERNS` に連結。`UKE_MORE_GROOVES` を `ukeGrooves()` の後ろに（UGMelody.grooves は変えない）。data-seq="bandprev"
- **[v0.99.9] 🎸 パターンを増やす**（§190）: `SEQ_PATTERNS` に kind（"s"/"a"）と meter。パターン文字に 1〜4（pluck・string は 4−n）と P（string 0 と 3）。`ukePatterns(meter, kind)`・data-seq="patprev"（2小節の試聴）・select.uke-seq-rpsel
- **[v0.99.8] 🎸 シーケンサー強化**（§189）: 行の style / pattern（schedule が行ごとの奏法を使う）・drum.groove "custom" と `drum.custom`（`UKE_DRUM_ROWS`・`ukeDrumFrom`）・seq.rate / rateUp（`ukeSeqAtRate`・`ukeSeqStart` の speed）・`ukeEstimateKey` / `ukeSuggest`（ピッカーの "rec" タブ）
- **[v0.99.7] 🎸 上達メニュー**（§188）: mode "strum:<パターン>"（`ukeStrumNotes`・`strumJudge`・`drillStep`）/ "change:a|b"（`ukeBestSet`・`ultimateGorillaUkuleleBestV1`）/ "calib"（`calibTap`・中央値を prefs.latency に）。pluck で `strokeOrder`（ストロークの向き）。prefs に latency・strumBpm
- **[v0.99.6] 🎸 練習の記録・リズム判定・予告**（§187）: `ukeStatsAdd` / `ukeWeakList`（`ultimateGorillaUkuleleStatsV1`）・mode "weak"・`ukeRhythmGrade`・`seqRhythm(1本目のフレーム)`（judge に1本目のフレームを渡す）・`nextShape()`・prefs.next
- **[v0.99.5] 🎸 設定画面のメニューと設定を上に**（§186）: ukeSetup の `settingsH`（あそぶタブは上の details.uke-settings、ほかのタブは下）・`ukeUi.setOpen`・タイトル行に data-m="back"
- **[v0.99.4] 🎸 押さえ方: スマート**（§185）: cfg.smart・`smartArmed`（印がある状態で鳴らすと true）/ `smartFirst`（1か所目のタップと、それが外すタップだったか）/ `smartOrn`（飾りの印・水色）。2か所目で sticky を作り直す
- **[v0.99.3] 🎸 押さえ方: ハイブリッド**（§184）: cfg.hybrid・`hybridArmed`（印がある状態で鳴らすと true → 次の holdToggle で sticky を空に）。prefs.hold は real / hold / hybrid
- **[v0.99.2] 🎸 コード進行のバリエーション**（§183）: `UKE_PROGRESSIONS` 28個（cat・deg・note・style/swing/bpm）・`UKE_PROG_CATS`・`ukeProgChords(prog, key)`・prefs に progKey。進行のお題は表 → なければエンジン（ukeVoicePos）
- **[v0.99.1] 🎸 ダウン・アップ・ホールド**（§182）: controls に strumUp・`controlsClass: "uke-ctrl"`（arcade.js が付ける）。`holdMode`（cfg.hold・prefs.hold）・`holdToggle`（1本の弦に1つ）・正解で sticky を空に
- **[v0.99] 🎸 指板にマーキング・引きのビュー**（§181）: arcade.js の api に `setCompact` / `setCanvasHeight`（host.h。pos と draw が使う）。ukulele `ukeMarkDraw` / `ukeMarkBind` / `ukeMarkSet`（UKE_MARK_FRETS=15）・`ukeUi.markBig`・`ukeLayout(n, compact)`（compact は高さ 420）・prefs に view
- **[v0.98.1] シーケンサーの品質整備**（§180）: `ukeArrangedToWritten`（構成どおりの拍→書いた行の拍）・canvas の touch-action を pan-y・pointercancel で操作を取り消す・tests/test-chords.js の最後にでたらめな曲200曲（決まった種から作るので毎回同じ）
- **[v0.98] 🎸 DAW化 第4段階 構成・テンポ・MIDI・プロジェクト・歌詞**（§179）: 行の種類に tempo（bpm）・sec（name）。`ukeIsMark`（長さなしの行）/ `ukeSeqSections` / `ukeSeqExpand`（構成どおりに並べ、`_src` でもとの行へ）/ `ukeMidiBytes`（SMF 1）/ `ukeProjectJson`・`ukeProjectRead` / `ukeLyricPlace`。曲に arr・lyrics。arcade-chords.js schedule に segs・tmRaw・beatAt
- **[v0.97] 🎸 DAW化 第3段階 録音・メロディ**（§178）: tracks に rec1/rec2（notes [拍, midi, 強さ]・quant）と mel（notes [拍, 長さ, midi]）。ゲームの mode "seq" ＋ cfg.rec / cfg.recOffset で録音（`recSave`・停止フック `ukeRecFlush`）。`ukeRoll`（ピアノロール）/ `ukeRollImport`。melody の声部に r（ch6）・m（ch7）
- **[v0.96] 🎸 DAW化 第2段階 トラック・ミキサー**（§177）: 曲に `tracks`（uke/bass/drum/pad: on・vol・mute・solo・pan・prog・pattern・groove）。`ukeTrackEvents`（schedule の `tm`＝拍→秒 で音を置く。kind "note"/"drum"・track）/ `ukeMixer`（トラックごとの GainNode→StereoPanner）/ `ukeTrackAudible`（ミュート・ソロ）。書き出しは声部 b/p/c/d
- **[v0.95] 🎸 DAW化 第1段階 タイムライン**（§176）: ukulele `ukeTl`（view・zoom・scroll・sel・snap・play・redraw）/ `ukeTlDraw` / `ukeTlBindCanvas`（pan・resize・loop）/ `ukeTlHtml`（選んだブロックのツールバー）/ `ukeHist`（保存のたびに前の JSON を積む）/ `ukeClip`。arcade-chords.js `seqLen("b2.5")`・`lenId`。`ukeSeqStart(seq, lowG, onRow, onTick)`
- **[v0.94] 🎸 ポジション・表示するフレット数**（§175）: arcade-chords.js `posOf` / `voicingsAt`（count 400・maxFret 15 で探して絞る）。ukulele `ukeLayout(n)`（ゲームの寸法 L。create の中は L.nut / L.fh / L.frets / L.strumY / L.holeY）/ `ukeVoicePos` / `ukeRowPos`（行→全体の順）/ prefs に frets・posPref / 曲に pos・行に pos
- **[v0.93] 🎸 シーケンサー: 選ぶ画面・区間ループ・試し聴き**（§174）: ukulele `ukePick`（開いている行・タブ）/ `ukePickHtml` / `ukeSeqSection`（区間だけの曲＋offset。前の転調を key に足す）/ `ukeSeqSemisAt`。曲の保存に loopOn・loopA・loopB
- **[v0.92] フィールドBGMの差し替え**（§173）: `BGM_FILE_DATA.field.src` → `toilet_kutsurogu_demo2.mp3`（「トイレでくつろぐなよ」仮デモ2）。旧 `uranawanaii_field.mp3` は残してある
- **[v0.91] 🎸 ストロークパターン・小節・書き出し**（§172）: arcade-chords.js `SEQ_PATTERNS` / `seqPattern` / schedule の style "pat"（イベント kind "chuck"）・rows[].bar・sched.bars。ukulele `ukeSeqRec`（メロディの録音形式に変換）/ `ukeSeqExportMidi` / `ukeSeqExportWav`
- **[v0.90] 🎸 本物らしい音・勉強の助け・耳コピ**（§171）: `melodySynth(midi, prog, when, level, dest)` の dest（arcade-melody.js・後方互換）。ukulele `ukeStringOut`（弦ごとの GainNode を止める）/ `ukeNote` / `ukeVelocity` / `ukeFingering` / `ukePrefs`（lowG・notes・tones・fingers）/ mode "ear:easy|normal|hard"（`ukeEarBtn` 2×2）
- **[v0.89] 🎸 シーケンサー**（§170）: arcade-chords.js `swingBeat` / `schedule(seq, resolve)`（行の時間・ストローク/アルペジオ/クリックの予定）。ukulele `ukeSeqTab`（設定タブ）・`ukeSeqStart`（setInterval 25ms・120ms 先まで予約・停止フック）・`ukeResolve`（★マイコード対応）・ゲームの mode "seq"（`seqStep`: 時間はフレームから数え、音は AudioContext の時計に予約）。保存 `ultimateGorillaUkuleleSeqV1`
- **[v0.88] 🎸 コード辞典・カスタムコード**（§169）: arcade-chords.js `intervals`（パーツ→音程・省ける順）/ `parse` / `voicings`（13^4 を総当たり・段階的にゆるめる）/ `detect` / `transpose`。ukulele は `ukeUi`（設定タブの状態）・`UKE_PREFERRED`（定番の押さえ方を優先）・`pos`（表示するフレットの位置）・マイコード `ultimateGorillaUkuleleChordsV1`
- **[v0.87] 🎸 ウクレレ「コード進行で練習」**（§168）: `UKE_PROGRESSIONS`（mode は "prog:<id>"）・`UKE_CHORDS.extra`（Fmaj7/Gm7）・`UKE_BY_NAME`
- **[v0.86] ⚾ バッティングセンター・🎸 ウクレレ**（§167）
  - arcade.js `bindCanvas`: 指ごとに追いかけて `pointer(type, x, y, id, kind)`。ピンボールは指ごとにフリッパー
  - arcade-sports.js: `batGrade`（±1 HR / ±3 長打 / ±5 ヒット / ±7 ファウル）、`batMakePitch`。arcade-ukulele.js: `ukeCellAt` / `ukeCrossed`（スワイプで通った弦）/ `ukeFrets`（弦ごとの最高フレット）/ `UKE_CHORDS`
  - テスト `tests/test-sports.js`（合計308項目）
- **[v0.85] 遊びやすさの調整**（§166）: blocks に `LOCK_FRAMES`/`LOCK_RESETS`・`pointer`、shooter `touchX`、pinball `launchInput`/`SAVE_FRAMES`、snake `started`。テスト276項目
- **[v0.84.1] メニューと終了画面**（§165）: `.arcade-cats` を2列グリッド、arcade.js `draw()` の PAUSE/終了表示に枠
- **[v0.84] 見た目・読みやすさの見直し**（§165）
  - style.css: `.arcade-help` / `.melody-row`（見出しの下に全幅の選択欄）/ `.melody-rec`（情報行＋ボタン行）/ `.arcade-btn`（折り返さない）。ゲームの動きは変更なし
- **[v0.83] 🃏 ゴリラソリティア**（§164）
  - arcade-table.js: `solFindDest`（組札優先の自動移動）/ `solUsefulMoves`（行ったり来たりを除いた手）/ `solHint`（null＝手詰まり）
- **[v0.82] ⚪ 五目ならべ・🔢 ナンプレ**（§163）
  - arcade-table.js: `gomokuBestMove`（攻め×1.1＋守り）、`sudokuMake`（完成盤→一意性を保って消す）。読み取り口 `window.UGTable`
- **[v0.81] 歌詞くずし × メロディくずし**（§162）
  - arcade-lyrics.js: `lyricMelodySlots` / `lyricAlign` / `lyricToLrc` / `lyricMidiEvents`、カラオケ再生 `playSong`（停止時フックで止まる）
  - メロディ側は `window.UGMelody` 経由（`loadRecs` / `startPlayback` / `midiBytes(rec, lyrics)`）。歌詞くずしはメロディが無くても動く
- **[v0.80] ゲームセンターのメニュー整理＋パドルは主音**（§161）
  - 各ゲーム定義に `cat`（action/puzzle/music）必須。script.js の `ARCADE_CATS` / `_arcadeCat` でタブ表示
- **[v0.79] ✍️ 歌詞くずし**（§160）
  - `LYRIC_GENRES`（12ジャンル）/ `lyricCoin`（造語3方式）/ `lyricBuildStage` / 歌詞ノート localStorage `ultimateGorillaLyricsV1`
  - 保存形式 `lines: [{ t, words: [{ w, t, kind }] }]`。t はゲーム内時刻 → 将来メロディ録音と合わせる
  - 読み取り口 `window.UGLyrics`。テスト 215項目
- **[v0.78] 品質整備: 自動テスト・ファイル分割**（§159）
  - **作業後は必ず `node tests/run.js`**（972項目）。失敗したら最後の行の `UG_SEED=<種>` をつけて再実行すると同じ乱数で再現できる。内部状態は tests 側の `patch` でのぞく（本体にテスト用コードを入れない）
  - 別ファイルのゲームは `window.UGArcade.internal` のみ使う。メロディの読み取り口は `window.UGMelody`
- **[v0.77] メロディくずし テンポ同期・伴奏ドラム・コード進行**（§158）
  - `MELODY_BPMS` / `MELODY_GROOVES`（16ステップ）/ `MELODY_PROGRESSIONS`。create 内 `quantDelay` / `scheduleAcc`（60ms先読み）/ `curChord` / `melodySnapToChord`
  - 隠れた鳴り所 `d`（伴奏ドラム ch10）・`c`（伴奏コード ch5）を `MELODY_VOICES` に hidden で追加
  - §154〜§158 のメロディくずしブラッシュアップ計画はすべて完了
- **[v0.76] メロディくずし 録音のWAV書き出し・共有**（§157）
  - `melodyRenderWav`（OfflineAudioContext・描画中だけ melodyAudio の出力先を差し替え）/ `melodyEncodeWav` / `melodySaveBlob`（navigator.share → ダウンロード）
- **[v0.75] メロディくずし ブロック配置モード＋横スクロール**（§156）
  - `melodyBuildLayout(layout, opts)` が {bricks, span, frets} を返す（pos/piano/guitar/ukulele/bass/drums/perc）。ブロックは x0 基準・`xsOf()` でスクロールと折り返し
  - `GM_DRUM_SYNTH` / `melodyDrum`（GMドラム35〜81）、`MELODY_LAYOUT_PROG`（楽器に合わせた音色）
- **[v0.74] メロディくずし 本物の楽器サンプル**（§155）
  - `samples/*.js`（16音色・FluidR3 GM CC BY 3.0 → `CREDITS.md`）。`MELODY_SAMPLE_FILES` / `melodyLoadSamples` / `melodySampleNote`（未読込なら合成音）
  - サンプル再作成はネットから gleitz/midi-js-soundfonts の `<name>-mp3.js` を取り、MIDI 36〜96 の長3度おきを抜き出す
- **[v0.73] メロディくずし 内蔵シンセ v2＋エフェクト**（§154）
  - `MELODY_RECIPES`（77）＋`MELODY_PATCHES`（128）→ `melodyRecipe(prog)`。`melodySynth` はバス（`melodyAudio.bus`）へ出力、`melodyBuildFx` / `melodySetFx`（リバーブ・ディレイ）
  - ブラッシュアップ計画: v0.75 鍵盤・楽器ブロック / v0.76 WAV書き出し / v0.77 テンポ同期・伴奏・コード進行
- **[v0.72] ゲームセンターメダル＆景品交換所**（§153）
  - `ARCADE_MEDAL_RATE`（ゲーム別換算値）/ `calcArcadeMedals` / `onArcadeGameEnd` がメダル数を返す → arcade.js が終了画面に表示
  - `ARCADE_PRIZES` / `getArcadePrizeStatus` / `exchangeArcadePrize` / `renderArcadeMenu(view)`（"games" / "prizes"）
  - 経験値は `addExp` 直接（のりお倍率なし）・`ARCADE_EXP_LEVEL_CAP = 98`。交換時はゲームセンターを閉じてから付与（levelup-modal と重ならないように）
  - 新しいゲームを足すときは `ARCADE_MEDAL_RATE` にも換算値を入れること
- **[v0.71] メロディくずし 和音モード**（§152）
  - `melodyChordMidis(scale, key, deg, size, shift)` / `melodyChordName(midis)`。ゲーム内は度数（deg）で扱い、`sound(deg, voice, x, y, shift)` で単音/和音を鳴らす
  - 録音の1音 = `[時刻ms, MIDI, voice, (音量)]`（音量は1未満のときだけ）。prefs: chord / arp / chordAt
- **[v0.70] メロディくずし GM音色・Web MIDI・MIDI書き出し強化**（§151）
  - `MELODY_VOICES`（b/p/w/s → ch1〜4）・`GM_NAMES`・`melodyRecipe(prog)`（系統別合成）・`melodyNote()`（内蔵シンセ／MIDI出力の振り分け）
  - Web MIDI: `melodyRequestMidi` / `melodySelectOutput` / `melodyMidiPrograms` / `melodyMidiAllOff`。prefs.output にポートID
  - prefs.prog / 録音の prog（0〜127、128=ドラム ch10）
- **[v0.69] 🎹 メロディくずし**（§150）— 合計16本
  - 当たった位置で音程が決まる音楽ブロックくずし。スケール23種・キー12種・位置/ランダム・録音/再生/MIDI書き出し
  - サウンドは arcade.js 独自の AudioContext（`melodyAudioInit` / `melodyPlayNote`）。ゲーム本編のBGM/SEとは独立
  - 設定・録音は localStorage `ultimateGorillaMelodyPrefsV1` / `ultimateGorillaMelodyRecV1`（メインセーブ外）
  - 音楽ゲーム（`music: true`）は script.js がプレイ中 `stopBGM()`、他のゲームは `updateBGM("battle")`
  - ホスト: `setup(root, ctl)` があれば設定画面→`ctl.done(cfg)`→`create(api, cfg)`。`game.finish(score)` は終了時1回
- **[v0.68] ゲームセンター移設＋デバッグ「敵と遭遇しないモード」**（§149）
  - ゲームセンター `Q` は (3,1)（スタート地点 🏠 (4,1) のすぐ左）。旧 (20,12) は道
  - `_debugNoEncounter` / `isDebugNoEncounter()`: ランダムエンカウントの2か所（通常マップ・横スクロール `g`）だけ止める。固定敵・ボスは止めない
- **[v0.67] ゲームセンター6本追加＋プレイ中バトルBGM**（§148）— 合計15本
  - 🔢ゴリラ2048 / ⚫ゴリラリバーシ / 🧩スライドパズル / 🃏UMAしんけいすいじゃく / ☄️メテオシューター / 🍌バナナディフェンス
  - プレイ中は `updateBGM("battle")`、ゲーム画面を離れると `updateBGM(getFieldBgmType())`（プロデューサー指示。BGM関数本体は無変更）
  - ゲーム中のキーは arcade.js が capture で止める（フィールドの矢印キー処理が毎回フィールドBGMに戻すため）
- **[v0.66] ゲームセンター収録ゲーム追加**（§147）— 合計9本
  - 💥ジャングルくずし / 🐍バナナスネーク / 🏓ゴリラテニス / 🚗UMAクロッシング / 🔨ゴリラたたき / 💣UMAスイーパー
  - ホスト拡張: ゲームに `pointer(type,x,y)` があれば canvas のタップ/ドラッグを渡す。`controls: []` でボタン欄非表示。`api.gameOver(title)`
- **[v0.65] ゲームセンター（レトロミニゲーム）**（§146）
  - `arcade.js` 新規: 🧱ゴリラブロック / 👾UMAシューター / 🎯ゴリラピンボール
  - マップ (20,12) に `Q` 🕹️ タイル → `openArcadeModal()`
  - `state.arcadeHighScores` save/load（報酬なし・ハイスコアのみ）
  - ゲーム追加は `arcade.js` の `register({...})` を1つ増やし、script.js の `ARCADE_GAME_IDS` と state 初期値に id を足す
  - デバッグ4本（§146）: `btn-debug-v65-*`
- **[v0.64] 仲間わざ2種類目**（§145）
  - `COMPANION_TECHNIQUE2_DATA` 4人分わざ2定数（剛烈強打/超絶包囲網/究極解析/聖なる癒し）
  - `isCompanionTechnique2Unlocked(cid)` / `runCompanionTechnique2Action(cid)` 実装
  - わざ2習得演出システム（queue/consume/modal + save/load統合）
  - わざサブメニュー（`showCompanionTechniqueMenu`）/ ⚡ボタン → サブメニュー誘導
  - ステータス画面にわざ2解放状況セクション追加
  - デバッグ14本（§145）: `btn-debug-v64-*`
- **[v0.63] 仲間AIのバッグアイテム自動使用**（§144）
  - `COMPANION_AI_HEAL_ITEM_PRIORITY` / `COMPANION_AI_HEAL_HP_THRESHOLD` 定数追加
  - `getCompanionAiItemDecision(cid)` AI判断純粋関数（cure優先→heal判断）
  - `runCompanionAutoCommand` 冒頭にAI判断追加（4択ロジック変更なし）
  - デバッグ12本（§144）: `btn-debug-v63-*`
- **[v0.62] 仲間の戦闘中アイテム使用・手動操作**（§143）
  - `COMPANION_BATTLE_ITEM_DATA` 戦闘ホワイトリスト7種（rope除外）
  - `getCompanionBattleItemStatus()` / `runCompanionBattleItemAction()` 純粋判定＋atomic実行
  - `showCompanionBattleItemMenu(cid)` / `companion-item-menu` (index.html)
  - 仲間コマンドメニューに「🎒 アイテム」ボタン追加
  - AIの4択変更なし / 戦闘中saveGame不呼出 / gear/growth bonus非適用
  - デバッグ26本（§143）: `btn-debug-v62-*`
  - ✅ v0.63 仲間AIのバッグアイテム自動使用（実装済み）
- **[v0.61] 仲間個人バッグ・アイテム受け渡し基盤**（§142）
  - `state.companionBags` / `normalizeCompanionBags()` / 容量3・ホワイトリスト8種
  - `transferItemToCompanionBag()` / `transferItemFromCompanionBag()` atomic移動
  - `openCompanionBagModal(cid)` / `renderCompanionBagModalBody(cid)`
  - メンバー管理「🎒 バッグ」ボタン / `companion-bag-modal` (index.html)
  - デバッグ22本（§142）: `btn-debug-v61-*`
  - 戦闘中アイテム使用は非実装（v0.62候補）
- **[v0.60] 仲間サイドストーリー思い出アルバム**（§141）
  - **`_cstoryRereadMode`**: 再読モードフラグ（非永続・IIFEスコープ）
  - **`getCompanionStoryArchiveData()`**: 12話の完了状況を返す純粋関数
  - **`startCompanionSideStoryReread(cid, chapter)`**: 完了済み物語の再読（unlock check なし・saveなし・フラグ変更なし）
  - **`renderTavernAlbum()`**: 4人×3話グリッドUI（完了済み→読むボタン、未読→グレーアウト、完了数カウンタ）
  - **酒場メイン「📚 思い出アルバム」ボタン追加**（id: `t-album`）
  - **`completeCompanionSideStory()` ガード追加**: `_cstoryRereadMode` 中は先頭でreturn
  - **`closeCompanionSideStoryModal()` リセット追加**: `_cstoryRereadMode = false`
  - **デバッグ16本（§141）**: `btn-debug-v60-*`
  - **既存ストーリーデータ・フラグ・解放条件・BGM: 変更なし**
- **[v0.58] 仲間わざ習得演出**（§139）
  - **`state.companionTechniqueLearnedNotices`**: 4人分の演出済み永続フラグ（never-demote・saveGame/loadGame）
  - **`normalizeCompanionTechniqueLearnedNotices()`**: 旧セーブ補完（never-demote）
  - **`queueCompanionTechniqueLearnNotice(cid)`**: 演出キュー追加（重複・演出済み・unlock未成立ガード）
  - **`consumePendingCompanionTechniqueLearnNotice()`**: 戦闘中・他modal中は400ms/300ms延期
  - **`showCompanionTechniqueLearnModal(cid)` / `closeCompanionTechniqueLearnModal()`**: 演出モーダル表示・close時save1回
  - **gainCompanionExp() パターンA**: Lv24→25+unlock=true → queueCompanionTechniqueLearnNotice
  - **grantCompanionGearReward() パターンB**: before/after比較 false→true transition → queue
  - **renderField()**: consumePendingCompanionTechniqueLearnNotice() 追加
  - **旧セーブ修復**: loadGame() で unlock=true+notice=false → pending登録（4人juritani→harumi順）
  - **`#modal-companion-technique-learn`** (index.html) 追加
  - **デバッグ18本（§139）**: `btn-debug-v58-*`
  - **isCompanionTechniqueUnlocked() / 技能力 / BGM: 変更なし**
- **[v0.57.1] 仲間装備商人・仕様整合／購入安全性監査**（§138）
  - **スターター4種=分類A確認**: ensureCompanionGearState()で自動付与 → ショップ廃止
  - **ショップ専用装備4種追加**: training_wristband(🥊+3)/tracking_shoes(👟+2)/recording_pen(🖊️+2)/herbal_pouch(🌿heal+3)・各60G
  - **COMPANION_GEAR_SHOP_ITEMS更新**: スターター→専用4種（各60G）
  - **報酬gear DOM完全除外**: renderCompanionGearShopはCOMPANION_GEAR_SHOP_ITEMSのみ描画
  - **`getCompanionGearPurchaseStatus(gearId)`**: 詳細状態純粋関数（joined/owned/affordable/reason等）
  - **`_companionGearPurchaseLock`**: 連打防止変数（全出口でfalseリセット）
  - **`buyCompanionGear()` 強化**: lock・status最終再確認・saveGame1回
  - **`renderCompanionGearShop()` 更新**: ホワイトリスト・未加入🔒表示
  - **デバッグ16本（§138）**: `btn-debug-v571-*`
  - **BGM・捕獲条件・既存8gear効果・saveGame/loadGame: 変更なし**
- **[v0.57] 仲間装備商人販売・安全なショップ基盤**（§137）
  - **`renderMerchantMain()` 拡張**: 「🎽 仲間装備を買う」ボタン追加
  - **デバッグ4本（§137）**: `btn-debug-v57-*`（§138で参照更新済み）
- **[v0.56.1] 最終サイドストーリー接続・実動作監査**（§136）
  - **18項目すべてA**: 通常プレイ本体で成立確認（debug専用ロジックなし）
  - **既存最終サイドストーリー**: 横スクロールST6「チンパンジーの聖域」/ `openStageWarpModal(6)` / `isSideStoryCleared()`
  - **通常プレイ経路**: 第3話close → unlock再評価 → toast → 酒場 → 開始ボタン → openStageWarpModal(6)
  - **デバッグ12本（§136）**: `btn-debug-v561-*`（すべてproduction関数使用）
  - **最終ストーリー本文・チンパンジー・最終戦・エンディング・BGM: 変更なし**
- **[v0.56] 最終サイドストーリー接続・解放導線**（§135）
  - **`isFinalCompanionSideStoryUnlocked()`**: 解放判定（純粋関数・ch3 4/4+演出済み+S5クリア）
  - **`isFinalCompanionSideStoryCompleted()`**: 完了判定（`isSideStoryCleared()`委譲）
  - **`scheduleFinalCompanionSideStoryUnlockNotice()`** / **`consumePendingFinalCompanionStoryUnlockNotice()`**: 解放通知（1回限り・戦闘中/モーダル中は遅延）
  - **`state.finalCompanionSideStoryUnlockNotified`**: 通知済み永続フラグ（saveGame/loadGame）
  - **酒場・PaperViewに最終ストーリー導線（5状態）**: 未解放/演出前/演出済み既存未達/解放済み/完了済み
  - **`getCurrentAdventureGuide()` 更新**: `final_companion_story` objective追加（S5クリア後・解放条件満たす場合）
  - **旧セーブ修復**: ケースA（pending登録）・ケースB（完了済み→通知不要補正）
  - **デバッグ17本（§135）**: 条件確認 / 境界値 / 通知制御 / PaperView5状態 / 酒場状態 / objective同期 / ワープcurrentなし等
  - **BGM・捕獲条件・チンパンジー・既存最終サイドストーリー解放条件・報酬: 一切変更なし**
- **[v0.55] PaperView番組拡張・仲間の物語進捗セクション**（§134）
  - **`renderCompanionStoryProgressSection()`**: 4人×3話の✅/・/🔒一覧（PaperView追加）
  - **BGM・フラグ・ヒント購入: 一切変更なし**
- **[v0.54] 仲間サイドストーリー第3話・全員完了演出**（§133）
  - **`areAllCompanionSideStoryChapter3Complete()`**: 4/4完了判定（純粋関数）
  - **`state.companionSideStoryChapter3AllCompleteCelebrated`**: 表示済み永続フラグ（saveGame/loadGame/never-demote）
  - **演出モーダル「🌅 四つの灯り、その先へ」**: 7行ダイアログ・主人公名対応
  - **旧セーブ4/4修復**: loadGame() で未表示の旧セーブを検出してpending登録
  - **通知キュー統合**: ch1→ch2→ch3の順序で消費（`consumePendingCompanionStoryCompletionNotices()` 更新）
  - **デバッグ12本（§133）**: 判定境界 / 直接表示 / フラグ正規化 / 旧セーブ修復 / 再読防止 / close連打防止 / 通知順序 / 同時表示防止 / 他モーダル中延期 / render×10防止 / save回数 / フラグリセット
  - **BGM・捕獲条件・チンパンジー・第1話第2話演出: 一切変更なし**
- **[v0.53] ワープ広場案内・進行同期・初回説明安定化**（§132a）
  - **`getStageWarpStatus()` 優先順位修正**: `isCurrentObjective` を `isCleared` より先にチェック（クリア済みステージが現在目的の場合 "current" を返す）
  - **`renderField()` currentワープ表示幅修正**: "▶"+icon の2文字 → "▶" の1文字（セル幅崩れ防止）
  - **`isAdventureGuideSpawnTileSafe()` 案内板座標除外**: FIELD_SIGN_DATA 3件を座標比較で除外
  - **デバッグ12ボタン（§132a）**: 安定化テスト一式（objectiveId分類/current件数/道しるべ/広場初回説明/PaperView同期/3モーダルストレス等）
  - **BGM・ワープ座標・捕獲条件・敵・報酬: 一切変更なし**
- **[v0.52] uranawanaii BGM導入準備**（§132）
  - **BGMシステム調査**: 現行は JavaScript生成音（Web Audio API + OscillatorNode）のみ。BGM cue 4種（field/fieldClear/battle/ending）
  - **`BGM_ASSET_GUIDE.md`** 追加: 現行BGM構造・音源仕様・楽曲割当表・権利確認欄を網羅した34項目ガイド
  - **`assets/audio/bgm/uranawanaii/`** フォルダ作成（音源未配置）
  - **`README.md` / `.gitkeep` / `bgm-manifest.example.json`** 追加
  - **script.js・index.html: 変更なし**（BGMコード一切変更なし）
  - **次のステップ**: 音源ファイル配置後 → v0.52.1 で BGMファイル再生基盤を実装
- **[v0.51.2] ワープ広場の視認性・案内導線強化**（§131）
  - **`getStageWarpStatus(stageNum)`**: 純粋関数。locked/available/current/cleared の4状態を返す
  - **`getCurrentObjectiveStageNumber()`**: objectiveId→ステージ番号変換
  - **`ADVENTURE_OBJECTIVE_STAGE_MAP`**: objectiveId→ステージ番号対応表（8エントリ）
  - **`FIELD_SIGN_DATA`**: フィールド案内板データ3件（座標は "," タイル上）
  - **`STAGE_WARP_PLAZA_BOUNDS`**: ワープ広場範囲定義
  - **`state.stageWarpPlazaIntroduced`**: 初回説明永続フラグ（saveGame/loadGame/never demote対応）
  - **`checkStageWarpPlazaIntro()`**: 広場初回到達チェック・説明モーダル表示
  - **`openFieldSignModal()`**: 案内板モーダル表示（有効移動カウント非加算）
  - **`STAGE_WARP_DATA` 拡張**: returnX/returnY/themeLabel/themeDesc/positionLabel フィールド追加
  - **`openStageWarpModal()` 更新**: getStageWarpStatus()統合・敵Lv目安・テーマ名・説明・状態ラベル表示
  - **`renderField()` 更新**: ワープタイル状態別絵文字（locked=🔒/current=▶+icon/cleared=✅/available=icon）
  - **`renderAdventureGuideSection()` 更新**: getStageWarpStatus()・getStageEnemyLevelRange()統合
  - **`modal-field-sign`** / **`modal-warp-plaza-intro`**: 案内板・初回説明モーダル追加（index.html）
  - **デバッグ12ボタン（§131）**
- **[v0.51.1] 拡張フィールド・ワープ広場安定化**（§130）
  - **RAW_MAP row19修正**: 27文字→26文字（`"#####.,,,,,,,,,,,,,,,,.###"`）
  - **`shouldSkipStageEnemyScaling()`追加**: 究極チンパンジー・`final`フラグ敵をスケーリング除外
  - **`_stageWarpTransitionLock`追加**: ワープ移動ボタン連打による二重入場防止
  - **`getCurrentAdventureGuide()` stage1案内更新**: ワープ広場への言及を追加
  - **デバッグ14ボタン（§130）**: マップサイズ比較・行幅確認・ワープ検証・帰還位置・スケーリング累積防止等
- **[v0.51] 拡張フィールド・ワープ広場・ステージ別敵強化**（§129）
  - 通常マップ 13×18 → 26×36 タイル (南エリア+東通路追加)
  - ワープ広場: ステージ1〜6へ直接テレポートできる6ワープタイル
  - ステージ別倍率スケーリング (×3.0〜×13.0)・敵名 Lv.N 表示
  - ステージ別テーマCSS・帰還座標の動的管理 (normalReturnX/Y)
- **[v0.50.1] 4人パーティ安定化・王様会話自然化**（§128）
  - **`normalizeCompanionParty()`**: セーブ読み込み時のパーティ正規化（不正ID・重複・MAX超過除去）
  - **NPC_DATA.S Lv50+セリフ修正**: 「使い」視点で自然な文章に変更（`"勇者殿、王様はそなたの旅を見守っておられます。"`）
  - **loadGame() 統合**: `normalizeCompanionParty()` 呼び出し追加・`_partyChanged` を saveGame 条件に追加
  - **戦闘4人対応確認**: 全コマンドフロー・EXP付与・リセットが `companions.length` ベースで動作済みを確認
  - **デバッグ11ボタン（§128）**
- **[v0.50] 王様名呼び・仲間4人パーティ・設定UI改善**（§127）
  - **`formatKingDialogueText(text)`**: 「勇者よ」→主人公名+"よ"、「勇者殿」→主人公名+"殿" 置換（XSSエスケープ込み）
  - **`joinAllCompanions()`**: 加入済みで未パーティ仲間を一括追加
  - **`COMPANION_MAX`**: `2` → `4`（仲間4人パーティ対応）
  - **partyTrail 上限**: `> 2` → `> 4`（4人追従）
  - **酒場「全員合流」ボタン追加**
  - **設定モーダルバックドロップclose**
  - **デバッグ10ボタン（§127）**
- **[v0.49] 主人公命名・統合メンバー管理**（§126）
  - **`state.playerName`**: 主人公名（永続・saveGame/loadGame対応・旧セーブ"冒険者"補完）
  - **`normalizePlayerName(value)`**: 文字列検証・前後空白除去・10文字上限（function宣言でhoisiting対応）
  - **`getPlayerDisplayName()`**: playerName未設定時は"冒険者"を返す純粋関数
  - **`getCharacterManagementData(characterId)`**: 主人公と仲間を統一データ構造で返すアダプター（Lv/EXP/装備/持ち物/パーティ状態）
  - **`openPlayerNameModal(mode)`**: mode="newgame"（ペンディング名→リロード）/ mode="change"（即反映・saveGame）
  - **`openMemberManagement()`**: 統合メンバー管理モーダル（加入済みキャラのカード表示）
  - **ニューゲームハンドラ変更**: confirm+reload → 命名モーダルを経由するフローに変更
  - **speaker="あなた" 置換**: サイドストーリーの発言者表示を `getPlayerDisplayName()` で代替
  - **ステータス画面**: 名前行を `getPlayerDisplayName()` に変更・「✏️ 名前を変更」「👥 メンバー管理」ボタン追加
  - **実家モーダル**: 「✏️ 名前を変更」ボタン追加
  - **デバッグ10ボタン（§126）**
- **[v0.48.1] 冒険ナビゲーション安定化**（§125）
  - **`_adventureGuideTalkLock`**: 接触会話多重起動防止フラグ（非永続）
  - **`isAdventureGuideSpawnTileSafe(x, y)`**: スポーン候補タイル安全判定ヘルパー
  - **`resetAdventureGuideNpcState()`**: 6変数一括リセット（マップ切替・ロード時に呼び出し）
  - **`syncAdventureGuideObjective()`**: objective変化検出・即リセット（movePlayer NPC接触前に呼び出し）
  - **有効移動カウント修正**: v0.48のイベントタイルでのカウント誤加算を修正。関数末尾で加算
  - **`trySpawnAdventureGuideNpc()` 強化**: ガード4種追加・`isAdventureGuideSpawnTileSafe`使用・失敗stepCount 12→15・内部renderField削除
  - **`openAdventureGuideNpcModal()` 強化**: talkLock・objective鮮度チェック・stepCount=0リセット
  - **マップ切替/ロード**: `switchToSideMap` / `switchToNormalMap` / `loadGame` に `resetAdventureGuideNpcState()` 追加
  - **デバッグ10ボタン（§125・🧪）**: 純粋関数/stage▶一意性/objective変更消去/無効カウント/安全タイル/候補なし再試行/talkLock/objective鮮度/renderField重複/PaperView一致
- **[v0.48] 冒険ナビゲーションシステム**（§124）
  - **`getCurrentAdventureGuide()`**: 純粋関数。objectiveId/title/shortText/locationText/stages（✅▶🔒）を返す
  - **旅の案内人NPC（🧭）**: 通常フィールド、有効移動15歩ごとに周囲2〜4タイルに出現。接触で会話→消去
  - **`trySpawnAdventureGuideNpc()`**: マンハッタン距離2〜4・草地道・安全位置をランダム選択して配置
  - **攻略ペーパービュー屋**に「🧭 冒険ガイド」セクション追加（無料・全6ステージ✅▶🔒付き）
  - **デバッグ8ボタン（§124）**: ガイド情報/NPC状態/即時スポーン/強制消去/objectiveId確認/stageセット/リセット/ペーパービュー直接オープン
- **[v0.47.1] 仲間サイドストーリー第3話・安定化**（§123）
  - **`startCompanionSideStory()` アトミック化**: `_cstoryActiveChapter` を全ガード通過後にのみセット
  - **`var _cstoryCompleting = false`**: 完了処理多重実行防止フラグ（非永続）
  - **`isValidCompanionSideStoryData()`**: id/chapter/companionId 三条件ヘルパー追加
  - **`completeCompanionSideStory()` ch3ブランチ強化**: completing lock + 最終行再確認
  - **タイマー4要素キャプチャ**: sessionId/cid/chapter/storyId でロック解除を守護
  - **デバッグ8ボタン（§123）**: 安定化テスト用（セッション変数表示・アトミックテスト・分離確認など）
- **[v0.47] 仲間サイドストーリー第3話**（§122）
  - **`COMPANION_SIDE_STORY_CHAPTER3_DATA`**: 4人分の第3話（ジュリタニ「託された一撃」・シュリタニ「帰る場所のしるし」・ノリオ「未来へ渡す記録」・ハルミ「灯りをつなぐ朝」）
  - **`state.companionSideStoryChapter3Flags`**: 永続フラグ（saveGame/loadGame対応）
  - **`normalizeCompanionSideStoryChapter3Flags()`**: never demote保証
  - **`normalizeCompanionSideStoryChapter()`**: chapter=3 対応追加
  - **`isCompanionSideStoryUnlocked(ch3)`**: 加入済み＋ch2完了＋Lv75以上
  - **`completeCompanionSideStory(ch3)`**: ch1/ch2演出を一切呼ばない完全分離
  - **酒場 物語リスト**: 12枚カード（4人×3話、第3話は茶系 `#6a5a3a` ボーダー）
  - **ステータス画面・冒険の記録**: 第3話セクション追加（橙バッジ `#f4a261`）
  - **デバッグ8ボタン（§122）**: フラグ全リセット / 全完了 / 解放条件整備 / 4人個別完了 / 酒場直接オープン
- **[v0.46] フィールド仲間追従表示・仲間アイコン人型化**（§121）
  - **`COMPANION_DATA.icon`**: 仲間本人識別アイコン（人型）を一元管理（ジュリタニ🧑 / シュリタニ👩 / ノリオ👨 / ハルミ👧）
  - **`renderField()` 優先度修正**: 仲間追従 < NPC/施設/ゲート/宝箱。草地・道のみに表示
  - **全UI統一**: 戦闘コマンド/固有/まほうメニュー・酒場4箇所・ステータス2箇所・冒険の記録 → `icon + 名前` に変更
  - **ハルミ✨問題解消**: フィールド上では人型アイコン👧を使用し地形タイル「X（✨）」と区別
  - **デバッグ2本（§121）**: 仲間アイコン一覧確認 / 1人追従確認（シュリタニのみ）
- **[v0.45.3] 第1話・第2話 全話完了演出キュー安定化**（§120）
  - **`_companionStoryCompletionNoticeQueueTimer`**: 共通キュータイマー（非永続）
  - **`consumePendingCompanionStoryCompletionNotices()`**: 共通キュー調整関数（ch1優先・同時open防止）
  - **`schedulePendingCompanionStoryCompletionNotices(delay)`**: 共通スケジュール関数（timer1本・clearTimeout保証）
  - **`closeCompanionSideStoryModal()` 更新**: 2本timer → 共通キュー1本。origin設定維持
  - **`closeCompanionStoryAllCompleteCelebration()` 更新**: ch2 pending時にmodalOpen維持 + 50ms後に再消費
  - **`closeCompanionStoryChapter2AllCompleteCelebration()` 更新**: 残存pending確認（safety）
  - **`showCompanionStoryChapter2AllCompleteCelebration()` 更新**: ch1 visible時は開かないガード追加
  - **`renderField()` 更新**: 個別consume2回 → 共通関数1回
  - **既存debugリセット4本更新**: queue timer clear追加
  - **デバッグ5本（§120）**: 連続表示確認 / 両旧4/4救済確認 / キュー二重防止確認 / ch1close後ch2再消費確認 / modalOpen維持確認
  - **根本修正**: 第1話close後にch2pendingが永遠に残留するバグ（renderField()依存）を解消
- **[v0.45.2] 仲間サイドストーリー第2話・全話完了演出**（§119）
  - **`state.companionSideStoryChapter2AllCompleteCelebrated`**: 第2話全話完了演出済み（永続・never demote）
  - **第2話専用pending変数5本**: pending/visible/origin/pendingOrigin/timer（非永続）
  - **`areAllCompanionSideStoryChapter2Complete()`**: 第2話4/4判定
  - **`normalizeCompanionSideStoryChapter2AllCompleteFlag()`**: never demote
  - **`checkCompanionSideStoryChapter2AllComplete(origin)`**: 第2話全話完了確認・pending予約
  - **`showCompanionStoryChapter2AllCompleteCelebration()`** / **`closeCompanionStoryChapter2AllCompleteCelebration()`** / **`consumePendingCompanionStoryChapter2AllCompleteNotice()`**: 第2話専用演出制御
  - **`#companion-story-chapter2-all-complete-modal`**: 第2話全話完了演出モーダル（z-index:40）
  - **第1話演出との完全分離**: ch2完了処理でch1 celebrated/pending/origin/timerを変更しない
  - **旧4/4セーブ救済**: loadGame()でch2 4/4 + celebrated未設定を検出してpending登録
  - **酒場バナー**: `🌟 4人の第2話をすべて読み終えました`
  - **冒険の記録バッジ**: `🌟 4人の第2話をすべて読了`
  - **ESC制御**: ch2演出が最優先→ch1演出→その他の順
  - **デバッグ6本（§119）**: 演出確認 / リセット / 3→4境界 / 旧4/4救済 / 二重防止 / ch1/ch2分離
- **[v0.45.1] 仲間サイドストーリー第2話・安定化**（§118）
  - **`_cstoryActiveStoryId`**: 閲覧中storyId追跡変数（非永続・モジュールスコープ）
  - **`normalizeCompanionSideStoryChapter(chapter)`**: chapter正規化（省略→1, 不正→null）
  - **`getCompanionSideStoryData()`** / **`isCompanionSideStoryCompleted()`**: normalizer使用・不正chapter→null/false
  - **`startCompanionSideStory()`**: 不正引数即拒否 + `_cstoryActiveStoryId = story.id`
  - **`showCompanionSideStoryLine()`**: storyId不一致→描画スキップ
  - **`btn-cstory-next` ハンドラ**: 5要素照合（sessionId/cid/chapter/storyId/lineIndex）
  - **`btn-cstory-next` タイマー**: `_timerSess`キャプチャで旧セッションのlock解除を防止
  - **`completeCompanionSideStory()`**: active cid/chapter/storyId照合ガード
  - **`closeCompanionSideStoryModal()`**: `_cstoryActiveStoryId = null` クリア追加
  - **デバッグ4本 (§118)**: 第1→第2混入確認 / 第2→第1混入確認 / タイマー無効化確認 / 最終境界確認
- **[v0.45] 仲間サイドストーリー第2話**（§117）
  - **`COMPANION_SIDE_STORY_CHAPTER2_DATA`**: 4人分の第2話データ定数（各10行）
  - **解放条件**: 加入済み + 第1話完了 + 仲間Lv50以上（ch2専用）
  - **`state.companionSideStoryChapter2Flags`**: 永続完了フラグ（saveGame/loadGame対応）
  - **`_cstoryActiveChapter`**: 閲覧中chapter追跡変数（非永続・モジュールスコープ）
  - **`getCompanionSideStoryData(cid, chapter)`**: ch1/ch2データディスパッチャ
  - **`isCompanionSideStoryCompleted(cid, chapter)`** / **`isCompanionSideStoryUnlocked(cid, chapter)`**: chapter引数対応
  - **`completeCompanionSideStory(cid, chapter)`**: ch2はch1演出（`checkCompanionSideStoryAllComplete`）をトリガーしない
  - **`renderTavernStories()`**: ch1/ch2カードを仲間ごとに並列表示
  - **adventure log**: 「第1話」「第2話」の2セクションに分割
  - **ステータス画面仲間カード**: ch1/ch2両話の状態表示
  - **デバッグ10本 (§117)**: ch2全解放 / リセット / 全完了 / 境界確認 / フラグ独立 / 演出なし確認 / 4人直接開く
- **[v0.44.3] 全話完了演出モーダル重なり安定化**（§116）
  - **z-index: 40** で `#companion-story-all-complete-modal` を酒場(.modal z-index:30)より前面保証
  - **`_companionStoryAllCompleteOrigin`**: 表示元追跡 ("tavern"/"field"/"debug")
  - **`_pendingCompanionStoryAllCompleteOrigin`**: pending中の表示元
  - **`_companionStoryAllCompleteNoticeTimer`**: 遅延タイマーID管理（clearTimeout二重防止）
  - **`showCompanionStoryAllCompleteCelebration(origin)`**: origin引数・フォーカス管理追加
  - **`closeCompanionStoryAllCompleteCelebration()`**: 専用クローズ関数（酒場開中はmodalOpen維持）
  - **`consumePendingCompanionStoryAllCompleteNotice()`**: ガード強化（celebrated/4全完了/戦闘中チェック）
  - **ESCキー**: `_companionStoryAllCompleteNoticeVisible`=true時のみ演出モーダルを閉じる（酒場は維持）
  - **背景クリック**: `companion-story-all-complete-modal` の click に `stopPropagation`
  - **デバッグ3本 (§116)**: 重なり確認 / pending保留 / 10回開閉
- **[v0.44.2] 仲間サイドストーリー全話完了演出**（§115）
  - **`areAllCompanionSideStoriesComplete()`**: 4話全完了判定ヘルパー
  - **`checkCompanionSideStoryAllComplete()`**: 全話完了確認→celebrated=true→pending登録（初回のみ）
  - **`state.companionSideStoryAllCompleteCelebrated`**: 永続フラグ（save/load対象）
  - **`_pendingCompanionStoryAllCompleteNotice`** / **`_companionStoryAllCompleteNoticeVisible`**: 非永続一時状態
  - **演出モーダル** `#companion-story-all-complete-modal`: 🌟アニメーション + 「旅を続ける」
  - **closeCompanionSideStoryModal()**: タイマー管理+origin設定で安全な遅延表示
  - **renderField()**: フォールバック消費（旧セーブ救済）
  - **旧セーブ救済**: loadGame()でcelebrated未定義 + 4/4 → pending登録 → renderField()で表示
  - **酒場バナー**: 4/4完了時「🌟 4人の物語をすべて読み終えました」
  - **冒険の記録**: 4/4完了時「🌟 4人の物語をすべて読了」行
  - **デバッグ5本 (§115)**: 演出確認 / フラグリセット / 4話目境界 / 旧セーブ救済 / 二重防止 PASS/FAIL
- **[v0.44.1] 仲間サイドストーリー安定化**（§114）
  - **モジュールスコープ変数4本**: `_cstorySessionId`/`_cstoryFromTavern`/`_cstoryAdvanceLock`/`_cstoryAdvanceTimer`（非永続）
  - **高速連打防止**: `_cstoryAdvanceLock`+`setTimeout(200ms)`で1クリック1行を保証
  - **セッション管理**: `_cstorySessionId`で古いクリックを無効化
  - **最終行と完了の分離**: 最終行表示だけでは未完了。「物語を終える」押下で`completeCompanionSideStory()`
  - **再読ボタン**: flag=true時は最終ボタンを「物語を閉じる」に変更
  - **酒場復帰制御**: `_cstoryFromTavern`で追跡、デバッグから開いた場合は酒場を開かない
  - **`normalizeCompanionSideStoryFlags()`**: `changed`返値追加。`loadGame()`でフラグ修復時のみsave
  - **デバッグ2本追加 (§114)**: 高速連打確認 / フラグ破損修復確認
- **[v0.44] 仲間サイドストーリー第一段階**（§113）
  - **`COMPANION_SIDE_STORY_DATA`**: 4仲間×1話（会心の意味/逃げ道の先/数字に残らない経験/小さな光の物語）
  - **解放条件**: `hasCompanionEverJoined(cid)` && `isCompanionTechniqueUnlocked(cid)`（Lv25+rewardFlag）
  - **`companionSideStoryFlags`**: 永続完了フラグ（saveGame/loadGame/newGame対応）
  - **酒場「📖 仲間の物語」**: renderTavernMain()→renderTavernStories()→startCompanionSideStory()フロー
  - **物語モーダル**: `#companion-story-modal`（title/speaker/text/progress）、ライン毎に読み進め
  - **完了処理**: `completeCompanionSideStory(cid)` 冪等・再読可能・初回のみトースト
  - **ステータス/冒険の記録**: 各仲間ごとに物語状態を表示
  - **デバッグ9本 (§113)**: 解放セット / リセット / 全完了 / 境界確認2本 / 直接開く4本
- **[v0.43.1] 仲間わざ安定化**（§112）
  - **調査結果**: `clearCompanionCommandState()` は `finishBattle()` からのみ呼ばれる（ラウンド間リセットバグなし確認済み）
  - **`ensureCompanionTechniqueUsageState()`**: 欠損キー補完ヘルパー（全リセットせずキーだけ補完）
  - **`actuallyStartBattle()` 更新**: `resetCompanionTechniqueUsage()` 追加（belt-and-suspenders）
  - **`runCompanionTechniqueAction()` 更新**: ガードを `ensureCompanionTechniqueUsageState()` に変更
  - **デバッグ3本 (§112)**: ラウンド持越し確認 / シュリタニHP1境界 / ハルミ回復・軽減境界
- **[v0.43] 仲間わざ第一段階**（§111）
  - **`COMPANION_TECHNIQUE_DATA`**: 4仲間×1わざ（超会心ラッシュ/絶対包囲網/完全解析レポート/大いなる祈り）
  - **習得条件**: 仲間Lv25以上 + 対応特化装備のrewardFlag=true（両方必要）
  - **`isCompanionTechniqueUnlocked(cid)`**: 習得判定（毎回Lv+rewardFlagsから導出、永続フラグなし）
  - **`runCompanionTechniqueAction(cid)`**: 実行（null=不発・ターン消費なし）
  - **仲間コマンドUI 5択**: たたかう/固有/まほう/⚡わざ/まかせる（まかせるfull-width）
  - **1戦闘1回**: `state.companionTechniqueUsed`（非永続）、`clearCompanionCommandState()`でリセット
  - **手動操作限定**: `runCompanionAutoCommand()`には追加なし。AI4択維持
  - **シュリタニ**: 敵HP1なら不発（HP1以上残す）
  - **ハルミ**: HP満タン+軽減率15%以上なら不発。軽減は既存値とMath.max（加算なし）
  - **装備ボーナス**: わざには`getCompanionEquipmentBonus()`を加算しない
  - **デバッグ4本 (§111)**: 全員習得 / 使用リセット / ロック条件確認 / 1戦闘1回確認
- **[v0.41.1] 仲間装備選択システム安定化**（§108）
  - **`ensureCompanionGearState()` versionガード強化**: Infinity/文字列/"1"→パース/負数→0クランプ。文字列`"2"`→version=2扱いで再配布なし
  - **装備選択UI 連打防止**: `data-gear-action` クリック直後 `disabled=true`（renderStatusBodyで再構築）
  - **デバッグ2本 (§108)**: 行動別ボーナス全確認（8種×4actionKey=32パターン）/ 装備切替残留チェック（4段階）
  - **確認済み**: ジュリタニ会心倍率後+5・ハルミ実回復量・AI/手動一致・勝利処理・セーブ・ロード
- **[v0.41] 仲間装備2種類目・装備選択アップデート**（§107）
  - **`COMPANION_GEAR_DATA` 全8種**: スターター4種 + 特化4種（会心の腕輪/網師のベルト/研究ノート/祈りのブローチ）
  - **`getCompanionEquipmentBonus(cid, type, actionKey)`**: actionKeyで固有コマンド別ボーナスを区別
  - **`ensureCompanionGearState()` v1→v2移行**: 既存セーブに特化装備4種を各1個追加配布
  - **ステータス画面**: 全装備バッジ表示（★装備中/装備可能/未所持）・装備袋仲間別グループ
  - **おすすめ一括装備（汎用型）**: スターター4種を明示的に選択
  - **デバッグ4本 (§107)**: v1→v2移行確認 / 新装備全員装備 / ジュリタニ比較 / ハルミ比較
- **[v0.40] 仲間装備システム第一段階**（§105）
  - **`COMPANION_GEAR_DATA`**: スターター4種（熱血バンダナ/捕獲グローブ/観察メガネ/癒しのリボン）
  - **`ensureCompanionGearState()`**: 初期化・ガード・スターター自動配布（旧セーブ互換）
  - **装備ボーナス全適用**: runSingleCompanionAction / runCompanionSpecialAction / runCompanionMagicAction（8箇所）
  - **ステータス画面**: 仲間ごとの装備行・装備袋・一括装備/全解除ボタン
  - **デバッグ5本 (§105)**: 全装備/全解除/スターターリセット/ジュリタニ確認/ハルミ確認
  - **保護**: プレイヤー装備・BGM・捕獲率・ノリオEXP×2・ジュリタニ会心30%/1.6×・軽減率 変更なし
- **[v0.39.1] 仲間Lv節目セリフ安定化**（§104）
  - **`getCompanionLevel()` ガード強化**: null/配列/破損→旧セーブ補完。存在するobject→既存値尊重・欠損/非booleanのみ補完。
  - **debug設定保護**: getCompanionLevel()再呼び出しでdebug設定のfalseが上書きされない
  - **デバッグ2本 (§104)**: 2人同時Lv10確認 / Lv1→Lv60複数節目確認
  - **確認済み**: 境界値 / Lv99ダブルログなし / 複数節目挙動 / セーブタイミング
- **[v0.39] 仲間Lv節目セリフ・成長の記録**（§103）
  - **`COMPANION_LEVEL_MILESTONE_LINES`**: 仲間4人×Lv10/50/99のセリフデータ定数
  - **`checkCompanionLevelMilestones(cid, oldLevel, newLevel)`**: 節目到達チェック・ログ表示・フラグ更新
  - **`getCompanionLevel()` 更新**: `milestones` 未定義時に現在Lvで補完（旧セーブ互換）
  - **`gainCompanionExp()` 更新**: oldLevel保存 → Lvアップ後に `checkCompanionLevelMilestones` 呼び出し
  - **ステータス画面「成長の節目」行**: `Lv10 ✓　Lv50 ・　Lv99 ・` 形式で全4仲間に表示
  - **デバッグ4本 (§103)**: Lv10/50/99確認 + 全リセット
  - **保護**: 仲間能力成長値・捕獲率・EXP倍率・AI比率 変更なし
- **[v0.38.1] 仲間Lv能力成長安定化**（§102）
  - 成長段階境界値・二重適用なし・手動/AI同一値・ハルミ最大HP超過なし 確認済み
  - セーブ互換: growthTier/growthBonusはLvから毎回計算（永続保存しない）
- **[v0.38] 仲間Lvによる能力成長**（§101）
  - **`getCompanionGrowthTier(cid)`**: Lv→Tier 0〜5変換
  - **`getCompanionGrowthBonus(cid)`**: Tier×係数でボーナス値（ジュリタニ/ハルミ×2、シュリタニ/ノリオ×1）
  - 全行動関数 (runSingleCompanionAction/runCompanionSpecialAction/runCompanionMagicAction) に成長ボーナス適用
  - ステータス画面に「成長効果」行追加
- **[v0.37.1] 仲間Lv/EXPシステム安定化**（§100）
  - `getCompanionLevel()` にデータ安全ガード追加（level/exp/nextExp各フィールド検証）
  - 複数Lvアップ時は最終到達Lvのみログ、Lv99専用ログ、パーティ限定EXP確認済み
- **[v0.37] 仲間Lv/EXPシステム**（§99）
  - `state.companionLevels` / `getCompanionLevel(cid)` / `gainCompanionExp(baseExp)` 追加
  - 酒場・ステータス・冒険の記録でLv/EXP表示
- **[v0.32.1] 2つ目固有コマンド安定化**（§90）
  - **`showCompanionSpecialMenu` 改善**: s1/s2/sback 押下直後に全ボタン `disabled=true`（二重実行確実防止）
  - **`actuallyStartBattle` 更新**: `battleDamageReduction = 0` を先頭に追加（戦闘開始時リセット）
  - **軽減ログ改善**: 「守りの効果でダメージが少し減った！」に変更
  - **確認済み**: clearCompanionCommandState / 戻る動作 / 究極ゴリラ戦 / 捕獲率 / gainExp
- **[v0.32] 仲間2つ目の固有コマンド追加**（§89）
  - **`#companion-special-menu`**: 固有コマンド選択サブメニュー（1つ目 / 2つ目 / 戻る）
  - **`showCompanionSpecialMenu(cid)`**: サブメニューを表示する関数
  - **ジュリタニ「🛡️ かばう」**: 次の敵攻撃20%軽減 → `state.battleDamageReduction = 0.20`
  - **シュリタニ「🕸️ 捕獲の網」**: 微ダメ（2〜4）+ 捕獲フレーバー
  - **ノリオ「📝 経験値メモ」**: 小ダメ（4〜8）+ EXPフレーバー
  - **ハルミ「🛡️ まもりの光」**: 次の敵攻撃25%軽減 → `state.battleDamageReduction = 0.25`
  - **`enemyTurn()` ダメージ軽減**: `battleDamageReduction` 適用後リセット（究極ゴリラ戦を除く）
  - **保護**: 捕獲率/gainExp/まかせるAI/究極ゴリラ戦/UIロック は変更なし
- **[v0.31.1] まかせるAI安定化**（§88）
  - **最終クランプ追加**: 全補正後に `specialChance = Math.max(0, Math.min(1, specialChance))` で確定クランプ。
  - **確認済み**: 古いセーブガード・`clearCompanionCommandState()` の両クリアパスともに問題なし。
- **[v0.31] 仲間AIの状況判断・まかせる改善**（§87）
  - **状況判断**: 敵HP≤15=攻撃優先 / ハルミ+プレイヤーHP≤40%=90%回復 / HP≥85%=25%回復
  - **前回行動記憶**: `state.lastCompanionAutoAction[cid]` で "special"/"attack" を戦闘中記憶、±0.10 補正
  - **`clearCompanionCommandState()`**: `lastCompanionAutoAction = {}` リセット追加
  - **保護**: `runSingleCompanionAction()` / `runCompanionSpecialAction()` / UIロック / BGM は変更なし
- **[v0.30] 仲間コマンド・バランス調整**（§86）
  - **「まかせる」比率仲間別化**: ジュリタニ55%/シュリタニ65%/ノリオ50%/ハルミ70% で固有コマンドを選びやすく。
  - **ジュリタニ「会心の構え」**: 上限28/会心率30%（倍率1.6維持）、ログ2行化。
  - **シュリタニ「捕獲アシスト」**: ダメージLv連動1〜3、ログ整理。
  - **ノリオ「経験値の眼」**: 上限12、ログ整理。
  - **ハルミ「小さな癒し」**: 上限25、HP満タン時に専用メッセージ。
  - **保護**: 捕獲率システム / `gainExp()` / UIロック / BGM は変更なし。
- **[v0.29.1] 「まかせる」ランダム行動化**（§85）
  - **`runCompanionAutoCommand(cid)` 新設**: 50/50 でランダム行動選択。選択前に `"🤝 [名前]にまかせた！ → [行動名]"` をログ出力。
  - **`executeCompanionCommand()` 変更**: `mode === "auto"` → `runCompanionAutoCommand()` に変更。
  - **ハルミ維持**: 「小さな癒し」選択時も `return false` で敵ダメージなし・勝利チェックなし。
  - **保護**: `runSingleCompanionAction()` / `runCompanionSpecialAction()` / UIロック / BGM は変更なし。
- **[v0.29] 仲間固有コマンド拡張**（§84）
  - **仲間コマンドUI 3択化**: `[⚔️ たたかう] [固有コマンド]` / `[🤝 まかせる (全幅)]`。`grid-column:1/-1` でスマホ最適レイアウト。
  - **ジュリタニ「💥 会心の構え」**: 強めの物理攻撃（上限30）、35%で大会心×1.6倍。
  - **シュリタニ「🪤 捕獲アシスト」**: 1ダメージ + 捕獲フレーバーログ。
  - **ノリオ「📈 経験値の眼」**: 小ダメージ（上限10）+ EXPフレーバーログ。
  - **ハルミ「✨ 小さな癒し」**: 主人公HP小回復（上限30）、敵ダメージなし。
  - **`runCompanionSpecialAction(cid)` 新設**: 固有コマンド実行。返値 true=敵HP0（ハルミは常に false）。
  - **`executeCompanionCommand()` 拡張**: `mode === "special"` 分岐追加。3ボタン全て disable。
  - **保護**: `runSingleCompanionAction()` / `clearCompanionCommandState()` / `setBattleLocked()` / BGM は変更なし。
- **[v0.28.1] 仲間コマンド選択安定化**（§83）
  - **`setBattleLocked()` 修正**: セレクターを `.submenu:not(#companion-command-menu) button` に変更。仲間コマンドボタンへの `disabled=false` 上書きが不要になった。
  - **`clearCompanionCommandState()` 新設**: キュー・フラグ・UI を一括クリアするヘルパー。`finishBattle()` から呼ばれる。
  - **`state.companionCommandActive/Locked`**: フェーズ管理フラグ（transient, セーブ対象外）。
  - **`executeCompanionCommand()` 強化**: `if (companionCommandLocked) return;` / `companionCommandLocked = true;` で二重実行を防止。
  - **保護**: `index.html` / BGM / セーブデータ / `winBattle()` / `enemyTurn()` は変更なし。
- **[v0.28] 仲間ごとの戦闘コマンド選択・第一段階**（§82）
  - **`runSingleCompanionAction(cid)`**: 仲間1人分の行動共通関数。返値 true=敵HP0。
  - **`startCompanionCommands()`**: コマンドキュー初期化。`e.final` → 見守りログ→敵ターン。仲間なし → 敵ターン。
  - **`showCompanionCommandForIdx(idx)`**: 「⚔️ たたかう」「🤝 まかせる」2択メニューを表示。
  - **`executeCompanionCommand(cid, mode)`**: ダブルクリック防止→行動実行→次の仲間 or 勝利/敵ターン。
  - **`finishBattle()` クリーンアップ**: `clearCompanionCommandState()` 呼び出しに集約（§83）。
  - **HTML**: `companion-command-menu` div を `index.html` に追加（`waza-menu` 直後）。
  - **保護**: `winBattle()` / `enemyTurn()` / `finishBattle()` / BGM は変更なし。
- **[v0.27.1] 仲間自動戦闘安定化**（§81）
  - **`runCompanionAutoActions()` 返値**: `true` = 仲間が敵を倒した、`false` = 生存 or スキップ。
  - **即ブレーク**: 各仲間の攻撃後に `if (e.hp <= 0) { break; }` を追加。次の仲間が不要に行動しない。
  - **`scheduleAfterPlayerAttack()` 判定強化**: `var companionKilled = runCompanionAutoActions()` → `if (companionKilled || ...)` でより明示的な勝利判定。
  - **敵ターン完全封鎖**: 返値 true の場合は `setTimeout(enemyTurn, 400)` に到達しない。
  - **保護**: `finishBattle()` / `gainExp()` / `winBattle()` / BGM は変更なし。
- **[v0.27] 仲間の戦闘自動参加**（§80）
  - **`scheduleAfterPlayerAttack()`**: プレイヤー攻撃後600ms→仲間自動行動→400ms→敵ターン。
  - **`runCompanionAutoActions()`**: 仲間を順番に自動行動。`e.final`（究極ゴリラ）時はスキップ。
  - **4仲間の行動**: ジュリタニ会心追撃 / シュリタニ捕獲補助 / ノリオEXP煽り / ハルミ魔法攻撃。
  - **トリガー**: `doFight()` / `castSpell()` 攻撃ブランチ / `useWaza()` 固定ダメージブランチ。
  - **除外**: にげる / アイテム / うたう / つかまえる / 回復まほう → 仲間行動なし。
  - **保護**: `finishBattle()` / `gainExp()` / `winBattle()` / `enemyTurn()` / BGM は変更なし。
- **[v0.26.1] フィールド仲間追従安定化**（§79）
  - **`resetPartyTrail()`**: `state.partyTrail = []` を一本化した共通関数。ES5関数宣言でホイスト済み。
  - **仲間変更時リセット**: `recruitCompanion()` / `dismissCompanion()` で加入/離脱直後にリセット。
  - **debug全ボタン対応**: companion UIデバッグ8本 + party-follow-on / trail-reset / 新設 clear-trail で `resetPartyTrail()` 統一。
  - **nullセーフ化**: `renderField()` で `state.partyTrail || []`、`movePlayer()` で `if (!state.partyTrail)` ガード。
  - **保護**: 仲間能力・加入/離脱処理・パーティ上限・戦闘・BGM は変更なし。
- **[v0.26] フィールド仲間追従表示**（§78）
  - **`state.partyTrail`**: 状態オブジェクトに追加（最大2エントリ `{x, y}`）。ロード時・マップ切り替え時にリセット。
  - **`movePlayer()`**: 有効な移動前に現在位置を `partyTrail.unshift()` でトップへ追加。2件を超えたら末尾を削除。
  - **`renderField()`**: ループ前に `trailMap` を構築。仲間0優先（逆順ループで上書き）。タイル描画でプレイヤー→仲間追従→地形の順で判定。
  - **リセット箇所**: `switchToSideMap()` / `switchToNormalMap()` / `loadGame()` で `state.partyTrail = []`。
  - **デバッグ §78**: 仲間2人追加ボタン + 軌跡リセットボタン。
  - **保護**: 仲間能力・加入/離脱処理・パーティ上限・戦闘・BGM・横スクロールマップは一切変更なし。
- **[v0.25] 酒場UI改善・仲間カード整理**（§77）
  - **仲間カード CSS**: `.companion-card` 系クラス群を `style.css` に追加。角丸ボーダー・半透明背景・左ボーダーセリフ枠。
  - **酒場3画面をカード化**: `renderTavernRecruit` / `renderTavernViewParty` / `renderTavernLeave` が `companion-card` 形式に統一。
  - **セリフ枠**: `companion-quote` で `currentColor` 左ボーダー + 薄背景 + 斜体。`getCompanionQuote()` の色がボーダーにも自動反映。
  - **状態ラベル**: 各カードに「✓ パーティ中」(緑) / 「待機中」(グレー) を右端表示。
  - **保護**: `getCompanionQuote()` / `recruitCompanion()` / `dismissCompanion()` / 仲間能力 は変更なし。
- **[v0.24.1] 仲間セリフ安定化・横スクロール制覇のみ反応追加**（§76）
  - **`getCompanionQuote(c)` null ガード**: `if (!c) return null` 追加。undefined フィールドも `&&` で安全。
  - **priority 3**: `isLegendaryEquipmentComplete() && !isFullyCompleted()` → `legendaryLine` 橙 `#ffb347`
  - **priority 7**: `isSideStoryCleared() && !state.gameCleared` → `sideClearLine` 薄紫 `#c8b4ff`
  - **デバッグ §76**: 通常 / 横スクロール制覇のみ / 伝説装備コンプのみ の3ボタン追加（計8状態テスト可能）
  - **保護**: BGM・仲間能力・加入処理・パーティ上限は変更なし。
- **[v0.24] 仲間4人の会話バリエーション追加**（§75）
  - **`getCompanionQuote(c)` ヘルパー**: 5段階状態判定（legendary > fullClear > dex > sideClear > clear）で `{text, color}` を返す。
  - **`COMPANION_DATA` 拡張**: 全4仲間に `sideClearLine`（薄紫）/ `dexLine`（水色）/ `legendaryLine`（明金）を追加。既存 `clearLine` / `fullClearLine` は維持。
  - **酒場「仲間を探す」「仲間を見る」**: `getCompanionQuote()` ベースの多段階セリフ表示に更新。
  - **冒険の記録「次の目標」**: 全達成時に酒場の仲間を促すメッセージへ更新。
  - **デバッグ §75**: 5状態テストボタン追加（クリアのみ/+横スクロール/+図鑑/完全達成/+伝説装備）。
  - **保護対象**: BGM制御・仲間能力値・加入処理・パーティ上限 は一切変更なし。
- **[v0.23] クリア後フィールドBGM軽量メロディ調整**（§74）
  - **`BGM_DATA.fieldClear`**: クリア後専用フィールドBGMエントリを追加。triangle音色・Cメジャー・約7.75秒ループ。穏やか余韻メロディ。BGM制御コードは一切変更なし。
  - **`getFieldBgmType()`**: `state.gameCleared` に応じて `"field"` / `"fieldClear"` を返すヘルパー。
  - **`updateBGM("field")` 全置換**: finishBattle / サウンドトグル / BGMトグル / エンディング後 / Dパッド / キーボードの全8箇所を `updateBGM(getFieldBgmType())` に変更。
  - **デバッグ §74**: クリア後フィールドBGMテストボタン追加（btn-debug-bgm-field-clear）。
  - **保護対象**: `stopBGMHard()` / `startBGM()` / `updateBGM()` / `_scheduleBGMLoop()` / `bgmSessionId` / `activeBgmNodes` / `activeBgmTimers` / `bgmMasterGain` はすべて未変更。
- **[v0.22] 図鑑未捕獲UMAヒント強化**（§73）
  - **UMA_DATA 全9種にヒントフィールド追加**: `hintArea`（出現エリア）/ `hintText`（発見ヒント）/ `hintCatch`（捕獲ヒント）。究極ゴリラは Lv99+ウクレレ+HP1〜10+うたう の専用ヒント。
  - **図鑑モーダルのヒント表示**: 未発見UMAに `hintArea`（📍）、発見済み未捕獲UMAに `hintText`（💡）を各カード内に表示。
  - **図鑑詳細モーダルの捕獲ヒント**: 通常UMAが発見済み未捕獲の場合、`hintCatch` を「💡 捕獲ヒント」セクションとして追加表示。
  - **UMA博士 未捕獲ヒント**: 図鑑未コンプ時に最初の未捕獲UMAの名前と `hintArea` / `hintText` を示すセリフを追加。
  - **攻略ペーパービュー屋 getProgressHint()**: クリア後・横スクロール制覇後・図鑑未コンプ時のヒントを最初の未捕獲UMAの名前/hintText/hintCatch で具体的に強化。
  - **冒険の記録 図鑑セクション**: 未コンプ時に「📖 図鑑でヒントを確認」ボタンを追加。クリックで記録モーダルを閉じ図鑑モーダルへ遷移。
  - **デバッグ §73**: 最初のUMAだけ未捕獲 / 最初のUMAだけ発見済み / 図鑑全リセット の3ボタン追加。
- **[v0.21] UMA図鑑コンプリート演出強化**（§72）
  - **`openDexCompleteModal()`**: 本文を3段構成に刷新。称号がクリア＋横スクロール制覇状態かどうかで分岐表示。
  - **UMA博士 図鑑コンプリート反応**: 「図鑑コンプリート＋未クリア」専用セリフ追加。クリア済みセリフも改定。
  - **冒険の記録 UMA図鑑セクション**: コンプリート/未コンプ時のメッセージを強化。
  - **デバッグ §72**: 図鑑セクション確認ボタン追加。
- **[v0.20.1] 伝説装備コンプリート安定化**（§71）
  - **`LEGEND_EQUIPS` 拡張**: 各エントリに `slot`/`itemId` フィールドを追加（全7種の装備スロットとIDを明示）。
  - **`isLegendaryEquipmentComplete()` 強化**: フラグ + `isEquipOwned()` の二段構成。旧セーブでも装備中/所持中なら入手済み扱い。
  - **冒険の記録 伝説装備リスト**: 各装備名に `✅`（入手済み）/ `・`（未入手）プレフィックス追加。
  - **NPC K 鍛冶屋セリフ**: コンプリート/未コンプ(残数)/未入手Lv30+/未入手低Lv の各状態を自然な複数行セリフに整備。
  - **デバッグ §71**: 伝説装備だけ未達成にする / 冒険の記録（伝説確認）の2ボタン追加。
- **[v0.20] 伝説装備コンプリート報酬**（§70）
  - **`isLegendaryEquipmentComplete()`**: 伝説装備7種すべての取得を確認するヘルパー関数。
  - **`#legendary-complete-modal`**: コンプリート報酬モーダル（2000G＋ラーメン×2）。
  - **称号「すべての伝説を集めし者」**: `isFullyCompleted() && isLegendaryEquipmentComplete()` の最高位称号（旧「究極とUMA図鑑を極めし者」は2番目へ）。
  - **冒険の記録 伝説装備セクション**: N/7進捗バー・各装備入手状況・コンプリート報酬受取状況。
  - **総合達成率**: 最大32pt（本編1+横スクロール12+UMA図鑑12+伝説装備7）に更新。
  - **NPC K 鍛冶屋**: コンプリート時専用セリフ・残数ヒント追加。
  - **デバッグ §70**: 全7種入手 / 未受取リセット / モーダル表示の3ボタン。
- **[v0.17] 究極ゴリラ捕獲クライマックス演出・クリア後リアクション強化**（§65）
  - **`doSingUltimateGorilla()`**: 捕獲成功ログを5行演出に刷新。
  - **`#capture-modal`**: エンディング前の捕獲成功モーダル。「王様へ報告する」でエンディングへ。
  - **総合称号**: クリア＋横スクロール制覇で「究極を歌い、聖域を越えし者」。`isSideStoryCleared()` で判定。
  - **NPC クリア後反応**: UMA博士・旅人・ゴリラ研究家・王様の使い 全員に専用セリフ。
  - **実家クリア後ヒント**: ランダム4種の専用ヒント。
  - **攻略ペーパークリア後**: priority=0 専用ブランチ（制覇有無で2パターン）。
- **[v0.17.1] 図鑑コンプリート報酬・仲間別クリア後セリフ**（§66）
  - **`isUmaDexComplete()`**: UMA全種捕獲判定ヘルパー。
  - **`#dex-complete-modal`**: 図鑑コンプリート報酬モーダル（3000G＋ラーメン×3）。
  - **称号6段階**: 「究極とUMA図鑑を極めし者」>「究極を歌い、聖域を越えし者」>「UMA図鑑を極めし者」>「森に歌を届けし者」>「究極に近づきし者」>「勇者の子孫」。
  - **仲間クリア後セリフ**: 酒場「仲間を見る」「仲間を探す」でクリア後に固有セリフ表示。
  - **UMA博士 図鑑コンプリート反応**: クリア後+図鑑完全で専用お祝いセリフ。
- **[v0.18] 冒険の記録・達成状況パネル**（§67）
  - **「📜記録」ボタン**: 上部メニューに追加。`btn-record`。
  - **`#record-modal`**: 達成状況一覧モーダル（称号/クリア/横スクロール/図鑑/報酬/次の目標/称号条件）。
  - **`getPlayerTitle()`**: 6段階称号判定を共通関数化。`renderStatus()` / `renderEndingPage()` から参照。
  - **ヘルプ**: 「🌟 クリア後の遊び方」セクション追加。
- **[v0.16.1] 究極ゴリラ捕獲チャンス演出・ガマン状態表示**（§64）
  - **`#battle-gaman-status`**: 戦闘画面にガマン中インジケーター（緑色テキスト）。`updateBattlePlayerStatus()` + `useWaza()` ガマン分岐で制御。
  - **`.btn-chance`**: うたうボタンの金色点滅アニメーション CSS。チャンス条件達成時のみ付与。
  - **`updateSingButtonChance(active)`**: `#btn-sing` に `.btn-chance` を付与/除去。`actuallyStartBattle` / `finishBattle` でリセット。
  - **`checkUltimateGorillaHpHint()`**: HP1〜10時に Lv99+ウクレレ / Lv不足 / ウクレレなし / 両方なし の4分岐メッセージ。チャンス時うたうボタン強調。
- **[v0.16] 捕獲支援技「ここはひとつガマン」**（§63）
  - **`state.gamanActive`**: 戦闘中一時フラグ。`finishBattle()` で必ず `false` にリセット。永続ステータスは変更しない。
  - **WAZA_DATA「gaman」**: `type: "weakenAttack"`。fixedDmg なし。
  - **doFight()**: 会心計算後に `gamanActive` なら 1/4（最低1）。ガマン中ログ分岐（通常/会心で別メッセージ）。
  - **useWaza()**: `type === "weakenAttack"` で固定ダメージ処理をスキップしフラグ操作。再使用は1ターン消費でメッセージ表示。
  - **finishBattle()**: `state.gamanActive = false` 追加。勝利/捕獲/逃走/敗北すべてで解除。
  - **openWazaMenu()**: 説明文更新・ガマン状態表示・type分岐レンダリング。
  - **デバッグ §63**: ガマン状態での戦闘開始2本 + 解除ボタン。
- **[v0.15.1] わざコマンド安定化・表示整理・究極ゴリラ捕獲テスト強化**（§62）
  - **WAZA_DATA**: `hazukashigatame` 表示名を「はずかし固め・小」に変更（まほうの「はずかし固め」と区別。内部ID変更なし）。
  - **actuallyStartBattle()**: 戦闘開始時に `#waza-menu` も `hidden` に追加するバグ修正。
  - **openWazaMenu()**: メニュー先頭に「削りすぎに注意！」説明テキスト追加。
  - **checkUltimateGorillaHpHint(e)**: 究極ゴリラHP1〜10時に「うたう」チャンスをログ表示するヘルパー関数（doFight/useWaza 共用）。
  - **useWaza()**: 残りHP表示ログ追加 + `checkUltimateGorillaHpHint()` 呼び出し。
  - **doFight()**: winBattle チェック後に `checkUltimateGorillaHpHint()` 呼び出し追加。
  - **デバッグ §62**: 究極ゴリラ HP12/10/1 で直接戦闘開始できるボタン3本追加。
  - **getProgressHint priority17 tier3**: 「はずかし固め・小」の名前を明記。
  - **index.html ヘルプ**: 技名を「はずかし固め・小」に更新、まほうとの違いを注記。
- **[v0.15] わざシステム（捕獲支援・低固定ダメージ技）**（§61）
  - **WAZA_DATA**: はずかし固め・小(1)/キドクラッチ(2)/カリツォー(3)/グーパンチ(4)。MPなし・防御無視・固定ダメージ。
  - **openWazaMenu() / useWaza(id)**: サブメニュー生成・固定ダメージ付与・敵ターン移行。openMagicMenu と同パターン。
  - **#btn-waza**: `#battle-menu` 最後にフル幅ボタン（grid-column:span 2、緑背景）。
  - **#waza-menu**: サブメニューdiv追加（class="hidden submenu"）。setBattleLocked は `.submenu button` を対象にしているため自動で無効化される。
  - **NPC_DATA UMA博士**: 捕獲数<4 時にわざヒント追加。Lv50+でHP調整ヒント追加。
  - **HOME_HINTS / getProgressHint priority17 tier3**: わざコマンド活用法を追記。
  - **index.html ヘルプ**: 「🥊 わざコマンドについて」セクション追加（技一覧・使用目的を明示）。
- **[v0.14.1] 横スクロール編クリア後導線・究極ゴリラ捕獲誘導**（§60）
  - **isSideStoryCleared()**: `sm.stageCleared["6"] && sm.defeatedEnemies["6:34,2"]` で横スクロール編制覇判定。
  - **renderStatusBody()**: 「横スクロール編 ✅ 制覇済み / 進行中」行追加。称号を「チンパンジーの聖域の覇者」→「ゴリラの世界の外側を見た者」に格上げ。
  - **NPC_DATA**: UMA博士/旅人/ゴリラ研究家/王様の使い に横スクロール編制覇後の専用セリフ追加（究極ゴリラ捕獲誘導）。
  - **HOME_HINTS**: 横スクロール編制覇後の誘導ヒント2件追加。openHomeModal に isSideStoryCleared() 固定ヒント追加。
  - **getHintPriority()/getProgressHint()**: priority17 新設（横スクロール編制覇済み・究極ゴリラ未捕獲）。priority9 を「s6クリア済みだがチンパンジー未撃退」限定に変更。
  - **openStage6GoalModal()**: チンパンジー撃退済みのボディに「究極ゴリラはまだ君の歌を待っている」文を追加。
  - **デバッグ**: 横スクロール編制覇状態にする / 究極ゴリラ捕獲条件セット(Lv99+ウクレレ) / 究極ゴリラ未捕獲状態に戻す の3ボタン追加。
  - **index.html ヘルプ**: 「🌿 横スクロール編と本編目的」セクション追加（横スクロール編≠ゲームクリア・究極ゴリラ捕獲条件を明示）。
- **[v0.14] 横スクロールステージ6「チンパンジーの聖域」実装**（§59）
  - **究極チンパンジー**: HP1500/ATK72/DEF32/EXP3000、canCapture:false。位置: 中央路 x=34(キー: "6:34,2")。
  - **SIDE_STAGE_DATA[6]「チンパンジーの聖域」(40×5)**: 木立5路構成。宝箱4個、固定敵3体、NPC2人、究極チンパンジー。
  - **ステージ5ゴールモーダル**: 予告テキスト削除→「🌿 チンパンジーの聖域へ進む」ボタン追加。
  - **openStage6GoalModal()**: 撃退800G+ラーメン / 未撃退300G / 差分500G+ラーメン。
  - **openStage6NpcModal()**: 聖域の守護者(y=2) / 迷い込んだ修行者(y=1)。撃退前後セリフ分岐。
  - **renderStatusBody()**: stage6進捗2行 + 称号「聖域を越えし者」「チンパンジーの聖域の覇者」追加。
  - **getHintPriority()/getProgressHint()**: priority16新設(s5クリア・s6未クリア)、priority9を6ステージ版に更新。
  - **saveGame/loadGame**: `sideMapStage6Reward` 追加。
  - **openSideGateModal**: 「5ステージ」→「6ステージ」に更新。
  - **デバッグ**: stage6-enter/near-goal/clear-reset/set-ultimatechimgori/強制ENC/items-reset/return-H/goal-H/ゴールモーダル表示追加。
  - **index.html ヘルプ**: 「🌿 ステージ6「チンパンジーの聖域」」セクション追加。
- **[v0.13] 横スクロールステージ5「黒い城」実装**（§57）
  - **ラスボス級ゴリラ**: HP1000/ATK58/DEF22/EXP1400、canCapture:false。位置: 中央路 x=33(キー: "5:33,2")。
  - **SIDE_STAGE_DATA[5]「黒い城」(40×5)**: 城壁5路構成。宝箱5個、固定敵3体、NPC2人、ラスボス級ゴリラ。
  - **ステージ4ゴールモーダル**: 「🏰 黒い城へ進む」ボタン追加。
  - **openStage5GoalModal()**: 撃退500G+ラーメン / 未撃退200G / 差分300G+ラーメン。
  - **openStage5NpcModal()**: 城門前の兵士(y=2) / 逃げ腰の旅人(y=1)。撃退前後セリフ分岐。
  - **renderStatusBody()**: stage5進捗2行 + 称号「黒い城を越えし者」「黒い城の覇者」追加。
  - **getHintPriority()/getProgressHint()**: priority15新設(s4クリア・s5未クリア)、priority9を5ステージ版に更新。
  - **saveGame/loadGame**: `sideMapStage5Reward` 追加。
  - **ゴールモーダル予告テキスト**: 「チンパンジーの聖域」への言及のみ(ステージ6未実装)。
  - **デバッグ**: stage5-enter/near-goal/clear-reset/set-lastbossgori/強制ENC/items-reset/return-H/goal-H/ゴールモーダル表示追加。
  - **index.html ヘルプ**: 「🏰 ステージ5「黒い城」」セクション追加。ゲート説明を「5ステージ」に更新。
- **[v0.13.1] ゴール側G/H配置変更**（§58）
  - **全5ステージの終端を `b→H→G` から `b→G→H` に変更**: x=37→G(ゴール), x=38→H(帰還ゲート)。goalX=38 は維持。
  - **プレイフロー改善**: ボスを倒してそのまま進むとゴール🏁→帰還ゲート🏠の自然な順で到達できる。
  - **デバッグ更新**: toastメッセージをG@37/H@38の新位置に更新。
  - **index.html ヘルプ更新**: 帰還ゲート位置を「ゴール通過後(x=38)」に更新。
- **[v0.12.1] ゴール側帰還ゲート追加**（§56）
  - **全4ステージのゴール直前にH追加**: 元は x=37→H, G@x=38。§58 v0.13.1 にてG/H位置を入れ替え済み。
  - **デバッグ強化**: 全4ステージにゴール側H付近移動ボタン追加(x=36,ボス撃退済みにして移動)。ステージ4スタート側Hボタン追加。
- **[v0.12] 横スクロールステージ4「ゴリラ山道」実装**（§55）
  - **SIDE_STAGE_DATA[4]「ゴリラ山道」(40×5)**: 岩場5路構成。宝箱4個、固定敵3体、NPC2人、大魔王ゴリラ。
  - **大魔王ゴリラ**: HP700/ATK46/DEF16/EXP850、canCapture:false。位置: 中央路 x=33(キー: "4:33,2")。
  - **ステージ3ゴールモーダル**: 「⛰️ ゴリラ山道へ進む」ボタン追加。
  - **openStage4GoalModal()**: 撃退350G+ラーメン / 未撃退120G / 差分230G+ラーメン。
  - **openStage4NpcModal()**: 老人(y=2) / 旅人(y=1)。撃退前後セリフ分岐。
  - **renderStatusBody()**: stage4進捗2行 + 称号「山道を越えし者」「ゴリラ山道の覇者」追加。
  - **getHintPriority()/getProgressHint()**: priority14新設(s3クリア・s4未クリア)、priority9を4ステージ版に更新。
  - **saveGame/loadGame**: `sideMapStage4Reward` 追加。
  - **デバッグ**: stage4-enter/near-goal/clear-reset/set-daimaougori/強制ENC/items-reset/ゴールモーダル表示追加。
  - **index.html**: ヘルプに「⛰️ ステージ4」セクション追加。ゲート説明を「4ステージ」に更新。
- **[v0.11.3.2] ゴールモーダルJS生成ボタン方式 + 帰還ゲート位置修正**（§54）
  - **ゴールモーダルボタン JS 生成方式**: `modal-side-goal` の静的ボタン4つ削除。各ゴール関数内で `document.createElement` でボタン生成・アタッチ。`hidden` 依存を廃止し実機不具合を根本解消。
  - **`returnToNormalMapFromSide()`**: 両モーダルを閉じてから `switchToNormalMap()` を呼ぶ共通関数。
  - **帰還ゲート H 位置**: x=0 → x=2 へ移動（ステージ1/2/3すべて）。スタート(x=1)のすぐ右。
  - **DEBUG console.log**: G/H タイル検知時に `[DEBUG]` ログ（`?debug=1` 時のみ）。
  - **デバッグボタン更新**: 帰還ゲート移動を x=2 に更新 + ゴール/帰還モーダル直接表示ボタン4つ追加。
- **[v0.11.3] 横スクロール帰還導線修正**（§53）
  - **switchToNormalMap() 戻り位置修正**: 通常マップ(2,4)へ戻す。🌀ゲート(2,3)の1マス下 = 再接触ループを防止。
  - **🏠帰還ゲートタイル追加**: 各ステージ x=0 に `'H'` タイル（§54 で x=2 に修正済み）。
  - **帰還ゲートモーダル**: `modal-side-return-gate`。踏むと「通常マップへ戻る」or「やめる」の確認。
  - **ヘルプ追記**: 「🏠 横スクロールマップから戻る方法」セクション追加。
  - **NPC/ヒント更新**: UMA博士・ヒント屋に帰還ゲートの案内追記。
  - **デバッグボタン追加**: ステージ1/2/3帰還ゲートへ移動 / 通常マップへ強制帰還。
- **[v0.11.2] 横スクロールマップ入口ゲート・道案内改善**（§52）
  - **🌀ゲートタイル**: 通常マップ(2,3)に`'V'`タイル追加。踏むとモーダルが開き横スクロールへ移動できる。
  - **ゲートモーダル**: 初回は詳細説明付き、2回目以降は短い確認のみ（`gateExplained` フラグで制御）。
  - **gateExplained フラグ**: `state.sideMap.gateExplained`。saveGame/loadGame/newGame 対応済み。
  - **NPC台詞更新**: UMA博士・旅人・王様の使いにゲート場所ヒント追加。UMA博士にUMA捕獲ヒント追加。
  - **ヒント屋 priority 13**: 横スクロール未訪問+Lv40未満でゲート案内ヒントを返す。
  - **ヘルプ更新**: 「🌀 横スクロールマップへの行き方」セクション追加。
  - **デバッグボタン追加**: 🌀 ゲートタイル付近へ移動 / 🔄 ゲート説明フラグリセット。
  - **GAME_DESIGN.md §52**: ゲート仕様・将来の捕獲補助技デザインメモを追記。
- **[v0.11.1] ステージ3安定化・デバッグ補強・ステージ4予告**（§51）
  - **固定敵ID確認済み**: powerharassmentsenpai / wanderingman / deathmatch はすべて NON_UMA_DATA に実在。
  - **triggerFixedEncounter 安全化**: 未定義IDに console.warn + triggerEncounter() フォールバックを追加。
  - **validateSideFixedEncounters()**: SIDE_FIXED_ENCOUNTERS のID整合性チェック関数（debug=1専用）。
  - **デバッグ2ボタン追加**: 🏚️ ステージ3宝箱・固定敵リセット / 🧪 固定敵IDチェック。
  - **ステージ4「ゴリラ山道」予告**: openStage3GoalModal の全報酬受取後テキストに大魔王ゴリラへの予告を追加。
  - **getProgressHint priority 9**: ステージ4・大魔王ゴリラへの言及を含む内容に更新。
  - **CSS確認済み**: aspect-ratio: 9/5 が5行ステージで正しく機能（変更不要）。
  - **GAME_DESIGN.md §51**: ステージ4構想・安定化項目の正式仕様を追記。
- **[v0.11] 横スクロールステージ3「古びた町はずれ」実装**（§50）
  - **魔王ゴリラ**: HP400/ATK34/DEF11/EXP500、canCapture:false。ステージ3専用固定ボス。
  - **SIDE_STAGE_DATA[3]「古びた町はずれ」(40×5)**: 廃墟・荒れ地5路構成。宝箱4個、固定敵3体、NPC2人、ボス1体。
  - **openStage3GoalModal()**: 魔王撃退有無でセリフ・報酬分岐（220G+ラーメン / 80G / 差分140G+ラーメン）
  - **openStage3NpcModal()**: 老人(y=2) / 怪しい旅人(y≠2)。魔王撃退前後でセリフ分岐。
  - **renderSideField() / moveSidePlayer()**: 動的マップサイズ対応（rows.length / rows[0].length で計算）。
  - **renderField()**: CSS `--rows` をステージ行数に合わせて動的セット（5行ステージ対応）。
  - **ゴールモーダル**: 「🏚️ 古びた町はずれへ進む」ボタン追加。ステージ2クリア後に表示。
  - **getHintPriority()**: 優先度12追加（s2クリア・s3未クリア）。優先度9を全3ステージクリア時に更新。
  - **renderStatus()**: ステージ3進捗2行追加。称号「町はずれの覇者」「町はずれを越えし者」追加。
  - **セーブ/ロード**: sideMapStage3Reward キー追加。
  - **SIDE_FIXED_ENCOUNTERS**: ステージ3固定敵3体追加（powerharassmentsenpai/wanderingman/deathmatch）。
  - **デバッグ**: 5ボタン追加（stage3-enter/near-goal/clear-reset/set-maougori/maou-gorilla-encounter）。
  - **ヘルプ**: 「🏚️ ステージ3「古びた町はずれ」」セクション追加。
- **[v0.10.1] 攻略ペーパービュー屋ヒント拡張・ステージ別固定敵改善**（§49）
  - SIDE_FIXED_ENCOUNTERS マップ: ステージ1/2のタイル'e'に出す敵IDを固定指定
    - stage1: wilddog(31,1)、bumpman(14,2)  |  stage2: wannabeninja(2:14,1)、bandit(2:12,2)、oni(2:32,2)
  - moveSidePlayer() 'e'タイル: SIDE_FIXED_ENCOUNTERSにキーがあれば triggerFixedEncounter() を使用
  - getHintPriority(): 横スクロール進捗チェック追加、優先度を0〜11に拡張
    - 9: S1&S2クリア済み / 10: S1クリア・S2未クリア / 11: 横スクロール訪問済み・S1未クリア
  - getProgressHint(): 優先度10/11はボス・中ボス撃退フラグで内容が分岐
  - renderHintResult(): 表示形式「📄 〇〇を購入した！(NNG)」に変更、括弧除去
  - デバッグ: 「📰 ヒントショップを開く」ボタン追加
  - ヘルプ: 固定敵ステージ別説明追加、「📰 攻略ペーパービュー屋について」セクション追加
- **[v0.10] 横スクロールステージ2「あやしい森」実装**（§48）
  - ボスゴリラ追加: HP250/ATK26/DEF8/EXP290、canCapture:false
  - SIDE_STAGE_DATA[2]「あやしい森」(40×3): 上/中/下路3ルート、宝箱3個、固定敵3体、NPC2人
  - getSideKey() ヘルパーでステージ間イベントキー衝突防止。ステージ2キー: "2:x,y"
  - ゴールモーダルにステージ切り替えボタン「🌲 あやしい森へ進む」追加
  - openStage2GoalModal(): 報酬分岐（150G+お弁当 / 50G / 差分100G+お弁当）
  - openStage2NpcModal(): ボスゴリラ撃退前後セリフ分岐
  - ステータス画面: ステージ2進捗・称号「森の制覇者」追加
  - v0.9.1互換補正: 古いセーブの stage1RewardLevel=0 を読込時に自動補正
  - セーブキー追加: `sideMapStage2Reward`
  - ヘルプ: 「🌲 ステージ2「あやしい森」」セクション追加
  - デバッグ(debug=1): 5ボタン追加（あやしい森移動/ゴール直前/フラグリセット/ボス撃退済み/強制ENC）
- **[v0.9.3] 横スクロールステージ1クリア体験強化**（§47）
  - ゴール演出強化: 中ボス撃退有無で2パターン分岐（撃退済み→100G+パン / 未撃退→30G）
  - 差分報酬: 中ボス未撃退クリア後→中ボス撃退→再ゴール→追加70G+パン
  - `state.sideMap.stage1RewardLevel` (0/1/2) で報酬状態管理。セーブキー: `sideMapStage1Reward`
  - ステータス画面に「横スクロール進捗」セクション追加（クリア済み/撃退済み/横スクロール称号）
  - 横スクロールNPCセリフ4パターン分岐（stage1Cleared × midbossDefeated）
  - 通常マップ旅人(R)にステージ1クリア後セリフ追加（「あやしい森」予告）
  - 全報酬受取後のゴールモーダルにステージ2（あやしい森）予告を表示
  - ヘルプ: 「🏁 横スクロールマップのゴールとクリア」セクション追加
  - デバッグ: ステージ1クリアフラグON / 中ボス撃退済みにする ボタン追加
- **[v0.9.2.1] 中ボスゴリラ捕獲不可・実機確認補強**（§46）
  - `canCapture: false` フラグ + `actuallyStartBattle()` コピー + `attemptCapture()` ブロック
  - captureRate:0 + clamp下限0.05 の組み合わせによる5%捕獲チャンス問題を解消
  - gainExp() ログ改善: "(元EXP → 最終EXP)" 表示でノリオ効果を明示
  - 横スクロールNPC (案内人/旅人)が `defeatedEnemies["36,1"]` で撃退前後セリフ分岐
  - ゴリラ研究家: 中ボスゴリラ撃退前後でヒント変化
  - ヘルプ: 「💢 ボス系モンスター」セクション追加、ノリオ説明→「経験値2倍」に更新
  - デバッグ追加: EXPを0にする (ノリオ効果確認用)
- **[v0.9.2] のりお指令②: 中ボスゴリラ・敵再調整・のりお効果変更**（§45）
  - 新タイル: `b`(💢 中ボスゴリラ固定戦闘) — SIDE_STAGE_DATA row1 x=36 に配置
  - `triggerFixedEncounter(enemyId)`: 固定ID敵を起動する新関数
  - `gainExp(baseExp)`: EXP取得ヘルパー。のりお同行時に2倍処理+ログ
  - のりお能力: fleeMod:0.15 → expMod:2 (逃走→経験値2倍) + emoji/セリフ変更
  - 敵HP/EXP全体底上げ: 序盤×1.5〜1.6、中盤×1.7、後半×2.0〜2.1、UMA×1.2
  - 中ボスゴリラ: HP150, ATK20, DEF5, EXP160, captureRate:0, 専用逃走メッセージ
  - winBattle/doRun/attemptCapture/doSingUltimateGorilla → gainExp 統一
  - actuallyStartBattle: `customEscapeMsgs` を state.enemy にコピー
  - NPC会話: UMA博士・旅人・ゴリラ研究家・横スクロールNPC に中ボス/EXPヒント追加
  - デバッグ追加: 中ボス強制ENC / ノリオ仲間化 / 中ボス撃退フラグリセット
- **[v0.9.1] 横スクロールマップ探索性アップデート**（§44）
  - 縦移動を有効化(y=0〜2)。迂回路A(x=11-13)・迂回路B(x=27-29)
  - 新タイル: `G`(🏁 ゴール), `p`(🧑 旅人NPC)
  - 固定敵撃破追跡: `defeatedEnemies` + `finishBattle()` フック + `sideMapPendingFixedKey`
  - ゴールモーダル(`#modal-side-goal`): 50G報酬・`stageCleared`・「通常マップへ戻る」
  - マップ再設計: 高路/メイン/低路の3ルート、宝箱5個、固定敵2個
  - saveGame/loadGame: `sideMapDefeated`, `sideMapCleared` 追加
  - デバッグ追加: スタート/ゴール直前/クリアフラグリセット
- **[v0.9] 横スクロールマップ試作**（§43）
  - `state.mapMode: "normal"|"side"` + `state.sideMap {x,y,stage,openedChests}`
  - ステージ1「はじまりの草原」(40×3 タイルマップ) — g/f/#/~/c/n/m/e/. タイル
  - `renderField()` がスマートディスパッチ: side時に --cols/--rows 更新 → `renderSideField()`
  - `moveSidePlayer()`: 衝突/宝箱/NPC/商人/固定戦闘/ランダム戦闘
  - `switchToSideMap()` / `switchToNormalMap()` でモード切り替え
  - デバッグボタン2個: 「横スクロールマップへ移動」「通常マップへ戻る」
  - saveGame / loadGame: mapMode + sideMap 追加(古いセーブは デフォルト値で補完)
- **[v0.8.8.1] 緊急バグ修正**（§42）
  - iOS セーフエリア対応: `#game` に `padding-top: env(safe-area-inset-top)` 追加でノッチ裏隠れを解消
  - 攻略ペーパービュー屋: `p.money` → `p.gold` 修正 (undefinedG・購入不可)
  - `.shop-row .shop-menu-btn` に `width: auto` を追加しラベル縦崩れを修正
- **[v0.8.8] NPCセリフ拡充・攻略ヒント強化**（§41）
  - NPC_DATA 全5NPC のセリフをレベル段階別に拡充（D/R/K/E/S）
  - UMA博士: UMA vs 通常モンスター説明、メタルゴリラヒント、lv<5/lv5-9/lv≥10 分岐
  - 旅人: lv≥15 段階追加、逃げ作戦・装備重要性・宝箱ヒント強化
  - 鍛冶屋: lv<10 向けのらいぬ対策、lv<30 伝説テーザー、lv20-39 装備アドバイス
  - ゴリラ研究家: lv<10 ゴリラ種類説明、lv10-49 メタルゴリラヒント、クリア後強化
  - 王様の使い: クリア前をlv≥50/else 2段階化、逃げても良いことを明示
  - HOME_HINTS 6件追加（計19件）: のらいぬ逃げ・レベルアップ効果・装備・メタルゴリラ等
  - ヘルプ画面: 「💡 戦闘のコツ」「👾 モンスターの種類」2セクション追加
  - ヘルプ画面: 「逃げられた！」→「逃げていった！！」修正
  - デバッグ: Lv.1/Lv.5/Lv.10 設定ボタン追加（NPC会話テスト用）
- **[v0.8.7] のりお指令: モンスター追加・のらいぬ調整・戦闘メッセージ改善**（§40）
  - 通常モンスター26体追加(序盤4・中盤8・後半14)。minLevel/weight で出現バランス調整
  - のらいぬ強敵化: HP 13→18, 攻撃 5→8, 防御 1→2, EXP 7→12, startMsg追加
  - HP0時「○○に逃げられた！」→「○○は逃げていった！！」ランダムバリエーション4種
  - startMsgフィールド: 出現直後に専用メッセージを表示できるモンスターデータ機能
  - 旅人NPC にLv10未満向け逃げヒント追加
  - デバッグ: のらいぬ強制エンカウント / ランダム通常モンスター強制エンカウント
- **[v0.8.6.3] BGMノード完全停止・予約音キャンセル修正**（§39）
  - 根本原因: `activeBgmNodes` に `osc` 単体保存 → `gain` スケジュール済み音量変化をキャンセル不能。`activeBgmTimers` 未実装 → 旧タイマーが発火して二重ループ発生（約5秒重複）
  - `stopBGMHard()` 新設: ①セッションID更新 ②全タイマー clearTimeout ③gain=0+disconnect ④マスターゲイン破棄
  - `bgmSessionId` 追加: 古いタイマーコールバックをセッション比較でスキップ
  - `activeBgmNodes` を `{osc, gain}` ペアで追跡。`activeBgmTimers` を実装
  - `stopBGM()` は `stopBGMHard()` の後方互換エイリアスに変更
  - デバッグボタン「BGM完全停止(stopBGMHard)」追加
- **[v0.8.6.2] BGM即時切り替え修正**（§38）
  - 根本原因: `osc.stop(t+dur)` 呼び済みノードへの `stop()` 再呼び出しが `InvalidStateError` → try-catch握りつぶしで旧BGMが止まらなかった
  - `bgmMasterGain` 変数追加: 全BGMノードの共通出力先 GainNode
  - `getOrCreateBgmMasterGain()`: セッションごとにマスターゲインを作成
  - `stopBGM()`: v0.8.6.2時点では `bgmMasterGain.disconnect()` → null化で即消音（v0.8.6.3でエイリアスに変更）
  - `_scheduleBGMLoop()`: `gain.connect(master)` でマスターゲイン経由に変更
  - `DEBUG_MODE` 時: `[BGM] immediate switch/stop/play` のコンソールログ出力
- **[v0.8.6] BGM重なり修正 + 攻略ペーパービュー屋**（§36, §37）
  - BGM管理: `bgmGeneration`（世代番号）/ `activeBgmNodes[]`（ノード追跡）追加
  - `stopBGM()`: `bgmGeneration++` + オシレーターノード一括停止
  - `_scheduleBGMLoop(type, startTime, gen)`: 世代チェック2箇所、ノード追跡
  - `startBGM()`: `stopBGM()` 後に `gen = bgmGeneration` をキャプチャしてループへ渡す
  - 攻略ペーパービュー屋 📰 NPC: フィールド (4,3)、マップ文字 `N`
  - ヒント判定: `getHintPriority()`（優先度0〜8）/ `getProgressHint(tier)`（1〜3段階）
  - 料金: 10G(ぼんやり) / 50G(具体的) / 100G(ほぼ答え)
  - モーダル: `hint-shop-modal`（index.html）
- **[v0.8.5] Lv99到達演出・成長達成感アップ**（§35）
  - `level99` SE（ファンファーレ）追加
  - Lv99到達モーダル強化（ドラマチック叙述）
  - ステータス称号「究極に近づきし者」（Lv99未クリア時）
  - 実家ヒントを文脈化、UMA博士NPC Lv99/クリア後セリフ追加
  - `eventFlags.level99Reached` フラグ追加
  - デバッグ: Lv98にする / 次の戦闘でLvUP / Lv99フラグリセット
- **[v0.8.4] BGM/SE・サウンド設定**（§34）
  - Web Audio API ベース。外部ファイル不要
  - BGM 3種(field/battle/ending)、SE 9種
  - 設定画面に 🔊/🎵/🔔 トグルボタン。ニューゲームでリセットされない
  - スマホ自動再生制限対応（初回ユーザー操作で AudioContext 初期化）
  - サウンド設定キー: `"ultimateGorillaSoundV1"`
- **[v0.8.3] 伝説装備追加・NPCヒント連動イベント**（§33）
  - キグナスのかぶと (防御+12 HP+5): ✨宝箱(X, 9,6)、Lv40以上
  - ドラゴンのたて (防御+26 HP+8): 王様の使い(S)NPC、gameCleared後に接触で授与
  - `cygnuskabuto` / `dragonshield` を isLegendary: true に変更・強化（商人購入不可）
  - LEGEND_EQUIPS: 5種 → 7種
  - `state.eventFlags.cygnusHelmetGot` / `dragonShieldGot` を追加
- **[v0.8.2] フィールドNPC会話システム**（§32）
  - 固定NPC 5人: 🔎UMA博士(2,2) / 🧳旅人(5,5) / 🔨鍛冶屋(10,2) / 📚ゴリラ研究家(6,9) / 👑王様の使い(10,1)
  - NPC接触で会話モーダル表示（npc-modal）
  - 状態別セリフ: level・hasUkulele・gameCleared・eventFlags・companions で動的切り替え
- **[v0.8.1] 図鑑詳細表示**（§31）
  - 発見済み・捕獲済みUMAをタップで詳細モーダル表示
  - No./名前/レア度/分類/捕獲状態/HP/攻撃力/防御力/捕獲率/経験値/売却価格/説明文
  - 究極ゴリラ特別表示（捕獲前警告・捕獲後金枠）
  - メタル系セクション（3種常時表示・タップで詳細）
  - 全UMA9種 + メタル3種に descフィールド（フレーバーテキスト）追加
  - 図鑑上部に発見/捕獲進捗表示
  - ステータス画面の図鑑進捗を2行（発見N/M・捕獲N/M）に更新
- メタルゴリラ系（高経験値ボーナス敵）

### 伝説装備（v0.8 §30）
- ペガサスのよろい (防御+14 HP+5): 🌟宝箱(A)、Lv50以上
- 六連のたて (防御+20): 実家で休む、Lv60以上
- 宇宙のかぶと (防御+15): ⭐宝箱(C)、女神のウクレレ所持
- 如意棒 (攻撃+58): 🪄宝箱(J)、Lv70以上＋ジュリタニ同行
- アンドロメダの鎖 (攻撃+44): 実家で休む、クリア後
- `state.eventFlags` でイベント管理（セーブ/ロード/ニューゲーム対応）
- 装備画面 ★伝説マーク・売却不可・ステータス画面に進捗(N/5)

### クリア・演出
- 究極ゴリラ捕獲条件（Lv99 + ウクレレ + HP1〜10 + うたう）
- 5ページ構成エンディングモーダル（§28）
- クリア称号「森に歌を届けし者」
- エンディング再視聴（設定画面・ステータス画面）
- 図鑑の究極ゴリラ特別表示（金枠・「伝説のUMA」）
- レベル99到達マイルストーンモーダル（§3.8）
  - 初回のみ表示（`level99Shown` フラグ）
  - ウクレレ所持状況に応じて動的コンテンツ切替

### デバッグ（`?debug=1`）
- Lv99にする / 女神のウクレレ入手 / 究極ゴリラHP5で強制エンカウント
- 敵HP5設定（戦闘中のみ）/ 9999G追加 / クリアリセット
- エンディングを再生 / クリア済みにする / Lv99演出を再生
- **[v0.8] 伝説装備を全入手(7/7) / 伝説装備フラグをリセット**
- **[v0.8.5] Lv.98にする / 次の戦闘でLvUP(EXP設定) / Lv99到達フラグをリセット**
- **[v0.8.4] SEテスト / フィールドBGM / バトルBGM / エンディングBGM / BGM停止**

---

## 現在未実装の主要機能

| 機能 | 状態 |
|---|---|
| モンスター追加・のらいぬ調整・メッセージ改善 | ✅ v0.8.7 で実装済み（§40）|
| BGMノード完全停止・予約音キャンセル | ✅ v0.8.6.3 で修正済み（§39）|
| BGM即時切り替え修正 | ✅ v0.8.6.2 で修正済み（§38）|
| BGM重なり修正（世代管理） | ✅ v0.8.6 で修正済み（§36）|
| 攻略ペーパービュー屋 | ✅ v0.8.6 で実装済み（§37）|
| Lv99到達演出強化 | ✅ v0.8.5 で実装済み（§35）|
| BGM/SE | ✅ v0.8.4 で実装済み（§34）|
| 本格エンドロール（アニメーション付き） | テキスト版実装済み、アニメなし |
| 2周目要素・クリア後強化コンテンツ | 未実装 |
| 最強装備のイベント入手 | ✅ v0.8 で実装済み（§30） |
| 仲間フィールド追従・固有イベント | 未実装 |
| 横スクロールマップ（§5.5） | 将来大型改修（v0.9+）|
| 複数マップ・ダンジョン | 未実装 |
| 図鑑からUMA詳細ステータス確認 | ✅ v0.8.1 で実装済み（§31） |
| フィールドNPC会話システム | ✅ v0.8.2 で実装済み（§32） |
| 伝説装備追加・NPCヒント連動 | ✅ v0.8.3 で実装済み（§33） |
| BGM/SE・サウンド設定 | ✅ v0.8.4 で実装済み（§34） |
| セーブ座標 | 未実装（リロード時は村入口スタート）|

---

## 開発フロー（必ず守ること）

```
1. GAME_DESIGN.md に仕様を整理・追記
2. TODO.md に実装予定を登録
3. index.html / script.js を実装
4. CHANGELOG.md に変更を記録
5. git commit → git push origin main
```

### Mac の開発環境とバックアップ（2026-11-21 〜）

- 開発は Windows から **M2 Mac mini（VS Code）** に移った（v3.12・e29f054 で確認）。
- 自動テスト: `node tests/run.js`（v3.12 で 2960 件・Mac で約 94 秒）。
- Golden Audio: Mac では `CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node tools/synth-golden.js`（`tools/synth-golden.js` のいつもの場所は Windows の chrome.exe）。v3.12 で 36/36 OK。
- 研究ブランチ `daw-mvp-9a` は、このリポジトリとは別のフォルダー `../ug-research/` に戻してある（未コミットの研究ファイルもふくむ）。**push 禁止・main にはまぜない**。
- 公開のあとのバックアップは、このリポジトリの外の `../ug-tools/ug-backup.sh`（`selfcheck` → `create <世代名>` → `nas <世代名>`）。手順は DEVELOPMENT_CHECKLIST.md の「公開後のバックアップ」、戻し方は ug-tools の RESTORE.md。ug-tools はローカルだけの Git リポジトリで、push しない。
- NAS の世代の形は、**世代名**で分かれる（版の番号ではない。v3.12 には両方の形がある）:
  - `2026-11-20_v312-release` まで: Windows で作った世代（形は時期によってちがう。多くはバンドル 1 つと SHA256SUMS、研究の patch・untracked/・cubasis-untracked/。BACKUP-INFO.txt はない）
  - `2026-11-21_v312-release` から: Mac の形（main と研究のバンドル 2 つ・refs の一覧・BACKUP-INFO.txt・MANIFEST.txt・SHA256SUMS・ug-tools/）
- NAS のアドレス・手元の絶対パス・認証情報は、このリポジトリ（公開）に書かない。
- **公開（v3.13 〜）**: GitHub Pages への小刻みな公開に戻した（§348）。機能ごとに、テスト → 報告 → **ユーザーの承認** → main へ fast-forward → push → Pages を開いて確かめる。前の版の許可を次の版に使わない。戻すときは `git revert`（強制 push はしない）

---

## セーブデータ周りの注意

- localStorage キー: `"ultimateGorillaSaveV2"`
- 新しいフラグを追加する場合:
  1. `state.player` または `state` のトップレベルに初期値を追加
  2. `saveGame()` に保存処理を追加
  3. `loadGame()` に読み込み処理を追加（`!!data.newFlag` で古いセーブに対応）
  4. `newGame()` でリセットされることを確認

---

## スマホUI周りの注意

- 画面幅 480px 前後の縦長レイアウトを最優先
- `touch-action: manipulation` / `-webkit-user-select: none` で長押し抑制済み
- モーダルは `.modal` / `.modal-box` クラスを使う（既存のアニメーション付き）
- 新規ボタンは `.modal-btn` または `.shop-menu-btn` クラスを使う
- フォントサイズは `0.85em` 〜 `1em` 程度に抑える（スマホ縦画面で見やすく）

---

## デバッグメニューの使い方

`?debug=1` を URL に付けると設定画面（⚙️）にテスト用ボタンが追加表示される。
通常 URL では絶対にデバッグメニューを表示しないこと（`DEBUG_MODE` 定数で制御）。

```javascript
// script.js 冒頭
var DEBUG_MODE = window.location.search.indexOf("debug=1") >= 0;
```

---

## 次の推奨実装順

1. **v0.66〜v0.67 追加12本の実機プレイ確認・調整**（スワイプ感度・リバーシCPUの強さ・バナナディフェンスの難易度・プレイ中BGM切替）
2. **ゲームセンターの景品・メダル交換**（経済バランスに影響するため要判断）
3. **さらなるゲーム追加候補**: ソリティア、五目ならべ（対CPU）、ナンプレ、タイピング、ジャンプアクション 等（プロデューサー判断）
4. **ゲームセンターメニューの整理**（15本で縦に長いので、ジャンル別タブ等）

> v0.72（§153 メダル＆景品交換所）実装済み。実プレイでの獲得ペース（1回あたり約20枚の想定）と景品価格の調整が次の課題。
> v0.71（§152 和音モード）実装済み。
> v0.70（§151 GM音色・Web MIDI・MIDI書き出し強化）実装済み。実機（Windows Chrome + GS Wavetable Synth）での確認が次の課題。
> v0.69（§150 メロディくずし）実装済み。実機での音の確認（特にiOSの消音スイッチ・音量）が次の課題。
> v0.68（§149 ゲームセンター移設＋デバッグ敵と遭遇しないモード）実装済み。
> v0.67（§148 ゲーム6本追加＋プレイ中バトルBGM）実装済み。合計15本。捕獲条件/仲間能力変更なし。BGMは既存関数の呼び出しのみ。
> v0.66（§147 ゲーム6本追加）実装済み。合計9本。BGM/捕獲条件/仲間能力変更なし。
> v0.65（§146 ゲームセンター）実装済み。arcade.js 新規・3ゲーム・ハイスコア保存。BGM/捕獲条件/仲間能力変更なし。

> v0.64（§145 仲間わざ2種類目）実装済み。COMPANION_TECHNIQUE2_DATA 4人分、わざサブメニュー、習得演出、Lv50解放、status画面更新。デバッグ14本。

> v0.57.1（§138 仕様整合監査）実装済み。スターター4種分類A確認→ショップ廃止、ショップ専用4種追加（各60G）。getCompanionGearPurchaseStatus追加。lock・joined確認・報酬DOM除外・debug16本。BGM/捕獲条件変更なし。
> v0.57（§137 仲間装備商人販売）実装済み。renderMerchantMainに「仲間装備を買う」追加。
> v0.56.1（§136 実動作監査）実装済み。18項目全A（通常プレイ本体確認）。既存最終サイドストーリー=ST6「チンパンジーの聖域」。debug12本追加。本体・BGM・捕獲条件変更なし。
> v0.56（§135 最終サイドストーリー接続）実装済み。`isFinalCompanionSideStoryUnlocked()` / 解放通知 / 酒場+PaperView 5状態導線 / objective追加 / 旧セーブ修復 / デバッグ17本。BGM/捕獲条件/チンパンジー/報酬変更なし。
> v0.55（§134 PaperView番組拡張）実装済み。攻略ペーパービュー屋モーダルに「📖 仲間の物語」進捗セクション追加。4人×3話を✅/・/🔒でビジュアル表示。永続フラグ変更なし。
> v0.54（§133 仲間サイドストーリー第3話・全員完了演出）実装済み。演出モーダル「四つの灯り、その先へ」追加。通知キューch1→ch2→ch3統合。旧セーブ修復対応。BGM/捕獲条件/チンパンジー/第1話第2話演出変更なし。
> v0.47（§122 仲間サイドストーリー第3話）実装済み。4人×3話の12枚カード、デバッグ8ボタン対応。

> プレイヤーフィードバック (v0.25 時点): 「仲間をフィールドで後ろに並べたい」「仲間も戦闘に参加してほしい」

## v0.12.1 横スクロール全体仕様 (最新)

| ステージ | 名前 | サイズ | ボス | 報酬(最大) |
|---|---|---|---|---|
| 1 | はじまりの草原 | 40×3 | 中ボスゴリラ | 100G+パン |
| 2 | あやしい森 | 40×3 | ボスゴリラ | 150G+お弁当 |
| 3 | 古びた町はずれ | 40×5 | 魔王ゴリラ | 220G+ラーメン |
| 4 | ゴリラ山道 | 40×5 | 大魔王ゴリラ | 350G+ラーメン |

## v0.12.1 Hゲート位置テーブル

| ステージ | スタート側H | ゴール側H | ボス |
|---|---|---|---|
| 1 はじまりの草原 | (2,1) | (37,1) | b@(36,1) |
| 2 あやしい森     | (2,1) | (37,1) | b@(35,1) |
| 3 古びた町はずれ | (2,2) | (37,2) | b@(31,2) |
| 4 ゴリラ山道     | (2,2) | (37,2) | b@(33,2) |

## 横スクロールからの帰還仕様 (v0.12.1)

| 方法 | 場所 | 動作 |
|---|---|---|
| 🏠 スタート側Hゲート | 各ステージ x=2 | 確認モーダル → switchToNormalMap() |
| 🏠 ゴール側Hゲート | 各ステージ x=37 | 確認モーダル → switchToNormalMap() |
| ゴール画面 | 🏁 ゴールタイル x=38 | ゴールモーダルの「🏠 通常マップへ戻る」→ switchToNormalMap() |
| 戻り先 | 通常マップ(2,4) | 🌀ゲート(2,3)の1マス下。再接触ループ防止 |
| 進捗保持 | 宝箱・固定敵・ステージクリア | switchToNormalMap()は mapMode 変更のみ。進捗は一切変わらない |

## v0.11.3 での「今回は実装しない」リスト

- ステージ4本体
- 大魔王ゴリラ実装
- 低固定ダメージ技の実装
- 新BGM追加 / BGM制御の大改修
- 仲間フィールド追従
- 究極ゴリラ仕様変更
- 通常マップの削除

## v0.11.2 での「今回は実装しない」リスト

- ステージ4本体
- 大魔王ゴリラ実装
- 低固定ダメージ技の実装（はずかし固め等）→ GAME_DESIGN.md §52 にメモのみ
- 新BGM追加 / BGM制御の大改修
- 仲間フィールド追従
- 究極ゴリラ仕様変更
- 通常マップの削除

---

## 新セッション開始時に最初に伝える文言

`PROMPTS/START_NEW_SESSION.md` をコピーして貼り付けてください。
