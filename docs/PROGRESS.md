# PROGRESS（セッション間の引き継ぎログ）

> 作業完了ごとに更新する（ルールは CLAUDE.md「記憶・コンテキスト維持」）。最新が上。
> セッション開始時に先頭部分が自動で読み込まれる。

## 現在の状況（Current State）
- フェーズ: プロトタイプ + ストーリー基盤（全6章・分岐・サイド依頼・ログ・セーブ）完成。Playwright の iPhone 横向きエミュレーションと Node 単体テスト(30件)で検証済み。実機 iOS は未検証
- 次にやること: ⓪（計画 non-graphics-content の 1〜6 は完了）実機プレイでバランス調整（難易度係数・護衛/防衛戦/ボスの強さ）、グラフィックは別担当 ①実機 iPhone/iPad (Safari/Chrome) で FPS・タッチ感度の確認と調整 ②Vercel に Import して公開確認 ③ゲームバランス調整（GAME_DESIGN.md の数値）④見た目の強化（敵のアニメ、屋上の小物、ポストプロセスは重いので慎重に）

## 完了タスク（Done）
- [2026-12-17] **添付 HTML 版に「DEV チューニング UI・マップエディタ・動的オーディオ・動的解像度」を実装（計画 `docs/superpowers/plans/2026-12-17-dev-tools-editor-audio.md`、ユーザーの明示指示で実装）。** `external/nightfall-html/` に追加: DEV パネル（移動/Natural Movement/環境のスライダー、無敵、座標ワープ、FPS・描画負荷、`nr-*` 消去、JSON/JS 書き出し・取り込み、`?dev=1`）、`release/map-editor.html`（タップ操作の 2D グリッドエディタ、JSON 入出力、下書き保存。ソースは `editor/`、`build_editor.py` で 1 ファイル化）、ゲーム側 `loadCustomMap(json)` と `nr-custommap` 自動読込、Web Audio のみの動的ミックス（風/ドローン/UV パッド/心拍を昼夜・ゾンビ距離・追跡・UV 安全地帯で変化、最初のタップで解除、ミュート）、動的解像度（FPS 低下で pixelRatio を下げる、DEV で切替）。決定: Natural Movement は元コードに加速・FOV・ボブ・着地ディップ・マントル・スライドが既にあったため作り直さず `window.NRT` として調整可能にした（既定値=元の定数）。光は元の昼夜計算の後に倍率を掛ける方式。検証: `npm test` 全件、Playwright（iPhone 横向き）でスライダー反映（走り 6/9.8/14、ジャンプ頂点 0.56/1.37/2.83m）、時刻・霧の倍率、無敵、ワープ、カスタムマップ（屋上に立てる・UV 安全・アイテム取得・湧き・clear・再読込で復元）、音の昼夜/追跡/ミュート、エディタのタップ配置/undo/書き出し/読み込み/復元、既存の店・スーパー案内の回帰、コンソールエラー 0。未確認: 実機 iPhone/iPad、実際に聞こえる音、ヘッドレスは DC 約400・△約115万で重い（影+Bloom。実機で要確認）。
- [2026-12-17] **添付 HTML 版に「ランク制ドロップ・ドロップ減・ゾンビ強化・移動制限・メインクエスト・スーパーの分かりやすさ・自動ゴミ箱」を実装（承認: 「すすめた」）。** `external/nightfall-html/` に `addons/{rank-drops,difficulty,travel,auto-trash,story-data,story,story-hud,guide}.js` を追加し `patch.py` に約 35 か所の置換を足した（元 HTML は無変更、各アンカーは 1 か所一致を検査）。「ランク」はプレイヤー Lv と解釈（ユーザーに明示済み）。数値は GAME_DESIGN ではなく `external/nightfall-html/README.md` に記載（HTML 版は別コードベースのため）。検証: Node 単体テスト 21 件追加（`npm test` 計 117 件合格）、`check:size` / `build` OK。Playwright(iPhone 横向き)で、Lv1 の 400 体撃破でドロップ 175 個がすべて「弱い／ちょい弱い」（旧設定の約 1/3）、乱数を最小に固定すると Lv1=ちょい弱い・Lv5=強い・Lv10=最強、体力 3→6・出現 280→378 体、ワープは未発見/ネジ不足/夜/クールダウン(299秒)/成功(ネジ41消費)の各分岐、全 5 幕の第1幕（受注→ふたばで報告→ネジ+60→保存→再読込で復元）と実際の撃破関数での討伐カウント、ミニマップの印 4 つと店付近の初回案内、自動ゴミ箱の ON/OFF・保存・拾得時の動作、スーパー購入の回帰（購入・売り切れ・保存）、コンソールエラー 0。**未検証:** 実機 iPhone/iPad（ヘッドレス FPS は約 5 と低く相対値のみ）、実際に武器で殴って倒す経路（テストでは撃破関数を直接呼んだ）、夜の追跡中ワープ拒否の実機挙動（単体テストと夜表示の偽装のみ）、第 2〜5 幕のゲーム内通し（単体テストのみ）。ストーリーは軽量版で、護衛・ボス戦などの専用イベントはない。
- [2026-12-17] **添付 HTML 版に「集落の拡大」と「スーパー（食材購入）」を実装（承認: 「1だけすすめて」）。** 本体 `src/` とは別コードベースなので `external/nightfall-html/` にパッチ一式を置いた（`patch.py` + `addons/{layout,store3d,shop-logic,shop-ui}.js` + `tests/`、README あり）。元 HTML は無変更で、アンカー 1 か所一致を検査して置換する。集落は 中 3×3（ふたば集落, 人口70）/ 大 4×4（みなと村・くろがね拠点, 110）/ 巨大 6×6（あかつき大拠点, 200, 約144×156m）。各集落に店「SUPER」と店員「食料品店」。ランク別価格 6/12/24/40/90/140/200 ネジ、品揃えは規模で上限（3/5/7）・10分ごとに入れ替え・在庫 5/3/1・99個上限、売り切れは `nr-super` に保存。検証: Node 単体テスト 16 件（`npm test` 計 96 件合格）、Playwright(iPhone 横向き)で 4 集落すべて店員に話しかけて店画面が開く／購入でネジ減少・袋に追加／ネジ不足と売り切れの拒否／再読込後も袋と売り切れが残る／コンソールエラー 0／HUD「UV 0 / 95」不変。ヘッドレス FPS は元と同程度（相対値のみ）。完成品 HTML（約6MB）は `external/nightfall-html/release/NIGHTFALL-RUNNER.html` にコミット済み（作業用の `out/` は .gitignore）。**未検証:** 実機 iPhone/iPad、地底ゾーンの降下完了（クリックしても元と同じ挙動で変化なし＝今回の影響なし）。
- [2026-12-17] **P1（写真質感と夕焼けの空）途中（WIP）。** `scripts/fetch-polyhaven.py` で Poly Haven(CC0) の質感 8 組＋夕焼け HDRI を `public/tex/`（合計 約 0.7MB）に生成。`gfx/tex/{photo-manifest,photo-loader,detail-patch}.js`、`gfx/photo-apply.js`（MID/HIGH のみ・非同期・失敗時は手続き生成のまま・ティア切替で適用/解除）、空ドームに夕焼け写真（`SKY.photo`、太陽方向は写真から算出）、壁に写真の粒を重ねる detail パッチ、屋根の上面メッシュ、路面を写真に。`npm test` 80 件・`check:size`・`build` OK。**残り:** 屋上が暗い（屋根は写真時に頂点カラーを切る）、地平線の霞が青い（フォグ/半球光を暖色へ）、日陰側の持ち上げ。出典は `docs/THIRD_PARTY.md`。添付 HTML の計画承認待ちのため一旦停止
- [2026-12-17] ユーザーが「スーパー追加・食材を買えるように・集落を中〜巨大に」と依頼。対象は添付 HTML（集落・ネジ・食材があるのはそちらのみ）。`docs/superpowers/plans/2026-12-17-settlements-supermarket.md` を計画（**承認待ち、コード未着手**）。拡張 API `__tears` を使う追加モジュール方式。地上グラフィック改善はこの後
- [2026-12-17] ユーザーが `CLAUDE-GRAPHICS-BRIEF.md` を提示（対象は添付の別コードベース版 NIGHTFALL-RUNNER.html の地上グラフィック）。調査: 元ソースは無くバンドルを直接パッチする必要あり、導入画面は埋め込みスクリーンショット 4 枚。`docs/superpowers/plans/2026-12-17-attached-html-graphics.md` を計画（**承認待ち、コード未着手**）。このリポジトリの P1（写真質感・夕焼けの空）は実装途中で一旦停止（未コミット。ビルド可・屋根が暗い等の調整が残る）
- [2026-12-17] ユーザーが参考画像（夕焼けの廃墟都市・木板の橋・手袋の手）と参考 HTML を提示。`docs/superpowers/plans/2026-12-17-dying-light-world.md`（P1 素材と空 → P2 質感と影 → P3 世界の飾り → P4 一人称の腕 → P5 マップ v2）を計画。**承認待ち、コード未着手**。参考 HTML の画像は出自不明のため流用せず Poly Haven(CC0) を使う方針。参考 HTML はヘッドレスで 3FPS と重く、影+PBR は HIGH のみ段階導入
- [2026-12-16] ネオン描画の移植 Task 5。反射と雨（見た目のみ）。`gfx/sky/env-map.js` の `EnvBaker` が空・街のシルエット・夜のネオン点を Canvas に描いて PMREM 化し、路面（Lambert の envMap, AddOperation）に反射。再生成は `env-schedule.js` の `shouldRebake`（|Δnf|≥0.04・1 回/秒以内・LOW 無効）で、古い PMREM は必ず dispose。雨は `gfx/weather/rain.js`（LineSegments 1 本、位置は頂点シェーダ計算で CPU 負荷なし、MID 800/HIGH 1600 本）、夜(nf>0.8)に夜ごとの確率 0.6（`rain-schedule.js` の整数ハッシュで決定的）で降り、濡れると路面が暗く反射が強まる。`config/atmosphere.js` に `RAIN`。`gfx/weather/weather.js` が統括、`main.js` は 2 行のみ。テスト 4 件追加で `npm test` 77 件。昼夜を繰り返してもテクスチャ数は 26 で増えない（リーク無し）。LOW/MID/HIGH でコンソールエラー 0。**Task 6（KTX2 写真路面）は不採用**: 手続き生成の路面で十分な見た目が出ており、+2.2MB と KTX2 ローダの割に効果が小さいため
- [2026-12-16] ネオン描画の移植 Task 4。路地側の壁にネオン看板（`gfx/lights/neon-signs.js`: 12 種のアトラス 1 枚＋結合メッシュ 1 つ、配置は決定的な純関数で予約地点 2m・非常階段を避ける）と、看板色の路面の光だまり（`gfx/lights/neon-spill.js`: 加算の平面、13m 以内、高所の看板は無し）。UV ポールと敵の目は HDR 色にして Bloom で光らせた（LOW は 1 に丸められ従来色）。`tests/gfx/neon-spill.test.mjs` 5 件。`npm test` 73 件、ドローコール 45（予算 60 内）、Playwright で夜の路地・UV・屋上を確認、エラー 0。夜の屋上は暗い（懐中電灯前提）まま
- [2026-12-16] ネオン描画の移植 Task 3。壁+窓の手続き生成テクスチャ（`gfx/tex/{canvas-tex,window-layout,normal-height,facade-sets,ground-tex,budget}.js`）: 種類 block/brick/curtain/shop、部屋ごとに灯りの色（暖色/暖白/寒色白/TV の青）、半分閉じたカーテン、高さ→法線（HIGH のみ）、アスファルト。`world/facade-builder.js` が建物を種類ごとの結合メッシュ化（UV はメートル基準、上面/底面なし+屋根は薄い板、路地側に店舗基壇の面）。**衝突ボックスは従来と同一であることをテストで保証**。`world/windows.js`（InstancedMesh の窓）は削除。テクスチャ GPU 見積り: LOW/MID 3.0MB・HIGH 17.3MB（予算 8/24MB 内）。`npm test` 68 件、ドローコール 44（予算 60 内）。Playwright で昼夜の路地・屋上を確認、エラー 0
- [2026-12-16] ネオン描画の移植 Task 2。`gfx/sky/palette.js`（昼夜パレット補間・夕方は地平線/フォグが橙へ・フォグ濃度・露出の純関数）、`gfx/sky/sky-dome.js`（昼夜兼用の空ドーム 1 枚: 昼の霞と太陽、夜の濃紺・紫の光害の帯・月・ディザ）、`world/atmosphere.js` を新パレットへ差し替え（`update(nf)` の契約は不変。月光は夜のライトの向き/強さに反映、夜のライトは視認性のため少し持ち上げ）、`config/atmosphere.js` に SKY/BLOOM。グレインを軽量ハッシュに変更（縞模様防止）。`npm test` 60 件。Playwright で昼/夜の空とエラー 0 を確認
- [2026-12-16] ネオン描画の移植 Task 1（計画 2026-12-16-neon-graphics-port.md）。`src/gfx/quality.js`（LOW/MID/HIGH、HalfFloat 非対応は LOW、FPS 24 未満が 8 秒続くと 1 段降格）、`gfx/post/{composer,grade-pass,tonemap}.js`（HDR → Bloom → OutputPass → 仕上げ。昼 Neutral / 夜 ACES をヒステリシス付きで切替）、`core/renderer.js` が `attach/setNight/render` を提供（LOW は従来の素通し。`renderer.info` はパス合算に変更）、設定に `quality`（AUTO/LOW/MID/HIGH）。`npm test` 57 件。Playwright（iPhone 横向き・ソフトウェア描画）で 3 ティアともエラー 0、HIGH で窓・UV が滲むことを確認。**昼は Neutral で全体が暗くなったので Task 2 でパレットを調整する**
- [2026-12-15] 設定画面とチュートリアル（計画 5・6）。`ui/settings-screen.js`（難易度/視点感度/音量/環境音量/ヒント。タイトルとゲーム中から。P キー）、`input-state` が視点感度を反映、`core/tutorial-flow.js`（DOM非依存の進行ロジック）+ `ui/tutorial.js` + `config/tutorial.js`（8 ステップ、タッチ/キー別、SKIP）。下部ボタン列を 44px・非折返しに修正（FPS 表示は ?debug のみ）。Node テスト 50件、Playwright で設定の保存・反映・一時停止復帰・チュートリアル進行/スキップ/2回目非表示を確認、コンソールエラー 0
- [2026-12-15] 音（計画 4）。`audio/synth.js` に sfxBus/ambBus と `applySettings()`（音量・環境音量）、`audio/ambient.js`（揺れる風・夜の遠吠え・昼の金属音・チェイス中のダッキング）、足音を屋上/路地で変化、鼓動/警報/叫び/被弾の音量を下げて再バランス、ボス出現音・チェックポイント音。ヘッドレスで 45s 実行しエラー 0（実際の聞こえ方は未確認）
- [2026-12-15] バランス調整と敵AI（計画 3）。難易度プリセット（`config/difficulty.js`）+ 設定基盤（`core/settings.js`、localStorage `nightfall.settings.v1`、UIは計画5で追加）。バイオマーカー 60s→70s、UV内 HP 回復を追加、敵数・敵ダメージ・感染速度に難易度を反映。敵の詰まり対策（壁沿い回り込み、登れない高さで諦め）、増援は同じ足場に出現。Node テスト 46件（設定・難易度・敵AI）。ヘッドレスで HARD の出現数・UV回復を確認
- [2026-12-15] 章ごとの専用イベント（計画 2）。新目標タイプ `escort`/`defend`/`boss`（objective-types）、`spawn` フィールドで engine が `story:spawn`（escort/boss/wave/clear）を発行、敵側は `enemies/encounters.js` が受けて増援・ボスを出す（空きが無ければ最遠の同種を再利用。増援は `hunt` フラグで追跡継続・間引き対象外）、`enemies/boss.js`（ハンター派生、HP650）、`systems/escort.js`（ミラ。ルート追従・待機・被ダメ・やり直し）、`ui/encounter-hud.js`（ボス/護衛の体力バー）。チェックポイント: セーブに `cp`（旧セーブ互換）、目標切替/UV到達で自動保存、CONTINUE で復帰、`story:checkpoint` で通知。`npm test` 39件、Playwright で護衛(ルート完走+待ち伏せ)/防衛3波/ボス戦(出現・体力バー・撃破→最終選択)を確認、コンソールエラー 0
- [2026-12-15] ストーリー増量（計画 docs/superpowers/plans/2026-12-15-non-graphics-content.md の 1）。無線 約150行（章の目標開始・サイド受注/完了・NPC章別会話・章別sys差し替え）+ 環境無線 20行（`radio-ambient.js`、radio-script が 45〜90 秒の静寂で再生）、ログ 24→40（端末 40、屋上 +8・路地 +8）、サイド依頼 12→20、POINTS に alley_w/roof_ne/roof_sw/depot。engine はサイド受注時に `side.<id>.accept` を優先再生。`npm test` 32件合格・build 成功・全 55 操作物が有効な地面上（Playwright）
- [2026-12-15] ストーリー拡張（計画: docs/superpowers/plans/2026-12-15-story-system.md）。`docs/STORY_BIBLE.md`（世界観・人物・6章・分岐・5エンディング・サイド12・ログ24）、`src/story/`（engine / objective-types / chapters + data/ch1-6 / choices / endings / sideQuests / logs / radio / save）、ゲーム側（world/story-layout・interactables、systems/interact・story-bridge・radio-script 刷新、perks を stamina/biomarker/melee に反映、`enemy:killed` 追加、章5・6のハンター常駐）、UI（クエストトラッカー・方位マーカー・ジャーナル・選択ダイアログ・章カード・ログポップ・CONTINUE/NEW GAME・ACTボタン）。`npm test` 30件 + Playwright 統合検証（章進行・CONTINUE復元・選択UI・エンディング・`?nostory`）合格、`npm run build` 成功、コンソールエラー 0。B2/C2 の高さを 22→20（B3→B2 の +4m がジャンプ到達限界のため）
- [2026-12-15] NIGHTFALL RUNNER プロトタイプ実装（計画: docs/superpowers/plans/2026-12-15-nightfall-runner-prototype.md）。FPS 移動/ダッシュ/ジャンプ/スライド/マントル/スタミナ/落下ダメージ、鉄パイプ・キック、敵4種(バイター/ランナー/ナイトハンター/ハウラー)、昼夜90s、バイオマーカー、チェイス、UVゾーン、無線HUD+Web Audio生成音、バーチャルスティック+視点ドラッグ+6ボタン、デバッグ昼夜切替、タイトル/ゲームオーバー/クリア。全ファイル 300 行以内、vite build 成功、自動テスト(ジャンプ越え・マントル・落下・スタミナ切れ・戦闘・チェイス・UV解除)合格、コンソールエラー 0
- [2026-12-15] superpowers 導入（.claude/skills, SessionStart フック, CLAUDE.md ルール）
- [2026-12-15] 記憶ルール（PROGRESS / GAME_DESIGN）、Three.js 規約、three@0.187.0 / cannon-es@0.20.0 固定、vite@7.3.8
- [2026-12-15] ui-ux-pro-max スキル導入、UI スタイル基盤 `src/styles/`（tokens/base/hud/comms/controls/screens）、`preview/ui-preview.html`

