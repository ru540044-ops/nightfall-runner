// コマンドセンターの機能表（3/3）: 敵 12・移動 12・調整 14・見た目 4
import { m, cheat, tuneSet, mk } from './cmd-build.js';

const sp = (kind, n, min, label) => mk(`spawn${n}-${kind}`, min, '敵', label, m('spawn', { kind, n }));
export const FOE_FEATURES = [
  sp('walker', 10, 5, '歩くゾンビ ×10 体'), sp('runner', 10, 5, '走るゾンビ ×10 体'), sp('hunter', 5, 6, '夜狩り ×5 体'), sp('shadow', 5, 6, '影ゾンビ ×5 体'),
  sp('armored', 5, 6, '鎧ゾンビ ×5 体'), sp('exploder', 5, 6, '自爆ゾンビ ×5 体'), sp('leaper', 5, 6, '跳びかかり ×5 体'),
  sp('giant', 1, 7, '巨人ゾンビ ×1 体'), sp('king', 1, 8, 'ゾンビ王 ×1 体'), sp('lynel', 1, 8, 'ライネルを出す'),
  mk('hitbox-on', 3, '敵', '当たり判定を表示', m('hitbox', { on: true })), mk('hitbox-off', 3, '敵', '当たり判定を隠す', m('hitbox', { on: false })),
];
// いまの位置から動く移動（向いている方向が前）
const up = (d) => (c) => m('warp', { x: c.x, y: c.y + d, z: c.z });
const go = (d, side = 0) => (c) => m('warp', { x: c.x - Math.sin(c.yaw) * d + Math.cos(c.yaw) * side, z: c.z - Math.cos(c.yaw) * d - Math.sin(c.yaw) * side });
export const MOVE_FEATURES = [
  mk('up-10', 1, '移動', '上へ +10 m', up(10)), mk('up-30', 2, '移動', '上へ +30 m', up(30)), mk('up-100', 4, '移動', '上へ +100 m', up(100)),
  mk('fwd-30', 2, '移動', '前へ 30 m', go(30)), mk('fwd-100', 4, '移動', '前へ 100 m', go(100)), mk('back-30', 2, '移動', '後ろへ 30 m', go(-30)),
  mk('warp-lynel', 8, '移動', 'ライネルの近くへ', m('warp', { to: 'lynel' })),
  // 広げた街の場所（座標は city-bounds.js の pad と同じ。単体テストで確かめる）
  ...[['airport', '封鎖空港', 1236, -92], ['port', 'コンテナ港', 66, 1212], ['factory', '工場地帯', -1230, 40], ['hospital', '中央病院', -60, -1240], ['forest', '見晴らしの森', -1290, 1230],
    ['amuse', '夢の跡ランド', -40, 1430], ['mall', 'ヒカリ・モール', 60, -1340], ['school', '第4中央学園', 630, -1196], ['stadium', '第4スタジアム', -1070, -770], ['prison', '北西刑務所', -1725, -1385], ['base', '第4防衛基地', 1885, -1030], ['station', '北東駅・操車場', 1064, -1190], ['power', '第4発電所', 1350, 32], ['lab', '感染症研究所', 476, -1868], ['grave', '丘の墓地', -774, -1072],
    ['depart', 'スカイ百貨店', 1764, 1136], ['outlet', '青空アウトレット', 1514, 1650], ['arcade', 'ひまわり商店街', -1206, 640], ['aqua', 'しおさい水族館', 706, 1290], ['hotel', 'ホテル・グランドスター', 888, -1408], ['cinema', 'シネマ・ギャラクシー', -679, -1362], ['zoo', 'どうぶつの丘', -1668, -405], ['onsen', '月見温泉街', -1537, -1607]].map(([id, name, x, z]) => mk(`warp-${id}`, 2, '移動', `${name}へ`, m('warp', { x, y: -17.5, z }))),
];
// 「調整を元に戻す」が触る値と既定値（tuning.js の DEFAULTS と同じであること。単体テストで確かめる）
export const TUNE_RESET = Object.freeze({ walk: 5.8, run: 9.8, jump: 7.7, gravity: 21, stamina: 0.073, fogMul: 1, exposure: 1, bloom: 1, wet: 1, uvRange: 1, bob: 0.047 });
const t = (id, min, label, ...pairs) => mk(`tune-${id}`, min, '調整', label, pairs.map(([k, v]) => tuneSet(k, v)));
export const TUNE_FEATURES = [
  t('fast', 2, '足が速い（歩く 9・走る 16）', ['walk', 9], ['run', 16]), t('jump', 2, 'ジャンプが高い', ['jump', 12]),
  t('moon', 3, '月の重力（ふわふわ）', ['gravity', 10]), t('heavy', 3, '重い重力', ['gravity', 30]), t('nostamina', 4, 'スタミナを使わない', ['stamina', 0]),
  t('fog0', 2, '霧をなくす', ['fogMul', 0]), t('fog3', 2, '霧を濃くする', ['fogMul', 3]), t('bright', 2, '明るく見せる（露出 1.6）', ['exposure', 1.6]),
  t('bloom3', 3, 'ブルームを最大に', ['bloom', 3]), t('bloom0', 3, 'ブルームをなくす', ['bloom', 0]), t('wet3', 3, '濡れた路面を最大に', ['wet', 3]),
  t('uv3', 3, 'UV の照らす範囲を最大に', ['uvRange', 3]), t('bob0', 4, 'カメラの揺れをなくす', ['bob', 0]),
  mk('tune-reset', 1, '調整', '調整をすべて元に戻す', Object.entries(TUNE_RESET).map(([k, v]) => tuneSet(k, v))),
];
export const LOOK_FEATURES = [
  mk('gore-normal', 3, '見た目', '欠損表現: 通常', m('gore', { mode: 'normal' })), mk('gore-soft', 3, '見た目', '欠損表現: ソフト', m('gore', { mode: 'soft' })),
  mk('gore-off', 3, '見た目', '欠損表現: なし', m('gore', { mode: 'off' })), mk('anim-1', 4, '見た目', '攻撃アニメを試す（1 番）', m('anim', { index: 0 })),
];
