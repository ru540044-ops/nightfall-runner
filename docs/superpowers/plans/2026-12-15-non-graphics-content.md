# 計画: グラフィック以外のコンテンツ強化（承認待ち）

## 前提・境界
- グラフィック（3D の見た目）は別の AI（ChatGPT 側）が担当する。こちらは触らない。
- **グラフィック担当の領域（変更しない）**: `src/world/atmosphere.js` / `solid-builder.js` / `windows.js` / `build-world.js` の見た目部分 / `src/core/renderer.js` / `src/enemies/` のモデル生成（geometry・material）/ `src/player/flashlight.js` の見た目 / `src/styles/` の見た目調整。
- **こちらの担当**: ストーリー量・ゲームプレイ・バランス・敵 AI・音・設定/操作感・テスト・ドキュメント。
- 衝突回避: 双方が同一ファイルを触る場合は事前に PROGRESS.md に記録。グラフィック担当は別ブランチ推奨（同一ブランチなら push 前に `git pull --rebase` でなく merge）。

## 提案する作業（優先順。承認後に 1 つずつ着手）
1. **ストーリー増量（データ追加のみ）**: 無線台詞 約60→150 行、ログ 24→40、サイド依頼 12→20、NPC 会話。`src/story/` のデータと `docs/STORY_BIBLE.md`、`npm test` のデータ整合で担保。
2. **章ごとの専用イベント**: 護衛（ミラ）、防衛戦（第5章の波）、ボス級ナイトハンター 1 体、章途中のチェックポイント保存。
3. **ゲームバランス調整**: GAME_DESIGN.md の数値を見直し（難易度、感染減少、敵数）。敵の詰まり（高低差で回り込めない）の改善。
4. **音**: 環境音（風・遠吠え）、足音、鼓動・警報の音量バランス（Web Audio 生成のまま）。
5. **設定画面**: 感度・音量・ライト自動点灯などをタイトル/ポーズから変更、localStorage 保存。
6. **チュートリアル**: 初回のみ操作ヒント（タッチ/キーボード別）。

## 各作業の共通ルール
- 1 ファイル 300 行（`src/story/` は 400）、新規モジュール優先、既存変更は最小。
- 完了ごとに `npm test` / `npm run check:size` / `npm run build` と Playwright で検証、PROGRESS.md / GAME_DESIGN.md を更新。
- iOS: タッチ前提、44px、軽量（毎フレーム生成禁止）。

## 検証
- Node 単体テスト、Playwright（iPhone 横向き）で挙動確認。実機 iOS は未検証のまま報告する。
