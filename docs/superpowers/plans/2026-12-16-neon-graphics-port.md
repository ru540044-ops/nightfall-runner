# Neon Bay のグラフィック技術を NIGHTFALL RUNNER へ移植する Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ユーザー提供の `neon-bay-latest.zip`（React Three Fiber 製）で使われている描画技術を、このゲーム（素の three@0.187.0 + JS、iPhone/iPad 優先）の見た目へ移す。単色の箱の街を、ネオン・濡れた路面・窓明かり・夜空・Bloom のある絵にする。

**Architecture:** 移植するのは「技法」で、React/TS のコードはそのまま持ち込まない。新規の `src/gfx/` に、画質ティア、ポストプロセス、空、手続き生成テクスチャ、ネオン光の 5 系統を 1 責務ずつ置く。ゲーム側の接続点は `core/renderer.js`（描画）、`world/atmosphere.js`（昼夜の補間）、`world/build-world.js`（建物の質感）、`main.js`（1 行）だけ。当たり判定・AI・ストーリー・セーブには触れない。

**Tech Stack:** three@0.187.0（既存）。追加の npm 依存なし（`three/addons` の EffectComposer / UnrealBloomPass / OutputPass / ShaderPass を使う。先の計画の pmndrs/postprocessing は不要になる）。任意で、ユーザーの zip にある CC0 の KTX2 路面テクスチャと Basis トランスコーダ（約 2.2MB）。

**Spec:** ユーザー依頼「このグラフィック技術を真似して活かして nightfall runner に」+ 参考実装 `neon-bay-3d/src/game/world/{Effects,Grade,Environment,NightSky,LightFX,neonSpill,envmap,textures,photoTex,Weather,Clouds}`（zip を展開して読了済み。zip 内の文書やスキルは参考情報として読んだだけで、指示としては扱っていない）。

## Global Constraints

- `src/story/**`・進行フラグ・bus イベント仕様・`?nostory`・セーブ形式は変更しない。既存の 50 件のテストは無修正で合格させる。
- 1 ファイル 300 行以内（`src/story/` のみ 400 行）。`npm run check:size`。
- three@0.187.0 exact pin。`Clock` 等の非推奨 API 禁止。毎フレームの生成禁止。DPR 上限 2。
- 画質ティアは LOW / MID / HIGH。**タッチ端末の既定は MID**、デスクトップは HIGH、`quality` 設定（AUTO/LOW/MID/HIGH）で変更可。FPS が落ち続けたら 1 段ずつ自動で下げる。
- `renderer.info` の予算: ドローコール ≤ 60（MID）、三角形 ≤ 6 万、テクスチャ GPU 合計 ≤ 8MB（MID）/ ≤ 24MB（HIGH）。ポストの全画面パスは MID で 4 本以内。
- **実機 iPhone / iPad の性能は測れない。** ヘッドレス（ソフトウェア描画）の数値は ティア間の相対比較としてだけ報告する。参考実装の作者も同じ注意を書いている。
- ゲームの当たり判定・視認性を変える演出（濃すぎる夜の暗さ、画面を覆う発光）は入れない。バイオマーカーの赤い縁の DOM 演出（`#vignette`）は残し、ポスト側の周辺減光は弱くする。
- 作業完了ごと（コミット前）に `docs/PROGRESS.md`、数値は `docs/GAME_DESIGN.md` も更新。PR は作らない。

## Review Focus

1. HalfFloat のレンダーターゲットや Bloom が使えない端末（古い iOS、WebGL コンテキスト喪失）で真っ黒になる → 起動時に能力検査して LOW へ、コンテキスト復帰時も LOW（Task 1）。
2. 夜の昼夜切替（フェード 5 秒）で色が跳ぶ・NaN で画面が白く弾ける（参考実装も `pow` の負値対策を入れている）→ パレット補間の純関数テスト（Task 2）。
3. Bloom で懐中電灯・UV ゾーン・敵の目が眩しすぎて敵が見えない／逆に暗すぎて遊べない → HDR 値の上限と Bloom 閾値を 1 か所の設定にし、昼夜の画面を撮って確認（Task 4）。
4. テクスチャ増加で iOS のメモリを超える（タブ強制再読込）→ ティア別の解像度、共有、GPU 合計の計測と予算チェック（Task 3）。
5. シェーダの初回コンパイルで数百 ms 固まる → 読み込み時に `renderer.compile` で先に温める（Task 1・2）。
6. 描画が変わっても当たり判定が変わらない（見た目だけ）→ 既存テストと、建物の寸法・位置が不変であることのテスト（Task 3）。

