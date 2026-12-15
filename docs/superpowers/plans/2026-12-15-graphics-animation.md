# 計画: グラフィック・アニメーション大幅改善（承認待ち）

> 前提: これまで「グラフィックは別担当」としていたが、ユーザーが改めて本担当に指名（2026-12-15）。担当境界の決定事項は撤回する。
> 参考リポジトリ（walking-threejs / pmndrs/postprocessing / threejs-skills / threejs-complete-set-of-skill）は、このセッションの GitHub 権限が本リポジトリに限定されているため**中身を読めていない**。各リポジトリの既知の手法（GLTF+AnimationMixer、Bloom/ToneMapping/Vignette の合成、PBR パラメータ整理）と `node_modules/three@0.187.0` のソースを一次情報とする。

## ゴール / 非ゴール
- ゴール: ①単色の箱感を無くし質感・凹凸・発光を出す ②夜・懐中電灯・UV・発光部の雰囲気（トーンマッピング/Bloom/ビネット）③敵・プレイヤーに状態連動アニメ（GLTF/AnimationMixer 対応の土台）④ダッシュ/ジャンプ/着地/被弾/チェイスのカメラ・画面演出。
- 非ゴール: 外部の重い 3D モデル/テクスチャ画像の同梱（今回は手続き生成のみ。GLB を後から差し替えられる土台は作る）、影（シャドウマップ）、リアルタイム反射、iOS 実機での最終チューニング。
- 守る制約: iPhone/iPad 優先。1 ファイル 300 行以内。`THREEJS_RULES.md`（three@0.187.0、`Timer`、毎フレーム生成禁止、`dispose()`）。ゲームロジック/当たり判定は変更しない（見た目のみ）。

## 予算（実測で守る。ヘッドレスは相対比較）
| 項目 | 目標 |
|---|---|
| ドローコール | ≤ 90（現状 約 20〜40） |
| 三角形 | ≤ 60k |
| テクスチャ | 合計 GPU 約 4MB 以内（512²×数枚、ミップ付き、全マテリアルで共有） |
| 動的ライト | 懐中電灯 + UV 2 灯 + 太陽/月 + 環境光（現状維持） |
| ポスト処理 | HIGH 層のみ（半解像度 Bloom）。LOW/MID 層は無し |

## 設計判断（Approaches）
1. **ポストプロセス**
   - A) three 標準 `EffectComposer + UnrealBloomPass`: 追加依存なしだが 5 段ブラーで重く、トーンマップが別パス。
   - B) pmndrs `postprocessing@6.39.6`（three `<0.188` 対応を確認済み）: エフェクトを 1 パスに統合（Bloom + ToneMapping + Vignette + 色調補正）、ミップマップ・ブラーで軽い。動的 import で HIGH 層だけダウンロード。
   - C) 自前の単一フルスクリーンシェーダ: 依存なし、最軽量だが Bloom の品質が低い。
   - **推奨: B を HIGH 層のみに適用 + 全層共通で `renderer.toneMapping`（ACES）と発光スプライトによる擬似グロー。** iPhone（LOW/MID）はコンポーザ無しで描画する。
2. **質感**: 画像を同梱せず、起動時に Canvas で手続き生成（コンクリート/パネル/錆金属/アスファルト/汚れ）+ 高さ→法線マップ。`MeshLambertMaterial + map + normalMap`（PBR の `MeshStandardMaterial` はライト数が多いと iOS で重いので使わない。濡れた路面と金属小物だけ `MeshPhongMaterial` で鏡面）。テクスチャは 3〜4 枚を全マテリアルで共有、ボックス UV は**ワールド座標基準**（伸びない・タイル感を抑える）。
3. **アニメーション**
   - A) 部位ごとに別メッシュ + 手動で回転: ドローコールが敵数×部位数に増える。
   - B) **スキンメッシュ（1 ドローコール）+ ボーン + 手続き生成 `AnimationClip` + `AnimationMixer`**: GLB を後から差し替える時も同じ `Actor` API（クリップ名: idle/walk/run/attack/hit/die/climb）で動く。
   - **推奨: B。** GLB があればそれを使い、無ければ手続きリグにフォールバック。遠く/画面外の敵はミキサー更新を間引く。

