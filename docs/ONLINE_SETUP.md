# オンライン機能（お問い合わせ・BAN・メッセージ・バグ報告の報酬武器）セットアップ

ゲームとは別のサイト（管理サイト）から、お問い合わせの確認・BAN・メッセージ配信・武器のプレゼントを行う仕組み。
Cloudflare Workers + D1（SQLite）で動く。**本番へのデプロイはこの開発環境からはできない**ので、以下をあなたの Cloudflare で行う。

## 構成

| 部品 | 場所 | 役割 |
|---|---|---|
| 公開 API（`nightfall-api`） | `backend/api/` | ゲームが呼ぶ。問い合わせ受付・受信箱・プレゼント受け取り。管理用の経路は無い |
| 管理サイト（`nightfall-admin`） | `backend/admin/` | 運営だけが使う。パスワードでログイン |
| D1 データベース（`nightfall`） | `backend/migrations/` | 2 つの Worker が同じものを使う |
| ゲーム側 | `external/nightfall-html/addons/online-*.js` | 接続先が空ならオフ（今までどおり） |

## 公開済みの状態（2026-12-17）

| 部品 | URL |
|---|---|
| 受付係（公開 API） | https://nightfall-api.ru540044.workers.dev |
| 管理サイト | https://nightfall-admin.ru540044.workers.dev |
| ゲーム | https://nightfall-runner.ru540044.workers.dev（`release/online-config.json` の `api` に上の受付係を設定済み） |

- 管理サイトのパスワード（`ADMIN_PASSWORD`）と `SESSION_SECRET` は、Cloudflare の Secret として登録済み。リポジトリには入っていない。変更するときは、Cloudflare の画面（Worker → Settings → Variables and Secrets）か `npx wrangler secret put` で上書きする。
- 公開 API の `ALLOWED_ORIGINS` は、ゲームの URL だけに絞ってある。ゲームの URL を変えたら、`backend/api/wrangler.jsonc` を書き換えて再デプロイする。
- 再デプロイ: `cd backend/api && npx wrangler deploy`、`cd backend/admin && npx wrangler deploy`（`CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` が必要）。

## 手順（Cloudflare 側）

1. **D1 を作る**: 作成済み（名前 `nightfall`、ID `7d530134-7bfa-4c5d-825c-3d9c17214e3f`）。作り直す場合は `cd backend && npx wrangler d1 create nightfall`。
2. **ID を 2 か所に書く**: 設定済み（`backend/api/wrangler.jsonc` と `backend/admin/wrangler.jsonc` の `database_id`）。別の D1 を使うときだけ、同じ値に書き換える。
3. **テーブルを作る**: 作成済み（8 テーブル + 適用記録 `d1_migrations`）。もう一度 `migrations apply` を流しても、0001 は適用済みとして飛ばされる。
4. **管理サイトのシークレットを入れる**（値はリポジトリに書かない。長くて推測されにくいものにする）:
   - `cd backend/admin && npx wrangler secret put ADMIN_PASSWORD`
   - `npx wrangler secret put SESSION_SECRET`（32 文字以上のランダムな文字列）
5. **ゲームの URL を許可する**: `backend/api/wrangler.jsonc` の `ALLOWED_ORIGINS` を、ゲームの URL（例 `https://nightfall-runner.<あなた>.workers.dev`）だけにする。`*` のままだと、どのサイトからも API を呼べる。
6. **2 つの Worker を出す**: `cd backend/api && npx wrangler deploy` と `cd backend/admin && npx wrangler deploy`。Cloudflare の Workers Builds を使う場合は、ルートディレクトリをそれぞれ `backend/api`、`backend/admin` にして別プロジェクトにする。
7. **ゲームに接続先を教える**: `external/nightfall-html/release/online-config.json` の `"api"` を、公開 API の URL（`https://nightfall-api.<あなた>.workers.dev`）にして、ゲームを再デプロイする。空のままならオンライン機能は出ない。
8. （任意・推奨）管理サイトの前に **Cloudflare Access**（メール認証）を置くと、パスワードに加えてもう 1 枚の壁になる。

