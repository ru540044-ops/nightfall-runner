# スタジオ体制・描画最適化・yuka 追跡AI・アニメ標準化 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 既存の全6章ストーリー・`?nostory`・行数/役割ルールを一切壊さずに、(1) ゲーム開発スタジオ体制と手順スキル、(2) モバイル描画最適化ルールとその適用、(3) yuka による追跡/障害物回避/包囲 AI、(4) 状態駆動アニメーション制御の標準構造、を導入する。

**Architecture:** 4 つは独立した層として足す。AI は yuka を「操舵ベクトルの計算」だけに使い、実際の移動は既存の `Enemy.tryMove`（AABB・段差・崖・UV）が行うので、衝突・壁登り・セーフゾーンの挙動は変わらない。アニメは「敵の状態 → 正規アニメ状態 → 見た目アダプタ」に分け、現在の箱モデルの動きは `procedural` アダプタに移して見た目を保ち、将来の GLB は `mixer` アダプタに繋ぐ。スタジオ体制は `.claude/agents/` と `.claude/skills/` と文書だけで、フックや常駐プロセスは足さない。

**Tech Stack:** three@0.187.0（既存）、yuka@0.7.8（MIT、依存なし、exact pin、必要部品のみ import で約 70KB min / 19KB gzip を計測済み）、Node 標準テスト、Playwright（iPhone 横向きエミュレーション）。

**Spec:** ユーザー依頼（本セッションの最新メッセージ）。参照リポジトリは 4 つとも本セッションの GitHub 権限外で**中身を読めていない**。yuka は npm の tarball（0.7.8）を展開して API を確認済み。他 3 つは、公開情報として知っている範囲の考え方を取り込む（下の「確認したいこと」参照）。

## Global Constraints

- `src/story/**` は変更しない。進行フラグ、bus イベント名、`?nostory` の挙動は現状のまま。`npm test` の既存 50 件は無修正で合格し続ける。
- 1 ファイル 300 行以内（`src/story/` のみ 400 行）。`npm run check:size` で検査。
- 既存の bus イベント（`enemy:killed` / `story:spawn` / `boss:hp` / `scream` / `noise`）と、敵の公開フィールド `state` / `hunt` / `heavy` / `calm` / `alive` / `hurt()` / `spawn()` / `deactivate()` の意味は変えない（`enemies/encounters.js` と `systems/escort.js` が依存）。
- three@0.187.0 exact pin。`Clock` 等の非推奨 API は使わない。依存追加後は `npm install` で lock 更新と `npm audit`（0 件）。
- iOS 優先: 毎フレームのオブジェクト生成禁止、DPR 上限 2、影なし、ドローコール/三角形の予算（Task 2 で定義）を守る。
- Web 版で動かないもの（常駐デーモン、ローカル専用 CLI、フック追加）は入れず、スキップした項目は `docs/STUDIO.md` に明記する。
- 作業完了ごと（コミット前）に `docs/PROGRESS.md`、数値を変えたら `docs/GAME_DESIGN.md` を更新。PR は作らない。

## Review Focus

1. 凹形の壁（コの字・L 字の角）で敵が左右に振動して詰まる → Task 3 のテストで固定。
2. 回り込み中に屋上の縁から落ちる / UV ゾーンへ押し込まれる → Task 3。
3. 追跡中の敵が 1 点に重なる、または近距離でガタつく（分離力と包囲角） → Task 4。
4. 敵 12 体前後で CPU が増え FPS が落ちる（操舵の更新間引きと使い回し） → Task 4 の計測テストと `?debug` の予算表示。
5. プール再利用の敵に前の状態が残る（アニメ状態、操舵の保持側、ミキサーのアクション）／死亡中に被弾で復活する → Task 5・6。
6. GLB のクリップ欠落・名前違いで T ポーズや例外になる → Task 6（フォールバック連鎖）。

---

