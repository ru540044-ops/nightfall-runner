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
