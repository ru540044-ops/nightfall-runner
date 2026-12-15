# PROGRESS（セッション間の引き継ぎログ）

> 作業完了ごとに更新する（ルールは CLAUDE.md「記憶・コンテキスト維持」）。最新が上。
> セッション開始時に先頭部分が自動で読み込まれる。

## 現在の状況（Current State）
- フェーズ: プレイアブルなプロトタイプ完成（Playwright の iPhone 横向きエミュレーションで検証済み）。実機 iOS は未検証
- 次にやること: ①実機 iPhone/iPad (Safari/Chrome) で FPS・タッチ感度の確認と調整 ②Vercel に Import して公開確認 ③ゲームバランス調整（GAME_DESIGN.md の数値）④見た目の強化（敵のアニメ、屋上の小物、ポストプロセスは重いので慎重に）

## 完了タスク（Done）
- [2026-12-15] NIGHTFALL RUNNER プロトタイプ実装（計画: docs/superpowers/plans/2026-12-15-nightfall-runner-prototype.md）。FPS 移動/ダッシュ/ジャンプ/スライド/マントル/スタミナ/落下ダメージ、鉄パイプ・キック、敵4種(バイター/ランナー/ナイトハンター/ハウラー)、昼夜90s、バイオマーカー、チェイス、UVゾーン、無線HUD+Web Audio生成音、バーチャルスティック+視点ドラッグ+6ボタン、デバッグ昼夜切替、タイトル/ゲームオーバー/クリア。全ファイル 300 行以内、vite build 成功、自動テスト(ジャンプ越え・マントル・落下・スタミナ切れ・戦闘・チェイス・UV解除)合格、コンソールエラー 0
- [2026-12-15] superpowers 導入（.claude/skills, SessionStart フック, CLAUDE.md ルール）
- [2026-12-15] 記憶ルール（PROGRESS / GAME_DESIGN）、Three.js 規約、three@0.187.0 / cannon-es@0.20.0 固定、vite@7.3.8
- [2026-12-15] ui-ux-pro-max スキル導入、UI スタイル基盤 `src/styles/`（tokens/base/hud/comms/controls/screens）、`preview/ui-preview.html`

## 未解決の課題・決定待ち（Open）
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
- 2026-12-15: 物理は自作 AABB に変更（箱ビル中心で十分、マントル判定が容易）。スライド用に 6 つ目のボタン SLIDE を追加（依頼の5ボタン+1）。バッテリー取得で HP+10・感染+20。ビル高低差は ±4m 以内に（ジャンプ+マントル到達限界のため）
- 描画方針: Lambert + 頂点カラー結合、影なし、動的ライトは懐中電灯+UV2灯のみ、敵は1体1ドローコール
- 2026-12-15: 物理は cannon-es（WASM 不要・軽量）。three は exact pin。UI は素の CSS + CSS 変数（Tailwind は未導入）