## 既存コードへの影響範囲

| 区分 | ファイル | 変更内容 |
|---|---|---|
| **変更しない** | `src/story/**`、`systems/story-bridge.js`・`interact.js`・`escort.js`、`enemies/encounters.js`・`boss.js` の公開仕様、`world/*`、`player/*`、`ui/*`、`styles/*`、`audio/*` | なし（回帰確認のみ） |
| 小さく変更 | `enemies/base.js`（138 行 → 約 110 行） | `pursue()` を `ai/` へ委譲、末尾の姿勢計算を `animation/` へ移す、`hitT`/`speed` を追加 |
| 小さく変更 | `enemies/spawner.js`（70 行 → 約 80 行） | 追跡中の敵リスト `ctx.chasers` を毎フレーム使い回し配列で渡す |
| 小さく変更 | `enemies/howler.js` | 叫び中の拡縮を `SCREAM` 状態に移す |
| 小さく変更 | `enemies/models.js` | ジオメトリ/マテリアルを `core/gfx-cache.js` 経由にする |
| 小さく変更 | `main.js`（113 行） | `?debug` のときだけ `perf-budget` を初期化。それ以外は触らない |
| 変更 | `package.json` / lock | `yuka@0.7.8` を追加 |
| 変更 | `CLAUDE.md`、`docs/THREEJS_RULES.md`、`GAME_DESIGN.md`、`PROGRESS.md` | ルール・数値・進捗を追記 |

## 追加するファイル構成

```
.claude/agents/            game-designer / combat-ai-programmer / technical-artist /
                           narrative-director / qa-reviewer / mobile-perf-engineer（各 1 ファイル）
.claude/skills/studio-*/   studio-concept / studio-prototype / studio-balance-check / studio-review（各 SKILL.md）
docs/STUDIO.md             役職一覧・担当ファイル範囲・引き継ぎ手順・スキップした項目
docs/ANIMATION.md          モデル/クリップ追加の契約（クリップ名・別名・書き出し手順）
src/config/ai.js           操舵の数値の定義元
src/core/gfx-cache.js      ジオメトリ/マテリアルの共有レジストリ
src/core/dispose.js        disposeTree()（共有物は破棄しない）
src/core/perf-budget.js    renderer.info の予算判定（純関数）+ ?debug 表示
src/enemies/ai/            steer-core / avoid-walls / flank / pursue-steered / pursue-legacy / giveup
src/animation/             states / resolve-state / controller / adapters/procedural / adapters/mixer / attach
tests/core/                ai-steer / ai-avoid / ai-flank / anim-controller / anim-mixer / gfx-dispose /
                           perf-budget .test.mjs
```

各ファイルは 1 責務・300 行以内（見込みは 40〜140 行）。

---

## Task 1: スタジオ体制とワークフロースキル

**Files:**
- Create: `.claude/agents/{game-designer,combat-ai-programmer,technical-artist,narrative-director,qa-reviewer,mobile-perf-engineer}.md`、`.claude/skills/studio-{concept,prototype,balance-check,review}/SKILL.md`、`docs/STUDIO.md`
- Modify: `CLAUDE.md`（「スタジオ体制」節を約 15 行追加。既存ルールは削らない）

**Interfaces:**
- Produces: Task 2〜6 が引用する「役職 → 担当ファイル範囲」表（`docs/STUDIO.md`）と `studio-review` のチェック項目。

