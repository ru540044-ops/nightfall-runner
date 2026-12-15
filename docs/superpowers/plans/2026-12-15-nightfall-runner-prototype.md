# NIGHTFALL RUNNER プロトタイプ 実装計画（承認待ち）

## 方針
- FPS・基本ジオメトリのみ・外部モデル/テクスチャなし。three@0.187.0 / vite@7.3.8 / Web Audio 生成音。
- **物理は自作 AABB キネマティック**（cannon-es は今回使わない。理由: 箱ビル中心で十分、軽量、マントル判定が書きやすい。cannon-es は package.json に残し、不要なら後で削除）。
- 全ファイル 300 行以内・1責務。モジュール間は `core/events.js`（pub/sub）で疎結合。数値は `config/` に集約し GAME_DESIGN.md と一致させる。

## ファイル構成
```
index.html / vite.config.js / vercel.json
src/main.js                      起動・配線のみ
src/config/  player.js enemies.js world.js daynight.js   ← 数値の唯一の定義元
src/core/    renderer.js loop.js(Timer, dtクランプ) events.js state.js
src/input/   input-state.js touch-stick.js look-drag.js keyboard-mouse.js
src/world/   build-world.js layout.js(ビル配置データ) materials.js collision.js(AABB) pickups.js safezones.js
src/player/  controller.js movement.js mantle.js stamina.js health.js flashlight.js melee.js
src/enemies/ base.js biter.js runner.js night-hunter.js howler.js senses.js spawner.js pool.js
src/systems/ daynight.js biomarker.js chase.js radio-script.js
src/audio/   synth.js sfx.js
src/ui/      hud.js comms.js controls.js debug-panel.js screens.js
src/styles/  （既存）+ debug.css
```

## 主要仕様（初期値・GAME_DESIGN.md に記録しプレイテストで調整）
**ワールド**: 屋上高さ違いのビル 8〜10 棟（高さ 12〜30m、隙間 3〜6m、足場=室外機/コンテナ/配管）。地面は暗い路地。屋上間は走り幅跳びで届く距離にする。物資（バッテリー）は屋上に配置。
**移動**: 歩 4 / ダッシュ 7 m/s、ジャンプ初速で約 1.2m 高 / 水平 5〜6m、スライド（しゃがみ、0.8s、低天井通過）。
**マントル**: 前方レイで縁検出（胸〜頭高に壁、上に足場あり）→ 0.5s で補間して登る。スタミナ消費。
**スタミナ** 100: ダッシュ 15/s、ジャンプ 12、マントル 20、攻撃 10、キック 15。回復 20/s（消費後 1s 停止）。0 でジャンプ飛距離 ×0.6・ダッシュ不可。
**落下ダメージ**: 落下速度が閾値超で線形増、約 10m 超で大ダメージ、約 20m で致死。
**戦闘**: 鉄パイプ（前方扇状ヒット判定、スイング 0.45s）、キック（ノックバック大・短い硬直）。武器モデルは Box で作る簡易ビューモデル。
**敵**（Box+Sphere の簡易人型、同時最大 ~12、プール再利用）:
| 種 | 速度 | 挙動 |
|---|---|---|
| バイター | 1.5→2.5 | 昼は徘徊、視界(扇形+距離)で追尾 |
| ランナー | 6.5 | 音(ダッシュ/攻撃)半径 or 視界で反応、全力追跡 |
| ナイトハンター | 8 | 夜のみ。チェイス Lv で出現、段差(1.5m)をよじ登り、執拗に追跡 |
| ハウラー | 0 | 夜に屋上/路地に静止・徘徊。視界に入ると叫び→チェイス Lv 上昇 |
**昼夜**: 昼 90s / 夜 90s。空色・フォグ・環境光・敵出現を補間。デバッグ UI に「昼/夜 強制切替」。
**夜**: 懐中電灯（SpotLight、影なし、ON/OFF）。**バイオマーカー**: 暗所で減少（100→0 ≈ 60s）、0 で HP 継続ダメージ。低下で縁が赤く脈打ち＋鼓動音。**チェイス**: Lv0〜3、ハウラー視認で上昇→ハンター出現、時間で減衰、**セーフゾーン（UV 紫、ポイントライト最大 2 灯+発光メッシュ）**で解除＆バイオマーカー回復。
**無線 HUD**: 左上。開始/夜/チェイス開始/(物資取得)でテキスト＋ビープ系 SFX（Web Audio 生成、初回タップで AudioContext resume）。
**操作**: モバイル=左スティック・右半分ドラッグで視点・右下ボタン（JUMP/ATTACK/KICK/DASH/LIGHT、スライドは DASH 長押し or 別ボタン）。PC=WASD+マウス(PointerLock)+Space/Shift/C/LMB/F/Q デバッグ用。

## iOS 性能対策
DPR≤2（負荷高ならスケール低下の動的解像度）、影なし、動的ライトは懐中電灯+UV 2 灯のみ、ビルは geometry 共有・静的メッシュをマージ/InstancedMesh、フォグで描画距離を絞る、敵プール、毎フレーム生成なし、`Timer`+`setAnimationLoop`、HUD 更新は値変化時のみ。

## 進め方（フェーズごとにコミット、各フェーズ末で検証）
1. 基盤: vite/index.html/vercel.json、renderer/loop/events、入力（タッチ+PC）、UI 骨組み
2. ワールド+移動: 街レイアウト、AABB 衝突、移動/ダッシュ/ジャンプ/スライド/マントル/スタミナ/落下ダメージ
3. 昼夜+夜システム: 昼夜、懐中電灯、バイオマーカー、セーフゾーン、ビネット/鼓動
4. 戦闘+敵: パイプ/キック、4 種の敵 AI、ハウラー→チェイス→ハンター出現
5. 無線 HUD+音、タイトル/ゲームオーバー、デバッグパネル
6. 仕上げ: Playwright(iPhone/iPad エミュ)でタッチ操作・フレーム時間確認、`npm run check:size`、`npm run build`、docs 更新

## 検証
`npm run build` 成功、`check:size` OK、Playwright でコンソールエラー 0・タッチでスティック/視点/ボタン動作・昼夜切替・スクリーンショット確認。ヘッドレスの FPS は参考値（実機 iOS 未検証である旨を報告）。

## Vercel
`vercel.json`（framework: vite, output: dist）を用意。リポジトリを Vercel に Import すれば push ごとにプレビュー配信。※この環境から私が直接デプロイすることはできません（Vercel 認証が必要）。