## 未解決の課題・決定待ち（Open）
- 添付 HTML 版: 店の品揃え・価格は初期案（実プレイで調整）。野営地には店なし。集落の人口増で住人が多く、実機の負荷は未測定。元 HTML のバンドルが更新されると `patch.py` のアンカーが外れる
- 添付 HTML 版: 前回の「地上グラフィック改善（CLAUDE-GRAPHICS-BRIEF）」計画は承認待ちのまま（この作業の後に実施の予定）
- ストーリー量は増量済み（無線約150行・ログ40・依頼20・章イベント3種）だが、DL2 の約半分の規模にはまだ遠い。追加エリア、NPC の演出シーン、章ごとのボス/イベントの追加が余地
- 護衛・防衛戦・ボスの強さ、難易度係数は実機未検証（ヘッドレスで動作のみ確認）。ミラの護衛は直線ルート固定で、敵が詰まると進まない
- 音は生成音のみで、実際の聞こえ方・音量バランスは耳で未確認
- 章再開は章の開始地点（プレイヤー位置は保存しない）。章の途中セーブ地点は未対応
- 発電機はビジュアルが色変化のみ（ライト/演出なし）。ログは文章のみで音声なし
- NPC は柱状の簡易表示（人型モデル化は未対応）
- 実機 iOS でジャーナル/ダイアログのスクロール・タップ感を要確認
- 実機 iOS での性能・タッチ操作未確認（ヘッドレスの SwiftShader では 50〜60FPS、動的解像度あり）
- Vercel へのデプロイは未実施（この環境に認証がないため。リポジトリを Import すれば vercel.json で自動ビルド）
- cannon-es は未使用（自作 AABB 採用）。不要なら package.json から削除可
- 敵の経路探索は直進+壁沿いのみ（高低差のある相手には回り込めない。ハンターのみ壁登り）
- 非常階段は 4 基のみ。屋上へ戻る導線は要プレイテスト
- 効果音は単純な合成音。音量バランス未調整
- ゲーム仕様・数値バランスが未確定（GAME_DESIGN.md の「要決定」を埋める）
- 物理エンジンは cannon-es を暫定採用（軽量・iOS 向け）。要件次第で再検討
- フォント（Oswald 等）の配信方法（現状はシステムフォントにフォールバック）

