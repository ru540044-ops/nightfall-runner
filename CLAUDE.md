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

## 作業規約
- 開発ブランチ: `claude/superpowers-dev-workflow-gl03a0`。ユーザーの明示依頼なしに PR は作らない。
- 完了報告の前に検証を実行し、結果を事実のまま報告する。
