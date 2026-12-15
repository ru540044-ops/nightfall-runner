# PROGRESS（セッション間の引き継ぎログ）

> 作業完了ごとに更新する（ルールは CLAUDE.md「記憶・コンテキスト維持」）。最新が上。
> セッション開始時に先頭部分が自動で読み込まれる。

## 現在の状況（Current State）
- フェーズ: 開発基盤セットアップ完了 / ゲーム本体は未着手
- 次にやること: ゲーム仕様の確定（GAME_DESIGN.md）→ 実装計画 → Three.js シーン雛形（index.html + src/）

## 完了タスク（Done）
- [2026-12-15] superpowers 導入（.claude/skills, SessionStart フック, CLAUDE.md ルール）
- [2026-12-15] 記憶ルール（PROGRESS / GAME_DESIGN）、Three.js 規約、three@0.187.0 / cannon-es@0.20.0 固定、vite@7.3.8
- [2026-12-15] ui-ux-pro-max スキル導入、UI スタイル基盤 `src/styles/`（tokens/base/hud/comms/controls/screens）、`preview/ui-preview.html`

## 未解決の課題・決定待ち（Open）
- ゲーム仕様・数値バランスが未確定（GAME_DESIGN.md の「要決定」を埋める）
- 物理エンジンは cannon-es を暫定採用（軽量・iOS 向け）。要件次第で再検討
- フォント（Oswald 等）の配信方法（現状はシステムフォントにフォールバック）

## 決定事項ログ（Decisions）
- 2026-12-15: 物理は cannon-es（WASM 不要・軽量）。three は exact pin。UI は素の CSS + CSS 変数（Tailwind は未導入）
