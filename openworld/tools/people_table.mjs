// 新しいゲームの人の種類の表（make_people.mjs が使う）。素材は MakeHuman 公式の物だけ（CC0）。
export const ATLAS = [1280, 1024];   // 絵の升目 [左, 上, 幅, 高さ]
export const CELLS = { cloth: [0, 0, 768, 1024], head: [768, 0, 512, 512], hair: [768, 512, 320, 320], shoe: [1088, 512, 192, 192], arms: [768, 832, 320, 192], eye: [1088, 704, 96, 96], brow: [1184, 704, 96, 48], hat: [1088, 832, 192, 192] };
const T = (race, sex, age) => [[`${race}-${sex}-${age}`, 1]];
const cloth = (n, o = {}) => [`clothes/${n}`, { cell: 'cloth', tris: 3800, kind: 'cloth', tex: `proxies/clothes/${n}/textures/${n}_diffuse.png`, ...o }];
const shoes = (n) => [`clothes/${n}`, { cell: 'shoe', tris: 700, kind: 'shoe', tex: `proxies/clothes/${n}/textures/${n}_diffuse.png` }];
const hair = (n, tris = 1700, tex = `${n}_diffuse.png`) => [`hair/${n}`, { cell: 'hair', tris, kind: 'hair', alpha: true, tex: `proxies/hair/${n}/textures/${tex}` }];
const eyes = (c) => ['eyes/Low-Poly', { cell: 'eye', tris: 160, kind: 'skin', tex: `proxies/eyes/Low-Poly/textures/${c}_eye.png` }];
const brow = (n) => [`eyebrows/${n}`, { cell: 'brow', tris: 90, kind: 'hair', alpha: true, tex: `proxies/eyebrows/${n}/textures/${n}.png` }];
const skin = (age, race, sex, f) => `skins/${age}_${race}_${sex}/textures/${f}.png`;
// 胸のロゴは、同じ布の無地の所を重ねて消す [元の左, 上, 幅, 高さ, 置く左, 上]（絵に対する割合）
const PLAIN_F = { patch: [[0.14, 0.15, 0.155, 0.165, 0.715, 0.15]] }, PLAIN_M = { patch: [[0.04, 0.18, 0.17, 0.09, 0.45, 0.115], [0.04, 0.18, 0.1, 0.06, 0.2, 0.115], [0.04, 0.18, 0.04, 0.04, 0.72, 0.15]] };
export const VARIANTS = {
  manA: { sex: 'm', h: 1.74, targets: T('asian', 'male', 'young'), skin: skin('young', 'asian', 'male', 'young_lightskinned_male_diffuse3'), wear: [cloth('male_casualsuit03'), shoes('shoes02'), hair('short02'), eyes('brown'), brow('eyebrow001')] },
  jacket: { sex: 'm', h: 1.8, targets: [['caucasian-male-young', 0.7], ['caucasian-male-old', 0.3]], skin: skin('middleage', 'caucasian', 'male', 'middleage_lightskinned_male_diffuse'), wear: [cloth('male_casualsuit05'), shoes('shoes01'), hair('short04'), eyes('brown'), brow('eyebrow002')] },
  worker: { sex: 'm', h: 1.77, targets: [['african-male-young', 0.8], ['african-male-old', 0.2]], skin: skin('middleage', 'african', 'male', 'middleage_darkskinned_male_diffuse'), wear: [cloth('male_worksuit01'), shoes('shoes01'), hair('short01'), eyes('brown'), brow('eyebrow003')] },
  elder: { sex: 'm', h: 1.68, targets: [['asian-male-young', 0.2], ['asian-male-old', 0.8]], skin: skin('old', 'asian', 'male', 'old_lightskinned_male_diffuse2'), wear: [cloth('male_casualsuit01'), shoes('shoes01'), hair('short02'), eyes('brown'), brow('eyebrow005')] },
  suit: { sex: 'm', h: 1.76, targets: [['asian-male-young', 0.7], ['asian-male-old', 0.3]], skin: skin('middleage', 'asian', 'male', 'middleage_lightskinned_male_diffuse2'), wear: [cloth('male_elegantsuit01'), shoes('shoes03'), hair('short04'), eyes('brown'), brow('eyebrow001')] },
  tee: { sex: 'm', h: 1.72, targets: [['caucasian-male-young', 1]], skin: skin('young', 'caucasian', 'male', 'young_lightskinned_male_diffuse2'), wear: [cloth('male_casualsuit04'), shoes('shoes05'), hair('short03'), eyes('blue'), brow('eyebrow004')] },
  ladyA: { sex: 'f', h: 1.62, targets: T('asian', 'female', 'young'), skin: skin('young', 'asian', 'female', 'young_lightskinned_female_diffuse3'), wear: [cloth('female_casualsuit01', PLAIN_F), shoes('shoes02'), hair('ponytail01', 1900), eyes('brown'), brow('eyebrow006')] },
  ladyB: { sex: 'f', h: 1.66, targets: [['african-female-young', 0.8], ['african-female-old', 0.2]], skin: skin('middleage', 'african', 'female', 'middleage_darkskinned_female_diffuse'), wear: [cloth('female_elegantsuit01'), shoes('shoes03'), hair('afro01', 1500, 'afro_diffuse.png'), eyes('brown'), brow('eyebrow007')] },
  ladyC: { sex: 'f', h: 1.57, targets: [['caucasian-female-young', 0.3], ['caucasian-female-old', 0.7]], skin: skin('old', 'caucasian', 'female', 'old_lightskinned_female_diffuse'), wear: [cloth('female_casualsuit01', PLAIN_F), shoes('shoes01'), hair('bob02', 1700), eyes('blue'), brow('eyebrow008')] },
  office: { sex: 'f', h: 1.64, targets: [['asian-female-young', 0.85], ['caucasian-female-old', 0.15]], skin: skin('young', 'asian', 'female', 'young_lightskinned_female_diffuse3'), wear: [cloth('female_elegantsuit01'), shoes('shoes03'), hair('bob01', 1800), eyes('brown'), brow('eyebrow009')] },
  casual: { sex: 'f', h: 1.68, targets: [['caucasian-female-young', 1]], skin: skin('young', 'caucasian', 'female', 'young_lightskinned_female_diffuse'), wear: [cloth('female_casualsuit02'), shoes('shoes02'), hair('long01', 2000), eyes('green'), brow('eyebrow011')] },
  sporty: { sex: 'f', h: 1.65, targets: [['african-female-young', 1]], skin: skin('young', 'african', 'female', 'young_darkskinned_female_diffuse'), wear: [cloth('female_sportsuit01'), shoes('shoes05'), hair('ponytail01', 1900), eyes('brown'), brow('eyebrow012')] },
  kid: { sex: 'm', h: 1.2, targets: T('asian', 'male', 'child'), skin: skin('young', 'asian', 'male', 'young_lightskinned_male_diffuse3'), wear: [cloth('male_casualsuit06', PLAIN_M), shoes('shoes02'), hair('short02'), eyes('brown'), brow('eyebrow009')] },
  kidG: { sex: 'f', h: 1.17, targets: T('asian', 'female', 'child'), skin: skin('young', 'asian', 'female', 'young_lightskinned_female_diffuse3'), wear: [cloth('female_casualsuit01', PLAIN_F), shoes('shoes02'), hair('bob02', 1500), eyes('brown'), brow('eyebrow010')] },
};