- [ ] **Step 1: 役職ファイルを書く。** Claude Code サブエージェント形式（frontmatter に `name` / `description` / `tools`）。各役職に「担当ファイル範囲」「触らない範囲」「完了時に更新する文書」を書く。例: `narrative-director` は `src/story/**`・`docs/STORY_BIBLE.md` のみ、`combat-ai-programmer` は `src/enemies/**`・`src/player/melee.js`・`src/config/{enemies,ai}.js`、`technical-artist` は `src/animation/**`・`src/styles/**`・`src/world/atmosphere.js`、`mobile-perf-engineer` は `src/core/**` の描画系、`game-designer` は `docs/GAME_DESIGN.md`・`src/config/**` の数値、`qa-reviewer` は `tests/**` と受け入れ確認（実装は書かない）。
- [ ] **Step 2: スキル 4 本を書く。** 名前は superpowers と衝突しないよう `studio-` 接頭辞。`studio-concept`（企画 → GAME_DESIGN 草案 → 承認）、`studio-prototype`（フラグ付きの捨てコードで検証し、採用時に正規ファイルへ分割して移す）、`studio-balance-check`（`src/config/*.js` の数値を読み、変更案と理由を GAME_DESIGN/PROGRESS に記録）、`studio-review`（CLAUDE.md の行数・bus 契約・`?nostory`・iOS 項目のチェックリスト）。各手順は superpowers の `brainstorming` / `writing-plans` / `verification-before-completion` を**呼ぶ**形にし、置き換えない。
- [ ] **Step 3: `docs/STUDIO.md` を書く。** 役職表、担当範囲表、引き継ぎ手順、優先順位（CLAUDE.md ＞ studio スキル ＞ superpowers ＞ デフォルト）、**スキップした項目**（参照元にある常駐/ローカル専用の仕組み、フック、ステータスライン等。この環境で動かさない旨）を書く。サブエージェント起動はユーザーの依頼があるときだけ、それ以外は役職を「確認の視点」として 1 セッション内で使う、と明記。
- [ ] **Step 4: CLAUDE.md に節を追加。** 内容は「役職と担当範囲は docs/STUDIO.md」「新機能は `studio-concept` → `writing-plans`」「完了前に `studio-review`」「優先順位」。既存の表・絶対ルールは変更しない。
- [ ] **Step 5: 検証。** `grep` で各 SKILL.md に `name:` と `description:` があること、Skill 一覧に `studio-*` が出ること（新規セッションで確認が必要な旨を報告に書く）、`npm run check:size` と `npm test` が従来どおり。
- [ ] **Step 6: Commit** `docs: スタジオ体制とワークフロースキルを追加`

## Task 2: モバイル描画最適化ルールと共通ユーティリティ

**Files:**
- Create: `src/core/gfx-cache.js`、`src/core/dispose.js`、`src/core/perf-budget.js`、`tests/core/gfx-dispose.test.mjs`、`tests/core/perf-budget.test.mjs`
- Modify: `docs/THREEJS_RULES.md`（「モバイル描画予算」節）、`CLAUDE.md`（Three.js 節に 6〜8 行）、`src/enemies/models.js`、`src/main.js`（`?debug` のみ）

**Interfaces:**
- Produces: `geo(key: string, make: () => BufferGeometry): BufferGeometry` / `mat(key: string, make: () => Material): Material`（同じ key は同一インスタンス）、`disposeAll(): void`；`disposeTree(obj: Object3D, opts?: { keepShared?: boolean }): void`（geometry / material / material が持つテクスチャを dispose。`gfx-cache` 管理物は既定で残す）；`BUDGET = { calls: 60, triangles: 60000, textureMB: 4, textureMaxPx: 1024 }`、`checkBudget(info, budget = BUDGET): { ok: boolean, over: string[] }`（`info` は `renderer.info` 互換のプレーンオブジェクト）。

