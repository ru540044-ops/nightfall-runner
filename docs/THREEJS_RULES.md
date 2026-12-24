# Three.js / 物理 コーディング規約（three@0.187.0, cannon-es@0.20.0）

Context7 相当: ドキュメント検索サーバは使えない環境のため、**ローカルの `node_modules/three` を一次情報**とする。
API に自信がない場合は推測せず `grep -rn "<名前>" node_modules/three/src` で存在・`@deprecated` を確認する。

## バージョン固定
- `package.json` は exact 指定（`^`/`~` 禁止）。three・cannon-es を上げるときは計画を出し、PROGRESS.md に記録。
- `three/addons/*`（`three/examples/jsm` ではない）から import。バージョンは three 本体と常に一致。

## 使ってはいけない（削除/非推奨）
| NG | 代わりに |
|---|---|
| `THREE.Geometry`, `Face3` | `BufferGeometry` |
| `THREE.Clock`（r183 で非推奨） | `THREE.Timer`（`timer.update()` → `getDelta()`） |
| `renderer.outputEncoding`, `texture.encoding` | `renderer.outputColorSpace`, `texture.colorSpace`（`THREE.SRGBColorSpace`） |
| `renderer.useLegacyLights` | 物理ベースのライト単位（PointLight は candela / decay=2） |
| `new THREE.Math` | `THREE.MathUtils` |
| ループに `requestAnimationFrame` 直書き | `renderer.setAnimationLoop(fn)` |
| `WebGLRenderer.render` 内での geometry/material 生成 | 起動時に生成して再利用 |

## 必須事項
- レンダラは `WebGLRenderer`（iOS 互換優先。WebGPU は使わない）。`antialias` は iOS で重い場合 false、`powerPreference: 'high-performance'`。
- `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`。リサイズは `visualViewport`/`ResizeObserver` で。
- `dispose()` を徹底（geometry / material / texture / renderTarget）。シーン遷移時にリークさせない。
- 毎フレームの `new Vector3()` 等は禁止。作業用ベクトルをモジュールスコープで使い回す。
- 同種メッシュは `InstancedMesh`。マテリアルは共有。影は最小限（`shadowMap` 解像度 1024 以下、対象を限定）。
- テクスチャは 2 の累乗・圧縮（KTX2）推奨、最大 1024px（モバイル）。ポストプロセスは最小限。
- 時間は delta time（`Timer`）で進め、上限 `Math.min(dt, 1/20)` でクランプ。

## cannon-es
- 固定タイムステップ: `world.step(1/60, dt, 3)`。three の Mesh と手動同期（position/quaternion をコピー）。
- 形状は Box/Sphere/Capsule 近似。Trimesh は静的ジオメトリ以外で使わない。`allowSleep = true`。
- 物理オブジェクト数を予算管理（GAME_DESIGN.md の性能予算）。

## 描画ティアと予算（`src/gfx/`）
- 画質は LOW / MID / HIGH（設定 AUTO/LOW/MID/HIGH。AUTO はタッチ端末 MID、デスクトップ HIGH、HalfFloat 非対応なら LOW）。FPS が 8 秒以上 24 未満＋解像度が下限なら 1 段自動降格（`TierGovernor`）。
- **LOW = 従来の素通し描画**（ポスト処理なし、トーンマップなし）。MID = Bloom＋仕上げ（色収差・周辺減光・グレイン）、HIGH = さらに MSAA と法線マップ。ポスト処理は `three/addons`（EffectComposer/UnrealBloom/OutputPass）のみ。追加 npm 依存なし。
- トーンマップは昼 Neutral・夜 ACES（ヒステリシス付き）。`renderer.info.autoReset=false` にして毎フレーム `info.reset()`（複数パスの描画数を正しく数える）。
- **予算**: ドローコール ≤60、三角形 ≤60k、テクスチャ GPU 見積り MID ≤8MB / HIGH ≤24MB、MID のポストパス ≤4。`?debug` で `renderer.info` を確認。
- テクスチャは手続き生成（Canvas）を全マテリアルで共有。UV はメートル基準。ネオンの光だまり・グローは加算の平面/スプライトで擬似表現（動的ライトは増やさない）。
- 環境マップ（PMREM）は夜への遷移中だけ ≤1 回/秒で再生成し、古いものを必ず `dispose`。雨は頂点シェーダ計算（CPU 負荷なし）。見た目だけでゲーム内の挙動は変えない。
- HDR（色 > 1）で Bloom に拾わせる対象: UV ポール、敵の目、看板、窓。LOW では 1 に丸められ従来色になる。

## iPhone で画面が真っ黒にならないための決まり（2026-12-24）
- 決まっていない計算をしない: `pow` の元の数は `max(…, 0.)` か `clamp` で包む（2 乗は `x * x`）。`normalize` に長さ 0 を渡さない。`acos`・`asin` は `clamp` してから。
- 手作りの形は、向き（normal）の長さが必ず 1。玉の先のように 1 点に集まる所に注意。
- HDR の絵を読む所（Bloom の前・仕上げ）は、壊れた値を取りのぞいてから使う（`openworld/src/render/view.js` の `SAFE`）。
- `FloatType` の絵を `LinearFilter` で読まない（対応していない iPhone がある）。`HalfFloatType` を使う。