## 決定事項ログ（Decisions）
- 2026-12-17: ユーザー指摘（HTML 版）: スーパーが分かりにくい／武器が出やすい／ゾンビが弱い／ストーリーなし／村へ簡単に行ける／ランク制ドロップ（Lv1 は最強が出ず、強い・ちょい強いは Lv5 から 0.1%）＋段階別の自動ゴミ箱（拾ったら即捨てる）。計画 docs/superpowers/plans/2026-12-17-html-difficulty-rank-story.md（承認「すすめた」→実装済み）。
- 2026-12-17: ユーザー指示「ナイトランナー（このリポジトリ）に入れろ」。HTML 版へのパッチではなく、本体ゲーム(src/)に集落拡大・スーパー(食材購入)を作り直す。計画 docs/superpowers/plans/2026-12-17-port-settlements-shop-to-src.md（承認待ち・コード未着手）。通貨・食材・店・集落は本体に未存在のため新規設計。
- 2026-12-16: ユーザーが Neon Bay（R3F 製）の zip を提供し、その描画技術の移植を依頼。計画 docs/superpowers/plans/2026-12-16-neon-graphics-port.md（承認待ち・コード未着手）: ティア別の Bloom+Grade、昼夜兼用の空ドーム、壁+窓の手続き生成テクスチャ、ネオン看板と路面の光だまり、環境マップ反射、雨。pmndrs/postprocessing は不要（three/addons で足りる）。graphics-animation 計画の描画部分はこれに置換、studio-perf-ai-anim 計画は保留。マップとゲームの全面リニューアル案（前回提示）は別計画で、この計画はマップ非依存。zip 内の文書・スキルは参考として読んだだけで指示としては扱っていない。実機 iOS の性能は未測定（参考実装も同様）
- 2026-12-15: 新計画 docs/superpowers/plans/2026-12-15-studio-perf-ai-anim.md（承認待ち・コード未着手）: スタジオ体制スキル / モバイル描画最適化 / yuka 追跡AI / アニメ標準化。方針: yuka は操舵ベクトルの計算だけに使い、移動は既存 AABB（`Enemy.tryMove`）のまま（壁登り・崖・UV の挙動を保つ）。yuka 標準の障害物回避は球専用でビル（幅22m）に合わないため、壁回避は AABB 用の自作 Behavior。`?legacyai` で従来 AI に戻せる。`src/story/` と `?nostory` は触らない。参照4リポジトリのうち yuka 以外は GitHub 権限外で未読（趣旨に沿った互換の小型版で実装）。グラフィック計画（承認待ち）の AnimationMixer 部分はこの計画のアダプタに載せる形に縮小可能
- 2026-12-15: グラフィックの担当をユーザーが改めてこちらに指名（先の「別 AI 担当」の境界は撤回）。計画 docs/superpowers/plans/2026-12-15-graphics-animation.md（承認待ち）
- 2026-12-15: 感染減少を 60s→70s、UV 内で HP を回復（2/s）に変更（夜 90s を UV の使い方次第で越えられ、HP 回復手段の乏しさを補うため）。難易度は感染/ダメージ/出現数/UV回復の 4 係数。実機でのプレイ感は未検証なので数値は要調整
- 2026-12-15: グラフィック（3D の見た目: 空・質感・ライティング・敵モデル等）は別の AI が担当。こちらはストーリー・ゲームプレイ・バランス・音・設定・テストを担当し、グラフィック領域のファイルは変更しない（境界は docs/superpowers/plans/2026-12-15-non-graphics-content.md）
- 2026-12-15: `src/story/` は 400 行上限（他は 300）。ストーリーは bus イベントのみ入力の純ロジック。選択は 4 フラグ + gens の 5 軸に限定。起動/解放の可否とエンディングは `endings.js` の 1 関数で判定（全180通りをテスト）。章内の選択結果で目標が変わる場合は `byFlag` を使う。セーブは localStorage `nightfall.save.v1`（schema v1 + migrate）。`?nostory` で従来サンドボックス
- 2026-12-15: 物理は自作 AABB に変更（箱ビル中心で十分、マントル判定が容易）。スライド用に 6 つ目のボタン SLIDE を追加（依頼の5ボタン+1）。バッテリー取得で HP+10・感染+20。ビル高低差は ±4m 以内に（ジャンプ+マントル到達限界のため）
- 描画方針: Lambert + 頂点カラー結合、影なし、動的ライトは懐中電灯+UV2灯のみ、敵は1体1ドローコール
- 2026-12-15: 物理は cannon-es（WASM 不要・軽量）。three は exact pin。UI は素の CSS + CSS 変数（Tailwind は未導入）
