// 跡地 10 か所の表（純データ）。はじめはゾンビの巣で、決まった数を倒すと人が住み、だんだん町に育つ。
// site-list.js の集落と同じしくみに載る（cls: 'ruin'）。建物の形は ruin-parts*.js、倒した数や段階は ruin-core.js。
//   need = 倒す数 / big = 最後に出る大きい敵 / at = 同時に出る数 / yen = 取り返したお礼 / vault = 銀行の金庫の前 [x, z]（1 回だけ開く）
//   hall = 中に入れる建物 [x, z, 幅, 奥行]（歩く住人は入らない）
//   posts = 立つ人 [役, x, z, 向き, 何段階目から]
export const POP = [0, 6, 14, 24];   // 段階ごとの住人の数
export const SIZE = {
  S: { need: 12, at: 6, big: 'giant', yen: 3000, screws: 150, exp: 200, raid: 8 },
  M: { need: 18, at: 8, big: 'giant', yen: 6000, screws: 250, exp: 350, raid: 10 },
  L: { need: 25, at: 9, big: 'king', yen: 15000, screws: 500, exp: 700, raid: 12 },
};
const ruin = (id, name, kind, sub, [i0, j0, w, h], rank, extra, about) => ({
  id, cls: 'ruin', name, kind, pop: 0, i0, i1: i0 + w - 1, j0, j1: j0 + h - 1, size: 'L', sub, rank, ...extra, about,
  opt: { roles: [], homes: 0, tents: 0, farms: 0, wall: 2.2, noStore: 1, noFire: 1, tidy: 1, spread: 60, posts: extra.posts },
});
export const RUINS = [
  ruin('bankhq', '第4銀行 本店', '銀行の町', 'FOURTH BANK HQ', [46, 20, 5, 4], 'L', { bank: 1, hall: [-30, -31, 44, 30], vault: [-30, -41], posts: [['merchant', -34, -29.6, 0, 1], ['doctor', 40, 18, Math.PI, 2], ['cook', -40, 18, Math.PI, 2]] },
    '街でいちばん大きな銀行だった。金庫の扉だけは、とうとう誰にも破れなかったよ。'),
  ruin('bankport', '第4銀行 港支店', '銀行の町', 'PORT BRANCH', [28, 55, 3, 3], 'S', { bank: 1, hall: [-19, -22, 26, 22], vault: [-19, -29], posts: [['merchant', -22, -20.6, 0, 1], ['cook', 20, 14, Math.PI, 2]] },
    '船乗りの給料は、みんなここで受け取ったんだ。月末は、岸壁まで列ができたってさ。'),
  ruin('bankhill', '第4銀行 山手支店', '銀行の町', 'HILL BRANCH', [-23, -67, 3, 3], 'S', { bank: 1, hall: [-19, -22, 26, 22], vault: [-19, -29], posts: [['merchant', -22, -20.6, 0, 1], ['cook', 20, 14, Math.PI, 2]] },
    '丘の上のお客さん相手の、小さな支店さ。待合の椅子だけ、やけに立派だろ。'),
  ruin('cityhall', '旧市役所', '役場の町', 'OLD CITY HALL', [-20, 42, 4, 4], 'M', { posts: [['doctor', 26, -16, 0, 1], ['merchant', 30, 18, Math.PI, 2]] },
    '時計は、あの日の 8 時 41 分で止まってた。直した時は、みんな外へ出て鐘を聞いたよ。'),
  ruin('ekimae', '駅前ビル街', '駅前の町', 'STATION FRONT', [46, -28, 4, 4], 'M', { posts: [['merchant', 30, 18, Math.PI, 2], ['smith', -30, 18, Math.PI, 2]] },
    '電車は来ないが、待ち合わせの場所にはちょうどいい。看板の灯りが目印だ。'),
  ruin('oldblock', '第二団地', '団地', 'SECOND ESTATE', [-58, -42, 4, 4], 'M', { posts: [['cook', 30, 18, Math.PI, 2], ['doctor', -30, 18, Math.PI, 2]] },
    'ベランダの洗濯物が増えるとね、ああ、町が戻ってきたなって思うんだ。'),
  ruin('ichiba', '中央卸売市場', '市場の町', 'WHOLESALE MARKET', [-48, 33, 4, 4], 'M', { posts: [['merchant', -16, -14, 0, 2], ['cook', 16, -14, 0, 2]] },
    '朝の三時から怒鳴り声が飛んでた場所さ。静かな市場なんて、気味が悪かったよ。'),
  ruin('church', '丘の教会', '教会の町', 'HILL CHAPEL', [61, -62, 3, 3], 'S', { hall: [-19, -21, 14, 26], posts: [['doctor', 20, 14, Math.PI, 2]] },
    '鐘を鳴らすと、離れた町からも返事の鐘が聞こえるんだ。ひとりじゃないって分かる。'),
  ruin('dorm', '学生寮 あおぞら', '寮の町', 'AOZORA DORMITORY', [22, -45, 3, 3], 'S', { posts: [['cook', 20, 14, Math.PI, 2]] },
    '壁の落書きは消さないことにした。ここにいた子たちの、名前だからね。'),
  ruin('workers', '工員宿舎', '宿舎の町', 'WORKERS QUARTERS', [-66, 19, 3, 3], 'S', { posts: [['smith', 20, 14, Math.PI, 2]] },
    '工場の笛が鳴らなくなって長いが、早起きの癖は抜けないもんだ。'),
];
export const ruinOf = (id) => RUINS.find((r) => r.id === id) || null;