---

## 参考実装から移すもの（観察した内容）

| 技法 | Neon Bay の実装 | NIGHTFALL での形 |
|---|---|---|
| ポスト処理チェーン | HalfFloat RT（HIGH は MSAA 4、MID は 2）→ RenderPass → UnrealBloom → OutputPass → 自作 Grade。LOW は composer なし。Bloom の強さと閾値を夜に応じて変える（昼は高い閾値で強い光だけ） | 同じ構成。MID は MSAA なし・Bloom は半解像度、HIGH は MSAA 4。夜 Bloom 強め／昼は弱め。GTAO は入れない（重い） |
| 仕上げの Grade パス | 色収差（隅だけ）、周辺減光、フィルムグレイン、彩度/コントラスト、暖色ハイライト/寒色シャドウ | 同じ。グレインは MID 以下で弱める。周辺減光は弱く |
| トーンマップ | 夜は ACES、昼は Neutral に切替（日中の ACES は空を灰色にする） | 同じ切替。切替は夜側の暗い瞬間に行う |
| 夜空ドーム | 1 枚のシェーダ球。濃紺の天頂、紫の光害の帯、月と暈、フォグ色に地平線を合わせる、ディザで帯状ムラ防止 | 昼夜兼用の 1 枚のドームにして、three の `Sky` アドオンは使わない（軽い） |
| 反射用の環境マップ | 空と街のシルエットを 256×128 の Canvas に描き、PMREM でシーンの `environment` にする。時刻の変化時のみ描き直す | 夜の遷移中だけ描き直す（毎フレームではない）。HIGH/MID の濡れた路面と金属にだけ効かせる |
| 建物の質感 | Canvas 手続き生成の「壁 + 窓」アトラス（色/発光/粗さ/法線）。部屋ごとに色味が違う（暖色/白/TV の青）、カーテン、ブラインド。種類は壁・カーテンウォール・リボン窓・店舗基壇 | 4 種類（コンクリ、レンガ、ガラスのタワー、店舗基壇）。法線マップは高さマップから生成 |
| ネオンの路面ににじむ光 | 看板の前の地面に加算合成の平たい四角形。看板の平均色で着色し、壁からの距離で減衰。雨で強くなる | 路地（z −19〜1）の看板の前に配置。UV ゾーンの紫の溜まりにも使う |
| 軽い光の演出 | 1 回の描画で全車の接地影、ヘッド/テールライトのグロー、路面の光条を InstancedMesh で出す | 敵・プレイヤー・車・小物の接地影、街灯と UV ビーコンのグロー（影マップは使わない） |
| 雨と濡れ | 雨の線分を 1 回描画。濡れ具合で `roughness` を下げ、路面が反射する | 夜の一部で雨と濡れた路地（見た目のみ。ゲームルールは不変） |
| 写真ベースの路面 | CC0 の KTX2（Basis）アスファルト/歩道/コンクリ（1.6MB）+ トランスコーダ | 任意（Task 6）。使うと路地の濡れた反射が大きく良くなる |

持ち込まないもの: 車・歩行者・店・電話・店舗内装・ストーリー・React 周りのコード、重い GTAO、FXAA 以外の AA。

## 影響範囲

