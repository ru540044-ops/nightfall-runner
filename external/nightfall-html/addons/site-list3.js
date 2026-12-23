// 日本の、人が住む町 4 か所の表（純データ）。site-list.js の集落と同じしくみに載る（壁・家・店・住人・頼みごと）。飾りは site-jp.js。
// a・b = 日本のマス（jp-plan.js）。世界のマスでは i = a + 172、j = b になる
const jpTown = (id, name, kind, sub, pop, [a0, b0], opt, about) => ({ id, cls: 'jp', name, kind, pop, a0, a1: a0 + 3, b0, b1: b0 + 3, i0: a0 + 172, i1: a0 + 175, j0: b0, j1: b0 + 3, size: 'L', sub, opt: { wall: 1.3, tidy: 1, ...opt }, about });
export const JP_SITES = [
  jpTown('jpkaya', 'かやぶきの里', '里', 'KAYABUKI VILLAGE', 80, [-36, 41], { farms: 12, homes: 12, keep: [[30, -34, 9, 7, 6], [-31, 33, 7, 5, 1.2], [33, 32, 1, 1, 6], [-36, -36, 1, 1, 6]] },
    'おや、海の向こうからかい。よう来たね。囲炉裏の火は、もう三百年、消したことがないんだよ。'),
  jpTown('jpyoko', '星渡横丁', '横丁', 'HOSHIWATARI ALLEY', 110, [-20, 4], { roles: ['cook', 'merchant', 'cook', 'smith', 'cook', 'doctor'], keep: [[30, 33, 16, 5, 3.4], [-30, 33, 16, 5, 3.4], [30, -34, 16, 5, 3.4], [-38, -36, 1.4, 1, 2]] },
    '夜が長いなら、のれんを出しっぱなしにすればいい。そうやって生き残った横丁さ。まあ、座んな。'),
  jpTown('jpport', 'みさき漁師町', '漁師町', 'MISAKI FISHERS', 80, [28, 41], { roles: ['cook', 'merchant', 'smith', 'doctor'], keep: [[30, 32, 4, 11, 2.2], [-31, 32, 12, 5, 2.4], [32, -34, 9, 6, 4]] },
    '朝市の灯りを、一日も落としてないのが自慢でね。魚は正直だ。よく働いた日は、よくとれる。'),
  jpTown('jptera', '夕凪門前町', '門前町', 'TEMPLE TOWN', 90, [36, -5], { roles: ['merchant', 'doctor', 'cook', 'merchant', 'smith'], keep: [[31, 33, 7, 7, 5], [-32, 33, 9, 5, 3.2], [-31, -34, 9, 6, 1], [33, -34, 1, 1, 6]] },
    '寺の鐘が鳴ると、不思議とゾンビが寄ってこない。気のせいかもしれないけど、みんな信じてる。'),
];
export const jpTownAt = (a, b) => JP_SITES.find((s) => a >= s.a0 && a <= s.a1 && b >= s.b0 && b <= s.b1) || null;
