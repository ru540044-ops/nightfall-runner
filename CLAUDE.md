# nightfall-runner — Claude Code ガイド

開発フローは [obra/superpowers](https://github.com/obra/superpowers)（MIT）を `.claude/skills/` に導入して運用する。
セッション開始時に `.claude/hooks/session-start.sh` が `using-superpowers` を自動注入する（`.claude/settings.json`）。

## 開発フロー（superpowers）
関連スキルがある場合は **必ず Skill ツールで先に起動**する（1%でも該当しうるなら起動）。

| 場面 | スキル |
|---|---|
| 機能追加・仕様検討 | `brainstorming` → `writing-plans` |
| 計画の実行 | `executing-plans` / `subagent-driven-development` |
| 実装 | `test-driven-development` |
| バグ調査 | `systematic-debugging` |
| 完了前 | `verification-before-completion` → `requesting-code-review` |
| ブランチ完了 | `finishing-a-development-branch` |

優先順位: この CLAUDE.md ＞ スキル ＞ デフォルト動作。

## 絶対ルール

### 1. 計画（Plan）なしでコードを書かない
- 機能追加・修正・リファクタの前に、必ず実装計画をユーザーに提示してからコードを書く。
- 計画には「変更/新規ファイル一覧」「各ファイルの責務」「影響範囲（既存機能への影響）」「検証方法」「iOS 対応上の注意」を含める。
- 小さな修正でも、短い計画（数行）を先に出す。計画は `docs/superpowers/plans/YYYY-MM-DD-<topic>.md` に保存する。
- ユーザーの承認（または明示的な「進めて」）を得てから実装に入る。

### 2. ファイル分割を徹底し、デグレを防ぐ
- 1ファイル 1責務。目安: **1ファイル 300行以内**（超えそうなら実装前に分割を計画に含める）。
- 例: 入力処理 / 描画 / ゲーム状態 / 物理・衝突 / 音 / UI / 設定 を別ファイルに分ける。巨大な単一ファイル（index.html に全部入り等）は作らない。
- 既存ファイルへの追記より、新規モジュール作成を優先する。既存ファイルを変更する場合は変更範囲を最小に保つ。
- 変更前に既存の挙動を把握し、変更後は既存機能が壊れていないか確認する（テスト、または手動確認手順を明記）。
- 関係ない箇所の「ついでの整形・リネーム」はしない。

### 3. iPhone / iPad（Safari / Chrome）のタッチ操作と軽量描画を最優先
- 入力は Pointer Events / Touch Events を使い、マウス前提にしない。`touch-action: none`（ゲーム面）、`user-select: none`、`-webkit-touch-callout: none`、ダブルタップ拡大/スクロールバウンスの抑止を行う。
- タップ領域は最低 44×44pt。片手親指で届く位置にコントロールを置く。ホバー依存の UI は禁止。
- viewport は `viewport-fit=cover`、`env(safe-area-inset-*)` を考慮。`100vh` ではなく `100dvh` / `visualViewport` を使う。向き変更・リサイズに対応する。
- 描画は `requestAnimationFrame` ＋ delta time。Canvas は DPR を最大 2 に制限、毎フレームのオブジェクト生成（GC）を避け、オブジェクトプール、オフスクリーンキャンバスの事前描画、`will-change`/`transform` によるレイヤー活用を使う。重い `shadowBlur`/`filter`、大きな再描画は避ける。
- iOS の音声は初回ユーザー操作後に AudioContext を resume する。ライブラリ追加は最小限・軽量なものに限る。
- 実機相当の確認には Playwright の iPhone/iPad エミュレーションを使い、タッチ操作・FPS を確認する。

## 記憶・コンテキスト維持（claude-mem 相当 / ファイルベース）
外部デーモン（claude-mem の worker 等）は Web 版で動かないため使わず、リポジトリ内の文書で代替する。
- `docs/PROGRESS.md`: 現在の状況・完了タスク・未解決課題・決定事項。
- `docs/GAME_DESIGN.md`: ゲーム仕様・数値バランスの正本。
- セッション開始時（フックで先頭を自動注入）に両方を読み、仕様を前提にして作業する。
- **作業完了ごと（コミット前）に必ず更新する**: 完了タスク追記、「次にやること」更新、未解決課題の追加/解消、仕様・数値を変えたら GAME_DESIGN.md も同時に更新（理由を PROGRESS.md の決定事項に記録）。更新なしで完了報告しない。
- 仕様と実装が食い違ったら、勝手に直さずユーザーに確認する。

## Three.js / 物理エンジン規約（Context7 相当）
- バージョン固定: `three@0.187.0`, `cannon-es@0.20.0`（exact pin、無断で更新しない）。詳細と非推奨 API 一覧は **`docs/THREEJS_RULES.md`**（コード作成前に必ず読む）。
- API に確信がなければ推測せず `node_modules/three/src` を grep して確認する。`Clock`/`Geometry`/`outputEncoding`/`useLegacyLights` などの非推奨・削除 API は使用禁止。
- `WebGLRenderer` + `setAnimationLoop` + `Timer`、DPR 上限 2、`dispose()` 徹底、毎フレーム生成禁止。
- 描画の追加は `src/gfx/` に新規モジュールで置き、予算（ドローコール ≤60・三角形 ≤60k・テクスチャ MID ≤8MB/HIGH ≤24MB）を守る。LOW は従来の素通し描画のまま壊さない。
- 依存を追加・更新したら `npm install` で lock を更新し、`npm audit` を確認する。

## UI/UX 規約（ui-ux-pro-max 取り込み）
- UI を作る・変える前に `ui-ux-pro-max` スキルを使い、`.claude/skills/ui-ux-pro-max/references/pro-rules.md` の項目を満たす（アクセシビリティ、44px タップ、コントラスト 4.5:1、reduced-motion 等）。
- スタイル基盤は `src/styles/`（`tokens.css` が色・余白・フォントの唯一の定義元。生の色値をコンポーネントに書かない）。HUD=`hud.css`、無線=`comms.css`、仮想操作=`controls.css`、タイトル/メニュー=`screens.css`。
- 方向性: 暗い背景＋警告色（赤=HP, 黄=スタミナ, 緑/橙/赤=バイオマーカー, 青=無線）、斜め切り欠き・大文字の condensed フォントで Dying Light 系の緊迫感。アニメは `transform`/`opacity` のみ。`backdrop-filter`/重い `filter` は不使用。
- 見た目確認: `npm run build && npx vite preview` を起動し `/?debug` を開く（`window.__nr` で状態を操作可能）。Playwright の iPhone 横向きエミュレーション（viewport 844x390, hasTouch, `--use-angle=swiftshader`）でスクリーンショットと挙動を検証する。
- Python の検索ツール（`.claude/skills/ui-ux-pro-max/scripts/search.py`）は使える場合のみ利用。動かなければスキップして上記規約で進める。

## コード構成（src/）
`story/`=章・選択・サイド依頼・ログ・セーブ（DOM/three 非依存の純ロジック、1ファイル400行まで）/ `main.js`=配線のみ / `config/`=数値の定義元 / `core/`=renderer・loop・events・state / `input/`=タッチ・キーボード / `world/`=ビル・衝突(AABB)・UVゾーン・大気 / `player/`=移動・マントル・スタミナ・近接 / `enemies/`=敵4種+スポナー / `systems/`=昼夜・バイオマーカー・チェイス・無線台本 / `audio/`=Web Audio 生成音 / `ui/`=HUD・無線・画面・設定・チュートリアル。`core/settings.js`=ユーザー設定（localStorage `nightfall.settings.v1`、難易度は `config/difficulty.js`）。モジュール間は `core/events.js` の bus で通信する。`gfx/`=描画品質ティア（LOW/MID/HIGH）・ポスト処理（Bloom 等）・空/天候・手続き生成テクスチャ・ネオン光（予算は `docs/THREEJS_RULES.md`）。物理は自作 AABB（cannon-es は未使用）。デプロイは Vercel（`vercel.json`、Vite ビルド → dist）。

## 新しいゲーム FREE WORLD（openworld/）
ゾンビなしの、日本とアメリカのオープンワールド。`src/`（旧試作）とも `external/nightfall-html/`（ゾンビのゲーム）とも別で、互いに触らない。
- `core/`=起動・時計・入力・保存（`ow-save-v1`、項目は足すだけ）/ `world/`=街・家・店・空港の形（DOM/three 非依存の純ロジック。`world/jp`・`world/us`・`world/home`・`world/shop`・`world/corner`・`world/air`・`world/civic`（公共の建物と道ばたの物））/ `render/`=描画 / `play/`=遊び（店・仕事・警察・飛行機・強盗（新しい種類は `play/raids/`。表は `table.js`）・けんか・ヤンキー・生配信・ほかの配信者を見る `watch*.js`。決まりは `*-rules.js`。コメントの文は `live-lines*.js` に足すだけ）/ `market/`=株 / `admin/`=管理者（階級はサーバーの返事だけで決める。コマンドは `commands.js` の表に足す）/ `sns/`=SNS の中身（文は `lines-*.js` に足すだけ） / `audio/`=生成音 / `ui/`=画面。
- 室内は全部 `play/room.js` + `world/home/build.js` の `buildRoom(間取り, 色, 位置, id)`。店を足す = 間取り（純データ）を 1 つ書く。会社名・ロゴ・柄は架空だけ。
- 計算は「まっすぐで平らなマス目」の座標で行い、描く時だけ `world/bend.js` の `BEND.to` / `BEND.yaw` で、曲がりと坂を付ける。カメラは `render/lens.js` の `setLens` で置く。日本の外側（約 10 km 四方）の街区・道の網・高速は `world/jp/wide.js` が決め、`world/jp/outer.js` が建物に振り分ける。アメリカの外側は `world/us/wide.js` が決め、`world/us/build.js` が振り分ける。
- 本物の大きさの東京・ニューヨークは `world/real/`（データは `release/city/`、作る道具は `openworld/tools/city/`。手で直さず、道具で作り直す）。国の決まり（お金・右左・言葉）は `land.base`、場所の表は `land.id` で引く。道・歩道は `land.kind(x, z)` で調べる。マス目の道 `land.roads` は空なので `land.real` で分け、道のつながりは `land.streets`（`net` 読む・`flow` 車・`foot` 人・`way` 道さがし・`pilot` 自動運転・`poles` 信号。読み終わるまで null）、線路は `land.railway` + `life/rail-line.js` を使う。東京タワーなどの目印は `world/real/marks/`（形は `kit.js` の道具で組み、場所・向き・近い距離・どける建物・当たり判定は `list.js` / 橋は `span-list.js` の表に 1 行足す。描くのは `render/landmarks.js`）。店・遊び場・公共の建物・家・充電器・空港行きの乗り場の場所は `sites.js`（`openworld/tools/city/sites-want.mjs` に緯度経度を足して `node openworld/tools/city/sites.mjs` で作る）、入口は `doors.js`、店構えは `marks/fronts.js`。建物の見た目は `styles.js`（色・窓・飾りの表）・`crown.js`（段々・軒）・`roof.js`（屋上の物）・`dice.js`（場所で決まる乱数）、近くの壁の出っぱり（窓の台・室外機・外階段）= `trim.js`（看板の裏は `cover.js` で除く）+ `render/trims.js`、1 階の店の看板と中 = `shopfront.js` + `render/facade-shop.js`・`render/shop-boards.js`、夜の壁の光 = `render/facade-night.js`、遠くの道の車 = `far-cars.js` + `render/far-cars.js`、絵は `render/facade.js`（近く）・`facade-far.js`（近くと遠くの箱で共通）・`roof-map.js`、街全体の長い影は `world/shade.js` + `render/city-shade.js`。駅は、ホームと入口の場所 = `platform-list.js`・`gate-list.js`（`node openworld/tools/city/platforms.mjs` が書く。手で直さない）、床の計算 = `platform.js`、形 = `platform-parts.js`・`gate.js`、止まる駅の決まり = `rail-stops.js`、改札の部屋 = `world/station/`、遊び = `play/rail/`（`station.js` まとめ・`accident*.js` 転落と事故・`voice.js` 案内の文）、待つ人 = `life/platform-crowd.js`、看板の文字 = `render/station-boards.js`。飛行機の便は `core/routes.js`。データの出典（ODbL・PLATEAU）の表示を消さない。
- `npm run ow:dev` で開発、`npm run ow:build` で `external/nightfall-html/release/world/` に出力（コミットする）。テスト = `tests/openworld/`。

## 将軍ゲーム「天下布武」（shogun/）
ほかのゲームとは互いに触らない。`core/`=数値・乱数・保存 / `world/`・`play/`=地図・地面の高さ・道さがし・敵の陣と遊びの計算（DOM/three 非依存）/ `render/`・`input/`・`ui/`・`audio/`。仕様は `docs/GAME_DESIGN.md`。`npm run sg:dev` で開発、`npm run sg:build` で `external/nightfall-html/release/shogun/` に出力（コミットする）。テスト = `tests/shogun/`。
- 建物の形は `render/kit.js` の `Shape` で組み、1 種 = 1 回の描画（`buildings.js`）。質感は 1 つの束（`shogun/public/layers.webp`、番号は `kit.js` の `L`）。素材は手で直さず `shogun/tools/` で作り直す。
- 遊びの計算は部隊ごと。兵 1 人ずつの位置・歩き・倒れ方は `render/crowd.js` だけが持つ。
- 見た目と遊びの確認は、敵を手で呼び出さず**始めからの流れ**でも必ず見る。

## ストーリー（docs/STORY_BIBLE.md が正本）
- 全6章・選択分岐・サイド依頼・環境ログ・5 エンディングはデータ駆動。**章を足す**=`src/story/data/chN.js` + `chapters.js` に 1 行。**セリフ**=`story/radio.js`、**ログ**=`story/logs.js` + `world/story-layout.js` の `TERMINALS`、**サイド依頼**=`story/sideQuests.js`、**分岐/結末**=`choices.js` / `endings.js`。
- ストーリー層は bus イベント（pickup / enemy:killed / safe:enter / phase / interact / log:found）だけを入力にする。ゲーム内部を直接触らない。`systems/story-bridge.js` が支援(perks)・報酬・復元を世界へ反映する。
- 護衛・防衛戦・ボスは目標の `spawn` / 新目標タイプ（`escort`/`defend`/`boss`）で表現し、出現は bus `story:spawn` 経由（`enemies/encounters.js` / `systems/escort.js`）。章途中のチェックポイントは `engine.setCheckpoint`（セーブの `cp`）。
- 変更したら `npm test`（Node 単体テスト: 章進行・分岐・エンディング全180通り・セーブ往復・データ整合）を必ず実行する。セーブは localStorage `nightfall.save.v1`（スキーマ変更時は `save.js` の MIGRATIONS を追加）。
- `?nostory` を付けるとストーリー無効の従来サンドボックスで起動できる（回帰確認用）。

## 作業規約
- 開発ブランチ: `claude/superpowers-dev-workflow-gl03a0`。ユーザーの明示依頼なしに PR は作らない。
- ファイルサイズ検査: `npm run check:size`（src/ 配下 300 行超、`src/story/` は 400 行超でエラー）と `npm test` を完了前に実行する。
- 完了報告の前に検証を実行し、結果を事実のまま報告する。