- [ ] **Step 1: 失敗するテスト。** `gfx-dispose.test.mjs`: `geo('a', f)` を 2 回呼んで `f` が 1 回だけ実行され同一参照になる／`disposeTree` が geometry・material・map の `dispose` を各 1 回呼ぶ（スパイ）／`gfx-cache` 管理物は呼ばれない／`disposeAll` 後に再取得すると新規生成。`perf-budget.test.mjs`: `checkBudget({render:{calls:70,triangles:1000},memory:{textures:1,geometries:2}})` が `ok:false, over:['calls']`。
- [ ] **Step 2: 失敗確認** `node --test tests/core/gfx-dispose.test.mjs tests/core/perf-budget.test.mjs` → 未定義で FAIL。
- [ ] **Step 3: 実装。** 3 ファイルとも three 非依存（`dispose` は `.dispose` を持つ物に duck typing）。`perf-budget.js` の `?debug` 表示だけ DOM を触る別関数 `mountPerfLabel(renderer)` に分け、1 秒ごとにのみ更新（毎フレーム文字列生成しない）。
- [ ] **Step 4: ルール文書。** `THREEJS_RULES.md` に、予算（ドローコール ≤ 60 / 三角形 ≤ 6 万 / テクスチャ合計 ≤ 4MB・1 枚 ≤ 1024px、ミップマップ有効）、使い回し規則（同形状 8 個以上は `InstancedMesh`、静的メッシュは結合し `matrixAutoUpdate = false` + `updateMatrix()`）、破棄規則（生成した側が `dispose`、`disposeTree` を使う）、禁止（影、`MeshStandardMaterial` の既定使用、毎フレーム `new`、フルスクリーンの重いフィルタ）、iOS 向け（`webglcontextlost` の扱い）を 1 画面分で書く。CLAUDE.md には要約と `docs/THREEJS_RULES.md` への参照だけ。
- [ ] **Step 5: 既存コードの監査と適用。** `grep -rn "new [A-Za-z]*\(Material\|Geometry\)" src` と `grep -rn "new \(Vector3\|Color\|Quaternion\)" src` の結果を、update 経路かどうかで仕分け。`enemies/models.js` の `bodyMaterial` 等を `mat()` 経由にし、静的ワールドのメッシュ（`build-world.js` の結合メッシュ、窓、地面）に `matrixAutoUpdate = false` を設定。update 経路で毎フレーム生成している箇所が見つかれば使い回しに直す（見つからなければ「なし」と報告）。リスタート時にシーンを作り直す経路があれば `disposeTree` を通す。`webglcontextlost` で `preventDefault()` して、復帰不能なら「再読み込み」案内を HUD に出す（実装は 15 行以内）。
- [ ] **Step 6: 検証。** テスト合格、`npm run build`、Playwright で `?debug` を開き `renderer.info` が予算内（現状は 20〜40 コールのはず）であること、既存の描画が変わっていないこと（スクリーンショット比較）。
- [ ] **Step 7: Commit** `perf: モバイル描画予算とキャッシュ/破棄ユーティリティ`

## Task 3: yuka 導入と壁回避（操舵コア）

**Files:**
- Create: `src/config/ai.js`、`src/enemies/ai/steer-core.js`、`src/enemies/ai/avoid-walls.js`、`src/enemies/ai/pursue-legacy.js`、`src/enemies/ai/giveup.js`、`tests/core/ai-avoid.test.mjs`、`tests/core/ai-steer.test.mjs`
- Modify: `package.json` / lock（`npm install yuka@0.7.8 --save-exact`）、`src/enemies/base.js`

