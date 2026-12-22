// 人が住む街 6 か所（豪華 3・貧しい 3）の表（純データ）。site-list.js の集落と同じしくみに載る。建物は site-rich*.js / site-poor*.js。
// cls: rich / poor（服・台詞・店・寄付が変わる）。opt の、ここだけの指定:
//   area = 建物の場所 [x, z, 幅, 奥行]（集落の中心から。露店やテントを置かず、住人も入らない。壁の当たり判定は建物の部品が持つ）
//   posts = 建物の中などに立つ人 [役, x, z, 向き] / extra = 寄付が 3 段階目になると来る人 / wall = 外の壁の高さ / spread = 住人が散らばる広さ
//   noStore = スーパーなし / noFire = まん中のたき火なし / tidy = 外の壁ぎわの木箱なし / far = 遠くからも見える
const quad = (list) => list.flatMap(([x, z]) => [[x, z], [-x, z], [x, -z], [-x, -z]]);

/** 星見ヶ丘の邸宅 [x, z]。門は、まん中の通り（z = 0）の側 */
export const VILLAS = quad([[70, 26.5], [27.5, 67.5], [70, 67.5]]);
/** 別荘地の山小屋 [x, z] */
export const CABINS = [[31, -30], [68, -30], [31, -68], [68, -68], [-31, 34], [-68, 34], [-31, 70], [-68, 70], [-68, -28]];
/** ベイサイドのタワー [x, z, 高さ, 色, 名前] */
export const TOWERS = [[46, -42, 88, 0xd9dbd8, 'オーシャン・ワン'], [46, 42, 74, 0xc9b99a, 'サンセット・コート'], [-46, 42, 62, 0x9aa7ad, 'ハーバー・スイート']];
/** 団地の棟 [x, z, 廊下の向き, 号棟]（長さ 44・奥行 10） */
export const BLOCKS = [[50, -28, 1, 1], [50, -66, 1, 2], [50, 30, 1, 3], [50, 68, 1, 4], [-50, 30, 1, 5], [-50, 68, 1, 6]];
/** トタン小屋の区画 [x, z, 階の数, 種]。広場と十字の通りをあけて、すき間だらけに並べる */
export const SHACKS = (() => {
  const out = []; let s = 7331; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let a = 0; a < 7; a++) for (let b = 0; b < 8; b++) {
    const x = sx * (9.4 + a * 8.6), z = sz * (9 + b * 8.4), v = r(), k = r(); if ((a < 1 && b < 1) || (a < 2 && b < 2 && v < 0.5) || (sx > 0 && sz < 0 && a < 3 && b < 3) || v < 0.26 || Math.abs(x) > 64) continue;
    out.push([x, z, k < 0.42 ? 1 : k < 0.82 ? 2 : 3, 100 + out.length * 7]);
  }
  return out;
})();
/** 川べりの小屋 [x, z, 形 0..3]。川は z = 26〜46（通りの所だけ土の橋） */
export const HUTS = [[-20, -16, 0], [-36, -14, 1], [-52, -20, 2], [-70, -14, 3], [-26, -36, 1], [-44, -40, 0], [-64, -42, 2], [22, -40, 3], [40, -36, 0], [58, -42, 1], [72, -30, 2], [44, -14, 2], [62, -14, 0], [-22, 15, 2], [-42, 14, 0], [-62, 15, 1], [24, 15, 1], [46, 14, 3], [66, 15, 0], [-30, 55, 3], [-56, 55, 0], [30, 55, 1], [58, 55, 2]];
/** 寄付の 3 段階目で診療所が建つ空き地 [x, z, 幅, 奥行]（貧しい街ごと） */
export const PLOTS = { tinrow: [22, -22, 13, 11], danchi: [-26, -24, 14, 11], riverside: [23, -17, 13, 10] };

