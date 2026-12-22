// 住人の種類の表（make_people_assets.mjs が使う）。素材は MakeHuman 公式の物だけ（CC0）。
// 絵の升目 [左, 上, 幅, 高さ]
export const ATLAS = [640, 512]
export const CELLS = { cloth: [0, 0, 384, 512], head: [384, 0, 256, 256], hair: [384, 256, 160, 160], shoe: [544, 256, 96, 96], arms: [384, 416, 160, 96], eye: [544, 352, 48, 48], brow: [592, 352, 48, 24], hat: [544, 416, 96, 96] }
const T = (race, sex, age) => [[`${race}-${sex}-${age}`, 1]]
const cloth = (n, o = {}) => [`clothes/${n}`, { cell: 'cloth', tris: 900, kind: 'cloth', tex: `proxies/clothes/${n}/textures/${n}_diffuse.png`, ...o }]
const shoes = (n) => [`clothes/${n}`, { cell: 'shoe', tris: 220, kind: 'shoe', tex: `proxies/clothes/${n}/textures/${n}_diffuse.png` }]
const hair = (n, tris = 620, tex = `${n}_diffuse.png`) => [`hair/${n}`, { cell: 'hair', tris, kind: 'hair', alpha: true, tex: `proxies/hair/${n}/textures/${tex}` }]
const eyes = (c) => ['eyes/Low-Poly', { cell: 'eye', tris: 110, kind: 'skin', tex: `proxies/eyes/Low-Poly/textures/${c}_eye.png` }]
const brow = (n) => [`eyebrows/${n}`, { cell: 'brow', tris: 60, kind: 'hair', alpha: true, tex: `proxies/eyebrows/${n}/textures/${n}.png` }]
const skin = (age, race, sex, f) => `skins/${age}_${race}_${sex}/textures/${f}.png`
// 胸のロゴは、同じ布の無地の所を重ねて消す [元の左, 上, 幅, 高さ, 置く左, 上]（絵に対する割合）
const PLAIN_F = { patch: [[0.14, 0.15, 0.155, 0.165, 0.715, 0.15]] }, PLAIN_M = { patch: [[0.04, 0.18, 0.17, 0.09, 0.45, 0.115], [0.04, 0.18, 0.1, 0.06, 0.2, 0.115], [0.04, 0.18, 0.04, 0.04, 0.72, 0.15]] }
export const VARIANTS = {
  manA: { sex: 'm', h: 1.74, low: 560, targets: T('asian', 'male', 'young'), skin: skin('young', 'asian', 'male', 'young_lightskinned_male_diffuse3'), wear: [cloth('male_casualsuit03'), shoes('shoes02'), hair('short02'), eyes('brown'), brow('eyebrow001')] },
  jacket: { sex: 'm', h: 1.8, low: 560, targets: [['caucasian-male-young', 0.7], ['caucasian-male-old', 0.3]], skin: skin('middleage', 'caucasian', 'male', 'middleage_lightskinned_male_diffuse'), wear: [cloth('male_casualsuit05'), shoes('shoes01'), hair('short04'), eyes('brown'), brow('eyebrow002')] },
  worker: { sex: 'm', h: 1.77, low: 560, targets: [['african-male-young', 0.8], ['african-male-old', 0.2]], skin: skin('middleage', 'african', 'male', 'middleage_darkskinned_male_diffuse'), wear: [cloth('male_worksuit01'), shoes('shoes01'), hair('short01'), eyes('brown'), brow('eyebrow003')] },
  elder: { sex: 'm', h: 1.68, low: 560, targets: [['asian-male-young', 0.2], ['asian-male-old', 0.8]], skin: skin('old', 'asian', 'male', 'old_lightskinned_male_diffuse2'), wear: [cloth('male_casualsuit01'), shoes('shoes01'), hair('short02'), eyes('brown'), brow('eyebrow005')] },
  suit: { sex: 'm', h: 1.76, low: 560, targets: [['asian-male-young', 0.7], ['asian-male-old', 0.3]], skin: skin('middleage', 'asian', 'male', 'middleage_lightskinned_male_diffuse2'), wear: [cloth('male_elegantsuit01'), shoes('shoes03'), hair('short04'), eyes('brown'), brow('eyebrow001')] },
  ladyA: { sex: 'f', h: 1.62, low: 560, targets: T('asian', 'female', 'young'), skin: skin('young', 'asian', 'female', 'young_lightskinned_female_diffuse3'), wear: [cloth('female_casualsuit01', PLAIN_F), shoes('shoes02'), hair('ponytail01', 760), eyes('brown'), brow('eyebrow006')] },
  ladyB: { sex: 'f', h: 1.66, low: 560, targets: [['african-female-young', 0.8], ['african-female-old', 0.2]], skin: skin('middleage', 'african', 'female', 'middleage_darkskinned_female_diffuse'), wear: [cloth('female_elegantsuit01'), shoes('shoes03'), hair('afro01', 620, 'afro_diffuse.png'), eyes('brown'), brow('eyebrow007')] },
  ladyC: { sex: 'f', h: 1.57, low: 560, targets: [['caucasian-female-young', 0.3], ['caucasian-female-old', 0.7]], skin: skin('old', 'caucasian', 'female', 'old_lightskinned_female_diffuse'), wear: [cloth('female_casualsuit01', PLAIN_F), shoes('shoes01'), hair('bob02', 700), eyes('blue'), brow('eyebrow008')] },
  kid: { sex: 'm', h: 1.2, low: 480, targets: T('asian', 'male', 'child'), skin: skin('young', 'asian', 'male', 'young_lightskinned_male_diffuse3'), wear: [cloth('male_casualsuit06', PLAIN_M), shoes('shoes02'), hair('short02'), eyes('brown'), brow('eyebrow009')] },
  kidG: { sex: 'f', h: 1.17, low: 480, targets: T('asian', 'female', 'child'), skin: skin('young', 'asian', 'female', 'young_lightskinned_female_diffuse3'), wear: [cloth('female_casualsuit01', PLAIN_F), shoes('shoes02'), hair('bob02', 700), eyes('brown'), brow('eyebrow010')] },
}