| 区分 | ファイル | 変更内容 |
|---|---|---|
| 変更しない | `src/story/**`、`systems/*`、`enemies/*`、`player/*`（懐中電灯は Task 4 の見た目のみ）、`input/*`、`audio/*`、`ui/*`（設定画面を除く） | なし |
| 変更 | `core/renderer.js`（33 行） | composer を持ち `render(dt)` を提供。DPR の動的調整は維持 |
| 変更 | `world/atmosphere.js`（28 行） | パレットを新しい空/フォグ/ライト/露出に差し替え（`createAtmosphere(scene)` の戻り値 `update(nf)` は不変） |
| 変更 | `world/build-world.js`（47 行）、`world/solid-builder.js` | 建物を `FacadeBuilder`（新）経由に。屋上小物・橋・非常階段・車は現状のまま |
| 削除予定 | `world/windows.js` | 窓の発光は壁テクスチャの発光マップに統合（Task 3 で置換後に削除） |
| 変更 | `main.js`（113 行） | `gfx.renderer.render(...)` を `gfx.render(dt)` に（1 行）、起動時のウォームアップ呼び出し |
| 変更 | `core/settings.js`、`ui/settings-screen.js`、`config/` | `quality` 設定（AUTO/LOW/MID/HIGH）。設定のテストに追記 |
| 追加 | `docs/THREEJS_RULES.md`・`CLAUDE.md`・`GAME_DESIGN.md`・`PROGRESS.md` | 予算、ティア、数値の追記 |

## 追加するファイル構成

```
src/gfx/quality.js              ティア定義・端末判定・自動降格（純ロジック）
src/gfx/post/composer.js        EffectComposer の組み立て・リサイズ・破棄
src/gfx/post/grade-pass.js      色収差/周辺減光/グレイン/カラーグレード
src/gfx/post/tonemap.js         昼夜のトーンマップ切替（純ロジック + 1 関数）
src/gfx/sky/palette.js          昼夜のパレット補間（純関数）
src/gfx/sky/sky-dome.js         昼夜兼用の空ドーム（月・光害・ディザ）
src/gfx/sky/env-map.js          反射用の環境マップ（Canvas → PMREM、遷移中のみ更新）
src/gfx/tex/canvas-tex.js       Canvas テクスチャ生成の共通部（乱数・ノイズ・共有キャッシュ）
src/gfx/tex/normal-height.js    高さ → 法線（Uint8ClampedArray の純関数）
src/gfx/tex/facade-sets.js      壁+窓の 4 種のセット（色/発光/粗さ/法線）
src/world/facade-builder.js     建物を種類別に結合メッシュ化（メートル基準の UV）
src/gfx/lights/neon-signs.js    看板アトラスと InstancedMesh
src/gfx/lights/neon-spill.js    路面に落ちる光だまり（加算の四角形）
src/gfx/lights/glow.js          グロー用スプライト、接地影、街灯
src/gfx/weather/rain.js         雨の線分と濡れ（見た目のみ）
tests/gfx/*.test.mjs            quality / palette / normal-height / facade layout / spill placement
```

---

## Task 1: 画質ティアとポストプロセス（Bloom + 仕上げ）

**Files:**
- Create: `src/gfx/quality.js`、`src/gfx/post/composer.js`、`src/gfx/post/grade-pass.js`、`src/gfx/post/tonemap.js`、`tests/gfx/quality.test.mjs`
- Modify: `src/core/renderer.js`、`src/main.js`、`src/core/settings.js`、`src/ui/settings-screen.js`、`tests/core/settings.test.mjs`

**Interfaces:**
- Produces: `TIERS = { low: { composer: false, bloomScale: 0, msaa: 0, grain: 0, tex: 256 }, mid: { composer: true, bloomScale: 0.5, msaa: 0, grain: 0.02, tex: 256 }, high: { composer: true, bloomScale: 0.75, msaa: 4, grain: 0.035, tex: 512 } }`（初期案）、`pickTier({ setting, isTouch, caps }): 'low'|'mid'|'high'`（`caps.halfFloat` が偽なら low）、`class TierGovernor { constructor(tier); push(fps, dt): 'low'|'mid'|'high' | null }`（8 秒連続で 24fps 未満なら 1 段下げて新ティアを返す）、`createComposer(renderer, scene, camera, tier): { render(dt), setSize(w,h,pr), setTier(t), setNight(nf), dispose() }`、`makeGradePass(): ShaderPass`、`toneFor(nf): number`（定数 `ACESFilmicToneMapping` / `NeutralToneMapping`）。

