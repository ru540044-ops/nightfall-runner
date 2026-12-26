# 天下布武（将軍ゲーム）段階 1 実装計画

**Goal:** 更地から城を建て、物資を集め／奪い、敵の総攻撃をしのぐ、iPhone / iPad 向けのゲーム。
**承認:** 2026-12-26「Aで進んで」（軍師型）。追加の依頼 = 敵将は切腹か登用を選ぶ、物資は敵から奪うか森などで自分で取る。
**段階:** 1 = この計画（1 つの城）／2 = 日本地図と天下統一／3 = 家臣・忍者・鉄砲・騎馬・季節・城の進化。

## Global Constraints
- 新しいフォルダ `shogun/`。`src/`・`openworld/`・`external/nightfall-html/`（出力先以外）は触らない。
- `three@0.187.0` のみ。追加の依存なし。`docs/THREEJS_RULES.md` に従う。DPR ≤2、ドローコール ≤60、三角形 ≤60k。
- 1 ファイル 300 行以内。タップ 44pt 以上。Pointer Events。`100dvh` と safe-area。
- ゲームの計算（core / world / play）は DOM と three に依存しない。
- 架空の武将名。血は出さない。切腹は暗転と文だけ。
- 保存は localStorage `shogun-save-v1`。
- 出力は `external/nightfall-html/release/shogun/`（`npm run sg:build`、コミットする）。

## ファイルと責務（shogun/src/）
| ファイル | 責務 |
|---|---|
| core/config.js | 数値の定義元（建物・兵・資源・攻撃） |
| core/rng.js | 種つき乱数 |
| core/save.js | 保存と読み込み |
| world/map.js | 36×36 のマス（草・森・岩山・川） |
| world/build.js | 置ける場所・値段・建物の一覧・壊れる |
| world/path.js | 本陣への道（壁は「壊して通る」重いコスト） |
| play/game.js | 状態と `tick(dt)`、まとめ役 |
| play/workers.js | 村人が森・岩山へ行き、木と石を運ぶ |
| play/army.js | 部隊（足軽・弓）と命令（移動・守れ・突撃） |
| play/enemies.js | 敵の出現と動き、敵将、荷駄隊 |
| play/combat.js | 当たりと損害 |
| play/waves.js | 小攻め・総攻撃の予定と予告 |
| play/captives.js | 捕らえた敵将: 切腹 / 登用 |
| render/*.js | 舞台・地形・建物・人（InstancedMesh）・カメラ |
| input/touch.js | 1 本指で移動・2 本指で拡大・タップ |
| ui/*.js, ui/style.css | 資源・建築・部隊・敵将の選択・題と勝敗の画面 |
| audio/sound.js | 太鼓・法螺貝などの生成音 |
| main.js | 配線 |

## Tasks（テストを先に書く。`node --test tests/shogun/*.test.mjs`）
1. **地図と建築**: `createMap(seed)`、`canPlace(state,type,x,z)`、`place(state,type,x,z)`。テスト: 本陣の周りは草／建物の上・川には置けない／資源が足りないと置けず減らない。
2. **物資**: `sendWorker(state,x,z)`、`tickWorkers(state,dt)`。テスト: 森に送ると木が増える／木が尽きたマスは草になる／田は米を増やす。
3. **道と敵**: `flowField(state)`。テスト: 壁で囲んでも全マスから道がある／敵は壁を壊して進む。
4. **部隊と戦い**: `recruit(state,kind)`、`order(state,id,cmd)`。テスト: 守る部隊は近い敵だけ追う／突撃は遠くても向かう／倒した敵は物資を落とす。
5. **攻撃の波と勝敗**: テスト: 3 回ごとに総攻撃（四方から・予告あり）／本陣が落ちたら負け／天守がある状態で総攻撃を退けたら勝ち（続けて遊べる）。
6. **敵将の処遇**: `decide(state, 'seppuku'|'recruit')`。テスト: 切腹 = 威信と金、登用 = 家臣が増え部隊が強くなる、米が足りないと登用できない。
7. **保存**: テスト: 保存→読み込みで同じ状態、壊れたデータは新規。
8. **画面**: 描画・操作・UI・音。検証: iPhone 横/縦・iPad の Playwright で、建てる→村人→部隊の命令→総攻撃→敵将の選択を通し、エラー 0・描画回数を確認。
9. **仕上げ**: `npm test`・`check:size`（shogun/src を追加）・`sg:build`・PROGRESS / GAME_DESIGN / CLAUDE.md 更新・push。

## 影響範囲
package.json（`sg:dev` `sg:build`）と check-file-size.mjs（対象に 1 つ追加）だけ。既存のゲームは変わらない。

## Review Focus
- 本陣を壁で完全に囲む → 敵は壊して入る（固まらない）
- 指を動かした時に誤って建てない
- 敵将の選択中は時間が止まる
- アプリを裏にして戻っても時間が飛ばない（dt 上限）
- 資源 0・村人 0 でも詰まない（村人は無料で送れる）
