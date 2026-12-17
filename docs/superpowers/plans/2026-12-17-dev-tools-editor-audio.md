# 計画: DEV チューニング UI / マップエディタ / Natural Movement・動的オーディオ・動的解像度（HTML 版）
> **状態: 実装済み（2026-12-17）。** 結果は `docs/PROGRESS.md` と `external/nightfall-html/README.md` を参照。

対象: 添付 HTML 版（`external/nightfall-html/`、three r170 ビルド済み・ソースなし）。パッチ方式のまま `addons/` を足す。
承認: ユーザーが「プランを出してそのまま進めて」と明示（CLAUDE.md ルール 1 の「明示的な進めて」に当たる）。

## 既存構造の調査結果（読み込んだ事実）
- 移動は `class Dy`（`Ut`）。定数: 歩き 5.8 / 走り 9.8 / ジャンプ 7.7 / 重力 21 / 加速 地上14・空中3.4 / スタミナ消費 0.073/s・回復 0.141/s。
- **Natural Movement は元々ほぼ入っている**: ダッシュ FOV 拡張 `(速度-5)*2.1`（上限14）、カメラボブ `.047`、着地ディップ `impact`、マントル（0.43 秒補間・届く高さ 1.65）、スライド 0.78 秒、コヨーテ 0.2 秒。→ 新規に作らず **定数を調整可能にする**（パッチで `NRT.*` に置換）。
- 昼夜は `ls()`（1=昼〜0=夜）。ライティングは `na()`/`Ly()`（Hemisphere `Sl`・太陽 `xn`・`FogExp2`・ACES 系トーンマップ・露出）。UV 懐中は `zs`（SpotLight 距離 23）。
- 動的解像度は `Ps`（タッチ端末のみ・下げるだけ・下限 .68）。AudioContext `qs` は START 押下で生成。`?reset` と `nr-*` 削除は head の script。
- iOS ピンチ防止は head の script（`gesturestart` 等）→ DEV パネルは `touch-action`/`stopPropagation` で干渉させない。

## 追加ファイル（`external/nightfall-html/`、各 250 行以内）
| ファイル | 責務 |
|---|---|
| `addons/tuning.js` | 調整値の既定（`window.NRT`）・スライダー定義・昼夜時刻→昼夜値・JSON/JS 書き出し（head で先に定義） |
| `addons/dev-ui.js` | DEV 用 DOM 部品（スライダー/トグル/ボタン/コピー=iOS フォールバック付き/イベント遮断） |
| `addons/dev-panel.js` | DEV パネル本体（移動・Natural Movement・環境・検証・描画/音・マップ・書き出し） |
| `addons/fps-monitor.js` | FPS・フレーム時間・描画負荷（draw calls/三角形） |
| `addons/dyn-scale.js` | 動的解像度（下げる＋回復、DEV で ON/OFF・閾値） |
| `addons/dyn-audio.js` | 外部音声なしの動的ミックス（昼/夜/追跡/UV 安全・心拍・低音ドローン・ミュート・初回タップ resume） |
| `addons/map-schema.js` | マップ JSON の定義・検証・サンプル（エディタとゲームで共有） |
| `addons/map-custom.js` | ゲーム側 `loadCustomMap(json)`（屋上ブロック・障害物・UV ゾーン・ゾンビ湧き・アイテム） |
| `editor/*` ＋ `build_editor.py` | 2D グリッドエディタ（`release/map-editor.html` に 1 ファイルへ結合） |
| `tests/*.test.mjs` | 純ロジックの単体テスト |

## 本体への影響（patch.py の置換）
定数 12 か所を `NRT.*` へ（既定値は元と同値＝無変更時の挙動は同じ）、`ls()`／時計表示、`Oe<=0` 判定（無敵）、`pn.safe`（カスタム UV）、動的解像度、`na()` 直後の post フック（霧・露出・Hemisphere・UV 距離の倍率）、START での AudioContext 初期化。
既存のストーリー・店・ドロップ・保存（`nr-*`）・`?reset` は変更しない。

## 検証
`npm test`（純ロジック）、Playwright（iPhone 横向き）で DEV 開閉・スライダー反映・無敵・ワープ・時刻・マップ読込・エディタの Export/Import・音の状態遷移・コンソールエラー 0。実機 iOS は未確認として報告。