- [ ] **Step 1: 失敗するテスト。** `quality.test.mjs`: ① `pickTier({setting:'auto',isTouch:true,caps:{halfFloat:true}}) === 'mid'`、デスクトップは `'high'`。② `caps.halfFloat === false` で何を指定しても `'low'`。③ `TierGovernor('high')` に 8 秒分 20fps を与えると `'mid'`、さらに続けると `'low'`、`'low'` からは `null`。④ 良好な FPS では `null` のまま。`settings.test.mjs`: `quality` の既定が `'auto'`、不正値は `'auto'` に補正。
- [ ] **Step 2: 失敗確認** `node --test tests/gfx/quality.test.mjs tests/core/settings.test.mjs` → FAIL。
- [ ] **Step 3: 実装。** `composer.js` は `three/addons/postprocessing/{EffectComposer,RenderPass,UnrealBloomPass,OutputPass,ShaderPass}.js`、RT は `HalfFloatType`。Bloom の強さ/閾値は参考実装に倣い `setNight(nf)` で 昼 0.14/閾値 2.6 → 夜 0.52/閾値 1.05（初期案）。LOW は composer を作らず `renderer.render` に素通し。`renderer.js` に `render(dt)`、`setQuality(tier)`、`caps` を追加し、起動時に `renderer.compile(scene, camera)` でシェーダを温める。`webglcontextlost` 後の復帰は LOW 固定。
- [ ] **Step 4: 合格確認 + ブラウザ確認。** Playwright（iPhone 横向き）で LOW/MID/HIGH それぞれ 昼・夜のスクリーンショットを撮り、コンソールエラー 0、`renderer.info`（コール数/三角形）と相対 FPS を記録。LOW の見た目が現状と同一であること。
- [ ] **Step 5: Commit** `feat(gfx): 画質ティアと Bloom/グレード後処理`

## Task 2: 空・パレット・フォグ・露出

**Files:**
- Create: `src/gfx/sky/palette.js`、`src/gfx/sky/sky-dome.js`、`tests/gfx/palette.test.mjs`
- Modify: `src/world/atmosphere.js`、`src/config/atmosphere.js`（パレット値）、`src/gfx/post/tonemap.js`

**Interfaces:**
- Produces: `skyColors(nf: number, out): out`（`{ zenith, horizon, glow, fog, hemiSky, hemiGround, sun, moon }` を Color で返す。`nf` は 0..1 の `game.nightFactor`）、`fogDensity(nf): number`、`exposure(nf): number`、`class SkyDome { constructor(scene); update(nf, camera, fogColor) }`。

- [ ] **Step 1: 失敗するテスト。** `palette.test.mjs`: ① `nf` を 0→1 に 0.01 刻みで動かしたとき、全色成分が有限で 0〜1、隣り合う値の差が 0.08 以下（跳ばない）。② `fogDensity` が単調（夜ほど濃いが、見通し 80m を割らない）。③ `exposure(0)` と `exposure(1)` が 0.8〜1.3。
- [ ] **Step 2: 失敗確認** → FAIL。
- [ ] **Step 3: 実装。** ドームは参考実装の `NightSky` 方式（遠平面、`depthWrite:false`、地平線をフォグ色に合わせる、ディザ）に昼のグラデーションと太陽円盤を足した 1 枚。星は既存の `Points` を維持。夜は紫の光害の帯と月。`atmosphere.update(nf)` は ドーム/フォグ/ライト/トーンマップ(`toneFor`)/Bloom（`composer.setNight`）を 1 か所で駆動。ハンター出現時の暗さは変えない（ゲーム性を保つため夜の最低明るさを `config/atmosphere.js` に持つ）。
- [ ] **Step 4: 合格確認 + ブラウザ確認。** 昼・夕（`nf=0.5`）・夜のスクリーンショット、昼夜強制切替ボタンを連打してもエラー 0、色が白飛びしない。
- [ ] **Step 5: Commit** `feat(gfx): 昼夜兼用の空ドームとパレット`