**Interfaces:**
- Consumes: `Enemy` の `x,y,z,yaw,radius,h,cfg,canClimb,ignoreLedge,hunt`、`ctx.collision`（`overlaps` / `groundY` / `segmentBlocked`）、`ctx.safezones.contains`。
- Produces:
  - `AI`（`config/ai.js`）: `{ useSteering: true, refreshHz: 20, feeler: { min: 1.2, max: 4, angle: 0.61, commit: 0.8 }, weight: { avoid: 2, seek: 1, flank: 1, separation: 1.2 }, flank: { ringMin: 2.5, ringMax: 8, directBelow: 6 }, sepRadius: 2.5 }`（すべて初期案。`?legacyai` で `useSteering = false`）。
  - `probeFeelers(e: Enemy, ctx, dx: number, dz: number, out: { left: number, center: number, right: number }): typeof out`（各方向で障害物/崖/UV までの自由距離 m）。
  - `class AabbAvoidBehavior extends SteeringBehavior`（yuka）: `calculate(vehicle, force, delta)` が障害物の少ない側へ横向きの力を返し、全方向が塞がれたら自由距離の大きい側を `commit` 秒だけ固定（振動防止）。**yuka 標準の ObstacleAvoidanceBehavior は球の障害物専用で、幅 22m のビルには合わないため使わない**（この判断を `docs/STUDIO.md` と PROGRESS の決定事項に記録）。
  - `steerDir(e: Enemy, ctx, dt: number, out: { x: number, z: number }): typeof out`（目標方向の単位ベクトル。0.05s 間隔でのみ再計算し、その間は前回値を返す）。`releaseSteer(e)`。
  - `pursueLegacy(e, dt, ctx): void`（現行 `pursue` を**そのまま移動**）、`updateGiveUp(e, dt, d): void`（現行の `blockT` 判定を共通化）。

- [ ] **Step 1: 失敗するテスト。** `ai-avoid.test.mjs`（`tests/core/enemy-ai.test.mjs` と同じ最小ワールド）: ① コの字の壁（開口が敵と反対側）の内側に置いたバイターが 25 秒以内にプレイヤー 3m 以内へ達する、`pursueLegacy` との比較結果も `console.log` で出す（比較で改善が出なくても結果をそのまま報告する）。② 回り込み中の 30 秒間、どの瞬間も `groundY` が現在の足元より 2.2m 以上低くならない（屋上の縁から落ちない）。③ UV ゾーン（`contains` が真の矩形）に一度も入らない。④ `probeFeelers` が壁の真正面で `center < left && center < right` を返す。`ai-steer.test.mjs`: `steerDir` が 0.05s 未満の連続呼び出しで同じ値を返す／`ctx` に `chasers` が無くても動く。
- [ ] **Step 2: 失敗確認** → FAIL（モジュール未定義）。
- [ ] **Step 3: 導入。** `npm install yuka@0.7.8 --save-exact`、`npm audit` が 0 件であること、`npm run build` で yuka が必要部品のみ入っている（JS 増分 gzip 約 19KB）ことを確認。
- [ ] **Step 4: 実装。** `pursueLegacy` / `giveUp` を既存コードから**移動**（挙動不変）。`base.js` の `pursue` は `(AI.useSteering ? pursueSteered : pursueLegacy)(this, dt, ctx)` に置換（`pursueSteered` は Task 4 で追加、この Task では `useSteering` を一時的に false にして既存テストを守る）。ハンター/ボス（`canClimb`）は壁を障害物として扱わない（登るため）。
- [ ] **Step 5: 合格確認** `npm test`（既存 50 件 + 新規）、`npm run check:size`。
- [ ] **Step 6: Commit** `feat(ai): yuka 導入と AABB 壁回避の操舵コア`

## Task 4: 包囲・分離・追跡の統合

**Files:**
- Create: `src/enemies/ai/flank.js`、`src/enemies/ai/pursue-steered.js`、`tests/core/ai-flank.test.mjs`
- Modify: `src/enemies/spawner.js`（`ctx.chasers`）、`src/enemies/base.js`（`AI.useSteering` を既定 true に）、`src/config/ai.js`、`src/main.js`（`?legacyai` の解釈のみ）

**Interfaces:**
- Consumes: Task 3 の `steerDir` / `AabbAvoidBehavior` / `updateGiveUp` / `pursueLegacy`。
- Produces: `slotAngle(e: Enemy, chasers: Enemy[]): number`（追跡者の安定した並びから決める環上の角度。同じ敵は同じ角度）、`flankTarget(e, player, chasers, out): typeof out`（距離 `directBelow` 以下はプレイヤー直進、それ以外は半径 `clamp(d*0.5, ringMin, ringMax)` の環上の点。ランナー/バイターのみ、ハンター/ボスは `PursuitBehavior` 相当でプレイヤーの速度を先読みして直進）、`pursueSteered(e, dt, ctx): void`（`pursueLegacy` と同じ契約: 1 歩動く、`stuckT`/`blockT` を更新、諦め判定は共通）。

