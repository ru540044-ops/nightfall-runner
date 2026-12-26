# サードパーティ素材

## Poly Haven（CC0 / パブリックドメイン）
`public/tex/` の画像は https://polyhaven.com の CC0 素材を 512px の webp に変換したもの（取得と変換は `scripts/fetch-polyhaven.py`）。クレジット表記は不要だが、出典を記録する。

| ゲーム内名 | Poly Haven ID | 用途 |
|---|---|---|
| ground | concrete_floor_01 | 路地の路面 |
| concrete | asphalt_04 | 屋上のコンクリート |
| panel | concrete_wall_008 | 壁（block） |
| brick | brick_wall_001 | 壁（brick） |
| plaster | damaged_plaster | 店舗の基壇 |
| rust | rusty_metal_02 | 金属の小物（P3 で使用予定） |
| planks | weathered_planks | 木板の橋（P3 で使用予定） |
| tin | corrugated_iron_02 | トタン（P3 で使用予定） |
| sky-sunset | belfast_sunset_puresky（HDRI） | 昼の空（2048×1024、簡易トーンマップ済み） |

各ファイルの接尾辞: `_d` 色 / `_n` 法線(OpenGL) / `_a` AO(R)・粗さ(G)・金属(B)。

## 天下布武（`shogun/`）で使う Poly Haven の素材（CC0 / パブリックドメイン）
色と大きさを直して `shogun/public/` に入れている（作る道具は `shogun/tools/`）。

| 用途 | Poly Haven ID |
|---|---|
| 質感（`layers.webp`・`layers-n.webp`） | `japanese_stone_wall` `grey_roof_tiles` `white_plaster_02` `dark_wooden_planks` `japanese_cedar_planks` `thatch_roof_angled` `rocky_terrain_02` `park_dirt` `forest_ground_04` `rock_face_04` `pebble_ground_01` |
| 空（`sky.webp`） | `kloofendal_48d_partly_cloudy_puresky` |
| 木と草の絵（`trees.webp`） | `fir_tree_01` `island_tree_02` `jacaranda_tree` `grass_medium_01` |
| 岩（`rocks.json`） | `boulder_01` `rock_07` `rock_moss_set_01` |