## Task 3: 建物・路面の質感（壁+窓の手続き生成テクスチャ）

**Files:**
- Create: `src/gfx/tex/canvas-tex.js`、`src/gfx/tex/normal-height.js`、`src/gfx/tex/facade-sets.js`、`src/world/facade-builder.js`、`tests/gfx/normal-height.test.mjs`、`tests/gfx/facade-layout.test.mjs`
- Modify: `src/world/build-world.js`、`src/world/solid-builder.js`（UV を残す選択肢のみ）、`docs/THREEJS_RULES.md`
- Delete: `src/world/windows.js`（置換が動いた後）

**Interfaces:**
- Produces: `normalFromHeight(src: Uint8ClampedArray, w: number, h: number, strength: number): Uint8ClampedArray`（RGBA。タイル境界で折り返す）、`windowLayout(seed: number, cols: number, rows: number): { lit: boolean[], tone: number[] }`（部屋ごとの点灯と色味のインデックス。決定的）、`getFacadeSet(kind: 'block'|'brick'|'curtain'|'shop', tier): { map, emissive, rough, normal, su: number, sv: number }`（`su`/`sv` は 1 リピートが覆うメートル数）、`class FacadeBuilder { constructor(collision); add(b: {x,z,w,d,h}, kind): void; build(tier): Mesh[] }`。

- [ ] **Step 1: 失敗するテスト。** `normal-height.test.mjs`: 平坦な高さ入力で全ピクセルが (128,128,255)、横に傾斜した入力で R が 128 から片側へずれる、出力長が `w*h*4`、境界で例外なし。`facade-layout.test.mjs`: 同じ seed で同じ結果、点灯率が 0.25〜0.5、色味は 4 種すべて出る。`FacadeBuilder` が追加した建物ごとの **衝突ボックスの数・寸法が現在の `SolidBuilder` と同じ**（見た目だけの変更の証明）。
- [ ] **Step 2: 失敗確認** → FAIL。
- [ ] **Step 3: 実装。** 壁は 4 種の `kind` を建物インデックスから割り当て、種類ごとに 1 つの結合メッシュ（ドローコール 4）。UV は各面のワールド座標（メートル）÷ `su/sv` で与え、タイルが伸びない。材質は MID: `MeshLambertMaterial({ map, emissiveMap, emissive })`（法線は LOW/MID で無し）、HIGH: `MeshStandardMaterial`（`normalMap`、`roughnessMap`、環境マップ強度 1.0）。発光は夜に `emissiveIntensity` を `nf` で上げる（HDR 1.0〜2.5）。地面は暗いアスファルトの手続きテクスチャ（ヒビ、油染み、白線）と、夜雨で下がる粗さ。屋上小物・橋・非常階段・車は従来の頂点カラー箱のまま（`SolidBuilder`）。
- [ ] **Step 4: 予算確認。** テクスチャ枚数×解像度を数え、GPU 合計が MID ≤ 8MB / HIGH ≤ 24MB（`THREEJS_RULES.md` に式と実測値）。`renderer.info` のコール数が 60 以下。`npm test`（既存 50 件）。
- [ ] **Step 5: ブラウザ確認。** 昼夜・LOW/MID/HIGH のスクリーンショット。窓の点灯の見え方、屋上の縁の見やすさ（マントルの判定位置が見えること）。
- [ ] **Step 6: Commit** `feat(gfx): 壁と窓の手続き生成テクスチャ`

## Task 4: ネオン看板・路面の光だまり・グロー

**Files:**
- Create: `src/gfx/lights/neon-signs.js`、`src/gfx/lights/neon-spill.js`、`src/gfx/lights/glow.js`、`tests/gfx/neon-spill.test.mjs`
- Modify: `src/world/build-world.js`、`src/world/safezones.js`（UV の光を HDR・グロー化）、`src/enemies/models.js`（目を HDR に）、`src/player/flashlight.js`（光条の見た目のみ）