- [ ] **Step 1: 失敗するテスト。** `ai-flank.test.mjs`: ① バイター 3 体を同じ距離 10m・別方向に置いて 8 秒走らせると、プレイヤーから見た角度の最大差が 60° 以上。② 追跡中の 4 体の最小ペア距離が 10 秒後に 0.6m 以上（重ならない）。③ 12 体 × 600 フレームの `update` 合計時間を計測して出力し、1 体 1 フレーム平均が 0.05ms 未満（遅い環境で不安定なら閾値でなく結果の報告にする）。④ 既存の「登れない高さで 3.5 秒で諦める」「増援は諦めない」「ハンターは壁を登る」テストが無修正で合格（`AI.useSteering = true` で）。
- [ ] **Step 2: 失敗確認** → FAIL。
- [ ] **Step 3: 実装。** 分離は yuka の `SeparationBehavior`（`vehicle.neighbors` に `ctx.chasers` の近傍 Vehicle を詰める。`EntityManager` は使わない）。合成は `SteeringManager` の重み付き和（`AI.weight`）。`pursueSteered` は操舵方向を `walkTo` 風に 1 歩へ変換し、**詰まりが 0.6 秒続いたら `sideT` の壁沿い回り込み（旧ロジック）に切り替える二重の安全網**を残す。`spawner.update` は `chasers` を使い回し配列（`length = 0` で再利用）で作る。
- [ ] **Step 4: 合格確認** `npm test`、`npm run check:size`、`?legacyai` で従来動作に戻ること。
- [ ] **Step 5: ブラウザ確認。** Playwright（iPhone 横向き）で、ビル脇に立ってバイター/ランナーを 30 秒追わせ、壁に張り付いたままの敵がいないこと、コンソールエラー 0、FPS を相対比較（`?legacyai` との差）。
- [ ] **Step 6: Commit** `feat(ai): 包囲・分離・追跡を yuka 操舵で統合`

## Task 5: アニメーション状態の標準化（純ロジック）

**Files:**
- Create: `src/animation/states.js`、`src/animation/resolve-state.js`、`src/animation/controller.js`、`tests/core/anim-controller.test.mjs`

**Interfaces:**
- Produces:
  - `ANIM`（`IDLE|WALK|RUN|ATTACK|FLINCH|HIT|DIE|CLIMB|SCREAM`、値は小文字文字列）、`STATE_META[state] = { loop: boolean, priority: number, minT: number, fade: number }`（優先度 DIE 9 ＞ FLINCH 7 ＞ HIT 6 ＞ SCREAM 5 ＞ ATTACK 5 ＞ CLIMB 3 ＞ RUN 2 ＞ WALK 1 ＞ IDLE 0。初期案）。
  - `canonicalClip(name: string): string | null`（`Idle`/`idle_01`/`Zombie Run` 等の別名を `ANIM` 値へ。大文字小文字・区切り・数字サフィックスを無視）。
  - `resolveAnimState(e): string`（敵のフィールドから決める純関数: `state==='dying'`→DIE、`climbing`→CLIMB、`screamT>0`→SCREAM、`stagger>0`→FLINCH、`hitT>0`→HIT、`attackT>0`→ATTACK、`speed` で 0.3 未満 IDLE / 4 未満 WALK / それ以上 RUN）。
  - `class AnimController { update(dt, want): { state, prev, changed, fade }; reset(): void }`（ワンショット状態は `minT` の間は割り込み不可、ただし高優先度は割り込み可。DIE は `reset()` まで終端）。

