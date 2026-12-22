// 家の材質の表（純データ）。箱の表は「材質の名前」だけを持ち、ここで「まとめ描きの組（batch）」と「色」に分ける。
// 同じ組は 1 つの InstancedMesh で描く（色は 1 個ずつ変えられる）。組を増やすとドローコールが増えるので、色違いは MATS に足す。

// 組: tex = 質感の名前（assets/home/surfaces.json）/ size = 1 枚の実寸 m（[幅, 高さ]）/ r 粗さ / m 金属 / bev 角の丸み m / soft 丸い形 / ao [床・天井, 壁] の隅の暗さ
export const BATCHES = {
  paint: { tex: 'plaster', size: [2, 2], r: 0.88, bev: 0, ao: [0.42, 0.3] },
  herring: { tex: 'herring', size: [2.4, 2.4], r: 0.42, ao: [0.42, 0] }, oakf: { tex: 'oakf', size: [2.2, 2.2], r: 0.45, ao: [0.42, 0] },
  marble: { tex: 'marble', size: [1.6, 1.6], r: 0.16, m: 0.02, bev: 0.006, ao: [0.3, 0.1] }, veneer: { tex: 'veneer', size: [1.1, 1.1], r: 0.5, bev: 0.007, grain: true, ao: [0.12, 0.16] },
  plank: { tex: 'plank', size: [1.6, 1.6], r: 0.72, bev: 0.008, ao: [0.35, 0.25] }, fabric: { tex: 'fabric', size: [0.42, 0.42], r: 0.97, bev: 0.02, ao: [0.1, 0.12], bump: 0.6 },
  soft: { tex: 'fabric', size: [0.42, 0.42], r: 0.97, bev: 0.075, soft: true, ao: [0.12, 0.25], bump: 0.6 }, rug: { tex: 'rug', size: [0.55, 0.55], r: 1, bev: 0.012, ao: [0.05, 0], bump: 1 },
  tile: { tex: 'tile', size: [1.2, 1.2], r: 0.2, ao: [0.3, 0.28] }, mosaic: { tex: 'mosaic', size: [0.8, 0.8], r: 0.2, ao: [0.35, 0.4] },
  concrete: { tex: 'concrete', size: [3, 3], r: 0.85, bev: 0.01, ao: [0.22, 0.2] }, grass: { tex: 'grass', size: [2.2, 2.2], r: 1, bev: 0.03, ao: [0.1, 0.35], bump: 2 },
  lacquer: { r: 0.3, m: 0, bev: 0.009, ao: [0.1, 0.14] }, metal: { r: 0.32, m: 0.88, bev: 0.006, ao: [0, 0.08] },
  glass: { r: 0.04, m: 0.1, glass: 0.16 }, water: { r: 0.05, m: 0.1, glass: 0.62, water: true },
  lamp: { r: 0.5, light: 1, warm: true }, led: { r: 0.5, light: 1, bev: 0.004 },
};
// 名前: [組, 色]
export const MATS = {
  wall: ['paint', 0xe9e2d6], wallW: ['paint', 0xf3efe8], wallG: ['paint', 0xcfc7ba], wallN: ['paint', 0x5a6c82], wallO: ['paint', 0x7f8c74], wallT: ['paint', 0xc08a6c], wallD: ['paint', 0x4a4d54], ceil: ['paint', 0xf8f6f1], stucco: ['paint', 0xf1eee8],
  trim: ['lacquer', 0xf4f1ea], trimD: ['lacquer', 0x2a2523], white: ['lacquer', 0xf5f5f3], black: ['lacquer', 0x15161a], grey: ['lacquer', 0x71767c], navy: ['lacquer', 0x3a5270], sage: ['lacquer', 0x76846f], red: ['lacquer', 0x9d2a26], yellow: ['lacquer', 0xe0a822], screen: ['lacquer', 0x07080a],
  roof: ['concrete', 0x6a6765], dark: ['lacquer', 0x3a3f46], concrete: ['concrete', 0xc9c8c5], stone: ['concrete', 0x8b8f95], concreteD: ['concrete', 0x74767a], paver: ['concrete', 0xddd6c9], epoxy: ['concrete', 0xb0aba2], earth: ['grass', 0x9a7f5f], grass: ['grass', 0xcfe3a8], hedge: ['grass', 0x7f9a58],
  floor: ['oakf', 0xffffff], oak: ['oakf', 0xffffff], herring: ['herring', 0xffffff], marble: ['marble', 0xffffff], marbleD: ['marble', 0x4a4c52], marbleG: ['marble', 0xbdb7ab],
  wood: ['veneer', 0xbd8d63], walnut: ['veneer', 0xa4714c], oakv: ['veneer', 0xe0bd90], ebony: ['veneer', 0x6b5548], plank: ['plank', 0xffffff], deckw: ['plank', 0xb98f68],
  cloth: ['fabric', 0x8fa0b5], linen: ['fabric', 0xefe8dc], curtain: ['fabric', 0xe6dfd2], curtainD: ['fabric', 0x7d8794], felt: ['fabric', 0x3d9a6e], rubber: ['fabric', 0x55585f], acoustic: ['fabric', 0x575b68],
  softW: ['soft', 0xfaf7f1], softC: ['soft', 0xe9dfcf], softG: ['soft', 0x9a9c9e], softD: ['soft', 0x6c727b], softN: ['soft', 0x5b769c], softO: ['soft', 0x7d8a6a], softT: ['soft', 0xb8714c], softY: ['soft', 0xd0a24a],
  rugW: ['rug', 0xf6efe4], rugG: ['rug', 0xb3b0ab], rugN: ['rug', 0x5a6c86], rugT: ['rug', 0xc99a7a], tile: ['tile', 0xffffff], mosaic: ['mosaic', 0xffffff],
  metal: ['metal', 0xb9bec4], steel: ['metal', 0xd4d7da], chrome: ['metal', 0xf0f2f4], brass: ['metal', 0xd0a45c], iron: ['metal', 0x3b3f45], mirror: ['metal', 0xffffff],
  glass: ['glass', 0xcfe6ea], water: ['water', 0x5fb7cf],
  warm: ['lamp', 0xffd9a0], lampW: ['lamp', 0xffdca8], strip: ['led', 0xffc98a], term: ['led', 0x66e6ff], ledW: ['led', 0xf2f6ff], ledR: ['led', 0xff5a4a], ledG: ['led', 0x6dff9a], uvL: ['led', 0xa77bff], sky: ['led', 0xbfe0ff], winlit: ['led', 0xffd9a0], tv: ['led', 0x5f8fd0],
};
// 描かない（当たり判定だけの）材質
export const HIDDEN = 'solid';
export const matOf = (name) => MATS[name] || MATS.wall;