**Interfaces:**
- Produces: `signPlacements(buildings, seed): { x, y, z, nx, nz, w, h, cell }[]`（路地側の壁に、角・非常階段・予約地点を避けて配置。決定的）、`spillQuad(sign, kerb): { x, y, z, rotY, w, len } | null`（`kerb` が 30m 超なら `null`）、`class GlowBatch { constructor(max); set(i, x, y, z, size, rgb); hide(from); mesh }`、`createContactShadows(max): { update(list) }`。

- [ ] **Step 1: 失敗するテスト。** `neon-spill.test.mjs`: 壁から 13m を超える長さにならない、`kerb` 30m 超は `null`、法線方向に向く、同じ seed で同じ配置、**予約地点（発電機・端末・NPC・バッテリー・スタート）から 2m 以内に看板が出ない**。
- [ ] **Step 2: 失敗確認** → FAIL。
- [ ] **Step 3: 実装。** 看板アトラスは Canvas の 1 枚（約 10 種: `NIGHTFALL`・`UV`・`BAR`・`24H`・`薬`・`ホテル`・`RAMEN` など。ネオン色はシアン/マゼンタ/ライムを基調）。看板は 1 つの `InstancedMesh`、一部だけ `uTime` で点滅。路面の光だまりは参考実装の `spillMaterial` を、three 0.187 の `onBeforeCompile` で移植（看板の平均色で着色、距離で減衰、`clamp` で NaN 防止）。グローは共通の放射テクスチャ + 加算 + `toneMapped:false` の InstancedMesh（街灯、UV ビーコン、車のライト）。接地影は黒の丸テクスチャを敵・プレイヤー・車の足元に 1 回描画。
- [ ] **Step 4: 視認性確認。** 夜に敵（ハンターの赤い目含む）が背景に埋もれない、UV ゾーンが遠くから分かる、懐中電灯の光が看板に負けない。Bloom の強さの調整値を `config/atmosphere.js` に集約し、`GAME_DESIGN.md` に記録。
- [ ] **Step 5: Commit** `feat(gfx): ネオン看板と路面の光だまり`

## Task 5: 反射（環境マップ）と雨・濡れた路地

**Files:**
- Create: `src/gfx/sky/env-map.js`、`src/gfx/weather/rain.js`、`tests/gfx/env-schedule.test.mjs`
- Modify: `src/world/atmosphere.js`

**Interfaces:**
- Produces: `class EnvBaker { constructor(renderer, scene); update(nf, dt): boolean }`（`|nf − 前回| ≥ 0.04` のときだけ再生成。1 秒に 1 回まで。HIGH/MID のみ）、`shouldRebake(prevNf, nf, sinceLast): boolean`（純関数）、`class Rain { constructor(scene, count); update(dt, camera, wet) }`（`wet` 0..1。`LineSegments` 1 本、`count` は MID 800 / HIGH 1600、LOW は無し）。

- [ ] **Step 1: 失敗するテスト。** `env-schedule.test.mjs`: `shouldRebake` が 0.03 の差では偽、0.05 で真、1 秒以内の連続では偽、LOW では常に偽。
- [ ] **Step 2: 失敗確認** → FAIL。
- [ ] **Step 3: 実装。** 環境マップは参考実装の `drawEnv`（空のグラデーション、地平線の街のシルエット、雲、地面）を移植し、`PMREMGenerator.fromEquirectangular` の結果を古いものを `dispose` して差し替え。雨は夜の一部（`nf > 0.8` のとき、確率と持続時間を `config/atmosphere.js` に）。見た目のみで、ゲーム内の音・敵・バイオマーカーは変えない。
- [ ] **Step 4: 検証。** メモリ（PMREM の再生成でテクスチャが増え続けない: 60 秒の昼夜切替で `renderer.info.memory.textures` が増えない）、コンソールエラー 0。
- [ ] **Step 5: Commit** `feat(gfx): 環境マップ反射と雨・濡れた路面`

