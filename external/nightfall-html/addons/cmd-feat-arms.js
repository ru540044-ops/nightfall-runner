// コマンドセンターの機能表（2/3）: 武器 24。管理者限定の武器 16 種は、階級の高い人だけが自分の持ち物に入れられる（サーバーの称号・報酬・対戦には影響しない）
import { cheat, mk } from './cmd-build.js';

const w = (id, min, label, type) => mk(`w-${id}`, min, '武器', label, cheat('weapon', type));
export const ARMS_FEATURES = [
  w('sniper', 4, '狙撃銃', 'sniper'), w('zweihander', 4, '両手剣', 'zweihander'), w('plasmatorch', 5, 'プラズマトーチ', 'plasmatorch'),
  w('soulblade', 5, '魂喰らいの刃', 'soulblade'), w('gravity', 6, '重力ハンマー', 'gravity'), w('ionrifle', 6, 'イオンライフル', 'ionrifle'),
  w('novabomb', 6, 'ノヴァ爆弾', 'novabomb'),
  mk('w-all', 8, '武器', '全部の武器をまとめて入手（強い順に 20 本まで）', cheat('weaponAll')),
  w('wallet', 5, '【管理者】黄金の財布', 'wallet'), w('ropes', 5, '【管理者】縄の無限束', 'ropes'), w('lens', 5, '【管理者】全知の眼鏡', 'lens'),
  w('watch', 6, '【管理者】時間停止の懐中時計', 'watch'), w('healrod', 6, '【管理者】全体回復の杖', 'healrod'), w('decoy', 6, '【管理者】分身の護符', 'decoy'),
  w('whistle', 6, '【管理者】天候操作の笛', 'whistle'), w('amulet', 7, '【管理者】不死の護符', 'amulet'), w('boots', 7, '【管理者】疾風の靴', 'boots'),
  w('gravorb', 7, '【管理者】重力球', 'gravorb'), w('adminblade', 8, '【管理者】管理者の剣', 'adminblade'), w('rod', 8, '【管理者】神の杖', 'rod'),
  w('gatling', 8, '【管理者】無限ガトリング', 'gatling'), w('nuke', 9, '【管理者】核ミサイル', 'nuke'), w('jet', 9, '【管理者】戦闘機（空爆の指令書）', 'jet'),
  w('tank', 9, '【管理者】戦車（召喚の指令書）', 'tank'),
];