## 変更/新規ファイル（責務）
**新規 `src/gfx/`**: `quality.js`（端末判定 → LOW/MID/HIGH、設定「画質 AUTO/HIGH/LOW」、FPS 低下で自動降格）/ `textures.js`（手続きテクスチャ + 法線生成、共有キャッシュ、dispose）/ `materials.js`（共有マテリアル: concrete・panel・metal・asphalt・glow）/ `box-uv.js`（ワールド基準 UV）/ `sky.js`（グラデーション空ドーム + 太陽/月 + 星）/ `glow.js`（加算合成の発光スプライト: 窓・UV・バッテリー・懐中電灯の光条）/ `post.js`（動的 import の postprocessing: Bloom・ToneMapping・Vignette・彩度、HIGH 層のみ）/ `particles.js`（被弾火花・着地ほこりのプール）。
**新規 `src/anim/`**: `rig.js`（人型スキンメッシュ生成）/ `clips.js`（手続き AnimationClip）/ `actor.js`（状態 → クリップのクロスフェード制御）/ `gltf-actor.js`（GLB 読込 + クリップ名マッピング + フォールバック）。
**新規 `src/player/`**: `viewmodel.js`（腕+鉄パイプ+キック脚のスイング/ボブ）/ `camera-fx.js`（FOV キック、着地沈み込み、被弾フリンチ、スライド傾き、マントル前傾、チェイス時の脈動）。
**変更（最小）**: `core/renderer.js`（トーンマッピング、ポスト差し込み）/ `world/solid-builder.js` + `build-world.js`（UV・材質別メッシュ）/ `world/windows.js` / `world/atmosphere.js`（空・露出・色温度）/ `world/safezones.js`（UV の発光リング + 光条）/ `player/flashlight.js`（光条、コーン）/ `player/controller.js`・`melee.js`（演出フック呼び出し）/ `enemies/base.js`・`models.js`（Actor への置換。AI/当たり判定は不変）/ `core/settings.js` + `ui/settings-screen.js`（画質）/ `main.js`（配線）/ docs。

## 影響範囲と回帰防止
- 当たり判定・AI・ストーリー・セーブは変更しない（敵の `x/y/z/yaw/state` を読んで見た目を決めるだけ）。`npm test`（50 件）は全件維持。
- 敵は現状 1 体 1 ドローコール → スキンメッシュでも 1 ドローコールのまま。ボス（×1.4）・ミラ護衛 NPC も Actor 経由にする。
- `?nostory` と既存デバッグフック `window.__nr` は維持。

## フェーズ（各フェーズで build / check:size / test / Playwright スクリーンショット、コミット）
1. **質感**: textures/materials/box-uv → ビル・床・屋上小物・橋・車・非常階段に適用。before/after を撮影。
2. **空・ライティング・トーンマップ**: sky、ACES、昼夜の露出・色温度、懐中電灯の光条とコーン、UV の発光リング、窓の発光、擬似グロー。
3. **ポスト処理（HIGH 層）+ 画質設定**: post.js（Bloom 半解像度/ビネット/彩度）、quality.js と設定画面、AUTO の自動降格、LOW/MID は無効化を確認。
4. **スキンメッシュ + アニメ**: rig/clips/actor、敵 4 種+ボス+護衛 NPC に適用（idle/walk/run/attack/hit/die/climb、状態連動）、GLB ローダ（GLTFExporter でテスト用 GLB を生成してラウンドトリップ検証）。
5. **一人称ビューモデルとカメラ演出**: 鉄パイプ/キックのスイング、ダッシュ FOV、着地、被弾フリンチ+赤フラッシュ、スライド、マントル、チェイスの脈動、粒子（火花・ほこり）。
6. **計測・仕上げ**: `renderer.info`（コール数/三角形/テクスチャ）と FPS（ヘッドレスで before/after の相対比較）、LOW/MID/HIGH の見た目確認、`THREEJS_RULES.md`/GAME_DESIGN/PROGRESS 更新。

## 検証方法
- `npm run build` / `npm run check:size` / `npm test`。新規の純ロジック（quality 判定、クリップ生成のトラック整合、UV 生成、状態→クリップ対応）は Node 単体テスト。
- Playwright（iPhone 横向き + デスクトップ）: 昼/夜/UV/懐中電灯/戦闘/被弾/チェイスのスクリーンショット、コンソールエラー 0、層ごとのコール数と FPS。
- **実機 iOS は確認できない**（ヘッドレスは SwiftShader のため絶対値は参考外）。結果は相対比較として報告する。

## iOS 対応上の注意
- コンポーザ（Bloom）は LOW/MID では生成しない。HIGH でも半解像度。`antialias:false` 維持、DPR 上限 2 + 既存の動的解像度。
- テクスチャは 2 のべき乗・ミップ・`anisotropy` 最大 2・全マテリアルで共有。法線マップは MID 以上。
- 粒子/グローはプール + 加算合成のみ。毎フレームのオブジェクト生成なし。

## 確認したいこと
1. ポストは **pmndrs/postprocessing（HIGH 層のみ、動的 import）** で進めてよいか。
2. 画質設定の初期値は **AUTO**（端末判定 + FPS で自動降格）でよいか。
3. GLB モデルを後で用意する予定はあるか。ある場合は想定クリップ名（idle/walk/run/attack/hit/die/climb）に合わせて作ってもらえば差し替えのみで済む。無ければ手続きリグのまま進める。