- [ ] **Step 1: 失敗するテスト。** `anim-controller.test.mjs`: ① ATTACK 中（0.1s）に WALK を要求しても ATTACK のまま、`minT` 経過後に WALK へ。② ATTACK 中に FLINCH を要求すると即 FLINCH。③ DIE 後に何を要求しても DIE のまま、`reset()` 後に IDLE から再開（プール再利用）。④ 同じ状態の要求で `changed === false`。⑤ `canonicalClip('Zombie_Run_01') === 'run'`、未知名は `null`。⑥ `resolveAnimState` が `{state:'dying'}` で DIE、`{stagger:0.2, hitT:0.2}` で FLINCH、`{speed:5}` で RUN。
- [ ] **Step 2: 失敗確認** → FAIL。
- [ ] **Step 3: 実装。** three 非依存・状態は Controller 内の数値のみ（毎フレーム生成なし。`update` の戻り値は内部の使い回しオブジェクト）。
- [ ] **Step 4: 合格確認** テスト合格、`npm run check:size`。
- [ ] **Step 5: Commit** `feat(anim): 状態定義と状態遷移コントローラ`

## Task 6: アダプタと敵への接続、文書

**Files:**
- Create: `src/animation/adapters/procedural.js`、`src/animation/adapters/mixer.js`、`src/animation/attach.js`、`tests/core/anim-mixer.test.mjs`、`docs/ANIMATION.md`
- Modify: `src/enemies/base.js`（末尾の姿勢計算と dying 分岐を置換、`hitT` と `speed` を追加）、`src/enemies/howler.js`

**Interfaces:**
- Consumes: Task 5 の `AnimController` / `resolveAnimState` / `canonicalClip`。
- Produces:
  - `class ProceduralAdapter { constructor(mesh: Object3D); apply(out, e, dt): void }`（現行の弾み・前傾・怯み傾き・死亡の倒れ・叫びの拡縮と**同じ数値**で再現）。
  - `class MixerAdapter { constructor(root: Object3D, clips: AnimationClip[]); play(out): void; dispose(): void }`（クリップを `canonicalClip` で解決。`attack`/`hit`/`flinch`/`die`/`scream` は `LoopOnce` + `clampWhenFinished`、他はループ。欠落時の連鎖: RUN→WALK→IDLE、ATTACK→IDLE、FLINCH→HIT→IDLE、CLIMB→WALK。`play` はクロスフェードのみで `AnimationMixer.update` は呼び出し側が毎フレーム 1 回）。
  - `Enemy#setModel(root: Object3D, clips: AnimationClip[]): void`（箱メッシュを非表示にして `MixerAdapter` へ切り替え。呼ばなければ現在の見た目のまま）。
  - GLB 読み込みは `docs/ANIMATION.md` の手順のみ（`three/addons/loaders/GLTFLoader.js` を使う動的 import の例を文書に書く。現時点でモデルは追加せず、バンドルにも入れない）。