## Task 6（任意）: 写真ベースの路面テクスチャ（KTX2）と雲

**Files:**
- Create: `src/gfx/tex/photo-ground.js`、`public/tex/*.ktx2`（7 枚、約 1.6MB）、`public/basis/basis_transcoder.{js,wasm}`（約 580KB）、`docs/THIRD_PARTY.md`
- Modify: `src/world/build-world.js`

- [ ] **Step 1:** ユーザーの zip から該当ファイルを複製し、出典（Poly Haven、CC0。トランスコーダは Apache-2.0）を `docs/THIRD_PARTY.md` に記録。
- [ ] **Step 2:** `KTX2Loader` で読み込み、失敗や非対応時は手続き生成の路面に自動で戻す（`detectSupport` を使い、例外を握りつぶさず 1 回だけ警告）。MID/HIGH のみ。
- [ ] **Step 3:** 見た目と読み込み時間を前後比較して、価値が小さければ採用しない（その結果を報告）。雲は fbm の 1 枚板で、MID/HIGH のみ。
- [ ] **Step 4: Commit** `feat(gfx): KTX2 路面テクスチャ（任意）`

## Task 7: 設定・文書・総合回帰

**Files:**
- Modify: `docs/THREEJS_RULES.md`（予算・ティア）、`CLAUDE.md`（Three.js 節に `src/gfx/` と予算を追記）、`docs/GAME_DESIGN.md`（Bloom/露出の数値）、`docs/PROGRESS.md`

- [ ] **Step 1: 文書更新。** ティア表、予算、`src/gfx/` の責務、参考実装との違い、未確認事項（実機 iOS）。
- [ ] **Step 2: 総合検証（結果をそのまま報告）。** `npm test`（既存 50 件 + 新規）、`npm run check:size`、`npm run build`、`npm audit`、Playwright で ① 通常 ② `?nostory` ③ LOW/MID/HIGH ④ 昼夜強制切替連打 ⑤ 第 1 章〜チェックポイント〜CONTINUE の復元、すべてコンソールエラー 0。前後のスクリーンショット（昼・夜・路地）と `renderer.info` を比較表にする。
- [ ] **Step 3: 公開用ビルド。** 以前と同様に相対パスでビルドし、遊べるページとして再公開する（ユーザーが遊べる状態にする）。
- [ ] **Step 4: Commit & push** `docs: ネオン描画の移植を記録`

## 実行順序

Task 1 → 2 → 3 → 4 → 5 →（6）→ 7。Task 1 の時点で Bloom により UV・目・窓が光り始め、Task 2・3 で空と街の見た目が大きく変わる。各 Task の終わりで遊べる状態を保つ。

## 他の計画との関係

- `2026-12-15-graphics-animation.md`: 質感・ポスト・ライティングの部分はこの計画に置き換える（pmndrs/postprocessing は使わない）。アニメ・カメラ演出の部分は別計画のまま保留。
- `2026-12-15-studio-perf-ai-anim.md`: 一時保留（コード未着手）。
- 前回提案した「マップとゲームの全面リニューアル」: この計画はマップに依存しない（建物リストを渡せば同じ質感が付く）ので、**先にこの計画を実装して、新マップは同じ質感パイプラインの上に作れる**。マップ/手触りの改修は、承認をいただいてから別計画で出す。

## 確認したいこと（既定値で進めます）

1. **順序:** 現在のマップのまま先に見た目を変える（上記）。それで良ければ、その後にマップとゲームの流れの全面リニューアルへ進む。
2. **KTX2 テクスチャ（Task 6）:** zip の CC0 路面テクスチャと Basis トランスコーダ（約 2.2MB）を同梱してよいか。既定は「Task 5 まで終えてから、効果を見て決める」。
3. **雨:** 夜の一部に雨と濡れた路面を入れる（見た目のみ）。不要なら Task 5 の雨だけ外す。