## ローカルで試す（本番にはつながない）

```
cd backend && npm install
node --test tests/shared.test.mjs tests/admin-pro.test.mjs   # 純ロジック（集計・CSV・一括・アニメ 120 個の整合）
node tests/e2e-local.mjs                  # API + 管理 API の統合（wrangler dev でローカル D1）
NODE_PATH=$(npm root -g) node tests/ui-local.cjs           # 管理サイトの画面
NODE_PATH=$(npm root -g) node tests/ui-pro-local.cjs       # 高機能版（1,000 件・一括操作・パレット・CSV・アニメ図鑑）
NODE_PATH=$(npm root -g) node tests/game-online-local.cjs  # ゲーム ↔ API ↔ 管理 の通し
```

手で触るときは、`npm run dev:api`（8787）と `npm run dev:admin`（8788）を別々に起動し、`backend/admin/.dev.vars` に `ADMIN_PASSWORD=...` と `SESSION_SECRET=...` を書く（このファイルは git に入らない）。
ゲームは、ローカルのページに限り `?nrapi=http://127.0.0.1:8787` で接続先を上書きできる。

## 管理サイトの機能（2026-12-18 追加）
- ダッシュボード: 7/14/30 日の推移グラフ、直近の出来事。受信トレイ: 絞り込み・並べ替え・ページ送り・一括変更（10 秒間は「元に戻す」）・保存した絞り込み。
- Ctrl/Cmd+K のコマンドパレット、`g` → `i` などのショートカット、`/` で検索。返信テンプレートはブラウザに保存。
- 30 秒ごとの自動更新（画面が見えている間だけ）。CSV/JSON の書き出しには連絡先・診断情報を含めない。
- アニメ図鑑（`#/anims`）に 120 個。再生成は `node backend/scripts/gen-anims.mjs`（`npm test` が定義との一致を検査）。

## BAN の仕組み（期間は自動）

- 段階: 1 日 → 3 日 → 7 日 → 30 日 → 無期限。段階 = 過去 180 日の BAN 回数 + 重さ（スパム 1・迷惑行為 2・不正 3・悪質 4）。重いほど最初から長くなる。
- 運営が日数や「無期限」を手動で指定することもできる。BAN 前に、期間のプレビューが出る。
- BAN 中は、オンライン機能が止まり、**ゲーム本体も全画面の表示で止まる**（理由と期限つき）。期限が来ると自動で戻る。端末の時計を進めても、サーバー時刻で数えるので期限は短くならない。
- オフラインで起動しても、前回のサーバーの BAN 情報が端末に残っているので、期限まで止まる。

## プレゼント（武器）

- 運営がバグ報告の画面から「この報告者にプレゼントを付与」すると、報告者の端末に届く。武器の種類・強さに上限は設けていない（ゲームにある 50 種から選ぶ）。
- 受け取りは 1 回だけ。同時に押しても 1 回しか成功しない。持ち物が満杯（20 本）のときは受け取りを断り、未受領のまま残る。
- 引換コード（`XXXX-XXXX-XXXX`）も発行できる。コードは 1 回だけ使え、取り消せる。

## 限界（正直に）

- **BAN は回避できる。** ログインの無いゲームなので、プレイヤーは端末ごとの匿名 ID で識別している。ブラウザのデータを消す・別のブラウザを使うと、別人として戻れる。完全には防げない。
- **武器の付与は、記録と二重受け取りの防止まで。** セーブはブラウザ内にあるので、自分で武器を作る改造までは防げない。
- 本番に出す前の動作確認は、この環境ではローカルまで。実機の iPhone / iPad での確認はしていない。

## プライバシー

- 名前・メールなどの個人情報は集めない。フォームにも「個人情報は書かない」と明記している。
- 診断情報（画面サイズ・ブラウザの種類・Lv など）は、送信者が同意のチェックを入れたときだけ送る。
- IP アドレスは、回数制限のために「日替わりの塩で混ぜたハッシュ」として一時的に使うだけで、保存しない。
- 解決済み・却下の報告は 90 日後に自動で消える（毎日 3:17 UTC の掃除）。