- [ ] **Step 1: 失敗するテスト。** `anim-mixer.test.mjs`（`THREE.AnimationClip` / `Object3D` を Node で合成）: ① 名前 `Idle` / `Walk` だけのクリップ群で RUN を要求すると WALK のアクションが再生される。② `die` は `LoopOnce`、`clampWhenFinished === true`。③ `dispose()` 後は全アクションが停止し `mixer` のキャッシュが空。④ 同じ敵の `spawn()` を 100 回繰り返してもアクション数が増えない。
- [ ] **Step 2: 失敗確認** → FAIL。
- [ ] **Step 3: 実装。** `Enemy` に `anim = new AnimController()` を持たせ、`update` の末尾で `resolveAnimState(this)` → `anim.update` → アダプタ適用。`hurt()` で `hitT = 0.25`、`update` で水平移動量から `speed` を算出（`Math.hypot` のみ、生成なし）。`spawn()` で `anim.reset()` と `hitT = 0`。Howler の叫び拡縮は `SCREAM` 状態の `procedural` ポーズに移す。
- [ ] **Step 4: 回帰確認。** 既存の `enemy-ai` テスト合格。Playwright で、敵のキック吹き飛ばし・被弾・死亡・叫び・壁登りで姿勢が従来と同じ（同条件のスクリーンショットを前後で比較）、コンソールエラー 0。
- [ ] **Step 5: 文書。** `docs/ANIMATION.md` にクリップ名規約（`idle` `walk` `run` `attack` `flinch` `hit` `die` `climb` `scream`）、別名表、ルートモーション無効・スケール 1・ボーン名の注意、欠落時のフォールバック、`setModel` の呼び方、テスト用の最小クリップの作り方を書く。
- [ ] **Step 6: Commit** `feat(anim): procedural/mixer アダプタと敵への接続`

## Task 7: 文書更新と総合回帰

**Files:**
- Modify: `docs/GAME_DESIGN.md`（「敵 AI」に操舵の数値と包囲の説明）、`docs/PROGRESS.md`、`CLAUDE.md`（コード構成に `animation/`・`enemies/ai/` を追記）

- [ ] **Step 1: 文書更新。** GAME_DESIGN に `config/ai.js` の数値表。PROGRESS に完了タスク、決定事項（yuka は操舵のみで移動は既存 AABB、球障害物は使わない理由、`?legacyai`、スキップした参照元の項目）、未解決課題（参照 3 リポジトリは未読、実機未確認）。
- [ ] **Step 2: 総合検証（全部実行して結果をそのまま報告）。** `npm test`（既存 50 件 + 新規）、`npm run check:size`、`npm run build`、`npm audit`、Playwright（iPhone 横向き）で ① 通常起動 ② `?nostory` ③ `?legacyai` ④ 第 1 章開始〜チェックポイント〜CONTINUE の復元 ⑤ 護衛・防衛・ボスの既存シナリオを再実行、すべてコンソールエラー 0。`renderer.info` と FPS を計測。
- [ ] **Step 3: 報告。** 実機 iOS は未確認、ヘッドレス FPS は相対値、参照 3 リポジトリの内容は読めていないこと、`studio-*` スキルとエージェントは新規セッションで読み込まれることを明記。
- [ ] **Step 4: Commit & push** `docs: スタジオ/最適化/AI/アニメの導入を記録`

## 実行順序と依存

Task 1 → 2 → 3 → 4 → 5 → 6 → 7。Task 3・4 と 6 はどちらも `enemies/base.js` を編集するため**直列**で進める（並列にしない）。Task 1・2 は他に依存しない。

## 先にあるグラフィック計画との関係

`docs/superpowers/plans/2026-12-15-graphics-animation.md`（承認待ち）の「ボーン付きキャラ + AnimationMixer」は、この計画の `MixerAdapter` に載せる形に縮小できる。質感・ポストプロセス・カメラ演出はそのまま別計画で、この計画では触らない。

## 確認したいこと（既定値で進めますが、変更があれば指示ください）

1. **参照リポジトリの扱い:** `Claude-Code-Game-Studios` / `threejs-skills` / `3D-Game-Template-Ultimate` は GitHub 権限外で読めません。上の計画は、各リポジトリの趣旨（専門役職・手順スキル、モバイル描画最適化、アニメ状態管理）に沿って私が設計した**互換の小型版**です。元の役職名や手順をそのまま使いたい場合は、該当ファイルを `docs/reference/` にコピーして置いてください。
2. **yuka の使い方:** 操舵ベクトルの計算だけに使い、NavMesh・物理・移動は使いません（AABB 衝突と屋上の壁登りを守るため）。
3. **`?legacyai`:** 従来 AI に戻せる確認用フラグを残します（`?nostory` と同じ位置づけ）。