const plot = (id) => PLOTS[id], clinic = (id) => { const [x, z, , d] = plot(id); return [['doctor', x - 2.6, z + d / 2 + 1.4, 0], ['smith', x + 3.4, z + d / 2 + 1.4, 0]]; };
export const HOODS = [
  { id: 'starhill', cls: 'rich', name: '星見ヶ丘', kind: '高級住宅街', pop: 60, i0: -34, i1: -27, j0: -70, j1: -64, size: 'L', sub: 'STAR HILL',
    opt: { roles: [], homes: 0, tents: 0, farms: 0, wall: 3.2, noFire: 1, tidy: 1, spread: 80, area: [...VILLAS.map(([x, z]) => [x, z + Math.sign(z) * 3.5, 30, 22]), [27, -25, 24, 15], [-27, 25, 22, 14], [27, 25, 17, 17]],
      posts: [['merchant', 27, -30.2, 0], ['doctor', -31.5, 26, Math.PI], ['cook', -22.5, 26, Math.PI]] },
    about: '元は社長さんばかりの丘だ。壁の内側だけは、あの日の前と同じ朝が来る。……外の人には、悪いと思ってるよ。' },
  { id: 'bayside', cls: 'rich', name: 'ベイサイド・タワー', kind: 'タワー街', pop: 120, i0: 30, i1: 36, j0: 66, j1: 71, size: 'L', sub: 'BAYSIDE TOWERS',
    opt: { roles: [], homes: 0, tents: 0, farms: 0, wall: 3, noFire: 1, tidy: 1, spread: 66, far: 1, area: [...TOWERS.map(([x, z]) => [x, z, 32, 32]), [-50, -46, 40, 15]],
      posts: [['merchant', -60, -51.2, 0], ['cook', -40, -51.2, 0], ['doctor', 40, -47, 0]] },
    about: '上の階ほど静かでね、外の声も届かない。ロビーのエレベーターは、自家発電でちゃんと動いてるよ。' },
  { id: 'lakeside', cls: 'rich', name: '湖畔の別荘地', kind: '別荘地', pop: 40, i0: 56, i1: 63, j0: 14, j1: 20, size: 'L', sub: 'LAKESIDE LODGES',
    opt: { roles: [], homes: 0, tents: 0, farms: 0, wall: 2.2, tidy: 1, spread: 80, area: [...CABINS.map(([x, z]) => [x, z, 15, 16]), [50, 46, 76, 66], [-32, -62, 26, 16]],
      posts: [['merchant', -32, -63, 0], ['cook', -39, -63, 0], ['doctor', -25, -63, 0]] },
    about: '夏だけのつもりで来て、そのまま帰れなくなった人たちだ。湖の水がきれいなのだけが、救いだね。' },
  { id: 'tinrow', cls: 'poor', name: 'トタン横丁', kind: '横丁', pop: 150, i0: -53, i1: -48, j0: -19, j1: -14, size: 'L', sub: 'TIN ROW',
    opt: { roles: ['cook', 'merchant'], homes: 0, tents: 0, farms: 2, wall: 2.4, noStore: 1, spread: 58, area: [...SHACKS.map(([x, z]) => [x, z, 6.6, 6]), plot('tinrow')], extra: clinic('tinrow') },
    about: '壁の中に入れてもらえなかった者が、トタンを一枚ずつ持ち寄って作った町さ。雨の日はうるさいが、隣の声が聞こえるのは悪くない。' },
  { id: 'danchi', cls: 'poor', name: 'ひだまり団地', kind: '団地', pop: 120, i0: 46, i1: 53, j0: 48, j1: 54, size: 'L', sub: 'HIDAMARI ESTATE',
    opt: { roles: ['cook', 'merchant'], homes: 0, tents: 0, farms: 6, wall: 2.4, noStore: 1, spread: 78, far: 1, area: [...BLOCKS.map(([x, z]) => [x, z, 52, 14]), [-60, -58, 30, 26], [-62, -17, 54, 22], [50, -11, 46, 9], [50, 11, 46, 9], plot('danchi')], extra: clinic('danchi') },
    about: '取り壊すはずだった団地だ。エレベーターも水道も止まったが、日当たりだけは昔のままだよ。' },
  { id: 'riverside', cls: 'poor', name: '川べりバラック', kind: '集まり', pop: 50, i0: -30, i1: -24, j0: 44, j1: 48, size: 'L', sub: 'RIVERSIDE SHACKS',
    opt: { roles: ['cook'], homes: 0, tents: 6, farms: 3, wall: 1.5, noStore: 1, spread: 70, area: [...HUTS.map(([x, z]) => [x, z, 8, 7]), [42.6, 36, 73, 20], [-42.6, 36, 73, 20], plot('riverside')], extra: clinic('riverside') },
    about: '川に流れてきた物で暮らしてる。板も鍋も、名前の分からない犬もね。流されて来たのは、私らも同じだ。' },
];
